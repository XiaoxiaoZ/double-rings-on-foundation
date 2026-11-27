# Analytical solution of double rings on an elastic foundation

**Interactive page: <https://xiaoxiaoz.github.io/double-rings-on-foundation/>** (English / 中文)

Two elastic rings, coupled by springs, shield a bridge pier from a ship. The page evaluates the
closed-form solution of this model as you move the sliders: the deformed shape, the displacement and
internal forces of both rings, the equivalent stiffness, and at the end the complete solution, printed
both as formulas and with the current numbers.

桥墩外套着两层弹性圆环，环间垫着弹簧，用来挡住撞上来的船。页面随滑块实时计算这个模型的闭式解：变形、
两环的位移与内力、等效刚度，最后把完整的解连同当前数值全部打印出来。

## The model

Both rings are curved beams with inextensible centre lines; the springs carry radial force only. In
non-dimensional form the radial displacements $u$ (inner ring) and $v$ (outer ring) satisfy

$$u^{(5)} + 2u''' + (1+\kappa)\,u' - \mu\,v' = 0, \qquad v^{(5)} + 2v''' + (1+\lambda_3^2)\,v' - \lambda_3^2\,u' = 0$$

with $\lambda_1 = \sqrt{EI/E'I'}$, $\lambda_2 = \sqrt{k/k'}$, $\lambda_3 = \sqrt{k'R_2^3/E'I'}$, $\rho = R_1/R_2$,
$\mu = \lambda_3^2\rho^3/\lambda_1^2$ and $\kappa = (\lambda_2^2+1)\mu$. The two equations are coupled only through the
matrix $G = \begin{pmatrix}\kappa & -\mu\\ -\lambda_3^2 & \lambda_3^2\end{pmatrix}$. In the coordinates of its
eigenvectors the equations and all boundary conditions separate, so the solution is the sum of two modes,
each a single ring on a foundation, and it can be written with elementary functions only. The six steps
are printed in the last section of the page.

The model is from Xiaoxiao Zhang, *Elastic behavior of double-rings-on-foundation*, bachelor's thesis,
March 2013. The single ring on a foundation is treated in Fenghua Zhou, T. X. Yu, Liming Yang,
*Elastic behavior of ring-on-foundation*, International Journal of Mechanical Sciences, 2011.

## Repository

| Path | What it is |
|---|---|
| `index.html` | The built page. One self-contained file; this is what GitHub Pages serves. |
| `src/solver.js` | The solution: modes, kernels, fields, stiffness, and the real form printed on the page. |
| `src/app.js` | Interaction and drawing: plan view, charts, tables, the printed solution, both languages. |
| `src/page.html`, `src/style.css`, `src/mx.js` | Markup with both languages, styles, small math-label helper. |
| `build/build.js` | Turns the LaTeX in the page into MathML with [Temml](https://temml.org) and inlines everything. |
| `verify/` | Checks of the solution, see below. |

## Build

```sh
cd build
npm install
node build.js      # writes ../index.html
```

## Verification

The scripts need Python 3 with `numpy`, `scipy` and `mpmath`, and Node.js.

| Script | What it shows |
|---|---|
| `verify/check_printed_formulas.py` | The six printed steps, evaluated literally at 80 digits, agree with the eigenvalue algorithm of the thesis (8×8 eigenproblem, 10×10 boundary system) for displacements, internal forces and stiffness. |
| `verify/check_solver_random.py` | The solver used by the page agrees with that algorithm for 240 random parameter sets over the full slider range. |
| `verify/check_real_form.js` | The printed real form reproduces the plotted curves for 410 parameter sets. |
| `verify/check_bvp_equilibrium.py` | Agreement with an independent collocation solution of the boundary-value problem, and global force balance. |

```sh
cd verify
python3 check_printed_formulas.py
python3 check_solver_random.py
node check_real_form.js
python3 check_bvp_equilibrium.py
```
