"""
optimize_cmaes.py — CMA-ES optimization starting from NET1's best weights.

V3's CMA-ES jumped from 9.08→30.36 in 34 gens with sigma=0.1.
Starting from 31.03 should push even higher.

Also: multiple independent CMA-ES runs with different sigmas for diversification.
"""

import os, sys, time, math
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from sim import (Sim, nn_forward_quirk, parse_weights, serialize_weights,
                 LEFT, RIGHT, SPEED_UP, NO_ACT)

CP2_DIR = os.path.dirname(__file__)
NFRAMES = 5000

import functools
print = functools.partial(print, flush=True)


def evaluate(weights, k=7):
    sim = Sim(k=k, seed=0)
    for _ in range(NFRAMES):
        feat = sim.get_feature_quirky()
        action = nn_forward_quirk(feat, weights)
        sim.step(action)
    return sim.car.score


def evaluate_verbose(weights, k=7):
    sim = Sim(k=k, seed=0)
    actions = [0]*4
    crashes = 0
    for frame in range(NFRAMES):
        feat = sim.get_feature_quirky()
        action = nn_forward_quirk(feat, weights)
        actions[action] += 1
        prev_ct = sim.car.ct
        sim.step(action)
        if sim.car.ct > 0 and prev_ct == 0:
            crashes += 1
    labels = ["LEFT", "RIGHT", "SPEED_UP", "NO_ACT"]
    print(f"  Actions: {dict(zip(labels, actions))}  Crashes: {crashes}  Score: {sim.car.score:.6f}")
    return sim.car.score


def flat_to_weights(flat, shapes):
    weights = []
    idx = 0
    for shape in shapes:
        size = shape[0] * shape[1]
        weights.append(flat[idx:idx+size].reshape(shape).copy())
        idx += size
    return weights


def weights_to_flat(weights):
    return np.concatenate([w.flatten() for w in weights])


def cmaes_optimize(init_flat, shapes, k, sigma, pop_size, budget_secs, label=""):
    """
    Simple CMA-ES implementation (no external deps).
    """
    n = len(init_flat)
    mean = init_flat.copy()

    # CMA-ES parameters
    lam = pop_size
    mu = lam // 2
    weights_cma = np.log(mu + 0.5) - np.log(np.arange(1, mu + 1))
    weights_cma /= weights_cma.sum()
    mu_eff = 1.0 / (weights_cma ** 2).sum()

    # Step-size adaptation
    cs = (mu_eff + 2) / (n + mu_eff + 5)
    ds = 1 + 2 * max(0, math.sqrt((mu_eff - 1) / (n + 1)) - 1) + cs
    chi_n = math.sqrt(n) * (1 - 1/(4*n) + 1/(21*n**2))

    # Covariance adaptation (simplified — diagonal only for speed)
    cc = (4 + mu_eff/n) / (n + 4 + 2*mu_eff/n)
    c1 = 2 / ((n + 1.3)**2 + mu_eff)
    cmu = min(1 - c1, 2 * (mu_eff - 2 + 1/mu_eff) / ((n + 2)**2 + mu_eff))

    # State
    ps = np.zeros(n)
    pc = np.zeros(n)
    C_diag = np.ones(n)  # diagonal covariance

    best_score = evaluate(flat_to_weights(mean, shapes), k)
    best_flat = mean.copy()

    t0 = time.perf_counter()
    gen = 0

    print(f"  [{label}] CMA-ES: n={n}, pop={lam}, sigma={sigma:.4f}, start={best_score:.6f}")

    while time.perf_counter() - t0 < budget_secs:
        gen += 1

        # Sample population
        z = np.random.randn(lam, n)
        candidates = mean + sigma * z * np.sqrt(C_diag)

        # Evaluate
        scores = []
        for i in range(lam):
            if time.perf_counter() - t0 > budget_secs:
                break
            w = flat_to_weights(candidates[i], shapes)
            s = evaluate(w, k)
            scores.append((s, i))

        if len(scores) < mu:
            break

        # Sort by score (descending — we maximize)
        scores.sort(key=lambda x: -x[0])

        # Update best
        top_score, top_idx = scores[0]
        if top_score > best_score:
            best_score = top_score
            best_flat = candidates[top_idx].copy()
            elapsed = time.perf_counter() - t0
            print(f"  [{label}] gen {gen}: {best_score:.6f} (sig={sigma:.4f}, {elapsed:.0f}s)")

        # Recombination
        selected = [candidates[scores[i][1]] for i in range(mu)]
        old_mean = mean.copy()
        mean = np.zeros(n)
        for i in range(mu):
            mean += weights_cma[i] * selected[i]

        # Step-size control
        diff = (mean - old_mean) / sigma
        ps = (1 - cs) * ps + math.sqrt(cs * (2 - cs) * mu_eff) * diff / np.sqrt(C_diag)
        sigma *= math.exp(cs / ds * (np.linalg.norm(ps) / chi_n - 1))
        sigma = max(1e-8, min(sigma, 10.0))  # clamp

        # Covariance adaptation (diagonal)
        pc = (1 - cc) * pc + math.sqrt(cc * (2 - cc) * mu_eff) * diff
        C_diag = (1 - c1 - cmu) * C_diag + c1 * pc**2
        for i in range(mu):
            d = (selected[i] - old_mean) / sigma
            C_diag += cmu * weights_cma[i] * d**2
        C_diag = np.maximum(C_diag, 1e-20)  # prevent negative

        # Stagnation check
        if gen > 100 and sigma < 1e-6:
            print(f"  [{label}] Sigma collapsed, stopping.")
            break

    elapsed = time.perf_counter() - t0
    print(f"  [{label}] Final: {best_score:.6f} ({gen} gens, {elapsed:.0f}s)")
    return flat_to_weights(best_flat, shapes), best_score


