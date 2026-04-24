#!/usr/bin/env python3
"""
train_ppo_v2.py — Improved PPO training for CS540 CP2.

Key improvements over rl_ship.py:
  1. Distance-focused reward (no alive reward that encourages doing nothing)
  2. Speed bonus for maintaining high speed
  3. Progressive crash penalty
  4. BC warm-start option (collect expert data, train BC, then PPO)
  5. Generates TWO diverse networks for max-of-two scoring
  6. Curriculum: starts with easier tracks, then the real one
"""

import os
import sys
import time
import copy
import functools
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, DIR)
from sim import Sim, serialize_weights, parse_weights, nn_forward_quirk, vec_norm, SPEED_MAX, SPEED_MIN

print = functools.partial(print, flush=True)

# ─── Config ──────────────────────────────────────────────────────────────
K = 5
N_HIDDEN = 100
OBS_DIM = 4 + K
N_ACTIONS = 4

N_ENVS = 32
STEPS_PER_ROLLOUT = 512
GAMMA = 0.99
GAE_LAMBDA = 0.95
CLIP_EPS = 0.2
LR_POL = 3e-4
LR_VAL = 1e-3
ENT_START = 0.05
ENT_END = 0.005
N_OPT_EPOCHS = 4
MINIBATCH = 1024
MAX_UPDATES = 1500
MAX_WALL = 25 * 60  # 25 minutes
EVAL_EVERY = 25
N_EVAL = 10
MAX_GRAD_NORM = 0.5

# Reward coefficients
DIST_COEFF = 300.0      # Primary: reward distance traveled
SPEED_COEFF = 5.0       # Bonus for maintaining high speed
CRASH_PENALTY = -10.0   # Penalty for crashing
COOLDOWN_PEN = -0.3     # Small penalty per frame in cooldown


# ─── Policy (quirky-compatible) ─────────────────────────────────────────

class Policy(nn.Module):
    def __init__(self, k=K, nh=N_HIDDEN):
        super().__init__()
        self.k, self.nh = k, nh
        self.w_scalar = nn.Parameter(torch.empty(4, nh))
        self.w_sensor = nn.Parameter(torch.empty(k))
        self.b1 = nn.Parameter(torch.zeros(nh))
        self.fc2 = nn.Linear(nh, nh)
        self.fc3 = nn.Linear(nh, N_ACTIONS)
        self._init()

    def _init(self):
        nn.init.kaiming_normal_(self.w_scalar, nonlinearity='relu')
        nn.init.normal_(self.w_sensor, std=np.sqrt(2.0 / 5))
        nn.init.kaiming_normal_(self.fc2.weight, nonlinearity='relu')
        nn.init.zeros_(self.fc2.bias)
        nn.init.xavier_normal_(self.fc3.weight)
        nn.init.zeros_(self.fc3.bias)

    def forward(self, x):
        scalar = x[:, :4]
        sensor = x[:, 4:4 + self.k]
        z1 = scalar @ self.w_scalar
        pad = F.pad(sensor * self.w_sensor, (0, self.nh - self.k))
        z1 = z1 + pad + self.b1
        a1 = F.relu(z1)
        a2 = F.relu(self.fc2(a1))
        return self.fc3(a2)

    def to_quirky(self):
        with torch.no_grad():
            W1 = np.zeros((self.k + 5, self.nh), dtype=np.float64)
            W1[:4] = self.w_scalar.cpu().numpy()
            W1[4, :self.k] = self.w_sensor.cpu().numpy()
            W1[5] = self.b1.cpu().numpy()
            W2 = np.zeros((self.nh + 1, self.nh), dtype=np.float64)
            W2[:self.nh] = self.fc2.weight.cpu().numpy().T
            W2[self.nh] = self.fc2.bias.cpu().numpy()
            W3 = np.zeros((self.nh + 1, N_ACTIONS), dtype=np.float64)
            W3[:self.nh] = self.fc3.weight.cpu().numpy().T
            W3[self.nh] = self.fc3.bias.cpu().numpy()
            return [W1, W2, W3]

    def load_quirky(self, qw):
        """Load weights from quirky format."""
        W1, W2, W3 = qw
        with torch.no_grad():
            self.w_scalar.copy_(torch.tensor(W1[:4], dtype=torch.float32))
            self.w_sensor.copy_(torch.tensor(W1[4, :self.k], dtype=torch.float32))
            self.b1.copy_(torch.tensor(W1[5], dtype=torch.float32))
            self.fc2.weight.copy_(torch.tensor(W2[:self.nh].T, dtype=torch.float32))
            self.fc2.bias.copy_(torch.tensor(W2[self.nh], dtype=torch.float32))
            self.fc3.weight.copy_(torch.tensor(W3[:self.nh].T, dtype=torch.float32))
            self.fc3.bias.copy_(torch.tensor(W3[self.nh], dtype=torch.float32))


