"""
sim.py — Faithful Python port of yMain.js run_race() simulator.

Every constant, every formula, every quirk is matched to the JS source.
Line references are to /Users/revanshphull/snikitha_540/yMain.js.

Competition mode assumed: comp=True, half=False, pure=False.
  → No car-car collisions, no car-car sensors.
  → Sensors see walls + track edges only.
  → NN input: [x, y, vx, vy, [s1,...,sk]]  (the nested-array quirk).
"""

from __future__ import annotations
import math
import numpy as np
from dataclasses import dataclass, field
from typing import Optional

# ─── Constants (L24647-24654) ───────────────────────────────────────────────
RC   = 0.03        # car radius
ACC  = 0.025       # speed-up factor: v *= 1.025
DCC  = 0.125       # crash speed multiplier
TCC  = 1 - 0.0125  # turn speed multiplier = 0.9875
VMIN = 0.0001      # min speed (pre-scale)
VMAX = 0.01        # max speed (pre-scale)
DA   = 0.01        # angle change per turn (radians)
REST = 500         # crash cooldown frames
BD   = 1.0         # half-extent of arena: [-BD, BD] x [-BD, BD]
SC   = 2 * BD      # rect.x1 - rect.x0 = 2  (L24711)

# Derived speed bounds in internal coords
SPEED_MIN = VMIN * SC  # 0.0002
SPEED_MAX = VMAX * SC  # 0.02

# Actions
LEFT     = 0
RIGHT    = 1
SPEED_UP = 2
NO_ACT   = 3


# ─── Geometry helpers (matching JS exactly) ────────────────────────────────

def rotate_angle(vx: float, vy: float, r: float) -> tuple[float, float]:
    """2D CCW rotation (L9338-9343). origin=[0,0] so dx=vx,dy=vy."""
    cr = math.cos(r)
    sr = math.sin(r)
    return cr * vx - sr * vy, sr * vx + cr * vy


def vec_norm(vx: float, vy: float) -> float:
    """L2 norm (L5464-5467 with l=2)."""
    return math.sqrt(vx * vx + vy * vy)


def unit_vec(vx: float, vy: float, length: float = 1.0) -> tuple[float, float]:
    """Unit vector scaled to `length` (L5476-5480)."""
    n = vec_norm(vx, vy)
    if n == 0:
        # rand_dir fallback — pick arbitrary direction
        return length, 0.0
    s = length / n
    return vx * s, vy * s


def reflect_vec(vx: float, vy: float, nx: float, ny: float) -> tuple[float, float]:
    """Reflect v on normal n (L5487-5490). reflect(x,n) = x - 2*(x·û)*û."""
    n = vec_norm(nx, ny)
    if n == 0:
        return vx, vy
    ux, uy = nx / n, ny / n
    d = vx * ux + vy * uy
    return vx - 2 * d * ux, vy - 2 * d * uy


def clamp(x: float, a: float, b: float) -> float:
    """Clamp x to [min(a,b), max(a,b)] (L8963-8967)."""
    lo, hi = min(a, b), max(a, b)
    return max(lo, min(x, hi))


# ─── Ray-segment intersection (L9085-9112) ─────────────────────────────────

def _intersect_st(x0x, x0y, dx0x, dx0y, x1x, x1y, dx1x, dx1y):
    """Returns (s, t) parametric or None. (L9085-9100)."""
    d = dx0x * dx1y - dx1x * dx0y
    if d == 0:
        # Parallel — collinear check
        if (x0x - x1x) * dx1y == (x0y - x1y) * dx1x:
            if dx1x != 0:
                return 0.0, (x0x - x1x) / dx1x
            elif dx1y != 0:
                return 0.0, (x0y - x1y) / dx1y
            else:
                return None
        return None
    s = (dx1x * x0y - dx1x * x1y - dx1y * x0x + dx1y * x1x) / d
    t = (dx0x * x0y - dx0x * x1y - dx0y * x0x + dx0y * x1x) / d
    return s, t


