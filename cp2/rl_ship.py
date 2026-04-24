#!/usr/bin/env python3
"""
rl_ship.py — PPO from scratch for competition driving policy.
k=5, 2x100 hidden, randomized tracks every episode.
No external RL libs. Pure numpy + torch.
"""

import os
import sys
import time
import functools
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sim import Sim, serialize_weights, parse_weights, nn_forward_quirk

print = functools.partial(print, flush=True)

# ─── Config ──────────────────────────────────────────────────────────────
K = 5
N_HIDDEN = 100
OBS_DIM = 4 + K
N_ACTIONS = 4

N_ENVS = 16
STEPS_PER_ROLLOUT = 256
GAMMA = 0.95
GAE_LAMBDA = 0.9
CLIP_EPS = 0.1
LR_POL = 3e-4
LR_VAL = 1e-3
ENT_START = 0.001
ENT_END = 0.0001
N_OPT_EPOCHS = 4
MINIBATCH = 512
MAX_UPDATES = 600
MAX_WALL = 35 * 60
EVAL_EVERY = 20
N_EVAL = 10
VCOEFF = 1.0
MAX_GRAD_NORM = 0.5
ALIVE_REW = 1.0
COOLDOWN_REW = -0.5
CRASH_PENALTY = -1.0
DIST_BONUS = 50.0
SENSOR_REW = 2.0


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


class Value(nn.Module):
    def __init__(self, dim=OBS_DIM, nh=N_HIDDEN):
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
        self.sims = [Sim(k=k, seed=np.random.randint(0, 10**9)) for _ in range(n)]
        self.prev_ct = [0] * n

    def reset_all(self):
        obs = []
        for i, s in enumerate(self.sims):
            s.reset(seed=np.random.randint(0, 10**9))
            self.prev_ct[i] = 0
            obs.append(s.get_feature_flat())
        return np.stack(obs)

    def step(self, actions):
        obs, rews, dones, alives = [], [], [], []
        for i, (s, a) in enumerate(zip(self.sims, actions)):
            prev_ct = self.prev_ct[i]
            alive = 1.0 if prev_ct == 0 else 0.0
            alives.append(alive)
            _, dist, d = s.step(int(a))
            features = s.get_feature_flat()
            min_sensor = features[4:].min()
            if s.car.ct == 0:
                shaped_r = ALIVE_REW + dist * DIST_BONUS + (min_sensor - 0.3) * SENSOR_REW
            elif prev_ct == 0:
                shaped_r = CRASH_PENALTY
            else:
                shaped_r = COOLDOWN_REW
            self.prev_ct[i] = s.car.ct
            rews.append(shaped_r)
            dones.append(d)
            if d:
                s.reset(seed=np.random.randint(0, 10**9))
                self.prev_ct[i] = 0
                features = s.get_feature_flat()
            obs.append(features)
        return (np.stack(obs), np.array(rews, dtype=np.float32),
                np.array(dones, dtype=np.float32), np.array(alives, dtype=np.float32))


# ─── GAE ─────────────────────────────────────────────────────────────────

def compute_gae(rewards, values, dones, next_val):
    T, N = rewards.shape
    adv = np.zeros((T, N), dtype=np.float32)
    gae = np.zeros(N, dtype=np.float32)
    for t in reversed(range(T)):
        nv = next_val if t == T - 1 else values[t + 1]
        delta = rewards[t] + GAMMA * nv * (1 - dones[t]) - values[t]
        gae = delta + GAMMA * GAE_LAMBDA * (1 - dones[t]) * gae
        adv[t] = gae
    return adv, adv + values


# ─── Eval using TORCH inference (fast, verified to match quirky) ─────────