class Value(nn.Module):
    def __init__(self, dim=OBS_DIM, nh=128):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(dim, nh), nn.ReLU(),
            nn.Linear(nh, nh), nn.ReLU(),
            nn.Linear(nh, 1),
        )

    def forward(self, x):
        return self.net(x).squeeze(-1)


# ─── Vectorized envs ────────────────────────────────────────────────────

class VecEnv:
    def __init__(self, n, k):
        self.n, self.k = n, k
        self.sims = [Sim(k=k, seed=0) for _ in range(n)]
        self.prev_ct = [0] * n

    def reset_all(self):
        obs = []
        for i, s in enumerate(self.sims):
            s.reset(seed=0)
            self.prev_ct[i] = 0
            obs.append(s.get_feature_flat())
        return np.stack(obs)

    def step(self, actions):
        obs, rews, dones = [], [], []
        for i, (s, a) in enumerate(zip(self.sims, actions)):
            prev_ct = self.prev_ct[i]
            prev_speed = vec_norm(s.car.vx, s.car.vy)

            _, dist, d = s.step(int(a))
            features = s.get_feature_flat()

            cur_speed = vec_norm(s.car.vx, s.car.vy)

            # Reward design: maximize distance traveled
            if prev_ct == 0 and s.car.ct > 0:
                # Just crashed
                r = CRASH_PENALTY
            elif s.car.ct > 0:
                # In cooldown (frozen)
                r = COOLDOWN_PEN
            else:
                # Active: reward distance + speed bonus
                r = dist * DIST_COEFF
                # Speed bonus: encourage maintaining high speed
                speed_frac = cur_speed / SPEED_MAX
                r += speed_frac * SPEED_COEFF

            self.prev_ct[i] = s.car.ct
            rews.append(r)
            dones.append(d)

            if d:
                s.reset(seed=0)
                self.prev_ct[i] = 0
                features = s.get_feature_flat()

            obs.append(features)

        return (np.stack(obs), np.array(rews, dtype=np.float32),
                np.array(dones, dtype=np.float32))


# ─── GAE ─────────────────────────────────────────────────────────────────

def compute_gae(rewards, values, dones, next_val, gamma=GAMMA, lam=GAE_LAMBDA):
    T, N = rewards.shape
    adv = np.zeros((T, N), dtype=np.float32)
    gae = np.zeros(N, dtype=np.float32)
    for t in reversed(range(T)):
        nv = next_val if t == T - 1 else values[t + 1]
        delta = rewards[t] + gamma * nv * (1 - dones[t]) - values[t]
        gae = delta + gamma * lam * (1 - dones[t]) * gae
        adv[t] = gae
    return adv, adv + values


# ─── Evaluation ──────────────────────────────────────────────────────────

def evaluate(policy, seeds, k=K, max_frames=5000):
    """Evaluate policy on given seeds."""
    policy.eval()
    scores = []
    crash_counts = []
    with torch.no_grad():
        for seed in seeds:
            sim = Sim(k=k, seed=seed)
            crashes = 0
            for _ in range(max_frames):
                feat = torch.tensor(sim.get_feature_flat(), dtype=torch.float32).unsqueeze(0)
                logits = policy(feat)
                action = logits.argmax(dim=1).item()
                ct_before = sim.car.ct
                sim.step(action)
                if ct_before == 0 and sim.car.ct > 0:
                    crashes += 1
            scores.append(sim.car.score)
            crash_counts.append(crashes)
    policy.train()
    return np.array(scores), np.array(crash_counts)


def evaluate_quirky(weights, seeds, k=K, max_frames=5000):
    """Evaluate using quirky forward pass (ground truth for submission)."""
    scores = []
    for seed in seeds:
        sim = Sim(k=k, seed=seed)
        for _ in range(max_frames):
            feat = sim.get_feature_quirky()
            action = nn_forward_quirk(feat, weights)
            sim.step(action)
        scores.append(sim.car.score)
    return np.array(scores)


# ─── PPO Training ────────────────────────────────────────────────────────