def ray_intersect_seg(ox, oy, dx, dy, sx, sy, ex, ey):
    """
    Ray from (ox,oy) direction (dx,dy) vs segment (sx,sy)-(ex,ey).
    Returns intersection point (px,py) or None. (L9108-9112).

    JS: ray_intersect_seg(x0, d0, x1, e1)
      d1 = e1 - x1
      st = intersect_st(x0, d0, x1, d1)
      if st exists and s>=0 and 0<=t<=1: return x0 + d0*s
    """
    d1x = ex - sx
    d1y = ey - sy
    result = _intersect_st(ox, oy, dx, dy, sx, sy, d1x, d1y)
    if result is None:
        return None
    s, t = result
    if s >= 0 and 0 <= t <= 1:
        return ox + dx * s, oy + dy * s
    return None


def ray_intersect_circle(ox, oy, dx, dy, cx, cy, r):
    """
    Ray from (ox,oy) direction (dx,dy) vs circle at (cx,cy) radius r.
    Returns nearest intersection point or None. (L9126-9144, all=false).
    """
    a = dx * dx + dy * dy
    if a == 0:
        return None
    b = 2 * dx * (ox - cx) + 2 * dy * (oy - cy)
    c = (ox - cx) ** 2 + (oy - cy) ** 2 - r * r
    det = b * b - 4 * a * c
    if det < 0:
        return None
    t1 = (-b - math.sqrt(det)) / (2 * a)
    t2 = (-b + math.sqrt(det)) / (2 * a)
    if t1 < 0 and t2 < 0:
        return None
    t = t1 if t1 >= 0 else t2
    return ox + dx * t, oy + dy * t


def closest_point_on_segment(px, py, ax, ay, bx, by):
    """
    Closest point on segment (a,b) to point p. (L9214-9229, seg=true).
    """
    abx, aby = bx - ax, by - ay
    ab_len = vec_norm(abx, aby)
    if ab_len == 0:
        return ax, ay
    nx, ny = abx / ab_len, aby / ab_len
    # projection of (p-a) onto unit(b-a)
    dot_val = (px - ax) * nx + (py - ay) * ny
    # projected point
    pjx = ax + nx * dot_val
    pjy = ay + ny * dot_val
    # check if projection is on segment via parameter t (L9218-9223)
    t = -1.0
    if ax != bx:
        t = (pjx - bx) / (ax - bx)
    elif ay != by:
        t = (pjy - by) / (ay - by)
    if 0 <= t <= 1:
        return pjx, pjy
    elif (px - ax) ** 2 + (py - ay) ** 2 < (px - bx) ** 2 + (py - by) ** 2:
        return ax, ay
    else:
        return bx, by


# ─── Feature scaling (L24856-24859) ────────────────────────────────────────

def scale_to(v: float, a: float, b: float, c: float, d: float) -> float:
    """scale_to: (v-a)/(b-a)*(d-c)+c. Maps [-1,1]->[0,1]. (L9427-9434)."""
    if a == b:
        return v
    return (v - a) / (b - a) * (d - c) + c


def scale_length_to(v: float, a: float, b: float, c: float, d: float) -> float:
    """scale_length_to: v/(b-a)*(d-c). For [-1,1]->[0,1] → v/2. (L9494-9500)."""
    if a == b:
        return v
    return v / (b - a) * (d - c)


def scale_features(xc, yc, vx, vy, rays):
    """
    Build the scaled feature vector exactly as JS does (L24856-24859).
    Returns position-scaled, velocity-scaled, sensor-scaled values.

    Internal coords: position in [-1,1], velocity magnitude in [SPEED_MIN, SPEED_MAX].
    Feature space:   position in [0,1], velocity/sensors divided by 2.
    """
    x_s = scale_to(xc, -BD, BD, 0, 1)
    y_s = scale_to(yc, -BD, BD, 0, 1)
    vx_s = scale_length_to(vx, -BD, BD, 0, 1)
    vy_s = scale_length_to(vy, -BD, BD, 0, 1)
    rays_s = [scale_length_to(r, -BD, BD, 0, 1) for r in rays]
    return x_s, y_s, vx_s, vy_s, rays_s


# ─── NN forward pass (replicating the nested-array quirk) ──────────────────

