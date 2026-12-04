# Running the tests

```bash
cd cp2
pip install numpy pytest
python -m pytest tests
```

**Covered:**
- `sim.py`: geometry helpers (rotation, reflection, clamping, ray/segment and ray/circle hits, closest point) and feature
  scaling.
- The `Sim` class: invalid `k`, reset state, start position, identical trajectories for identical actions, position,
  speed and sensor bounds with no NaN over 2,000 random frames, the score equal to the summed per-step distance,
  termination exactly at frame 5000, speed-up and turn physics, and a wall crash (bounce, DCC slowdown, frozen controls).
- The network helpers: softmax, the standard and quirky forward pass, and the weights text-format round trip.
- `expert.py`: heuristic decisions and the valid action range; MPC returns valid actions.
- `eval.py`: short `eval_network` / `eval_expert` runs, and the score matching a manual rollout.

**Note:** `generate_track(seed=...)` builds the same regular-polygon track for every seed. The seed creates an RNG that
is never used, so `Sim(seed=...)` does not vary the track.

**Not covered:**
- Training scripts (`train*.py`, `optimize_cmaes.py`, `greedy_improve.py`, `evolve_finetune.py`, `rl_ship.py`): long
  stochastic runs.
- `yMain.js`: a 26k-line three.js scene file with no unit-test surface.
