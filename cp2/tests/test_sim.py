"""Unit tests for the Sim class, track generation and the network helpers in sim.py."""
import math
import random

import numpy as np
import pytest

import sim


@pytest.fixture
def s():
    return sim.Sim(k=7, seed=0)


def speed(c):
    return math.hypot(c.vx, c.vy)


# --- construction / reset ------------------------------------------------------------------

@pytest.mark.parametrize("k", [0, 2, 31])
def test_sensor_count_must_be_odd_and_in_range(k):
    with pytest.raises(AssertionError):
        sim.Sim(k=k)


def test_reset_returns_a_fresh_state(s):
    for _ in range(20):
        s.step(sim.SPEED_UP)
    state = s.reset()
    assert state["frame"] == 0 and state["score"] == 0.0 and state["ct"] == 0
    assert len(state["ray"]) == 7 and all(0 < r <= 4.0 for r in state["ray"])
    assert math.hypot(state["vx"], state["vy"]) == pytest.approx((sim.VMAX + sim.VMIN) / 2)


def test_car_starts_between_the_first_two_track_lines(s):
    l0, l1 = s.lines[0], s.lines[1]
    assert (s.car.xc, s.car.yc) == pytest.approx((0.5 * (l0[0] + l1[0]), 0.5 * (l0[1] + l1[1])))


def test_track_has_two_edges_per_segment_inside_the_arena():
    lines = sim.generate_track(9, 0.2, seed=1)
    assert len(lines) == 18
    coords = np.array(lines)
    assert coords.min() >= -1 - 1e-12 and coords.max() <= 1 + 1e-12


def test_flat_feature_has_four_plus_k_values(s):
    f = s.get_feature_flat()
    assert f.shape == (11,)
    q = s.get_feature_quirky()
    assert np.allclose(f, q[:4] + q[4])


# --- step: determinism, bounds, termination -------------------------------------------------------

def test_same_actions_give_identical_trajectories():
    a, b = sim.Sim(k=5, seed=3), sim.Sim(k=5, seed=3)
    rng = random.Random(0)
    for _ in range(300):
        act = rng.randrange(4)
        assert a.step(act) == b.step(act)


def test_state_stays_valid_under_random_actions(s):
    """Over many frames the car stays inside the arena, speed stays within its clamp,
    sensors stay within the maximum ray length, and nothing becomes NaN."""
    rng = random.Random(1)
    for _ in range(2000):
        st, reward, _ = s.step(rng.randrange(4))
        c = s.car
        assert -1 + sim.RC - 1e-9 <= c.xc <= 1 - sim.RC + 1e-9
        assert -1 + sim.RC - 1e-9 <= c.yc <= 1 - sim.RC + 1e-9
        assert sim.SPEED_MIN - 1e-12 <= speed(c) <= sim.SPEED_MAX + 1e-12
        assert all(0 <= r <= 4.0 for r in c.ray)
        assert reward >= 0 and all(np.isfinite([c.xc, c.yc, c.vx, c.vy]))


def test_score_is_the_sum_of_per_step_distances(s):
    total = sum(s.step(sim.NO_ACT)[1] for _ in range(100))
    assert s.car.score == pytest.approx(total)


def test_episode_ends_exactly_at_frame_5000(s):
    for _ in range(4999):
        _, _, done = s.step(sim.NO_ACT)
        assert not done
    _, _, done = s.step(sim.NO_ACT)
    assert done and s.frame == 5000


# --- actions ------------------------------------------------------------------------------------

def test_speed_up_multiplies_speed_until_the_clamp(s):
    v0 = speed(s.car)
    s.step(sim.SPEED_UP)
    assert speed(s.car) == pytest.approx(v0 * 1.025)


def test_turning_rotates_and_slows(s):
    v0, ang0 = speed(s.car), math.atan2(s.car.vy, s.car.vx)
    s.step(sim.LEFT)
    assert speed(s.car) == pytest.approx(v0 * sim.TCC)
    assert math.remainder(math.atan2(s.car.vy, s.car.vx) - ang0, 2 * math.pi) == pytest.approx(sim.DA)


def test_wall_crash_bounces_slows_and_freezes_controls():
    """Driving into the right wall: vx flips and is scaled by DCC, the cooldown starts,
    and steering is ignored while it runs."""
    s = sim.Sim(k=3, track_lines=[(5, 5, 6, 6)])  # one far-away segment, so only walls matter
    s.car.xc, s.car.yc, s.car.vx, s.car.vy = 0.965, 0.0, 0.01, 0.0
    s.step(sim.NO_ACT)
    assert s.car.ct == sim.REST - 1
    assert s.car.vx == pytest.approx(-0.01 * sim.DCC)
    vx, vy = s.car.vx, s.car.vy
    s.step(sim.LEFT)
    assert (s.car.vx, s.car.vy) == (vx, vy)


# --- network helpers -----------------------------------------------------------------------------

def test_softmax_is_a_probability_vector_and_stable():
    p = sim.softmax(np.array([1000.0, 1000.0, 0.0]))
    assert p.sum() == pytest.approx(1.0) and p[0] == pytest.approx(0.5)


def test_standard_forward_pass_picks_the_biased_action():
    """Zero weights with a bias favouring output 2 -> action SPEED_UP."""
    w1, w2, w3 = np.zeros((12, 4)), np.zeros((5, 4)), np.zeros((5, 4))
    w3[4, 2] = 1.0
    assert sim.nn_forward_standard(np.ones(11), [w1, w2, w3]) == sim.SPEED_UP


def test_quirky_first_layer_uses_sensors_elementwise():
    """Row 4 multiplies the sensor list element-wise (shorter length wins), rows after it are bias."""
    w = np.zeros((6, 3))
    w[4] = [1.0, 10.0, 100.0]
    w[5] = [0.5, 0.5, 0.5]
    out = sim.mat_dot_vec_col_quirk(w, [0, 0, 0, 0, [2.0, 3.0]])
    assert out.tolist() == [2.5, 30.5, 0.5]


def test_weights_round_trip_through_the_js_text_format():
    rng = np.random.default_rng(0)
    weights = [rng.normal(size=(12, 8)), rng.normal(size=(9, 8)), rng.normal(size=(9, 4))]
    back = sim.parse_weights(sim.serialize_weights(weights))
    assert [w.shape for w in back] == [w.shape for w in weights]
    assert all(np.allclose(a, b, atol=5e-7) for a, b in zip(weights, back))