def mat_dot_vec_col_quirk(w, feature):
    """
    Replicate mat_dot_vec_col(w, x, d=1) with the nested-array quirk.

    feature = [x_s, y_s, vx_s, vy_s, [s1, s2, ..., sk]]   (length 5)

    w has shape (n_rows, n_out).

    For i < len(feature)=5:
        if feature[i] is scalar: out += w[i] * scalar  (broadcast)
        if feature[i] is array:  out[:len(arr)] += w[i][:len(arr)] * arr  (element-wise, short wins)
    For i >= len(feature):
        out += w[i] * 1.0  (bias, d=1)

    Refs: L4784-4786, L4608-4617, L4591-4600
    """
    n_rows, n_out = w.shape
    out = np.zeros(n_out, dtype=np.float64)

    for i in range(n_rows):
        if i < 4:
            # Scalar features: x, y, vx, vy
            out += w[i] * feature[i]
        elif i == 4:
            # Sensor array — element-wise mul, shorter wins (L4610)
            sensors = feature[4]  # list of k floats
            k = len(sensors)
            # vec_mul: a.length <= b.length → a.map((ai,i) => ai*b[i])
            # Here a=sensors (len k), b=w[4] (len n_out). If k <= n_out: result len = k
            # Then vec_add zero-pads shorter to longer
            contrib = np.zeros(n_out, dtype=np.float64)
            n = min(k, n_out)
            for j in range(n):
                contrib[j] = w[i, j] * sensors[j]
            out += contrib
        else:
            # Rows beyond feature length: multiply by d=1 (bias rows)
            out += w[i] * 1.0

    return out


def relu(x):
    return np.maximum(x, 0)


def softmax(x):
    # Numerically stable softmax
    e = np.exp(x - np.max(x))
    return e / e.sum()


def nn_forward_quirk(feature, weights):
    """
    activate_nn then argmax (L15651-15673, L16042-16044).

    feature: [x_s, y_s, vx_s, vy_s, [s1,...,sk]]  — the quirky nested list
    weights: list of 3 np arrays [W1, W2, W3]
    activations: [relu, relu, softmax]

    Returns: action index (0-3)
    """
    activations = [relu, relu, softmax]
    x = feature
    for i, (w, act) in enumerate(zip(weights, activations)):
        if i == 0:
            # First layer: uses the quirky mat_dot_vec_col
            z = mat_dot_vec_col_quirk(w, x)
        else:
            # Subsequent layers: x is a flat numpy array, standard matmul
            # mat_dot_vec_col with d=1: w has (n_in+1) rows, last row = bias
            # z[j] = sum_i w[i,j]*x[i] + w[n_in,j]
            n_in = len(x)
            z = w[:n_in].T @ x + w[n_in]  # w[n_in] = bias row
        x = act(z)
    return int(np.argmax(x))


def nn_forward_standard(flat_feature, weights):
    """
    Standard forward pass for TRAINING (no quirk).
    flat_feature: np array of shape (4+k,) — [x, y, vx, vy, s1, ..., sk]
    weights: list of 3 np arrays [W1, W2, W3], each (n_in+1, n_out)
    Returns: action index (0-3)
    """
    x = flat_feature
    activations = [relu, relu, softmax]
    for w, act in zip(weights, activations):
        n_in = len(x)
        z = w[:n_in].T @ x + w[n_in]
        x = act(z)
    return int(np.argmax(x))


# ─── Track generation ──────────────────────────────────────────────────────

