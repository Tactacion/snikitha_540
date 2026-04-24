"""
train.py — Step 5: Train neural network via behavioral cloning.

Architecture must match the JS quirky forward pass:
  Layer 1: (k+5) x n_hidden — quirky mat_dot_vec_col
  Layer 2: (n_hidden+1) x n_hidden — standard
  Layer 3: (n_hidden+1) x 4 — standard

Key insight: In the quirky layer, hidden unit j only sees sensor j (not all sensors).
We train with standard cross-entropy loss but must construct the weight matrix so that
when the JS runtime does its quirky forward pass, we get the intended behavior.

Training approach:
  1. Build a PyTorch/numpy model that replicates the JS quirk
  2. Train via SGD/Adam with cross-entropy
  3. Export weights in JS format
"""

import os
import sys
import argparse
import time
import numpy as np
from collections import Counter

sys.path.insert(0, os.path.dirname(__file__))
from sim import (
    nn_forward_quirk, serialize_weights, scale_features,
    Sim, vec_norm, LEFT, RIGHT, SPEED_UP, NO_ACT,
)

ACTION_NAMES = {0: "LEFT", 1: "RIGHT", 2: "SPEED_UP", 3: "NO_ACT"}


# ═══════════════════════════════════════════════════════════════════════════
# Quirky forward pass (differentiable numpy implementation)
# ═══════════════════════════════════════════════════════════════════════════

def quirky_forward_batch(features, weights):
    """
    Batch forward pass replicating the JS quirk.

    features: (N, 4+k) — flat feature vectors
    weights: [W1, W2, W3] — numpy arrays

    Returns: logits (N, 4), pre-softmax
    """
    N = features.shape[0]
    k = features.shape[1] - 4
    W1, W2, W3 = weights
    n_hidden = W1.shape[1]

    # Layer 1: quirky
    # z1[n, j] = W1[0,j]*x[n] + W1[1,j]*y[n] + W1[2,j]*vx[n] + W1[3,j]*vy[n]
    #            + W1[4,j]*sensor_j[n]  (if j < k, else 0)
    #            + sum(W1[5:,j])  (bias rows)

    # Scalar features contribution: features[:, :4] @ W1[:4, :]  (N, n_hidden)
    z1 = features[:, :4] @ W1[:4, :]  # (N, n_hidden)

    # Sensor contribution: each hidden unit j sees sensor j (if j < k)
    # z1[:, j] += W1[4, j] * features[:, 4+j] for j < min(k, n_hidden)
    n_sensor = min(k, n_hidden)
    # W1[4, :n_sensor] shape (n_sensor,), features[:, 4:4+n_sensor] shape (N, n_sensor)
    z1[:, :n_sensor] += features[:, 4:4+n_sensor] * W1[4, :n_sensor]

    # Bias rows: sum of W1[5:, :] (each multiplied by d=1)
    bias1 = W1[5:, :].sum(axis=0)  # (n_hidden,)
    z1 += bias1

    # ReLU
    a1 = np.maximum(z1, 0)

    # Layer 2: standard — W2 shape (n_hidden+1, n_hidden)
    z2 = a1 @ W2[:n_hidden, :] + W2[n_hidden, :]  # (N, n_hidden)
    a2 = np.maximum(z2, 0)

    # Layer 3: standard — W3 shape (n_hidden+1, 4)
    n_h2 = W3.shape[0] - 1
    z3 = a2 @ W3[:n_h2, :] + W3[n_h2, :]  # (N, 4)

    return z3  # logits (pre-softmax)


def softmax_batch(logits):
    """Numerically stable softmax."""
    e = np.exp(logits - logits.max(axis=1, keepdims=True))
    return e / e.sum(axis=1, keepdims=True)


def cross_entropy_loss(logits, targets):
    """Cross-entropy loss with class weights."""
    N = logits.shape[0]
    probs = softmax_batch(logits)
    probs = np.clip(probs, 1e-12, 1.0)
    loss = -np.log(probs[np.arange(N), targets]).mean()
    return loss


def cross_entropy_grad(logits, targets):
    """Gradient of cross-entropy w.r.t. logits."""
    N = logits.shape[0]
    probs = softmax_batch(logits)
    grad = probs.copy()
    grad[np.arange(N), targets] -= 1.0
    grad /= N
    return grad


