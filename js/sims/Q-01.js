// Q-01 Field lines and equipotential surfaces (3D): charges on a clear sheet held 30 cm over the bench, so that there is
// room above and below it for what the textbook draws in space. Places are in cm on the sheet (x 0~100, z 0~60), charges in
// nC; one unit of the scene is 10 cm.
//
// The field lines: charges A, B, C and a probe that reads the field where it stands. A line is a model of the field: how many
// are drawn is a matter of choice, but each charge has as many as its amount asks for (see layLines).
//
// The equipotentials: the same charges. One potential, that of the place where the probe is, is drawn in gold in each of three
// views: as a line on the sheet, as a level cut of the graph of the potential over the sheet, and as a surface in space.
// In the graph, up is the potential; nothing is put on it, and the charges and the probe stay on the sheet.
//
// The uniform field: two metal plates A (+) and B (−) stand on the sheet 40 cm apart, with the same three views.
//
// Potentials in V: 900 q / r; fields in N/C: 90000 q / r² (q in nC, r in cm; k = 9.0 × 10⁹ N·m²/C²).
import { createStage, GOLD, INK as PALE, TAU, fix, comma, minus, axes, line, dot } from '../frame/stage.js';
import { createFlow, it } from '../frame/flow.js';

const isLines = (v) => v.scene === 'lines', isEqui = (v) => v.scene === 'equi', isPlates = (v) => v.scene === 'plates';
const isDir = (v) => isPlates(v) && v.dirq, carries = (v) => isPlates(v) && v.carry && !v.dirq;   // the puzzle of the field's way; the charge q stands where the probe is
const onCharges = (v) => !isPlates(v), hasB = (v) => onCharges(v) && !v.quiz && v.second, hasC = (v) => onCharges(v) && !v.quiz && v.third;
const isQuiz = (v) => isLines(v) && v.quiz, isFree = (v) => isLines(v) && !v.quiz;   // isFree: the first scene, no puzzle
const isBall = (v) => isFree(v) && v.ball, alone = (v) => !v.second && !v.third, inSpace = (v) => isFree(v) && v.form === 'space';
const isGauss = (v) => isFree(v) && v.gauss, hasGrad = (v) => isEqui(v) && v.grad;   // 심화: the closed sphere; the ruler along which the potential's slope is taken
const ownCharges = (v) => onCharges(v) && !v.quiz;
const inRelief = (v) => !isLines(v) && v.look === 'relief';

const WIDE = 100, DEEP = 60, R = 2.5;          // the sheet; a ball's radius (cm)
const APART = 10, NEAR = 5;                     // how near two charges may stand; how near the probe may come to a charge (cm)
const PA = 30, PB = 70, PZ0 = 5, PZ1 = 55;      // the faces of the metal plates, and their ends (cm)
const PV = 900, PE = 90000;
const HOME = [[30, 30], [70, 30], [50, 50]], PROBE0 = [50, 16], PROBE1 = [45, 34], DIRP = [50, 30];   // DIRP: the point P of the puzzle
const KINDS = [{ id: 'plus', label: '양(+)전하' }, { id: 'minus', label: '음(−)전하' }];
const NAMES = ['A', 'B', 'C'], IDS = ['a', 'b', 'c'];
const INK = { field: '#24345c', total: '#7b3fc4', of: ['#b8862f', '#2f8a5f', '#4f6487'] };
const GREEN = '#7fd08a', PURPLE = '#c39be8';   // on the dark panels: the section of the graph, the line of the field through the probe
const RULER = '#0f7f86', TEAL = '#7fd3d6', WARM = '#f2a294', COOL = '#9dbcf5', REACH = 12;   // the slope's ruler (and its name on the dark panel); the flux out and in; how far the ruler's handle is from the probe (cm)
const FORCE = '#0f7f86', TROD = '#a8326e', PER = 100;   // the force on q, and how many nN stand for 1 cm of its arrow; the way q has come
const WAYS = [['a', 1, 0], ['b', 0, -1], ['c', -1, 0], ['d', 0, 1]];   // the puzzle's four directions on the sheet
const AMOUNT = { kind: 'slider', min: 1, max: 4, step: 1, unit: ' nC' };
const PATCH = 100;                              // the piece of the sphere over which lines are counted (cm²)
let answered = false;                           // the prediction's answer is shown once a radius and twice that radius have been recorded
const volts = (x) => `${fix(x, Math.abs(x) < 99.95 ? 1 : 0)} V`;
const hundredth = (x) => Math.sign(x) * Math.round(Math.abs(x) * 100 + 1e-6) / 100, whole = (x) => { const n = Math.round(Math.abs(x)); return n && x < 0 ? `−${comma(n)}` : comma(n); };
const tenth = (x) => Math.sign(x) * Math.round(Math.abs(x) * 10 + 1e-6) / 10, paren = (x) => (x < 0 ? `(${fix(x, 1)})` : fix(x, 1)), signed1 = (x) => (x > 0.04 ? '+' : '') + (Math.abs(x) < 999.95 ? fix(x, 1) : minus(x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })));
const strength = (e) => `${e < 99.95 ? fix(e, 1) : comma(e)} N/C`;

// ====================================================================================================================
// the physics on the sheet (charges: [{ q, x, z }])
// ====================================================================================================================
function voltAt(ch, x, z, y = 0) { let s = 0; for (const c of ch) s += PV * c.q / Math.max(0.05, Math.hypot(x - c.x, z - c.z, y)); return s; }
function fieldAt(ch, x, z, out) {   // on the sheet: [toward x, toward z] (N/C)
  let a = 0, b = 0;
  for (const c of ch) { const dx = x - c.x, dz = z - c.z, r = Math.hypot(dx, dz) || 1e-6, k = PE * c.q / (r * r * r); a += k * dx; b += k * dz; }
  out[0] = a; out[1] = b; return out;
}

// The flux through a closed sphere whose middle is on the sheet (N·m²/C): the field's part along the outward normal, added
// up over 192 × 96 equal pieces of the whole sphere. out: where it points outward, into: where inward (negative).
export function fluxOf(ch, cx, cz, r, across = 192, up = 96) {
  let out = 0, into = 0;
  for (let i = 0; i < up; i++) {
    const y = -1 + (i + 0.5) * 2 / up, flat = Math.sqrt(1 - y * y);
    for (let j = 0; j < across; j++) {
      const a = (j + 0.5) / across * TAU, nx = flat * Math.cos(a), nz = flat * Math.sin(a); let e = 0;
      for (const c of ch) { const dx = cx + r * nx - c.x, dy = r * y, dz = cz + r * nz - c.z; e += PE * c.q * (dx * nx + dy * y + dz * nz) / (dx * dx + dy * dy + dz * dz) ** 1.5; }
      if (e > 0) out += e; else into += e;
    }
  }
  const piece = 2 * TAU * r * r / across / up * 1e-4; return { out: out * piece, into: into * piece };
}

// ---------- field lines on the sheet ----------
// Every charge has `per` lines for each nC, no more and no less: the smaller charges send theirs out first, evenly all round;
// a larger one, already reached by some, sends the rest evenly in the directions that do not end on a charge that has all of
// its own. (Sent out evenly from every charge, a small charge beside a large one would be given too many.) Lines are followed
// far beyond the sheet to see where they end; only what lies on the sheet is drawn. With two charges the numbers always come
// out; with three not quite always (exact says so).
const e2 = [0, 0];
function follow(ch, s, angle, dir, keep) {
  let x = ch[s].x + R * Math.cos(angle), z = ch[s].z + R * Math.sin(angle);
  const path = keep ? [[x, z]] : null;
  for (let n = 0; n < 3000; n++) {
    let near = Infinity; for (const c of ch) near = Math.min(near, Math.hypot(x - c.x, z - c.z));
    const on = x >= 0 && x <= WIDE && z >= 0 && z <= DEEP, h = on ? Math.min(1, Math.max(0.2, near * 0.06)) : Math.max(0.3, near * 0.08);
    let [a, b] = fieldAt(ch, x, z, e2), e = Math.hypot(a, b); if (e < 1e-9) return { to: -2, path };
    [a, b] = fieldAt(ch, x + dir * a / e * h / 2, z + dir * b / e * h / 2, e2); e = Math.hypot(a, b); if (e < 1e-9) return { to: -2, path };
    x += dir * a / e * h; z += dir * b / e * h;
    if (keep) path.push([x, z]);
    if (near > 4000) return { to: -1, path };
    for (let j = 0; j < ch.length; j++) if (ch[j].q * dir < 0 && Math.hypot(x - ch[j].x, z - ch[j].z) < R) return { to: j, angle: Math.atan2(z - ch[j].z, x - ch[j].x), path };
  }
  return { to: -2, path };
}
export function layLines(ch, per, tries = 180) {
  const got = ch.map(() => []), full = new Set(), lines = [];
  const sum = (sign) => ch.reduce((t, c) => t + (Math.sign(c.q) === sign ? Math.abs(c.q) : 0), 0);
  const order = ch.map((_, i) => i).sort((i, j) => Math.abs(ch[i].q) - Math.abs(ch[j].q) || sum(Math.sign(ch[i].q)) - sum(Math.sign(ch[j].q)));
  for (const s of order) {
    const dir = Math.sign(ch[s].q), lack = per * Math.abs(ch[s].q) - got[s].length; full.add(s);
    if (lack <= 0) continue;
    const other = ch[(s + 1) % ch.length], facing = ch.length > 1 ? Math.atan2(other.z - ch[s].z, other.x - ch[s].x) : 0, out = [];
    if (!got[s].length) for (let k = 0; k < lack; k++) out.push(facing + (k + 0.5) * TAU / lack);
    else {
      const open = [];
      for (let k = 0; k < tries; k++) { const a = facing + (k + 0.5) * TAU / tries; if (!full.has(follow(ch, s, a, dir, false).to)) open.push(a); }
      if (open.length) for (let k = 0; k < lack; k++) { const x = (k + 0.5) * open.length / lack, i = Math.floor(x); out.push(open[i] + (x - i - 0.5) * TAU / tries); }
    }
    for (const a of out) {
      const one = follow(ch, s, a, dir, true); got[s].push(a); if (one.to >= 0) got[one.to].push(one.angle);
      lines.push(dir > 0 ? one.path : one.path.reverse());   // (every line runs the way of the field)
    }
  }
  return { lines, exact: ch.every((c, i) => got[i].length === per * Math.abs(c.q)), counts: got.map((g) => g.length) };
}

// ---------- field lines in space ----------
// Evenly in every direction from each (+) charge, `per` for each nC; the (−) charges add only those that come from far away
// (the others are already drawn). Points: [x, y, z] in cm, y from the sheet. A lone charge: straight lines as far as `reach`.
const round = (n) => Array.from({ length: n }, (_, k) => { const y = 1 - (2 * k + 1) / n, r = Math.sqrt(1 - y * y), a = k * Math.PI * (3 - Math.sqrt(5)); return [r * Math.cos(a), y, r * Math.sin(a)]; });
export function spaceLines(ch, per, reach = 38) {
  const lines = [], counts = ch.map(() => 0), e = [0, 0, 0];
  const field = (x, y, z) => { e[0] = e[1] = e[2] = 0; for (const c of ch) { const dx = x - c.x, dz = z - c.z, r = Math.hypot(dx, y, dz) || 1e-6, k = c.q / (r * r * r); e[0] += k * dx; e[1] += k * y; e[2] += k * dz; } return Math.hypot(e[0], e[1], e[2]); };
  for (const sign of [1, -1]) ch.forEach((c, s) => {
    if (Math.sign(c.q) !== sign) return;
    for (const d of round(per * Math.abs(c.q))) {
      const at = (r) => [c.x + d[0] * r, d[1] * r, c.z + d[2] * r];
      if (ch.length === 1) { counts[s]++; lines.push(sign > 0 ? [at(R), at(reach)] : [at(reach), at(R)]); continue; }
      let [x, y, z] = at(R), to = -2; const path = [[x, y, z]]; let [lx, ly, lz] = path[0];
      for (let n = 0; n < 1500; n++) {
        let near = Infinity; for (const o of ch) near = Math.min(near, Math.hypot(x - o.x, y, z - o.z));
        if (near > 4000) { to = -1; break; }
        const h = Math.max(0.35, near * 0.09); let m = field(x, y, z); if (m < 1e-12) break;
        const ax = x + sign * e[0] / m * h / 2, ay = y + sign * e[1] / m * h / 2, az = z + sign * e[2] / m * h / 2; m = field(ax, ay, az); if (m < 1e-12) break;
        x += sign * e[0] / m * h; y += sign * e[1] / m * h; z += sign * e[2] / m * h;
        const hit = ch.findIndex((o) => o.q * sign < 0 && Math.hypot(x - o.x, y, z - o.z) < R); if (hit >= 0) { to = hit; path.push([x, y, z]); break; }
        if (Math.hypot(x - lx, y - ly, z - lz) > 1.5) { path.push([x, y, z]); lx = x; ly = y; lz = z; }
      }
      if (sign < 0 && to !== -1) continue;
      counts[s]++; if (to >= 0) counts[to]++;
      lines.push(sign > 0 ? path : path.reverse());
    }
  });
  return { lines, counts };
}
// the line of the field through one place of the sheet, both ways from it as far as a charge or the edge: points about 0.5 cm apart
export function through(ch, x0, z0) {
  return [1, -1].map((dir) => {
    let x = x0, z = z0, ua = 0, ub = 0; const path = [[x, z]];
    for (let n = 0; n < 2000; n++) {
      let [a, b] = fieldAt(ch, x, z, e2), e = Math.hypot(a, b); if (e < 0.05) break;
      [a, b] = fieldAt(ch, x + dir * a / e * 0.1, z + dir * b / e * 0.1, e2); e = Math.hypot(a, b) || 1;
      if (a * ua + b * ub < 0) break; ua = a; ub = b;   // (the field turns round: a place where it is 0)
      x += dir * a / e * 0.2; z += dir * b / e * 0.2;
      if (x < 0 || x > WIDE || z < 0 || z > DEEP) break;
      if ((n + 1) % 3 === 0) path.push([x, z]);
      if (ch.some((c) => Math.hypot(x - c.x, z - c.z) < R)) { path.push([x, z]); break; }
    }
    return path;
  });
}

