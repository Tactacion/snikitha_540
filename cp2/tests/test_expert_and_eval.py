"""Unit tests for expert.py policies and the eval.py evaluation loops (tiny runs only)."""
import numpy as np
import pytest

import eval as ev
import expert
import sim

K = 7


def features(sensors, k=K):
    return np.array([0.5, 0.5, 0.005, 0.0] + list(sensors), dtype=float)


# --- heuristic expert -------------------------------------------------------------------------

def test_all_clear_speeds_up():
    assert expert.heuristic_action(features([1.0] * K), K) == sim.SPEED_UP


def test_blocked_ahead_turns_toward_the_more_open_side():
    blocked_left_open = [0.9, 0.9, 0.9, 0.01, 0.3, 0.3, 0.3]
    assert expert.heuristic_action(features(blocked_left_open), K) == sim.LEFT
    blocked_right_open = list(reversed(blocked_left_open))
    assert expert.heuristic_action(features(blocked_right_open), K) == sim.RIGHT


def test_obstacle_close_on_one_side_steers_away():
    assert expert.heuristic_action(features([0.03, 0.5, 0.5, 1.0, 0.5, 0.5, 0.5]), K) == sim.RIGHT
    assert expert.heuristic_action(features([0.5, 0.5, 0.5, 1.0, 0.5, 0.5, 0.03]), K) == sim.LEFT


@pytest.mark.parametrize("k", [1, 3, 7, 15])
def test_heuristic_always_returns_a_valid_action(k):
    rng = np.random.default_rng(k)
    for _ in range(200):
        assert expert.heuristic_action(features(rng.uniform(0, 2, k), k), k) in expert.ACTIONS


# --- MPC expert ------------------------------------------------------------------------------

def test_mpc_returns_a_valid_action_for_live_states():
    s = sim.Sim(k=5, seed=0)
    for _ in range(5):
        c = s.car
        a = expert.mpc_action(c.xc, c.yc, c.vx, c.vy, c.ct, s.lines, depth=1, horizon=5)
        assert a in expert.ACTIONS
        s.step(a)


# --- eval loops ---------------------------------------------------------------------------------

def test_eval_network_returns_one_score_and_crash_count_per_seed():
    rng = np.random.default_rng(0)
    weights = [rng.normal(size=(6, 8)), rng.normal(size=(9, 8)), rng.normal(size=(9, 4))]
    scores, crashes, counts = ev.eval_network(weights, k=3, seeds=range(2), max_frames=50, verbose=False)
    assert scores.shape == (2,) and crashes.shape == (2,)
    assert (scores >= 0).all() and (crashes >= 0).all()
    assert sum(counts.values()) == 100


def test_eval_network_score_matches_a_manual_rollout():
    rng = np.random.default_rng(1)
    weights = [rng.normal(size=(6, 8)), rng.normal(size=(9, 8)), rng.normal(size=(9, 4))]
    scores, _, _ = ev.eval_network(weights, k=3, seeds=[4], max_frames=30, verbose=False)
    s = sim.Sim(k=3, seed=4)
    for _ in range(30):
        s.step(sim.nn_forward_quirk(s.get_feature_quirky(), weights))
    assert scores[0] == pytest.approx(s.car.score)


def test_eval_expert_runs_a_short_baseline():
    scores = ev.eval_expert(k=3, seeds=range(1), max_frames=5, depth=1, horizon=3)
    assert scores.shape == (1,) and scores[0] > 0