def main():
    t0 = time.perf_counter()

    # Load NET1 best
    with open(os.path.join(CP2_DIR, "weights_v2_best_k7.txt")) as f:
        net1_w = parse_weights(f.read())
    k = 7
    net1_score = evaluate_verbose(net1_w, k)
    print(f"NET1 start: {net1_score:.6f}\n")

    net1_flat = weights_to_flat(net1_w)
    shapes = [w.shape for w in net1_w]

    global_best_score = net1_score
    global_best_flat = net1_flat.copy()

    # ================================================================
    # RUN 1: Small sigma CMA-ES from NET1 (fine-tuning)
    # ================================================================
    print(f"{'='*60}")
    print("RUN 1: CMA-ES sigma=0.01 (fine-tuning NET1)")
    print(f"{'='*60}")

    w1, s1 = cmaes_optimize(net1_flat, shapes, k, sigma=0.01, pop_size=40,
                             budget_secs=600, label="fine")
    if s1 > global_best_score:
        global_best_score = s1
        global_best_flat = weights_to_flat(w1)
        print(f"  *** New best: {global_best_score:.6f}")

    # ================================================================
    # RUN 2: Medium sigma CMA-ES from NET1 (exploration)
    # ================================================================
    print(f"\n{'='*60}")
    print("RUN 2: CMA-ES sigma=0.05 (exploring around NET1)")
    print(f"{'='*60}")

    w2, s2 = cmaes_optimize(net1_flat, shapes, k, sigma=0.05, pop_size=50,
                             budget_secs=600, label="explore")
    if s2 > global_best_score:
        global_best_score = s2
        global_best_flat = weights_to_flat(w2)
        print(f"  *** New best: {global_best_score:.6f}")

    # ================================================================
    # RUN 3: Large sigma CMA-ES from NET1 (diversification)
    # ================================================================
    print(f"\n{'='*60}")
    print("RUN 3: CMA-ES sigma=0.2 (diversification)")
    print(f"{'='*60}")

    w3, s3 = cmaes_optimize(net1_flat, shapes, k, sigma=0.2, pop_size=60,
                             budget_secs=600, label="diverse")
    if s3 > global_best_score:
        global_best_score = s3
        global_best_flat = weights_to_flat(w3)
        print(f"  *** New best: {global_best_score:.6f}")

    # ================================================================
    # RUN 4: CMA-ES from best found so far (refining the best)
    # ================================================================
    print(f"\n{'='*60}")
    print(f"RUN 4: CMA-ES sigma=0.005 from best ({global_best_score:.6f})")
    print(f"{'='*60}")

    w4, s4 = cmaes_optimize(global_best_flat, shapes, k, sigma=0.005, pop_size=40,
                             budget_secs=600, label="refine")
    if s4 > global_best_score:
        global_best_score = s4
        global_best_flat = weights_to_flat(w4)
        print(f"  *** New best: {global_best_score:.6f}")

    # ================================================================
    # RUN 5: NET2 — CMA-ES from best (for second submission)
    # ================================================================
    print(f"\n{'='*60}")
    print(f"RUN 5: NET2 CMA-ES sigma=0.1 from best ({global_best_score:.6f})")
    print(f"{'='*60}")

    # For NET2: start from best found but with different seed
    np.random.seed(42)  # different seed for diversity
    noise = np.random.randn(len(global_best_flat)) * 0.02
    net2_init = global_best_flat + noise

    w5, s5 = cmaes_optimize(net2_init, shapes, k, sigma=0.1, pop_size=60,
                             budget_secs=900, label="net2")

    # ================================================================
    # RESULTS
    # ================================================================
    elapsed = time.perf_counter() - t0
    print(f"\n{'='*60}")
    print(f"FINAL RESULTS ({elapsed:.0f}s)")
    print(f"{'='*60}")

    results = [
        ("Run1 (fine)", s1),
        ("Run2 (explore)", s2),
        ("Run3 (diverse)", s3),
        ("Run4 (refine)", s4),
        ("Run5 (net2)", s5),
    ]

    for name, score in results:
        print(f"  {name}: {score:.6f}")

    best_net1_flat = global_best_flat
    best_net1_weights = flat_to_weights(best_net1_flat, shapes)
    best_net1_score = global_best_score

    best_net2_weights = w5
    best_net2_score = s5

    print(f"\nNET1: {best_net1_score:.6f}")
    evaluate_verbose(best_net1_weights, k)

    print(f"\nNET2: {best_net2_score:.6f}")
    evaluate_verbose(best_net2_weights, k)

    # Save if improved
    if best_net1_score > net1_score:
        text = serialize_weights(best_net1_weights)
        with open(os.path.join(CP2_DIR, "SUBMIT_ME.txt"), 'w') as f:
            f.write(text)
        with open(os.path.join(CP2_DIR, "weights_v2_best_k7.txt"), 'w') as f:
            f.write(text)
        print(f"\n*** Saved improved NET1: {best_net1_score:.6f}")

    # Save NET2 only if better than current
    try:
        with open(os.path.join(CP2_DIR, "SUBMIT_ME_NET2.txt")) as f:
            current_net2 = parse_weights(f.read())
        current_net2_score = evaluate(current_net2, current_net2[0].shape[0]-5)
    except:
        current_net2_score = 0

    if best_net2_score > current_net2_score:
        text = serialize_weights(best_net2_weights)
        with open(os.path.join(CP2_DIR, "SUBMIT_ME_NET2.txt"), 'w') as f:
            f.write(text)
        print(f"*** Saved improved NET2: {best_net2_score:.6f} (was {current_net2_score:.6f})")
    else:
        print(f"NET2 not improved ({best_net2_score:.6f} <= {current_net2_score:.6f})")

    print(f"\nMax submission score: {max(best_net1_score, best_net2_score):.6f}")


if __name__ == "__main__":
    main()