def evaluate(policy, seeds, max_frames=5000):
    """Eval using torch forward pass directly (matches quirky within 1e-7)."""
    policy.eval()
    scores = []
    with torch.no_grad():
        for seed in seeds:
            sim = Sim(k=K, seed=seed)
            for _ in range(max_frames):
                feat = torch.tensor(sim.get_feature_flat(), dtype=torch.float32).unsqueeze(0)
                logits = policy(feat)
                action = logits.argmax(dim=1).item()
                _, _, done = sim.step(action)
                if done:
                    break
            scores.append(sim.car.score)
    policy.train()
    return np.array(scores)


# ─── Main ────────────────────────────────────────────────────────────────

def main():
    print("=" * 60)
    print("PPO | k=5 | 2x100 | 16 envs | random tracks")
    print("=" * 60)
    t0 = time.time()

    # Check BC weights
    bc_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "weights_bc_best.txt")
    use_bc = False
    if os.path.exists(bc_path):
        try:
            bc_w = parse_weights(open(bc_path).read())
            if bc_w[0].shape[0] - 5 == K and bc_w[0].shape[1] == N_HIDDEN:
                use_bc = True
                print("  Warm-starting from BC weights")
            else:
                print(f"  BC weights k={bc_w[0].shape[0]-5} != {K}, random init")
        except Exception:
            print("  Cannot load BC weights, random init")
    else:
        print("  No BC weights found, random init")

    pol = Policy()
    val = Value()

    if use_bc:
        W1, W2, W3 = bc_w
        with torch.no_grad():
            pol.w_scalar.copy_(torch.tensor(W1[:4], dtype=torch.float32))
            pol.w_sensor.copy_(torch.tensor(W1[4, :K], dtype=torch.float32))
            pol.b1.copy_(torch.tensor(W1[5:].sum(axis=0), dtype=torch.float32))
            pol.fc2.weight.copy_(torch.tensor(W2[:N_HIDDEN].T, dtype=torch.float32))
            pol.fc2.bias.copy_(torch.tensor(W2[N_HIDDEN], dtype=torch.float32))
            pol.fc3.weight.copy_(torch.tensor(W3[:N_HIDDEN].T, dtype=torch.float32))
            pol.fc3.bias.copy_(torch.tensor(W3[N_HIDDEN], dtype=torch.float32))

    pol_opt = torch.optim.Adam(pol.parameters(), lr=LR_POL)
    val_opt = torch.optim.Adam(val.parameters(), lr=LR_VAL)
    env = VecEnv(N_ENVS, K)
    obs = env.reset_all()

    best_score = -1e9
    best_w = None
    total_trans = N_ENVS * STEPS_PER_ROLLOUT

    # Verify quirky forward matches torch forward
    with torch.no_grad():
        test_obs = torch.tensor(obs[:1], dtype=torch.float32)
        torch_logits = pol(test_obs).numpy()[0]
        qw = pol.to_quirky()
        sim_feat = [obs[0, 0], obs[0, 1], obs[0, 2], obs[0, 3], list(obs[0, 4:])]
        from sim import softmax as np_softmax, mat_dot_vec_col_quirk, relu as np_relu
        z1 = mat_dot_vec_col_quirk(qw[0], sim_feat)
        a1 = np_relu(z1)
        z2 = qw[1][:N_HIDDEN].T @ a1 + qw[1][N_HIDDEN]
        a2 = np_relu(z2)
        z3 = qw[2][:N_HIDDEN].T @ a2 + qw[2][N_HIDDEN]
        diff = np.abs(torch_logits - z3).max()
        print(f"  Torch↔Quirky max diff: {diff:.2e} {'OK' if diff < 1e-4 else 'MISMATCH!'}")

    # Initial eval
    init_seeds = [np.random.randint(0, 10**9) for _ in range(N_EVAL)]
    sc0 = evaluate(pol, init_seeds)
    print(f"  Initial eval: mean={sc0.mean():.2f} std={sc0.std():.2f}")

    print(f"\n  Config: {MAX_UPDATES} updates, {total_trans} trans/update, eval every {EVAL_EVERY}")
    print(f"  Reward: alive={ALIVE_REW} cooldown={COOLDOWN_REW} crash={CRASH_PENALTY} dist_bonus={DIST_BONUS}")
    print(f"  γ={GAMMA} λ={GAE_LAMBDA} LR_pol={LR_POL} LR_val={LR_VAL} ent={ENT_START}→{ENT_END}")
    print(f"  ALIVE-FRAME MASKING: policy trains only on alive frames\n")

    for upd in range(MAX_UPDATES):
        elapsed = time.time() - t0
        if elapsed > MAX_WALL:
            print(f"\n  Time limit ({elapsed/60:.1f}m)")
            break

        frac = upd / MAX_UPDATES
        ent_c = ENT_START + (ENT_END - ENT_START) * frac
        for pg in pol_opt.param_groups:
            pg['lr'] = LR_POL * (1 - 0.9 * frac)
        for pg in val_opt.param_groups:
            pg['lr'] = LR_VAL * (1 - 0.9 * frac)

        # ── Collect rollout ──
        r_obs = np.zeros((STEPS_PER_ROLLOUT, N_ENVS, OBS_DIM), dtype=np.float32)
        r_act = np.zeros((STEPS_PER_ROLLOUT, N_ENVS), dtype=np.int64)
        r_rew = np.zeros((STEPS_PER_ROLLOUT, N_ENVS), dtype=np.float32)
        r_done = np.zeros((STEPS_PER_ROLLOUT, N_ENVS), dtype=np.float32)
        r_lp = np.zeros((STEPS_PER_ROLLOUT, N_ENVS), dtype=np.float32)
        r_val = np.zeros((STEPS_PER_ROLLOUT, N_ENVS), dtype=np.float32)
        r_alive = np.zeros((STEPS_PER_ROLLOUT, N_ENVS), dtype=np.float32)

        with torch.no_grad():
            for t in range(STEPS_PER_ROLLOUT):
                ot = torch.tensor(obs, dtype=torch.float32)
                logits = pol(ot)
                dist = torch.distributions.Categorical(logits=logits)
                acts = dist.sample()

                r_obs[t] = obs
                r_act[t] = acts.numpy()
                r_lp[t] = dist.log_prob(acts).numpy()
                r_val[t] = val(ot).numpy()

                obs, rews, dones, alive = env.step(acts.numpy())
                r_rew[t] = rews
                r_done[t] = dones
                r_alive[t] = alive

            nv = val(torch.tensor(obs, dtype=torch.float32)).numpy()

        # ── GAE ──
        adv, ret = compute_gae(r_rew, r_val, r_done, nv)

        # Flatten
        flat_alive = r_alive.reshape(-1)
        alive_idx = np.where(flat_alive > 0)[0]
        n_alive = len(alive_idx)

        b_obs_all = torch.tensor(r_obs.reshape(-1, OBS_DIM), dtype=torch.float32)
        b_ret_all = torch.tensor(ret.reshape(-1), dtype=torch.float32)

        # Policy trains only on alive frames
        b_obs = b_obs_all[alive_idx]
        b_act = torch.tensor(r_act.reshape(-1)[alive_idx], dtype=torch.long)
        b_lp = torch.tensor(r_lp.reshape(-1)[alive_idx], dtype=torch.float32)
        b_adv = adv.reshape(-1)[alive_idx]
        b_adv = (b_adv - b_adv.mean()) / (b_adv.std() + 1e-8)
        b_adv = torch.tensor(b_adv, dtype=torch.float32)

        alive_pct = 100 * n_alive / total_trans

        # ── PPO update ──
        pg_sum = v_sum = ent_sum = 0.0
        n_pol_steps = n_val_steps = 0
        for _ in range(N_OPT_EPOCHS):
            # Policy update on alive frames only
            pol_perm = np.random.permutation(n_alive)
            for s in range(0, n_alive, MINIBATCH):
                e = min(s + MINIBATCH, n_alive)
                idx = pol_perm[s:e]

                mb_logits = pol(b_obs[idx])
                d = torch.distributions.Categorical(logits=mb_logits)
                nlp = d.log_prob(b_act[idx])
                ent = d.entropy().mean()

                ratio = torch.exp(nlp - b_lp[idx])
                s1 = ratio * b_adv[idx]
                s2 = torch.clamp(ratio, 1 - CLIP_EPS, 1 + CLIP_EPS) * b_adv[idx]
                pg = -torch.min(s1, s2).mean()

                pol_loss = pg - ent_c * ent
                pol_opt.zero_grad()
                pol_loss.backward()
                nn.utils.clip_grad_norm_(pol.parameters(), MAX_GRAD_NORM)
                pol_opt.step()

                pg_sum += pg.item()
                ent_sum += ent.item()
                n_pol_steps += 1

            # Value update on ALL frames
            val_perm = np.random.permutation(total_trans)
            for s in range(0, total_trans, MINIBATCH):
                e = min(s + MINIBATCH, total_trans)
                idx = val_perm[s:e]

                v_pred = val(b_obs_all[idx])
                vl = F.mse_loss(v_pred, b_ret_all[idx])

                val_loss = VCOEFF * vl
                val_opt.zero_grad()
                val_loss.backward()
                nn.utils.clip_grad_norm_(val.parameters(), MAX_GRAD_NORM)
                val_opt.step()

                v_sum += vl.item()
                n_val_steps += 1

        avg_r = r_rew.mean()
        if (upd + 1) % 5 == 0 or upd == 0:
            print(f"  upd {upd+1:4d} | r={avg_r:.6f} | pg={pg_sum/n_pol_steps:.4f} "
                  f"v={v_sum/n_val_steps:.4f} ent={ent_sum/n_pol_steps:.3f} "
                  f"alive={alive_pct:.0f}% | {elapsed:.0f}s")

        # ── Eval ──
        if (upd + 1) % EVAL_EVERY == 0:
            seeds = [np.random.randint(0, 10**9) for _ in range(N_EVAL)]
            sc = evaluate(pol, seeds)
            ms = sc.mean()
            print(f"  >>> EVAL {upd+1}: mean={ms:.2f} std={sc.std():.2f} "
                  f"min={sc.min():.2f} max={sc.max():.2f}")
            if ms > best_score:
                best_score = ms
                best_w = pol.to_quirky()
                torch.save({'pol': pol.state_dict(), 'val': val.state_dict(),
                            'upd': upd + 1, 'score': best_score},
                           os.path.join(os.path.dirname(os.path.abspath(__file__)), "rl_best.pt"))
                print(f"  >>> NEW BEST: {best_score:.2f}")

    # ── Finalize ──
    elapsed = time.time() - t0
    print(f"\n{'='*60}")
    print(f"Training done in {elapsed/60:.1f} min")

    if best_w is None:
        best_w = pol.to_quirky()
        sc = evaluate(pol, [np.random.randint(0, 10**9) for _ in range(N_EVAL)])
        best_score = sc.mean()
        print(f"  Final eval: mean={best_score:.2f}")

    text = serialize_weights(best_w)
    base = os.path.dirname(os.path.abspath(__file__))
    for fn in ["SUBMIT_ME.txt", "SUBMIT_ME_NET2.txt"]:
        p = os.path.join(base, fn)
        with open(p, 'w') as f:
            f.write(text)
        print(f"  Written: {p}")

    # Holdout eval on 20 fresh seeds (5000-5019)
    print("\n  Holdout eval (seeds 5000-5019)...")
    hs = evaluate(pol, range(5000, 5020))
    print(f"  mean={hs.mean():.2f} std={hs.std():.2f} min={hs.min():.2f} max={hs.max():.2f}")

    print(f"\n  First 200 chars of submission:")
    print(text[:200])
    print("\n" + "=" * 60)


if __name__ == "__main__":
    main()
