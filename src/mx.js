/* Tiny math-label notation shared by the build step and the page.
 * Letters (Latin/Greek) become italic variables, _x a subscript, ^x a superscript, ' a prime. */
var MX = (function () {
  "use strict";
  var SUB = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉" };
  var SUP = { "2": "²", "3": "³", "4": "⁴" };
  function isVar(c) { return /[A-Za-zα-ωΑ-Ω]/.test(c); }
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function tokens(src) {
    var out = [], i = 0;
    while (i < src.length) {
      var c = src[i];
      if ((c === "_" || c === "^") && i + 1 < src.length) { out.push({ t: c === "_" ? "sub" : "sup", s: src[i + 1] }); i += 2; }
      else if (c === "'") { out.push({ t: "txt", s: "′" }); i++; }
      else if (isVar(c)) { out.push({ t: "var", s: c }); i++; }
      else { out.push({ t: "txt", s: c }); i++; }
    }
    return out;
  }
  function html(src) {
    return '<span class="mx">' + tokens(src).map(function (k) {
      if (k.t === "var") return "<var>" + esc(k.s) + "</var>";
      if (k.t === "sub") return "<sub>" + esc(k.s) + "</sub>";
      if (k.t === "sup") return "<sup>" + esc(k.s) + "</sup>";
      return esc(k.s);
    }).join("") + "</span>";
  }
  function svg(src) {
    return tokens(src).map(function (k) {
      if (k.t === "var") return '<tspan class="var">' + esc(k.s) + "</tspan>";
      if (k.t === "sub") return SUB[k.s] || esc(k.s);
      if (k.t === "sup") return SUP[k.s] || esc(k.s);
      return esc(k.s);
    }).join("");
  }
  return { html: html, svg: svg };
})();
if (typeof module !== "undefined") module.exports = MX;