def generate_track(n_segments: int = 9, radius: float = 0.2, seed: Optional[int] = None):
    """
    Generate track lines matching create_track_page (L25999-26041).

    Competition mode: create_track_page("9", "0.2", track, "-1", "1") (L24644).

    Creates a regular polygon with n_segments vertices, expands left/right
    edges by `radius`, scales to [-1, 1].

    Returns: list of (x0, y0, x1, y1) line segments.
    """
    if seed is not None:
        rng = np.random.RandomState(seed)
    else:
        rng = np.random.RandomState()

    n = n_segments
    # reg_polygon(0, 0, 1, n) — (L8888-8896)
    track_pts = []
    for i in range(n):
        theta = 2 * math.pi * i / n
        track_pts.append((math.cos(theta), math.sin(theta)))

    # Compute perpendicular offsets for left/right edges (L26021-26026)
    left = []
    right = []
    for i in range(n):
        # perp[0] = track[(i+1)%n] - track[i]
        nxt = track_pts[(i + 1) % n]
        cur = track_pts[i]
        prv = track_pts[(i - 1 + n) % n]
        p0x = nxt[0] - cur[0]
        p0y = nxt[1] - cur[1]
        # perp[1] = track[i] - track[(i-1+n)%n]  (which is same direction)
        p1x = cur[0] - prv[0]
        p1y = cur[1] - prv[1]
        # perp[2] = 0.5 * ([-p0y, p0x] + [-p1y, p1x])
        p2x = 0.5 * (-p0y + (-p1y))
        p2y = 0.5 * (p0x + p1x)

        # Scale perpendicular to radius
        # First compute ext (bounding box) of track_pts
        ux, uy = unit_vec(p2x, p2y, 1.0)  # unit perp

        left.append((cur[0] + ux * radius, cur[1] + uy * radius))
        right.append((cur[0] - ux * radius, cur[1] - uy * radius))

    # Build line segments: alternating left[i]->left[i+1], right[i]->right[i+1]
    # Then scale to [-1, 1] from the bounding box (L26036-26041)
    all_pts = left + right
    xs = [p[0] for p in all_pts]
    ys = [p[1] for p in all_pts]
    ext_x = (min(xs), max(xs))
    ext_y = (min(ys), max(ys))

    def scale_x(v):
        return scale_to(v, ext_x[0], ext_x[1], -1, 1)

    def scale_y(v):
        return scale_to(v, ext_y[0], ext_y[1], -1, 1)

    lines = []
    for i in range(n):
        ni = (i + 1) % n
        # Left edge
        lines.append((
            scale_x(left[i][0]), scale_y(left[i][1]),
            scale_x(left[ni][0]), scale_y(left[ni][1])
        ))
        # Right edge
        lines.append((
            scale_x(right[i][0]), scale_y(right[i][1]),
            scale_x(right[ni][0]), scale_y(right[ni][1])
        ))

    return lines


# ─── Car state ──────────────────────────────────────────────────────────────

@dataclass
class Car:
    xc: float = 0.0
    yc: float = 0.0
    vx: float = 0.0
    vy: float = 0.0
    ct: int = 0           # crash cooldown timer
    ray: list = field(default_factory=list)
    score: float = 0.0
    dx: float = 2 * RC    # diameter = 0.06
    dy: float = 2 * RC


# ─── Simulator ──────────────────────────────────────────────────────────────

