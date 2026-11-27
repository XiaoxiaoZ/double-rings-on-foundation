"""The solver used by the page (src/solver.js) against a high-precision run of the eigenvalue algorithm,
for 240 random parameter sets drawn from the full range of the sliders."""
import json, subprocess, random, time
import numpy as np, mpmath as mp
from ref_mp import thesis_mp
random.seed(20261127)
def lu(a, b): return 10 ** random.uniform(np.log10(a), np.log10(b))
cases = [(lu(0.1, 20), lu(0.1, 20), lu(0.1, 50), random.uniform(0.5, 0.9)) for _ in range(240)]
js = json.loads(subprocess.run(['node', 'jsdump.js', json.dumps(cases)], capture_output=True, text=True, check=True).stdout)
idx = [0, 2, 10, 40, 90, 150, 180]
keys = ['u', 'v', 'tu', 'tv', 'Mu', 'Mv', 'Qu', 'Qv', 'Nu', 'Nv']
worst = {k: 0.0 for k in keys}; worst_s = 0.0; t0 = time.time(); hi = 0
for c, J in zip(cases, js):
    try:
        mp.mp.dps = 60; ref = thesis_mp(*c, 1.0, [mp.pi * i / 180 for i in idx])
    except ZeroDivisionError:
        mp.mp.dps = 600; hi += 1; ref = thesis_mp(*c, 1.0, [mp.pi * i / 180 for i in idx])
    for k in keys:
        rv = np.array([float(r[k]) for r in ref]); jv = np.array([J[k][i] for i in idx])
        worst[k] = max(worst[k], np.abs(jv - rv).max() / max(np.abs(rv).max(), 1e-300))
    s_ref = 1.0 / float(ref[0]['v']); worst_s = max(worst_s, abs(J['s2'] - s_ref) / s_ref)
print(f"{len(cases)} random cases in {time.time()-t0:.0f}s ({hi} needed 600 digits)")
print("worst relative error per field:", {k: f"{v:.1e}" for k, v in worst.items()})
print("worst relative error of s:", f"{worst_s:.1e}")
