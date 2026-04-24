"""
expert.py — Expert policies for CP2 data collection.

Crash economics (user-verified):
  - 1 crash = 500 frozen frames + ~84 frames to recover speed = ~584 frames ≈ 12% of 5000
  - 1 false-positive turn = TCC penalty = 0.9875x speed = ~1.25% loss for ONE frame
  - Asymmetry: 12% vs 1.25% → expert must be HEAVILY crash-averse

Two experts:
1. heuristic_action(): fast sensor-based reactive control (~0μs per call)
2. mpc_action():       lightweight sim lookahead, depth-3 tree search (~2ms per call)
"""

from __future__ import annotations
import math
import numpy as np
from sim import (
    LEFT, RIGHT, SPEED_UP, NO_ACT,
    RC, ACC, DCC, TCC, VMIN, VMAX, DA, REST, BD, SC,
    SPEED_MIN, SPEED_MAX,
    rotate_angle, vec_norm, unit_vec, reflect_vec, clamp,
    closest_point_on_segment, Sim, scale_features,
)

ACTIONS = [LEFT, RIGHT, SPEED_UP, NO_ACT]


# ═══════════════════════════════════════════════════════════════════════════
# 1. Heuristic Expert (sensor-based reactive, crash-averse)
# ═══════════════════════════════════════════════════════════════════════════