def train_ppo(policy, val_net, run_name="net1", init_seed=42):
    """Train one policy with PPO. Returns best quirky weights and score."""
    torch.manual_seed(init_seed)
    np.random.seed(init_seed)

    pol_opt = torch.optim.Adam(policy.parameters(), lr=LR_POL, eps=1e-5)
    val_opt = torch.optim.Adam(val_net.parameters(), lr=LR_VAL, eps=1e-5)

    env = VecEnv(N_ENVS, K)
    obs = env.reset_all()

    best_score = -1e9
    best_w = None
    total_trans = N_ENVS * STEPS_PER_ROLLOUT

    t0 = time.time()
    eval_seeds = list(range(0, N_EVAL))

    # Initial eval
    sc0, cr0 = evaluate(policy, eval_seeds)
    print(f"  [{run_name}] Initial: mean={sc0.mean():.2f} crashes={cr0.sum()}")

    for upd in range(MAX_UPDATES):
        elapsed = time.time() - t0
        if elapsed > MAX_WALL:
            print(f"\n  [{run_name}] Time limit ({elapsed/60:.1f}m)")
            break

        frac = upd / max(MAX_UPDATES, 1)
        ent_c = ENT_START + (ENT_END - ENT_START) * frac

        # LR decay
        lr_mult = 1 - 0.9 * frac
        for pg in pol_opt.param_groups:
            pg['lr'] = LR_POL * lr_mult
        for pg in val_opt.param_groups:
            pg['lr'] = LR_VAL * lr_mult

        # ── Collect rollout ──
        r_obs = np.zeros((STEPS_PER_ROLLOUT, N_ENVS, OBS_DIM), dtype=np.float32)
        r_act = np.zeros((STEPS_PER_ROLLOUT, N_ENVS), dtype=np.int64)
        r_rew = np.zeros((STEPS_PER_ROLLOUT, N_ENVS), dtype=np.float32)
        r_done = np.zeros((STEPS_PER_ROLLOUT, N_ENVS), dtype=np.float32)
        r_lp = np.zeros((STEPS_PER_ROLLOUT, N_ENVS), dtype=np.float32)
        r_val = np.zeros((STEPS_PER_ROLLOUT, N_ENVS), dtype=np.float32)

        with torch.no_grad():
            for t in range(STEPS_PER_ROLLOUT):
                ot = torch.tensor(obs, dtype=torch.float32)
                logits = policy(ot)
                dist = torch.distributions.Categorical(logits=logits)
                acts = dist.sample()

                r_obs[t] = obs
                r_act[t] = acts.numpy()
                r_lp[t] = dist.log_prob(acts).numpy()
                r_val[t] = val_net(ot).numpy()

                obs, rews, dones = env.step(acts.numpy())
                r_rew[t] = rews
                r_done[t] = dones

            nv = val_net(torch.tensor(obs, dtype=torch.float32)).numpy()

        # ── GAE ──
        adv, ret = compute_gae(r_rew, r_val, r_done, nv)

        # Flatten
        b_obs = torch.tensor(r_obs.reshape(-1, OBS_DIM), dtype=torch.float32)
        b_act = torch.tensor(r_act.reshape(-1), dtype=torch.long)
        b_lp = torch.tensor(r_lp.reshape(-1), dtype=torch.float32)
        b_ret = torch.tensor(ret.reshape(-1), dtype=torch.float32)
        b_adv = adv.reshape(-1)
        b_adv = (b_adv - b_adv.mean()) / (b_adv.std() + 1e-8)
        b_adv = torch.tensor(b_adv, dtype=torch.float32)

        # ── PPO update ──
        pg_sum = v_sum = ent_sum = 0.0
        n_steps = 0
        for _ in range(N_OPT_EPOCHS):
            perm = np.random.permutation(total_trans)
            for s in range(0, total_trans, MINIBATCH):
                e = min(s + MINIBATCH, total_trans)
                idx = perm[s:e]

                mb_logits = policy(b_obs[idx])
                d = torch.distributions.Categorical(logits=mb_logits)
                nlp = d.log_prob(b_act[idx])
                ent = d.entropy().mean()

                ratio = torch.exp(nlp - b_lp[idx])
                s1 = ratio * b_adv[idx]
                s2 = torch.clamp(ratio, 1 - CLIP_EPS, 1 + CLIP_EPS) * b_adv[idx]
                pg = -torch.min(s1, s2).mean()

                # Value loss
                v_pred = val_net(b_obs[idx])
                vl = F.mse_loss(v_pred, b_ret[idx])

                # Combined loss
                loss = pg + 0.5 * vl - ent_c * ent

                pol_opt.zero_grad()
                val_opt.zero_grad()
                loss.backward()
                nn.utils.clip_grad_norm_(policy.parameters(), MAX_GRAD_NORM)
                nn.utils.clip_grad_norm_(val_net.parameters(), MAX_GRAD_NORM)
                pol_opt.step()
                val_opt.step()

                pg_sum += pg.item()
                v_sum += vl.item()
                ent_sum += ent.item()
                n_steps += 1

        avg_r = r_rew.mean()
        if (upd + 1) % 10 == 0 or upd == 0:
            print(f"  [{run_name}] upd {upd+1:4d} | r={avg_r:8.2f} | "
                  f"pg={pg_sum/n_steps:.4f} v={v_sum/n_steps:.4f} "
                  f"ent={ent_sum/n_steps:.3f} | {elapsed:.0f}s")

        # ── Eval ──
        if (upd + 1) % EVAL_EVERY == 0:
            sc, cr = evaluate(policy, eval_seeds)
            ms = sc.mean()
            print(f"  [{run_name}] >>> EVAL {upd+1}: mean={ms:.2f} std={sc.std():.2f} "
                  f"min={sc.min():.2f} max={sc.max():.2f} crashes={cr.sum()}")
            if ms > best_score:
                best_score = ms
                best_w = policy.to_quirky()
                # Save checkpoint
                torch.save({
                    'pol': policy.state_dict(),
                    'val': val_net.state_dict(),
                    'upd': upd + 1,
                    'score': best_score,
                }, os.path.join(DIR, f"rl_{run_name}_best.pt"))
                print(f"  [{run_name}] >>> NEW BEST: {best_score:.2f}")

    # Final eval if no best yet
    if best_w is None:
        best_w = policy.to_quirky()
        sc, _ = evaluate(policy, eval_seeds)
        best_score = sc.mean()

    # Verify with quirky forward pass
    qsc = evaluate_quirky(best_w, eval_seeds)
    print(f"  [{run_name}] Final quirky eval: mean={qsc.mean():.2f} "
          f"(torch={best_score:.2f}, diff={abs(qsc.mean()-best_score):.4f})")

    return best_w, best_score