# ═══════════════════════════════════════════════════════════════════════════
# Backprop through quirky architecture
# ═══════════════════════════════════════════════════════════════════════════

def quirky_forward_and_cache(features, weights):
    """Forward pass with cached intermediates for backprop."""
    N = features.shape[0]
    k = features.shape[1] - 4
    W1, W2, W3 = weights
    n_hidden = W1.shape[1]

    # Layer 1
    z1 = features[:, :4] @ W1[:4, :]
    n_sensor = min(k, n_hidden)
    z1[:, :n_sensor] += features[:, 4:4+n_sensor] * W1[4, :n_sensor]
    bias1 = W1[5:, :].sum(axis=0)
    z1 += bias1
    a1 = np.maximum(z1, 0)

    # Layer 2
    n_h1 = W2.shape[0] - 1
    z2 = a1 @ W2[:n_h1, :] + W2[n_h1, :]
    a2 = np.maximum(z2, 0)

    # Layer 3
    n_h2 = W3.shape[0] - 1
    z3 = a2 @ W3[:n_h2, :] + W3[n_h2, :]

    cache = {
        'features': features, 'k': k, 'n_sensor': n_sensor,
        'z1': z1, 'a1': a1,
        'z2': z2, 'a2': a2,
        'z3': z3,
    }
    return z3, cache


def quirky_backward(dz3, cache, weights):
    """Backward pass through quirky architecture."""
    features = cache['features']
    k = cache['k']
    n_sensor = cache['n_sensor']
    z1, a1 = cache['z1'], cache['a1']
    z2, a2 = cache['z2'], cache['a2']
    N = features.shape[0]

    W1, W2, W3 = weights
    n_h1 = W2.shape[0] - 1
    n_h2 = W3.shape[0] - 1

    # ── Layer 3 gradients ──
    # z3 = a2 @ W3[:n_h2] + W3[n_h2]
    dW3 = np.zeros_like(W3)
    dW3[:n_h2, :] = a2.T @ dz3        # (n_h2, 4)
    dW3[n_h2, :] = dz3.sum(axis=0)    # bias grad
    da2 = dz3 @ W3[:n_h2, :].T        # (N, n_h2)

    # ── Layer 2 ReLU ──
    dz2 = da2 * (z2 > 0).astype(np.float64)

    # ── Layer 2 gradients ──
    # z2 = a1 @ W2[:n_h1] + W2[n_h1]
    dW2 = np.zeros_like(W2)
    dW2[:n_h1, :] = a1.T @ dz2
    dW2[n_h1, :] = dz2.sum(axis=0)
    da1 = dz2 @ W2[:n_h1, :].T

    # ── Layer 1 ReLU ──
    dz1 = da1 * (z1 > 0).astype(np.float64)

    # ── Layer 1 quirky gradients ──
    dW1 = np.zeros_like(W1)

    # Rows 0-3: scalar features
    # z1 += features[:, :4] @ W1[:4, :]
    dW1[:4, :] = features[:, :4].T @ dz1  # (4, n_hidden)

    # Row 4: sensor quirk
    # z1[:, j] += W1[4,j] * features[:, 4+j] for j < n_sensor
    # dW1[4, j] = sum_n dz1[n,j] * features[n, 4+j]
    for j in range(n_sensor):
        dW1[4, j] = (dz1[:, j] * features[:, 4 + j]).sum()

    # Rows 5+: bias rows (each row multiplied by 1)
    # z1 += sum(W1[5:, :]) = sum of rows 5..end
    # dW1[i, :] = dz1.sum(axis=0) for each bias row i >= 5
    bias_grad = dz1.sum(axis=0)  # (n_hidden,)
    for i in range(5, W1.shape[0]):
        dW1[i, :] = bias_grad

    return [dW1, dW2, dW3]


# ═══════════════════════════════════════════════════════════════════════════
# Training loop
# ═══════════════════════════════════════════════════════════════════════════

