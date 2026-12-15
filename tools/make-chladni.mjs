// The vibration shapes of a square plate with free edges (M-16 scene 4, the Chladni plate), worked out once and kept as a
// table in js/data/chladni.js. Run again only to change the plate: node tools/make-chladni.mjs  (add "check" to compare with
// the published values first).
//
// The Ritz method: the plate's shape w(x, y) on −1..1 as a sum of products of Legendre polynomials pᵢ(x)pⱼ(y), normalised so
// that the sum of their squares is the mean of w²; the energies of bending and of motion give a symmetric matrix whose
// eigenvalues are the natural frequencies: λ = ωa²√(ρh/D), λ² = 16κ (a: the side; Poisson's ratio 0.3).
// Shaken at its middle, the plate takes only the shapes as symmetric as the square itself: even i and j, and w(x, y) = w(y, x).
import { writeFileSync } from 'node:fs';

const NU = 0.3;

// Gauss–Legendre points and weights
function gauss(n) {
  const x = [], w = [];
  for (let i = 0; i < n; i++) {
    let z = Math.cos(Math.PI * (i + 0.75) / (n + 0.5)), dp = 0;
    for (let it = 0; it < 100; it++) {
      let p0 = 1, p1 = 0; for (let j = 0; j < n; j++) { const p2 = p1; p1 = p0; p0 = ((2 * j + 1) * z * p1 - j * p2) / (j + 1); }
      dp = n * (z * p0 - p1) / (z * z - 1); const dz = p0 / dp; z -= dz; if (Math.abs(dz) < 1e-15) break;
    }
    x.push(z); w.push(2 / ((1 - z * z) * dp * dp));
  }
  return { x, w };
}
// p, p', p'' of the normalised Legendre polynomials 0..n−1 at z (∫p² over −1..1 is 1)
function legendre(n, z) {
  const p = [1, z], d = [0, 1], s = [0, 0];
  for (let k = 1; k < n - 1; k++) {
    p.push(((2 * k + 1) * z * p[k] - k * p[k - 1]) / (k + 1));
    d.push(d[k - 1] + (2 * k + 1) * p[k]);
    s.push(s[k - 1] + (2 * k + 1) * d[k]);
  }
  return [p, d, s].map((a) => a.slice(0, n).map((v, k) => v * Math.sqrt((2 * k + 1) / 2)));
}
// the eigenvalues and eigenvectors of a symmetric matrix (Jacobi's rotations)
function eigen(M) {
  const n = M.length, A = M.map((r) => Float64Array.from(r)), V = M.map((_, i) => { const r = new Float64Array(n); r[i] = 1; return r; });
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0, dia = 0; for (let i = 0; i < n; i++) { dia += A[i][i] ** 2; for (let j = 0; j < i; j++) off += A[i][j] ** 2; }
    if (off < 1e-26 * dia) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (A[p][q] === 0) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.hypot(th, 1)), c = 1 / Math.hypot(t, 1), s = t * c;
      for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
    }
  }
  return A.map((r, i) => ({ value: r[i], vector: V.map((v) => v[i]) })).sort((a, b) => a.value - b.value);
}
const N = 30, { x, w } = gauss(40), at = x.map((z) => legendre(N, z));
const one = (a, b) => Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, k) => at.reduce((sum, f, q) => sum + w[q] * f[a][i] * f[b][k], 0)));
const A = one(2, 2), B = one(1, 1), C = one(2, 0), D = (i, k) => (i === k ? 1 : 0);
const bend = (i, j, k, l) => A[i][k] * D(j, l) + D(i, k) * A[j][l] + NU * (C[i][k] * C[l][j] + C[k][i] * C[j][l]) + 2 * (1 - NU) * B[i][k] * B[j][l];
const lambda = (kappa) => Math.sqrt(Math.max(0, 16 * kappa));

if (process.argv.includes('check')) {
  // every shape, by its evenness in x and y, against the published values (Leissa 1973 and later; completely free, ν = 0.3)
  const all = [];
  for (const [ex, ey] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
    const basis = []; for (let i = ex; i < 22; i += 2) for (let j = ey; j < 22; j += 2) basis.push([i, j]);
    all.push(...eigen(basis.map(([i, j]) => basis.map(([k, l]) => bend(i, j, k, l)))).map((e) => lambda(e.value)));
  }
  console.log('all shapes:', all.sort((a, b) => a - b).slice(0, 16).map((v) => v.toFixed(3)).join('  '));
}
// the shapes a shake at the middle can set off
function middle(size) {
  const basis = []; for (let i = 0; i < size; i += 2) for (let j = i; j < size; j += 2) basis.push([i, j]);
  const r = (i, j) => (i === j ? 0.5 : Math.SQRT1_2);   // (pᵢpⱼ + pⱼpᵢ, normalised)
  const K = basis.map(([i, j]) => basis.map(([k, l]) => r(i, j) * r(k, l) * (bend(i, j, k, l) + bend(j, i, k, l) + bend(i, j, l, k) + bend(j, i, l, k))));
  return { basis, r, modes: eigen(K) };
}
const { basis, r, modes } = middle(26), MOST = 18;
if (process.argv.includes('check')) {
  const less = middle(20).modes;
  console.log('shaken at the middle (26 and 20 polynomials):'); modes.slice(0, MOST).forEach((m, i) => console.log(i, lambda(m.value).toFixed(3), lambda(less[i].value).toFixed(3)));
}
// the table: for each shape λ, and c[i][j] (i ≤ j, even) so that w = Σ c (pᵢ(x)pⱼ(y) + pⱼ(x)pᵢ(y)), the mean of w² being 1
const round = (v) => Number(v.toPrecision(5));
const rows = modes.slice(0, MOST).map((m) => {
  const c = m.vector.map((v, q) => 2 * v * r(...basis[q]));   // (∬w² = 4: the mean over the plate is 1)
  return [round(lambda(m.value)), c.map((v) => (Math.abs(v) < 2e-5 ? 0 : Number(v.toFixed(5))))];
});
rows[0] = [0, basis.map((_, q) => (q ? 0 : 1))];   // (the whole plate up and down)
writeFileSync(new URL('../js/data/chladni.js', import.meta.url), `// The shapes of a square plate with free edges, shaken at its middle (Poisson's ratio 0.3): made by tools/make-chladni.mjs.
// Each: [λ = ωa²√(ρh/D), coefficients c of w(x, y) = Σ c (pᵢ(x)pⱼ(y) + pⱼ(x)pᵢ(y)) over even i ≤ j < SIZE, x and y from −1 to 1];
// pₙ are Legendre polynomials times √((2n + 1)/2); the mean of w² over the plate is 1.
export const SIZE = 26;
export const SHAPES = ${JSON.stringify(rows).replace(/\],\[(?=[\d.]+,\[)/g, '],\n[').replace(/(?<=[,[])(-?)0\./g, '$1.')};
`);