def heuristic_action(feature_flat: np.ndarray, k: int) -> int:
    """
    Fast sensor-based reactive expert. Heavily crash-averse.

    feature_flat: np array [x_s, y_s, vx_s, vy_s, s1_s, ..., sk_s]
                  all in feature space (scaled to [0,1] / divided by 2).
    k: number of sensors.

    Sensor layout (180° FOV):
      index 0     = leftmost  (-90° from velocity heading)
      index k//2  = forward   (straight ahead)
      index k-1   = rightmost (+90° from velocity heading)

    Thresholds are deliberately wide — a false turn costs ~1.25% for one
    frame, but a crash costs ~12%. We err on the side of turning.
    """
    sensors = feature_flat[4:]  # k values

    mid = k // 2  # forward sensor index

    # ── Compute directional clearances ──
    # Forward cone: ~30° around forward direction
    cone = max(1, k // 6)
    lo, hi = max(0, mid - cone), min(k, mid + cone + 1)
    forward_avg = float(np.mean(sensors[lo:hi]))
    forward_min = float(np.min(sensors[lo:hi]))

    # Left side clearance (sensors 0..mid-1)
    left_avg = float(np.mean(sensors[:mid])) if mid > 0 else 999.0
    left_min = float(np.min(sensors[:mid])) if mid > 0 else 999.0
    # Right side clearance (sensors mid+1..k-1)
    right_avg = float(np.mean(sensors[mid + 1:])) if mid < k - 1 else 999.0
    right_min = float(np.min(sensors[mid + 1:])) if mid < k - 1 else 999.0

    # Overall minimum across all sensors
    all_min = float(np.min(sensors))

    # ── Decision thresholds (feature-space distances) ──
    # feature-space 0.015 = internal 0.03 = exactly car radius RC
    # feature-space 0.06 = internal 0.12 ≈ 4× car radius
    # feature-space 0.20 = internal 0.40 ≈ ~20 frames of max-speed travel
    EMERGENCY = 0.015   # within 1 car radius — imminent crash
    DANGER    = 0.06    # within 4 car radii — must turn
    CAUTION   = 0.20    # approaching — prefer turning to speeding up

    # ── Emergency: within car radius of obstacle ──
    if forward_min < EMERGENCY:
        return RIGHT if left_avg < right_avg else LEFT

    # ── Danger zone: any sensor below threshold ──
    if forward_min < DANGER:
        return RIGHT if left_avg < right_avg else LEFT

    # ── Lateral danger: obstacle to one side, steer away ──
    if left_min < DANGER:
        return RIGHT
    if right_min < DANGER:
        return LEFT

    # ── Caution zone: approaching obstacle ahead ──
    if forward_avg < CAUTION:
        return RIGHT if left_avg < right_avg else LEFT

    # ── Center correction: steer toward more space ──
    imbalance = left_avg - right_avg
    if abs(imbalance) > 0.08:
        return RIGHT if imbalance < 0 else LEFT

    # ── All clear: speed up ──
    return SPEED_UP


# ═══════════════════════════════════════════════════════════════════════════
# 2. MPC Expert (lightweight sim lookahead)
# ═══════════════════════════════════════════════════════════════════════════

def _lightweight_step(xc, yc, vx, vy, ct, action, lines):
    """
    One physics step without raycasting. Returns (xc, yc, vx, vy, ct, dist, crashed).
    Matches sim.py step() exactly for physics.
    """
    dx = 2 * RC  # 0.06
    crashed = False

    px, py = xc, yc

    # 1. Position update
    if ct == 0:
        xc += vx
        yc += vy

    # 2. Wall collision
    if xc + 0.5 * dx >= BD or xc - 0.5 * dx <= -BD:
        xc = clamp(xc, -BD + 0.5 * dx, BD - 0.5 * dx)
        if ct == 0:
            vx *= -DCC
            ct = REST
            crashed = True
    if yc + 0.5 * dx >= BD or yc - 0.5 * dx <= -BD:
        yc = clamp(yc, -BD + 0.5 * dx, BD - 0.5 * dx)
        if ct == 0:
            vy *= -DCC
            ct = REST
            crashed = True

    # 3. Track edge collision
    for seg in lines:
        sx, sy, ex, ey = seg
        ptx, pty = closest_point_on_segment(xc, yc, sx, sy, ex, ey)
        dc = vec_norm(xc - ptx, yc - pty)
        if dc < dx / 2:  # dc < 0.03
            if ct == 0:
                rvx, rvy = reflect_vec(vx, vy, xc - ptx, yc - pty)
                vx = rvx * DCC
                vy = rvy * DCC
                ct = REST
                crashed = True
            if dc > 0:
                xc += (xc - ptx) / dc * (dx - dc * 2) / 2
                yc += (yc - pty) / dc * (dx - dc * 2) / 2

    # 4. Action (only if not crashed / in cooldown)
    if ct == 0:
        if action == LEFT:
            nvx, nvy = rotate_angle(vx, vy, DA)
            vx = nvx * TCC
            vy = nvy * TCC
        elif action == RIGHT:
            nvx, nvy = rotate_angle(vx, vy, -DA)
            vx = nvx * TCC
            vy = nvy * TCC
        elif action == SPEED_UP:
            vx *= (1 + ACC)
            vy *= (1 + ACC)

    # 5. Speed clamp
    speed = vec_norm(vx, vy)
    if speed < SPEED_MIN:
        vx, vy = unit_vec(vx, vy, SPEED_MIN)
    elif speed > SPEED_MAX:
        vx, vy = unit_vec(vx, vy, SPEED_MAX)

    # 6. Cooldown decrement
    ct = max(ct - 1, 0)

    dist_moved = vec_norm(xc - px, yc - py)
    return xc, yc, vx, vy, ct, dist_moved, crashed


def mpc_action(
    xc: float, yc: float, vx: float, vy: float, ct: int,
    lines: list,
    depth: int = 3,
    horizon: int = 40,
    crash_penalty: float = 0.6,
) -> int:
    """
    Tree-search MPC expert. Strongly crash-averse.

    Exhaustively tries all 4^depth action prefixes, then uses SPEED_UP
    for the remaining (horizon - depth) steps.

    crash_penalty calibration:
      At max speed (0.02 internal), 40 frames ≈ 0.8 distance.
      One crash = 500 frozen frames = ~10 distance units lost.
      crash_penalty=0.6 per crash within the 40-frame horizon means
      the MPC will reject ANY prefix that causes a crash unless
      the crash-free alternative is >0.6 worse. Since max distance
      in 40 frames is ~0.8, crashing is almost never worth it.

    Args:
        xc, yc, vx, vy, ct: current car state (internal coords)
        lines: track edge segments
        depth: tree search depth (4^depth candidates). 3 → 64 candidates.
        horizon: total lookahead frames (30-50 recommended)
        crash_penalty: extra penalty per crash within horizon

    Returns: best first action (0-3)
    """
    # Generate all action prefixes of length `depth`
    n_candidates = 4 ** depth
    prefixes = []
    for c in range(n_candidates):
        prefix = []
        val = c
        for _ in range(depth):
            prefix.append(val % 4)
            val //= 4
        prefixes.append(prefix)

    best_score = -float('inf')
    best_action = SPEED_UP

    for prefix in prefixes:
        sx, sy, svx, svy, sct = xc, yc, vx, vy, ct
        total_dist = 0.0
        n_crashes = 0

        # Execute prefix actions
        for a in prefix:
            sx, sy, svx, svy, sct, d, crashed = _lightweight_step(
                sx, sy, svx, svy, sct, a, lines)
            total_dist += d
            if crashed:
                n_crashes += 1

        # Execute remaining steps with SPEED_UP
        for _ in range(horizon - depth):
            sx, sy, svx, svy, sct, d, crashed = _lightweight_step(
                sx, sy, svx, svy, sct, SPEED_UP, lines)
            total_dist += d
            if crashed:
                n_crashes += 1

        score = total_dist - crash_penalty * n_crashes
        if score > best_score:
            best_score = score
            best_action = prefix[0]

    return best_action


# ═══════════════════════════════════════════════════════════════════════════
# 3. Combined expert: heuristic + MPC verification
# ═══════════════════════════════════════════════════════════════════════════

def combined_action(
    feature_flat: np.ndarray, k: int,
    xc: float, yc: float, vx: float, vy: float, ct: int,
    lines: list,
    use_mpc: bool = True,
) -> int:
    """
    Use heuristic first, verify with MPC if crash risk is detected.
    Falls back to MPC when sensors indicate danger.

    MPC is used more aggressively than before — CAUTION threshold is wide
    because the cost of calling MPC (~2ms) is negligible vs crash cost (~12%).
    """
    h_action = heuristic_action(feature_flat, k)

    if not use_mpc:
        return h_action

    # Check if sensors indicate any danger
    sensors = feature_flat[4:]
    mid = k // 2
    cone = max(1, k // 6)
    lo, hi = max(0, mid - cone), min(k, mid + cone + 1)
    forward_min = float(np.min(sensors[lo:hi]))
    all_min = float(np.min(sensors))

    # Use MPC when ANY sensor is below caution threshold
    # (wider gate: better safe than sorry)
    if forward_min < 0.25 or all_min < 0.10:
        return mpc_action(xc, yc, vx, vy, ct, lines, depth=3, horizon=40)

    return h_action


# ═══════════════════════════════════════════════════════════════════════════
# Self-test
# ═══════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    print("=== expert.py self-test ===")

    # Create sim and run with heuristic expert
    sim = Sim(k=7, seed=42)

    def heuristic_policy(feat_quirky):
        flat = np.array(feat_quirky[:4] + feat_quirky[4])
        return heuristic_action(flat, 7)

    score_h = sim.rollout(heuristic_policy, max_frames=5000, render=True)
    print(f"\nHeuristic expert score: {score_h:.4f}")

    # Run with MPC expert (depth=3, horizon=40)
    sim2 = Sim(k=7, seed=42)

    def mpc_policy(feat_quirky):
        c = sim2.car
        return mpc_action(c.xc, c.yc, c.vx, c.vy, c.ct, sim2.lines,
                          depth=3, horizon=40)

    print("\nRunning MPC expert (depth=3, horizon=40)...")
    score_m = sim2.rollout(mpc_policy, max_frames=5000, render=True)
    print(f"\nMPC expert score: {score_m:.4f}")

    # Run combined expert
    sim3 = Sim(k=7, seed=42)

    def combined_policy(feat_quirky):
        flat = np.array(feat_quirky[:4] + feat_quirky[4])
        c = sim3.car
        return combined_action(flat, 7, c.xc, c.yc, c.vx, c.vy, c.ct,
                               sim3.lines, use_mpc=True)

    print("\nRunning combined expert...")
    score_c = sim3.rollout(combined_policy, max_frames=5000, render=True)
    print(f"\nCombined expert score: {score_c:.4f}")

    print(f"\n{'='*50}")
    print(f"Heuristic: {score_h:.4f}")
    print(f"MPC:       {score_m:.4f}")
    print(f"Combined:  {score_c:.4f}")
    print("=== expert.py tests done ===")
