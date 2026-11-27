"""Reference implementations for the double-ring-on-foundation model.

thesis_solver : line-by-line port of the MATLAB appendix (8x8 eig + 10x10 complex solve)
closed_form   : modal decoupling -> two equivalent single rings (what the web page uses)
bvp_solver    : independent collocation solve of the original ODEs (scipy.solve_bvp)
"""
import numpy as np
from scipy.integrate import solve_bvp

PI = np.pi


def coeffs(l1, l2, l3, rho):
    """a,b,c,d of Eq.(60): u4' = -2u3 - a u1 - b v1 ; v4' = -2v3 - c v1 - d u1."""
    mu = l3**2 * rho**3 / l1**2          # k' R1^3 / (E I)
    a = 1 + (l2**2 + 1) * mu
    b = -mu
    c = 1 + l3**2
    d = -l3**2
    return a, b, c, d


# ---------------------------------------------------------------- thesis port
def thesis_solver(l1, l2, l3, rho, delta=None, force=None, thetas=None):
    a, b, c, d = coeffs(l1, l2, l3, rho)
    A = np.zeros((8, 8))
    A[0, 1] = A[1, 2] = A[2, 3] = 1
    A[3, 0] = -a; A[3, 2] = -2; A[3, 4] = -b
    A[4, 5] = A[5, 6] = A[6, 7] = 1
    A[7, 0] = -d; A[7, 4] = -c; A[7, 6] = -2
    r, V = np.linalg.eig(A)
    E = lambda t: np.exp(r * t)
    Er = lambda t: np.exp(r * t) / r
    Err = lambda t: np.exp(r * t) / r**2
    B = np.zeros((10, 10), dtype=complex)
    rhs = np.zeros(10, dtype=complex)
    B[0, :8] = V[0] * E(0)                    # u'(0)=0
    B[1, :8] = V[4] * E(0)                    # v'(0)=0
    B[2, :8] = V[0] * E(PI)                   # u'(pi)=0
    B[3, :8] = V[4] * E(PI)                   # v'(pi)=0
    B[4, :8] = (V[0] + V[2]) * E(PI)          # u'+u'''(pi)=0
    B[5, :8] = (V[4] + V[6]) * E(PI)          # v'+v'''(pi)=0
    B[6, :8] = (V[0] + V[2]) * E(0)           # u'+u'''(0)=0
    if delta is not None:
        B[7, :8] = V[4] * Er(0); B[7, 9] = 1  # v(0)=delta
        rhs[7] = delta
    else:
        B[7, :8] = (V[4] + V[6]) * E(0)       # v'+v'''(0)=pi l3^2 F
        rhs[7] = PI * l3**2 * force
    B[8, :8] = V[0] * (Err(PI) - Err(0)); B[8, 8] = PI   # int u = 0
    B[9, :8] = V[4] * (Err(PI) - Err(0)); B[9, 9] = PI   # int v = 0
    C = np.linalg.solve(B, rhs)
    if thetas is None:
        thetas = np.linspace(0, PI, 181)
    out = {"theta": thetas}
    cc = C[:8]
    def row(i, fun):
        return np.array([np.real((V[i] * fun(t)) @ cc) for t in thetas])
    out["u"] = row(0, Er) + np.real(C[8])
    out["v"] = row(4, Er) + np.real(C[9])
    out["u1"] = row(0, E); out["u2"] = row(1, E); out["u3"] = row(2, E); out["u4"] = row(3, E)
    out["v1"] = row(4, E); out["v2"] = row(5, E); out["v3"] = row(6, E); out["v4"] = row(7, E)
    f0 = np.real(((V[4] + V[6]) * E(0)) @ cc)       # v'(0)+v'''(0)
    out["F"] = f0 / (PI * l3**2)
    out["s"] = out["F"] / out["v"][0]
    out["eig"] = r
    return out


# ---------------------------------------------------------------- closed form
def ab_from_g(g):
    """alpha, beta with (alpha + i beta)^2 = -1 + i sqrt(g)."""
    sq = np.sqrt(1 + g)
    al2 = g / (2 * (sq + 1))            # (sqrt(1+g)-1)/2 without cancellation
    return np.sqrt(al2), np.sqrt((sq + 1) / 2)


