#!/usr/bin/env python3
"""
evolve_finetune.py — Direct evolutionary optimization for fixed track.

Since the track is always the same 9-gon, we can directly maximize the
sim score using evolutionary strategy. Start from existing weights and
perturb to improve.

Key insight: the track is deterministic, so eval is noise-free.
This makes hill climbing / ES extremely effective.
"""

import os
import sys
import time
import copy
import numpy as np
from multiprocessing import Pool, cpu_count

DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, DIR)
from sim import Sim, nn_forward_quirk, serialize_weights, parse_weights

# ─── Config ──────────────────────────────────────────────────────────
MAX_FRAMES = 5000
N_WORKERS = min(cpu_count(), 8)
EVAL_SEED = 0  # Fixed track

# ES parameters
POP_SIZE = 32           # Population per generation
N_ELITE = 4             # Top performers to keep
SIGMA_INIT = 0.2        # Initial perturbation scale
SIGMA_MIN = 0.005       # Minimum perturbation
SIGMA_DECAY = 0.997     # Decay rate
MAX_GENS = 300
MAX_WALL = 10 * 60      # 10 minutes per network


def eval_weights(args):
    """Evaluate a single set of weights on the fixed track."""
    w_flat, shapes, k, seed, max_frames = args
    weights = unflatten(w_flat, shapes)

    sim = Sim(k=k, seed=seed)
    for _ in range(max_frames):
        feat = sim.get_feature_quirky()
        action = nn_forward_quirk(feat, weights)
        _, _, done = sim.step(action)
        if done:
            break
    return sim.car.score


def eval_weights_multi(args):
    """Evaluate on multiple seeds for robustness."""
    w_flat, shapes, k, seeds, max_frames = args
    weights = unflatten(w_flat, shapes)
    scores = []
    for seed in seeds:
        sim = Sim(k=k, seed=seed)
        for _ in range(max_frames):
            feat = sim.get_feature_quirky()
            action = nn_forward_quirk(feat, weights)
            _, _, done = sim.step(action)
            if done:
                break
        scores.append(sim.car.score)
    return np.mean(scores)


def flatten(weights):
    """Flatten weight matrices to a single vector."""
    return np.concatenate([w.ravel() for w in weights])


def unflatten(flat, shapes):
    """Reconstruct weight matrices from flat vector."""
    result = []
    idx = 0
    for shape in shapes:
        n = np.prod(shape)
        result.append(flat[idx:idx+n].reshape(shape))
        idx += n
    return result


def count_actions(weights, k, seed=0, max_frames=5000):
    """Count action distribution for a policy."""
    sim = Sim(k=k, seed=seed)
    actions = []
    crashes = 0
    for _ in range(max_frames):
        feat = sim.get_feature_quirky()
        action = nn_forward_quirk(feat, weights)
        actions.append(action)
        ct_before = sim.car.ct
        sim.step(action)
        if ct_before == 0 and sim.car.ct > 0:
            crashes += 1
    from collections import Counter
    dist = Counter(actions)
    return dist, crashes, sim.car.score


def run_es(init_weights, k, run_name="net1", max_wall=MAX_WALL):
    """Run Evolution Strategy to optimize weights."""
    shapes = [w.shape for w in init_weights]
    w_best = flatten(init_weights).astype(np.float64)
    n_params = len(w_best)

    # Evaluate initial
    score_best = eval_weights((w_best, shapes, k, EVAL_SEED, MAX_FRAMES))
    print(f"  [{run_name}] Initial score: {score_best:.2f} ({n_params} params)")

    # Also check action distribution
    dist, crashes, _ = count_actions(init_weights, k)
    names = {0: "L", 1: "R", 2: "UP", 3: "NO"}
    act_str = " ".join(f"{names[a]}:{dist.get(a,0)}" for a in range(4))
    print(f"  [{run_name}] Actions: {act_str} crashes={crashes}")

    sigma = SIGMA_INIT
    t0 = time.time()
    stagnant = 0

    for gen in range(MAX_GENS):
        elapsed = time.time() - t0
        if elapsed > max_wall:
            print(f"  [{run_name}] Time limit at gen {gen}")
            break

        # Generate population by perturbing best
        noise = np.random.randn(POP_SIZE, n_params) * sigma
        population = w_best + noise

        # Also add mirrored perturbations (antithetic sampling)
        population_mirror = w_best - noise
        all_pop = np.vstack([population, population_mirror])

        # Evaluate in parallel
        args_list = [
            (all_pop[i], shapes, k, EVAL_SEED, MAX_FRAMES)
            for i in range(len(all_pop))
        ]

        with Pool(N_WORKERS) as pool:
            scores = pool.map(eval_weights, args_list)
        scores = np.array(scores)

        # Find best in population
        best_idx = np.argmax(scores)
        gen_best = scores[best_idx]
        gen_mean = scores.mean()
        gen_std = scores.std()

        if gen_best > score_best:
            improvement = gen_best - score_best
            w_best = all_pop[best_idx].copy()
            score_best = gen_best
            stagnant = 0
            print(f"  [{run_name}] gen {gen:3d} | NEW BEST: {score_best:.2f} "
                  f"(+{improvement:.2f}) | mean={gen_mean:.2f} std={gen_std:.2f} "
                  f"sigma={sigma:.4f} | {elapsed:.0f}s")
        else:
            stagnant += 1
            if (gen + 1) % 20 == 0:
                print(f"  [{run_name}] gen {gen:3d} | best={score_best:.2f} "
                      f"mean={gen_mean:.2f} sigma={sigma:.4f} stag={stagnant} | {elapsed:.0f}s")

        # Adaptive sigma
        if stagnant > 0 and stagnant % 10 == 0:
            sigma *= 0.8  # Reduce faster when stagnant
        else:
            sigma *= SIGMA_DECAY
        sigma = max(sigma, SIGMA_MIN)

        # If very stagnant, restart with larger sigma
        if stagnant > 50:
            sigma = SIGMA_INIT * 0.5
            stagnant = 0
            print(f"  [{run_name}] Sigma reset to {sigma:.4f}")

    best_weights = unflatten(w_best, shapes)

    # Final action distribution
    dist, crashes, final_score = count_actions(best_weights, k)
    act_str = " ".join(f"{names[a]}:{dist.get(a,0)}" for a in range(4))
    print(f"  [{run_name}] Final: score={final_score:.2f} actions={act_str} crashes={crashes}")

    return best_weights, score_best


