#!/usr/bin/env python3
"""
greedy_improve.py — Find a better action sequence using NN-guided lookahead.

At each frame, try all 4 actions, rollout with the NN for HORIZON frames,
pick the action that gives the best cumulative distance. This is MPC with
the NN as the rollout policy.
"""

import os, sys, time
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from sim import (Sim, nn_forward_quirk, parse_weights, serialize_weights,
                 vec_norm, LEFT, RIGHT, SPEED_UP, NO_ACT)

CP2_DIR = os.path.dirname(__file__)


def clone_car(sim):
    c = sim.car
    return {
        'xc': c.xc, 'yc': c.yc, 'vx': c.vx, 'vy': c.vy,
        'ct': c.ct, 'score': c.score, 'ray': list(c.ray),
        'frame': sim.frame,
    }


def restore_car(sim, snap):
    c = sim.car
    c.xc = snap['xc']; c.yc = snap['yc']
    c.vx = snap['vx']; c.vy = snap['vy']
    c.ct = snap['ct']; c.score = snap['score']
    c.ray = list(snap['ray'])
    sim.frame = snap['frame']


def evaluate_action(sim, weights, action, horizon):
    """
    From current sim state, take `action`, then follow NN for `horizon` frames.
    Returns total distance accumulated over 1+horizon frames.
    """
    snap = clone_car(sim)
    total_dist = 0.0

    # Take the trial action
    _, reward, done = sim.step(action)
    total_dist += reward

    # Follow NN for remaining horizon frames
    for _ in range(horizon):
        if sim.frame >= 5000:
            break
        feat = sim.get_feature_quirky()
        nn_action = nn_forward_quirk(feat, weights)
        _, reward, done = sim.step(nn_action)
        total_dist += reward
        if done:
            break

    score = total_dist
    restore_car(sim, snap)
    sim._update_sensors()
    return score


def run_greedy(weights, k, horizon, verbose=True):
    """Run greedy lookahead with given horizon. Returns (score, actions)."""
    sim = Sim(k=k, seed=0)
    actions = []
    changed = 0
    t0 = time.time()

    for frame in range(5000):
        if verbose and frame % 1000 == 0:
            print(f"    frame {frame:4d}: score={sim.car.score:.4f} changed={changed} ({time.time()-t0:.0f}s)",
                  flush=True)

        feat = sim.get_feature_quirky()
        nn_action = nn_forward_quirk(feat, weights)

        if sim.car.ct == 0:
            best_score = -1e9
            best_action = nn_action
            for try_action in range(4):
                score = evaluate_action(sim, weights, try_action, horizon)
                if score > best_score:
                    best_score = score
                    best_action = try_action
            if best_action != nn_action:
                changed += 1
            actions.append(best_action)
        else:
            actions.append(nn_action)

        sim.step(actions[-1])

    elapsed = time.time() - t0
    final_score = sim.car.score

    # Count crashes
    sim2 = Sim(k=k, seed=0)
    crashes = 0
    for a in actions:
        ct_before = sim2.car.ct
        sim2.step(a)
        if ct_before == 0 and sim2.car.ct > 0:
            crashes += 1

    if verbose:
        print(f"    horizon={horizon}: score={final_score:.4f} changed={changed} crashes={crashes} ({elapsed:.0f}s)")

    return final_score, actions, crashes