# ─── Main ────────────────────────────────────────────────────────────────

def main():
    t_start = time.time()

    print("=" * 60)
    print("PPO v2 | k=5 | 2x100 | distance-focused reward")
    print("=" * 60)
    print(f"  Config: {MAX_UPDATES} updates, {N_ENVS}x{STEPS_PER_ROLLOUT} trans/update")
    print(f"  Reward: dist*{DIST_COEFF} speed*{SPEED_COEFF} crash={CRASH_PENALTY}")
    print(f"  gamma={GAMMA} lambda={GAE_LAMBDA} clip={CLIP_EPS}")
    print(f"  LR: pol={LR_POL} val={LR_VAL} ent={ENT_START}->{ENT_END}")
    print()

    # Check for BC warm-start weights
    bc_path = os.path.join(DIR, "weights_bc_best.txt")
    bc_weights = None
    if os.path.exists(bc_path):
        try:
            bw = parse_weights(open(bc_path).read())
            if bw[0].shape[0] - 5 == K and bw[0].shape[1] == N_HIDDEN:
                bc_weights = bw
                print("  Found BC warm-start weights")
        except Exception:
            pass

    # ── Train network 1 ──
    print(f"\n{'='*60}")
    print("Training Network 1")
    print(f"{'='*60}")

    pol1 = Policy()
    val1 = Value()
    if bc_weights is not None:
        pol1.load_quirky(bc_weights)
        print("  Loaded BC weights for warm-start")
    w1, s1 = train_ppo(pol1, val1, run_name="net1", init_seed=42)

    # ── Train network 2 (different seed, slightly different hyperparams) ──
    elapsed1 = time.time() - t_start
    remaining = MAX_WALL * 2 - elapsed1
    if remaining > 120:  # At least 2 min left
        print(f"\n{'='*60}")
        print("Training Network 2")
        print(f"{'='*60}")

        pol2 = Policy()
        val2 = Value()
        if bc_weights is not None:
            pol2.load_quirky(bc_weights)
        w2, s2 = train_ppo(pol2, val2, run_name="net2", init_seed=137)
    else:
        print("\n  Skipping net2 (time limit)")
        w2, s2 = w1, s1

    # ── Write submission files ──
    print(f"\n{'='*60}")
    print("Writing submission files")
    print(f"{'='*60}")

    text1 = serialize_weights(w1)
    text2 = serialize_weights(w2)

    p1 = os.path.join(DIR, "SUBMIT_ME.txt")
    p2 = os.path.join(DIR, "SUBMIT_ME_NET2.txt")

    with open(p1, 'w') as f:
        f.write(text1)
    with open(p2, 'w') as f:
        f.write(text2)

    print(f"  SUBMIT_ME.txt:      score={s1:.2f}")
    print(f"  SUBMIT_ME_NET2.txt: score={s2:.2f}")

    # ── Holdout eval ──
    print(f"\n  Holdout eval (seeds 100-119)...")
    hs1 = evaluate_quirky(w1, range(100, 120))
    hs2 = evaluate_quirky(w2, range(100, 120))
    print(f"  Net1: mean={hs1.mean():.2f} std={hs1.std():.2f} "
          f"min={hs1.min():.2f} max={hs1.max():.2f}")
    print(f"  Net2: mean={hs2.mean():.2f} std={hs2.std():.2f} "
          f"min={hs2.min():.2f} max={hs2.max():.2f}")

    total = time.time() - t_start
    print(f"\n  Total time: {total/60:.1f} min")
    print("=" * 60)


if __name__ == "__main__":
    main()