def init_weights(k, n_hidden, seed=42):
    """Xavier-ish initialization for the quirky architecture."""
    rng = np.random.RandomState(seed)

    # Layer 1: (k+5) x n_hidden
    fan_in = 4 + 1  # effectively 5 active inputs (4 scalars + 1 sensor per unit)
    scale1 = np.sqrt(2.0 / fan_in)
    W1 = rng.randn(k + 5, n_hidden) * scale1

    # Layer 2: (n_hidden+1) x n_hidden
    scale2 = np.sqrt(2.0 / n_hidden)
    W2 = rng.randn(n_hidden + 1, n_hidden) * scale2

    # Layer 3: (n_hidden+1) x 4
    scale3 = np.sqrt(2.0 / n_hidden)
    W3 = rng.randn(n_hidden + 1, 4) * scale3

    return [W1, W2, W3]


def train(
    features, actions,
    k=7, n_hidden=100,
    lr=0.001, batch_size=256, epochs=50,
    weight_decay=1e-4,
    lr_schedule=True,
    class_weights=None,
    seed=42,
    verbose=True,
):
    """
    Train the quirky NN via mini-batch SGD with Adam.

    Returns: weights, history
    """
    N = features.shape[0]
    weights = init_weights(k, n_hidden, seed)

    # Adam state
    m = [np.zeros_like(w) for w in weights]
    v = [np.zeros_like(w) for w in weights]
    beta1, beta2, eps = 0.9, 0.999, 1e-8
    t_step = 0

    # Class weights for loss
    if class_weights is not None:
        cw = np.array(class_weights, dtype=np.float64)
    else:
        # Auto-compute from action distribution (capped sqrt-inverse-frequency)
        counts = Counter(actions.tolist())
        total = sum(counts.values())
        cw = np.ones(4, dtype=np.float64)
        for a in range(4):
            if counts.get(a, 0) > 0:
                cw[a] = np.sqrt(total / (4.0 * counts[a]))
        # Cap max weight to avoid instability from ultra-rare classes
        max_weight = 5.0
        cw = np.clip(cw, 0.1, max_weight)
        cw /= cw.mean()  # normalize so mean weight = 1

    rng = np.random.RandomState(seed)
    history = {'loss': [], 'acc': [], 'lr': []}

    # Convert to float64 for training
    features = features.astype(np.float64)

    for epoch in range(epochs):
        # LR schedule: cosine decay
        if lr_schedule:
            cur_lr = lr * 0.5 * (1 + np.cos(np.pi * epoch / epochs))
        else:
            cur_lr = lr

        # Shuffle
        perm = rng.permutation(N)
        epoch_loss = 0.0
        epoch_correct = 0
        n_batches = 0

        for start in range(0, N, batch_size):
            end = min(start + batch_size, N)
            idx = perm[start:end]
            X_batch = features[idx]
            y_batch = actions[idx]
            bs = len(y_batch)

            # Forward
            logits, cache = quirky_forward_and_cache(X_batch, weights)

            # Loss (weighted cross-entropy)
            probs = softmax_batch(logits)
            probs_clipped = np.clip(probs, 1e-12, 1.0)
            sample_weights = cw[y_batch]
            loss = -(sample_weights * np.log(probs_clipped[np.arange(bs), y_batch])).mean()

            # Accuracy
            preds = np.argmax(logits, axis=1)
            epoch_correct += (preds == y_batch).sum()

            # Backward
            dlogits = probs.copy()
            dlogits[np.arange(bs), y_batch] -= 1.0
            dlogits *= sample_weights[:, None] / bs
            grads = quirky_backward(dlogits, cache, weights)

            # Adam update with weight decay
            t_step += 1
            for i in range(3):
                g = grads[i] + weight_decay * weights[i]
                m[i] = beta1 * m[i] + (1 - beta1) * g
                v[i] = beta2 * v[i] + (1 - beta2) * g ** 2
                m_hat = m[i] / (1 - beta1 ** t_step)
                v_hat = v[i] / (1 - beta2 ** t_step)
                weights[i] -= cur_lr * m_hat / (np.sqrt(v_hat) + eps)

            epoch_loss += loss * bs
            n_batches += 1

        epoch_loss /= N
        epoch_acc = epoch_correct / N
        history['loss'].append(epoch_loss)
        history['acc'].append(epoch_acc)
        history['lr'].append(cur_lr)

        if verbose and (epoch % 5 == 0 or epoch == epochs - 1):
            print(f"  epoch {epoch:3d}/{epochs}: loss={epoch_loss:.4f}  "
                  f"acc={epoch_acc:.4f}  lr={cur_lr:.6f}")

    return weights, history