def main():
    t_start = time.time()

    print("=" * 60)
    print("Evolutionary Strategy — Direct Score Optimization")
    print("=" * 60)

    # Load current best weights
    best_path = os.path.join(DIR, "SUBMIT_ME_backup_31.03.txt")
    if not os.path.exists(best_path):
        best_path = os.path.join(DIR, "SUBMIT_ME.txt")

    init_w = parse_weights(open(best_path).read())
    k = init_w[0].shape[0] - 5
    h = init_w[0].shape[1]
    n_params = sum(w.size for w in init_w)

    print(f"  k={k}, h={h}, params={n_params}")
    print(f"  POP_SIZE={POP_SIZE}, N_ELITE={N_ELITE}")
    print(f"  SIGMA={SIGMA_INIT}, decay={SIGMA_DECAY}, min={SIGMA_MIN}")
    print(f"  Workers: {N_WORKERS}")
    print()

    # ── Network 1: Fine-tune from current best ──
    print("Training Network 1 (fine-tune from current best)")
    print("-" * 60)
    w1, s1 = run_es(init_w, k, run_name="net1", max_wall=MAX_WALL)

    # ── Network 2: Start from perturbed version ──
    elapsed1 = time.time() - t_start
    remaining = MAX_WALL * 2 - elapsed1

    if remaining > 120:
        print(f"\nTraining Network 2 (perturbed start)")
        print("-" * 60)
        # Start net2 from a perturbed version of the best weights found
        init_w2 = [w + np.random.randn(*w.shape) * 0.1 for w in w1]
        w2, s2 = run_es(init_w2, k, run_name="net2", max_wall=remaining - 60)
    else:
        w2, s2 = w1, s1

    # ── Write submission files (only if better) ──
    print(f"\n{'='*60}")
    print("Results")
    print(f"{'='*60}")
    print(f"  Net1: {s1:.2f}")
    print(f"  Net2: {s2:.2f}")

    # Check if better than current submissions
    current_path = os.path.join(DIR, "SUBMIT_ME.txt")
    try:
        cur_w = parse_weights(open(current_path).read())
        cur_k = cur_w[0].shape[0] - 5
        cur_score = eval_weights((
            flatten(cur_w), [w.shape for w in cur_w], cur_k, EVAL_SEED, MAX_FRAMES
        ))
        print(f"  Current SUBMIT_ME: {cur_score:.2f}")
    except:
        cur_score = 0

    # Pick best results
    results = [(w1, s1, "net1"), (w2, s2, "net2")]
    results.sort(key=lambda x: x[1], reverse=True)

    best_w, best_s, best_name = results[0]
    second_w, second_s, second_name = results[1]

    if best_s > cur_score:
        text1 = serialize_weights(best_w)
        with open(os.path.join(DIR, "SUBMIT_ME.txt"), 'w') as f:
            f.write(text1)
        print(f"  -> SUBMIT_ME.txt updated with {best_name} (score={best_s:.2f})")
    else:
        print(f"  -> SUBMIT_ME.txt kept (current {cur_score:.2f} >= {best_s:.2f})")

    if second_s > cur_score:
        text2 = serialize_weights(second_w)
        with open(os.path.join(DIR, "SUBMIT_ME_NET2.txt"), 'w') as f:
            f.write(text2)
        print(f"  -> SUBMIT_ME_NET2.txt updated with {second_name} (score={second_s:.2f})")

    # Save best weights
    np.savez(os.path.join(DIR, "weights_es_best.npz"),
             W1=best_w[0], W2=best_w[1], W3=best_w[2])

    total = time.time() - t_start
    print(f"\n  Total time: {total/60:.1f} min")
    print("=" * 60)


if __name__ == "__main__":
    main()