def train_on_improved(init_weights, target_actions, k, h):
    """
    Train NN weights to reproduce the improved action sequence.
    Uses coordinate-wise random search (since we need quirky forward pass).
    """
    # Collect features from running the improved actions
    sim = Sim(k=k, seed=0)
    features = []
    for frame in range(5000):
        feat = sim.get_feature_quirky()
        features.append(feat)
        sim.step(target_actions[frame])

    def score_weights(weights):
        sim2 = Sim(k=k, seed=0)
        for _ in range(5000):
            feat = sim2.get_feature_quirky()
            action = nn_forward_quirk(feat, weights)
            sim2.step(action)
        return sim2.car.score

    def accuracy(weights):
        correct = 0
        for feat, target in zip(features, target_actions):
            pred = nn_forward_quirk(feat, weights)
            if pred == target:
                correct += 1
        return correct / len(features)

    best_w = [w.copy() for w in init_weights]
    best_score = score_weights(best_w)
    best_acc = accuracy(best_w)
    print(f"    Init accuracy: {best_acc:.2%}, score: {best_score:.4f}")

    rng = np.random.RandomState(42)
    n_trials = 10000
    improved_count = 0

    for trial in range(n_trials):
        layer = rng.randint(3)
        w = best_w[layer].copy()
        idx = rng.randint(w.size)
        # Try multiple perturbation scales
        for scale in [0.1, 0.05, 0.02, 0.01, 0.005]:
            delta = rng.randn() * scale
            w_test = best_w[layer].copy()
            w_test.flat[idx] += delta

            trial_w = [best_w[0].copy(), best_w[1].copy(), best_w[2].copy()]
            trial_w[layer] = w_test

            s = score_weights(trial_w)
            if s > best_score:
                best_w = trial_w
                best_score = s
                improved_count += 1
                if improved_count <= 20 or improved_count % 10 == 0:
                    acc = accuracy(trial_w)
                    print(f"    trial {trial}: score={s:.4f} acc={acc:.2%}")
                break

        if (trial + 1) % 2000 == 0:
            print(f"    ... {trial+1}/{n_trials} trials, score={best_score:.4f}")

    # Save best
    text = serialize_weights(best_w)
    out_path = os.path.join(CP2_DIR, "SUBMIT_ME_greedy.txt")
    with open(out_path, 'w') as f:
        f.write(text)
    print(f"    Saved to {out_path} (score={best_score:.4f})")
    return best_w, best_score


def main():
    t0 = time.time()

    # Load best weights
    best_path = os.path.join(CP2_DIR, "SUBMIT_ME_backup_31.03.txt")
    weights = parse_weights(open(best_path).read())
    k = weights[0].shape[0] - 5
    h = weights[0].shape[1]
    print(f"Loaded weights: k={k}, h={h}")

    # Baseline score
    sim_base = Sim(k=k, seed=0)
    for _ in range(5000):
        feat = sim_base.get_feature_quirky()
        a = nn_forward_quirk(feat, weights)
        sim_base.step(a)
    baseline = sim_base.car.score
    print(f"Baseline NN score: {baseline:.4f}")

    # Try multiple horizons
    best_greedy_score = baseline
    best_greedy_actions = None

    for horizon in [200, 400, 800]:
        elapsed = time.time() - t0
        if elapsed > 600:  # 10 min total budget
            break
        print(f"\n  Testing horizon={horizon}...")
        score, actions, crashes = run_greedy(weights, k, horizon)
        if score > best_greedy_score:
            best_greedy_score = score
            best_greedy_actions = actions
            print(f"  >>> NEW BEST: {score:.4f} (baseline={baseline:.4f}, +{score-baseline:.4f})")

    print(f"\n{'='*60}")
    print(f"Best greedy score: {best_greedy_score:.4f} (baseline={baseline:.4f})")
    print(f"{'='*60}")

    # If improved, distill back into NN weights
    if best_greedy_actions is not None and best_greedy_score > baseline + 0.001:
        print(f"\n  Improvement found! Distilling into NN weights...")
        best_w, best_s = train_on_improved(weights, best_greedy_actions, k, h)

        # Also try distilling with the original weights as init
        print(f"\n  Final distilled score: {best_s:.4f}")
        if best_s > baseline:
            # Update SUBMIT_ME
            text = serialize_weights(best_w)
            out_path = os.path.join(CP2_DIR, "SUBMIT_ME.txt")
            with open(out_path, 'w') as f:
                f.write(text)
            print(f"  Updated SUBMIT_ME.txt with score={best_s:.4f}")
    else:
        print(f"\n  No improvement over baseline.")

    total = time.time() - t0
    print(f"\n  Total time: {total:.0f}s")


if __name__ == "__main__":
    main()