def w_single(theta, g, order=0):
    """Single ring on foundation, unit (w'+w''')(0)=1, lambda^2=g.
    Z(theta) = cosh(r(pi-theta)) / (r sinh(r pi)),  r^2 = -1 + i sqrt(g)
    w = -Im(Z)/sqrt(g) - 1/(pi(1+g));  d^n w = -Im((-r)^n Z)/sqrt(g) for even n,
    odd n uses sinh in the numerator."""
    al, be = ab_from_g(g)
    r = al + 1j * be
    theta = np.asarray(theta, dtype=float)
    den = 1 - np.exp(-2 * r * PI)
    ep = np.exp(-r * theta); em = np.exp(-r * (2 * PI - theta))
    ch = (ep + em) / den           # cosh(r(pi-t))/sinh(r pi)
    sh = (ep - em) / den           # sinh(r(pi-t))/sinh(r pi)
    sg = np.sqrt(g)
    # w^(n) = -Im( (-1)^n r^(n-1) * [ch if n even else sh] ) / sqrt(g)  (+ const for n=0)
    kern = ch if order % 2 == 0 else sh
    val = -np.imag((-1) ** order * r ** (order - 1) * kern) / sg
    if order == 0:
        val = val - 1 / (PI * (1 + g))
    return val


def modal(l1, l2, l3, rho):
    mu = l3**2 * rho**3 / l1**2
    a1 = l2**2 * mu      # k  R1^3/(EI)
    b1 = mu              # k' R1^3/(EI)
    a2 = l3**2           # k' R2^3/(E'I')
    tr = a1 + b1 + a2
    disc = np.sqrt((a1 + b1 - a2) ** 2 + 4 * a2 * b1)
    g1 = (tr + disc) / 2
    g2 = a1 * a2 / g1            # = (tr - disc)/2 without cancellation
    return a1, b1, a2, g1, g2


def closed_form(l1, l2, l3, rho, delta=None, force=None, thetas=None):
    a1, b1, a2, g1, g2 = modal(l1, l2, l3, rho)
    if thetas is None:
        thetas = np.linspace(0, PI, 181)
    w1 = (a2 - g2) / (g1 - g2)     # weight of mode 1 in v
    w2 = (g1 - a2) / (g1 - g2)
    cu = b1 / (g1 - g2)
    H1 = w_single(0.0, g1); H2 = w_single(0.0, g2)
    comp = PI * l3**2 * (w1 * H1 + w2 * H2)     # v(0) per unit F
    s = 1 / comp
    F = force if force is not None else s * delta
    f = PI * l3**2 * F
    out = {"theta": thetas, "s": s, "F": F, "g": (g1, g2)}
    for n, (ku, kv) in enumerate([("u", "v"), ("u1", "v1"), ("u2", "v2"), ("u3", "v3"), ("u4", "v4")]):
        W1 = w_single(thetas, g1, n); W2 = w_single(thetas, g2, n)
        out[kv] = f * (w1 * W1 + w2 * W2)
        out[ku] = f * cu * (W2 - W1)
    return out


# ---------------------------------------------------------------- independent BVP
def bvp_solver(l1, l2, l3, rho, force, n=401):
    a, b, c, d = coeffs(l1, l2, l3, rho)
    f = PI * l3**2 * force

    def rhs(t, y):
        u, u1, u2, u3, u4, v, v1, v2, v3, v4, Iu, Iv = y
        return np.vstack([u1, u2, u3, u4, -2 * u3 - a * u1 - b * v1,
                          v1, v2, v3, v4, -2 * v3 - c * v1 - d * u1, u, v])

    def bc(y0, yp):
        return np.array([y0[1], yp[1], y0[1] + y0[3], yp[1] + yp[3],
                         y0[6], yp[6], y0[6] + y0[8] - f, yp[6] + yp[8],
                         y0[10], yp[10], y0[11], yp[11]])

    t = np.linspace(0, PI, n)
    sol = solve_bvp(rhs, bc, t, np.zeros((12, n)), tol=1e-8, max_nodes=20000)
    return sol
