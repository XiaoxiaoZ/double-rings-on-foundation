const Ring = require('../src/solver.js');
const cases = JSON.parse(process.argv[2]);
const out = cases.map(([l1,l2,l3,rho]) => {
  const o = Ring.solve(l1,l2,l3,rho,1.0,180);
  const pick = k => Array.from(o[k]);
  return {p:[l1,l2,l3,rho], s:o.s, s2: Ring.stiffness(l1,l2,l3,rho), g:[o.modal.g1,o.modal.g2], w:[o.modal.w1,o.modal.w2],
    u:pick('u'),v:pick('v'),tu:pick('tu'),tv:pick('tv'),Mu:pick('Mu'),Mv:pick('Mv'),Qu:pick('Qu'),Qv:pick('Qv'),Nu:pick('Nu'),Nv:pick('Nv'),
    v1:pick('v1'),v2:pick('v2'),u1:pick('u1'),u2:pick('u2')};
});
process.stdout.write(JSON.stringify(out));