class Sim:
    """
    Single-car simulator for competition mode (comp=True, half=False, pure=False).
    Faithfully replicates yMain.js run_race() game loop.
    """

    def __init__(self, k: int = 7, track_lines: Optional[list] = None, seed: Optional[int] = None):
        """
        Args:
            k: number of sensor rays (odd, 1-29)
            track_lines: list of (x0, y0, x1, y1) segments. If None, generate random.
            seed: random seed for track generation.
        """
        assert k >= 1 and k <= 29 and k % 2 == 1, f"k must be odd in [1,29], got {k}"
        self.k = k

        if track_lines is None:
            self.lines = generate_track(n_segments=9, radius=0.2, seed=seed)
        else:
            self.lines = list(track_lines)

        self.m = len(self.lines)
        self.car = Car(ray=[0.0] * k)
        self._init_car()
        self.frame = 0

    def _init_car(self):
        """Initialize car position and velocity from track lines (L24679-24686)."""
        m = self.m
        i = 0  # car index 0
        l = self.lines
        # Position: midpoint of first two consecutive lines' start points
        # L24679-24680: xc = 0.5*(lines[0][0] + lines[1][0]), yc = 0.5*(lines[0][1] + lines[1][1])
        self.car.xc = 0.5 * (l[(2 * i) % m][0] + l[(2 * i + 1) % m][0])
        self.car.yc = 0.5 * (l[(2 * i) % m][1] + l[(2 * i + 1) % m][1])
        # Next midpoint (L24681-24682)
        xnc = 0.5 * (l[(2 * i + 2) % m][0] + l[(2 * i + 3) % m][0])
        ync = 0.5 * (l[(2 * i + 2) % m][1] + l[(2 * i + 3) % m][1])
        # Initial velocity: unit vector toward next midpoint, magnitude = (max+min)/2 (L24685)
        init_speed = (VMAX + VMIN) / 2  # 0.00505
        self.car.vx, self.car.vy = unit_vec(xnc - self.car.xc, ync - self.car.yc, init_speed)
        self.car.ct = 0
        self.car.score = 0.0
        self.car.ray = [0.0] * self.k
        self.frame = 0
        # Compute initial sensors
        self._update_sensors()

    def reset(self, track_lines: Optional[list] = None, seed: Optional[int] = None):
        """Reset simulator with optionally new track."""
        if track_lines is not None:
            self.lines = list(track_lines)
            self.m = len(self.lines)
        elif seed is not None:
            self.lines = generate_track(n_segments=9, radius=0.2, seed=seed)
            self.m = len(self.lines)
        self.car = Car(ray=[0.0] * self.k)
        self._init_car()
        return self.get_state()

    def get_state(self):
        """Return current state as dict."""
        c = self.car
        return {
            'xc': c.xc, 'yc': c.yc,
            'vx': c.vx, 'vy': c.vy,
            'ct': c.ct,
            'ray': list(c.ray),
            'score': c.score,
            'frame': self.frame,
        }

    def get_feature_quirky(self):
        """
        Build the quirky nested feature vector exactly as JS does (L24856-24859).
        Returns: [x_s, y_s, vx_s, vy_s, [s1_s, ..., sk_s]]
        """
        c = self.car
        x_s, y_s, vx_s, vy_s, rays_s = scale_features(c.xc, c.yc, c.vx, c.vy, c.ray)
        return [x_s, y_s, vx_s, vy_s, rays_s]

    def get_feature_flat(self):
        """
        Build a flat feature vector for standard training.
        Returns: np.array of shape (4+k,) — [x_s, y_s, vx_s, vy_s, s1_s, ..., sk_s]
        """
        c = self.car
        x_s, y_s, vx_s, vy_s, rays_s = scale_features(c.xc, c.yc, c.vx, c.vy, c.ray)
        return np.array([x_s, y_s, vx_s, vy_s] + rays_s, dtype=np.float64)

    def step(self, action: int) -> tuple[dict, float, bool]:
        """
        Advance one frame with the given action.

        Returns: (state_dict, reward_this_step, done)
            reward = Euclidean distance traveled this frame
            done = True if frame >= 5000
        """
        c = self.car

        # Save previous position (L24723-24724)
        px, py = c.xc, c.yc

        # ── 1. Position update (L24725-24728) ──
        if c.ct == 0:
            c.xc += c.vx
            c.yc += c.vy

        # ── 2. Wall collision (L24729-24743) ──
        if c.xc + 0.5 * c.dx >= BD or c.xc - 0.5 * c.dx <= -BD:
            c.xc = clamp(c.xc, -BD + 0.5 * c.dx, BD - 0.5 * c.dx)
            if c.ct == 0:
                c.vx *= -DCC
                c.ct = REST
        if c.yc + 0.5 * c.dy >= BD or c.yc - 0.5 * c.dy <= -BD:
            c.yc = clamp(c.yc, -BD + 0.5 * c.dy, BD - 0.5 * c.dy)
            if c.ct == 0:
                c.vy *= -DCC
                c.ct = REST

        # ── 3. Car-car collision — SKIPPED in competition mode ──

        # ── 4. Obstacle (track edge) collision (L24762-24776) ──
        for seg in self.lines:
            sx, sy, ex, ey = seg
            ptx, pty = closest_point_on_segment(c.xc, c.yc, sx, sy, ex, ey)
            dc = vec_norm(c.xc - ptx, c.yc - pty)
            if dc < c.dx / 2:  # dc < rc = 0.03
                if c.ct == 0:
                    rvx, rvy = reflect_vec(c.vx, c.vy, c.xc - ptx, c.yc - pty)
                    c.vx = rvx * DCC
                    c.vy = rvy * DCC
                    c.ct = REST
                # Push away from edge (L24773-24774)
                if dc > 0:
                    c.xc += (c.xc - ptx) / dc * (c.dx - dc * 2) / 2
                    c.yc += (c.yc - pty) / dc * (c.dy - dc * 2) / 2

        # ── 5. Control / Action (L24777-24801) ──
        if c.ct == 0:
            if action == LEFT:
                nvx, nvy = rotate_angle(c.vx, c.vy, DA)
                c.vx = nvx * TCC
                c.vy = nvy * TCC
            elif action == RIGHT:
                nvx, nvy = rotate_angle(c.vx, c.vy, -DA)
                c.vx = nvx * TCC
                c.vy = nvy * TCC
            elif action == SPEED_UP:
                c.vx *= (1 + ACC)
                c.vy *= (1 + ACC)
            # else NO_ACT: do nothing

        # ── 6. Speed clamping (L24803-24812) ──
        speed = vec_norm(c.vx, c.vy)
        if speed < SPEED_MIN:
            c.vx, c.vy = unit_vec(c.vx, c.vy, SPEED_MIN)
        elif speed > SPEED_MAX:
            c.vx, c.vy = unit_vec(c.vx, c.vy, SPEED_MAX)

        # ── 7. Sensor raycast (L24814-24846) ──
        self._update_sensors()

        # ── 8. Cooldown decrement (L24852) ──
        c.ct = max(c.ct - 1, 0)

        # ── 9. Score accumulation (L24891) ──
        dist_moved = vec_norm(c.xc - px, c.yc - py)
        c.score += dist_moved

        self.frame += 1
        done = self.frame >= 5000

        return self.get_state(), dist_moved, done

    def _update_sensors(self):
        """
        Raycast sensors (L24814-24846).

        k rays spanning 180° FOV centered on velocity direction.
        First ray: -90° from velocity (left).
        Last ray:  +90° from velocity (right).
        Step: pi/(k-1) for k>1, 0 rotation for k==1.

        Each ray finds nearest intersection with walls and track edges.
        """
        c = self.car
        k = self.k

        if k <= 1:
            dq = 0.0
        else:
            dq = math.pi / (k - 1)

        # Starting direction: velocity rotated -90° (L24816)
        if k > 1:
            dvx, dvy = rotate_angle(c.vx, c.vy, -math.pi / 2)
        else:
            dvx, dvy = c.vx, c.vy

        # Max possible distance (L24819)
        max_dist = abs(BD - (-BD)) + abs(BD - (-BD))  # = 4.0

        # Build list of segments to test against (L24820-24826)
        # 4 boundary walls
        walls = [
            (-BD, -BD, -BD, BD),    # left wall
            (BD, -BD, BD, BD),      # right wall
            (-BD, -BD, BD, -BD),    # bottom wall
            (-BD, BD, BD, BD),      # top wall
        ]

        for j in range(k):
            md = max_dist
            # Test against walls
            for wx0, wy0, wx1, wy1 in walls:
                pt = ray_intersect_seg(c.xc, c.yc, dvx, dvy, wx0, wy0, wx1, wy1)
                if pt is not None:
                    d = vec_norm(pt[0] - c.xc, pt[1] - c.yc)
                    if d < md:
                        md = d

            # Test against track edges
            for sx, sy, ex, ey in self.lines:
                pt = ray_intersect_seg(c.xc, c.yc, dvx, dvy, sx, sy, ex, ey)
                if pt is not None:
                    d = vec_norm(pt[0] - c.xc, pt[1] - c.yc)
                    if d < md:
                        md = d

            # No car-car sensors in competition mode

            c.ray[j] = md
            # Rotate to next ray direction (L24845)
            dvx, dvy = rotate_angle(dvx, dvy, dq)

    def rollout(self, policy_fn, max_frames: int = 5000, render: bool = False):
        """
        Run a full episode.

        Args:
            policy_fn: callable(feature_quirky) -> action (0-3)
                       OR callable(feature_flat) -> action, depending on your preference.
                       We pass the quirky feature by default for JS-compatible NN inference.
            max_frames: number of frames (default 5000 = competition)
            render: if True, print status every 500 frames

        Returns: total score (Euclidean distance)
        """
        total = 0.0
        for f in range(max_frames):
            feat = self.get_feature_quirky()
            action = policy_fn(feat)
            state, reward, done = self.step(action)
            total += reward
            if render and (f + 1) % 500 == 0:
                print(f"  frame {f+1:5d}  score={total:.4f}  ct={self.car.ct}  "
                      f"speed={vec_norm(self.car.vx, self.car.vy):.6f}")
            if done:
                break
        return total

    def rollout_flat(self, policy_fn, max_frames: int = 5000):
        """
        Rollout using flat features (for standard-matmul trained networks).
        policy_fn: callable(np.array of shape (4+k,)) -> action (0-3)
        """
        total = 0.0
        for f in range(max_frames):
            feat = self.get_feature_flat()
            action = policy_fn(feat)
            state, reward, done = self.step(action)
            total += reward
            if done:
                break
        return total


