"""Evaluate the six printed steps literally (as typeset on the page) and compare with the
high-precision port of the thesis algorithm (8x8 eig + 10x10 solve)."""
import random, mpmath as mp
from ref_mp import thesis_mp
mp.mp.dps = 80
pi = mp.pi

def printed(l1, l2, l3, rho, F, theta):
    l1, l2, l3, rho, F, theta = [mp.mpf(z) for z in (l1, l2, l3, rho, F, theta)]
    # step 1
    mu = l3**2 * rho**3 / l1**2; kappa = (l2**2 + 1) * mu; f = pi * l3**2 * F
    root = mp.sqrt((kappa - l3**2)**2 + 4 * mu * l3**2)
    g = [(kappa + l3**2 + root) / 2, (kappa + l3**2 - root) / 2]
    om = [(l3**2 - g[1]) / (g[0] - g[1]), (g[0] - l3**2) / (g[0] - g[1])]
    eta = mu / (g[0] - g[1])
    x = pi - theta
    w = []; W = []; m = []; t = []; n = []; w0 = []
    for j in range(2):
        # step 2
        al = mp.sqrt((mp.sqrt(1 + g[j]) - 1) / 2); be = mp.sqrt((mp.sqrt(1 + g[j]) + 1) / 2)
        den = mp.sinh(al * pi)**2 + mp.sin(be * pi)**2
        p = mp.sinh(al * pi) * mp.cos(be * pi) / den
        q = mp.cosh(al * pi) * mp.sin(be * pi) / den
        a = (be * p + al * q) / mp.sqrt(g[j] * (1 + g[j])); b = (be * q - al * p) / mp.sqrt(g[j] * (1 + g[j]))
        c = 1 / (pi * (1 + g[j]))
        # step 3
        Phi = mp.cosh(al * x) * mp.cos(be * x); Psi = mp.sinh(al * x) * mp.sin(be * x)
        X = mp.sinh(al * x) * mp.cos(be * x); Y = mp.cosh(al * x) * mp.sin(be * x)
        # step 4
        w.append(a * Phi + b * Psi - c)
        W.append((q * X - p * Y) / (mp.sqrt(g[j]) * (1 + g[j])) + (1 - p * X - q * Y) / (1 + g[j]) - c * theta)
        # step 5
        w0.append((be * mp.sinh(2 * al * pi) + al * mp.sin(2 * be * pi)) / (mp.sqrt(g[j] * (1 + g[j])) * (mp.cosh(2 * al * pi) - mp.cos(2 * be * pi))) - c)
        # step 6
        m.append(mp.sqrt(g[j]) * (b * Phi - a * Psi) - c)
        t.append(p * X + q * Y)
        n.append(-(al * p + be * q) * Phi - (al * q - be * p) * Psi)
    v = f * (om[0] * w[0] + om[1] * w[1]); u = f * eta * (w[1] - w[0])
    out = dict(v=v, u=u,
               tv=-f * (om[0] * W[0] + om[1] * W[1]), tu=-f * eta * (W[1] - W[0]),
               s=1 / (pi * l3**2 * (om[0] * w0[0] + om[1] * w0[1])),
               Mv=f / (2 * pi * l3**2) * (om[0] * m[0] + om[1] * m[1]),
               Qv=f / (2 * pi * l3**2) * (om[0] * t[0] + om[1] * t[1]),
               Nv=-(v - u + f / l3**2 * (om[0] * n[0] + om[1] * n[1])) / (2 * pi),
               Mu=rho * f / (2 * pi * (g[0] - g[1])) * (m[1] - m[0]),
               Qu=f / (2 * pi * (g[0] - g[1])) * (t[1] - t[0]),
               Nu=(v - (l2**2 + 1) * u - f / (g[0] - g[1]) * (n[1] - n[0])) / (2 * pi))
    return out

random.seed(7)
def lu(a, b): return 10 ** random.uniform(float(mp.log10(a)), float(mp.log10(b)))
cases = [(1, 1, 5, 0.6), (10, 10, 50, 0.6), (10, 10, 0.1, 0.6), (10, 0.1, 0.5, 0.6), (0.2, 0.3, 50, 0.6), (0.1, 0.1, 0.1, 0.5), (20, 20, 50, 0.9)]
cases += [(lu(0.1, 20), lu(0.1, 20), lu(0.1, 50), random.uniform(0.5, 0.9)) for _ in range(25)]
angles = [0, 3, 20, 55, 90, 140, 180]
keys = ['v', 'u', 'tv', 'tu', 'Mv', 'Qv', 'Nv', 'Mu', 'Qu', 'Nu']
worst = {k: mp.mpf(0) for k in keys + ['s']}
for c in cases:
    ref = thesis_mp(*c, -0.07, [pi * a / 180 for a in angles])
    got = [printed(*c, -0.07, pi * a / 180) for a in angles]
    for k in keys:
        scale = max(abs(r[k]) for r in ref) or mp.mpf(1)
        worst[k] = max(worst[k], max(abs(g_[k] - r[k]) for g_, r in zip(got, ref)) / scale)
    s_ref = mp.mpf(-0.07) / ref[0]['v']
    worst['s'] = max(worst['s'], abs(got[0]['s'] - s_ref) / s_ref)
print(len(cases), "parameter sets x", len(angles), "angles; worst relative difference, printed formulas vs thesis algorithm:")
print({k: mp.nstr(v, 3) for k, v in worst.items()})