// ---------- the surface on which the potential is `level`, in the box over and under the sheet ----------
// The box is cut into cubes and each cube into six tetrahedra; the surface crosses an edge where the potential passes the
// level, and the point is then moved on to the surface itself along the field. Fills pos (cm) and nor; returns the points.
const TET = [[0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6]], CORNER = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
const TALL = 30;
export function layer(ch, level, h, pos, nor) {
  const nx = Math.round(WIDE / h), ny = Math.round(2 * TALL / h), nz = Math.round(DEEP / h), hx = WIDE / nx, hy = 2 * TALL / ny, hz = DEEP / nz;
  const row = nx + 1, floor = row * (ny + 1), g = new Float32Array(floor * (nz + 1)), most = pos.length / 3;
  for (let k = 0, i = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let a = 0; a <= nx; a++) g[i++] = Math.max(-1e5, Math.min(1e5, voltAt(ch, a * hx, k * hz, j * hy - TALL))) - level;
  let n = 0;
  const v = new Float64Array(8), P = CORNER.map(() => [0, 0, 0]), far = Math.max(hx, hy, hz);
  function cut(p, q) {
    const t = v[p] / (v[p] - v[q]);
    let x = P[p][0] + (P[q][0] - P[p][0]) * t, y = P[p][1] + (P[q][1] - P[p][1]) * t, z = P[p][2] + (P[q][2] - P[p][2]) * t, a, b, c, e = 0;
    for (let turn = 0; turn < 3; turn++) {
      a = b = c = 0; let s = -level;
      for (const o of ch) { const dx = x - o.x, dz = z - o.z, r = Math.max(0.05, Math.hypot(dx, y, dz)), k = PV * o.q / (r * r * r); a += k * dx; b += k * y; c += k * dz; s += PV * o.q / r; }
      e = a * a + b * b + c * c; if (turn === 2 || e < 1e-9) break;
      let d = s / e; const long = Math.abs(d) * Math.sqrt(e); if (long > far) d *= far / long;
      x += a * d; y += b * d; z += c * d;
    }
    const m = Math.sqrt(e) || 1, o = n * 3;
    pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; nor[o] = a / m; nor[o + 1] = b / m; nor[o + 2] = c / m; n++;
  }
  // every triangle faces the way its normals do (or lit patches would alternate): two of its points change places if not
  function face() {
    const a = (n - 3) * 3, b = a + 3, c = a + 6, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
    const way = (q) => (uy * wz - uz * wy) * nor[q] + (uz * wx - ux * wz) * nor[q + 1] + (ux * wy - uy * wx) * nor[q + 2];
    if (way(a) + way(b) + way(c) < 0) for (const list of [pos, nor]) for (let i = 0; i < 3; i++) { const t = list[b + i]; list[b + i] = list[c + i]; list[c + i] = t; }
  }
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let a = 0; a < nx; a++) {
    let over = 0;
    for (let c = 0; c < 8; c++) { const [x, y, z] = CORNER[c]; v[c] = g[(k + z) * floor + (j + y) * row + a + x]; if (v[c] > 0) over++; }
    if (!over || over === 8) continue;
    for (let c = 0; c < 8; c++) { const [x, y, z] = CORNER[c]; P[c][0] = (a + x) * hx; P[c][1] = (j + y) * hy - TALL; P[c][2] = (k + z) * hz; }
    for (const t of TET) {
      const up = t.filter((c) => v[c] > 0), down = t.filter((c) => v[c] <= 0);
      if (!up.length || !down.length || n + 6 > most) continue;
      if (up.length === 2) { cut(up[0], down[0]); cut(up[0], down[1]); cut(up[1], down[1]); face(); cut(up[0], down[0]); cut(up[1], down[1]); cut(up[1], down[0]); face(); }
      else { const [one, rest] = up.length === 1 ? [up[0], down] : [down[0], up]; for (const c of rest) cut(one, c); face(); }
    }
  }
  return n;
}

