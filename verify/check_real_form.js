// The printed real form (coefficients on cosh/sinh x cos/sin) must reproduce what the page plots.
const Ring = require('../src/solver.js');
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const lu = (a, b) => Math.pow(10, Math.log10(a) + (Math.log10(b) - Math.log10(a)) * rnd());
const cases = [[1,1,5,0.6],[10,10,50,0.6],[10,10,0.1,0.6],[10,16,0.5,0.6],[10,0.1,0.5,0.6],[0.2,0.3,50,0.6],[0.1,0.1,0.1,0.5],[20,20,50,0.9],[0.1,20,50,0.9],[20,0.1,50,0.5]];
for (let i = 0; i < 400; i++) cases.push([lu(0.1,20), lu(0.1,20), lu(0.1,50), 0.5 + 0.4 * rnd()]);
const keys = [['v','V',0],['u','U',0],['Mv','Mv',0],['Qv','Qv',1],['Nv','Nv',0],['Mu','Mu',0],['Qu','Qu',1],['Nu','Nu',0]];
const worst = {}; let worstCase = null, w = 0;
for (const c of cases) {
  const F = -0.07, o = Ring.solve(c[0], c[1], c[2], c[3], F, 180), r = Ring.real(c[0], c[1], c[2], c[3], F);
  for (const [a, b, sh] of keys) {
    let scale = 0, err = 0;
    for (let i = 0; i <= 180; i++) { scale = Math.max(scale, Math.abs(o[a][i])); err = Math.max(err, Math.abs(Ring.evalReal(r, r[b], o.theta[i], sh) - o[a][i])); }
    const e = err / (scale || 1); worst[a] = Math.max(worst[a] || 0, e); if (e > w) { w = e; worstCase = [a, c]; }
  }
}
console.log(cases.length, 'parameter sets, 181 angles each. Worst relative difference, printed real form vs plotted solution:');
console.log(Object.fromEntries(Object.entries(worst).map(([k, v]) => [k, v.toExponential(1)])));
console.log('worst case', worstCase);
