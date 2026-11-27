/* Double rings on elastic foundation: closed-form solution by modal decoupling.
 *
 * With U = (u', v')^T the thesis equations (36)-(37) read
 *     (D^4 + 2 D^2 + 1) U + G U = 0,   G = [[ (l2^2+1) mu, -mu ], [ -l3^2, l3^2 ]],
 *     mu = l3^2 rho^3 / l1^2 = k' R1^3 / (E I),  rho = R1/R2.
 * G has two real eigenvalues g1 > g2 > 0. In modal coordinates every boundary
 * condition decouples too, so each mode is a single ring on a foundation with
 * lambda^2 = g, whose response to unit (w' + w''')(0) = 1 is
 *     w(theta; g) = -Im[ cosh(r(pi-theta)) / (r sinh(r pi)) ] / sqrt(g) - 1/(pi (1+g)),
 *     r = alpha + i beta,  r^2 = -1 + i sqrt(g).
 * Sign convention inside this file follows the thesis (outward positive).
 */
var Ring = (function () {
  "use strict";
  var PI = Math.PI;

  /* ---- one mode: constants that do not depend on theta ---- */
  function mode(g) {
    var sq = Math.sqrt(1 + g);
    var al2 = g / (2 * (sq + 1));            // (sqrt(1+g) - 1) / 2 without cancellation
    var al = Math.sqrt(al2);
    var be = Math.sqrt((sq + 1) / 2);
    var dbe = al2 / (be + 1);                // beta - 1, accurate for small g
    var e1 = Math.exp(-2 * PI * al);
    var s1 = Math.sin(PI * dbe);
    var denRe = -Math.expm1(-2 * PI * al) + e1 * 2 * s1 * s1;   // 1 - e^{-2 r pi}
    var denIm = e1 * Math.sin(2 * PI * dbe);
    var dn = denRe * denRe + denIm * denIm;
    var rr = al * al + be * be;              // |r|^2 = sqrt(1+g)
    return {
      g: g, sg: Math.sqrt(g), al: al, be: be,
      idRe: denRe / dn, idIm: -denIm / dn,   // 1/den
      irRe: al / rr, irIm: -be / rr,         // 1/r
      ir2Re: -1 / (1 + g), ir2Im: -Math.sqrt(g) / (1 + g),   // 1/r^2 = 1/(-1 + i sqrt g)
      c0: 1 / (PI * (1 + g))
    };
  }

  /* ---- kernels of one mode at angle t (0..pi); writes into out[0..4] ----
   * out[0] = w            deflection
   * out[1] = w + w''      bending-moment kernel
   * out[2] = w' + w'''    shear kernel
   * out[3] = w'' + w''''  part of the axial-force kernel
   * out[4] = int_0^t w    (minus the tangential displacement)            */
  function kern(m, t, out) {
    var a = m.al, b = m.be;
    var e = Math.exp(-a * t), pr = e * Math.cos(b * t), pi_ = -e * Math.sin(b * t);
    var t2 = 2 * PI - t, e2 = Math.exp(-a * t2), mr = e2 * Math.cos(b * t2), mi = -e2 * Math.sin(b * t2);
    // ch = (ep + em)/den, sh = (ep - em)/den
    var cr = pr + mr, ci = pi_ + mi, sr = pr - mr, si = pi_ - mi;
    var chR = cr * m.idRe - ci * m.idIm, chI = cr * m.idIm + ci * m.idRe;
    var shR = sr * m.idRe - si * m.idIm, shI = sr * m.idIm + si * m.idRe;
    // ch / r
    var qR = chR * m.irRe - chI * m.irIm, qI = chR * m.irIm + chI * m.irRe;
    out[0] = -qI / m.sg - m.c0;
    out[1] = -qR - m.c0;
    out[2] = shR;
    out[3] = -(a * chR - b * chI);
    // (sh - 1) / r^2
    var dR = shR - 1, dI = shI;
    out[4] = (dR * m.ir2Im + dI * m.ir2Re) / m.sg - m.c0 * t;
    return out;
  }

  /* ---- the 2x2 coupling: eigenvalues, weights ---- */
  function modal(l1, l2, l3, rho) {
    var mu = l3 * l3 * rho * rho * rho / (l1 * l1);
    var a1 = l2 * l2 * mu, b1 = mu, a2 = l3 * l3;
    var tr = a1 + b1 + a2;
    var d0 = a1 + b1 - a2;
    var disc = Math.sqrt(d0 * d0 + 4 * a2 * b1);
    var g1 = (tr + disc) / 2;
    var g2 = a1 * a2 / g1;
    // (g1 - a2)(a2 - g2) = a2 b1 : take the larger factor directly, the other from the product
    var hi, lo;               // hi = g1 - a2, lo = a2 - g2
    if (d0 >= 0) { hi = (disc + d0) / 2; lo = a2 * b1 / hi; }
    else { lo = (disc - d0) / 2; hi = a2 * b1 / lo; }
    return {
      mu: mu, a1: a1, b1: b1, a2: a2, g1: g1, g2: g2, disc: disc,
      w1: lo / disc,          // weight of mode 1 in the outer ring
      w2: hi / disc,          // weight of mode 2 in the outer ring
      cu: b1 / disc,          // inner ring: u = f cu (w(g2) - w(g1))
      m1: mode(g1), m2: mode(g2)
    };
  }

  var k1 = new Float64Array(5), k2 = new Float64Array(5);

  /* compliance v(0)/F and stiffness s = F / v(0) */
  function stiffness(l1, l2, l3, rho) {
    var M = modal(l1, l2, l3, rho);
    kern(M.m1, 0, k1); kern(M.m2, 0, k2);
    return 1 / (PI * l3 * l3 * (M.w1 * k1[0] + M.w2 * k2[0]));
  }

  /* Full field on n+1 equally spaced angles in [0, pi].
   * F is the thesis non-dimensional force (outward positive).
   * Forces are in units of 2 pi k'(R2-R1); moments in that unit times R2.   */
  function solve(l1, l2, l3, rho, F, n) {
    var M = modal(l1, l2, l3, rho);
    var N = n + 1, f = PI * l3 * l3 * F;
    var o = {
      modal: M, n: n, F: F,
      theta: new Float64Array(N),
      u: new Float64Array(N), v: new Float64Array(N),        // radial displacement / (R2-R1)
      tu: new Float64Array(N), tv: new Float64Array(N),      // tangential displacement / (R2-R1)
      Mu: new Float64Array(N), Mv: new Float64Array(N),      // bending moment
      Qu: new Float64Array(N), Qv: new Float64Array(N),      // shear force
      Nu: new Float64Array(N), Nv: new Float64Array(N),      // axial force
      v1: new Float64Array(N), v2: new Float64Array(N),      // modal parts of v
      u1: new Float64Array(N), u2: new Float64Array(N)       // modal parts of u
    };
    var c2 = 1 / (2 * PI), l32 = l3 * l3, iw = 1 / M.disc;   // cu / mu = 1/disc
    for (var i = 0; i < N; i++) {
      var t = PI * i / n;
      kern(M.m1, t, k1); kern(M.m2, t, k2);
      o.theta[i] = t;
      var v1 = f * M.w1 * k1[0], v2 = f * M.w2 * k2[0];
      var u1 = -f * M.cu * k1[0], u2 = f * M.cu * k2[0];
      o.v1[i] = v1; o.v2[i] = v2; o.u1[i] = u1; o.u2[i] = u2;
      var v = v1 + v2, u = u1 + u2;
      o.v[i] = v; o.u[i] = u;
      o.tv[i] = -f * (M.w1 * k1[4] + M.w2 * k2[4]);
      o.tu[i] = -f * M.cu * (k2[4] - k1[4]);
      // outer ring: divide by l3^2 ; inner ring: divide by mu  (cu/mu = 1/disc)
      o.Mv[i] = c2 * f * (M.w1 * k1[1] + M.w2 * k2[1]) / l32;
      o.Qv[i] = c2 * f * (M.w1 * k1[2] + M.w2 * k2[2]) / l32;
      o.Mu[i] = c2 * rho * f * iw * (k2[1] - k1[1]);
      o.Qu[i] = c2 * f * iw * (k2[2] - k1[2]);
      o.Nv[i] = c2 * (-(v - u) - f * (M.w1 * k1[3] + M.w2 * k2[3]) / l32);
      o.Nu[i] = c2 * (-(l2 * l2 + 1) * u + v - f * iw * (k2[3] - k1[3]));
    }
    o.s = F / o.v[0];
    return o;
  }

  /* The same solution in real elementary functions, exactly as printed on the page. With x = pi - theta,
   *   Phi_j = cosh(al_j x) cos(be_j x),  Psi_j = sinh(al_j x) sin(be_j x),
   *   X_j   = sinh(al_j x) cos(be_j x),  Y_j   = cosh(al_j x) sin(be_j x),
   *   w_j = a_j Phi_j + b_j Psi_j - c_j,   v = f (om1 w_1 + om2 w_2),   u = f eta (w_2 - w_1).
   * Returns every constant, and for each plotted quantity its five coefficients on
   * (Phi_1, Psi_1, Phi_2, Psi_2, 1); the two shear forces are on (X_1, Y_1, X_2, Y_2, 1) instead. */
  function real(l1, l2, l3, rho, F) {
    var M = modal(l1, l2, l3, rho), l32 = l3 * l3, f = PI * l32 * F;
    function consts(m) {
      var E = Math.exp(-PI * m.al), E2 = E * E;
      var dbe = m.al * m.al / (m.be + 1);                    // beta - 1
      var sb = -Math.sin(PI * dbe), cb = -Math.cos(PI * dbe);  // sin(beta pi), cos(beta pi)
      var one = -Math.expm1(-2 * PI * m.al);                 // 1 - E^2
      var D = one * one + 4 * E2 * sb * sb;
      var p = 2 * E * one * cb / D, q = 2 * E * (1 + E2) * sb / D;
      var rt = Math.sqrt(m.g * (1 + m.g)), a = (m.be * p + m.al * q) / rt, b = (m.be * q - m.al * p) / rt;
      return {
        g: m.g, al: m.al, be: m.be, p: p, q: q, a: a, b: b, c: m.c0,
        m: [m.sg * b, -m.sg * a],                                   // m_j on (Phi, Psi); its constant is -c
        t: [p, q],                                                  // t_j on (X, Y)
        n: [-(m.al * p + m.be * q), -(m.al * q - m.be * p)]         // n_j on (Phi, Psi)
      };
    }
    var c1 = consts(M.m1), c2 = consts(M.m2), w1 = M.w1, w2 = M.w2, eta = M.cu;
    c1.om = w1; c2.om = w2;
    var K = f / (2 * PI * l32), L = f / (2 * PI * M.disc), h = 1 / (2 * PI), k2 = l2 * l2 + 1;
    var V = [f * w1 * c1.a, f * w1 * c1.b, f * w2 * c2.a, f * w2 * c2.b, -f * (w1 * c1.c + w2 * c2.c)];
    var U = [-f * eta * c1.a, -f * eta * c1.b, f * eta * c2.a, f * eta * c2.b, f * eta * (c1.c - c2.c)];
    var nv = [w1 * c1.n[0], w1 * c1.n[1], w2 * c2.n[0], w2 * c2.n[1], 0];        // om1 n_1 + om2 n_2
    var nu = [-c1.n[0], -c1.n[1], c2.n[0], c2.n[1], 0];                          // n_2 - n_1
    var Nv = [], Nu = [];
    for (var i = 0; i < 5; i++) {
      Nv.push(-h * (V[i] - U[i] + f / l32 * nv[i]));
      Nu.push(h * (V[i] - k2 * U[i] - f / M.disc * nu[i]));
    }
    return {
      mu: M.mu, kappa: M.a1 + M.b1, eta: eta, f: f, F: F, modes: [c1, c2],
      V: V, U: U,
      Mv: [K * w1 * c1.m[0], K * w1 * c1.m[1], K * w2 * c2.m[0], K * w2 * c2.m[1], -K * (w1 * c1.c + w2 * c2.c)],
      Qv: [K * w1 * c1.t[0], K * w1 * c1.t[1], K * w2 * c2.t[0], K * w2 * c2.t[1], 0],
      Nv: Nv,
      Mu: [-rho * L * c1.m[0], -rho * L * c1.m[1], rho * L * c2.m[0], rho * L * c2.m[1], rho * L * (c1.c - c2.c)],
      Qu: [-L * c1.t[0], -L * c1.t[1], L * c2.t[0], L * c2.t[1], 0],
      Nu: Nu
    };
  }

  /* value at angle t of a quantity given by its five coefficients; shear = true for the (X, Y) basis */
  function evalReal(r, co, t, shear) {
    var x = PI - t, s = co[4];
    for (var j = 0; j < 2; j++) {
      var m = r.modes[j], ch = Math.cosh(m.al * x), sh = Math.sinh(m.al * x), c = Math.cos(m.be * x), sn = Math.sin(m.be * x);
      s += shear ? co[2 * j] * sh * c + co[2 * j + 1] * ch * sn : co[2 * j] * ch * c + co[2 * j + 1] * sh * sn;
    }
    return s;
  }

  return { mode: mode, kern: kern, modal: modal, stiffness: stiffness, solve: solve, real: real, evalReal: evalReal };
})();
if (typeof module !== "undefined") module.exports = Ring;
