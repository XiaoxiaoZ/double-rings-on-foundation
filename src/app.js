(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var NS = "http://www.w3.org/2000/svg";
  var PI = Math.PI, N = 180;
  var LIM = { l1: [0.1, 20], l2: [0.1, 20], l3: [0.1, 50], rho: [0.5, 0.9], delta: [0, 0.6], force: [0, 0.3] };
  var state = { l1: 1, l2: 1, l3: 5, rho: 0.6, mode: "disp", delta: 0.5, force: 0.07, lang: "en" };
  var PRESETS = {
    dent: { l1: 10, l2: 10, l3: 50 },
    shift: { l1: 10, l2: 10, l3: 0.1 },
    pinned: { l1: 10, l2: 16, l3: 0.5 },
    together: { l1: 10, l2: 0.1, l3: 0.5 },
    lam1: { l1: 0.2, l2: 0.3, l3: 50 }
  };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- the two languages: static text lives in the markup, the rest is here ---------- */
  var TXT = {
    en: {
      title: "Double-Ring Analytical Solution",
      planAria: "Plan view of the device: the pier in the centre, then the inner springs, the inner ring, the outer springs and the outer ring. A ship strikes the outer ring from the right, at θ = 0°.",
      shipAria: "Indentation. Drag, or use the left and right arrow keys.",
      shipValue: "indentation ",
      hint: "Drag the bow to change the indentation.",
      big: function (d, k) { return "In the linear model the indentation is now " + d + " times the ring gap, far beyond small deflections. The drawing is scaled down to 1/" + k + "."; },
      force: "Impact force", dent: "Indentation", unit: "in units of ",
      loadDisp: "indentation", loadForce: "impact force",
      outer: "Outer", inner: "Inner",
      panels: [["Radial displacement", "Displ."], ["Bending moment", "Moment"], ["Shear force", "Shear"], ["Axial force", "Axial"]],
      impact: "impact point", far: "far side",
      forcesAria: function (v, u) { return "Radial displacement, bending moment, shear force and axial force of both rings from θ = 0° to 180°. At the impact point the outer ring moves " + v + " and the inner ring " + u + "."; },
      bound: "upper bound 0.5",
      stiffAria: function (s) { return "Equivalent stiffness s against λ₁, λ₂ and λ₃, one curve each, on logarithmic axes. Current s = " + s + "."; },
      re: "Re", im: "Im",
      eigAria: function (a1, b1, a2, b2) { return "The eight characteristic roots in the complex plane: ±" + a1 + " ± " + b1 + "i for mode 1 and ±" + a2 + " ± " + b2 + "i for mode 2."; },
      modes: [["Mode 1", "rings opposed"], ["Mode 2", "rings together"]], sum: "Sum",
      modalAria: "The radial displacement split into its two modes: the rings move against each other in mode 1 and together in mode 2.",
      over: "over 180°", mode: "Mode ", comma: ", ",
      copied: "Copied.", copyShown: "Copying is blocked here. The text is below: select it and copy."
    },
    zh: {
      title: "弹性地基上双环的解析解",
      planAria: "装置俯视图：中心是桥墩，向外依次是内层弹簧、内环、外层弹簧、外环。船从右侧沿 θ = 0° 方向撞上外环。",
      shipAria: "压入量，可拖动，也可用左右方向键。",
      shipValue: "压入量 ",
      hint: "拖动船头改变压入量。",
      big: function (d, k) { return "按线性模型，压入量已是两环间距的 " + d + " 倍，远超小变形假设。图中的变形缩小到 1/" + k + " 绘制。"; },
      force: "撞击力", dent: "压入量", unit: "单位 ",
      loadDisp: "压入量", loadForce: "撞击力",
      outer: "外环", inner: "内环",
      panels: [["径向位移", "位移"], ["弯矩", "弯矩"], ["剪力", "剪力"], ["轴力", "轴力"]],
      impact: "撞击点", far: "背面",
      forcesAria: function (v, u) { return "内环和外环沿 θ 从 0° 到 180° 的径向位移、弯矩、剪力和轴力。撞击点外环位移 " + v + "，内环 " + u + "。"; },
      bound: "上限 0.5",
      stiffAria: function (s) { return "等效刚度 s 分别随 λ₁、λ₂、λ₃ 变化的三条曲线，对数坐标。当前 s = " + s + "。"; },
      re: "实部", im: "虚部",
      eigAria: function (a1, b1, a2, b2) { return "八个特征根在复平面上的位置：模态 1 为 ±" + a1 + " ± " + b1 + "i，模态 2 为 ±" + a2 + " ± " + b2 + "i。"; },
      modes: [["模态 1", "两环反向"], ["模态 2", "两环同向"]], sum: "合计",
      modalAria: "径向位移拆成两个模态：模态 1 中两环反向，模态 2 中两环同向。",
      over: "超过半圈", mode: "模态 ", comma: "，",
      copied: "已复制。", copyShown: "这里不允许直接复制。文本在下面，选中后复制。"
    }
  };
  function T(k) { return TXT[state.lang][k]; }

  /* derived quantities, refreshed by compute() */
  var S = 0, Fpush = 0, dpush = 0, follow = 0, sol = null, curves = {}, drawK = 1;
  var kA = new Float64Array(5), kB = new Float64Array(5);

  function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }

  /* ---------- number formatting ---------- */
  var SUPS = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  function fmt(x, sig, exact) {      // exact: keep tiny magnitudes instead of calling them zero
    sig = sig || 3;
    if (!isFinite(x)) return "–";
    var a = Math.abs(x), s;
    if (a < (exact ? 1e-300 : 1e-10)) return "0";
    if (a >= 1e5 || a < 1e-3) {
      var e = Math.floor(Math.log10(a) + 1e-12), m = (a / Math.pow(10, e)).toFixed(sig - 1);
      if (parseFloat(m) >= 10) { m = (1).toFixed(sig - 1); e += 1; }
      s = m + "×10" + String(e).split("").map(function (c) { return SUPS[c]; }).join("");
    } else {
      var d = Math.max(0, sig - 1 - Math.floor(Math.log10(a) + 1e-12));
      s = a.toFixed(Math.min(d, 8));
    }
    return (x < 0 ? "−" : "") + s;
  }
  function niceTicks(lo, hi, n) {
    var span = hi - lo, raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    var step = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p, t = [];
    for (var k = Math.ceil(lo / step - 1e-9); k * step <= hi + step * 1e-9; k++) t.push(k * step);
    return { step: step, ticks: t };
  }
  function tickFmt(v, step) {
    if (Math.abs(v) < step * 1e-6) return "0";
    var d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
    return (v < 0 ? "−" : "") + Math.abs(v).toFixed(Math.min(d, 8));
  }

  /* ---------- the model ---------- */
  function compute() {
    var l1 = state.l1, l2 = state.l2, l3 = state.l3, rho = state.rho;
    S = Ring.stiffness(l1, l2, l3, rho);
    if (state.mode === "disp") { dpush = state.delta; Fpush = S * dpush; }
    else { Fpush = state.force; dpush = Fpush / S; }
    sol = Ring.solve(l1, l2, l3, rho, -Fpush, N);      // thesis sign: outward positive
    var M = sol.modal;
    Ring.kern(M.m1, 0, kA); Ring.kern(M.m2, 0, kB);
    follow = M.cu * (kB[0] - kA[0]) / (M.w1 * kA[0] + M.w2 * kB[0]);
    ["l1", "l2", "l3"].forEach(function (key) {
      var lo = Math.log10(LIM[key][0]), hi = Math.log10(LIM[key][1]), n = 60, xs = [], ss = [];
      for (var i = 0; i <= n; i++) {
        var p = { l1: l1, l2: l2, l3: l3 };
        p[key] = Math.pow(10, lo + (hi - lo) * i / n);
        xs.push(p[key]); ss.push(Ring.stiffness(p.l1, p.l2, p.l3, rho));
      }
      curves[key] = { xs: xs, ss: ss };
    });
  }

  /* ---------- plan view (the hero figure) ---------- */
  var CX = 190, CY = 180, R2U = 125, TICK_R = 150;
  var cosT = new Float64Array(N + 1), sinT = new Float64Array(N + 1);
  for (var ii = 0; ii <= N; ii++) { cosT[ii] = Math.cos(PI * ii / N); sinT[ii] = Math.sin(PI * ii / N); }
  var plan = $("plan"), probeIdx = null;

  function initPlan() {
    var s = "";
    for (var k = 2; k <= 22; k++) {
      var a = k * 15 * PI / 180, major = k % 6 === 0, r2 = TICK_R + (major ? 8 : 4);
      s += '<line x1="' + (CX + TICK_R * Math.cos(a)).toFixed(1) + '" y1="' + (CY - TICK_R * Math.sin(a)).toFixed(1) +
        '" x2="' + (CX + r2 * Math.cos(a)).toFixed(1) + '" y2="' + (CY - r2 * Math.sin(a)).toFixed(1) + '"/>';
    }
    s += '<text class="tk" x="' + CX + '" y="' + (CY - TICK_R - 13) + '" text-anchor="middle">90°</text>' +
      '<text class="tk" x="' + (CX - TICK_R - 12) + '" y="' + (CY + 4) + '" text-anchor="end">180°</text>' +
      '<text class="tk" x="' + CX + '" y="' + (CY + TICK_R + 21) + '" text-anchor="middle">270°</text>';
    $("planTicks").innerHTML = s;
  }

  function zig(p, q) {
    var dx = q[0] - p[0], dy = q[1] - p[1], L = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / L, uy = dy / L, lead = L * 0.2, span = L - 2 * lead, n = 7, amp = Math.min(2.4, L * 0.11);
    var d = "M" + p[0].toFixed(1) + "," + p[1].toFixed(1) + "L" + (p[0] + ux * lead).toFixed(1) + "," + (p[1] + uy * lead).toFixed(1);
    for (var j = 0; j < n; j++) {
      var f = lead + span * (j + 0.5) / n, sg = j % 2 ? -amp : amp;
      d += "L" + (p[0] + ux * f - uy * sg).toFixed(1) + "," + (p[1] + uy * f + ux * sg).toFixed(1);
    }
    return d + "L" + (q[0] - ux * lead).toFixed(1) + "," + (q[1] - uy * lead).toFixed(1) + "L" + q[0].toFixed(1) + "," + q[1].toFixed(1);
  }

  function renderPlan() {
    var rho = state.rho, R1 = rho * R2U, RP = 0.4 * R1, D0 = (1 - rho) * R2U;
    var mx = 0, i;
    for (i = 0; i <= N; i++) mx = Math.max(mx, Math.abs(sol.v[i]), Math.abs(sol.u[i]));
    drawK = mx > 0.8 ? 0.8 / mx : 1;
    var D = D0 * drawK;
    function P(R, rad, tan, i, sgn) {
      var r = R + rad[i] * D, t = tan[i] * D;
      return [CX + r * cosT[i] - t * sinT[i], CY - sgn * (r * sinT[i] + t * cosT[i])];
    }
    function ring(R, rad, tan) {
      var d = "", p;
      for (var i = 0; i <= N; i++) { p = P(R, rad, tan, i, 1); d += (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1); }
      for (i = N - 1; i >= 1; i--) { p = P(R, rad, tan, i, -1); d += "L" + p[0].toFixed(1) + "," + p[1].toFixed(1); }
      return d + "Z";
    }
    var d1 = "", d2 = "";
    for (var k = 0; k < 18; k++) {
      var up = k <= 9, idx = (up ? k : 18 - k) * 20, sgn = up ? 1 : -1;
      var a = [CX + RP * cosT[idx], CY - sgn * RP * sinT[idx]];
      var b = P(R1, sol.u, sol.tu, idx, sgn), c = P(R2U, sol.v, sol.tv, idx, sgn);
      d1 += zig(a, b); d2 += zig(b, c);
    }
    $("spr1").setAttribute("d", d1); $("spr2").setAttribute("d", d2);
    $("ringU").setAttribute("d", ring(R1, sol.u, sol.tu));
    $("ringV").setAttribute("d", ring(R2U, sol.v, sol.tv));
    $("ghostU").setAttribute("r", R1.toFixed(1)); $("ghostV").setAttribute("r", R2U);
    $("pileFill").setAttribute("r", RP.toFixed(1)); $("pileHatch").setAttribute("r", RP.toFixed(1));

    var xa = CX + R2U, xb = CX + R2U + sol.v[0] * D;
    var ship = $("ship");
    ship.setAttribute("transform", "translate(" + xb.toFixed(1) + "," + CY + ")");
    ship.setAttribute("aria-valuenow", Math.min(dpush, LIM.delta[1]).toFixed(3));
    ship.setAttribute("aria-valuetext", T("shipValue") + fmt(dpush));
    var dim = $("dim");
    if (xa - xb > 15) {
      dim.removeAttribute("display");
      var y = CY - 11;
      $("dimLine").setAttribute("d", "M" + xb.toFixed(1) + "," + (y - 3) + "v6M" + xb.toFixed(1) + "," + y + "H" + xa + "M" + xa + "," + (y - 3) + "v6");
      var t = $("dimText"); t.setAttribute("x", ((xa + xb) / 2).toFixed(1)); t.setAttribute("y", y - 6);
    } else dim.setAttribute("display", "none");

    $("scaleBar").setAttribute("d", "M16,341v6M16,344h" + D0.toFixed(1) + "M" + (16 + D0).toFixed(1) + ",341v6");

    var note = $("planNote");
    if (drawK < 1) { note.textContent = T("big")(fmt(dpush, 2), fmt(1 / drawK, 2)); note.classList.add("warn"); }
    else { note.textContent = T("hint"); note.classList.remove("warn"); }
    renderProbe();
  }

  function renderProbe() {
    var g = $("probe");
    if (probeIdx == null || !sol) { g.setAttribute("display", "none"); return; }
    g.removeAttribute("display");
    var rho = state.rho, R1 = rho * R2U, D = (1 - rho) * R2U * drawK, i = probeIdx, s = "";
    [1, -1].forEach(function (sgn) {
      if (sgn < 0 && (i === 0 || i === N)) return;
      s += '<line x1="' + CX + '" y1="' + CY + '" x2="' + (CX + TICK_R * cosT[i]).toFixed(1) + '" y2="' + (CY - sgn * TICK_R * sinT[i]).toFixed(1) + '"/>';
      [[R1, sol.u, sol.tu, "inner"], [R2U, sol.v, sol.tv, "outer"]].forEach(function (q) {
        var r = q[0] + q[1][i] * D, t = q[2][i] * D;
        s += '<circle class="mk ' + q[3] + '" r="4.5" cx="' + (CX + r * cosT[i] - t * sinT[i]).toFixed(1) + '" cy="' + (CY - sgn * (r * sinT[i] + t * cosT[i])).toFixed(1) + '"/>';
      });
    });
    g.innerHTML = s;
  }

  /* ---------- readouts and controls ---------- */
  function renderReadouts() {
    $("rS").textContent = fmt(S);
    $("mS").style.width = clamp(S / 0.5 * 100, 0, 100).toFixed(1) + "%";
    var disp = state.mode === "disp";
    $("r2Label").innerHTML = disp ? T("force") + " " + MX.html("F") : T("dent") + " " + MX.html("δ");
    $("r2").textContent = fmt(disp ? Fpush : dpush);
    $("r2Cap").innerHTML = T("unit") + MX.html(disp ? "2πk'(R_2−R_1)" : "R_2−R_1");
    $("rFollow").textContent = Math.round(follow * 100) + "%";
    $("mFollow").style.width = clamp(follow * 100, 0, 100).toFixed(1) + "%";
    $("rGap").textContent = fmt(1 - dpush * (1 - follow));
  }

  function syncInputs() {
    ["l1", "l2", "l3"].forEach(function (k) {
      $(k).value = Math.log10(state[k]);
      $(k + "v").textContent = fmt(state[k]);
    });
    $("rho").value = state.rho; $("rhov").textContent = state.rho.toFixed(2);
    var disp = state.mode === "disp", load = $("load");
    load.max = disp ? LIM.delta[1] : LIM.force[1];
    load.step = disp ? 0.005 : 0.001;
    load.value = disp ? state.delta : state.force;
    $("loadv").textContent = disp ? state.delta.toFixed(2) : state.force.toFixed(3);
    $("loadLabel").innerHTML = MX.html(disp ? "δ" : "F") + "<small>" + T(disp ? "loadDisp" : "loadForce") + "</small>";
    $("modeDisp").setAttribute("aria-pressed", disp); $("modeForce").setAttribute("aria-pressed", !disp);
  }

  /* ---------- tiny chart frame: sizing, pointer, keyboard, tooltip ---------- */
  var charts = [];
  function makeChart(host, draw) {
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("role", "img");
    host.appendChild(svg);
    var tip = document.createElement("div");
    tip.className = "tip"; tip.hidden = true; host.appendChild(tip);
    var W = 0, H = 0, hover = null;

    function cell(txt, cls, key) {
      var e = document.createElement("span");
      if (cls) e.className = cls;
      if (key) { var k = document.createElement("i"); k.className = "key " + key; e.appendChild(k); }
      e.appendChild(document.createTextNode(txt));
      return e;
    }
    function showTip(t) {
      tip.textContent = "";
      var h = document.createElement("div"); h.className = "tip-h"; h.textContent = t.title; tip.appendChild(h);
      var g = document.createElement("div"); g.className = "tip-g";
      var nc = t.cols ? t.cols.length : 1;
      g.style.gridTemplateColumns = "auto" + new Array(nc + 1).join(" auto");
      if (t.cols) {
        g.appendChild(cell("", ""));
        t.cols.forEach(function (c, i) { g.appendChild(cell(c, "tip-c", t.keys && t.keys[i])); });
      }
      t.rows.forEach(function (r) {
        g.appendChild(cell(r[0], "tip-l"));
        for (var j = 1; j < r.length; j++) g.appendChild(cell(r[j], "tip-v"));
      });
      tip.appendChild(g);
      tip.hidden = false;
      var tw = tip.offsetWidth, th = tip.offsetHeight, left = t.x + 14, top = 0;
      if (left + tw > W) left = t.x - 14 - tw;
      if (hover) { top = hover.y - th - 16; if (top < 0) top = hover.y + 22; top = clamp(top, 0, Math.max(0, H - th)); }
      tip.style.left = Math.max(0, left) + "px";
      tip.style.top = top + "px";
    }
    function render() {
      if (!W || !sol) return;
      var out = draw(W, hover);
      H = out.H;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("width", W); svg.setAttribute("height", H);
      svg.innerHTML = out.svg;
      if (out.label) svg.setAttribute("aria-label", out.label);
      if (out.tip) showTip(out.tip); else tip.hidden = true;
    }
    function at(e) { var r = svg.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    host.addEventListener("pointermove", function (e) { hover = at(e); render(); });
    host.addEventListener("pointerdown", function (e) { hover = at(e); render(); });
    host.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { hover = null; render(); } });
    host.tabIndex = 0;
    host.addEventListener("keydown", function (e) {
      var dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (e.key === "Escape") { hover = null; render(); return; }
      if (!dir) return;
      e.preventDefault();
      if (!hover) hover = { x: W / 2, y: H / 2 };
      else hover = { x: clamp(hover.x + dir * Math.max(2, W * 0.015), 0, W), y: hover.y };
      render();
    });
    host.addEventListener("blur", function () { hover = null; render(); });
    if (window.ResizeObserver) {
      new ResizeObserver(function (es) {
        var w = Math.floor(es[0].contentRect.width);
        if (w > 0 && w !== W) { W = w; render(); }
      }).observe(host);
    } else { W = host.clientWidth; }
    var c = { host: host, render: render, clear: function () { if (hover) { hover = null; render(); } } };
    charts.push(c);
    return c;
  }
  document.addEventListener("pointerdown", function (e) {
    charts.forEach(function (c) { if (!c.host.contains(e.target)) c.clear(); });
  });

  function pathOf(arr, X, Y, cls) {
    var d = "";
    for (var i = 0; i <= N; i++) d += (i ? "L" : "M") + X(i).toFixed(1) + "," + Y(arr[i]).toFixed(1);
    return '<path class="ln ' + cls + '" d="' + d + '"/>';
  }
  function diamond(x, y, r, cls) {
    return '<path class="mk ' + cls + '" d="M' + x.toFixed(1) + "," + (y - r).toFixed(1) + "l" + r + "," + r + "l" + (-r) + "," + r + "l" + (-r) + "," + (-r) + 'z"/>';
  }
  function domainOf(arrs) {
    var lo = 0, hi = 0;
    arrs.forEach(function (a) { for (var i = 0; i < a.length; i++) { if (a[i] < lo) lo = a[i]; if (a[i] > hi) hi = a[i]; } });
    if (hi - lo < 1e-9) { lo = -0.001; hi = 0.001; }
    var pad = (hi - lo) * 0.1;
    return [lo - pad, hi + pad];
  }

  /* ---------- deflection / moment / shear / axial force, stacked on one θ axis ---------- */
  var PANELS = [["u", "v"], ["Mu", "Mv"], ["Qu", "Qv"], ["Nu", "Nv"]];
  function drawForces(W, hover) {
    var ML = 54, MR = 14, PH = W < 520 ? 100 : 120, TH = 22, GAP = 10, XB = 40;
    var x0 = ML, x1 = W - MR, pw = x1 - x0;
    var X = function (i) { return x0 + pw * i / N; };
    var idx = hover ? clamp(Math.round((hover.x - x0) / pw * N), 0, N) : null;
    var s = "", y = 0, rows = [], dots = "", yTop = TH, yBot = 0, names = T("panels");
    PANELS.forEach(function (p, pi) {
      var A = sol[p[0]], B = sol[p[1]], dm = domainOf([A, B]), lo = dm[0], hi = dm[1];
      var top = y + TH, bot = top + PH;
      var Y = function (v) { return bot - (v - lo) / (hi - lo) * PH; };
      var tk = niceTicks(lo, hi, 3);
      [45, 90, 135].forEach(function (d) { s += '<line class="grid" x1="' + X(d).toFixed(1) + '" x2="' + X(d).toFixed(1) + '" y1="' + top + '" y2="' + bot + '"/>'; });
      tk.ticks.forEach(function (v) {
        var yy = Y(v).toFixed(1), zero = Math.abs(v) < tk.step * 1e-6;
        s += '<line class="' + (zero ? "zero" : "grid") + '" x1="' + x0 + '" x2="' + x1 + '" y1="' + yy + '" y2="' + yy + '"/>' +
          '<text class="tk" x="' + (x0 - 9) + '" y="' + yy + '" dy="3.6" text-anchor="end">' + tickFmt(v, tk.step) + "</text>";
      });
      s += '<text class="ttl" x="' + x0 + '" y="' + (y + 13) + '">' + names[pi][0] + "</text>";
      s += pathOf(A, X, Y, "inner") + pathOf(B, X, Y, "outer");
      s += diamond(x0, Y(A[0]), 5, "inner") + '<circle class="mk outer" r="4.5" cx="' + x0 + '" cy="' + Y(B[0]).toFixed(1) + '"/>';
      if (idx != null && idx > 0) {
        dots += '<circle class="mk inner" r="3.5" cx="' + X(idx).toFixed(1) + '" cy="' + Y(A[idx]).toFixed(1) + '"/>' +
          '<circle class="mk outer" r="3.5" cx="' + X(idx).toFixed(1) + '" cy="' + Y(B[idx]).toFixed(1) + '"/>';
      }
      if (idx != null) rows.push([names[pi][1], fmt(B[idx]), fmt(A[idx])]);
      yBot = bot; y = bot + GAP;
    });
    [0, 45, 90, 135, 180].forEach(function (d) {
      s += '<text class="tk" x="' + X(d).toFixed(1) + '" y="' + (yBot + 16) + '" text-anchor="' + (d === 0 ? "start" : d === 180 ? "end" : "middle") + '">' + d + "°</text>";
    });
    s += '<text class="cap" x="' + x0 + '" y="' + (yBot + 31) + '">' + T("impact") + '</text><text class="cap" x="' + x1 + '" y="' + (yBot + 31) + '" text-anchor="end">' + T("far") + "</text>" +
      '<text class="cap" x="' + ((x0 + x1) / 2) + '" y="' + (yBot + 31) + '" text-anchor="middle">' + MX.svg("θ") + "</text>";
    var tip = null;
    if (idx != null) {
      s += '<line class="xh" x1="' + X(idx).toFixed(1) + '" x2="' + X(idx).toFixed(1) + '" y1="' + yTop + '" y2="' + yBot + '"/>' + dots;
      tip = { x: X(idx), title: "θ = " + idx + "°", cols: [T("outer"), T("inner")], keys: ["outer", "inner"], rows: rows };
    }
    if (probeIdx !== idx) { probeIdx = idx; renderProbe(); }
    return { svg: s, H: yBot + XB, tip: tip, label: T("forcesAria")(fmt(sol.v[0]), fmt(sol.u[0])) };
  }

  /* ---------- stiffness against each parameter (log-log, shared s axis) ---------- */
  var KEYS = ["l1", "l2", "l3"], LAM = { l1: "λ₁", l2: "λ₂", l3: "λ₃" }, LAMX = { l1: "λ_1", l2: "λ_2", l3: "λ_3" };
  function drawStiff(W, hover) {
    var ML = 46, MR = 8, GAP = 14, TOP = 24, PH = W < 520 ? 150 : 190, XB = 44;
    var pw = (W - ML - MR - 2 * GAP) / 3, y0 = TOP + PH, y1 = TOP;
    var Y = function (v) { return y0 + (y1 - y0) * (Math.log10(v) + 3) / 3; };
    var s = "", tip = null;
    KEYS.forEach(function (key, j) {
      var px = ML + j * (pw + GAP), lo = Math.log10(LIM[key][0]), hi = Math.log10(LIM[key][1]);
      var X = function (v) { return px + pw * (Math.log10(v) - lo) / (hi - lo); };
      [0.001, 0.01, 0.1, 1].forEach(function (v) {
        var yy = Y(v).toFixed(1);
        s += '<line class="' + (v === 0.001 ? "zero" : "grid") + '" x1="' + px.toFixed(1) + '" x2="' + (px + pw).toFixed(1) + '" y1="' + yy + '" y2="' + yy + '"/>';
        if (j === 0) s += '<text class="tk" x="' + (px - 8) + '" y="' + yy + '" dy="3.6" text-anchor="end">' + v + "</text>";
      });
      [0.1, 1, 10].forEach(function (v) {
        var xx = X(v).toFixed(1);
        s += '<line class="grid" x1="' + xx + '" x2="' + xx + '" y1="' + y1 + '" y2="' + y0 + '"/>' +
          '<text class="tk" x="' + xx + '" y="' + (y0 + 15) + '" text-anchor="' + (v === 0.1 ? "start" : "middle") + '">' + v + "</text>";
      });
      s += '<line class="lim" x1="' + px.toFixed(1) + '" x2="' + (px + pw).toFixed(1) + '" y1="' + Y(0.5).toFixed(1) + '" y2="' + Y(0.5).toFixed(1) + '"/>';
      if (j === 0) s += '<text class="cap" x="' + (px + 3).toFixed(1) + '" y="' + (Y(0.5) - 5).toFixed(1) + '">' + T("bound") + "</text>";
      var c = curves[key], d = "";
      for (var i = 0; i < c.xs.length; i++) d += (i ? "L" : "M") + X(c.xs[i]).toFixed(1) + "," + Y(c.ss[i]).toFixed(1);
      s += '<path class="ln mono" d="' + d + '"/>';
      s += '<line class="now" x1="' + px.toFixed(1) + '" x2="' + (px + pw).toFixed(1) + '" y1="' + Y(S).toFixed(1) + '" y2="' + Y(S).toFixed(1) + '"/>';
      s += '<circle class="mk accent" r="5" cx="' + X(state[key]).toFixed(1) + '" cy="' + Y(S).toFixed(1) + '"/>';
      s += '<text class="axt" x="' + (px + pw / 2).toFixed(1) + '" y="' + (y0 + 34) + '" text-anchor="middle">' + MX.svg(LAMX[key]) + "</text>";
      if (hover && hover.x >= px - GAP / 2 && hover.x < px + pw + GAP / 2) {
        var f = clamp((hover.x - px) / pw, 0, 1), k = Math.round(f * (c.xs.length - 1));
        var hx = X(c.xs[k]), hy = Y(c.ss[k]);
        s += '<line class="xh" x1="' + hx.toFixed(1) + '" x2="' + hx.toFixed(1) + '" y1="' + y1 + '" y2="' + y0 + '"/><circle class="mk mono" r="3.5" cx="' + hx.toFixed(1) + '" cy="' + hy.toFixed(1) + '"/>';
        tip = { x: hx, title: LAM[key] + " = " + fmt(c.xs[k]), rows: [["s", fmt(c.ss[k])]] };
      }
    });
    s += '<text class="axt" x="' + (ML - 8) + '" y="' + (y1 - 11) + '" text-anchor="end">' + MX.svg("s") + "</text>";
    return { svg: s, H: y0 + XB, tip: tip, label: T("stiffAria")(fmt(S)) };
  }

  /* ---------- the eight characteristic roots in the complex plane ---------- */
  function drawEig(W) {
    var size = Math.min(W, 300), pad = 30, c = size / 2, R = c - pad;
    var m = sol.modal, big = Math.max(m.m1.be, 1.25) * 1.1;
    var cand = [1.5, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 40, 60, 80, 100, 150, 200], L = cand[cand.length - 1];
    for (var i = 0; i < cand.length; i++) if (cand[i] >= big) { L = cand[i]; break; }
    var k = R / L, s = "";
    s += '<line class="grid" x1="' + (c - R) + '" y1="' + (c + R) + '" x2="' + (c + R) + '" y2="' + (c - R) + '"/><line class="grid" x1="' + (c - R) + '" y1="' + (c - R) + '" x2="' + (c + R) + '" y2="' + (c + R) + '"/>';
    s += '<line class="zero" x1="' + (c - R - 8) + '" x2="' + (c + R + 8) + '" y1="' + c + '" y2="' + c + '"/><line class="zero" y1="' + (c - R - 8) + '" y2="' + (c + R + 8) + '" x1="' + c + '" x2="' + c + '"/>';
    var tk = niceTicks(0, L, 3);
    tk.ticks.forEach(function (v) {
      if (v <= 0 || v > L) return;
      var o = v * k;
      s += '<line class="zero" x1="' + (c + o) + '" x2="' + (c + o) + '" y1="' + (c - 3) + '" y2="' + (c + 3) + '"/><line class="zero" x1="' + (c - o) + '" x2="' + (c - o) + '" y1="' + (c - 3) + '" y2="' + (c + 3) + '"/>' +
        '<line class="zero" y1="' + (c + o) + '" y2="' + (c + o) + '" x1="' + (c - 3) + '" x2="' + (c + 3) + '"/><line class="zero" y1="' + (c - o) + '" y2="' + (c - o) + '" x1="' + (c - 3) + '" x2="' + (c + 3) + '"/>' +
        '<text class="tk" x="' + (c + o) + '" y="' + (c + 16) + '" text-anchor="middle">' + tickFmt(v, tk.step) + '</text><text class="tk" x="' + (c - 8) + '" y="' + (c - o) + '" dy="3.6" text-anchor="end">' + (v === 1 ? "" : tickFmt(v, tk.step)) + "i</text>";
    });
    s += '<text class="cap" x="' + (c + R + 8) + '" y="' + (c - 7) + '" text-anchor="end">' + T("re") + '</text><text class="cap" x="' + (c + 7) + '" y="' + (c - R - 1) + '">' + T("im") + "</text>";
    [1, -1].forEach(function (sg) {
      var y = c - sg * k;
      s += '<path class="unit" d="M' + (c - 3.5) + "," + (y - 3.5) + "l7,7M" + (c + 3.5) + "," + (y - 3.5) + 'l-7,7"/>';
    });
    [[m.m2, "hollow"], [m.m1, "solid"]].forEach(function (q) {
      [1, -1].forEach(function (a) { [1, -1].forEach(function (b) {
        s += '<circle class="ev ' + q[1] + '" r="5" cx="' + (c + a * q[0].al * k).toFixed(1) + '" cy="' + (c - b * q[0].be * k).toFixed(1) + '"/>';
      }); });
    });
    return { svg: s, H: size, label: T("eigAria")(fmt(m.m1.al), fmt(m.m1.be), fmt(m.m2.al), fmt(m.m2.be)) };
  }
  function renderModeTable() {
    var m = sol.modal;
    [[m.m1, m.w1, "1"], [m.m2, m.w2, "2"]].forEach(function (q) {
      var deg = 180 / PI / q[0].al;
      $("g" + q[2]).textContent = fmt(q[0].g);
      $("al" + q[2]).textContent = fmt(q[0].al);
      $("be" + q[2]).textContent = fmt(q[0].be);
      $("dec" + q[2]).textContent = deg > 180 ? T("over") : fmt(deg) + "°";
      $("om" + q[2]).textContent = fmt(q[1]);
    });
  }

  /* ---------- the two modal parts of the deflection ---------- */
  function drawModal(W, hover) {
    var ML = 54, MR = 10, GAP = 18, TH = 40, PH = W < 520 ? 118 : 150, XB = 26;
    var pw = (W - ML - MR - GAP) / 2, top = TH, bot = TH + PH;
    var dm = domainOf([sol.u1, sol.u2, sol.v1, sol.v2]), lo = dm[0], hi = dm[1];
    var Y = function (v) { return bot - (v - lo) / (hi - lo) * PH; };
    var tk = niceTicks(lo, hi, 3), s = "", tip = null, idx = null, hx = 0, names = T("modes");
    var parts = [[sol.u1, sol.v1], [sol.u2, sol.v2]];
    parts.forEach(function (p, j) {
      var px = ML + j * (pw + GAP);
      var X = function (i) { return px + pw * i / N; };
      s += '<line class="grid" x1="' + X(90).toFixed(1) + '" x2="' + X(90).toFixed(1) + '" y1="' + top + '" y2="' + bot + '"/>';
      tk.ticks.forEach(function (v) {
        var yy = Y(v).toFixed(1), zero = Math.abs(v) < tk.step * 1e-6;
        s += '<line class="' + (zero ? "zero" : "grid") + '" x1="' + px.toFixed(1) + '" x2="' + (px + pw).toFixed(1) + '" y1="' + yy + '" y2="' + yy + '"/>';
        if (j === 0) s += '<text class="tk" x="' + (px - 9) + '" y="' + yy + '" dy="3.6" text-anchor="end">' + tickFmt(v, tk.step) + "</text>";
      });
      s += '<text class="ttl" x="' + px.toFixed(1) + '" y="13">' + names[j][0] + '</text><text class="cap" x="' + px.toFixed(1) + '" y="29">' + names[j][1] + "</text>";
      s += pathOf(p[0], X, Y, "inner") + pathOf(p[1], X, Y, "outer");
      s += diamond(px, Y(p[0][0]), 5, "inner") + '<circle class="mk outer" r="4.5" cx="' + px.toFixed(1) + '" cy="' + Y(p[1][0]).toFixed(1) + '"/>';
      [0, 90, 180].forEach(function (d) {
        s += '<text class="tk" x="' + X(d).toFixed(1) + '" y="' + (bot + 16) + '" text-anchor="' + (d === 0 ? "start" : d === 180 ? "end" : "middle") + '">' + d + "°</text>";
      });
      if (hover && hover.x >= px - GAP / 2 && hover.x < px + pw + GAP / 2) { idx = clamp(Math.round((hover.x - px) / pw * N), 0, N); hx = X(idx); }
    });
    if (idx != null) {
      parts.forEach(function (p, j) {
        var x = ML + j * (pw + GAP) + pw * idx / N;
        s += '<line class="xh" x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + top + '" y2="' + bot + '"/>';
        if (idx > 0) s += '<circle class="mk inner" r="3.5" cx="' + x.toFixed(1) + '" cy="' + Y(p[0][idx]).toFixed(1) + '"/><circle class="mk outer" r="3.5" cx="' + x.toFixed(1) + '" cy="' + Y(p[1][idx]).toFixed(1) + '"/>';
      });
      tip = { x: hx, title: "θ = " + idx + "°", cols: [T("outer"), T("inner")], keys: ["outer", "inner"],
        rows: [[names[0][0], fmt(sol.v1[idx]), fmt(sol.u1[idx])], [names[1][0], fmt(sol.v2[idx]), fmt(sol.u2[idx])], [T("sum"), fmt(sol.v[idx]), fmt(sol.u[idx])]] };
    }
    return { svg: s, H: bot + XB, tip: tip, label: T("modalAria") };
  }

  /* ---------- tables behind the charts ---------- */
  function fillRows(id, rows) {
    var tb = $(id);
    tb.textContent = "";
    rows.forEach(function (r) {
      var tr = document.createElement("tr");
      r.forEach(function (c, j) {
        var e = document.createElement(j ? "td" : "th");
        if (!j) e.scope = "row";
        e.textContent = c; tr.appendChild(e);
      });
      tb.appendChild(tr);
    });
  }
  function angleRows(keys) {
    var rows = [];
    for (var i = 0; i <= N; i += 15) rows.push([i + "°"].concat(keys.map(function (k) { return fmt(sol[k][i]); })));
    return rows;
  }
  function renderTables() {
    if ($("forceTable").open) fillRows("forceRows", angleRows(["v", "u", "Mv", "Mu", "Qv", "Qu", "Nv", "Nu"]));
    if ($("modalTable").open) fillRows("modalRows", angleRows(["v1", "u1", "v2", "u2"]));
    if ($("stiffTable").open) {
      fillRows("stiffRows", [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].map(function (x) {
        return [String(x)].concat(KEYS.map(function (k) {
          if (x > LIM[k][1]) return "–";
          var p = { l1: state.l1, l2: state.l2, l3: state.l3 }; p[k] = x;
          return fmt(Ring.stiffness(p.l1, p.l2, p.l3, state.rho));
        }));
      }));
    }
  }

  /* ---------- the solution, written out with the current numbers ---------- */
  var SOLN = [   // id, left-hand side, coefficients, shear basis?, name in the copied text
    ["solnV", "v", "V", 0, "v"], ["solnU", "u", "U", 0, "u"],
    ["solnMv", "M'", "Mv", 0, "M_outer"], ["solnMu", "M", "Mu", 0, "M_inner"],
    ["solnQv", "Q'", "Qv", 1, "Q_outer"], ["solnQu", "Q", "Qu", 1, "Q_inner"],
    ["solnNv", "N'", "Nv", 0, "N_outer"], ["solnNu", "N", "Nu", 0, "N_inner"]
  ];
  function basisOf(shear) {
    return shear ? [["sinh", "cos", 0], ["cosh", "sin", 0], ["sinh", "cos", 1], ["cosh", "sin", 1]]
      : [["cosh", "cos", 0], ["sinh", "sin", 0], ["cosh", "cos", 1], ["sinh", "sin", 1]];
  }
  function exprHTML(name, co, modes, shear) {
    var h = '<div class="soln-g">';
    basisOf(shear).forEach(function (b, i) {
      var m = modes[b[2]], c = co[i];
      h += "<span>" + (i === 0 ? MX.html(name) + "(" + MX.html("θ") + ") =" : "") + "</span>" +
        '<span class="sg">' + (c < 0 ? "−" : i === 0 ? "" : "+") + "</span>" +
        "<span>" + fmt(Math.abs(c), 4, true) + " " + b[0] + "(" + fmt(m.al, 4) + MX.html("x") + ") " + b[1] + "(" + fmt(m.be, 4) + MX.html("x") + ")</span>";
    });
    if (!shear) h += '<span></span><span class="sg">' + (co[4] < 0 ? "−" : "+") + "</span><span>" + fmt(Math.abs(co[4]), 4, true) + "</span>";
    return h + "</div>";
  }
  function num(x) {
    if (Math.abs(x) < 1e-300) return "0";
    var t = x.toPrecision(10);
    if (t.indexOf(".") >= 0) t = t.replace(/0+(e|$)/, "$1").replace(/\.(e|$)/, "$1");
    return t;
  }
  function solutionText() {
    var r = Ring.real(state.l1, state.l2, state.l3, state.rho, -Fpush);
    var L = ["# Analytical solution of double rings on an elastic foundation",
      "# lambda1 = " + num(state.l1) + ", lambda2 = " + num(state.l2) + ", lambda3 = " + num(state.l3) + ", rho = R1/R2 = " + num(state.rho),
      "# F = " + num(-Fpush) + " (outward positive), s = F/v(0) = " + num(S),
      "# theta runs from 0 (impact point) to pi (far side)",
      "# displacements in units of R2-R1, forces in units of 2*pi*k'*(R2-R1), moments in that unit times R2",
      "x = pi - theta"];
    SOLN.forEach(function (q) {
      var co = r[q[2]], terms = [];
      basisOf(q[3]).forEach(function (b, i) {
        var m = r.modes[b[2]];
        terms.push((co[i] < 0 ? "- " : "+ ") + num(Math.abs(co[i])) + "*" + b[0] + "(" + num(m.al) + "*x)*" + b[1] + "(" + num(m.be) + "*x)");
      });
      if (!q[3]) terms.push((co[4] < 0 ? "- " : "+ ") + num(Math.abs(co[4])));
      L.push(q[4] + " = " + terms.join(" ").replace(/^\+ /, ""));
    });
    return L.join("\n") + "\n";
  }
  function renderSolution() {
    var r = Ring.real(state.l1, state.l2, state.l3, state.rho, -Fpush);
    Array.prototype.forEach.call(document.querySelectorAll(".solF"), function (e) { e.textContent = fmt(-Fpush, 4); });
    Array.prototype.forEach.call(document.querySelectorAll(".solS"), function (e) { e.textContent = fmt(S, 4); });
    SOLN.forEach(function (q) { $(q[0]).innerHTML = exprHTML(q[1], r[q[2]], r.modes, q[3]); });
    fillRows("constRows", r.modes.map(function (m, j) {
      return [T("mode") + (j + 1)].concat(["g", "al", "be", "p", "q", "a", "b", "c", "om"].map(function (k) { return fmt(m[k], 4, true); }));
    }));
    var sep = T("comma");
    $("solScal").innerHTML = [["μ", r.mu], ["κ", r.kappa], ["η", r.eta], ["f", r.f]].map(function (q) {
      return MX.html(q[0]) + " = " + fmt(q[1], 4, true);
    }).join(sep);
    var ta = $("solText");
    if (!ta.hidden) ta.value = solutionText();
    $("copyMsg").textContent = "";
  }
  function copySolution() {
    var text = solutionText(), msg = $("copyMsg"), ta = $("solText");
    function shown() { ta.hidden = false; ta.value = text; msg.textContent = T("copyShown"); }
    try {
      navigator.clipboard.writeText(text).then(function () { msg.textContent = T("copied"); }, shown);
    } catch (err) { shown(); }
  }

  /* ---------- wiring ---------- */
  var cForces, cStiff, cEig, cModal, raf = 0, tw = 0;
  function renderAll() {
    renderPlan(); renderReadouts();
    cForces.render(); cStiff.render(); cEig.render(); cModal.render();
    renderModeTable(); renderTables(); renderSolution();
  }
  function frame() { raf = 0; compute(); renderAll(); }
  function schedule() { if (!raf) raf = requestAnimationFrame(frame); }
  function cancelTween() { if (tw) { cancelAnimationFrame(tw); tw = 0; } }

  function tweenTo(target, ms) {
    cancelTween();
    if (reduce || !ms) { Object.assign(state, target); syncInputs(); schedule(); return; }
    var from = Object.assign({}, state), t0 = performance.now();
    (function step(now) {
      var k = clamp((now - t0) / ms, 0, 1), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      KEYS.forEach(function (p) { if (target[p] != null) state[p] = Math.exp(Math.log(from[p]) + (Math.log(target[p]) - Math.log(from[p])) * e); });
      ["rho", "delta", "force"].forEach(function (p) { if (target[p] != null) state[p] = from[p] + (target[p] - from[p]) * e; });
      syncInputs(); compute(); renderAll();
      tw = k < 1 ? requestAnimationFrame(step) : 0;
    })(t0);
  }

  function setMode(m) {
    if (m === state.mode) return;
    cancelTween(); compute();
    if (m === "force") state.force = clamp(Math.round(Fpush * 1000) / 1000, LIM.force[0], LIM.force[1]);
    else state.delta = clamp(Math.round(dpush * 200) / 200, LIM.delta[0], LIM.delta[1]);
    state.mode = m; syncInputs(); schedule();
  }
  function setDent(d) {
    d = clamp(d, LIM.delta[0], LIM.delta[1]);
    if (state.mode === "disp") state.delta = d; else state.force = clamp(S * d, LIM.force[0], LIM.force[1]);
    syncInputs(); schedule();
  }

  function applyLang() {
    var root = document.documentElement, zh = state.lang === "zh";
    root.setAttribute("data-lang", state.lang);
    root.lang = zh ? "zh-CN" : "en";
    document.title = T("title");
    $("langEn").setAttribute("aria-pressed", !zh); $("langZh").setAttribute("aria-pressed", zh);
    Array.prototype.forEach.call(document.querySelectorAll("[data-aria-en]"), function (e) {
      e.setAttribute("aria-label", e.getAttribute(zh ? "data-aria-zh" : "data-aria-en"));
    });
    plan.setAttribute("aria-label", T("planAria"));
    $("ship").setAttribute("aria-label", T("shipAria"));
  }
  function setLang(l) {
    if (l === state.lang) return;
    state.lang = l;
    try { localStorage.setItem("double-ring-lang", l); } catch (err) { /* storage may be unavailable */ }
    applyLang(); syncInputs();
    if (sol) renderAll();
  }

  function start(saved) {
    var fresh = true;
    if (saved && typeof saved.l1 === "number") {
      Object.keys(state).forEach(function (k) { if (saved[k] != null) state[k] = saved[k]; });
      fresh = false;
    } else {
      try { var l = localStorage.getItem("double-ring-lang"); if (l === "zh" || l === "en") state.lang = l; } catch (err) { /* default stays */ }
    }
    if (state.lang !== "zh") state.lang = "en";
    applyLang();
    initPlan();
    cForces = makeChart($("chForces"), drawForces);
    cStiff = makeChart($("chStiff"), drawStiff);
    cEig = makeChart($("chEig"), drawEig);
    cModal = makeChart($("chModal"), drawModal);

    $("langEn").addEventListener("click", function () { setLang("en"); });
    $("langZh").addEventListener("click", function () { setLang("zh"); });
    Array.prototype.forEach.call(document.querySelectorAll('a[href^="#"]'), function (a) {
      a.addEventListener("click", function (e) {
        var t = document.getElementById(a.getAttribute("href").slice(1));
        if (!t) return;
        e.preventDefault();
        t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      });
    });
    KEYS.forEach(function (k) {
      $(k).addEventListener("input", function () { cancelTween(); state[k] = Math.pow(10, parseFloat(this.value)); $(k + "v").textContent = fmt(state[k]); schedule(); });
    });
    $("rho").addEventListener("input", function () { cancelTween(); state.rho = parseFloat(this.value); $("rhov").textContent = state.rho.toFixed(2); schedule(); });
    $("load").addEventListener("input", function () {
      cancelTween();
      var v = parseFloat(this.value);
      if (state.mode === "disp") { state.delta = v; $("loadv").textContent = v.toFixed(2); }
      else { state.force = v; $("loadv").textContent = v.toFixed(3); }
      schedule();
    });
    $("modeDisp").addEventListener("click", function () { setMode("disp"); });
    $("modeForce").addEventListener("click", function () { setMode("force"); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-preset]"), function (b) {
      b.addEventListener("click", function () {
        var t = Object.assign({ rho: 0.6 }, PRESETS[b.getAttribute("data-preset")]);
        if (state.mode !== "disp") { state.mode = "disp"; state.delta = clamp(dpush, 0, LIM.delta[1]); }
        t.delta = 0.5;
        tweenTo(t, 650);
      });
    });
    ["forceTable", "modalTable", "stiffTable"].forEach(function (id) { $(id).addEventListener("toggle", renderTables); });
    $("copySol").addEventListener("click", copySolution);

    var ship = $("ship"), drag = null;
    function svgX(e) {
      var pt = plan.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      return pt.matrixTransform(plan.getScreenCTM().inverse()).x;
    }
    ship.addEventListener("pointerdown", function (e) {
      cancelTween();
      try { ship.setPointerCapture(e.pointerId); } catch (err) { /* older engines */ }
      drag = { x: svgX(e), d: Math.min(dpush, LIM.delta[1]) };
      ship.classList.add("dragging");
      e.preventDefault();
    });
    ship.addEventListener("pointermove", function (e) {
      if (!drag) return;
      setDent(drag.d + (drag.x - svgX(e)) / ((1 - state.rho) * R2U));
    });
    ship.addEventListener("touchstart", function (e) { e.preventDefault(); }, { passive: false });
    function endDrag() { drag = null; ship.classList.remove("dragging"); }
    ship.addEventListener("pointerup", endDrag);
    ship.addEventListener("pointercancel", endDrag);
    ship.addEventListener("keydown", function (e) {
      var dir = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0;
      if (!dir) return;
      e.preventDefault(); cancelTween();
      setDent(Math.min(dpush, LIM.delta[1]) + dir * 0.02);
    });

    syncInputs();
    if (fresh && !reduce) {
      var goal = state.delta;
      state.delta = 0; syncInputs(); compute(); renderAll();
      setTimeout(function () { if (state.delta === 0) tweenTo({ delta: goal }, 900); }, 350);
    } else { compute(); renderAll(); }
  }

  var hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(function () { return state; });
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