export default {
  premise: (v) => [
    isPlates(v) ? '두 금속판 사이의 전기장은 어디서나 같고, 바깥에는 전기장이 없다고 봅니다' + (carries(v) ? '<br>전하 <i>q</i>는 판 사이의 전기장을 바꾸지 않는다고 봅니다' : '') : `공의 전하는 공의 중심에 모여 있는 점전하로 보고, 투명한 판과 다리가 전기장에 주는 영향은 무시합니다${isEqui(v) ? '<br>전위의 기준(0 V)은 전하에서 아주 먼 곳입니다' : ''}`,
    inRelief(v) ? '곡면의 높이는 그 자리의 전위를 나타낸 그림이며, 실제 높이가 아닙니다. 전하와 탐침은 모두 판 위에 있습니다' : '',
    !isLines(v) && v.look === 'space' ? (isPlates(v) ? '등전위면은 금속판과 같은 크기로만 그렸습니다' : '등전위면은 투명한 판의 넓이, 위아래 30 cm까지만 그렸습니다') + '<br>이 보기에서 위아래는 실제 공간입니다' : '',
    isQuiz(v) || (isLines(v) && v.lines && v.form === 'flat') ? '평면의 전기력선은 모형입니다. 전기장의 세기는 화살표로 비교합니다' : '',
    isGauss(v) ? '선속은 그린 선의 개수가 아니라, 구면 전체에서 전기장을 더해 구한 값입니다' : '',
    inSpace(v) && v.lines ? (alone(v) ? '공간의 전기력선은 모형이며, 전하에서 38 cm까지만 그렸습니다' : '공간의 전기력선은 모형이며, 투명한 판의 넓이, 위아래 30 cm까지만 그렸습니다') : '',
  ].filter(Boolean).join('<br>'),
  fixedViews: ['front', 'top'],
  camera: { target: [0, 3, 0], r: 15, theta: 0.25, phi: 0.95, rMax: 36 },
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'lines', options: [{ id: 'lines', label: '전기력선' }, { id: 'equi', label: '등전위면' }, { id: 'plates', label: '균일한 전기장' }] },
      { id: 'aKind', label: 'A의 전하의 종류', kind: 'choice', value: 'plus', options: KINDS, when: ownCharges }, { id: 'aSize', label: 'A의 전하량', ...AMOUNT, value: 1, when: ownCharges },
      { id: 'radius', label: '구면의 반지름 <i>r</i>', kind: 'slider', min: 10, max: 30, step: 1, value: 20, unit: ' cm', when: isBall },
      { id: 'gaussR', label: '닫힌 구면의 반지름 <i>r</i>', kind: 'slider', min: 5, max: 30, step: 1, value: 15, unit: ' cm', advanced: true, when: isGauss },
      { id: 'dr', label: '자의 길이 Δ<i>r</i>', kind: 'choice', value: 'd5', options: [10, 5, 2, 1].map((x) => ({ id: `d${x}`, label: `${x} cm` })), advanced: true, when: hasGrad },
      { id: 'steep', label: '자를 전기장의 방향으로', kind: 'action', advanced: true, when: hasGrad },
      { id: 'second', label: '전하 B 놓기', kind: 'toggle', value: true, when: ownCharges },
      { id: 'bKind', label: 'B의 전하의 종류', kind: 'choice', value: 'minus', options: KINDS, when: hasB }, { id: 'bSize', label: 'B의 전하량', ...AMOUNT, value: 1, when: hasB },
      { id: 'third', label: '전하 C 놓기', kind: 'toggle', when: ownCharges },
      { id: 'cKind', label: 'C의 전하의 종류', kind: 'choice', value: 'plus', options: KINDS, when: hasC }, { id: 'cSize', label: 'C의 전하량', ...AMOUNT, value: 1, when: hasC },
      { id: 'uniform', label: '전기장의 세기', kind: 'slider', min: 100, max: 500, step: 50, value: 300, unit: ' N/C', when: isPlates },
      { id: 'zero', label: '전위의 기준 (0 V)', kind: 'choice', value: 'minus', options: [{ id: 'minus', label: '(−)판' }, { id: 'middle', label: '두 판의 가운데' }, { id: 'plus', label: '(+)판' }], when: (v) => isPlates(v) && !v.dirq },
      { id: 'carry', label: '<span>전하 <i>q</i> 놓기</span>', kind: 'toggle', value: true, when: (v) => isPlates(v) && !v.dirq },
      { id: 'qSign', label: '<i>q</i>의 전하의 종류', kind: 'choice', value: 'plus', options: KINDS, advanced: true, when: carries },
      { id: 'q', label: '<i>q</i>의 전하량', kind: 'slider', min: 1, max: 3, step: 1, value: 1, unit: ' nC', when: carries },
      { id: 'way', label: '<i>q</i>를 옮기는 길', kind: 'choice', value: 'free', options: [{ id: 'free', label: '자유롭게' }, { id: 'line', label: '전기력선을 따라' }, { id: 'level', label: '등전위선을 따라' }], when: carries },
      { id: 'back', label: '<i>q</i>를 P로 되돌리기', kind: 'action', when: carries }, { id: 'newP', label: '지금 자리를 P로', kind: 'action', when: carries },
    ],
    graph: [{ id: 'along', label: '전위–위치', kind: 'graph', picture: 'along', tall: true, when: isEqui }, { id: 'alongE', label: '전기장–위치', kind: 'graph', picture: 'alongE', tall: true, advanced: true, when: isEqui }],
    time: [{ id: 'reset', label: '처음으로', kind: 'action' }, { id: 'slow', label: '느리게', kind: 'toggle' }],
    layers: [
      { id: 'look', label: '보기', kind: 'choice', value: 'flat', options: [{ id: 'flat', label: '평면: 등전위선' }, { id: 'relief', label: '전위 그래프 (높낮이)' }, { id: 'space', label: '공간: 등전위면' }], when: (v) => !isLines(v) },
      { id: 'every', label: '등전위선 간격', kind: 'choice', value: 'v20', options: [10, 20, 30, 60].map((x) => ({ id: `v${x}`, label: `${x} V` })), when: isEqui },
      { id: 'everyP', label: '등전위선 간격', kind: 'choice', value: 'v20', options: [5, 10, 20].map((x) => ({ id: `v${x}`, label: `${x} V` })), when: isPlates },
      { id: 'rise', label: '그래프의 전위 눈금', kind: 'choice', value: 'v360', options: [180, 360, 720, 1440].map((x) => ({ id: `v${x}`, label: `${comma(x)} V` })), when: isEqui },
      { id: 'lines', label: '전기력선(모형)', kind: 'toggle', value: true, when: isFree },
      { id: 'form', label: '전기력선을 그리는 곳', kind: 'choice', value: 'flat', options: [{ id: 'flat', label: '평면 (판 위)' }, { id: 'space', label: '공간' }], when: (v) => isFree(v) && v.lines && !v.ball },
      { id: 'ball', label: 'A를 둘러싼 구면', kind: 'toggle', when: isFree },
      { id: 'gauss', label: '닫힌 구면과 선속', kind: 'toggle', advanced: true, when: isFree },
      { id: 'partsV', label: '전하별 전위', kind: 'toggle', advanced: true, when: isEqui },
      { id: 'grad', label: '전위 기울기', kind: 'toggle', advanced: true, when: isEqui },
      { id: 'linesOver', label: '전기력선(모형)', kind: 'toggle', when: (v) => !isLines(v) && !isDir(v) },
      { id: 'per', label: '선의 개수 (1 nC당)', kind: 'slider', min: 4, max: 16, step: 4, value: 8, unit: '개', when: (v) => isQuiz(v) || (isLines(v) && v.lines && v.form === 'flat') || (isEqui(v) && v.linesOver) },
      { id: 'perBall', label: '선의 개수 (1 nC당)', kind: 'choice', value: 'n96', options: [48, 96, 192].map((x) => ({ id: `n${x}`, label: `${x}개` })), when: (v) => inSpace(v) && v.lines && alone(v) },
      { id: 'arrows', label: '전기장 화살표', kind: 'toggle', when: (v) => isFree(v) && !v.ball },
      { id: 'measure', label: '화살표의 길이', kind: 'choice', value: 'e100', options: [1000, 400, 100, 40].map((x) => ({ id: `e${x}`, label: `1 cm에 ${comma(x)} N/C` })), when: (v) => isFree(v) && !v.ball },
      { id: 'parts', label: '전하별 전기장', kind: 'toggle', when: (v) => isFree(v) && !alone(v) && !v.gauss },
      { id: 'para', label: '평행사변형', kind: 'toggle', value: true, when: (v) => isFree(v) && v.parts && v.second !== v.third },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      { id: 'example', label: '예제 배치: 전기장이 0인 곳', kind: 'action', when: isFree },
      { id: 'quiz', label: '숨은 전하 맞히기', kind: 'toggle', when: isLines },
      { id: 'qKind', label: 'A와 B의 전하의 종류', kind: 'choice', value: '', options: [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => ({ id: `${a},${b}`, label: `A ${a > 0 ? '(+)' : '(−)'}, B ${b > 0 ? '(+)' : '(−)'}` })), when: isQuiz },
      { id: 'qBig', label: '전하량의 크기가 큰 쪽', kind: 'choice', value: '', options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'same', label: '같다' }], when: isQuiz },
      { id: 'check', label: '답 확인', kind: 'action', when: isQuiz }, { id: 'reveal', label: '정답 보기', kind: 'action', when: isQuiz }, { id: 'next', label: '새 문제', kind: 'action', when: isQuiz },
      { id: 'guess1', label: '예측: 반지름이 2배가 되면 같은 넓이를 지나는 선은', kind: 'choice', value: '', when: isBall,
        options: [{ id: 'same', label: '그대로' }, { id: 'half', label: '1/2로 줄어든다' }, { id: 'quarter', get label() { return answered ? '1/4로 줄어든다 (결과)' : '1/4로 줄어든다'; } }] },
      { id: 'rec1', label: '지금 값 기록', kind: 'action', when: isBall },
      { id: 'log1', label: '기록 표', kind: 'table', wide: true, rows: 6, when: isFree,
        text: '"A를 둘러싼 구면"을 켜고 반지름을 바꾸어 가며 "지금 값 기록"을 누르면 한 줄씩 적습니다. 평균은 구면을 지나는 전체 선의 수를 구면의 넓이로 나누어 구합니다.',
        columns: [{ label: '전하량', unit: 'nC' }, { label: '반지름 <i>r</i>', unit: 'cm' }, { label: '넓이', unit: 'cm²' }, { label: '선의 수', unit: '개' }, { label: '평균', unit: `개/${PATCH} cm²`, result: true }, { label: '전기장 <i>E</i>', unit: 'N/C', result: true }] },
      { id: 'think1', label: '생각해 볼 것', kind: 'note', when: isFree,
        text: '① "예제 배치"를 놓고 "전하별 전기장"을 살펴보세요. B의 전하량을 얼마로 하면 탐침 자리의 전기장이 0이 되나요? 그때 세 전하가 만드는 전기장은 각각 어느 쪽으로 얼마인가요?<br>② "A를 둘러싼 구면"을 켜고 반지름을 10, 20, 30 cm로 바꾸며 기록해 보세요. 구면을 지나는 선의 수는 그대로인데 같은 넓이를 지나는 선의 수는 왜 줄어드나요? 전기장은 몇 배가 되나요?<br>③ A를 +1 nC, B를 −2 nC로 놓아 보세요. B에는 A에서 나온 선 말고 어디에서 온 선이 더 있나요? 전기력선이 서로 만나 교차한다면 그 자리의 전기장은 어떻게 되어야 하나요?' },
      { id: 'recG', label: '선속 기록', kind: 'action', advanced: true, when: isGauss },
      { id: 'logG', label: '선속 기록 표', kind: 'table', wide: true, rows: 8, advanced: true, when: isGauss,
        text: '구면을 옮기거나 반지름을 바꾸며 "선속 기록"을 누르면 한 줄씩 적습니다. 선속의 단위는 N·m²/C이고, 4π<i>k</i> × 1 nC = 113.1 N·m²/C입니다.',
        columns: [{ label: '안쪽 전하량의 합', unit: 'nC' }, { label: '반지름 <i>r</i>', unit: 'cm' }, { label: '나가는 선속' }, { label: '들어오는 선속' }, { label: '선속의 합', result: true }, { label: '4π<i>k</i> × 안쪽 전하량', result: true }] },
      { id: 'thinkG', label: '생각해 볼 것 (선속)', kind: 'note', advanced: true, when: isGauss,
        text: '① 구면으로 A만 감싸고, 구면의 반지름과 자리를 바꾸어 보세요. 선속의 합이 바뀌나요?<br>② 전하가 모두 구면 밖에 있을 때 나가는 선속과 들어오는 선속을 비교해 보세요. 합은 얼마인가요?<br>③ +1 nC과 −1 nC을 함께 감싸 보세요. 선속의 합이 0이면 구면 위의 전기장도 0인가요?' },
      { id: 'think2g', label: '생각해 볼 것 (전위 기울기)', kind: 'note', advanced: true, when: hasGrad,
        text: '① 자의 손잡이를 돌려 보세요. 전위 기울기가 0인 방향과 크기가 가장 큰 방향은 등전위선, 전기력선과 어떤 관계인가요?<br>② 자를 전기장의 방향으로 놓고 길이를 10, 5, 2, 1 cm로 줄여 보세요. 전위 기울기의 크기는 무엇에 가까워지나요? (1 V/m = 1 N/C)<br>③ 전위가 높아지는 쪽과 전기장의 방향은 같은가요, 반대인가요?<br>④ "전위–위치" 그래프와 "전기장–위치" 그래프를 함께 보며, 전위 그래프가 가파른 곳의 전기장을 살펴보세요.' },
      { id: 'rec2', label: '지금 값 기록', kind: 'action', when: isEqui },
      { id: 'log2', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isEqui,
        text: '탐침을 옮기며 "지금 값 기록"을 누르면 한 줄씩 적습니다. 거리는 전하의 중심에서 탐침까지 잰 값입니다.',
        columns: [{ label: '전하 A, B, C', unit: 'nC' }, ...NAMES.map((n) => ({ label: `${n}까지`, unit: 'cm' })), { label: '전위 <i>V</i>', unit: 'V', result: true }, { label: '전기장 <i>E</i>', unit: 'N/C', result: true }] },
      { id: 'dirq', label: '전기장의 방향 맞히기', kind: 'toggle', when: isPlates },
      { id: 'dirPick', label: 'P에서 전기장의 방향', kind: 'choice', value: '', options: WAYS.map(([id]) => ({ id, label: id })), when: isDir },
      { id: 'dirNext', label: '새 문제', kind: 'action', when: isDir },
      { id: 'rec3', label: '지금 값 기록', kind: 'action', when: carries },
      { id: 'log3', label: '기록 표', kind: 'table', wide: true, rows: 8, when: carries,
        text: '<i>q</i>를 P에서 다른 곳까지 옮기고 "지금 값 기록"을 누르면 한 줄씩 적습니다. P와 도착한 곳은 그대로 두고 길만 바꾸어 비교해 보세요.',
        columns: [{ label: '전하 <i>q</i>', unit: 'nC' }, { label: '전기장 <i>E</i>', unit: 'N/C' }, { label: 'P의 전위', unit: 'V' }, { label: '도착한 곳의 전위', unit: 'V' }, { label: '지나간 길', unit: 'cm' }, { label: '전기력이 한 일 <i>W</i>', unit: 'nJ', result: true }] },
      { id: 'think3', label: '생각해 볼 것', kind: 'note', when: carries,
        text: '① P와 도착할 곳을 정하고, 곧은 길과 돌아가는 길로 옮기며 기록해 보세요. 길이 달라지면 전기력이 한 일도 달라지나요?<br>② "등전위선을 따라" 옮길 때 전기력이 한 일은 얼마인가요? 전기력의 방향과 옮기는 방향으로 설명해 보세요.<br>③ 전위의 기준을 바꾸어 보세요. P의 전위, 두 판의 전위차, 전기력이 한 일 가운데 바뀌는 것은 무엇인가요?<br>④ 전기력이 한 일이 (−)가 되도록 옮겨 보세요. 전위가 어떻게 변하는 쪽인가요?' },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: isEqui,
        text: '① 전하 B를 치우고 탐침을 A에서 10, 20, 30 cm 떨어진 곳에 놓으며 기록해 보세요. 전위와 전기장 가운데 어느 것이 더 빨리 줄어드나요?<br>② "전기력선"을 켜고 탐침을 옮겨 보세요. 탐침 자리에서 전기력선과 금색 등전위선은 어떤 각도로 만나나요? 등전위선이 촘촘한 곳과 성긴 곳 가운데 전기장이 센 곳은 어디인가요?<br>③ +1 nC과 −1 nC의 한가운데, +1 nC과 +1 nC의 한가운데에 탐침을 놓아 보세요. 전위가 0인 곳은 전기장도 0인가요? 전기장이 0인 곳은 전위도 0인가요?<br>④ 고압 전선 한 가닥에 앉은 새는 왜 감전되지 않을까요? 새의 두 발 사이의 전위차로 설명해 보세요.' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('전기력선과 등전위면', 60, 96);
    g.font = 'italic 50px Georgia, serif'; g.fillText('E = F / q', 70, 210); g.fillText('ΔV = Ed', 70, 310);
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 4;
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.moveTo(760 + 26 * Math.cos(a), 220 + 26 * Math.sin(a)); g.lineTo(760 + 150 * Math.cos(a), 220 + 150 * Math.sin(a)); g.stroke(); }
    g.setLineDash([10, 9]); for (const r of [55, 85, 130]) { g.beginPath(); g.arc(760, 220, r, 0, 7); g.stroke(); } g.setLineDash([]);
    g.font = '40px Georgia, serif'; g.fillText('+', 748, 233);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;   // (the whole bench is needed)
    answered = false; let moved = true, stale = true;   // stale: the lines, the arrows and the surface must be laid anew
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, pin, overPremise, layOut, cameraMoved } = S;
    const vals = () => ctx.values;
    const H = 3.05;   // the height of the sheet, the charges and the probe
    const X = (cm) => (cm - WIDE / 2) / 10, Z = (cm) => (cm - DEEP / 2) / 10;
    const M = {
      leg: mat(0xd5dbe3, { roughness: 0.35 }), foot: mat(0x3a4057), metal: mat(0xb9c0cc, { roughness: 0.35, metalness: 0.5 }), red: mat(0xd9584a, { roughness: 0.55 }), blue: mat(0x3f6fd0, { roughness: 0.55 }), hidden: mat(0x6d7485, { roughness: 0.6 }),
      probe: mat(0x5a3d7a),
    };
    const L = { gR: labelOf(false, 0.1), gM: labelOf(false, 0.1), turn: labelOf(false, 0.1), flag: labelOf(false, 0.1), wa: labelOf(false, 0), wb: labelOf(false, 0), wc: labelOf(false, 0), wd: labelOf(false, 0), list: labelOf(true, 0), tip: labelOf(false, 0.1), probe: labelOf(false, 0.12), axis: labelOf(false, 0.05), ruler: labelOf(false, -0.05), rim: labelOf(false, 0.1), patch: labelOf(false, 0.05) };
    for (const id of IDS) L[id] = labelOf(false, 0.1);
    L.pa = labelOf(false, 0.1); L.pb = labelOf(false, 0.1); L.list.keep = true;

    // ---------- state ----------
    const at = HOME.map((p) => [...p]), probe = [...PROBE0], probeP = [...PROBE1];   // probeP: the probe between the plates
    const gc = [...HOME[0]];   // 심화: the middle of the closed sphere
    let way = 0;   // 심화: the way the slope's ruler points on the sheet (rad, from toward +x to toward +z)
    const qNow = () => (ctx.advanced && vals().qSign === 'minus' ? -1 : 1) * vals().q;
    const quiz = { q: [1, -2], open: false, word: '' }, QUIZ_AT = [[30, 30], [70, 30]];   // the puzzle's hidden charges (nC)
    const placeOf = (i) => (isQuiz(vals()) ? QUIZ_AT[i] : at[i]);
    const charge = (i) => (isQuiz(vals()) ? quiz.q[i] : (vals()[`${IDS[i]}Kind`] === 'minus' ? -1 : 1) * vals()[`${IDS[i]}Size`]);
    const onSheet = () => (isQuiz(vals()) ? [0, 1] : [0, ...(vals().second ? [1] : []), ...(vals().third ? [2] : [])]);
    const charges = () => (isPlates(vals()) ? [] : onSheet().map((i) => ({ q: charge(i), x: placeOf(i)[0], z: placeOf(i)[1] })));
    const flag = { x: PROBE1[0], z: PROBE1[1] }, trip = { path: [[...PROBE1]], old: null };   // P, and the way q has come from it (old: the way before)
    const dir = { flip: 1, word: '', open: false, kept: null };   // the puzzle: -1 when plate A is the (−) one; kept: where things stood before it
    const pull = () => (isDir(vals()) ? dir.flip : 1) * vals().uniform;   // the field between the plates, toward plate B (N/C)
    const zeroAt = () => (isDir(vals()) || vals().zero === 'minus' ? (pull() > 0 ? PB : PA) : vals().zero === 'middle' ? (PA + PB) / 2 : PA);
    let zero = PB;   // where the potential is 0 V now: it slides to zeroAt()
    const tripLong = () => { let t = 0, was = trip.path[0]; for (const p of [...trip.path.slice(1), probeP]) { t += Math.hypot(p[0] - was[0], p[1] - was[1]); was = p; } return t; };
    const work = () => qNow() * (tenth(plateVolt(flag.x)) - tenth(plateVolt(probeP[0])));   // nC × V = nJ, from the numbers as they are written
    const here = () => (isPlates(vals()) ? probeP : probe);
    const plateVolt = (x, from = zero) => pull() * (from - Math.max(PA, Math.min(PB, x))) / 100;
    const voltHere = (x, z) => (isPlates(vals()) ? plateVolt(x) : voltAt(charges(), x, z));
    const limit = () => (isPlates(vals()) ? 240 : Number(vals().rise.slice(1)));   // the potential at the end of the upright axis (V), 30 cm from the sheet
    const step = () => Number((isPlates(vals()) ? vals().everyP : vals().every).slice(1));
    const perCm = () => Number(vals().measure.slice(1));

    // ====================================== the sheet, its legs, the balls, the probe, the plates ======================================
    const rig = new T.Group(); world.add(rig);
    for (const x of [-5.1, 5.1]) for (const z of [-3.1, 3.1]) { add(rig, cyl(0.07, 0.07, H, 14), M.leg, x, H / 2, z); add(rig, cyl(0.22, 0.26, 0.08, 20), M.foot, x, 0.04, z); add(rig, cyl(0.11, 0.11, 0.1, 14), M.foot, x, H, z); }
    for (const z of [-3.1, 3.1]) add(rig, box(10.2, 0.05, 0.05), M.leg, 0, H - 0.03, z); for (const x of [-5.1, 5.1]) add(rig, box(0.05, 0.05, 6.2), M.leg, x, H - 0.03, 0);

    // What is drawn over the sheet and over the graph of the potential is worked out for every pixel from the charges, so the
    // lines of equal potential are exact and always as thin on the screen. Lines that would lie closer than a few pixels
    // become an even tint.
    const common = {
      uQ: { value: [new T.Vector3(), new T.Vector3(), new T.Vector3()] }, uPlates: { value: 0 }, uE: { value: 0 }, uZero: { value: PB }, uStep: { value: 20 }, uGold: { value: 0 }, uPx: { value: 1 },
      uLevels: { value: 0 } /* the sheet: 0 nothing, 1 all lines, 2 the gold one */, uLimit: { value: 360 }, uBlank: { value: 0 },
      uCut: { value: new T.Vector4() } /* the section of the graph: a point of it and the direction across it (0, 0: none) */, uTall: { value: 0 } /* 1: the graph stands up, 0: pressed flat on the sheet */,
    };
    const FIELD = `
      precision highp float;
      uniform vec3 uQ[3]; uniform float uPlates, uE, uZero, uStep, uGold, uPx, uLevels, uLimit, uBlank, uTall; uniform vec4 uCut;
      float volt(vec2 p) {
        if (uPlates > 0.5) return uE * (uZero - clamp(p.x, ${PA.toFixed(1)}, ${PB.toFixed(1)})) / 100.0;
        float s = 0.0; for (int i = 0; i < 3; i++) s += ${PV.toFixed(1)} * uQ[i].z / max(0.05, distance(p, uQ[i].xy)); return s;
      }
      bool among(vec2 p) { return uPlates < 0.5 || (p.x >= ${PA.toFixed(1)} && p.x <= ${PB.toFixed(1)} && p.y >= ${PZ0.toFixed(1)} && p.y <= ${PZ1.toFixed(1)}); }   // the plates: only between them
      vec2 pull(vec2 p) { vec2 e = vec2(0.0); for (int i = 0; i < 3; i++) { vec2 d = p - uQ[i].xy; float r = max(0.05, length(d)); e += ${PE.toFixed(1)} * uQ[i].z * d / (r * r * r); } return e; }`;
    const LEVELS = `
      float section(vec2 p) { float d = dot(p - uCut.xy, uCut.zw), w = max(1e-5, length(vec2(dFdx(d), dFdy(d)))); return dot(uCut.zw, uCut.zw) < 0.5 ? 0.0 : 1.0 - smoothstep(1.2 * uPx, 2.0 * uPx, abs(d) / w); }
      // x: how much of a level line there is at this pixel; y: of the gold one
      vec2 levels(float v) {
        float w = fwidth(v); if (w < 1e-5) return vec2(0.0);
        float apart = uStep / w / uPx, away = abs(v - uStep * floor(v / uStep + 0.5)) / w;
        float thin = (1.0 - smoothstep(0.5 * uPx, 1.1 * uPx, away)) * smoothstep(3.0, 7.0, apart) + 0.45 * (1.0 - smoothstep(3.0, 7.0, apart));
        return vec2(thin, 1.0 - smoothstep(1.5 * uPx, 2.3 * uPx, abs(v - uGold) / w));
      }`;
    const sheet = add(rig, new T.PlaneGeometry(10, 6).rotateX(-Math.PI / 2), new T.ShaderMaterial({
      uniforms: common, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'varying vec2 vP; void main() { vP = vec2(position.x * 10.0 + 50.0, position.z * 10.0 + 30.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `${FIELD}${LEVELS}
        varying vec2 vP;
        void main() {
          vec4 c = vec4(0.90, 0.95, 0.98, 0.42);
          if (uBlank > 0.0 && length(pull(vP)) > uBlank) {
            float w = fwidth(vP.x + vP.y), s = abs(fract((vP.x + vP.y) / 2.0) - 0.5) * 2.0 / w;
            c = mix(vec4(0.80, 0.83, 0.90, 0.55), vec4(0.42, 0.47, 0.60, 0.75), 1.0 - smoothstep(0.4 * uPx, 1.2 * uPx, s));
          }
          float cut = section(vP); vec2 l = levels(volt(vP));   // (worked out for every pixel: fwidth goes wrong at the rim of an if)
          if (uLevels > 0.5 && among(vP)) { if (uLevels < 1.5) c = mix(c, vec4(0.30, 0.34, 0.45, 0.9), l.x); if (uLevels < 1.5) c = mix(c, vec4(0.16, 0.52, 0.34, 1.0), cut); c = mix(c, vec4(0.80, 0.52, 0.05, 1.0), l.y); }
          gl_FragColor = c;
        }`,
    }), 0, H - 0.01, 0, false, false); sheet.renderOrder = 1;

    // the graph of the potential over the sheet: up is the potential, the sheet is 0 V. Cut off open at the ends of the axis.
    const coarse = window.matchMedia('(pointer: coarse)').matches, reliefGeo = new T.PlaneGeometry(10, 6, coarse ? 140 : 200, coarse ? 84 : 120).rotateX(-Math.PI / 2);
    const reliefShape = { uniforms: common, side: T.DoubleSide,
      vertexShader: `${FIELD} varying vec2 vP; varying float vV; varying vec3 vN, vE;
        void main() {
          vP = vec2(position.x * 10.0 + 50.0, position.z * 10.0 + 30.0);
          float most = uLimit * 1.6, v = clamp(volt(vP), -most, most), k = 3.0 / uLimit * uTall; vV = v;
          vec2 g = uPlates > 0.5 ? vec2(vP.x > ${PA.toFixed(1)} && vP.x < ${PB.toFixed(1)} ? -uE / 100.0 : 0.0, 0.0) : -pull(vP) / 100.0;   // (V for each cm)
          vN = normalize(vec3(-g.x * k * 10.0, 1.0, -g.y * k * 10.0));
          vec4 p = modelViewMatrix * vec4(position.x, v * k, position.z, 1.0); vE = -p.xyz; vN = normalMatrix * vN; gl_Position = projectionMatrix * p;
        }` };
    const reliefFront = new T.ShaderMaterial({ ...reliefShape, transparent: true, depthWrite: false, depthFunc: T.LessEqualDepth,
      fragmentShader: `${FIELD}${LEVELS} varying vec2 vP; varying float vV; varying vec3 vN, vE;
        void main() {   // (by the height drawn, so that the rim and the lines lie level)
          float v = vV, cut = section(vP); vec2 l = levels(v); if (abs(v) > uLimit || !among(vP)) discard;
          float t = clamp(v / uLimit * 1.8, -1.0, 1.0), lit = 0.62 + 0.38 * abs(dot(normalize(vN), normalize(vE + vec3(0.0, 6.0, 0.0))));
          vec3 c = t > 0.0 ? mix(vec3(0.96, 0.94, 0.92), vec3(0.88, 0.42, 0.36), t) : mix(vec3(0.96, 0.94, 0.92), vec3(0.33, 0.48, 0.84), -t);
          c = mix(c * lit, vec3(0.24, 0.27, 0.38), l.x * 0.75); c = mix(c, vec3(0.16, 0.52, 0.34), cut); c = mix(c, vec3(0.80, 0.52, 0.05), l.y);
          gl_FragColor = vec4(c, max(0.72, max(l.y, cut)));
        }` });
    const reliefDeep = new T.ShaderMaterial({ ...reliefShape, colorWrite: false, transparent: true, fragmentShader: `${FIELD} varying vec2 vP; varying float vV; void main() { if (abs(vV) > uLimit || !among(vP)) discard; gl_FragColor = vec4(1.0); }` });
    const relief = new T.Group(); relief.position.y = H; rig.add(relief);   // (first its depth, then its colour: only the nearest layer is seen)
    [reliefDeep, reliefFront].forEach((material, i) => { const one = new T.Mesh(reliefGeo, material); one.renderOrder = 3 + i; one.frustumCulled = false; relief.add(one); });

    // the upright axis of the potential, at the far left corner of the sheet; only with the graph
    const axis = new T.Group(); axis.position.set(-5.1, H, -3.1); rig.add(axis);
    add(axis, cyl(0.035, 0.035, 6.0, 10), M.foot, 0, 0, 0); add(axis, new T.ConeGeometry(0.1, 0.26, 14), M.foot, 0, 3.12, 0);
    const marks = [-1, -2 / 3, -1 / 3, 0, 1 / 3, 2 / 3, 1].map((part) => {
      const one = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false })); one.scale.set(1.28, 0.4, 1); one.position.set(-0.78, part * 3, 0); one.renderOrder = 12; axis.add(one);
      add(axis, box(0.22, 0.03, 0.03), M.foot, -0.06, part * 3, 0); return { one, part };
    });
    const plates256 = new Map();
    function plateOf(text) {   // a number on a small dark plate
      if (!plates256.has(text)) plates256.set(text, kit.canvasTexture(256, 80, (g, w, h) => { g.font = '700 46px Georgia, serif'; const wide = g.measureText(text).width + 34; g.fillStyle = 'rgba(28,32,46,0.82)'; g.fillRect(w - wide, 8, wide, h - 16); g.fillStyle = '#f3eedf'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(text, w - 17, h / 2 + 2); }));
      return plates256.get(text);
    }

    // the surface in space, and the edges of the box it is drawn in
    const MOST = 90000, surfPos = new Float32Array(MOST * 3), surfNor = new Float32Array(MOST * 3), surfGeo = new T.BufferGeometry();
    surfGeo.setAttribute('position', new T.BufferAttribute(surfPos, 3)); surfGeo.setAttribute('normal', new T.BufferAttribute(surfNor, 3)); surfGeo.setDrawRange(0, 0);
    const goldDeep = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide, transparent: true }), goldSkin = new T.MeshStandardMaterial({ color: 0xe0a326, roughness: 0.6, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false, depthFunc: T.LessEqualDepth });
    const space = new T.Group(); rig.add(space);
    const twin = (geo) => { const g = new T.Group(); [goldDeep, goldSkin].forEach((m, i) => { const one = new T.Mesh(geo, m); one.renderOrder = 3 + i; one.frustumCulled = false; g.add(one); }); space.add(g); return g; };
    const surface = twin(surfGeo); surface.position.set(X(0), H, Z(0)); surface.scale.setScalar(0.1);
    const wall = twin(new T.PlaneGeometry((PZ1 - PZ0) / 10, 5).rotateY(Math.PI / 2));   // between the plates: a sheet of the plates' own size
    const others = Array.from({ length: 40 }, () => { const one = new T.Mesh(wall.children[0].geometry, new T.MeshBasicMaterial({ color: 0x5c6680, transparent: true, opacity: 0.13, side: T.DoubleSide, depthWrite: false })); one.renderOrder = 2; space.add(one); return one; });
    const frameLines = new T.LineSegments(new T.EdgesGeometry(box(10, 6, 6)), new T.LineBasicMaterial({ color: 0x6b7388, transparent: true, opacity: 0.45 })); frameLines.position.y = H; space.add(frameLines);

    // the balls
    const signs = [1, -1, 0].map((s) => kit.canvasTexture(128, 128, (g) => { g.fillStyle = '#fff'; if (!s) { g.font = '700 92px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 68); return; } g.fillRect(30, 56, 68, 16); if (s > 0) g.fillRect(56, 30, 16, 68); }));
    const balls = IDS.map(() => {
      const g = new T.Group(); rig.add(g); g.position.y = H;
      const ball = add(g, new T.SphereGeometry(R / 10, 32, 20), M.red, 0, 0, 0);
      const sign = new T.Sprite(new T.SpriteMaterial({ map: signs[0], depthTest: false })); sign.scale.set(0.42, 0.42, 1); sign.renderOrder = 11; g.add(sign);
      return { g, ball, sign };
    });
    // the probe: a ring with a pin at its middle, lying on the sheet
    const pinG = new T.Group(); pinG.position.y = H; rig.add(pinG);
    const ring = add(pinG, new T.TorusGeometry(0.15, 0.026, 10, 32), M.probe, 0, 0.03, 0); ring.rotation.x = Math.PI / 2;
    add(pinG, cyl(0.04, 0.04, 0.06, 12), M.probe, 0, 0.03, 0); for (const a of [0, Math.PI / 2]) add(pinG, box(0.27, 0.02, 0.02), M.probe, 0, 0.03, 0).rotation.y = a;
    const post = add(rig, cyl(0.028, 0.028, 1, 10), new T.MeshBasicMaterial({ color: 0x9a6200, depthTest: false, transparent: true }), 0, 0, 0, false, false); post.renderOrder = 9;   // from the probe to the graph
    const bead = add(rig, new T.SphereGeometry(0.075, 14, 10), new T.MeshBasicMaterial({ color: 0x9a6200, depthTest: false, transparent: true }), 0, 0, 0, false, false); bead.renderOrder = 9;

    // the charge q: a small ball where the probe is; and the flag P where it set out
    const qG = new T.Group(); rig.add(qG); add(qG, new T.SphereGeometry(0.13, 24, 16), M.red, 0, 0.06, 0);
    const qSign = new T.Sprite(new T.SpriteMaterial({ map: signs[0], depthTest: false })); qSign.scale.set(0.24, 0.24, 1); qSign.position.y = 0.06; qSign.renderOrder = 11; qG.add(qSign);
    const flagG = new T.Group(), over9 = (color) => new T.MeshBasicMaterial({ color, depthTest: false, transparent: true, side: T.DoubleSide }); rig.add(flagG);
    add(flagG, cyl(0.018, 0.018, 0.85, 8), over9(0x3a4058), 0, 0.425, 0, false, false).renderOrder = 8;
    const cloth = new T.BufferGeometry(); cloth.setAttribute('position', new T.Float32BufferAttribute([0, 0.85, 0, 0, 0.5, 0, 0.42, 0.675, 0], 3)); add(flagG, cloth, over9(0x2f8a5f), 0, 0, 0, false, false).renderOrder = 8;

    // the metal plates
    const metals = new T.Group(), faces = []; rig.add(metals);
    [[PA, -1, M.red], [PB, 1, M.blue]].forEach(([x, side, paint]) => {
      add(metals, box(0.16, 5, (PZ1 - PZ0) / 10), M.metal, X(x) + side * 0.12, H, 0); add(metals, box(0.04, 5, (PZ1 - PZ0) / 10), paint, X(x) + side * 0.02, H, 0); faces.push(metals.children.at(-1));
      add(metals, box(0.5, 0.12, 0.5), M.foot, X(x) + side * 0.28, H - 0.06, 2.2); add(metals, box(0.5, 0.12, 0.5), M.foot, X(x) + side * 0.28, H - 0.06, -2.2);
    });

    // ====================================== lines and arrows of the field ======================================
    const m4 = new T.Matrix4(), turn = new T.Quaternion(), size = new T.Vector3(), where = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
    let counts = null;   // how many lines each charge has, when they are as they should be
    const trace = { path: null, s: 0 };   // the line drawn from the probe: { on, back }, and how far it has come (cm)
    const inside = ([x, z]) => x >= 0 && x <= WIDE && z >= 0 && z <= DEEP;
    const edge = (p, q) => {   // where the step from p (on the sheet) to q (off it) leaves the sheet
      let t = 1; for (const [k, hi] of [[0, WIDE], [1, DEEP]]) { const d = q[k] - p[k]; if (q[k] < 0) t = Math.min(t, -p[k] / d); if (q[k] > hi) t = Math.min(t, (hi - p[k]) / d); }
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    };
    const headGeo = new T.BufferGeometry(); headGeo.setAttribute('position', new T.Float32BufferAttribute([-0.1, 0, -0.085, 0.13, 0, 0, -0.1, 0, 0.085], 3));
    // lines on the sheet as thin bands, with heads that show the way of the field: one half way along, or one every `every` cm
    function makeLines(color, half, order, most, every) {
      const RIB = most, ribPos = new Float32Array(RIB * 3), ribIdx = new Uint32Array(RIB * 3), ribGeo = new T.BufferGeometry(), group = new T.Group();
      const ribbonMat = new T.MeshBasicMaterial({ color, side: T.DoubleSide, transparent: true, depthWrite: false });
      ribGeo.setAttribute('position', new T.BufferAttribute(ribPos, 3)); ribGeo.setIndex(new T.BufferAttribute(ribIdx, 1));
      const band = new T.Mesh(ribGeo, ribbonMat), heads = new T.InstancedMesh(headGeo, ribbonMat, 260);
      for (const one of [band, heads]) { one.renderOrder = order; one.frustumCulled = false; group.add(one); } heads.position.y = 0.005;
      group.position.y = H + 0.015 + (order - 6) * 0.004; rig.add(group);
      // through: the lines lie on the sheet, so a graph standing on it would hide those round a (+) charge only: they are then seen through it, all alike
      return { group, draw, through(on, plain = 1) { ribbonMat.depthTest = !on; ribbonMat.opacity = on ? 0.55 : plain; } };
      function draw(lines) {
        let n = 0, idx = 0, tips = 0;
        const lay = (pts) => {
          if (pts.length < 2 || n + pts.length * 2 > RIB) return;
          let long = 0; const far = [0];
          for (let i = 0; i < pts.length; i++) {
            const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1;
            if (i) { long += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); far.push(long); }
            const x = X(pts[i][0]), z = Z(pts[i][1]), ox = -dz / d * half, oz = dx / d * half;
            ribPos.set([x - ox, 0, z - oz, x + ox, 0, z + oz], n * 3);
            if (i) { ribIdx.set([n - 2, n - 1, n, n, n - 1, n + 1], idx); idx += 6; }
            n += 2;
          }
          if (long < 4 || tips >= 260) return;
          for (let mid = every || long * 0.5; mid < long && tips < 260; mid += every || long) {
            const i = Math.max(1, far.findIndex((s) => s >= mid)), a = pts[i - 1], b = pts[i];
            heads.setMatrixAt(tips++, m4.compose(where.set(X(b[0]), 0, Z(b[1])), turn.setFromAxisAngle(UP, Math.atan2(-(b[1] - a[1]), b[0] - a[0])), size.setScalar(1)));
          }
        };
        for (const path of lines) {   // (a line that leaves the sheet and comes back is drawn in pieces)
          let piece = [];
          path.forEach((p, i) => {
            if (inside(p)) { if (!piece.length && i) piece.push(edge(p, path[i - 1])); piece.push(p); }
            else if (piece.length) { piece.push(edge(path[i - 1], p)); lay(piece); piece = []; }
          });
          lay(piece);
        }
        ribGeo.setDrawRange(0, idx); ribGeo.attributes.position.needsUpdate = true; ribGeo.index.needsUpdate = true;
        heads.count = tips; heads.instanceMatrix.needsUpdate = true;
      }
    }
    const flatLines = makeLines(INK.field, 0.021, 6, 60000), traced = makeLines(INK.total, 0.034, 8, 6000, 6); traced.group.visible = false;
    const trod = makeLines(TROD, 0.028, 8, 6000, 7), trodOld = makeLines(TROD, 0.02, 7, 6000, 7);   // the way q has come, and the way before that
    const evenLines = () => { const n = Math.round(vals().uniform / 25); return Array.from({ length: n }, (_, k) => { const z = PZ0 + (k + 0.5) * (PZ1 - PZ0) / n; const line = [[PA, z], [(PA + PB) / 2, z], [PB, z]]; return pull() > 0 ? line : line.reverse(); }); };

    // Lines in space: bands that always face the camera, paler farther away, with a small cone half way along each.
    const BAND = 90000, bandPos = new Float32Array(BAND * 3), bandWay = new Float32Array(BAND * 3), bandSide = new Float32Array(BAND), bandIdx = new Uint32Array(BAND * 3), bandGeo = new T.BufferGeometry();
    bandGeo.setAttribute('position', new T.BufferAttribute(bandPos, 3)); bandGeo.setAttribute('way', new T.BufferAttribute(bandWay, 3)); bandGeo.setAttribute('side', new T.BufferAttribute(bandSide, 1)); bandGeo.setIndex(new T.BufferAttribute(bandIdx, 1));
    const bands = new T.Mesh(bandGeo, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uMid: { value: 15 }, uHalf: { value: 0.016 } },
      vertexShader: 'attribute vec3 way; attribute float side; uniform float uMid, uHalf; varying float vFar; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 t = normalMatrix * way, o = cross(t, normalize(p.xyz)); float m = length(o); p.xyz += (m > 1e-4 ? o / m : vec3(1.0, 0.0, 0.0)) * side * uHalf; vFar = clamp((-p.z - uMid + 4.5) / 9.0, 0.0, 1.0); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying float vFar; void main() { gl_FragColor = vec4(mix(vec3(0.10, 0.17, 0.36), vec3(0.50, 0.56, 0.70), vFar), 1.0); }' }));
    const spaceGroup = new T.Group(); spaceGroup.position.y = H; rig.add(spaceGroup); bands.frustumCulled = false; spaceGroup.add(bands);
    const cones = new T.InstancedMesh(new T.ConeGeometry(0.055, 0.19, 8), mat(INK.field), 800); cones.frustumCulled = false; spaceGroup.add(cones);
    const inBox = (p) => p[0] >= 0 && p[0] <= WIDE && p[2] >= 0 && p[2] <= DEEP && Math.abs(p[1]) <= TALL;
    function drawSpace(lines, whole) {   // whole: a lone charge, whose lines are cut only at the bench
      let n = 0, idx = 0, tips = 0; const u = new T.Vector3(), q = new T.Vector3(), ok = whole ? (p) => p[1] >= -TALL : inBox;
      const cut = (a, b) => { let lo = 0, hi = 1; const at = (t) => a.map((x, i) => x + (b[i] - x) * t); for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (ok(at(m))) lo = m; else hi = m; } return at(lo); };   // (a: inside, b: outside)
      const lay = (pts) => {
        if (pts.length < 2 || n + pts.length * 2 > BAND) return;
        const far = [0];
        pts.forEach((p, i) => {
          const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
          if (i) far.push(far[i - 1] + Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]));
          for (const side of [-1, 1]) { const o = n * 3; bandPos[o] = X(p[0]); bandPos[o + 1] = p[1] / 10; bandPos[o + 2] = Z(p[2]); bandWay[o] = u.x; bandWay[o + 1] = u.y; bandWay[o + 2] = u.z; bandSide[n++] = side; }
          if (i) { bandIdx.set([n - 4, n - 3, n - 2, n - 2, n - 3, n - 1], idx); idx += 6; }
        });
        const long = far[far.length - 1]; if (long < 5 || tips >= 800) return;
        const tipAt = !whole ? long / 2 : charge(0) > 0 ? long - 2.5 : 2.5;   // (a lone charge: near the far end, outside the sphere)
        const i = Math.max(1, far.findIndex((s) => s >= tipAt)), a = pts[i - 1], b = pts[i], t = (tipAt - far[i - 1]) / (far[i] - far[i - 1] || 1);
        u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
        cones.setMatrixAt(tips++, m4.compose(q.set(X(a[0] + (b[0] - a[0]) * t), (a[1] + (b[1] - a[1]) * t) / 10, Z(a[2] + (b[2] - a[2]) * t)), turn.setFromUnitVectors(UP, u), size.setScalar(1)));
      };
      for (const path of lines) {
        let piece = [];
        path.forEach((p, i) => {
          if (ok(p)) { if (!piece.length && i) piece.push(cut(p, path[i - 1])); piece.push(p); }
          else if (piece.length) { piece.push(cut(path[i - 1], p)); lay(piece); piece = []; }
        });
        lay(piece);
      }
      bandGeo.setDrawRange(0, idx); for (const k of ['position', 'way', 'side']) bandGeo.attributes[k].needsUpdate = true; bandGeo.index.needsUpdate = true;
      cones.count = tips; cones.instanceMatrix.needsUpdate = true;
    }

    // The sphere round A: where each line passes through it there is a dot, and one piece of PATCH cm² is marked.
    const ballG = new T.Group(); ballG.position.y = H; rig.add(ballG);
    const skin = add(ballG, new T.SphereGeometry(1, 64, 40), new T.MeshStandardMaterial({ color: 0x9fc4e8, roughness: 0.5, transparent: true, opacity: 0.2, depthWrite: false }), 0, 0, 0, false, false); skin.renderOrder = 4;
    const patch = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0xe0a326, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false })); patch.renderOrder = 5; ballG.add(patch);
    const OUT = new T.Vector3(0.3, 0.72, 0.62).normalize(); patch.quaternion.setFromUnitVectors(UP, OUT);
    const rim = add(ballG, new T.TorusGeometry(1, 0.012, 8, 96), new T.MeshBasicMaterial({ color: 0x35507e }), 0, 0, 0, false, false); rim.rotation.x = Math.PI / 2;
    const knob = add(ballG, new T.SphereGeometry(0.13, 18, 12), M.foot, 0, 0, 0);
    const dots = new T.InstancedMesh(new T.SphereGeometry(0.05, 10, 8), new T.MeshBasicMaterial({ color: 0x9a6200 }), 800); dots.frustumCulled = false; ballG.add(dots);
    const perNow = () => (alone(vals()) ? Number(vals().perBall.slice(1)) : 24);
    const areaOf = (r) => 2 * TAU * r * r, crossing = () => perNow() * Math.abs(charge(0));
    function drawBall(r, withDots) {
      const k = r / 10, n = crossing(), edgeAt = 1 - PATCH / (TAU * r * r);
      skin.scale.setScalar(k); rim.scale.setScalar(k); knob.position.set(k, 0, 0);
      patch.geometry.dispose(); patch.geometry = new T.SphereGeometry(k * 1.004, 32, 8, 0, TAU, 0, Math.acos(edgeAt));
      round(n).forEach(([x, y, z], i) => dots.setMatrixAt(i, m4.makeTranslation(x * k, y * k, z * k)));
      dots.visible = withDots; dots.count = n; dots.instanceMatrix.needsUpdate = true;
    }

    // 심화: the closed sphere, red where the field points out of it and blue where into it, the deeper the stronger
    const gaussG = new T.Group(); gaussG.position.y = H; rig.add(gaussG);
    const shell = add(gaussG, new T.SphereGeometry(1, 64, 40), new T.ShaderMaterial({ uniforms: { uQ: common.uQ, uMid: { value: new T.Vector2() }, uR: { value: 15 } }, transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vN; void main() { vN = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uQ[3]; uniform vec2 uMid; uniform float uR; varying vec3 vN;
        void main() {
          vec3 n = normalize(vN), p = vec3(uMid.x, 0.0, uMid.y) + n * uR; float e = 0.0;
          for (int i = 0; i < 3; i++) { vec3 d = p - vec3(uQ[i].x, 0.0, uQ[i].y); float r = max(0.5, length(d)); e += ${PE.toFixed(1)} * uQ[i].z * dot(d, n) / (r * r * r); }
          float t = abs(e) / (abs(e) + 150.0); gl_FragColor = vec4(mix(vec3(0.93, 0.94, 0.96), e > 0.0 ? vec3(0.83, 0.24, 0.18) : vec3(0.17, 0.35, 0.80), t), 0.16 + 0.5 * t);
        }` }), 0, 0, 0, false, false); shell.renderOrder = 5;
    const hoop = add(gaussG, new T.TorusGeometry(1, 0.012, 8, 96), new T.MeshBasicMaterial({ color: 0x35507e }), 0, 0, 0, false, false); hoop.rotation.x = Math.PI / 2;
    const knobR = add(gaussG, new T.SphereGeometry(0.13, 18, 12), M.foot, 0, 0, 0), knobM = add(gaussG, box(0.22, 0.22, 0.22), M.foot, 0, 0, 0);   // right: how large; left: where
    let flux = null, fluxFor = '';
    const clear = (q, c, r) => Math.abs(Math.hypot(q[0] - c[0], q[1] - c[1]) - r) >= 3 - 1e-9;   // the ball is wholly within the sphere or wholly out of it
    const allClear = (c, r) => onSheet().every((i) => clear(at[i], c, r)), within = (i) => Math.hypot(at[i][0] - gc[0], at[i][1] - gc[1]) < vals().gaussR;
    const held = () => onSheet().reduce((t, i) => t + (within(i) ? charge(i) : 0), 0), FOUR_PI_K = 2 * TAU * 9;   // (for each nC)
    function drawGauss(ch, r) {
      gaussG.position.set(X(gc[0]), H, Z(gc[1])); shell.scale.setScalar(r / 10); hoop.scale.setScalar(r / 10); knobR.position.x = r / 10; knobM.position.x = -r / 10;
      shell.material.uniforms.uMid.value.set(...gc); shell.material.uniforms.uR.value = r;
      const key = `${gc}|${r}|${ch.map((c) => `${c.q},${c.x},${c.z}`).join('|')}`; if (key === fluxFor) return; fluxFor = key;
      flux = null; if (!allClear(gc, r)) return;
      const { out, into } = fluxOf(ch, ...gc, r), sum = tenth(out + into), inn = tenth(into); flux = { sum, into: inn, out: tenth(sum - inn) };   // (as they are written: out and in add up to the sum)
    }

    // 심화: the ruler for the slope of the potential: its middle at the probe, a handle to turn it by; over the graph, the line between its ends
    const gradG = new T.Group(), overAll = (color, opacity = 1) => new T.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity }); gradG.position.y = H; rig.add(gradG);
    add(gradG, box(REACH / 10, 0.012, 0.016), overAll(RULER, 0.6), REACH / 20, 0.04, 0, false, false).renderOrder = 8;
    const stick = add(gradG, box(1, 0.03, 0.06), overAll(RULER), 0, 0.04, 0, false, false), ends = [1, -1].map((k) => add(gradG, new T.SphereGeometry(0.05, 12, 8), overAll(k > 0 ? 0x0a4f54 : 0x6fc2c6), 0, 0.04, 0, false, false)); stick.renderOrder = 8; ends.forEach((one) => { one.renderOrder = 9; });
    const grip6 = add(gradG, new T.SphereGeometry(0.1, 16, 12), overAll(RULER), REACH / 10, 0.04, 0, false, false); grip6.renderOrder = 9;
    const chord = add(rig, cyl(0.03, 0.03, 1, 10), overAll(RULER), 0, 0, 0, false, false); chord.renderOrder = 9;
    const spanR = () => Number(vals().dr.slice(1));
    function slope(ch) {   // along the ruler: the potentials at its two ends, and the field's part that way
      const [x, z] = probe, half = spanR() / 2, ux = Math.cos(way), uz = Math.sin(way), tips2 = [1, -1].map((k) => [x + k * half * ux, z + k * half * uz]);
      const [a, b] = fieldAt(ch, x, z, e2), ok = tips2.every(([c, d]) => ch.every((o) => Math.hypot(c - o.x, d - o.z) > R)), [V1, V2] = tips2.map(([c, d]) => hundredth(voltAt(ch, c, d)));
      return { tips2, ok, V1, V2, dV: hundredth(V1 - V2), rise: hundredth(V1 - V2) / spanR() * 100, along: a * ux + b * uz };
    }

    // The arrows: one at every 5 cm, its tail there, its length as the field is strong. None where it would be longer than
    // LONG: that part of the sheet is hatched instead (uBlank), never an arrow cut short.
    const LONG = 6, flatGeo = (p) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); return g; };
    const dartMat = new T.MeshBasicMaterial({ color: INK.field, side: T.DoubleSide, transparent: true, depthWrite: false }), TIP = 0.13, DARTS = 21 * 13;
    const shafts = new T.InstancedMesh(flatGeo([0, 0, -0.022, 1, 0, -0.022, 1, 0, 0.022, 0, 0, -0.022, 1, 0, 0.022, 0, 0, 0.022]), dartMat, DARTS), tips = new T.InstancedMesh(flatGeo([0, 0, -0.07, TIP, 0, 0, 0, 0, 0.07]), dartMat, DARTS);
    for (const one of [shafts, tips]) { one.renderOrder = 7; one.frustumCulled = false; one.position.y = H + 0.025; rig.add(one); }
    function drawDarts(ch) {
      const unit = 0.1 / perCm(); let n = 0;
      for (let c = 0; c <= 20; c++) for (let r = 0; r <= 12; r++) {
        const x = c * 5, z = r * 5, [a, b] = fieldAt(ch, x, z, e2), e = Math.hypot(a, b), long = e * unit;
        if (long < 1e-4 || long > LONG / 10 + 1e-9) continue;
        const k = Math.min(1, long / (TIP * 1.15)), body = long - TIP * k, wide = Math.max(0.45, k); turn.setFromAxisAngle(UP, Math.atan2(-b, a));   // (a short one is smaller as a whole, but not too thin to see)
        shafts.setMatrixAt(n, m4.compose(where.set(X(x), 0, Z(z)), turn, size.set(body, 1, wide)));
        tips.setMatrixAt(n++, m4.compose(where.set(X(x) + a / e * body, 0, Z(z) + b / e * body), turn, size.set(k, 1, wide)));
      }
      shafts.count = tips.count = n; shafts.instanceMatrix.needsUpdate = tips.instanceMatrix.needsUpdate = true;
    }
    // at the probe: the field, and the field of each charge
    const total = kit.arrow(INK.total, 0.03); rig.add(total);
    const partOf = INK.of.map((c) => { const one = kit.arrow(c, 0.022); rig.add(one); return one; });
    const aim = new T.Vector3();
    // returns false when the arrow would be longer than 40 cm: it is then not drawn at all
    function setArrow(arrow, on, a, b, aside = 0) {   // aside: moved sideways (scene units), so that arrows along one line do not hide each other
      const e = Math.hypot(a, b), long = e / perCm() / 10; arrow.visible = on && e > 0.05 && long <= 4;
      if (arrow.visible) { arrow.position.set(pinG.position.x - b / e * aside, H + 0.05, pinG.position.z + a / e * aside); arrow.setLength(long); arrow.aim(aim.set(a / e, 0, b / e)); }
      return long <= 4;
    }

    // the other two sides of the parallelogram whose diagonal is the sum: dashes
    const dashMat = new T.MeshBasicMaterial({ color: INK.total, transparent: true, depthTest: false }), dashes = new T.InstancedMesh(new T.BoxGeometry(1, 0.012, 0.028), dashMat, 120); dashes.renderOrder = 9; dashes.frustumCulled = false; rig.add(dashes);
    function drawSides([a, b]) {   // a, b: the two fields
      let n = 0; const k = 1 / perCm() / 10;
      for (const [p, d] of [[a, b], [b, a]]) {
        const long = Math.hypot(d[0], d[1]) * k, pieces = Math.min(60, Math.floor(long / 0.16 + 0.5)); turn.setFromAxisAngle(UP, Math.atan2(-d[1], d[0]));
        for (let i = 0; i < pieces; i++) { const t = (i + 0.5) / pieces; dashes.setMatrixAt(n++, m4.compose(where.set(pinG.position.x + (p[0] + d[0] * t) * k, H + 0.05, pinG.position.z + (p[1] + d[1] * t) * k), turn, size.set(long / pieces * 0.6, 1, 1))); }
      }
      dashes.count = n; dashes.instanceMatrix.needsUpdate = true;
    }
    // how long an arrow stands for how much: 5 cm, in front of the sheet
    const ruler = kit.arrow(INK.field, 0.03); ruler.setLength(0.5); ruler.aim(new T.Vector3(1, 0, 0)); ruler.position.set(-4.6, H, 3.3); rig.add(ruler);
    const forceArrow = kit.arrow(FORCE, 0.03); rig.add(forceArrow); const rulerF = kit.arrow(FORCE, 0.03); rulerF.setLength(0.5); rulerF.aim(new T.Vector3(1, 0, 0)); rulerF.position.set(-0.25, H, 2.78); rig.add(rulerF);
    const four = WAYS.map(([, a, b]) => { const one = kit.arrow(0x4a5068, 0.026); one.setLength(0.9); one.aim(new T.Vector3(a, 0, b)); one.position.set(X(DIRP[0]) + a * 0.12, H + 0.05, Z(DIRP[1]) + b * 0.12); rig.add(one); return one; });
    // the pencil that draws the line from the probe
    const pencil = new T.Group(); rig.add(pencil); add(pencil, new T.ConeGeometry(0.055, 0.16, 12), mat(0xe9cfa0), 0, 0.08, 0).rotation.x = Math.PI; add(pencil, cyl(0.055, 0.055, 0.7, 12), mat(0xd9a52a), 0, 0.51, 0); pencil.rotation.set(0.35, 0, -0.45); pencil.visible = false;

    // ====================================== where things may stand ======================================
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    const roomFor = (i, x, z) => x >= 5 && x <= WIDE - 5 && z >= 5 && z <= DEEP - 5 && onSheet().every((j) => j === i || Math.hypot(x - at[j][0], z - at[j][1]) >= APART - 1e-9);
    const roomProbe = (x, z) => x >= 0 && x <= WIDE && z >= 0 && z <= DEEP && onSheet().every((j) => Math.hypot(x - at[j][0], z - at[j][1]) >= NEAR - 1e-9);
    function nearest(ok, x, z, was) {   // the nearest whole centimetres where it may stand
      const cx = Math.round(clamp(x, 0, WIDE)), cz = Math.round(clamp(z, 0, DEEP)); if (ok(cx, cz)) return [cx, cz];
      let best = was, least = Infinity;
      for (let a = cx - 22; a <= cx + 22; a++) for (let b = cz - 22; b <= cz + 22; b++) { const d = Math.hypot(a - x, b - z); if (d < least && ok(a, b)) { least = d; best = [a, b]; } }
      return best;
    }
    const moveProbe = (x, z) => { if (isPlates(vals())) goTo(tenth(x), tenth(z)); else [probe[0], probe[1]] = nearest(roomProbe, x, z, [...probe]); };
    // between the plates: whole centimetres only once it is let go, so that the way drawn is smooth
    function goTo(x, z) {
      probeP[0] = clamp(x, PA, PB); probeP[1] = clamp(z, PZ0, PZ1); if (!carries(vals())) return;
      const was = trip.path.at(-1); if (Math.hypot(probeP[0] - was[0], probeP[1] - was[1]) < 0.8) return;
      trip.path.push([...probeP]); if (trip.path.length > 1400) trip.path = trip.path.filter((_, i) => i % 2 === 0);
    }
    function setOut(x, z, old = null) { flag.x = x; flag.z = z; probeP[0] = x; probeP[1] = z; trip.path = [[x, z]]; trip.old = old; moved = true; }   // P is here, and q with it
    function settle() {   // a ball newly put on the sheet keeps clear of the others, and the probe of all of them
      for (const i of onSheet()) if (!roomFor(i, ...at[i])) at[i] = nearest((x, z) => roomFor(i, x, z), ...at[i], at[i]);
      if (!roomProbe(...probe)) [probe[0], probe[1]] = nearest(roomProbe, ...probe, [...probe]);
      stale = true; moved = true;
    }

    // ====================================== drawing ======================================
    let gripping = false, surfaceFor = '', stands = 0, cutOn = false, task = false;   // stands: how far the graph of the potential stands up (0~1); cutOn: the panel of its section is open; task: the example's charges are on the sheet
    const sharesOf = (v, ch) => (isEqui(v) && v.partsV ? ch.map((c) => tenth(voltAt([c], ...probe))) : null);
    const voltWord = (shares, whole) => (shares ? fix(shares.reduce((a, b) => a + b, 0), 1) : volts(whole).slice(0, -2));   // the probe's potential as the scene and the table write it (with the shares: the sum of them as written)
    const average = () => fix(crossing() / Math.round(areaOf(vals().radius)) * PATCH, 2);   // (of the area as the table writes it)
    function lay(v, ch) {   // what hangs on the charges
      common.uPlates.value = isPlates(v) ? 1 : 0; common.uE.value = isPlates(v) ? pull() : 0;
      for (let i = 0; i < 3; i++) { const c = ch[i]; common.uQ.value[i].set(c ? c.x : -999, c ? c.z : -999, c ? c.q : 0); }
      counts = null; trace.path = null;
      if (inSpace(v) && v.lines) { const laid = spaceLines(ch, perNow()); if (alone(v)) counts = laid.counts; drawSpace(laid.lines, alone(v)); }
      else if (isQuiz(v) || v.lines || v.linesOver || isDir(v)) { if (isPlates(v)) flatLines.draw(evenLines()); else { const laid = layLines(ch, v.per, gripping ? 72 : 180); if (laid.exact) counts = laid.counts; flatLines.draw(laid.lines); } }
      if (isBall(v)) drawBall(v.radius, v.lines);
      if (isLines(v) && v.arrows) drawDarts(ch);
    }
    function draw() {
      const v = vals(), ch = charges(), [px, pz] = here(), plate = isPlates(v), look = isLines(v) ? 'none' : v.look, secret = isQuiz(v) && !quiz.open, ball3 = isBall(v), closed = isGauss(v), pinned = !isQuiz(v) && !ball3 && !closed;   // pinned: the probe is on the sheet
      if (stale) { stale = false; lay(v, ch); }
      const gold = voltHere(px, pz), field = plate ? [pull(), 0] : [...fieldAt(ch, px, pz, e2)], e = Math.hypot(...field);
      common.uZero.value = zero; common.uGold.value = gold; common.uStep.value = step(); common.uLimit.value = limit(); common.uPx.value = view.renderer.getPixelRatio();
      common.uLevels.value = look === 'none' ? 0 : look === 'relief' ? 2 : 1; common.uBlank.value = isLines(v) && v.arrows ? LONG * perCm() : 0;
      pinG.position.set(X(px), H, Z(pz));
      balls.forEach(({ g, ball, sign }, i) => {
        g.visible = !plate && onSheet().includes(i); if (!g.visible) return;
        const q = charge(i); g.position.set(X(placeOf(i)[0]), H, Z(placeOf(i)[1])); ball.material = secret ? M.hidden : q > 0 ? M.red : M.blue; sign.material.map = signs[secret ? 2 : q > 0 ? 0 : 1];
      });
      const q = carries(v), dirs = isDir(v), known = !dirs || dir.open;
      metals.visible = plate; faces.forEach((one, i) => { one.material = !known ? M.metal : (i === 0) === (pull() > 0) ? M.red : M.blue; }); pinG.visible = pinned && !q;
      qG.visible = q; qG.position.copy(pinG.position); flagG.visible = q || dirs; flagG.position.set(X(dirs ? DIRP[0] : flag.x), H, Z(dirs ? DIRP[1] : flag.z));
      trod.group.visible = q; trodOld.group.visible = q && !!trip.old; if (q) { trod.draw([[...trip.path, probeP]]); if (trip.old) trodOld.draw([trip.old]); }
      forceArrow.visible = rulerF.visible = q; if (q) { qG.children[0].material = qNow() > 0 ? M.red : M.blue; qSign.material.map = signs[qNow() > 0 ? 0 : 1]; forceArrow.setLength(v.q * v.uniform / PER / 10); forceArrow.aim(aim.set(Math.sign(qNow()), 0, 0)); forceArrow.position.set(X(px + aim.x * 1.3), H + 0.06, Z(pz)); }   // (from the ball's edge: 100 nN is 1 cm long, less than the ball)
      four.forEach((one, i) => { one.visible = dirs && (!dir.open || WAYS[i][1] === Math.sign(pull())); }); spaceGroup.visible = inSpace(v) && v.lines; flatLines.group.visible = !spaceGroup.visible && !!(isQuiz(v) || v.lines || v.linesOver || (dirs && dir.open));
      gaussG.visible = closed; if (closed) drawGauss(ch, v.gaussR);
      ballG.visible = ball3; if (ball3) ballG.position.set(X(at[0][0]), H, Z(at[0][1])); bands.material.uniforms.uMid.value = view.camera.position.distanceTo(where.set(X(at[0][0]), H, Z(at[0][1]))); shafts.visible = tips.visible = isLines(v) && v.arrows;

      // the graph of the potential
      const ease = stands * stands * (3 - 2 * stands); common.uTall.value = ease; relief.visible = look !== 'none' && (look === 'relief' || stands > 0); axis.visible = look === 'relief'; flatLines.through(relief.visible); traced.through(relief.visible); trod.through(relief.visible); trodOld.through(relief.visible, 0.4);
      const grad = hasGrad(v) ? slope(ch) : null; gradG.visible = !!grad; chord.visible = !!grad && grad.ok && look === 'relief' && grad.tips2.every((_, i) => Math.abs([grad.V1, grad.V2][i]) <= limit());
      if (grad) {
        const half = spanR() / 20; gradG.position.set(X(px), H, Z(pz)); gradG.rotation.y = -way; stick.scale.x = 2 * half; ends[0].position.x = half; ends[1].position.x = -half;
        if (chord.visible) { const k = 3 / limit() * ease, [p1, p2] = grad.tips2.map(([x, z], i) => new T.Vector3(X(x), H + [grad.V1, grad.V2][i] * k, Z(z))), d = p1.clone().sub(p2), long = d.length(); chord.position.copy(p1).add(p2).multiplyScalar(0.5); chord.scale.y = long; chord.quaternion.setFromUnitVectors(UP, d.divideScalar(long)); }
      }
      const cut = cutOn ? sectionOf() : null; if (cut) common.uCut.value.set(at[0][0], at[0][1], -cut.uz, cut.ux); else common.uCut.value.set(0, 0, 0, 0);
      const high = gold / limit() * 3 * ease, off = Math.abs(gold) > limit();
      post.visible = bead.visible = look === 'relief';
      if (post.visible) {
        const to = clamp(high, -3, 3); post.scale.y = Math.max(0.001, Math.abs(to)); post.position.set(X(px), H + to / 2, Z(pz)); bead.position.set(X(px), H + to, Z(pz)); bead.visible = !off;
        for (const { one, part } of marks) { const map = plateOf(minus(comma(limit() * part))); if (one.material.map !== map) { one.material.map = map; one.material.needsUpdate = true; } }
      }
      // the surface
      space.visible = look === 'space'; surface.visible = !plate; wall.visible = plate; frameLines.visible = !plate;
      if (space.visible && !plate) {
        const rough = gripping || flow.isPlaying();   // (a wider grid while it moves)
        const key = `${gold.toFixed(3)}|${ch.map((c) => `${c.q},${c.x},${c.z}`).join('|')}|${rough}`;
        if (key !== surfaceFor) { surfaceFor = key; surfGeo.setDrawRange(0, layer(ch, gold, rough ? 4 : 2.5, surfPos, surfNor)); surfGeo.attributes.position.needsUpdate = surfGeo.attributes.normal.needsUpdate = true; }
      }
      if (space.visible) {
        wall.position.set(X(px), H, 0); const gap = step() / v.uniform * 100, first = Math.floor((PA - zero) / gap + 1e-6) + 1;   // (cm between the planes; they stand at whole steps from 0 V)
        others.forEach((one, k) => { const x = zero + (first + k) * gap; one.visible = plate && x < PB - 0.01; one.position.set(X(x), H, 0); });
      }
      // the arrows at the probe
      let fits = setArrow(total, isLines(v) && pinned, ...field);
      const owns = onSheet().map((i, k) => fieldAt([ch[k] || { q: 0, x: 0, z: 0 }], px, pz, [0, 0])), sides = []; partOf.forEach((arrow) => { arrow.visible = false; });
      if (isLines(v) && pinned && v.parts) onSheet().forEach((i, k) => {
        const [a, b] = owns[k], m = Math.hypot(a, b) || 1, along = ([c, d]) => { const n = Math.hypot(c, d); return n > 0.05 && Math.abs(a * d - b * c) / m / n < 0.06; };
        const beside = (along(field) && e > 0.05 ? 1 : 0) + owns.slice(0, k).filter(along).length, flip = a < -1e-9 || (Math.abs(a) < 1e-9 && b < 0) ? -1 : 1;   // (always to the same side of the sheet)
        sides.push(beside); if (!setArrow(partOf[i], true, a, b, beside * 0.11 * flip)) fits = false;
      });
      dashes.visible = isLines(v) && pinned && v.parts && v.para && ch.length === 2 && fits && !sides.some(Boolean) && e > 0.05; if (dashes.visible) drawSides(owns);
      ruler.visible = isLines(v) && pinned;
      // the line drawn from the probe
      // with the model's lines over the equipotentials: the one through the probe
      const own = isEqui(v) && v.linesOver;
      traced.group.visible = (!!trace.path && isLines(v) && pinned) || own; pencil.visible = traced.group.visible && !own && trace.s < trace.long;
      if (own) { const [on, back] = through(ch, px, pz); traced.draw([[...back].reverse().concat(on.slice(1))]); }
      else if (traced.group.visible) {
        const [on, back] = trace.path, part = (pts, s) => { const out = [pts[0]]; let gone = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (gone + d > s) { const t = (s - gone) / d; out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]); return out; } gone += d; out.push(pts[i]); } return out; };
        const first = part(on, trace.s), second = trace.s > trace.longOn ? part(back, trace.s - trace.longOn) : null;
        traced.draw([first, ...(second ? [[...second].reverse()] : [])]);
        const end = (second || first).at(-1); pencil.position.set(X(end[0]), H + 0.03, Z(end[1]));
      }

      // ---------- names and values ----------
      const shares = sharesOf(v, ch), atProbe = voltWord(shares, gold);
      for (const one of Object.values(L)) if (one !== L.tip) one.l.show(false);
      if (plate) {
        [[L.pa, 'A', PA, -0.1], [L.pb, 'B', PB, 0.1]].forEach(([one, n, x, aside], i) => name(one, true, new T.Vector3(X(x) + aside, H + 2.5, 0), known ? `${n} (${(i === 0) === (pull() > 0) ? '+' : '−'}) ${fix(plateVolt(x), 0)} V` : n));
        name(L.flag, flagG.visible, new T.Vector3(flagG.position.x + 0.1, H + 0.85, flagG.position.z), dirs ? 'P' : `P ${fix(plateVolt(flag.x), 1)} V`);
        WAYS.forEach(([id, a, b], i) => name(L[`w${id}`], four[i].visible, new T.Vector3(X(DIRP[0]) + a * 1.25, H, Z(DIRP[1]) + b * 1.25), id));
      }
      else for (const i of onSheet()) name(L[IDS[i]], true, new T.Vector3(X(placeOf(i)[0]), H + 0.28, Z(placeOf(i)[1])), secret ? NAMES[i] : `${NAMES[i]} ${charge(i) > 0 ? '+' : '−'}${Math.abs(charge(i))} nC${closed && flux ? (within(i) ? ' · 안' : ' · 밖') : ''}`);
      name(L.gR, closed, new T.Vector3(X(gc[0]) + v.gaussR / 10, H + 0.16, Z(gc[1])), `${it('r')} = ${v.gaussR} cm`);
      name(L.gM, closed && !!flow.hint('x'), new T.Vector3(X(gc[0]) - v.gaussR / 10, H + 0.16, Z(gc[1])), '끌어 옮기기');
      name(L.turn, !!grad && !!flow.hint('x'), new T.Vector3(X(px + REACH * Math.cos(way)), H + 0.1, Z(pz + REACH * Math.sin(way))), '끌어 돌리기');
      name(L.ruler, ruler.visible || q, q ? new T.Vector3(0, H - 0.1, 2.85) : new T.Vector3(-4.35, H - 0.1, 3.3), q ? `${5 * PER} nN` : `${comma(5 * perCm())} N/C`);
      name(L.rim, ball3, new T.Vector3(X(at[0][0]) + v.radius / 10, H + 0.16, Z(at[0][1])), `${it('r')} = ${v.radius} cm${flow.hint('끌어 바꾸기')}`);
      name(L.patch, ball3, where.copy(OUT).multiplyScalar(v.radius / 10).add(ballG.position), `넓이 ${PATCH} cm²`);
      // the probe's name stands beyond the arrows that point up the screen
      const rise = new T.Vector3(0, 1, 0).applyQuaternion(view.camera.quaternion).setY(0), over = isLines(v) && pinned ? Math.max(0, ...[field, ...(v.parts ? owns : [])].map(([a, b]) => Math.hypot(a, b) / perCm() > 40 ? 0 : (a * rise.x + b * rise.z) / perCm() / 10 / Math.max(0.05, rise.length()))) : 0;
      if (over > 0) rise.normalize().multiplyScalar(over); else rise.set(0, 0, 0);
      name(L.probe, pinned, look === 'relief' ? new T.Vector3(X(px), H + Math.max(0.2, clamp(high, -3, 3) + 0.1), Z(pz)) : new T.Vector3(X(px) + rise.x, H + 0.15, Z(pz) + rise.z), look === 'none' ? `탐침${flow.hint('끌어 옮기기')}` : plate ? `${q ? it('q') : '탐침'} ${fix(gold, 1)} V${q && walk.path ? ' · 옮기는 중' : ''}` : `탐침 ${atProbe} V`);
      if (look === 'relief') name(L.axis, true, new T.Vector3(-5.1, H + 3.3, -3.1), `전위 ${it('V')} (V)`);
      ctx.key(isLines(v) && pinned ? [{ color: INK.total, name: '탐침 자리의 전기장', edge: '#f3eedf' }, ...(v.parts ? onSheet().map((i) => ({ color: INK.of[i], name: `${NAMES[i]}가 만드는 전기장`, edge: '#f3eedf' })) : [])] : q ? [{ color: FORCE, name: `${it('q')}가 받는 전기력`, edge: '#f3eedf' }, { color: TROD, name: '지나간 길', edge: '#f3eedf' }] : []);
      const out = [];
      const brief = cut && tall();   // (an upright phone with the graph open: the probe's name and the graph give its potential, the room is for the scene)
      if (isQuiz(v)) out.push(quiz.open ? `A ${charge(0) > 0 ? '+' : '−'}${Math.abs(charge(0))} nC, B ${charge(1) > 0 ? '+' : '−'}${Math.abs(charge(1))} nC` : '전기력선만 보고 A와 B의 종류,<br>전하량의 크기가 큰 쪽을 맞혀 보세요', ...(quiz.word ? [`<span style="color: ${GOLD}">${quiz.word}</span>`] : []));
      else if (ball3 && v.numbers) out.push(`구면의 반지름 ${it('r')} ${v.radius} cm`, `구면에서의 전기장 ${it('E')} ${strength(PE * Math.abs(charge(0)) / v.radius ** 2)}`, ...(v.lines ? [`구면을 지나는 선 모두 ${crossing()}개`, `${PATCH} cm²마다 평균 ${average()}개`] : []));
      else if (closed && v.numbers) {
        const inner = held(), unit = 'N·m²/C', sgn = (x) => (x > 0 ? '+' : '') + (x ? minus(String(x)) : '0');
        out.push(`구면 안쪽 전하량의 합 ${sgn(inner)} nC`);
        if (flux) out.push(`<span style="color: ${WARM}">나가는 선속</span> ${signed1(flux.out)} ${unit}`, `<span style="color: ${COOL}">들어오는 선속</span> ${signed1(flux.into)} ${unit}`, `선속의 합 <b>${signed1(flux.sum)}</b> ${unit}`, `4π${it('k')} × (안쪽 전하량의 합)<br>= 113.1 × ${inner < 0 ? `(${sgn(inner)})` : inner} = <b>${signed1(FOUR_PI_K * inner)}</b> ${unit}`, `(4π${it('k')} × 1 nC = 113.1 ${unit})`);
        else out.push(`<span style="color: ${GOLD}">전하가 구면에 너무 가깝습니다.<br>구면을 옮기거나 반지름을 바꿔 주세요</span>`);
      } else if (dirs) out.push('탐침을 옮겨 전위를 읽고,<br>P에서 전기장의 방향을 맞혀 보세요', ...(dir.word ? [`<span style="color: ${GOLD}">${dir.word}</span>`] : []));
      else if (v.numbers) {
        if (look !== 'none') out.push(...(brief || grad ? [] : [`<span style="color: ${GOLD}">금색: ${q ? `${it('q')}가 있는 곳과` : '탐침 자리와'} 전위가 같은 ${look === 'space' ? '면' : '선'}</span>`]), ...(own && !grad ? [`<span style="color: ${PURPLE}">보라색: 탐침을 지나는 전기력선</span>`] : []), ...(cut ? [`<span style="color: ${GREEN}">초록색: 그래프로 그린 직선</span>`] : []), ...(brief ? [] : [`${q ? `${it('q')}가 있는 곳의` : '탐침 자리의'} 전위 ${it('V')} ${plate ? `${fix(gold, 1)} V` : `${atProbe} V`}`]));
        if (shares && !brief && grad) out.push(`전하별 전위 ${onSheet().map((i, k) => `${NAMES[i]} ${signed1(shares[k])}`).join(', ')} V`);   // (room for the slope)
        else if (shares && !brief) onSheet().forEach((i, k) => out.push(`${NAMES[i]}가 만드는 전위 ${signed1(shares[k])} V (${it('r')} = ${fix(Math.hypot(px - ch[k].x, pz - ch[k].z), 1)} cm)`));
        if (!brief && !q && !grad) out.push(`탐침 자리의 전기장 ${it('E')} ${strength(e)}`);
        if (grad && !brief) {
          out.push(`<span style="color: ${TEAL}">청록색: 전위 기울기를 재는 자</span>`);
          if (grad.ok) out.push(`Δ${it('V')} = (손잡이 쪽 끝의 전위) − (반대쪽 끝의 전위)<br>= ${fix(grad.V1, 2)} − ${grad.V2 < 0 ? `(${fix(grad.V2, 2)})` : fix(grad.V2, 2)} = ${fix(grad.dV, 2)} V`, `전위 기울기 Δ${it('V')}/Δ${it('r')} = <b>${whole(grad.rise)} V/m</b>`, `자 방향의 전기장 <b>${whole(grad.along)} N/C</b>`); else out.push('자의 끝이 전하에 닿아 계산하지 않습니다');
        }
        if (isLines(v) && v.parts && !plate) for (const [k, i] of onSheet().entries()) out.push(`${NAMES[i]}가 만드는 전기장 ${strength(Math.hypot(...fieldAt([ch[k]], px, pz, e2)))}`);
        if (plate) out.push(`두 판의 전위차 Δ${it('V')} = ${it('Ed')} = ${v.uniform} × 0.40 = ${fix(v.uniform * 0.4, 0)} V`);
        if (q) { const VP = tenth(plateVolt(flag.x)), V = tenth(gold); out.push(`${qNow() > 0 ? `전기력 ${it('F')} = ${it('qE')}` : `전기력의 크기 ${it('F')} = |${it('q')}|${it('E')}`} = ${comma(v.q * v.uniform)} nN`, `지나간 길 ${fix(tripLong(), 1)} cm`, `전기력이 한 일 ${it('W')} = ${it('q')}(${it('V')}<sub>P</sub> − ${it('V')})<br>= ${qNow() > 0 ? v.q : `(−${v.q})`} × ${V < 0 ? '{' : '('}${fix(VP, 1)} − ${paren(V)}${V < 0 ? '}' : ')'} = <b>${signed1(work())} nJ</b>`); }
        if (counts && ch.length < 3 && v.lines && isLines(v)) out.push(`전기력선 ${onSheet().map((i, k) => `${NAMES[i]} ${counts[k]}개`).join(', ')}`);
        if (isLines(v) && v.arrows) out.push(`빗금: ${comma(LONG * perCm())} N/C보다 세어 화살표를 그리지 않은 곳`);
        if (!fits) out.push('탐침의 화살표가 너무 길어 그리지 않았습니다.<br>"화살표의 길이"를 바꿔 보세요');
        if ((look === 'relief' || cut) && off) out.push('탐침 자리의 전위가 그래프의 눈금을 벗어났습니다');
      }
      if (isLines(v) && task && !isQuiz(v)) out.push(`<span style="color: ${GOLD}">${e < 0.05 ? '찾았습니다. 탐침 자리의 전기장이 0입니다' : 'B의 전하를 바꾸어 탐침 자리의 전기장을<br>0으로 만들어 보세요'}</span>`);
      if (out.length) {
        L.list.l.show(true); L.list.l.write(out.join('<br>'));
        const lift = new T.Vector3(0, H, 0), r = flow.panelBox(), el = L.list.l.el, bx = view.renderer.domElement.getBoundingClientRect();
        if (r && tall()) S.onScreen(L.list, (bx.width - el.offsetWidth) / 2, r.top - bx.top - 8 - el.offsetHeight, lift);
        else if (tall()) overPremise(L.list, 8, lift); else pin(L.list, 16, 10, lift);
      }
      flow.underPanel();
    }

    // ====================================== the section: the potential along the line through A and B ======================================
    function sectionOf() {   // from A (0) toward B, as far as the sheet goes; without B: straight across the sheet
      const [x, z] = at[0], dx = vals().second ? at[1][0] - x : 1, dz = vals().second ? at[1][1] - z : 0, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d; let s0 = -Infinity, s1 = Infinity;
      for (const [p, u, hi] of [[x, ux, WIDE], [z, uz, DEEP]]) if (Math.abs(u) > 1e-9) { const a = -p / u, b = (hi - p) / u; s0 = Math.max(s0, Math.min(a, b)); s1 = Math.min(s1, Math.max(a, b)); }
      return { x, z, ux, uz, s0, s1, far: vals().second ? d : 0 };
    }
    const sectionKey = () => `${charges().map((c) => `${c.q},${c.x},${c.z}`).join('|')}:${probe.map((x) => x.toFixed(1))}:${limit()}:${vals().second}`;
    // of(x, z): what is drawn upward; returns where things are on the paper, and how far along the line the probe is (null: not on it)
    function paintSection(gr, w, h, size, { low, up, yName, color, of, marksLow, read }) {
      const c = sectionOf(), on = axes(gr, w, h, size, { x0: c.s0, x1: c.s1, y0: low, y1: up, xTicks: [-80, -60, -40, -20, 0, 20, 40, 60, 80].filter((x) => x >= c.s0 - 1e-6 && x <= c.s1 + 1e-6), yTicks: [-1, -0.5, 0, 0.5, 1].map((k) => k * Math.max(up, -low)).filter((y) => y >= low && y <= up), fy: comma, fx: (x) => minus(String(x)), xName: `A에서 ${vals().second ? 'B 쪽으로' : '오른쪽으로'} (cm)`, yName, read });
      gr.textAlign = 'center';
      for (const [s, n] of [[0, 'A'], ...(vals().second ? [[c.far, 'B']] : [])]) { line(gr, [[s, low], [s, up]], on.px, on.py, 'rgba(243,238,223,0.35)', 1, [3, 4]); gr.fillStyle = PALE; gr.fillText(n, on.px(s) + (marksLow ? Math.sign(charge(n === 'A' ? 0 : 1)) * size * 0.6 : 0), marksLow ? on.bottom - size * 0.7 : on.top - size * 0.75); }   // (marksLow: at the foot, on the side the curve does not run down)
      let run = []; const runs = [run];   // (broken where it passes the end of the axis, near a charge)
      for (let i = 0; i <= 600; i++) { const s = c.s0 + (c.s1 - c.s0) * i / 600, y = of(c.x + c.ux * s, c.z + c.uz * s, c); if (y <= up + 1e-9 && y >= low - 1e-9) run.push([s, y]); else if (run.length) runs.push(run = []); }
      for (const one of runs) line(gr, one, on.px, on.py, color, 2.2);
      const s = (probe[0] - c.x) * c.ux + (probe[1] - c.z) * c.uz, off = Math.abs((probe[1] - c.z) * c.ux - (probe[0] - c.x) * c.uz);
      return { ...on, c, s: off < 0.6 ? s : null };
    }
    ctx.pictures.along = {
      key: sectionKey,
      paint(gr, w, h, size) {
        const ch = charges(), top = limit(), low = ch.some((o) => o.q < 0) ? -top : 0, up = ch.some((o) => o.q > 0) ? top : 0;
        const { px, py, right, top: y0, c, s } = paintSection(gr, w, h, size, { low, up, yName: '전위 (V)', color: GREEN, of: (x, z) => voltAt(ch, x, z), read: { y: volts } });
        const gold = voltAt(ch, ...probe); if (gold > up || gold < low) return;
        line(gr, [[c.s0, gold], [c.s1, gold]], px, py, GOLD, 1.6, null, false); if (s !== null) dot(gr, px(s), py(gold), size * 0.32, GOLD);
        gr.fillStyle = GOLD; gr.textAlign = 'right'; gr.fillText(`탐침 ${volts(gold)}`, right, py(gold) + (py(gold) - y0 > size * 1.4 ? -size * 0.7 : size * 0.8));
      },
    };
    // 심화: the field's part along the same line, (+) toward B; its axis ends where the field is 10 times the other axis' end
    ctx.pictures.alongE = {
      key: sectionKey,
      paint(gr, w, h, size) {
        const ch = charges(), top = limit() * 10, of = (x, z, c) => { const [a, b] = fieldAt(ch, x, z, e2); return a * c.ux + b * c.uz; };
        const { px, py, right, top: y0, c, s } = paintSection(gr, w, h, size, { low: -top, up: top, yName: `${vals().second ? 'B 쪽' : '오른쪽'} 전기장 (N/C)`, color: PURPLE, of, marksLow: true });
        if (s === null) return; const e = of(...probe, c); if (Math.abs(e) > top) return;
        dot(gr, px(s), py(e), size * 0.32, GOLD); gr.fillStyle = GOLD; gr.textAlign = 'right'; gr.fillText(`탐침 ${whole(e)} N/C`, right, y0 + size * 0.6);
      },
    };

    // ====================================== framing ======================================
    const sceneIs = () => (isLines(vals()) ? 'none' : vals().look);
    function frame() {
      const up = sceneIs() === 'relief', deep = sceneIs() === 'space' || isPlates(vals()) || inSpace(vals());
      if (tall()) view.look({ target: [0, up || deep ? H : H - 0.3, 0], r: up ? 22 : 20, theta: isPlates(vals()) ? 0.12 : up ? 0.9 : Math.PI / 2 - 0.1, phi: up ? 1.05 : deep ? 0.8 : 0.55 });
      else view.look({ target: [0, up ? H - 0.1 : H - 0.5, 0], r: Math.max(up ? 16 : 14, 7.4 / S.across()), theta: isPlates(vals()) ? 0.06 : up ? 0.35 : 0.2, phi: up ? 1.14 : deep ? 1.0 : 0.72 });
    }

    // ====================================== the frame's events ======================================
    // The probe walks away from A (equipotentials), or from plate A to plate B, 10 cm a second, and the gold line with it.
    const walk = { path: null };
    function toStart(all) {
      ctx.setPlaying(false); ctx.seek(0); walk.path = trace.path = null; task = false;
      if (all && vals().quiz) { flow.set('quiz', false); flow.restore(); frame(); }
      if (all && vals().dirq) { flow.set('dirq', false); flow.restore(); } endDir();
      if (all) { HOME.forEach((p, i) => { at[i] = [...p]; }); [gc[0], gc[1]] = HOME[0]; way = 0; if (isBall(vals())) at[0] = [WIDE / 2, DEEP / 2]; [probe[0], probe[1]] = PROBE0; setOut(...PROBE1); }
      zero = zeroAt(); settle();
    }
    // ---------- the puzzle of the field's way ----------
    function askDir(first) {
      if (first) dir.kept = { flag: { ...flag }, path: trip.path, old: trip.old, probe: [...probeP] };
      dir.flip = Math.random() < 0.5 ? -1 : 1; dir.open = false; dir.word = ''; flow.set('dirPick', ''); [probeP[0], probeP[1]] = [DIRP[0], 51]; zero = zeroAt(); stale = moved = true;
    }
    function endDir() {   // back to where things stood
      if (isDir(vals()) || !dir.kept) return;
      Object.assign(flag, dir.kept.flag); trip.path = dir.kept.path; trip.old = dir.kept.old; [probeP[0], probeP[1]] = dir.kept.probe; dir.kept = null; zero = zeroAt(); stale = moved = true;
    }
    const flow = createFlow({ ctx, T, stage: S, view, names: L, tip: L.tip, again: () => { moved = true; }, on: {
      scene() { toStart(false); playable(); stands = sceneIs() === 'relief' ? 1 : 0; frame(); },
      change,
      mode() { stale = true; playable(); },
      reset() { toStart(true); playable(); },
    }, forget: ['quiz', 'dirq'] });
    const playable = () => ctx.setPlayable(!isQuiz(vals()) && !isBall(vals()) && !isGauss(vals()));
    function change(id) {
      const v = vals();
      if ((id === 'gauss' || id === 'ball') && v[id] && v.form !== 'space' && ctx.locked.has('form')) { flow.set(id, false); flow.say('"전기력선을 그리는 곳"의 잠금을 풀어 주세요', new T.Vector3(0, H + 1, 0), 2); return; }
      if (id === 'gauss' && v.gauss) { flow.set('ball', false); flow.set('lines', true); flow.set('form', 'space'); [gc[0], gc[1]] = at[0]; }
      if (id === 'ball' && v.ball) { flow.set('gauss', false); for (const other of ['second', 'third']) flow.set(other, false); flow.set('lines', true); flow.set('form', 'space'); at[0] = [WIDE / 2, DEEP / 2]; }   // (room for the sphere all round)
      if (['second', 'third'].includes(id) && v[id]) flow.set('ball', false);   // (in another scene too: it must not come back beside B or C)
      if (id === 'quiz') { if (v.quiz) ask(); else quiz.open = false; }
      if (id === 'qKind' || id === 'qBig') { quiz.word = ''; return; }
      if (id === 'dirq' || id === 'carry') { ctx.setPlaying(false); ctx.seek(0); walk.path = null; if (id === 'carry') { if (v.carry) setOut(...probeP.map(Math.round)); } else if (v.dirq) askDir(true); else endDir(); }
      if (id === 'dirPick') {
        if (!v.dirPick) return;
        if (WAYS.find(([one]) => one === v.dirPick)[1] === Math.sign(pull())) { dir.open = true; dir.word = '맞음: 전위가 높은 쪽에서 낮은 쪽으로,<br>등전위선에 수직입니다'; } else if (dir.open) flow.set('dirPick', WAYS.find(([, sign]) => sign === Math.sign(pull()))[0]);   // (answered: the answer stays chosen)
        else dir.word = '틀림: 탐침을 옮겨 전위를 더 읽어 보세요';
      }
      if (['ball', 'gauss', 'quiz', 'second', 'third'].includes(id)) { ctx.setPlaying(false); ctx.seek(0); walk.path = trace.path = null; playable(); settle(); }
      if (['look', 'form', 'ball', 'gauss', 'quiz'].includes(id)) frame();
      if (['second', 'third', 'aKind', 'aSize', 'cKind', 'cSize', 'ball', 'gauss', 'quiz'].includes(id)) task = false;
      if (isLines(v) && trace.path && !['numbers', 'slow'].includes(id)) { ctx.setPlaying(false); ctx.seek(0); trace.path = null; }
      stale = true;
    }
    // ---------- the example, the puzzle, the record ----------
    function ask() {   // another pair than the last one
      const was = quiz.q.join(); do quiz.q = [0, 1].map(() => (1 + Math.floor(Math.random() * 3)) * (Math.random() < 0.5 ? -1 : 1)); while (quiz.q.join() === was);
      quiz.open = false; quiz.word = ''; flow.set('qKind', ''); flow.set('qBig', ''); stale = true;
    }
    function example() {
      const set = { aKind: 'minus', aSize: 4, bKind: 'plus', bSize: 1, cKind: 'plus', cSize: 1, measure: 'e40' };
      if ([...Object.keys(set), 'form'].some((id) => ctx.locked.has(id))) { flow.say('잠금을 풀고 놓아 주세요', new T.Vector3(0, H + 1, 0), 2); return; }
      toStart(false); flow.set('ball', false); flow.set('gauss', false); for (const id of ['second', 'third', 'lines', 'parts']) flow.set(id, true); flow.set('form', 'flat');
      for (const [id, value] of Object.entries(set)) flow.set(id, value);
      at[0] = [20, 30]; at[1] = [40, 30]; at[2] = [80, 30]; [probe[0], probe[1]] = [60, 30]; settle(); playable(); frame(); task = true;
    }
    function record() {
      const { radius, lines } = vals(), q = charge(0), n = lines ? crossing() : 0, rows = ctx.tables.log1.rows, row = [`${q > 0 ? '+' : '−'}${Math.abs(q)}`, String(radius), comma(areaOf(radius)), n ? String(n) : '—', n ? average() : '—', comma(PE * Math.abs(q) / radius ** 2)];
      Object.assign(row, { radius, n }); const last = rows.at(-1);
      ctx.tables.log1.add(row, !!last && last.join() === row.join());
      if (rows.some((a) => rows.some((b) => a.n && a.n === b.n && b.radius === 2 * a.radius))) answered = true;
    }
    function record2() {
      const on = onSheet(), [x, z] = probe, e = Math.hypot(...fieldAt(charges(), x, z, e2)), row = [IDS.map((_, i) => (on.includes(i) ? `${charge(i) > 0 ? '+' : '−'}${Math.abs(charge(i))}` : '—')).join(', '), ...IDS.map((_, i) => (on.includes(i) ? fix(Math.hypot(x - at[i][0], z - at[i][1]), 1) : '—')), voltWord(sharesOf(vals(), charges()), voltHere(x, z)), strength(e).slice(0, -4)];
      const last = ctx.tables.log2.rows.at(-1); ctx.tables.log2.add(row, !!last && last.join() === row.join());
    }
    function record3() {
      if (tripLong() < 0.5) { flow.say('전하를 P에서 옮긴 뒤에 기록합니다', new T.Vector3(X(flag.x), H + 1.2, Z(flag.z)), 2); return; }
      const v = vals(); zero = zeroAt(); const row = [`${qNow() > 0 ? '+' : '−'}${v.q}`, comma(v.uniform), fix(plateVolt(flag.x), 1), fix(plateVolt(probeP[0]), 1), fix(tripLong(), 1), signed1(work())], last = ctx.tables.log3.rows.at(-1);
      ctx.tables.log3.add(row, !!last && last.join() === row.join());
    }
    function recordFlux() {
      if (!flux) { flow.say('전하가 구면에 너무 가깝습니다', new T.Vector3(X(gc[0]), H + 1, Z(gc[1])), 2); return; }
      const inner = held(), row = [(inner > 0 ? '+' : '') + minus(String(inner)), String(vals().gaussR), signed1(flux.out), signed1(flux.into), signed1(flux.sum), signed1(FOUR_PI_K * inner)], last = ctx.tables.logG.rows.at(-1);
      ctx.tables.logG.add(row, !!last && last.join() === row.join());
    }
    ctx.on('action', (id) => {
      if (id === 'recG') recordFlux();
      if (id === 'steep') { const [a, b] = fieldAt(charges(), ...probe, e2); if (Math.hypot(a, b) < 0.05) flow.say('전기장이 0이어서 방향이 없습니다', new T.Vector3(X(probe[0]), H + 0.8, Z(probe[1])), 2); else way = Math.atan2(b, a); }
      if (id === 'rec2') record2(); if (id === 'rec3') record3(); if (id === 'dirNext') askDir(false);
      if (id === 'back' || id === 'newP') {
        ctx.setPlaying(false); ctx.seek(0); walk.path = null;
        if (id === 'newP') setOut(...probeP.map(Math.round)); else if (tripLong() > 0.5) setOut(flag.x, flag.z, [...trip.path, [...probeP]]);
      }
      if (id === 'example') example(); else if (id === 'rec1') record(); else if (id === 'next') ask();
      else if (id === 'reveal') { quiz.open = true; quiz.word = ''; }
      else if (id === 'check') {
        const { qKind, qBig } = vals(), [a, b] = quiz.q.map(Math.abs);
        if (!qKind || !qBig) quiz.word = '두 물음에 모두 답한 뒤 확인해 주세요';
        else { const kind = qKind === quiz.q.map(Math.sign).join(), big = qBig === (a > b ? 'a' : a < b ? 'b' : 'same'); quiz.word = `종류: ${kind ? '맞음' : '틀림'}, 큰 쪽: ${big ? '맞음' : '틀림'}`; if (kind && big) quiz.open = true; }
      }
      moved = true;
    });
    playable();
    function startWalk() {
      const [sx, sz] = here();
      if (carries(vals())) {   // q is carried from P straight to where it is now; not yet moved: to the plate the force points to
        const to = tripLong() < 0.5 ? [qNow() * pull() > 0 ? PB : PA, flag.z] : [sx, sz], d = Math.hypot(to[0] - flag.x, to[1] - flag.z), from = [flag.x, flag.z];
        if (d < 0.5) { walk.path = () => [...from, true]; } else walk.path = (t) => { const k = Math.min(1, 10 * t / d); return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, k >= 1]; };
        setOut(...from, tripLong() < 0.5 ? null : [...trip.path, [sx, sz]]);
      } else if (isPlates(vals())) walk.path = (t) => [Math.min(PB, PA + 10 * t), sz, PA + 10 * t >= PB];
      else {
        const [ax, az] = at[0], d = Math.hypot(sx - ax, sz - az), ux = (sx - ax) / d, uz = (sz - az) / d;
        walk.path = (t) => { const r = NEAR + 10 * t, x = ax + ux * r, z = az + uz * r; return [x, z, !inside([x + ux, z + uz]) || onSheet().some((j) => j && Math.hypot(x + ux - at[j][0], z + uz - at[j][1]) < NEAR)]; };
      }
      ctx.seek(0);
    }
    let seeking = false;
    ctx.on('play', (on) => { if (on && !walk.path && !seeking && !(isLines(vals()) && trace.path && trace.s < trace.long)) { seeking = true; if (isLines(vals())) startTrace(); else startWalk(); seeking = false; } });
    // the line of the field from the probe: first the way of the field, then back from the probe, 15 cm a second
    function startTrace() {
      const [x, z] = probe, path = through(charges(), x, z), longOf = (pts) => pts.reduce((t, p, i) => (i ? t + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
      ctx.seek(0); trace.path = null; if (path[0].length < 2 && path[1].length < 2) { flow.say('전기장이 0이어서 선을 그을 수 없습니다', new T.Vector3(X(x), H + 0.8, Z(z)), 2.4); ctx.setPlaying(false); return; }
      trace.longOn = longOf(path[0]); trace.long = trace.longOn + longOf(path[1]); trace.s = 0; trace.path = path;
    }
    ctx.on('tick', (t) => {
      if (isLines(vals())) { if (trace.path) { trace.s = Math.min(trace.long, 15 * t); moved = true; if (trace.s >= trace.long) ctx.setPlaying(false); } return; }
      if (!walk.path) return;
      const [x, z, over] = walk.path(t), p = here(); if (isPlates(vals())) goTo(x, z); else { p[0] = x; p[1] = z; } moved = true;
      if (over) { if (isPlates(vals()) || roomProbe(Math.round(x), Math.round(z))) { p[0] = Math.round(x); p[1] = Math.round(z); } walk.path = null; ctx.setPlaying(false); }
    });

    // ====================================== handling ======================================
    const level = new T.Plane(new T.Vector3(0, 1, 0), -H), upright = new T.Plane(), hit = new T.Vector3();
    let grab = null;
    // Where the pointer is on the sheet (cm). Seen almost edge on, only left and right: on an upright plane through what is held.
    function spotOf(r, edgeOn, z0) {
      if (!edgeOn) return r.intersectPlane(level, hit) ? [hit.x * 10 + WIDE / 2, hit.z * 10 + DEEP / 2] : null;
      upright.setComponents(0, 0, 1, -Z(z0)); return r.intersectPlane(upright, hit) ? [hit.x * 10 + WIDE / 2, z0] : null;
    }
    view.setTool({
      pick(r) {
        // (the one whose middle the pointer is nearest to: the probe may stand 5 cm from a ball)
        if (isQuiz(vals())) return null;
        const near = [...(isGauss(vals()) ? [{ i: -5, at: knobR.getWorldPosition(new T.Vector3()) }, { i: -4, at: knobM.getWorldPosition(new T.Vector3()) }] : []), ...(hasGrad(vals()) ? [{ i: -6, at: grip6.getWorldPosition(new T.Vector3()) }] : []), isGauss(vals()) ? { i: -9, at: where.set(0, 99, 0).clone() } : isBall(vals()) ? { i: -2, at: where.set(X(at[0][0]) + vals().radius / 10, H, Z(at[0][1])).clone() } : { i: -1, at: pinG.position }, ...(carries(vals()) ? [{ i: -3, at: where.copy(flagG.position).add(aim.set(0.17, 0.66, 0)).clone() }] : []), ...balls.map((b, i) => ({ i, at: b.g.position })).filter(({ i }) => balls[i].g.visible)].map((one) => ({ i: one.i, d: r.distanceToPoint(one.at) })).sort((a, b) => a.d - b.d)[0];
        return near.d < 0.5 ? { i: near.i } : null;
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) {
        const [x, z] = grip.i === -4 ? [gc[0] - vals().gaussR, gc[1]] : grip.i === -5 ? [gc[0] + vals().gaussR, gc[1]] : grip.i === -6 ? [probe[0] + REACH * Math.cos(way), probe[1] + REACH * Math.sin(way)] : grip.i === -2 ? [at[0][0] + vals().radius, at[0][1]] : grip.i === -3 ? [flag.x, flag.z] : grip.i < 0 ? here() : at[grip.i], edgeOn = Math.abs(r.direction.y) < 0.22, p = spotOf(r, edgeOn, z); if (!p) return false;
        ctx.setPlaying(false); ctx.seek(0); walk.path = trace.path = null;
        grab = { i: grip.i, edgeOn, z, from: p, off: [p[0] - x, p[1] - z], moved: false }; gripping = true; return true;
      },
      move(r) {
        const p = spotOf(r, grab.edgeOn, grab.z); if (!p || (!grab.moved && Math.hypot(p[0] - grab.from[0], p[1] - grab.from[1]) < 1.2)) return;
        grab.moved = true; moved = true;
        const x = p[0] - grab.off[0], z = p[1] - grab.off[1];
        if (grab.i === -2) {
          if (ctx.locked.has('radius')) { flow.say('잠금', new T.Vector3(X(at[0][0]) + vals().radius / 10, H + 0.5, Z(at[0][1]))); return; }
          const to = clamp(Math.round(x - at[0][0]), 10, 30); if (to !== vals().radius) ctx.set('radius', to); return;
        }
        if (grab.i === -4) { [gc[0], gc[1]] = nearest((a, b) => allClear([a, b], vals().gaussR), x + vals().gaussR, z, [...gc]); return; }
        if (grab.i === -5) {
          if (ctx.locked.has('gaussR')) { flow.say('잠금', new T.Vector3(X(gc[0]) + vals().gaussR / 10, H + 0.5, Z(gc[1]))); return; }
          const want = x - gc[0]; let to = null; for (let n = 5; n <= 30; n++) if (allClear(gc, n) && (to === null || Math.abs(n - want) < Math.abs(to - want))) to = n;
          if (to !== null && to !== vals().gaussR) ctx.set('gaussR', to); return;
        }
        if (grab.i === -6) { if (Math.hypot(x - probe[0], z - probe[1]) > 1) way = Math.round(Math.atan2(z - probe[1], x - probe[0]) * 180 / Math.PI) * Math.PI / 180; return; }
        if (grab.i === -3) { setOut(tenth(clamp(x, PA, PB)), tenth(clamp(z, PZ0, PZ1))); return; }   // (P with q: it sets out anew)
        if (grab.i < 0) { const way = carries(vals()) ? vals().way : 'free', [hx, hz] = here(); task = false; moveProbe(way === 'level' ? hx : x, way === 'line' ? hz : z); return; }
        const to = nearest((a, b) => roomFor(grab.i, a, b) && (!isGauss(vals()) || clear([a, b], gc, vals().gaussR)), x, z, at[grab.i]); if (to[0] === at[grab.i][0] && to[1] === at[grab.i][1]) return;
        at[grab.i] = to; task = false; settle();
      },
      end() {
        const held = grab; grab = null; gripping = false; stale = moved = true;
        if (held && held.moved && held.i === -3) setOut(Math.round(flag.x), Math.round(flag.z));
        if (held && held.moved && held.i === -1 && isPlates(vals())) { probeP[0] = Math.round(probeP[0]); probeP[1] = Math.round(probeP[1]); }
        if (!held || held.moved || held.i < 0) return;
        const id = `${IDS[held.i]}Kind`;   // (pressed without being moved: the other kind of charge, as in P-08)
        if (ctx.locked.has(id)) flow.say('잠금', new T.Vector3(X(at[held.i][0]), H + 0.8, Z(at[held.i][1]))); else ctx.set(id, vals()[id] === 'minus' ? 'plus' : 'minus');
      },
    });

    let tallWas = tall(), framed = false, last = performance.now();
    view.onUpdate(() => { if (tall() === tallWas) return false; tallWas = tall(); frame(); moved = true; return true; });
    view.onUpdate(() => layOut(Object.values(L)));
    settle();
    return {
      state: () => ({ at: at.map((p) => [...p]), probe: [...here()], volt: voltHere(...here()), field: isPlates(vals()) ? vals().uniform : Math.hypot(...fieldAt(charges(), ...here(), e2)), counts, quiz: { ...quiz }, task, trace: trace.path && [trace.s, trace.long], surface: surfGeo.drawRange.count, stands, cutOn, flag: [flag.x, flag.z], long: tripLong(), work: work(), zero, dir: { ...dir }, pts: trip.path.length, gc: [...gc], flux, way }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (!framed) { framed = true; frame(); }
        flow.tick(dt); if (cameraMoved()) moved = true;
        const up = sceneIs() === 'relief' ? 1 : 0; if (stands !== up) { stands = up ? Math.min(1, stands + dt / 0.9) : Math.max(0, stands - dt / 0.9); moved = true; }
        const to = zeroAt(); if (zero !== to) { const d = 45 * dt; zero = !isPlates(vals()) || Math.abs(to - zero) <= d ? to : zero + Math.sign(to - zero) * d; moved = true; }   // (another zero: the whole graph rises or sinks)
        const cut = isEqui(vals()) && !!view.renderer.domElement.parentElement.querySelector('.panel-graph'); if (cut !== cutOn) { cutOn = cut; moved = true; }
        if (!moved) return false;
        moved = false; draw(); layOut(Object.values(L)); return true;
      },
    };
  },
};
