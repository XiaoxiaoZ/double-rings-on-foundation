"""High-precision port of the thesis algorithm (8x8 eig + 10x10 solve) with mpmath."""
import mpmath as mp
mp.mp.dps = 60

def thesis_mp(l1, l2, l3, rho, force, thetas):
    l1, l2, l3, rho, force = [mp.mpf(x) for x in (l1, l2, l3, rho, force)]
    mu = l3**2 * rho**3 / l1**2
    a = 1 + (l2**2 + 1) * mu; b = -mu; c = 1 + l3**2; d = -l3**2
    A = mp.zeros(8, 8)
    A[0, 1] = A[1, 2] = A[2, 3] = 1
    A[3, 0] = -a; A[3, 2] = -2; A[3, 4] = -b
    A[4, 5] = A[5, 6] = A[6, 7] = 1
    A[7, 0] = -d; A[7, 4] = -c; A[7, 6] = -2
    r, V = mp.eig(A)
    pi = mp.pi
    E = lambda j, t: mp.exp(r[j] * t)
    B = mp.zeros(10, 10); rhs = mp.zeros(10, 1)
    for j in range(8):
        B[0, j] = V[0, j]; B[1, j] = V[4, j]
        B[2, j] = V[0, j] * E(j, pi); B[3, j] = V[4, j] * E(j, pi)
        B[4, j] = (V[0, j] + V[2, j]) * E(j, pi); B[5, j] = (V[4, j] + V[6, j]) * E(j, pi)
        B[6, j] = (V[0, j] + V[2, j]); B[7, j] = (V[4, j] + V[6, j])
        B[8, j] = V[0, j] * (E(j, pi) - 1) / r[j]**2
        B[9, j] = V[4, j] * (E(j, pi) - 1) / r[j]**2
    B[8, 8] = pi; B[9, 9] = pi
    rhs[7] = pi * l3**2 * force
    C = mp.lu_solve(B, rhs)
    out = []
    for t in thetas:
        t = mp.mpf(t)
        def row(i, p):   # p=-2: double integral, -1: integral, 0: value
            return sum(V[i, j] * E(j, t) * r[j]**p * C[j] for j in range(8))
        u = mp.re(row(0, -1) + C[8]); v = mp.re(row(4, -1) + C[9])
        u1 = mp.re(row(0, 0)); u2 = mp.re(row(1, 0)); u3 = mp.re(row(2, 0)); u4 = mp.re(row(3, 0))
        v1 = mp.re(row(4, 0)); v2 = mp.re(row(5, 0)); v3 = mp.re(row(6, 0)); v4 = mp.re(row(7, 0))
        # int_0^t u
        Iu = mp.re(sum(V[0, j] * (E(j, t) - 1) / r[j]**2 * C[j] for j in range(8)) + C[8] * t)
        Iv = mp.re(sum(V[4, j] * (E(j, t) - 1) / r[j]**2 * C[j] for j in range(8)) + C[9] * t)
        c2 = 1 / (2 * pi)
        out.append(dict(
            u=u, v=v, tu=-Iu, tv=-Iv,
            Mv=c2 * (v + v2) / l3**2, Qv=c2 * (v1 + v3) / l3**2,
            Mu=c2 * rho * (u + u2) / mu, Qu=c2 * (u1 + u3) / mu,
            Nv=c2 * (-(v - u) - (v2 + v4) / l3**2),
            Nu=c2 * (-(l2**2 + 1) * u + v - (u2 + u4) / mu)))
    return out
