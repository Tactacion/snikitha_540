"""
eval.py — Step 6: Evaluate trained network and iterate.

Runs the trained network on diverse seeds, reports detailed stats,
and compares against expert baseline.
"""

import os
import sys
import argparse
import time
import numpy as np
from collections import Counter

sys.path.insert(0, os.path.dirname(__file__))
from sim import (
    Sim, nn_forward_quirk, serialize_weights, parse_weights,
    vec_norm, LEFT, RIGHT, SPEED_UP, NO_ACT,
)
from expert import mpc_action, heuristic_action

ACTION_NAMES = {0: "LEFT", 1: "RIGHT", 2: "SPEED_UP", 3: "NO_ACT"}


def eval_network(weights, k=7, seeds=range(50), max_frames=5000, verbose=True):
    """Evaluate network on multiple seeds."""
    scores = []
    crashes_list = []
    action_counts = Counter()

    for seed in seeds:
        sim = Sim(k=k, seed=seed)
        n_crashes = 0
        for frame in range(max_frames):
            feat = sim.get_feature_quirky()
            action = nn_forward_quirk(feat, weights)
            action_counts[action] += 1
            ct_before = sim.car.ct
            sim.step(action)
            if ct_before == 0 and sim.car.ct > 0:
                n_crashes += 1
        scores.append(sim.car.score)
        crashes_list.append(n_crashes)
        if verbose and (seed % 10 == 0 or n_crashes > 0):
            status = "CRASH" if n_crashes > 0 else "OK"
            print(f"    seed {seed:3d}: score={sim.car.score:7.2f}  crashes={n_crashes}  {status}")

    return np.array(scores), np.array(crashes_list), action_counts


def eval_expert(k=7, seeds=range(50), max_frames=5000, depth=3, horizon=40):
    """Run MPC expert baseline for comparison."""
    scores = []
    for seed in seeds:
        sim = Sim(k=k, seed=seed)
        for frame in range(max_frames):
            c = sim.car
            action = mpc_action(c.xc, c.yc, c.vx, c.vy, c.ct, sim.lines,
                                depth=depth, horizon=horizon)
            sim.step(action)
        scores.append(sim.car.score)
    return np.array(scores)


def main():
    parser = argparse.ArgumentParser(description="Evaluate trained network")
    parser.add_argument("--weights", type=str, required=True,
                        help="Path to weights .txt or .npz file")
    parser.add_argument("--k", type=int, default=7)
    parser.add_argument("--seeds", type=int, default=50)
    parser.add_argument("--expert-baseline", action="store_true",
                        help="Also run MPC expert for comparison")
    args = parser.parse_args()

    print("=" * 60)
    print("Step 6: Network Evaluation")
    print("=" * 60)

    # Load weights
    if args.weights.endswith('.npz'):
        data = np.load(args.weights)
        weights = [data['W1'], data['W2'], data['W3']]
    else:
        with open(args.weights) as f:
            weights = parse_weights(f.read())
    print(f"  Loaded weights from: {args.weights}")
    print(f"  Layer shapes: {[w.shape for w in weights]}")

    # Evaluate network
    print(f"\n  Running on {args.seeds} seeds...")
    t0 = time.perf_counter()
    scores, crashes, action_counts = eval_network(
        weights, k=args.k, seeds=range(args.seeds))
    t_eval = time.perf_counter() - t0

    total_actions = sum(action_counts.values())
    print(f"\n  Results ({t_eval:.1f}s):")
    print(f"    Score: mean={scores.mean():.2f}  std={scores.std():.2f}  "
          f"min={scores.min():.2f}  max={scores.max():.2f}")
    print(f"    Crashes: {crashes.sum()} total, {np.sum(crashes > 0)}/{len(crashes)} seeds")
    print(f"    Actions:")
    for a in [LEFT, RIGHT, SPEED_UP, NO_ACT]:
        cnt = action_counts.get(a, 0)
        pct = 100 * cnt / total_actions if total_actions > 0 else 0
        print(f"      {ACTION_NAMES[a]:<12}: {cnt:>8,} ({pct:.1f}%)")

    # Expert baseline
    if args.expert_baseline:
        print(f"\n  Running MPC expert baseline ({args.seeds} seeds)...")
        t0 = time.perf_counter()
        expert_scores = eval_expert(k=args.k, seeds=range(args.seeds))
        t_expert = time.perf_counter() - t0
        print(f"    Expert score: mean={expert_scores.mean():.2f}  "
              f"std={expert_scores.std():.2f}")
        ratio = scores.mean() / expert_scores.mean() * 100
        print(f"    Network / Expert: {ratio:.1f}%")
        print(f"    Expert time: {t_expert:.1f}s")

    # Score distribution
    print(f"\n  Score distribution:")
    for pctl in [10, 25, 50, 75, 90]:
        print(f"    P{pctl:2d}: {np.percentile(scores, pctl):.2f}")

    print("=" * 60)


if __name__ == "__main__":
    main()
