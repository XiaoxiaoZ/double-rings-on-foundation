// Build: LaTeX -> MathML (Temml), two-language macros, [[..]] math labels, inline CSS and scripts -> ../index.html
const fs = require("fs"), path = require("path");
const temml = require("temml");
const site = path.join(__dirname, "..", "src");
const MX = require(path.join(site, "mx.js"));
const R = String.raw;
const TEX = {
  ode: R`\begin{aligned}
u^{(5)} + 2u''' + (1+\kappa)\,u' - \mu\,v' &= 0 \\
v^{(5)} + 2v''' + (1+\lambda_3^2)\,v' - \lambda_3^2\,u' &= 0
\end{aligned}`,
  lam: R`\begin{gathered}
\lambda_1 = \sqrt{\frac{EI}{E'I'}}, \qquad \lambda_2 = \sqrt{\frac{k}{k'}}, \qquad \lambda_3 = \sqrt{\frac{k'R_2^3}{E'I'}} \\[4pt]
\rho = \frac{R_1}{R_2}, \qquad \mu = \frac{\lambda_3^2\,\rho^3}{\lambda_1^2}, \qquad \kappa = (\lambda_2^2+1)\,\mu
\end{gathered}`,
  bc: R`\begin{aligned}
&u' = v' = 0, \qquad u' + u''' = 0 && (\theta = 0,\ \pi) \\
&v' + v''' = \pi\lambda_3^2 F && (\theta = 0) \\
&v' + v''' = 0 && (\theta = \pi) \\
&\int_0^{\pi} u\,d\theta = \int_0^{\pi} v\,d\theta = 0
\end{aligned}`,
  G: R`\begin{gathered}
\Bigl(\frac{d^4}{d\theta^4} + 2\,\frac{d^2}{d\theta^2} + 1\Bigr)\begin{pmatrix} u' \\ v' \end{pmatrix} + G\begin{pmatrix} u' \\ v' \end{pmatrix} = 0 \\[4pt]
G = \begin{pmatrix} \kappa & -\mu \\ -\lambda_3^2 & \lambda_3^2 \end{pmatrix}
\end{gathered}`,
  s1: R`\begin{gathered}
\mu = \frac{\lambda_3^2\,\rho^3}{\lambda_1^2}, \qquad \kappa = (\lambda_2^2+1)\,\mu, \qquad f = \pi\lambda_3^2 F \\[4pt]
g_{1,2} = \frac{1}{2}\Bigl[\,\kappa + \lambda_3^2 \pm \sqrt{(\kappa - \lambda_3^2)^2 + 4\mu\lambda_3^2}\ \Bigr] \\[4pt]
\omega_1 = \frac{\lambda_3^2 - g_2}{g_1 - g_2}, \qquad \omega_2 = \frac{g_1 - \lambda_3^2}{g_1 - g_2}, \qquad \eta = \frac{\mu}{g_1 - g_2}
\end{gathered}`,
  s2: R`\begin{gathered}
\alpha_j = \sqrt{\frac{\sqrt{1+g_j}-1}{2}}, \qquad \beta_j = \sqrt{\frac{\sqrt{1+g_j}+1}{2}} \\[4pt]
p_j = \frac{\sinh\alpha_j\pi\,\cos\beta_j\pi}{\sinh^2\alpha_j\pi + \sin^2\beta_j\pi} \\[4pt]
q_j = \frac{\cosh\alpha_j\pi\,\sin\beta_j\pi}{\sinh^2\alpha_j\pi + \sin^2\beta_j\pi} \\[4pt]
a_j = \frac{\beta_j p_j + \alpha_j q_j}{\sqrt{g_j(1+g_j)}}, \qquad b_j = \frac{\beta_j q_j - \alpha_j p_j}{\sqrt{g_j(1+g_j)}} \\[4pt]
c_j = \frac{1}{\pi(1+g_j)}
\end{gathered}`,
  s3: R`\begin{aligned}
\Phi_j &= \cosh\alpha_j x\,\cos\beta_j x \\
\Psi_j &= \sinh\alpha_j x\,\sin\beta_j x \\
X_j &= \sinh\alpha_j x\,\cos\beta_j x \\
Y_j &= \cosh\alpha_j x\,\sin\beta_j x
\end{aligned}`,
  s4: R`\begin{aligned}
w_j(\theta) &= a_j\,\Phi_j + b_j\,\Psi_j - c_j \\
v(\theta) &= f\,(\omega_1 w_1 + \omega_2 w_2) \\
u(\theta) &= f\eta\,(w_2 - w_1)
\end{aligned}`,
  s4b: R`\begin{aligned}
W_j(\theta) &= \int_0^{\theta} w_j\,d\theta \\
&= \frac{q_j X_j - p_j Y_j}{\sqrt{g_j}\,(1+g_j)} + \frac{1 - p_j X_j - q_j Y_j}{1+g_j} - c_j\,\theta
\end{aligned}`,
  s5: R`\begin{gathered}
w_j(0) = \frac{\beta_j\sinh 2\alpha_j\pi + \alpha_j\sin 2\beta_j\pi}{\sqrt{g_j(1+g_j)}\,\bigl(\cosh 2\alpha_j\pi - \cos 2\beta_j\pi\bigr)} - c_j \\[6pt]
s = \frac{F}{v(0)} = \frac{1}{\pi\lambda_3^2\,\bigl[\,\omega_1 w_1(0) + \omega_2 w_2(0)\,\bigr]}
\end{gathered}`,
  s6a: R`\begin{aligned}
m_j &= \sqrt{g_j}\,(b_j\,\Phi_j - a_j\,\Psi_j) - c_j \\
t_j &= p_j X_j + q_j Y_j \\
n_j &= -(\alpha_j p_j + \beta_j q_j)\,\Phi_j - (\alpha_j q_j - \beta_j p_j)\,\Psi_j
\end{aligned}`,
  s6b: R`\begin{aligned}
M' &= \frac{f}{2\pi\lambda_3^2}\,(\omega_1 m_1 + \omega_2 m_2) \\
Q' &= \frac{f}{2\pi\lambda_3^2}\,(\omega_1 t_1 + \omega_2 t_2) \\
N' &= -\frac{1}{2\pi}\Bigl[\,v - u + \frac{f}{\lambda_3^2}\,(\omega_1 n_1 + \omega_2 n_2)\Bigr]
\end{aligned}`,
  s6c: R`\begin{aligned}
M &= \frac{\rho f}{2\pi(g_1-g_2)}\,(m_2 - m_1) \\
Q &= \frac{f}{2\pi(g_1-g_2)}\,(t_2 - t_1) \\
N &= \frac{1}{2\pi}\Bigl[\,v - (\lambda_2^2+1)\,u - \frac{f}{g_1-g_2}\,(n_2 - n_1)\Bigr]
\end{aligned}`
};
let html = fs.readFileSync(path.join(site, "page.html"), "utf8");
const used = new Set();
html = html.replace(/\{\{tex:(\w+)\}\}/g, (_, k) => {
  if (!TEX[k]) throw new Error("missing tex " + k);
  used.add(k);
  return temml.renderToString(TEX[k], { displayMode: true, throwOnError: true });
});
for (const k of Object.keys(TEX)) if (!used.has(k)) throw new Error("unused tex " + k);
// {{t::English::中文}} -> two spans; {{ts::...}} -> two tspans (inside SVG text). An English text may end in ':'.
html = html.replace(/\{\{t(s?)::([\s\S]*?)::(?!:)([\s\S]*?)\}\}/g, (_, s, en, zh) => {
  const tag = s ? "tspan" : "span";
  return `<${tag} data-l="en">${en}</${tag}><${tag} data-l="zh">${zh}</${tag}>`;
});
html = html.replace(/\{\{sx:([^}]+)\}\}/g, (_, s) => MX.svg(s));
html = html.replace(/\[\[([^\]]+)\]\]/g, (_, s) => MX.html(s));
if (/\{\{(?!STYLE|SOLVER|MX|APP)|\[\[/.test(html)) throw new Error("unreplaced placeholder: " + html.match(/\{\{(?!STYLE|SOLVER|MX|APP)[^}]*|\[\[[^\]]*/)[0]);
const font = fs.readFileSync(path.join(__dirname, "node_modules/temml/dist/Temml.woff2")).toString("base64");
html = html.replace("/*{{STYLE}}*/", () => fs.readFileSync(path.join(site, "style.css"), "utf8").replace("{{TEMML_FONT}}", () => font));
for (const [tag, file] of [["SOLVER", "solver.js"], ["MX", "mx.js"], ["APP", "app.js"]]) {
  const src = fs.readFileSync(path.join(site, file), "utf8");
  if (src.includes("</script")) throw new Error("script end tag in " + file);
  html = html.replace("/*{{" + tag + "}}*/", () => "\n" + src);
}
fs.writeFileSync(path.join(__dirname, "..", "index.html"), html);
const en = (html.match(/data-l="en"/g) || []).length, zh = (html.match(/data-l="zh"/g) || []).length;
console.log("built", (html.length / 1024).toFixed(1) + " KB;", en, "English and", zh, "Chinese text nodes");