# ═══════════════════════════════════════════════════════════════════════════
# Evaluation helpers
# ═══════════════════════════════════════════════════════════════════════════

def evaluate_on_sim(weights, k=7, seeds=range(50), max_frames=5000):
    """Run trained network on simulation, return scores."""
    scores = []
    crashes_list = []
    for seed in seeds:
        sim = Sim(k=k, seed=seed)
        n_crashes = 0
        for frame in range(max_frames):
            feat = sim.get_feature_quirky()
            action = nn_forward_quirk(feat, weights)
            ct_before = sim.car.ct
            sim.step(action)
            if ct_before == 0 and sim.car.ct > 0:
                n_crashes += 1
        scores.append(sim.car.score)
        crashes_list.append(n_crashes)
    return np.array(scores), np.array(crashes_list)


def main():
    parser = argparse.ArgumentParser(description="Train NN from expert data")
    parser.add_argument("--data", type=str, required=True, help="Path to .npz data file")
    parser.add_argument("--k", type=int, default=7)
    parser.add_argument("--hidden", type=int, default=100)
    parser.add_argument("--lr", type=float, default=0.003)
    parser.add_argument("--epochs", type=int, default=80)
    parser.add_argument("--batch", type=int, default=256)
    parser.add_argument("--decay", type=float, default=1e-4)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--output", type=str, default=None)
    parser.add_argument("--eval-seeds", type=int, default=50, help="Number of sim seeds to eval on")
    args = parser.parse_args()

    print("=" * 60)
    print("Step 5: Train Neural Network")
    print("=" * 60)

    # Load data
    data = np.load(args.data)
    features = data['features']
    actions = data['actions']
    print(f"  Data: {features.shape[0]:,} pairs, {features.shape[1]} features")
    print(f"  Action dist: {Counter(actions.tolist())}")

    # Train
    print(f"\n  Training: hidden={args.hidden}, lr={args.lr}, epochs={args.epochs}")
    print(f"  Batch={args.batch}, decay={args.decay}, seed={args.seed}")
    print()

    t0 = time.perf_counter()
    weights, history = train(
        features, actions,
        k=args.k, n_hidden=args.hidden,
        lr=args.lr, batch_size=args.batch, epochs=args.epochs,
        weight_decay=args.decay, seed=args.seed,
    )
    t_train = time.perf_counter() - t0
    print(f"\n  Training time: {t_train:.1f}s")
    print(f"  Final loss: {history['loss'][-1]:.4f}")
    print(f"  Final acc:  {history['acc'][-1]:.4f}")

    # Evaluate on simulation
    print(f"\n  Evaluating on {args.eval_seeds} sim seeds...")
    t0 = time.perf_counter()
    scores, crashes = evaluate_on_sim(weights, k=args.k, seeds=range(args.eval_seeds))
    t_eval = time.perf_counter() - t0
    print(f"  Eval time: {t_eval:.1f}s")
    print(f"  Score: mean={scores.mean():.2f}  std={scores.std():.2f}  "
          f"min={scores.min():.2f}  max={scores.max():.2f}")
    print(f"  Crashes: total={crashes.sum()}  seeds_with_crash={np.sum(crashes > 0)}/{len(crashes)}")

    # Save weights
    out_path = args.output or os.path.join(
        os.path.dirname(__file__),
        f"weights_k{args.k}_h{args.hidden}_e{args.epochs}.txt"
    )
    text = serialize_weights(weights)
    with open(out_path, 'w') as f:
        f.write(text)
    print(f"\n  Weights saved to: {out_path}")

    # Also save as npz for reloading
    npz_path = out_path.replace('.txt', '.npz')
    np.savez(npz_path, W1=weights[0], W2=weights[1], W3=weights[2])
    print(f"  Weights (npz) saved to: {npz_path}")

    print("=" * 60)


if __name__ == "__main__":
    main()