# ─── Weight serialization (for export to JS format) ────────────────────────

def serialize_weights(weights: list[np.ndarray]) -> str:
    """
    Serialize network weights to the JS submission format.

    Each weight matrix: (n_in+1) rows x n_out columns.
    Rows = input weights + bias row.
    Layers separated by "-----".

    Ref: RECON.md "Network Serialization Format" section.
    """
    parts = []
    for w in weights:
        rows = []
        for i in range(w.shape[0]):
            rows.append(",".join(f"{v:.6f}" for v in w[i]))
        parts.append("\n".join(rows))
    return "\n-----\n".join(parts)


def parse_weights(text: str) -> list[np.ndarray]:
    """Parse JS weight text back into list of numpy arrays."""
    layers = text.strip().split("-----")
    weights = []
    for layer_text in layers:
        layer_text = layer_text.strip()
        if not layer_text:
            continue
        rows = []
        for line in layer_text.split("\n"):
            line = line.strip()
            if line:
                rows.append([float(x) for x in line.split(",")])
        weights.append(np.array(rows, dtype=np.float64))
    return weights


# ─── Quick self-test ────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("=== sim.py self-test ===")

    # Test 1: Constants
    print(f"SPEED_MIN={SPEED_MIN}, SPEED_MAX={SPEED_MAX}, SC={SC}")
    assert SPEED_MIN == 0.0002
    assert SPEED_MAX == 0.02
    assert SC == 2.0

    # Test 2: rotate_angle
    vx, vy = 0.01, 0.0
    rx, ry = rotate_angle(vx, vy, math.pi / 2)
    assert abs(rx) < 1e-10 and abs(ry - 0.01) < 1e-10, f"rotate failed: {rx},{ry}"

    # Test 3: reflect
    rx, ry = reflect_vec(1, 0, 0, 1)  # reflect (1,0) on normal (0,1) → (1,0)
    assert abs(rx - 1) < 1e-10 and abs(ry) < 1e-10
    rx, ry = reflect_vec(1, 0, 1, 0)  # reflect (1,0) on normal (1,0) → (-1,0)
    assert abs(rx + 1) < 1e-10 and abs(ry) < 1e-10

    # Test 4: Feature scaling
    x_s, y_s, vx_s, vy_s, _ = scale_features(0, 0, 0.01, 0, [1.0])
    assert abs(x_s - 0.5) < 1e-10  # 0 maps to 0.5 in [0,1]
    assert abs(vx_s - 0.005) < 1e-10  # 0.01 / 2 = 0.005

    # Test 5: Generate track
    lines = generate_track(n_segments=9, radius=0.2, seed=42)
    print(f"Generated track with {len(lines)} segments")
    assert len(lines) == 18  # 9 left + 9 right

    # Test 6: Simulator init & step
    sim = Sim(k=7, seed=42)
    state = sim.get_state()
    print(f"Initial pos=({state['xc']:.4f}, {state['yc']:.4f}), "
          f"vel=({state['vx']:.6f}, {state['vy']:.6f})")

    # Run 100 frames with SPEED_UP
    total = 0.0
    for _ in range(100):
        s, r, d = sim.step(SPEED_UP)
        total += r
    print(f"After 100 SPEED_UP frames: score={total:.4f}, "
          f"pos=({s['xc']:.4f}, {s['yc']:.4f})")

    # Test 7: NN forward pass with random weights
    rng = np.random.RandomState(0)
    k = 7
    W1 = rng.randn(k + 5, 100) * 0.1  # (12, 100)
    W2 = rng.randn(101, 100) * 0.1     # (101, 100)
    W3 = rng.randn(101, 4) * 0.1       # (101, 4)
    weights = [W1, W2, W3]

    feat = sim.get_feature_quirky()
    action = nn_forward_quirk(feat, weights)
    print(f"NN quirky action={action} (random weights)")
    assert 0 <= action <= 3

    # Test 8: Serialization round-trip
    text = serialize_weights(weights)
    weights2 = parse_weights(text)
    for w1, w2 in zip(weights, weights2):
        assert w1.shape == w2.shape
        assert np.allclose(w1, w2, atol=1e-5)
    print("Serialization round-trip OK")

    # Test 9: Full rollout with random NN
    sim2 = Sim(k=7, seed=123)
    def random_policy(feat):
        return nn_forward_quirk(feat, weights)
    score = sim2.rollout(random_policy, max_frames=5000, render=True)
    print(f"\nFull rollout score (random NN): {score:.4f}")

    print("\n=== All tests passed ===")
