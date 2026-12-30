// Q-08 Interference and diffraction of light (3D), in four scenes: a soap film held upright and a cut through it drawn large,
// a ripple tank with a gap in a barrier, light through a single slit, and two small lamps seen through a round hole.
//
// Nothing here is stepped: each picture is a function of what is set and of the time. Lengths are in the unit of the thing:
// nm for the film and the light, mm for slits, holes and what falls on a screen, cm in the tank, m along the rail.
import { createStage, GOLD, TAU, axes, dot, fix, line, tidy } from '../frame/stage.js';
import { createFlow } from '../frame/flow.js';

// ====================================================================================================================
// the physics
// ====================================================================================================================
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

// ---------- the soap film ----------
// tall: its height (cm); the thickness (nm) at the top and at the foot, when it is made and after `last` seconds; least: it gets no
// thinner than this (so the top end's line runs on below it: the thinnest, dark part grows downwards from the top)
export const FILM = { n: 1.33, tall: 10, last: 30, top: [100, -90], foot: [1200, 400], least: 10 };
// how thick it is at the height h (cm) after t seconds: a wedge that thins evenly as the water runs down
export function thickness(h, t) {
  const q = clamp(t / FILM.last, 0, 1), top = FILM.top[0] + (FILM.top[1] - FILM.top[0]) * q, foot = FILM.foot[0] + (FILM.foot[1] - FILM.foot[0]) * q;
  return Math.max(FILM.least, foot + (top - foot) * h / FILM.tall);
}
const ONCE = ((FILM.n - 1) / (FILM.n + 1)) ** 2;   // what one face gives back
export const BEST = 4 * ONCE / (1 + ONCE) ** 2;    // the most the film can give back (7.7 %)
// the part of the light of the wavelength nm that a film d thick gives back, straight on, with all the light that goes to and fro in it
export function reflectance(d, nm) {
  const s = Math.sin(TAU * FILM.n * d / nm) ** 2;
  return 4 * ONCE * s / ((1 - ONCE) ** 2 + 4 * ONCE * s);
}

// seen from `look` degrees off the normal (the light comes from as far on the other side): the angle in the film (degrees, to 0.1),
// and how the way through the film counts then: 2 d cos(that angle) in place of 2 d
export const bentTo = (look) => Math.round(Math.asin(Math.sin(look * TAU / 360) / FILM.n) * 3600 / TAU) / 10;
export const cosOf = (deg) => Math.cos(deg * TAU / 360);

// ---------- waves on water ----------
export const TANK = { deep: 0.01, before: 5, after: 15, wide: 24 };   // the depth (m); from the bar to the barrier, from there to the line measured, the tank's width (cm)
// the wavelength (cm) of waves of f Hz on water 1 cm deep, by gravity and surface tension
export function rippleLength(f) {
  let lo = 1, hi = 1e5;
  for (let i = 0; i < 80; i++) { const k = (lo + hi) / 2; if ((9.8 * k + 0.0728 * k ** 3 / 998) * Math.tanh(k * TANK.deep) < (TAU * f) ** 2) lo = k; else hi = k; }
  return TAU / lo * 100;
}
// The wave behind a gap a cm wide, y cm behind it and x cm to the side: every part of the gap sends out a wave, and they are
// added up. Its two parts [cos, sin] at the moment 0; the wave before the gap has the amplitude 1.
export function behindGap(a, wave, x, y, out = [0, 0]) {
  const n = Math.max(8, Math.ceil(a / wave * 6)), k = TAU / wave; let re = 0, im = 0;
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n - 0.5) * a, r = Math.max(Math.hypot(x - u, y), wave / 8), m = Math.sqrt(1 / (wave * r)) * y / r * a / n, p = k * r - Math.PI / 4;
    re += m * Math.cos(p); im += m * Math.sin(p);
  }
  out[0] = re; out[1] = im; return out;
}
// how far (cm) the front has come when it gets to a point x to the side and y behind the barrier (y < 0: before it): straight to the barrier, then from the nearest part of the gap
export const wayTo = (a, x, y) => TANK.before + (y < 0 ? y : Math.hypot(Math.max(Math.abs(x) - a / 2, 0), y));
// along the line measured: the amplitude at each mm from the middle outwards, and how wide the part above half the greatest is (cm; null: wider than the tank)
export function acrossTank(a, wave) {
  const half = TANK.wide / 2, pts = Array.from({ length: 121 }, (_, k) => { const x = half * k / 120; return [x, Math.hypot(...behindGap(a, wave, x, TANK.after))]; });
  const most = Math.max(...pts.map((p) => p[1])); let last = -1; pts.forEach((p, k) => { if (p[1] >= most / 2 && last === k - 1) last = k; });
  if (last === 120) return { pts, most, wide: null };
  const [[xa, ya], [xb, yb]] = [pts[last], pts[last + 1]];
  return { pts, most, wide: 2 * (xa + (xb - xa) * (ya - most / 2) / (ya - yb)) };
}

// ---------- light through a slit, and through a round hole ----------
// how bright the screen is x mm from the middle, for a slit a mm wide, light of nm and a screen L m away (1 at the middle)
export function slitLight(x, a, nm, L) {
  const b = Math.PI * a * x / Math.hypot(L * 1e3, x) / (nm * 1e-6);
  return Math.abs(b) < 1e-9 ? 1 : (Math.sin(b) / b) ** 2;
}
export const slitWidth = (a, nm, L) => 2 * nm * 1e-3 * L / a;   // the middle bright band, from dark to dark (mm)
// many slits alike, with a lens behind them that brings the light of each direction to one place of a screen in its focal plane:
// their width and the distance from one to the next (mm), the lens's focal length (m)
export const MANY = { wide: 0.0125, apart: 0.05, focus: 1, counts: [1, 2, 3, 5, 10, 20, 40], middle: 560 };
export function manyLight(x, n, nm) {   // (1 at the middle)
  const s = x / Math.hypot(MANY.focus * 1e3, x) / (nm * 1e-6), b = Math.PI * MANY.wide * s, g = Math.PI * MANY.apart * s, q = Math.sin(g), one = Math.abs(b) < 1e-9 ? 1 : (Math.sin(b) / b) ** 2;
  return one * (Math.abs(q) < 1e-9 ? 1 : (Math.sin(n * g) / (n * q)) ** 2);
}
export const lineAt = (m, nm) => m * nm * 1e-3 * MANY.focus / MANY.apart;   // where the m-th bright line falls (mm)
// two wavelengths `off` nm apart, about MANY.middle: whether their m-th lines are told apart (one's top on the other's first dark place, or farther)
export function linesState(m, n, off) {
  const a = MANY.middle - off / 2, b = MANY.middle + off / 2, [x0, x1] = [lineAt(m, a), lineAt(m, b)], v = Array.from({ length: 201 }, (_, k) => { const x = x0 + (x1 - x0) * k / 200; return manyLight(x, n, a) + manyLight(x, n, b); });
  const k = v.indexOf(Math.min(...v)), dip = v[k] / Math.min(Math.max(...v.slice(0, k + 1)), Math.max(...v.slice(k))); return m * n >= MANY.middle / off - 1e-9 ? 'two' : dip < 0.9995 ? 'near' : 'one';
}
export const holeRadius = (D, nm, L = 1) => 1.22 * nm * 1e-3 * L / D;   // the first dark ring's radius (mm)
let rings = null;   // (2 J1(z) / z)² for z = 0, 0.02, …
function airy(z) {
  if (!rings) rings = Float32Array.from({ length: 3001 }, (_, k) => {
    if (!k) return 1; const x = k * 0.02; let s = 0; for (let i = 0; i < 90; i++) { const u = (i + 0.5) / 90 * Math.PI; s += Math.cos(u - x * Math.sin(u)); } return (2 * s / 90 / x) ** 2;
  });
  const at = Math.abs(z) / 0.02, k = Math.floor(at); return k >= 3000 ? 0 : rings[k] + (rings[k + 1] - rings[k]) * (at - k);
}
export const holeLight = (r, D, nm, L = 1) => airy(Math.PI * D * r / (nm * 1e-6) / (L * 1e3));   // r mm from the middle of the picture of one lamp
// two lamps g mm apart, as far before the hole as the screen is behind it: the pictures stand g apart as well
// (told apart: as far apart as the radius of one's bright circle, the radius taken as it is written, to 0.1 mm)
export function pairState(g, D, nm) {
  const f = (x) => holeLight(x - g / 2, D, nm) + holeLight(x + g / 2, D, nm); let most = 0;
  for (let k = 0; k <= 200; k++) most = Math.max(most, f(g / 2 * 1.2 * k / 200));
  const dip = f(0) / most, r = holeRadius(D, nm);
  return { most, dip, r, seen: g >= Number(fix(r, 1)) - 1e-9 ? 'two' : dip < 0.9999 ? 'near' : 'one' };
}

// ---------- colours ----------
const HUES = [[400, 150, 60, 255], [440, 80, 80, 255], [490, 0, 200, 255], [530, 40, 225, 80], [580, 255, 235, 40], [620, 255, 120, 30], [700, 255, 48, 36]];   // (as P-14)
function hue(nm) {
  const k = Math.max(1, HUES.findIndex((one) => one[0] >= nm)), a = HUES[k - 1], b = HUES[k], s = (nm - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((i) => a[i] + (b[i] - a[i]) * s);
}
const LIGHT = { white: { name: '백색광' }, red: { name: '적색', nm: 700 }, green: { name: '녹색', nm: 530 }, blue: { name: '청색', nm: 440 } };
const WHITE = Array.from({ length: 31 }, (_, k) => 400 + 10 * k);   // white light on a screen: these wavelengths together (as P-14)
// The colour the eye sees in white light of which the part f(nm) comes back (the CIE 1931 matching functions, as sums of
// bell curves by Wyman and others): [r, g, b] from 0 to 1, for a screen.
const bell = (x, m, a, b) => Math.exp(-0.5 * ((x - m) * (x < m ? a : b)) ** 2);
const EYE = Array.from({ length: 67 }, (_, k) => {
  const l = 390 + 5 * k;
  return [l, 0.362 * bell(l, 442, 0.0624, 0.0374) + 1.056 * bell(l, 599.8, 0.0264, 0.0323) - 0.065 * bell(l, 501.1, 0.049, 0.0382), 0.821 * bell(l, 568.8, 0.0213, 0.0247) + 0.286 * bell(l, 530.9, 0.0613, 0.0322), 1.217 * bell(l, 437, 0.0845, 0.0278) + 0.681 * bell(l, 459, 0.0385, 0.0725)];
});
const ALL = [1, 2, 3].map((c) => EYE.reduce((sum, one) => sum + one[c], 0));
function seen(f) {
  const xyz = [0, 0, 0]; for (const one of EYE) { const v = f(one[0]); for (let c = 0; c < 3; c++) xyz[c] += v * one[c + 1]; }
  const x = xyz[0] * 0.9505 / ALL[0], y = xyz[1] / ALL[1], z = xyz[2] * 1.089 / ALL[2];
  return [3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.204 * y + 1.057 * z].map((v) => { v = clamp(v, 0, 1); return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055; });
}

// the first calm direction behind a gap (degrees from straight on), from the wavelength and the gap in mm as they are written; null: the wave is longer than the gap
export function calmWay(wave, gap) { const q = Number(fix(wave / gap, 2)); return q < 1 ? Math.round(Math.asin(q) * 360 / TAU) : null; }

// === THE SPEC =======================================================================================================
const isFilm = (v) => v.scene === 'film', isTank = (v) => v.scene === 'tank', isSlit = (v) => v.scene === 'slit', isPair = (v) => v.scene === 'pair';
const isMany = (v) => isSlit(v) && v.holes === 'many', isOne = (v) => isSlit(v) && !isMany(v), isTwo = (v) => isMany(v) && v.lampN === 'two';   // (many slits, and two wavelengths: in the advanced mode)
const ONLY = { look: 0, holes: 'one', a: 0.3, nm: 600, count: '5', lampN: 'red', off: 40, order: '1', hole: 0.2 };   // what the advanced mode alone can change, as it is at first
const SLOW = 20;                                     // how much slower than it is the tank is shown
const START = { far: 1, apart: 6 };                  // what playing changes, as it is at first
const answers = { topQ: '', slitQ: '', pairQ: '' };                        // the answers of the predictions, once seen: the option is marked (결과)
const asked = (id, label, when, options) => ({ id, label, kind: 'choice', value: '', when, options: options.map(([one, text]) => ({ id: one, get label() { return text + (answers[id] === one ? ' (결과)' : ''); } })) });
const lights = (ids) => ids.map((id) => ({ id, label: LIGHT[id].name }));
export default {
  premise: (v, adv) => (isFilm(v) ? (adv ? '보는 각에 따라 경로차만 달라진다고 보고, 반사율의 크기에는 수직으로 볼 때의 값을 썼습니다(굴절률 1.33)' : '빛이 막에 수직으로 들어올 때의 값입니다(굴절률 1.33)') + '. 막의 두께는 위에서 아래로 고르게 두꺼워지고 시간에 따라 고르게 얇아지지만 10 nm보다 얇아지지는 않는다고 봅니다<br>단면(모형)에서 막의 두께와 파장은 같은 비율로 확대했습니다' + (adv ? '(두꺼운 막을 비스듬히 볼 때는 둘 다 덜 확대합니다)' : '') + '. 반사광은 들어오는 빛보다 훨씬 약하지만 크게 그렸습니다. 막은 가장 밝은 곳을 기준으로 밝게 그렸습니다'
    : isTank(v) ? `물의 깊이는 1 cm입니다. 물의 마찰로 물결이 약해지는 것과 장애물에서 되돌아오는 물결은 넣지 않았습니다<br>진폭은 틈 앞의 진폭을 1로 한 값이고, 진폭이 절반을 넘는 폭은 15 cm 뒤에서 가장 큰 진폭의 절반을 넘는 범위입니다. 약한 물결도 보이도록 밝고 어두운 차이를 줄여 그렸습니다. 물결의 맨 앞도 파면과 같은 속력으로 나아간다고 보았고, 실제보다 ${SLOW}배 느리게 보여 줍니다`
      : isMany(v) ? `슬릿 하나의 폭은 ${MANY.wide} mm, 이웃한 슬릿 사이의 간격은 ${MANY.apart} mm입니다. 초점 거리 ${MANY.focus} m인 볼록 렌즈가 같은 방향으로 나아간 빛을 스크린의 한곳에 모읍니다<br>스크린의 무늬는 10배, 슬릿은 50배로 확대해 그렸습니다. 무늬마다 가운데의 밝기를 같게 맞추었습니다(실제로는 슬릿이 많을수록 밝습니다)`
      : isSlit(v) ? '스크린의 무늬는 10배, 슬릿은 50배로 확대해 그렸습니다<br>무늬마다 가운데의 밝기를 같게 맞추었고, 어두운 무늬도 보이도록 밝기 차이를 줄여 그렸습니다(실제로는 슬릿이 좁을수록 어둡습니다)'
        : `두 광원의 빛은 서로 간섭하지 않아 스크린에서 밝기가 더해집니다. ${adv ? '각은 두 광원 사이의 간격을 구멍까지의 거리 1 m로 나누어 구했습니다' : `구멍의 지름은 ${ONLY.hole} mm입니다`}<br>광원 사이의 간격과 스크린의 무늬는 10배, 구멍은 50배로 확대해 그렸고, 어두운 무늬도 보이도록 밝기 차이를 줄여 그렸습니다${adv ? '. 무늬마다 가장 밝은 곳의 밝기를 같게 맞추었습니다(실제로는 구멍이 클수록 밝습니다)' : ''}`),
  fixedViews: ['front', 'left', 'top'],   // (from the right only the back of the screen would be seen)
  camera: { target: [0, 1.2, 0], r: 8, theta: 0.1, phi: 1.3, rMax: 18 },
  stepTime: 0.1,
  clock: (t, v) => (isTank(v) ? `${(t / SLOW).toFixed(3)} s` : `${t.toFixed(1)} s`),
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'film', options: [{ id: 'film', label: '비누막의 간섭' }, { id: 'tank', label: '물결파의 회절' }, { id: 'slit', label: '단일 슬릿의 회절' }, { id: 'pair', label: '두 광원의 분해능' }] },
      { id: 'lampF', label: '빛의 색', kind: 'choice', value: 'white', when: isFilm, options: lights(['white', 'red', 'green', 'blue']) },
      { id: 'h', label: '관찰하는 높이', kind: 'slider', min: 0.5, max: 9.5, step: 0.1, digits: 1, value: 7, unit: ' cm', when: isFilm },
      { id: 'look', label: '보는 각', kind: 'slider', min: 0, max: 60, step: 10, value: 0, unit: '°', advanced: true, when: isFilm },
      { id: 'freq', label: '진동수', kind: 'slider', min: 20, max: 70, step: 10, value: 40, unit: ' Hz', when: isTank },
      { id: 'gap', label: '틈의 폭', kind: 'slider', min: 5, max: 25, step: 5, value: 10, unit: ' mm', when: isTank },
      { id: 'holes', label: '슬릿의 종류', kind: 'choice', value: ONLY.holes, advanced: true, when: isSlit, options: [{ id: 'one', label: '단일 슬릿' }, { id: 'many', label: '여러 슬릿' }] },
      { id: 'slit', label: '슬릿의 폭', kind: 'choice', value: '0.2', when: isOne, options: [{ id: '0.1', label: '0.1 mm' }, { id: '0.2', label: '0.2 mm' }, { id: '0.4', label: '0.4 mm' }, { id: 'var', label: '폭 조절', advanced: true }, { id: 'none', label: '슬릿 없음' }] },
      { id: 'a', label: '조절한 폭', kind: 'slider', min: 0.1, max: 0.4, step: 0.01, digits: 2, value: ONLY.a, unit: ' mm', advanced: true, when: (v) => isOne(v) && v.slit === 'var' },
      { id: 'lampS', label: '빛의 색', kind: 'choice', value: 'red', when: isOne, options: [...lights(['red', 'green', 'blue', 'white']), { id: 'any', label: '파장 조절', advanced: true }] },
      { id: 'nm', label: '조절한 파장', kind: 'slider', min: 400, max: 700, step: 10, value: ONLY.nm, unit: ' nm', advanced: true, when: (v) => isOne(v) && v.lampS === 'any' },
      { id: 'count', label: '슬릿의 수', kind: 'choice', value: ONLY.count, advanced: true, when: isMany, options: MANY.counts.map((n) => ({ id: String(n), label: `${n}개` })) },
      { id: 'lampN', label: '빛의 색', kind: 'choice', value: ONLY.lampN, advanced: true, when: isMany, options: [...lights(['red', 'green', 'blue']), { id: 'two', label: '두 파장' }] },
      { id: 'off', label: '두 파장의 차이', kind: 'slider', min: 10, max: 60, step: 10, value: ONLY.off, unit: ' nm', advanced: true, when: isTwo },
      { id: 'order', label: '자세히 볼 무늬', kind: 'choice', value: ONLY.order, advanced: true, when: isTwo, options: [{ id: '1', label: '1번째 무늬' }, { id: '2', label: '2번째 무늬' }] },
      { id: 'far', label: '스크린까지의 거리', kind: 'slider', min: 0.5, max: 1.5, step: 0.01, digits: 2, value: START.far, unit: ' m', when: isOne },
      { id: 'apart', label: '두 광원 사이의 간격', kind: 'slider', min: 0.5, max: 10, step: 0.1, digits: 1, value: START.apart, unit: ' mm', when: isPair },
      { id: 'hole', label: '구멍의 지름', kind: 'slider', min: 0.2, max: 0.5, step: 0.01, digits: 2, value: ONLY.hole, unit: ' mm', advanced: true, when: isPair },
      { id: 'lampP', label: '빛의 색', kind: 'choice', value: 'green', when: isPair, options: lights(['red', 'green', 'blue']) },
    ],
    graph: [
      { id: 'thickG', label: '막의 두께–높이', kind: 'graph', picture: 'thickG', tall: true, when: isFilm },
      { id: 'filmG', label: '반사율–높이', kind: 'graph', picture: 'filmG', tall: true, when: isFilm },
      { id: 'specG', label: '반사율–파장', kind: 'graph', picture: 'specG', tall: true, advanced: true, when: isFilm },
      { id: 'tankG', label: '진폭–위치', kind: 'graph', picture: 'tankG', tall: true, when: isTank },
      { id: 'slitG', label: '조도–위치', kind: 'graph', picture: 'slitG', tall: true, when: isOne },
      { id: 'manyG', label: '조도–위치', kind: 'graph', picture: 'manyG', tall: true, advanced: true, when: isMany },
      { id: 'zoomG', label: '조도–위치 (확대)', kind: 'graph', picture: 'zoomG', tall: true, advanced: true, when: isMany },
      { id: 'widthG', label: '무늬의 폭–슬릿의 폭', kind: 'graph', picture: 'widthG', tall: true, when: isOne },
      { id: 'pairG', label: '조도–위치', kind: 'graph', picture: 'pairG', tall: true, when: isPair },
      { id: 'leastG', label: '최소 각–구멍의 지름', kind: 'graph', picture: 'leastG', tall: true, advanced: true, when: isPair },
    ],
    time: [{ id: 'reset', label: '처음으로', kind: 'action' }, { id: 'slow', label: '느리게', kind: 'toggle' }, { id: 'step', label: '한 단계씩', kind: 'action' }],
    layers: [
      { id: 'waves', label: '두 반사광의 파동(모형)', kind: 'toggle', value: true, when: isFilm },
      { id: 'turns', label: '위상 변화', kind: 'toggle', value: true, when: isFilm },
      { id: 'straight', label: '퍼지지 않을 때의 범위', kind: 'toggle', value: true, when: isTank },
      { id: 'gauge', label: '측정하는 선', kind: 'toggle', value: true, when: isTank },
      { id: 'calm', label: '첫 번째 잔잔한 방향', kind: 'toggle', value: true, advanced: true, when: isTank },
      { id: 'band', label: '가운데 밝은 무늬의 폭', kind: 'toggle', value: true, when: isOne },
      { id: 'own', label: '퍼지지 않을 때의 범위', kind: 'toggle', value: true, when: isOne },
      { id: 'rays', label: '광원에서 스크린까지의 직선', kind: 'toggle', value: true, when: isPair },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      asked('topQ', '예측: 시간이 지나면 막의 맨 위는', isFilm, [['light', '밝아진다'], ['same', '그대로이다'], ['dark', '어두워진다']]),
      { id: 'rec1', label: '지금 값 기록', kind: 'action', when: isFilm },
      { id: 'log1', label: '기록 표', kind: 'table', wide: true, rows: 9, when: isFilm, text: '"지금 값 기록"을 누르면 한 줄씩 적습니다. 백색광에서는 적색, 녹색, 청색을 한꺼번에 적습니다.',
        columns: [{ label: '높이', unit: 'cm' }, { label: '막의 두께', unit: 'nm' }, { label: '빛의 색' }, { label: '보는 각', unit: '°', advanced: true }, { label: '경로차', unit: '÷ 막 속 파장' }, { label: '반사율', unit: '%', result: true }, { label: '간섭', result: true }] },
      { id: 'think1', label: '생각해 볼 것', kind: 'note', when: isFilm,
        text: '① 재생하면 가로 줄무늬가 아래로 내려가는 까닭을 "막의 두께–높이" 그래프로 설명해 보세요.<br>② "처음으로"를 누르고 관찰하는 높이를 7.3 cm에 둔 뒤 빛의 색을 적색에서 녹색으로 바꾸면, 밝던 곳이 어두워지는 까닭은 무엇일까요?<br>③ 30초 동안 재생한 뒤 막의 맨 위가 어떤 색의 빛에서도 어두운 까닭을 두 반사면에서 일어나는 위상 변화로 설명해 보세요.' },
      { id: 'think1a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isFilm,
        text: '① 보는 각이 커지면 "반사율–파장" 그래프의 봉우리가 파장이 짧은 쪽으로 옮겨 가는 까닭을 경로차로 설명해 보세요.<br>② 두 반사광이 상쇄 간섭할 때 빛의 에너지는 사라진 것일까요?' },
      { id: 'rec2', label: '지금 값 기록', kind: 'action', when: isTank },
      { id: 'log2', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isTank, text: '물결이 15 cm 뒤까지 다 퍼진 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다.',
        columns: [{ label: '진동수', unit: 'Hz' }, { label: '파장', unit: 'mm' }, { label: '틈의 폭', unit: 'mm' }, { label: '파장 ÷ 틈의 폭', advanced: true }, { label: '잔잔한 방향', unit: '°', advanced: true }, { label: '진폭이 절반을 넘는 폭', unit: 'cm', result: true }] },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: isTank,
        text: '① 물결이 틈을 지나기 전과 지난 뒤에 달라지는 것과 달라지지 않는 것은 각각 무엇인가요?<br>② 틈의 폭만 줄일 때와 진동수만 줄일 때 물결이 퍼지는 정도는 각각 어떻게 달라지는지 기록 표에서 찾아보세요.<br>③ 담벼락 뒤에서 말하는 사람의 목소리는 들리지만 모습은 보이지 않는 까닭을 소리와 빛의 파장으로 설명해 보세요.' },
      { id: 'think2a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isTank,
        text: '① 기록 표에서 진동수는 다르지만 파장 ÷ 틈의 폭이 비슷한 두 경우를 찾아 물결이 퍼지는 정도를 비교해 보세요.<br>② 파장이 틈의 폭보다 길면 첫 번째 잔잔한 방향이 나타나지 않는 까닭을 틈의 양 끝에서 온 물결의 경로차로 설명해 보세요.' },
      asked('slitQ', '예측: 슬릿이 좁아지면 무늬는', isOne, [['narrow', '좁아진다'], ['same', '그대로이다'], ['wide', '넓어진다']]),
      { id: 'rec3', label: '지금 값 기록', kind: 'action', when: isOne },
      { id: 'log3', label: '기록 표', kind: 'table', wide: true, rows: 9, when: isOne, text: '"지금 값 기록"을 누르면 한 줄씩 적습니다. 백색광에서는 적색, 녹색, 청색을 한꺼번에 적습니다.',
        columns: [{ label: '빛의 색' }, { label: '파장', unit: 'nm' }, { label: '슬릿의 폭', unit: 'mm' }, { label: '스크린까지', unit: 'm' }, { label: '가운데 무늬의 폭', unit: 'mm', result: true }] },
      { id: 'think3', label: '생각해 볼 것', kind: 'note', when: isOne,
        text: '① 빛이 곧게만 나아간다면 슬릿을 좁힐 때 스크린의 밝은 부분은 실제와 어떻게 달라야 할까요?<br>② 빛의 색만 바꿔 가며 기록한 뒤, 파장과 가운데 밝은 무늬의 폭 사이의 관계를 찾아보세요.<br>③ 0.1 mm 슬릿에 백색광을 비추면 가운데 밝은 무늬의 가장자리가 붉은빛을 띠는 까닭은 무엇일까요?' },
      { id: 'think3a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isOne,
        text: '① 슬릿의 폭을 0.40 mm에서 0.20 mm로 줄이면 가운데 밝은 무늬의 폭과 밝기는 각각 몇 배가 되는지 값에서 찾고, 그 까닭을 설명해 보세요.<br>② 일상에서 빛의 회절을 알아보기 어려운 까닭을 파장 ÷ 슬릿의 폭의 값으로 설명해 보세요.' },
      { id: 'rec5', label: '지금 값 기록', kind: 'action', advanced: true, when: isMany },
      { id: 'log5', label: '기록 표', kind: 'table', wide: true, rows: 9, advanced: true, when: isMany, text: '"지금 값 기록"을 누르면 한 줄씩 적습니다. 두 파장이면 두 무늬가 구별되는지도 적습니다.',
        columns: [{ label: '파장', unit: 'nm' }, { label: '슬릿의 수' }, { label: '1번째의 위치', unit: 'mm' }, { label: '무늬의 폭', unit: 'mm', result: true }, { label: '1번째 무늬', result: true }, { label: '2번째 무늬', result: true }] },
      { id: 'think5a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isMany,
        text: '① 슬릿의 수를 늘려 가며 기록한 뒤, 밝은 무늬의 위치와 폭이 각각 어떻게 달라지는지 찾아보세요.<br>② "두 파장"에서 1번째 무늬는 구별되지 않고 2번째 무늬는 구별되는 슬릿의 수를 찾고, 그 까닭을 설명해 보세요.' },
      asked('pairQ', '예측: 두 광원이 가까워지면 두 상은', isPair, [['two', '끝까지 둘로 보인다'], ['one', '하나로 합쳐져 보인다'], ['gone', '사라진다']]),
      { id: 'rec4', label: '지금 값 기록', kind: 'action', when: isPair },
      { id: 'log4', label: '기록 표', kind: 'table', wide: true, rows: 9, when: isPair, text: '"지금 값 기록"을 누르면 한 줄씩 적습니다.',
        columns: [{ label: '빛의 색' }, { label: '파장', unit: 'nm' }, { label: '구멍의 지름', unit: 'mm', advanced: true }, { label: '간격', unit: 'mm' }, { label: '원의 반지름', unit: 'mm' }, { label: '최소 각', unit: 'rad', advanced: true }, { label: '두 상', result: true }] },
      { id: 'eyes', label: '눈과 망원경의 최소 각', kind: 'note', advanced: true, when: isPair,
        text: '1.22 × 파장 ÷ 지름 (파장 530 nm)<br><b>사람의 눈 (동공 3 mm)</b><br>2.2 × 10⁻⁴ rad, 10 m 앞 2.2 mm<br><b>망원경 (지름 10 cm)</b><br>6.5 × 10⁻⁶ rad, 10 km 앞 6.5 cm<br><b>망원경 (지름 2.4 m)</b><br>2.7 × 10⁻⁷ rad, 10 km 앞 2.7 mm<br>실제로는 공기의 흔들림 등으로 이보다 커집니다.' },
      { id: 'think4', label: '생각해 볼 것', kind: 'note', when: isPair,
        text: '① 두 광원 사이의 간격을 3.0 mm에 두고 빛의 색을 바꿔 가며 기록한 뒤, 빛의 파장과 분해능의 관계를 찾아보세요.<br>② 두 상이 하나로 보일 때 스크린의 무늬를 크게 확대하면 두 광원을 구별할 수 있을까요?<br>③ 결정 구조를 알아낼 때 가시광선 대신 X선을 쓰는 까닭을 원자 사이의 간격과 빛의 파장으로 설명해 보세요.' },
      { id: 'think4a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isPair,
        text: '① 두 광원 사이의 간격을 2.0 mm에 두고 구멍의 지름을 바꿔 가며 기록한 뒤, 구멍의 지름과 최소 각의 관계를 찾아보세요.<br>② 망원경으로 가까이 붙어 보이는 두 별을 구별하려면 배율을 높이는 것보다 지름이 큰 망원경을 써야 하는 까닭을 최소 각의 식으로 설명해 보세요.' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5; g.font = '52px Georgia, serif'; g.fillText('빛의 간섭과 회절', 60, 90);
    g.beginPath(); for (let x = 90; x < 260; x += 34) { g.moveTo(x, 160); g.lineTo(x, 350); }
    g.moveTo(290, 130); g.lineTo(290, 235); g.moveTo(290, 275); g.lineTo(290, 380); g.stroke();
    for (let r = 34; r < 200; r += 34) { g.beginPath(); g.arc(290, 255, r, -1.1, 1.1); g.stroke(); }
    g.beginPath(); for (let k = 0; k <= 200; k++) { const z = (k - 100) / 100 * 9.4, y = z ? (Math.sin(z) / z) ** 2 : 1; g[k ? 'lineTo' : 'moveTo'](600 + k * 1.8, 340 - 200 * y); } g.stroke();
    g.beginPath(); g.moveTo(580, 340); g.lineTo(980, 340); g.stroke();
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;
    let moved = true;
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, beside, layOut, cameraMoved } = S;
    const vals = () => ctx.values, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V3(0, 1, 0), XX = V3(1, 0, 0), ZZ = V3(0, 0, 1);
    // the word that a thing can be dragged, left out where the view looks along the way it moves (S.along gives nothing there)
    const eye = V3(), slide = (at, dir, text) => (1 - eye.copy(at).sub(view.camera.position).normalize().dot(dir) ** 2 < 0.05 ? '' : flow.hint(text));
    const M = {
      steel: mat(0x8f96a8, { roughness: 0.5 }), pale: mat(0xf2efe9), dark: mat(0x3a4057), wood: mat(0xc39f72), black: mat(0x1b1d24), box: mat(0x5b6b8c), panel: mat(0x262b3a), wire: mat(0xc58a4f, { roughness: 0.45, metalness: 0.3 }), wall: mat(0xd9a441, { roughness: 0.8 }), plate: mat(0x2f3444),
    };
    const plain = (color, more = {}) => new T.MeshBasicMaterial({ color, toneMapped: false, ...more });
    const L = {};
    for (const id of ['lamp', 'eye', 'thick', 'look', 'calm', 'face1', 'face2', 'bar', 'gap', 'wide', 'laser', 'slot', 'rack', 'screen', 'band', 'src', 'hole', 'state', 'lens']) L[id] = labelOf(false, 0.06);
    for (const id of ['face1', 'face2', 'rack', 'screen']) L[id].shift0 = -0.02; L.list = labelOf(true, 0); L.list.keep = true; L.tip = labelOf(false, 0.1);
    const rigs = {}; for (const id of ['film', 'tank', 'slit', 'pair']) { rigs[id] = new T.Group(); world.add(rigs[id]); }
    const css = (rgb, k = 1) => `rgb(${rgb.map((c) => Math.round(c * k)).join()})`, paintHue = (ink, rgb, k = 1) => ink.color.setRGB(rgb[0] / 255 * k, rgb[1] / 255 * k, rgb[2] / 255 * k, T.SRGBColorSpace);
    const nmOf = (id) => LIGHT[id].nm, rgbOf = (id) => (id === 'white' ? [255, 255, 255] : hue(nmOf(id)));
    // writing (or a drawing) on a flat face
    const decal = (parent, w, h, px, paint, x, y, z) => add(parent, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ transparent: true, map: kit.canvasTexture(px, Math.round(px * h / w), paint) }), x, y, z, false, false);
    const words = (parent, text, size, x, y, z, color, long = text.length * 0.95) => decal(parent, size * long, size * 1.3, Math.round(72 * long), (g, w, h) => { g.fillStyle = color; g.font = `600 ${h * 0.62}px "Noto Serif KR", serif`; g.textBaseline = 'middle'; g.fillText(text, 2, h * 0.52); }, x + size * long / 2, y, z);
    // a band of light drawn along a curve that lies in a plane: set(points) with n points [x, y]
    function ribbon(parent, n, ink, thick) {
      const g = new T.BufferGeometry(), at = new T.BufferAttribute(new Float32Array(n * 6), 3), index = [];
      for (let k = 0; k < n - 1; k++) index.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 1, 2 * k + 3, 2 * k + 2);
      g.setAttribute('position', at); g.setIndex(index); const mesh = new T.Mesh(g, ink); mesh.frustumCulled = false; parent.add(mesh);
      mesh.userData.set = (f) => {   // f(k, n) → [x, y]
        for (let k = 0; k < n; k++) {
          const [x, y] = f(k), [ax, ay] = f(Math.max(0, k - 1)), [bx, by] = f(Math.min(n - 1, k + 1)), d = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / d * thick / 2, ny = (bx - ax) / d * thick / 2;
          at.setXYZ(2 * k, x + nx, y + ny, 0); at.setXYZ(2 * k + 1, x - nx, y - ny, 0);
        }
        at.needsUpdate = true;
      };
      return mesh;
    }
    let clockT = 0;   // the clock's time (s)

    // ====================================== 1. the soap film ======================================
    // CM: units to a cm of the ring. NM: units to a nm of the cut. The cut's own coordinates: x from its middle, y from its foot.
    const CM = 0.21, NM = 1e-3, CUT = { w: 3.1, h: 2.35, left: -1.42, x1: 0.02, rows: { in: 1.86, r1: 1.36, r2: 0.9, sum: 0.34 }, amp: 0.12 };
    const film = { ring: new T.Group(), cut: new T.Group(), at: V3(), cutAt: V3() };
    rigs.film.add(film.ring, film.cut);
    {
      const g = film.ring, R = FILM.tall / 2 * CM;
      add(g, box(2.75, 2.6, 0.06), M.black, 0.12, 0, -0.14); add(g, new T.TorusGeometry(R + 0.02, 0.028, 12, 72), M.wire, 0, 0, 0);
      film.pole = add(g, cyl(0.03, 0.03, 1, 10), M.wire, 0, 0, 0); film.foot = add(g, cyl(0.34, 0.38, 0.09, 32), M.dark, 0, 0, 0);
      const cv = document.createElement('canvas'); cv.width = 1; cv.height = 512; film.tex = new T.CanvasTexture(cv); film.tex.colorSpace = T.SRGBColorSpace; film.pen = cv.getContext('2d');
      add(g, new T.CircleGeometry(R, 72), plain(0xffffff, { map: film.tex }), 0, 0, 0.002, false, false);
      decal(g, 0.42, FILM.tall * CM + 0.2, 128, (q, w, h) => {   // the rule beside the film, in cm
        const one = h * CM / (FILM.tall * CM + 0.2), y0 = h - (h - FILM.tall * one) / 2; q.strokeStyle = q.fillStyle = '#d8d2c4'; q.lineWidth = 3; q.font = '600 34px Georgia, serif'; q.textBaseline = 'middle';
        q.beginPath(); for (let k = 0; k <= FILM.tall; k++) { q.moveTo(8, y0 - k * one); q.lineTo(k % 5 ? 26 : 42, y0 - k * one); } q.stroke(); for (const k of [0, 5, 10]) q.fillText(String(k), 52, y0 - k * one); q.font = '600 28px Georgia, serif'; q.fillText('cm', 52, y0 - 38);
      }, R + 0.3, 0, -0.1);
      film.eye = add(g, new T.TorusGeometry(0.11, 0.02, 10, 36), plain(0xe3a93b), 0, 0, 0.03, false, false);
      // the lamp, below the film and before it
      const lamp = film.lamp = new T.Group(); lamp.position.set(-1.25, -0.85, 0.95); g.add(lamp); film.lit = plain(0xffffff);
      const head = new T.Group(); lamp.add(head); head.lookAt(0, 0, 0); head.rotation.set(-0.45, 0.85, 0); add(head, cyl(0.17, 0.12, 0.32, 28), M.box, 0, 0, 0).rotation.x = Math.PI / 2; add(head, new T.CircleGeometry(0.15, 32), film.lit, 0, 0, -0.165, false, false).rotation.y = Math.PI;
      film.lampPole = add(lamp, cyl(0.025, 0.025, 1, 10), M.steel, 0, 0, 0); film.lampFoot = add(lamp, cyl(0.18, 0.2, 0.06, 24), M.dark, 0, 0, 0);
    }
    {
      const g = film.cut, { w, h, x1, rows, left } = CUT; add(g, box(w, h, 0.08), M.panel, 0, h / 2, -0.05); for (const s of [-1, 1]) add(g, box(0.5, 0.06, 0.5), M.dark, s * (w / 2 - 0.4), 0.03, -0.05);
      film.slab = add(g, box(1, h - 0.12, 0.01), new T.MeshBasicMaterial({ color: 0x8fc8ea, transparent: true, opacity: 0.32, depthWrite: false }), 0, h / 2, 0.005, false, false);
      film.faces = [0, 1].map(() => add(g, box(0.012, h - 0.12, 0.012), plain(0xcfeaf8), x1, h / 2, 0.012, false, false));
      film.inks = { in: plain(0xffffff), r1: plain(0xffffff), r2: plain(0xffffff), sum: plain(0xe3c26b) };
      film.waves = new T.Group(); film.waves.position.z = 0.02; g.add(film.waves);
      film.lines = { in: ribbon(film.waves, 200, film.inks.in, 0.024), r1: ribbon(film.waves, 110, film.inks.r1, 0.028), r2: ribbon(film.waves, 200, film.inks.r2, 0.028), sum: ribbon(film.waves, 110, film.inks.sum, 0.036) };
      film.tags = {}; film.tips = {};
      for (const [id, text] of [['in', '들어오는 빛'], ['r1', '반사광 1'], ['r2', '반사광 2'], ['sum', '반사광 1 + 반사광 2']]) (film.tags[id] = words(film.waves, text, 0.13, left, rows[id] + (id === 'sum' ? 0.33 : 0.2), 0, id === 'sum' ? '#e3c26b' : '#e8e4d8', id === 'sum' ? 11 : 6)).material.depthWrite = false;
      for (const [id, way] of [['in', 1], ['r1', -1], ['r2', -1]]) { const tip = film.tips[id] = add(film.waves, new T.ConeGeometry(0.045, 0.12, 14), film.inks[id], left + (way > 0 ? 0.96 : 0.78), rows[id] + 0.2, 0.02, false, false); tip.rotation.z = -way * Math.PI / 2; }   // (which way each goes)
      // (advanced) seen aslant: the three rays, the normal, and under them the two waves in one row with their sum
      film.rays = new T.Group(); film.waves.add(film.rays); film.ray = { in: ribbon(film.rays, 2, film.inks.in, 0.022), r1: ribbon(film.rays, 2, film.inks.r1, 0.026), r2: ribbon(film.rays, 4, film.inks.r2, 0.026) };
      film.normal = new T.Group(); film.rays.add(film.normal); for (let x = -0.72; x < 0; x += 0.12) add(film.normal, box(0.07, 0.01, 0.004), plain(0x9aa3bd), x + 0.035, 0, 0, false, false);
      film.mix = { r1: ribbon(film.rays, 110, film.inks.r1, 0.014), r2: ribbon(film.rays, 110, film.inks.r2, 0.014) };
    }
    const look = () => (ctx.advanced ? vals().look : 0), thin = (h) => thickness(h, clockT) * cosOf(bentTo(look()));   // (thin: how thick the film counts for the light that comes and goes at this angle)
    const nowNm = () => { const id = vals().lampF; return id === 'white' ? 530 : nmOf(id); };   // (in white light the cut is drawn for the green in it)
    const filmTint = new Map();
    function filmColour(d) {   // the film's colour where it is d nm thick, the brightest as bright as the screen can be
      const id = vals().lampF; if (id !== 'white') { const q = reflectance(d, nmOf(id)) / BEST; return hue(nmOf(id)).map((c) => Math.round(c * q ** (1 / 2.2))); }
      const key = Math.round(d); if (!filmTint.has(key)) filmTint.set(key, seen((nm) => reflectance(key, nm) / BEST).map((c) => Math.round(c * 255))); return filmTint.get(key);
    }
    let filmWas = '';
    function paintFilm() {
      const key = `${vals().lampF}|${look()}|${Math.min(clockT, FILM.last).toFixed(3)}`; if (key === filmWas) return; filmWas = key;
      for (let y = 0; y < 512; y++) { film.pen.fillStyle = css(filmColour(thin(FILM.tall * (1 - (y + 0.5) / 512)))); film.pen.fillRect(0, y, 1, 1); } film.tex.needsUpdate = true;
    }
    function placeFilm() {   // side by side, or on an upright screen one above the other
      const up = tall(); film.at.set(up ? 0 : -1.75, up ? 3.95 : 1.42, up ? -0.8 : 0); film.cutAt.set(up ? 0 : 1.5, up ? 0 : 0.06, up ? 0.3 : 0); film.ring.position.copy(film.at); film.cut.position.copy(film.cutAt);
      const R = FILM.tall / 2 * CM, y = film.at.y; film.pole.scale.y = y - R; film.pole.position.y = -R - (y - R) / 2; film.foot.position.y = 0.045 - y;
      const ly = y + film.lamp.position.y; film.lampPole.scale.y = ly; film.lampPole.position.y = -ly / 2; film.lampFoot.position.y = 0.03 - ly;
    }
    // what the light nm does at the height watched, from the thickness as it is written (whole nm)
    const inFilm = (nm) => Math.round(nm / FILM.n);
    function filmAt(nm) {
      const d = Math.round(thickness(vals().h, clockT)), path = Math.round(2 * d * cosOf(bentTo(look()))), part = reflectance(path / 2, nm), q = part / BEST, back = fix(part * 100, 1);
      return { d, path, times: fix(path / inFilm(nm), 2), back, on: fix(100 - Number(back), 1), how: q > 0.9 ? '보강 간섭' : q < 0.1 ? '상쇄 간섭' : '보강과 상쇄의 사이' };
    }
    // (advanced) the rays in the cut, seen from `a` degrees: the light comes from below, one part turns back at the first face (at A), the other at the second. off: how much higher that one comes out
    function drawRays(a, t, off, both, k, phase) {
      const { left, x1, rows, amp } = CUT, up = Math.tan(a * TAU / 360), y0 = 1.525 - off / 2, low = 0.95, high = 2.1, bx = Math.max(left, x1 - (y0 - low) / up), by = y0 - (x1 - bx) * up;
      const out = (y) => { const x = Math.max(left, x1 - (high - y) / up); return [x, y + (x1 - x) * up]; }, e1 = out(y0), e2 = out(y0 + off), ways = { in: [[bx, by], [x1, y0]], r1: [[x1, y0], e1], r2: [[x1, y0], [x1 + t, y0 + off / 2], [x1, y0 + off], e2] };
      for (const [id, pts] of Object.entries(ways)) {
        film.ray[id].userData.set((i) => pts[i]); const [p, q] = pts.slice(-2), s = id === 'in' ? 0.55 : 0.6, tip = film.tips[id]; tip.position.set(p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, 0.02); tip.rotation.z = Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.PI / 2;
      }
      const put = (id, x, y) => film.tags[id].position.set(x + 0.39, y, 0), x = Math.max(left, e1[0] - 0.56); put('in', Math.min(bx, x1 - 0.76), by - 0.09); put('r2', Math.min(e2[0], x1 - 0.56), e2[1] + 0.1); put('r1', x, e1[1] - 0.1 - Math.max(0, x + 0.5 - e1[0]) * up);
      film.normal.position.set(x1, y0, 0); film.hold = [x1, y0, ...e1];
      const row = (f) => (i) => { const x = left + (x1 - left) * i / 109; return [x, rows.sum + amp * f(k * (x1 - x) - phase)]; }; film.mix.r1.userData.set(row((q) => -Math.cos(q))); film.mix.r2.userData.set(row((q) => Math.cos(both + q))); film.lines.sum.userData.set(row((q) => Math.cos(both + q) - Math.cos(q)));
    }
    function drawFilm(out) {
      const v = vals(), d = thickness(v.h, clockT), nm = nowNm(), white = v.lampF === 'white', a = look(), bent = bentTo(a), lean = Math.tan(bent * TAU / 360), size = NM * Math.min(1, 0.6 / (2 * d * NM * lean || 0.1)), t = d * size, { x1, left, rows, amp } = CUT, X2 = x1 + t, k = TAU / (nm * size), kn = k * FILM.n, phase = TAU * clockT / 2;
      paintFilm(); paintHue(film.lit, rgbOf(v.lampF)); film.eye.position.y = (v.h - FILM.tall / 2) * CM;
      film.slab.scale.x = Math.max(t, 1e-4); film.slab.position.x = x1 + t / 2; film.faces[0].position.x = x1 - 0.006; film.faces[1].position.x = X2 + 0.006;
      film.waves.visible = v.waves;
      if (v.waves) {
        const rgb = hue(nm); paintHue(film.inks.in, rgb, 0.8); paintHue(film.inks.r1, rgb); paintHue(film.inks.r2, rgb.map((c) => c + (255 - c) * 0.45));
        film.rays.visible = a > 0; for (const id of ['in', 'r1', 'r2']) film.lines[id].visible = !a;
        if (a) drawRays(a, t, 2 * t * lean, 2 * kn * t * cosOf(bent), k, phase);
        else {
          for (const [id, way] of [['in', 1], ['r1', -1], ['r2', -1]]) { film.tags[id].position.set(left + 0.39, rows[id] + 0.2, 0); film.tips[id].position.set(left + (way > 0 ? 0.96 : 0.78), rows[id] + 0.2, 0.02); film.tips[id].rotation.z = -way * Math.PI / 2; } film.hold = [x1, rows.r1, left, rows.r1];
          const r1 = (x) => -Math.cos(k * (x1 - x) - phase), r2 = (x) => (x > x1 ? Math.cos(kn * (2 * t - (x - x1)) - phase) : Math.cos(kn * 2 * t + k * (x1 - x) - phase));   // (turned over at the first face only)
          film.lines.in.userData.set((i) => { const x = left + (X2 - left) * i / 199; return [x, rows.in + amp * Math.cos(x < x1 ? k * (x - x1) - phase : kn * (x - x1) - phase)]; });
          film.lines.r1.userData.set((i) => { const x = left + (x1 - left) * i / 109; return [x, rows.r1 + amp * r1(x)]; });
          film.lines.r2.userData.set((i) => { const x = left + (X2 - left) * i / 199; return [x, rows.r2 + amp * r2(x)]; });
          film.lines.sum.userData.set((i) => { const x = left + (x1 - left) * i / 109; return [x, rows.sum + amp * (r1(x) + r2(x))]; });
        }
      }
      const p = film.at, q = film.cutAt, z = q.z + 0.03;
      name(L.lamp, true, V3(p.x + film.lamp.position.x, p.y + film.lamp.position.y + 0.2, p.z + film.lamp.position.z), `조명: ${LIGHT[v.lampF].name}${flow.hint('누르면 바뀜')}`);
      name(L.eye, true, V3(p.x + 0.12, p.y + 1.3, p.z), `관찰하는 높이 ${fix(v.h, 1)} cm${slide(p, UP, '위아래로 드래그')}`);
      name(L.thick, true, V3(q.x + x1 + t / 2, q.y + CUT.h, z), `막의 두께 ${Math.round(d)} nm`);
      const small = tall() || S.squat(); if (ctx.advanced && v.waves) name(L.look, true, V3(q.x - (small ? 1.3 : 1), q.y + CUT.h, z), `보는 각 ${a}°${Math.abs(view.camera.position.z - q.z) < 0.1 * view.camera.position.distanceTo(q) ? '' : flow.hint(small ? '드래그' : '반사광 1을 드래그')}`);
      const turn = v.turns; name(L.face1, true, V3(q.x + x1, q.y - 0.02, z), `반사면 1${turn ? ': 위상이 반대로' : ''}`); beside(L.face1, -1); name(L.face2, true, V3(q.x + X2, q.y - 0.02, z), `반사면 2${turn ? ': 위상 그대로' : ''}`); beside(L.face2, 1);
      const one = filmAt(nm), on = ctx.advanced ? `, 투과율 ${one.on} %` : '', under = tall() && !!flow.panelBox(), brief = S.squat() || under, all = `적색 ${filmAt(700).back} %, ${brief ? `녹색 ${one.back} %, ` : ''}청색 ${filmAt(440).back} %`;
      if (brief) { const inList = under || ctx.advanced; if (inList) L.thick.l.show(false); out.push(`${inList ? `막의 두께 ${one.d} nm · ` : ''}${white ? '녹색: ' : ''}경로차 = 막 속 파장의 ${one.times}배`, gold(white ? `반사율: ${all}` : `${one.how} (반사율 ${one.back} %${on})`)); return; }   // (a phone on its side: the list must leave the cut in sight, and the thickness stands over it, or in the advanced mode, where the angle stands there, in the list. An upright one with a panel open: the list must leave the film in sight)
      const green = white ? ' (단면은 백색광 가운데 녹색 530 nm)' : '';
      out.push(a ? `보는 각 ${a}° → 막 속의 굴절각 ${fix(bent, 1)}°${green}` : `막의 두께 ${one.d} nm${green}`, `막 속 파장 ${nm} nm ÷ 1.33 = ${inFilm(nm)} nm`, a ? `경로차 2 × ${one.d} nm × cos ${fix(bent, 1)}° = ${one.path} nm = 막 속 파장의 ${one.times}배` : `경로차(막 속에서 왕복한 거리) = 막 속 파장의 ${one.times}배`, gold(`${white ? '녹색: ' : ''}${one.how} (반사율 ${one.back} %${on})`));
      if (white) out.push(`반사율: ${all}`);
    }

    // ====================================== 2. the ripple tank ======================================
    // CT: units to a cm. The waves go from the bar (at the front) away from the one who looks: −z.
    const CT = 0.2, HALF = TANK.wide / 2 * CT, ZV = 2.2, ZB = ZV - TANK.before * CT, ZM = ZB - TANK.after * CT, ZE = -2.4, YW = 0.34, GRID = { w: 320, h: 304 }, GEAR = 3;   // (ZV, ZB, ZM, ZE: the bar, the barrier, the line measured, the far edge. GEAR: how much farther the hand goes than the barrier's end)
    const tank = { wave: 0, across: null };
    {
      const g = rigs.tank, glass = mat(0xb9d4e2, { roughness: 0.4, transparent: true, opacity: 0.55 }), deep = ZV + 0.2 - ZE;
      add(g, box(2 * HALF + 0.12, 0.06, deep + 0.12), M.pale, 0, 0.13, (ZV + 0.2 + ZE) / 2); for (const x of [-1, 1]) add(g, box(0.06, 0.42, deep + 0.12), glass, x * (HALF + 0.03), 0.31, (ZV + 0.2 + ZE) / 2); for (const z of [ZE - 0.03, ZV + 0.23]) add(g, box(2 * HALF, 0.42, 0.06), glass, 0, 0.31, z);
      for (const x of [-1, 1]) for (const z of [ZE + 0.2, ZV]) add(g, box(0.2, 0.1, 0.2), M.dark, x * (HALF - 0.2), 0.05, z);
      tank.data = new Uint16Array(GRID.w * GRID.h * 2); tank.tex = new T.DataTexture(tank.data, GRID.w, GRID.h, T.RGFormat, T.HalfFloatType); tank.tex.minFilter = tank.tex.magFilter = T.LinearFilter;
      // the water: bright on the crests, dark in the troughs; weak waves are drawn stronger than they are (the power 0.55)
      tank.ink = new T.ShaderMaterial({
        uniforms: { uField: { value: tank.tex }, uPhase: { value: 0 }, uFront: { value: 0 }, uHalf: { value: 0 }, uRise: { value: 1 } },
        vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        // (the water is still where the front has not come yet: uFront, cm from the bar; `way` is wayTo above)
        fragmentShader: 'uniform sampler2D uField; uniform float uPhase, uFront, uHalf, uRise; varying vec2 at;\n'
          + `void main() { float x = abs(at.x - 0.5) * ${TANK.wide.toFixed(1)}, d = at.y * ${((ZV - ZE) / CT).toFixed(2)}, y = d - ${TANK.before.toFixed(1)}, way = y < 0.0 ? d : ${TANK.before.toFixed(1)} + length(vec2(max(x - uHalf, 0.0), y));\n`
          + '  vec2 f = texture2D(uField, at).rg; float a = max(length(f), 0.0001), s = (f.x * cos(uPhase) + f.y * sin(uPhase)) / a * min(1.0, pow(a, 0.55)) * smoothstep(0.0, uRise, uFront - way);\n'
          + '  gl_FragColor = vec4(s > 0.0 ? mix(vec3(0.33, 0.55, 0.68), vec3(0.95, 0.98, 1.0), s) : mix(vec3(0.33, 0.55, 0.68), vec3(0.05, 0.17, 0.3), -s), 1.0); }',
      });
      add(g, new T.PlaneGeometry(2 * HALF, ZV - ZE).rotateX(-Math.PI / 2), tank.ink, 0, YW, (ZV + ZE) / 2, false, false); add(g, box(2 * HALF, 0.17, 0.19), mat(0x5a8db0), 0, 0.25, ZV + 0.1, false);
      // the bar that shakes, on two arms from its motor
      tank.bar = new T.Group(); g.add(tank.bar); add(tank.bar, box(2 * HALF - 0.1, 0.09, 0.1), M.dark, 0, YW + 0.05, ZV + 0.03); for (const x of [-0.6, 0.6]) add(tank.bar, box(0.05, 0.05, 0.75), M.steel, x, YW + 0.12, ZV + 0.38);
      add(g, box(1.7, 0.24, 0.4), M.box, 0, 0.12, ZV + 0.8); for (const x of [-0.6, 0.6]) add(g, box(0.05, 0.3, 0.05), M.steel, x, 0.36, ZV + 0.73);   // (low: from the front the gap is seen over it)
      tank.walls = [-1, 1].map(() => add(g, box(1, 0.3, 0.1), M.wall, 0, YW + 0.02, ZB));
      const dash = plain(0xffd27a); tank.edges = [-1, 1].map(() => { const one = new T.Group(); g.add(one); for (let z = ZB - 0.15; z > ZE + 0.05; z -= 0.2) add(one, box(0.022, 0.008, 0.11), dash, 0, YW + 0.02, z - 0.05, false, false); return one; });
      tank.rule = add(g, box(2 * HALF, 0.01, 0.018), plain(0x20283a), 0, YW + 0.012, ZM, false, false); tank.span = add(g, box(1, 0.016, 0.05), plain(0xe3a93b), 0, YW + 0.02, ZM, false, false);
      tank.ends = [-1, 1].map(() => add(g, box(0.03, 0.02, 0.2), plain(0xe3a93b), 0, YW + 0.022, ZM, false, false));
    }
    tank.calm = [-1, 1].map(() => add(rigs.tank, box(0.026, 0.01, 1), plain(0xff9c7d), 0, YW + 0.021, 0, false, false));   // (advanced) the first calm direction, on both sides
    let tankWas = '';
    function setTank() {   // the waves for this frequency and this gap: worked out once, then only turned with the time
      const v = vals(), key = `${v.freq}|${v.gap}`; if (key === tankWas) return; tankWas = key;
      const a = v.gap / 10, wave = tank.wave = rippleLength(v.freq), { w, h } = GRID, half = T.DataUtils.toHalfFloat, cm = TANK.wide / w, out = [0, 0], k = TAU / wave;
      for (let row = 0; row < h; row++) {   // (row 0: at the bar's side — the plane's own v runs from the front to the back)
        const y = (row + 0.5) / h * (ZV - ZE) / CT - TANK.before;
        for (let i = 0; i < w / 2; i++) {
          if (y < 0) { out[0] = Math.cos(k * y); out[1] = Math.sin(k * y); } else behindGap(a, wave, (i + 0.5) * cm - TANK.wide / 2, y, out);
          for (const at of [row * w + i, row * w + w - 1 - i]) { tank.data[2 * at] = half(out[0]); tank.data[2 * at + 1] = half(out[1]); }
        }
      }
      tank.tex.needsUpdate = true; tank.across = acrossTank(a, wave);
    }
    // the picture is that of the time since the bar began to shake: how far the front has come (cm), and whether the wave is there in full (a wavelength behind the front)
    const front = () => tank.wave * vals().freq * clockT / SLOW, there = (x) => front() >= wayTo(vals().gap / 10, x, TANK.after) + tank.wave, measured = () => there((tank.across.wide ?? TANK.wide) / 2);
    const wideText = (unit = ' cm') => { const w = tank.across.wide; return w === null ? `${TANK.wide}${unit} 이상` : `${fix(w, 1)}${unit}`; }, waveText = () => fix(tank.wave * 10, 1);
    function drawTank(out) {
      const v = vals(); setTank(); const phase = TAU * v.freq * clockT / SLOW, half = v.gap / 20 * CT, u = tank.ink.uniforms, all = measured();
      u.uPhase.value = (phase - TAU * (0.25 + TANK.before / tank.wave)) % TAU; u.uFront.value = front(); u.uHalf.value = v.gap / 20; u.uRise.value = tank.wave / 2;   // (the bar begins from its middle, and the water by it moves with it)
      tank.bar.position.y = 0.035 * Math.sin(phase);
      tank.walls.forEach((wall, k) => { const s = k ? 1 : -1; wall.scale.x = HALF - half; wall.position.x = s * (HALF + half) / 2; }); tank.edges.forEach((one, k) => { one.visible = v.straight; one.position.x = (k ? 1 : -1) * half; });
      const w = Math.min(TANK.wide, tank.across.wide ?? TANK.wide) * CT; tank.rule.visible = v.gauge; for (const one of [tank.span, ...tank.ends]) one.visible = v.gauge && all; tank.span.scale.x = w; tank.ends.forEach((one, k) => { one.position.x = (k ? 1 : -1) * w / 2; });
      name(L.bar, true, V3(-1.2, YW + 0.1, ZV + 0.75), `진동체 ${v.freq} Hz`); name(L.gap, true, V3(half + 0.5, YW + 0.2, ZB), `틈의 폭 ${v.gap} mm${slide(V3(0, YW, ZB), XX, '좌우로 드래그')}`); beside(L.gap, 1);
      const way = ctx.advanced ? calmWay(Number(waveText()), v.gap) : null, on = v.calm && way !== null && all, turn = (way ?? 0) * TAU / 360, long = Math.min(HALF / Math.max(Math.sin(turn), 1e-6), (ZB - ZE) / Math.cos(turn));
      tank.calm.forEach((one, k) => { const s = k ? 1 : -1; one.visible = on; one.scale.z = long; one.rotation.y = -s * turn; one.position.x = s * Math.sin(turn) * long / 2; one.position.z = ZB - Math.cos(turn) * long / 2; });
      if (on) { name(L.calm, true, V3(Math.sin(turn) * long * 0.62, YW + 0.1, ZB - Math.cos(turn) * long * 0.62), `첫 번째 잔잔한 방향 ${way}°`); beside(L.calm, 1); }
      if (v.gauge && all) name(L.wide, true, V3(0, YW + 0.05, ZM - 0.1), `진폭이 절반을 넘는 폭 ${wideText()}`);
      const wave = waveText(), under = tall() && !!flow.panelBox(), what = `진동수 ${v.freq} Hz · `, both = `파장: 틈 앞 ${wave} mm, 틈 뒤 ${wave} mm`;
      const q = ctx.advanced && `파장 ÷ 틈의 폭 = ${wave} ÷ ${v.gap} = ${fix(Number(wave) / v.gap, 2)}${way === null ? (under || S.squat() ? ' (잔잔한 방향 없음)' : ' (1보다 커서 잔잔한 방향이 없음)') : ` = sin θ, θ = ${way}°`}`;
      if (q && under) out.push(`${what}${q}`, both); else out.push(`${what}틈의 폭 ${v.gap} mm`, both, ...(q ? [q] : []));   // (an upright phone with a panel open: the list must leave the line measured in sight)
      if (!(under && v.gauge)) out.push(all ? gold(`15 cm 뒤에서 진폭이 절반을 넘는 폭 ${wideText()}`) : `15 cm 뒤에는 물결이 아직 ${there(0) ? '다 퍼지지' : '닿지'} 않음`);
    }

    // ====================================== the rail, the lamp and the screen of 3 and 4 ======================================
    // The light runs along x at the height BY. RAIL: units to a metre; SHOW: units to a mm on the screen (10 times); CARD: units to a mm of a slit or a hole (50 times).
    const BY = 1.3, RAIL = 5, SHOW = 0.1, CARD = 0.5, FACE = { w: 5.2, h: 2.4, px: 200, row: 240 }, PAPER = [24, 26, 34];
    // A board on a carriage. Its face is a picture: the light as it falls on it (in a frame that `light` fills), a rule in mm below, and what `more` adds. + is toward the front.
    function makeScreen(parent) {
      const g = new T.Group(), W = FACE.w * FACE.px, H = FACE.h * FACE.px, tex = kit.canvasTexture(W, H, () => {}), pen = tex.image.getContext('2d'); parent.add(g);
      add(g, box(0.12, FACE.h, FACE.w), M.plate, 0.06, BY, 0); add(g, box(0.6, 0.22, 1.4), M.dark, 0.06, 0.19, 0);
      add(g, new T.PlaneGeometry(FACE.w, FACE.h).rotateY(-Math.PI / 2), plain(0xffffff, { map: tex }), -0.004, BY, 0, false, false);
      return { g, paint(rows, light, more) {   // light(x, y): how much of each colour [r, g, b] (0–1) falls x mm to the side and y mm up; the picture is worked out for 2·rows lines and w px
        pen.fillStyle = css(PAPER); pen.fillRect(0, 0, W, H); const image = pen.createImageData(W, 2 * rows), data = image.data, mm = FACE.px * SHOW;
        for (let row = 0; row < rows; row++) for (let i = 0; i < W / 2; i++) {
          const c = light((i + 0.5 - W / 2) / mm, (rows - row - 0.5) / mm);
          for (const at of [row * W + i, row * W + W - 1 - i, (2 * rows - 1 - row) * W + i, (2 * rows - 1 - row) * W + W - 1 - i]) { for (let k = 0; k < 3; k++) data[4 * at + k] = PAPER[k] + (255 - PAPER[k]) * c[k]; data[4 * at + 3] = 255; }
        }
        pen.putImageData(image, 0, FACE.row - rows); pen.strokeStyle = pen.fillStyle = '#d8d2c4'; pen.lineWidth = 2; pen.textAlign = 'center'; pen.font = '26px Georgia, serif'; pen.beginPath();
        for (let x = -25; x <= 25; x++) { const px = W / 2 + x * mm; pen.moveTo(px, 394); pen.lineTo(px, x % 10 === 0 ? 428 : x % 5 === 0 ? 418 : 408); } pen.stroke();
        for (const x of [-20, -10, 0, 10, 20]) pen.fillText(String(x).replace('-', '−'), W / 2 + x * mm, 458); pen.fillText('mm', W - 40, 458); if (more) more(pen, (x) => W / 2 + x * mm); tex.needsUpdate = true;
      } };
    }
    // Where the things on the rail stand one behind the other (an upright screen, the view from the lamp's end) a name is put under its thing's foot, off the light
    const inLine = () => tall() || (ctx.view.kind === 'fixed' && ctx.view.dir === 'left'), onRail = (one, x, y, text) => { const low = inLine(); one.wantShift = low ? -0.02 : undefined; name(one, true, V3(x, low ? 0 : y, 0), text); };
    const rail = (parent, from, to) => { add(parent, box(to - from, 0.12, 0.5), M.steel, (from + to) / 2, 0.06, 0); };
    // a sheet of light that spreads from a point to a line across the beam: set(x0, z0, x1, z1, half width at x1)
    function fan(parent, ink) {
      const g = new T.BufferGeometry(), at = new T.BufferAttribute(new Float32Array(9), 3); g.setAttribute('position', at); const mesh = new T.Mesh(g, ink); mesh.frustumCulled = false; parent.add(mesh);
      return { mesh, set(x0, z0, x1, z1, half) { at.setXYZ(0, x0, BY, z0); at.setXYZ(1, x1, BY, z1 - half); at.setXYZ(2, x1, BY, z1 + half); at.needsUpdate = true; } };
    }
    const thread = (parent, ink, r) => { const one = add(parent, cyl(r, r, 1, 8), ink, 0, 0, 0, false, false), q = V3(), p = V3(); return { mesh: one, set(a, b) { p.set(...a); q.set(...b); one.scale.y = p.distanceTo(q); one.position.copy(p).add(q).multiplyScalar(0.5); one.quaternion.setFromUnitVectors(UP, q.sub(p).normalize()); } }; };

    // ====================================== 3. the single slit ======================================
    const XL = -6, XS = -3.4, RACK = { z: 2.05, y: 0.1, x: [-5.2, -3.7, -2.2], four: [-5.5, -4.1, -2.7, -1.3], turn: -1 }, SLITS = ['0.1', '0.2', '0.4'], SPOT = 1, JAW = 6, LENS = 0.2;   // (four: the places on the rack in the advanced mode, with the slit that can be set. SPOT: how far from its middle the bare beam is half as wide, mm. JAW: how much farther the hand goes than the edge of that slit. LENS: how far behind the slits the lens stands)
    const slit = { lit: plain(0xffffff), beam: plain(0xffffff, { transparent: true, opacity: 0.55, depthWrite: false }), sheet: plain(0xffffff, { transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide }), plates: {} };
    {
      const g = rigs.slit; rail(g, -7, 4.6);
      add(g, cyl(0.21, 0.21, 1.6, 24).rotateZ(Math.PI / 2), M.dark, XL, BY, 0); add(g, cyl(0.12, 0.12, 0.04, 20).rotateZ(Math.PI / 2), slit.lit, XL + 0.81, BY, 0, false, false); add(g, cyl(0.06, 0.06, BY - 0.5, 10), M.steel, XL, (BY + 0.1) / 2, 0); add(g, box(0.9, 0.2, 0.9), M.dark, XL, 0.2, 0);
      slit.ray = thread(g, slit.beam, 0.022); slit.fan = fan(g, slit.sheet);
      // the holder: a foot with two grooved posts
      add(g, box(0.5, 0.2, 1.7), M.dark, XS, 0.2, 0); for (const z of [-0.66, 0.66]) add(g, box(0.16, 1.2, 0.1), M.steel, XS, 0.8, z);
      // the rack, and the three slits: plates that stand across the beam in the holder, and in the rack face the one who looks from the start
      slit.rack = add(g, box(4.4, 0.1, 0.9), M.wood, RACK.x[1], 0.05, RACK.z);
      SLITS.forEach((id, k) => {
        const one = new T.Group(), a = Number(id) * CARD; g.add(one); slit.plates[id] = { g: one, k };
        for (const s of [-1, 1]) add(one, box((1.2 - a) / 2, 1.0, 0.05), M.black, s * (1.2 + a) / 4, 0, 0); add(one, box(a, 0.44, 0.05), M.black, 0, -0.28, 0); add(one, box(a, 0.08, 0.05), M.black, 0, 0.46, 0);   // (the slit is a real gap, 0.48 high. The plate ends a little over the beam: from the lamp's end the screen is seen over it)
        for (const s of [1, -1]) { const tag = decal(one, 0.8, 0.22, 256, (q, w, h) => { q.fillStyle = '#f3eedf'; q.font = `600 ${h * 0.75}px Georgia, serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(`${id} mm`, w / 2, h / 2); }, 0, -0.33, s * 0.028); if (s < 0) tag.rotation.y = Math.PI; }
        one.position.set(RACK.x[k], 0.6, RACK.z); one.rotation.y = RACK.turn;
      });
      {   // (advanced) the slit that can be set: two jaws that slide in a frame, each with a knob
        const one = new T.Group(); g.add(one); slit.plates.var = { g: one, k: 3 }; add(one, box(1.2, 0.44, 0.05), M.black, 0, -0.28, 0); add(one, box(1.2, 0.08, 0.05), M.black, 0, 0.46, 0); for (const s of [-1, 1]) add(one, box(0.17, 0.48, 0.05), M.black, s * 0.515, 0.18, 0);
        slit.jaws = [-1, 1].map(() => { const jaw = new T.Group(); one.add(jaw); add(jaw, box(0.42, 0.52, 0.03), M.box, 0, 0.18, 0.042); for (const z of [0.09, -0.06]) add(jaw, cyl(0.05, 0.05, 0.07, 18).rotateX(Math.PI / 2), M.wall, 0, 0.18, z); return jaw; });
        for (const s of [1, -1]) { const tag = words(one, '폭 조절', 0.2, 0, -0.33, s * 0.028, '#f3eedf', 3.6); tag.position.x = 0; if (s < 0) tag.rotation.y = Math.PI; }
        one.position.set(RACK.four[3], 0.6, RACK.z); one.rotation.y = RACK.turn;
      }
      {   // (advanced) many slits: the plate in the holder, the lens behind it, and a board on which a few of the slits are drawn large
        const many = slit.many = new T.Group(); g.add(many); slit.plate = decal(many, 1.2, 1.0, 1200, () => {}, XS, BY - 0.24, 0); slit.plate.rotation.y = -Math.PI / 2; slit.plate.material.side = T.DoubleSide;
        add(many, new T.SphereGeometry(0.62, 40, 28).scale(0.14, 1, 1), new T.MeshStandardMaterial({ color: 0xcfe6f5, transparent: true, opacity: 0.4, roughness: 0.15, depthWrite: false }), XS + LENS, BY, 0, false, false); add(many, new T.TorusGeometry(0.62, 0.025, 10, 56).rotateY(Math.PI / 2), M.steel, XS + LENS, BY, 0); add(many, cyl(0.035, 0.035, BY - 0.92, 10), M.steel, XS + LENS, (BY - 0.62 + 0.3) / 2, 0);
        slit.fans = Array.from({ length: 10 }, () => { const ink = plain(0xffffff, { transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide }); return { ink, ...fan(many, ink) }; });
        const board = new T.Group(), lean = new T.Group(); many.add(board); board.position.set(RACK.x[1], 0.04, 2.55); board.rotation.y = -0.5; board.add(lean); lean.rotation.x = -0.95; add(lean, box(3.1, 1.3, 0.06), M.panel, 0, 0.65, -0.035); add(board, box(2.6, 0.36, 0.06), M.dark, 0, 0.18, -0.62); slit.card = decal(lean, 3.0, 1.2, 1000, () => {}, 0, 0.65, 0.002);   // (it leans back: seen from above too, and the slits are seen over it from the front)
      }
      slit.screen = makeScreen(g);
    }
    // the width set (mm; 0: none), the wavelength (0: white), the light's name and its colour, of what stands in `v`
    const wideOf = (v) => (v.slit === 'none' ? 0 : v.slit === 'var' ? v.a : Number(v.slit)), wideAs = (v) => (v.slit === 'var' ? fix(v.a, 2) : v.slit), nmIn = (v) => (v.lampS === 'white' ? 0 : v.lampS === 'any' ? v.nm : nmOf(v.lampS)), lampName = (v) => (v.lampS === 'any' ? `${v.nm} nm` : LIGHT[v.lampS].name), tintOf = (v) => (v.lampS === 'any' ? hue(v.nm) : rgbOf(v.lampS));
    const homeOf = (one) => spot3.set((ctx.advanced ? RACK.four : RACK.x)[one.k] ?? RACK.four[3], 0.6, RACK.z), spot3 = V3();
    const SEAT = V3(XS, BY - 0.24, 0), slitNow = () => wideOf(vals()), nmS = () => nmIn(vals());
    const spot = (r) => Math.exp(-Math.LN2 * (r / SPOT) ** 2), tints = WHITE.map(hue), whole = [0, 1, 2].map((c) => tints.reduce((sum, one) => sum + one[c], 0));
    // how bright the screen is x mm from its middle (white: over all its wavelengths together)
    const bright = (x, v = vals()) => { const a = wideOf(v), nm = nmIn(v), L = v.far; return !a ? spot(x) : nm ? slitLight(x, a, nm, L) : WHITE.reduce((sum, one) => sum + slitLight(x, a, one, L), 0) / WHITE.length; };
    let slitWas = '', manyWas = '', shown = null, before = null, began = null;   // the setting on show, the one before the slit or the light was last changed, and the one the prediction compares with
    const setting = () => { const { slit, a, lampS, nm, far } = vals(); return { slit, a, lampS, nm, far }; }, alike = (a, b) => a && b && wideOf(a) === wideOf(b) && nmIn(a) === nmIn(b) && a.far === b.far;
    function paintSlit() {
      const v = vals(), key = [v.slit, v.a, v.lampS, v.nm, v.far, v.own, v.band].join('|'); if (key === slitWas) return; slitWas = key; manyWas = '';
      const a = slitNow(), nm = nmS(), W = FACE.w * FACE.px, mm = FACE.px * SHOW, rgb = tintOf(v).map((c) => c / 255), dim = (x) => x ** 0.55;   // (dim: the weak bands are drawn brighter than they are)
      const col = Array.from({ length: W / 2 }, (_, i) => { const x = (i + 0.5 - W / 2) / mm; if (nm || !a) return rgb.map((c) => c * dim(a ? slitLight(x, a, nm, v.far) : 1)); const s = [0, 0, 0]; WHITE.forEach((one, n) => { const q = slitLight(x, a, one, v.far); for (let c = 0; c < 3; c++) s[c] += tints[n][c] * q; }); return s.map((c, n) => dim(c / whole[n])); });
      const out = [0, 0, 0];
      slit.screen.paint(70, (x, y) => { const c = col[Math.round(x * mm + W / 2 - 0.5)], soft = a ? Math.exp(-((y / 1.3) ** 2) / 2) : dim(spot(Math.hypot(x, y))); for (let n = 0; n < 3; n++) out[n] = c[n] * soft; return out; }, (pen, px) => {
        if (v.own && a) { pen.strokeStyle = '#e3a93b'; pen.lineWidth = 2; pen.beginPath(); for (const s of [-1, 1]) { const at = px(s * a / 2); pen.moveTo(at, 120); pen.lineTo(at, 166); } pen.stroke(); }
        if (v.band && a && nm) { const half = slitWidth(a, nm, v.far) / 2; pen.strokeStyle = '#f3eedf'; pen.lineWidth = 3; pen.beginPath(); for (const s of [-1, 1]) { pen.moveTo(px(s * half), 318); pen.lineTo(px(s * half), 350); } pen.moveTo(px(-half), 334); pen.lineTo(px(half), 334); pen.stroke(); }
      });
    }
    function drawSlit(out) {
      const v = vals(), a = slitNow(), nm = nmS(), many = isMany(v), X = XS + (many ? MANY.focus : v.far) * RAIL; slit.many.visible = many; slit.rack.visible = !many; slit.rack.scale.x = ctx.advanced ? 1.17 : 1; slit.rack.position.x = ctx.advanced ? -3.53 : RACK.x[1]; for (const [id, one] of Object.entries(slit.plates)) one.g.visible = !many && (id !== 'var' || ctx.advanced);
      if (many) { drawMany(out, X); return; }
      slit.jaws.forEach((jaw, k) => { jaw.position.x = (k ? 1 : -1) * (v.a * CARD / 2 + 0.21); }); shown = setting(); if (began?.slit === v.slit) began.far = v.far; slit.screen.g.position.x = X; paintSlit(); for (const ink of [slit.lit, slit.beam, slit.sheet]) paintHue(ink, tintOf(v));
      slit.ray.set([XL + 0.83, BY, 0], [a ? XS - 0.03 : X, BY, 0]); slit.fan.mesh.visible = a > 0; if (a) slit.fan.set(XS + 0.03, 0, X - 0.01, 0, slitWidth(a, nm || 550, v.far) / 2 * SHOW);
      onRail(L.laser, inLine() ? -7 : S.squat() ? XL - 1.3 : XL, BY + 0.35, `${v.lampS === 'white' ? '전등' : '레이저'}: ${lampName(v)}${flow.hint('누르면 바뀜')}`); name(L.screen, !(tall() && flow.panelBox() && v.numbers && a), V3(X, 0, -0.9), `스크린까지 ${fix(v.far, 2)} m${slide(V3(X, 0.3, 0), XX, '드래그')}`);
      name(L.rack, Boolean(flow.hint('.')), tall() ? V3((ctx.advanced ? RACK.four : RACK.x)[0] - 0.9, 0, RACK.z + 0.1) : S.squat() ? V3(RACK.x[2] + 1.6, 0, RACK.z + 0.3) : V3(RACK.x[1], 0, RACK.z + 0.5), '슬릿을 끌어다 끼우기');
      onRail(L.slot, XS, BY + 0.28, a ? (v.own ? gold(`슬릿의 폭 ${wideAs(v)} mm`) : `슬릿의 폭 ${wideAs(v)} mm`) + (v.slit === 'var' ? slide(V3(XS, BY, 0), ZZ, '드래그') : '') : '슬릿 없음');
      if (!a) { out.push(`슬릿이 없어 ${nm ? '레이저' : '전등'}의 점만 보임`); return; }
      const W = nm ? slitWidth(a, nm, v.far) : 0; if (v.band && nm) name(L.band, true, V3(X, BY + FACE.h / 2, 0), `가운데 밝은 무늬의 폭 ${fix(W, 1)} mm`);
      out.push(`${v.lampS === 'any' ? '파장' : LIGHT[v.lampS].name}${nm ? ` ${nm} nm` : ''} · 슬릿의 폭 ${wideAs(v)} mm · 스크린까지 ${fix(v.far, 2)} m`);
      const side = ctx.advanced && S.squat();   // (a phone on its side: shorter lines, clear of the panels)
      if (ctx.advanced) { const small = tall() && !!flow.panelBox(), way = nm && `파장 ÷ 슬릿의 폭 = ${fix(nm * 1e-6 / a, 4)}`, power = `가운데의 밝기 ${fix(a * a / v.far / 0.04, 2)}배`; if (small) out[0] = `${out[0]}<br>${way ? `${way} · ` : ''}${power}`; else { if (way) out.push(`${way} = sin θ${side ? '' : ' (θ: 첫 번째 어두운 곳의 방향)'}`); out.push(`${power} (${side ? '' : '폭² ÷ 거리, 같은 빛에서 '}0.2 mm, 1 m일 때와 비교)`); } }
      out.push(gold(nm ? `가운데 밝은 무늬의 폭 ${side ? '<br>' : ''}${ctx.advanced ? `2 × ${nm} nm × ${fix(v.far, 2)} m ÷ ${wideAs(v)} mm = ` : ''}${fix(W, 1)} mm` : `가운데 밝은 무늬의 폭: ${side ? '<br>' : ''}적색 ${fix(slitWidth(a, 700, v.far), 1)} mm, 청색 ${fix(slitWidth(a, 440, v.far), 1)} mm`));
    }
    // ---------- (advanced) many slits ----------
    const countNow = () => Number(vals().count), wavesN = () => { const v = vals(), one = v.lampN; return one === 'two' ? [MANY.middle - v.off / 2, MANY.middle + v.off / 2] : [nmOf(one)]; }, orderNow = () => (isTwo(vals()) ? Number(vals().order) : 1), middleN = () => (isTwo(vals()) ? MANY.middle : wavesN()[0]);
    const lightN = (x, n = countNow(), waves = wavesN()) => waves.reduce((sum, nm) => sum + manyLight(x, n, nm), 0) / waves.length, lineWide = () => 2 * lineAt(1, middleN()) / countNow();   // (lineWide: a bright line, from dark to dark, mm)
    let cardWas = '';
    function paintMany() {
      const v = vals(), key = [v.count, v.lampN, v.off, v.order].join('|'); if (key === manyWas) return; manyWas = key; slitWas = '';   // (the two paint the same screen)
      const W = FACE.w * FACE.px, mm = FACE.px * SHOW, waves = wavesN(), n = countNow(), tint = waves.map((nm) => hue(nm).map((c) => c / 255 / (waves.length > 1 ? 1.5 : 1))), out = [0, 0, 0];
      const col = Array.from({ length: W / 2 }, (_, i) => { const x = (i + 0.5 - W / 2) / mm, light = waves.map((nm) => manyLight(x, n, nm)); return [0, 1, 2].map((c) => Math.min(1, light.reduce((sum, q, k) => sum + tint[k][c] * q, 0))); });
      slit.screen.paint(70, (x, y) => { const c = col[Math.round(x * mm + W / 2 - 0.5)], soft = Math.exp(-((y / 1.3) ** 2) / 2); for (let k = 0; k < 3; k++) out[k] = c[k] * soft; return out; }, (pen, px) => {
        if (!isTwo(v) || n < 2) return; const mid = Math.round(lineAt(orderNow(), middleN())), half = 2; pen.strokeStyle = '#e3a93b'; pen.lineWidth = 2; pen.strokeRect(px(mid - half), 168, 2 * half * mm, 144);   // (which line the name and the graph are about)
      });
    }
    function paintCard() {   // the plate as it is (50 times), and a few of its slits drawn large
      const n = countNow(), rgb = css(tintN()), key = `${n}|${rgb}`; if (key === cardWas) return; cardWas = key;
      { const c = slit.plate.material.map.image, g = c.getContext('2d'), W = c.width, H = c.height, one = W / 1.2 * CARD; g.fillStyle = '#1b1d24'; g.fillRect(0, 0, W, H); for (let k = 0; k < n; k++) g.clearRect(W / 2 + ((k - (n - 1) / 2) * MANY.apart - MANY.wide / 2) * one, H * 0.08, Math.max(1.5, MANY.wide * one), H * 0.48); g.fillStyle = '#f3eedf'; g.font = `600 ${H * 0.16}px "Noto Serif KR", serif`; g.textAlign = 'center'; g.fillText(`${n}개`, W / 2, H * 0.84); slit.plate.material.map.needsUpdate = true; }
      const c = slit.card.material.map.image, g = c.getContext('2d'), W = c.width, H = c.height, some = Math.min(n, 5), d = 150, wide = d * MANY.wide / MANY.apart, x = (k) => W / 2 + (k - (some - 1) / 2) * d;
      g.clearRect(0, 0, W, H); g.fillStyle = '#f3eedf'; g.textAlign = 'center'; g.font = '600 40px "Noto Serif KR", serif'; g.fillText(n > some ? `슬릿 ${n}개 가운데 ${some}개 (확대)` : `슬릿 ${n}개 (확대)`, W / 2, 48); g.fillStyle = '#0c0e14'; g.fillRect(60, 76, W - 120, 190); g.fillStyle = rgb; for (let k = 0; k < some; k++) g.fillRect(x(k) - wide / 2, 88, wide, 166);
      g.strokeStyle = g.fillStyle = '#e3c26b'; g.lineWidth = 4; g.font = '600 36px "Noto Serif KR", serif'; const from = x(Math.floor((some - 1) / 2)); g.beginPath(); for (const s of [-1, 1]) { g.moveTo(from + s * wide / 2, 268); g.lineTo(from + s * wide / 2, 292); } g.stroke(); g.textAlign = n > 1 ? 'right' : 'center'; g.fillText(`폭 ${MANY.wide} mm`, from + (n > 1 ? wide / 2 : 0), 336);
      if (n > 1) { const to = from + d; g.beginPath(); g.moveTo(from, 304); g.lineTo(to, 304); g.moveTo(to, 268); g.lineTo(to, 314); g.stroke(); g.textAlign = 'left'; g.fillText(`간격 ${MANY.apart} mm`, from + d / 2, 348); }
      slit.card.material.map.needsUpdate = true;
    }
    const tintN = () => { const waves = wavesN().map(hue); return [0, 1, 2].map((c) => waves.reduce((sum, one) => sum + one[c], 0) / waves.length); };
    const TOLD = { two: '구별됨', near: '구별하기 어려움', one: '구별되지 않음' }, told = (m) => TOLD[linesState(m, countNow(), vals().off)];
    function drawMany(out, X) {
      const v = vals(), n = countNow(), waves = wavesN(), two = waves.length > 1, gap = lineAt(1, middleN()), m = orderNow(); shownN = settingN(); slit.screen.g.position.x = X; paintMany(); paintCard(); for (const ink of [slit.lit, slit.beam]) paintHue(ink, tintN());
      slit.ray.set([XL + 0.83, BY, 0], [XS - 0.03, BY, 0]); slit.fan.mesh.visible = false; const x0 = XS + LENS;
      slit.fans.forEach(({ ink, mesh, set }, k) => {   // (the light of each bright line comes together from the whole lens; one slit alone: over all the screen)
        const nm = waves[k % 2], order = Math.floor(k / 2) - 2, z = lineAt(order, nm || 0) * SHOW; mesh.visible = !!nm && (n > 1 ? Math.abs(z) < FACE.w / 2 : order === 0); if (!mesh.visible) return; paintHue(ink, hue(nm)); ink.opacity = 0.28 * (n > 1 ? manyLight(lineAt(order, nm), 1, nm) : 1) / waves.length;
        if (n > 1) set(X - 0.01, z, x0, 0, 0.4); else set(XS, 0, X - 0.01, 0, FACE.w / 2 - 0.1);
      });
      const names = two ? `${waves[0]} nm와 ${waves[1]} nm` : LIGHT[v.lampN].name, low = inLine();
      onRail(L.laser, low ? -7 : S.squat() ? XL - 1.3 : XL, BY + 0.35, `레이저: ${names}${flow.hint('누르면 바뀜')}`); onRail(L.slot, XS, BY + 0.28, gold(`슬릿 ${n}개`) + flow.hint('누르면 바뀜')); if (!low) name(L.lens, !S.squat(), V3(x0 + 0.1, BY - 0.72, 0.3), '볼록 렌즈'); name(L.screen, !(tall() && flow.panelBox() && v.numbers), V3(X, 0, -0.9), `스크린까지 ${fix(MANY.focus, 2)} m (렌즈의 초점)`);
      if (two) name(L.state, n > 1, V3(X, BY + FACE.h / 2 + 0.3, 0), gold(`${m}번째 무늬: ${told(m)}`) + flow.hint('누르면 바뀜'));
      const small = tall() && !!flow.panelBox(), where = waves.map((nm) => fix(lineAt(m, nm), 1)).join(small ? ', ' : ' mm, ');
      out.push(two && small && n > 1 ? `${waves.join(', ')} nm · 슬릿 ${n}개 · ${m}번째 무늬 ${where} mm` : `${two ? names : `${names} ${waves[0]} nm`} · 슬릿 ${n}개`);
      if (n === 1) { out.push(gold('슬릿이 하나이면 여러 밝은 무늬로 나뉘지 않음')); return; }
      if (!two) { out.push(`밝은 무늬 사이의 간격 ${small ? '' : `${waves[0]} nm × 1 m ÷ ${MANY.apart} mm = `}${fix(gap, 1)} mm`, gold(`밝은 무늬의 폭 2 × ${fix(gap, 1)} mm ÷ ${n} = ${fix(lineWide(), 1)} mm`)); return; }
      if (!small) out.push(`${m}번째 무늬의 위치 ${where} mm`); out.push(`구별되려면: 몇 번째 × 슬릿의 수 ≥ ${MANY.middle} ÷ ${v.off} = ${fix(MANY.middle / v.off, 1)}`, gold([1, 2].map((k) => `${k} × ${n} = ${k * n}: ${told(k)}`).join(' · ')));
    }

    // ====================================== 4. two lamps and a round hole ======================================
    const XA = -6, XH = XA + RAIL, XP = XH + RAIL;   // (the lamps, the hole a metre behind them, the screen a metre further on)
    const KNOB = { y: BY - 0.62, go: 0.6, z: 0.62 }, knobAt = (D) => KNOB.y + (D - 0.2) / 0.3 * KNOB.go;   // the knob's lowest place, how far it goes, where on the plate
    const pair = { lit: plain(0xffffff), sheet: plain(0xffffff, { transparent: true, opacity: 0.28, depthWrite: false }) };
    {
      const g = rigs.pair; rail(g, -6.8, 4.6); add(g, box(0.7, 0.2, 0.7), M.dark, XA, 0.2, 0); add(g, box(0.22, 0.1, 1.7), M.box, XA, 0.35, 0);   // (two small lamps on posts that slide on a cross rail)
      pair.lamps = [-1, 1].map(() => { const one = new T.Group(); one.position.set(XA, 0, 0); g.add(one); add(one, cyl(0.02, 0.02, BY - 0.4, 10), M.steel, 0, (BY + 0.4) / 2 - 0.03, 0); add(one, cyl(0.05, 0.04, 0.08, 16), M.dark, 0, BY - 0.07, 0); add(one, new T.SphereGeometry(0.06, 20, 14), pair.lit, 0, BY, 0, false, false); return one; });
      pair.plate = add(g, new T.BufferGeometry(), M.black, XH, BY, 0); add(g, box(0.5, 0.2, 1.1), M.dark, XH, 0.2, 0); for (const z of [-0.7, 0.7]) add(g, cyl(0.04, 0.04, 0.5, 10), M.steel, XH, 0.3, z);
      pair.knob = new T.Group(); g.add(pair.knob); add(pair.knob, box(0.03, KNOB.go + 0.14, 0.05), M.steel, XH - 0.04, KNOB.y + KNOB.go / 2, KNOB.z); pair.grip = add(pair.knob, cyl(0.07, 0.07, 0.12, 20).rotateZ(Math.PI / 2), M.wall, XH - 0.1, KNOB.y, KNOB.z);   // (advanced: it slides up and the hole opens)
      pair.rays = [0, 1].map(() => [thread(g, pair.sheet, 0.016), thread(g, pair.sheet, 0.016)]); pair.screen = makeScreen(g); pair.screen.g.position.x = XP;
    }
    const nmP = () => nmOf(vals().lampP), sumP = (x) => { const g = vals().apart / 2; return holeLight(x - g, vals().hole, nmP()) + holeLight(x + g, vals().hole, nmP()); };
    let pairWas = '', plateWas = 0, state = null;
    function setPair() {
      const v = vals(), D = v.hole, key = `${v.apart}|${v.lampP}|${D}`; if (key === pairWas) return; pairWas = key; const g = v.apart / 2, nm = nmP(), rgb = rgbOf(v.lampP).map((c) => c / 255), out = [0, 0, 0]; state = pairState(v.apart, D, nm);
      pair.screen.paint(130, (x, y) => { const q = Math.min(1, (holeLight(Math.hypot(x - g, y), D, nm) + holeLight(Math.hypot(x + g, y), D, nm)) / state.most) ** 0.75; for (let n = 0; n < 3; n++) out[n] = rgb[n] * q; return out; });
    }
    function cutHole(D) {
      if (D === plateWas) return; plateWas = D; const s = new T.Shape(); s.moveTo(-0.9, -0.85); s.lineTo(0.9, -0.85); s.lineTo(0.9, 0.26); s.lineTo(-0.9, 0.26); s.closePath(); const o = new T.Path(); o.absarc(0, 0, D / 2 * CARD, 0, TAU, true); s.holes.push(o);
      pair.plate.geometry.dispose(); pair.plate.geometry = new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 32 }).rotateY(Math.PI / 2).translate(-0.025, 0, 0);
    }
    // (advanced) the angle between the lamps as seen from the hole, and the least that is told apart (rad): both metres are 1, so each is its length on the screen in mm ÷ 1000
    const least = () => fix(Number(fix(state.r, 1)) / 1e3, 4), between = () => fix(vals().apart / 1e3, 4);
    const SEEN = { two: '두 상이 구별됨', near: '두 상을 구별하기 어려움', one: '두 상이 하나로 보임' };
    function drawPair(out) {
      const v = vals(), z = v.apart / 2 * SHOW; setPair(); cutHole(v.hole); pair.knob.visible = ctx.advanced; pair.grip.position.y = knobAt(v.hole); for (const ink of [pair.lit, pair.sheet]) paintHue(ink, rgbOf(v.lampP)); pair.lamps.forEach((one, k) => { one.position.z = (k ? 1 : -1) * z; });
      pair.rays.forEach((two, k) => { const s = k ? 1 : -1; for (const one of two) one.mesh.visible = v.rays; two[0].set([XA, BY, s * z], [XH, BY, 0]); two[1].set([XH, BY, 0], [XP, BY, -s * z]); });
      onRail(L.src, inLine() ? XA - 0.8 : XA, BY + 0.15, `두 광원 사이의 간격 ${fix(v.apart, 1)} mm${slide(V3(XA, BY, 0), ZZ, '드래그')}`); onRail(L.hole, XH, BY + 0.27, ctx.advanced ? `구멍의 지름 ${fix(v.hole, 2)} mm${slide(V3(XH, KNOB.y, KNOB.z), UP, '손잡이 드래그')}` : `원형 구멍 (지름 ${v.hole} mm)`); name(L.state, true, V3(XP, BY + FACE.h / 2, 0), gold(SEEN[state.seen]));
      if (ctx.advanced) {
        const lamp = `${LIGHT[v.lampP].name} ${nmP()} nm`, D = fix(v.hole, 2), g = fix(v.apart, 1);
        if (tall() && flow.panelBox()) out.push(`${lamp} · 구멍의 지름 ${D} mm · 두 상의 간격 ${g} mm`, `두 광원이 벌어진 각 ${between()} rad · 최소 각 ${least()} rad`, gold(SEEN[state.seen]));
        else out.push(`${lamp} · 구멍의 지름 ${D} mm`, `두 상의 간격 ${g} mm · 가운데 밝은 원의 반지름 ${fix(state.r, 1)} mm`, `두 광원이 벌어진 각 ${g} mm ÷ 1 m = ${between()} rad`, `구별되는 최소 각 1.22 × ${nmP()} nm ÷ ${D} mm = ${least()} rad`, gold(SEEN[state.seen]));
        return;
      }
      out.push(`${LIGHT[v.lampP].name} ${nmP()} nm · 구멍의 지름 ${v.hole} mm`, `두 상의 간격 ${fix(v.apart, 1)} mm`, `상 하나의 가운데 밝은 원의 반지름 ${fix(state.r, 1)} mm`, gold(SEEN[state.seen]));
    }

    // ====================================== framing ======================================
    // what must be in sight of each scene (corners), and from where it is looked at: [theta, phi], on a wide screen and an upright one
    const ends = (x0, x1, y0, y1, z0, z1) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => V3(x, y, z))));
    const SIGHT = {
      film: () => (tall() ? [...ends(-1.5, 1.5, 2.7, 5.1, -0.8, -0.8), ...ends(-1.5, 1.5, 0, 2.35, 0.3, 0.3)] : ends(-3.2, 3.05, 0, 2.75, 0, 0)),
      tank: () => ends(-HALF, HALF, 0, 0.5, ZE, ZV + 0.8),
      slit: () => [...ends(-6.9, -6.8, 0, 1.6, 0, 0), ...ends(XS + 1.5 * RAIL, XS + 1.5 * RAIL, 0.2, 2.5, -2.2, 2.2), ...ends(-5.6, -1.9, 0, 1.4, RACK.z, RACK.z + 0.4)],
      pair: () => [...ends(-6.6, -6.4, 0, 1.6, -0.6, 0.6), ...ends(XP, XP, 0.2, 2.5, -2.2, 2.2)],
    };
    const FROM = { film: [[0.05, 1.42], [0.05, 1.42]], tank: [[0.12, 0.72], [0, 0.62]], slit: [[-0.98, 1.0], [-1.42, 0.98]], pair: [[-1.0, 1.02], [-1.42, 0.98]] };
    // (a phone on its side, the slit: the scene stands to the right, so that the button of the premise does not lie on the rack)
    function frame(turn) {
      const v = vals(), up = tall(), c = view.renderer.domElement, H = c.clientHeight || innerHeight, fixed = ctx.view.kind === 'fixed', [theta, phi] = fixed ? view.FIXED[ctx.view.dir] : FROM[v.scene][up ? 1 : 0];
      const along = fixed && ctx.view.dir === 'left' && !isTank(v) && !isFilm(v), pts = along ? ends(XS + 0.5 * RAIL, isPair(v) ? XP : XS + 1.5 * RAIL, 0, 2.6, -2.7, 2.7) : SIGHT[v.scene](), ky = S.upward(), kx = S.across(), low = H < 500, top = 1 - 2 * (up ? 130 : low ? 62 : 90) / H, foot = -1 + 2 * (up ? 215 : low ? 66 : 105) / H, left = up ? -0.93 : low && isSlit(v) && !fixed ? -0.15 : -0.86, right = up ? 0.93 : 0.92;
      const back = V3(Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta)), side = V3(Math.cos(theta), 0, -Math.sin(theta)), rise = back.clone().cross(side), at = pts.reduce((sum, p) => sum.add(p), V3()).divideScalar(pts.length), d = V3(); let r = 24;
      for (let n = 0; n < 40; n++) {   // (the camera is drawn back or up until they just fill the clear part of the screen)
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { d.copy(p).sub(at); const deep = Math.max(1, r - d.dot(back)), x = d.dot(side) / deep / kx, y = d.dot(rise) / deep / ky; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        at.addScaledVector(side, ((x0 + x1) / 2 - (left + right) / 2) * kx * r * 0.7).addScaledVector(rise, ((y0 + y1) / 2 - (top + foot) / 2) * ky * r * 0.7); r *= Math.max((x1 - x0) / (right - left), (y1 - y0) / (top - foot), 0.2) ** 0.8;
      }
      if (along) r = Math.max(r, 14);   // (from so far back the camera looks over the plates)
      const [t0, p0] = FROM[v.scene][up ? 1 : 0]; view.look({ target: at.toArray(), r: r / (up ? 1.3 : 1), ...(turn && { theta: t0, phi: p0 }) });   // (in a fixed view these are kept for the free one)
    }
    ctx.on('view', () => frame(false));

    // ====================================== the frame's events ======================================
    function start() { ctx.setPlaying(false); clockT = 0; ctx.seek(0); renew(); }
    // ---------- the predictions: an answer is marked only when a run begun after the choice has come to its end ----------
    for (const id of Object.keys(answers)) answers[id] = '';   // (the unit opened again)
    let fresh = {};   // the predictions chosen before the run that is on (or is to begin) started
    const chosen = (id) => vals()[id] && !answers[id];
    function renew() { fresh = {}; for (const [id, when] of [['topQ', isFilm], ['slitQ', isSlit], ['pairQ', isPair]]) if (when(vals()) && chosen(id)) fresh[id] = true; }   // (at the beginning of a run)
    function tell(id, answer, why, where) {
      const mine = vals()[id]; if (!fresh[id] || !chosen(id)) return; answers[id] = answer; delete fresh[id];
      ctx.set(id, mine);   // (set again: an open panel is drawn with the answer marked)
      flow.say(`${mine === answer ? '예측이 맞았습니다' : '예측과 다릅니다'} (${why})`, where, 3.5);
    }
    function forget(all = true) { fresh = {}; for (const id of Object.keys(answers)) if (all || answers[id]) { answers[id] = ''; if (vals()[id]) flow.set(id, ''); } }   // (from the beginning again: a choice that has had no answer yet stays)
    // ---------- the tables ----------
    const flat = (list) => list.map((row) => row.join()).join('|'), put = (t, rows) => { if (flat(t.rows.slice(-rows.length)) !== flat(rows)) for (const row of rows) t.add(row); };   // (the same again: no new lines)
    function record1() {
      const v = vals(); put(ctx.tables.log1, (v.lampF === 'white' ? ['red', 'green', 'blue'] : [v.lampF]).map((id) => { const one = filmAt(nmOf(id)); return [fix(v.h, 1), String(one.d), LIGHT[id].name, String(look()), one.times, one.back, one.how]; }));
    }
    function record2() {
      const v = vals(); setTank(); if (!measured()) { flow.say('물결이 15 cm 뒤까지 다 퍼진 뒤에 기록해 주세요', V3(0, YW + 0.1, (ZB + ZM) / 2), 2.5); return; }
      put(ctx.tables.log2, [[String(v.freq), waveText(), String(v.gap), fix(Number(waveText()) / v.gap, 2), String(calmWay(Number(waveText()), v.gap) ?? '없음'), wideText('')]]);
    }
    function record3() {
      const v = vals(), a = slitNow(); if (!a) { flow.say('슬릿을 끼운 뒤에 기록해 주세요', saySlit(), 2.5); return; }
      put(ctx.tables.log3, (v.lampS === 'white' ? ['red', 'green', 'blue'] : [v.lampS]).map((id) => { const nm = id === 'any' ? v.nm : nmOf(id); return [id === 'any' ? '파장 조절' : LIGHT[id].name, String(nm), wideAs(v), fix(v.far, 2), fix(slitWidth(a, nm, v.far), 1)]; }));
    }
    function record5() { const v = vals(), n = countNow(), two = isTwo(v), waves = wavesN(); put(ctx.tables.log5, [[waves.join(', '), String(n), n > 1 ? waves.map((nm) => fix(lineAt(1, nm), 1)).join(', ') : '–', n > 1 ? fix(lineWide(), 1) : '–', two && n > 1 ? told(1) : '–', two && n > 1 ? told(2) : '–']]); }
    // The prediction of the slit: answered when, with the same light and the screen at the same place, a narrower slit is put in than the one it began with
    function compare() {
      const now = setting(); if (!wideOf(now)) return;   // (between two plates the holder is empty)
      if (began && nmIn(began) === nmIn(now) && began.far === now.far && wideOf(now) < wideOf(began)) { if (now.slit === 'var' && began.slit === 'var' && wideOf(began) - wideOf(now) < 0.045) return; tell('slitQ', 'wide', '슬릿이 좁을수록 빛이 더 넓게 퍼집니다', saySlit()); }   // (the slit that is set by hand: once it is 0.05 mm narrower)
      began = now;
    }
    function record4() { const v = vals(); setPair(); put(ctx.tables.log4, [[LIGHT[v.lampP].name, String(nmP()), fix(v.hole, 2), fix(v.apart, 1), fix(state.r, 1), least(), { two: '구별됨', near: '구별하기 어려움', one: '하나로 보임' }[state.seen]]]); }
    // The prediction of the two lamps: answered when, in light of one colour, the two pictures have stood apart and then become one (while it plays: once it has stopped)
    let split = null;   // the colour and the hole with which they stood apart
    function merge(still) {
      const v = vals(), same = `${v.lampP}|${v.hole}`; if (!isPair(v) || !fresh.pairQ) return; setPair();
      if (state.seen === 'two') split = same; else if (split !== same) split = null; else if (state.seen === 'one' && still) tell('pairQ', 'one', '두 회절 무늬가 겹칩니다', sayPair());
    }
    ctx.on('action', (id) => { ({ rec1: record1, rec2: record2, rec3: record3, rec4: record4, rec5: record5 })[id]?.(); });
    const flow = createFlow({ ctx, T, stage: S, view, names: L, tip: L.tip, again: () => { moved = true; }, on: {
      scene() { forget(); before = null; beforeN = null; grab = null; start(); playable(); frame(true); },
      change(id) {
        if (id === 'topQ') { answers.topQ = ''; delete fresh.topQ; if (vals().topQ) { if (clockT < 1e-9) fresh.topQ = true; else flow.say('"처음으로"를 누르고 재생해 보세요', sayFilm(), 2.5); } }
        if (id === 'slitQ') { answers.slitQ = ''; delete fresh.slitQ; began = null; if (vals().slitQ) { fresh.slitQ = true; compare(); if (!began || wideOf(began) < 0.105) flow.say('넓은 슬릿을 끼운 뒤 좁은 슬릿으로 바꿔 보세요', saySlit(), 2.5); } }
        if (id === 'pairQ') { answers.pairQ = ''; delete fresh.pairQ; split = null; if (vals().pairQ) { fresh.pairQ = true; merge(false); if (!split) flow.say('두 상이 구별되는 간격에서 시작해 보세요', sayPair(), 2.5); } }
        if (id === 'apart' || id === 'lampP' || id === 'hole') merge(!flow.isPlaying());
        if (id === 'holes') { forget(); flow.hush(); grab = null; start(); playable(); }
        if (id === 'count' || id === 'lampN' || id === 'off') { if (shownN && !same(shownN, settingN())) beforeN = shownN; shownN = settingN(); }
        if (['slit', 'lampS', 'a', 'nm'].includes(id)) { const now = performance.now(), on = lately.id === id && now - lately.at < 1200; lately = { id, at: now }; if (shown && shown.slit !== 'none' && !((id === 'a' || id === 'nm') && on)) before = shown; if (shown?.slit === 'var' && !ctx.advanced) began = null; shown = setting(); compare(); }   // (the slit set by hand is put away with the advanced mode: that is no trial)
      },
      mode(advanced) {   // what belongs to the advanced mode alone is let go, and what was found with it
        if (!advanced) {
          if (isMany(vals())) { forget(); start(); } for (const [id, x] of Object.entries(ONLY)) flow.set(id, x); before = beforeN = shownN = null; began = null; if (isOne(vals())) compare(); playable();
          const three = ctx.tables.log3, old = three.rows.filter((row) => row[2].length < 4 && row[0] !== '파장 조절'); if (old.length < three.rows.length) { three.clear(); for (const row of old) three.add(row); } ctx.tables.log5.clear();
          for (const [id, k, own] of [['log1', 3, '0'], ['log4', 2, fix(ONLY.hole, 2)]]) { const t = ctx.tables[id], rows = t.rows.filter((row) => row[k] === own); if (rows.length < t.rows.length) { t.clear(); for (const row of rows) t.add(row); } }
        }
        flow.restore(); moved = true;
      },
      reset() { forget(false); flow.hush(); before = null; beforeN = null; grab = null; began = null; split = null; start(); if (isOne(vals())) reach('far', START.far); if (isPair(vals())) reach('apart', START.apart); if (isOne(vals())) compare(); merge(false); },
    } });
    const sayFilm = () => V3(film.at.x, film.at.y - 0.55, film.at.z + 0.1);   // (low on the film: its top stays in sight)
    const playable = () => ctx.setPlayable(!isMany(vals()));   // (many slits: nothing goes on, the screen stays in the lens's focus)
    let lately = {}, shownN = null, beforeN = null;   // the slider last moved and when; the setting of the many slits on show, and the one before it
    const settingN = () => ({ n: countNow(), waves: wavesN() }), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    // over the screen, so that the pattern, its scale and its width stay in sight; on a phone, where there is no room above it, on the bare table
    const over = (X) => V3(X, BY + FACE.h / 2 + 0.3, 0), saySlit = () => (S.squat() ? V3(-3.4, 0, RACK.z + 1.9) : over(XS + vals().far * RAIL)), sayPair = () => (S.squat() ? V3(XP - 1, 0, 2.6) : tall() ? V3(XP - 1.3, 0, 0) : over(XP));
    const reach = (id, to) => { if (!ctx.locked.has(id)) flow.set(id, to); };
    // what playing does: the film thins, the waves go on, the screen draws back, the two lamps come together; each but the waves comes to an end
    const ENDS = { far: 1.5, apart: 0.5 };
    let run = null;   // the slider that playing moves: { id, from, t }
    ctx.on('play', (on) => {
      if (!on) { run = null; merge(true); return; } const v = vals();
      if (isFilm(v) && clockT >= FILM.last) { clockT = 0; ctx.seek(0); renew(); }
      const id = isOne(v) ? 'far' : isPair(v) ? 'apart' : null; if (!id) return;
      if (ctx.locked.has(id)) { ctx.setPlaying(false); flow.say('잠금', id === 'far' ? V3(XS + v.far * RAIL, 2.6, 0) : V3(XA, 2.1, 0)); return; }
      if (Math.abs(v[id] - ENDS[id]) < 1e-9) { clockT = 0; ctx.seek(0); flow.set(id, id === 'far' ? 0.5 : START.apart); } run = { id, at: vals()[id] };
    });
    ctx.on('tick', (t, dt) => {
      clockT = t; moved = true; const v = vals();
      if (isFilm(v) && t >= FILM.last) { clockT = FILM.last; ctx.seek(FILM.last); ctx.setPlaying(false); tell('topQ', 'dark', '두 반사광이 상쇄 간섭합니다', sayFilm()); }
      const id = isOne(v) ? 'far' : isPair(v) ? 'apart' : null, still = isMany(v) || (id && (ctx.locked.has(id) || Math.abs(v[id] - ENDS[id]) < 1e-9)); if (still && dt) { clockT = Math.max(0, t - dt); ctx.seek(clockT); }   // (nothing is left to move: the clock stands too)
      if (!id || !dt || still) return;
      const to = ENDS[id], from = run && run.id === id && Math.abs(run.at - v[id]) < 0.06 ? run.at : v[id], at = id === 'far' ? Math.min(to, from + 0.1 * dt) : Math.max(to, from - 0.6 * dt); if (run) run.at = at;
      flow.set(id, Number(at.toFixed(id === 'far' ? 2 : 1))); merge(false); if (at === to) ctx.setPlaying(false);
    });

    // ====================================== handling ======================================
    let grab = null; const hit = V3(), seg = [V3(), V3()], face = new T.Plane(), spare = V3();
    const near = (r, a, b = a) => Math.sqrt(Math.max(0, r.distanceSqToSegment(seg[0].set(...a), seg[1].set(...b))));
    const next = (id) => { const list = ctx.spec.menus.vars.find((one) => one.id === id).options.filter((one) => !one.advanced || ctx.advanced).map((one) => one.id), at = spare.set(0, 0, 0); if (ctx.locked.has(id)) { flow.say('잠금', at.copy(L[{ lampF: 'lamp', lampS: 'laser', lampN: 'laser', count: 'slot', order: 'state', lampP: 'src' }[id]].base)); return; } ctx.set(id, list[(list.indexOf(vals()[id]) + 1) % list.length]); };
    const px = (p) => { const c = view.renderer.domElement, q = spare.copy(p).project(view.camera); return [q.x * c.clientWidth / 2, -q.y * c.clientHeight / 2]; }, gapOn = (a, b) => { const [x, y] = px(a), [u, w] = px(b); return Math.hypot(x - u, y - w); };
    // each thing that slides: which slider, along what, how far for one step
    const slider = (id) => ctx.spec.menus.vars.find((one) => one.id === id);
    view.setTool({
      pick(r) {
        const v = vals(), list = [];
        if (isFilm(v)) { const p = film.at, y = p.y + film.eye.position.y, l = film.lamp.position; list.push({ id: 'h', d: near(r, [p.x - 0.25, y, p.z], [p.x + 0.25, y, p.z]) - 0.16, dir: UP, at: V3(p.x, y, p.z), per: CM * 0.1, step: 0.1 }, { id: 'lampF', press: true, d: near(r, [p.x + l.x, p.y + l.y, p.z + l.z]) - 0.2 }); if (ctx.advanced && v.waves && film.hold) { const q = film.cutAt, [ax, ay, bx, by] = film.hold, z = q.z + 0.03; list.push({ id: 'look', ray: V3(q.x + ax, q.y + ay, z), d: near(r, [q.x + (ax + bx) / 2, q.y + (ay + by) / 2, z], [q.x + bx, q.y + by, z]) - 0.09 }); } }
        if (isTank(v)) for (const s of [-1, 1]) { const x = s * v.gap / 20 * CT; list.push({ id: 'gap', d: near(r, [x + s * 0.05, YW + 0.1, ZB], [x + s * 0.7, YW + 0.1, ZB]) - 0.14, dir: XX, at: V3(x, YW + 0.1, ZB), per: s * 0.25 * CT * GEAR, step: 5 }); }
        if (isMany(v)) { const X = XS + MANY.focus * RAIL; list.push({ id: 'lampN', press: true, d: near(r, [XL - 0.7, BY, 0], [XL + 0.7, BY, 0]) - 0.3 }, { id: 'count', press: true, d: near(r, [XS, BY - 0.4, 0], [XS, BY + 0.1, 0]) - 0.5 }); if (isTwo(v) && countNow() > 1) list.push({ id: 'order', press: true, d: near(r, [X, BY + 0.5, -1.8], [X, BY + 0.5, 1.8]) - 0.6 }); }
        if (isOne(v)) {
          if (v.slit === 'var') for (const s of [-1, 1]) { const z = s * (v.a * CARD / 2 + 0.21); list.push({ id: 'a', d: near(r, [XS, BY - 0.06, z]) - 0.45, dir: ZZ, at: V3(XS, BY, z), per: s * 0.01 * CARD / 2 * JAW, step: 0.01 }); }   // (by its jaws; lower down the plate itself is taken)
          for (const [id, one] of Object.entries(slit.plates)) { if (!one.g.visible) continue; const p = one.g.position; list.push({ id: 'slit', plate: id, d: near(r, [p.x, p.y - 0.4, p.z], [p.x, p.y + 0.4, p.z]) - 0.42 }); }
          const X = XS + v.far * RAIL; list.push({ id: 'far', d: Math.min(near(r, [X, 0.3, -0.6], [X, 0.3, 0.6]) - 0.3, near(r, [X, BY - 0.9, -1.6], [X, BY - 0.9, 1.6]) - 0.3, near(r, [X, BY + 0.9, -1.6], [X, BY + 0.9, 1.6]) - 0.35), dir: XX, at: V3(X, 0.3, 0), per: 0.05 * RAIL, step: 0.05 }, { id: 'lampS', press: true, d: near(r, [XL - 0.7, BY, 0], [XL + 0.7, BY, 0]) - 0.3 });
        }
        if (isPair(v)) for (const s of [-1, 1]) { const z = s * v.apart / 2 * SHOW; list.push({ id: 'apart', d: near(r, [XA, BY, z]) - 0.28, dir: ZZ, at: V3(XA, BY, z), per: s * 0.05 * SHOW * 2, step: 0.2, or: 'lampP' }); }
        if (isPair(v) && ctx.advanced) { const y = knobAt(v.hole); list.push({ id: 'hole', d: near(r, [XH - 0.1, y, KNOB.z]) - 0.26, dir: UP, at: V3(XH - 0.1, y, KNOB.z), per: KNOB.go / 30, step: 0.01 }); }
        const best = list.sort((a, b) => a.d - b.d)[0]; return best && best.d < 0.04 ? best : null;
      },
      cursor: (grip) => (grip ? (grip.press ? 'pointer' : 'grab') : ''),
      start(grip, r) {
        grab = { ...grip, moved: false };
        if (grip.plate) { const p = slit.plates[grip.plate].g.position; face.setFromNormalAndCoplanarPoint(view.camera.getWorldDirection(spare), p); if (!r.intersectPlane(face, hit)) return false; grab.off = p.clone().sub(hit); grab.from = p.clone(); }
        if (grip.dir) { const x = S.along(r, grip.at, grip.dir); if (x === null) return false; grab.x0 = x; grab.v0 = vals()[grip.id]; } return true;
      },
      move(r) {
        moved = true;
        if (grab.plate) { if (!r.intersectPlane(face, hit)) return; hit.add(grab.off); if (!grab.moved && hit.distanceTo(grab.from) < 0.08) return; if (ctx.locked.has('slit')) { if (!grab.moved) flow.say('잠금', grab.from.clone().add(UP)); grab.moved = true; return; } grab.moved = true; grab.to = hit.clone(); grab.to.y = Math.max(0.55, grab.to.y); return; }
        if (grab.ray) {   // (the ray is turned about the place where it leaves the film)
          face.setFromNormalAndCoplanarPoint(ZZ, grab.ray); if (!r.intersectPlane(face, hit)) return; grab.moved = true; const to = clamp(Math.round(Math.atan2(hit.y - grab.ray.y, Math.max(grab.ray.x - hit.x, 0.01)) * 36 / TAU) * 10, 0, 60);
          if (to === vals().look) return; if (ctx.locked.has('look')) { flow.say('잠금', grab.ray.clone().add(UP)); return; } ctx.set('look', to); return;
        }
        if (!grab.dir) return; const x = S.along(r, grab.at, grab.dir); if (x === null) return; if (!grab.moved && Math.abs(x - grab.x0) < 0.02) return; grab.moved = true;
        const { min, max } = slider(grab.id), to = Number(clamp(Math.round((grab.v0 + (x - grab.x0) / grab.per * grab.step) / grab.step) * grab.step, min, max).toFixed(2)); if (to === vals()[grab.id]) return;
        if (ctx.locked.has(grab.id)) { flow.say('잠금', grab.at.clone().add(UP)); return; } ctx.setPlaying(isFilm(vals()) || isTank(vals()) ? flow.isPlaying() : false); ctx.set(grab.id, to);
      },
      end() {
        const held = grab; grab = null; moved = true; if (!held) return;
        if (held.press) next(held.id); else if (held.or && !held.moved) next(held.or);
        else if (held.plate && !ctx.locked.has('slit')) { const v = vals(), p = held.to, inPlace = !held.moved ? v.slit !== held.plate : gapOn(p, SEAT) < gapOn(p, homeOf(slit.plates[held.plate])); if (inPlace && v.slit !== held.plate) ctx.set('slit', held.plate); if (!inPlace && v.slit === held.plate) ctx.set('slit', 'none'); }
      },
    });

    // ====================================== graphs ======================================
    const PALE = '#e9dcc0', SKY = '#8fb8f5', WARM = '#f0a58f', gold = (text) => `<span style="color: ${GOLD}">${text}</span>`;
    const legend = (gr, size, items) => { let x = 0; gr.textAlign = 'left'; for (const [text, color] of items) { gr.fillStyle = color; gr.fillText(text, x, size * 0.75); x += gr.measureText(text).width + size * 0.8; } };
    const sample = (x0, x1, n, f) => Array.from({ length: n + 1 }, (_, k) => x0 + (x1 - x0) * k / n).map((x) => [x, f(x)]), pale = (rgb) => css(rgb.map((c) => c + (255 - c) * 0.35)), ink = (id) => pale(rgbOf(id));
    ctx.pictures.thickG = {   // the wedge as it is, and (dashed) as it was at first
      key: () => `${clockT}|${vals().h}`,
      paint(gr, w, h, size) {
        const v = vals(), down = size * 1.3; legend(gr, size, [['지금', SKY], ['처음', WARM]]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: 10, y0: 0, y1: 1200, xTicks: [0, 2, 4, 6, 8, 10], yTicks: [0, 400, 800, 1200], xName: '높이 (cm)', yName: '막의 두께 (nm)', pad: 1.2, read: { x: 1, y: 0 } });
        if (clockT) line(gr, sample(0, 10, 100, (x) => thickness(x, 0)), on.px, on.py, WARM, 1.5, [4, 4]); line(gr, sample(0, 10, 200, (x) => thickness(x, clockT)), on.px, on.py, SKY, 2.4); dot(gr, on.px(v.h), on.py(thickness(v.h, clockT)), size * 0.3, GOLD); gr.restore();
      },
    };
    ctx.pictures.filmG = {   // how much comes back at each height, for the light in use (white: three of its colours)
      key: () => `${clockT}|${vals().lampF}|${vals().h}|${look()}`,
      paint(gr, w, h, size) {
        const v = vals(), ids = v.lampF === 'white' ? ['red', 'green', 'blue'] : [v.lampF], down = size * 1.3; legend(gr, size, ids.map((id) => [LIGHT[id].name, ink(id)])); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: 10, y0: 0, y1: 8, xTicks: [0, 2, 4, 6, 8, 10], yTicks: [0, 2, 4, 6, 8], xName: '높이 (cm)', yName: '반사율 (%)', pad: 1.2, read: { x: 1, y: 1 } });
        for (const id of ids) { line(gr, sample(0, 10, 400, (x) => reflectance(thin(x), nmOf(id)) * 100), on.px, on.py, ink(id), 2.2); dot(gr, on.px(v.h), on.py(Number(filmAt(nmOf(id)).back)), size * 0.3, GOLD); } gr.restore();
      },
    };
    ctx.pictures.specG = {   // (advanced) at the height watched: how much of each wavelength comes back
      key: () => `${clockT}|${vals().lampF}|${vals().h}|${look()}`,
      paint(gr, w, h, size) {
        const v = vals(), ids = v.lampF === 'white' ? ['red', 'green', 'blue'] : [v.lampF], d = filmAt(530).path / 2, back = (nm) => reflectance(d, nm) * 100;
        const on = axes(gr, w, h, size, { x0: 400, x1: 700, y0: 0, y1: 8, xTicks: [400, 500, 600, 700], yTicks: [0, 2, 4, 6, 8], xName: '파장 (nm)', yName: '반사율 (%)', pad: 1.2, read: { x: 0, y: 1 } });
        const pts = sample(400, 700, 300, back); for (let k = 0; k < 300; k += 5) line(gr, pts.slice(k, k + 6), on.px, on.py, css(hue(402.5 + k).map((c) => c + (255 - c) * 0.35)), 2.4); for (const id of ids) dot(gr, on.px(nmOf(id)), on.py(back(nmOf(id))), size * 0.3, GOLD);
      },
    };
    ctx.pictures.tankG = {   // the amplitude along the line measured
      key: () => { setTank(); return `${ctx.advanced && vals().calm}|${vals().freq}|${vals().gap}|${tank.across.pts.filter(([x]) => there(x)).length}`; },
      paint(gr, w, h, size) {
        setTank(); const { pts, most, wide } = tank.across, top = most > 0.8 ? 1.2 : most > 0.4 ? 0.8 : 0.4, on = axes(gr, w, h, size, { x0: -12, x1: 12, y0: 0, y1: top, xTicks: [-12, -6, 0, 6, 12], yTicks: [0, top / 2, top], fx: (x) => tidy(x).replace('-', '−'), xName: '위치 (cm)', yName: '진폭', pad: 1.2, read: { x: 1, y: 2 } });
        const way = ctx.advanced && vals().calm && measured() ? calmWay(Number(waveText()), vals().gap) : null, side = way === null ? 99 : TANK.after * Math.tan(way * TAU / 360); if (side < 12) for (const s of [-1, 1]) line(gr, [[s * side, 0], [s * side, top]], on.px, on.py, '#ff9c7d', 1.2, [2, 3]);   // (where the first calm direction crosses the line)
        if (measured()) line(gr, [[-12, most / 2], [12, most / 2]], on.px, on.py, WARM, 1.2, [4, 4]); const come = pts.filter(([x]) => there(x)); if (come.length > 1) line(gr, [...come].reverse().map(([x, y]) => [-x, y]).concat(come.slice(1)), on.px, on.py, SKY, 2.4); if (wide && measured()) for (const s of [-1, 1]) dot(gr, on.px(s * wide / 2), on.py(most / 2), size * 0.3, GOLD);
      },
    };
    ctx.pictures.slitG = {
      key: () => JSON.stringify([setting(), before]),
      paint(gr, w, h, size) {   // (dashed and faint: the pattern before the slit or the light was changed)
        const v = vals(), old = before && !alike(before, setting()) ? before : null, called = (one) => `${lampName(one)}, ${one.slit === 'none' ? '슬릿 없음' : `${wideAs(one)} mm`}${old.far === v.far ? '' : `, ${fix(one.far, 2)} m`}`;
        const keys = old ? [[`지금: ${called(v)}`, pale(tintOf(v))], [`이전: ${called(old)}`, PALE]] : [], rows = !old ? 0 : keys.reduce((sum, [text]) => sum + gr.measureText(text).width + size * 0.8, 0) > w ? 2 : 1, down = rows * size * 1.3;
        if (rows === 1) legend(gr, size, keys); if (rows === 2) keys.forEach((one, k) => { gr.save(); gr.translate(0, k * size * 1.3); legend(gr, size, [one]); gr.restore(); }); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: -24, x1: 24, y0: 0, y1: 1, xTicks: [-20, -10, 0, 10, 20], yTicks: [0, 0.5, 1], fx: (x) => tidy(x).replace('-', '−'), xName: '위치 (mm)', yName: '조도', pad: 1.2, read: { x: 1, y: 2 } });
        if (old) { gr.globalAlpha = 0.6; line(gr, sample(-24, 24, 960, (x) => bright(x, old)), on.px, on.py, PALE, 1.3, [4, 4]); gr.globalAlpha = 1; } line(gr, sample(-24, 24, 960, (x) => bright(x)), on.px, on.py, pale(tintOf(v)), 2.2); gr.restore();
      },
    };
    ctx.pictures.widthG = {   // the three plates, for the light in use (white: three of its colours) and the screen where it is
      key: () => JSON.stringify([setting(), ctx.advanced]),
      paint(gr, w, h, size) {
        const v = vals(), all = v.lampS === 'white' ? ['red', 'green', 'blue'].map((id) => [LIGHT[id].name, nmOf(id)]) : [[lampName(v), nmIn(v)]], down = size * 1.3; legend(gr, size, [...all.map(([text, nm]) => [text, pale(hue(nm))]), [`스크린까지 ${fix(v.far, 2)} m`, PALE]]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: 0.5, y0: 0, y1: 24, xTicks: [0, 0.1, 0.2, 0.3, 0.4, 0.5], yTicks: [0, 8, 16, 24], xName: '슬릿의 폭 (mm)', yName: '무늬의 폭 (mm)', pad: 1.2, read: { x: ctx.advanced ? 2 : 1, y: 1 } });
        for (const [, nm] of all) {
          const wide = (a) => slitWidth(a, nm, v.far), color = pale(hue(nm)); line(gr, ctx.advanced ? sample(0.1, 0.4, 30, wide) : sample(wide(1) / 24, 0.5, 200, wide), on.px, on.py, color, 1.4, null, ctx.advanced ? undefined : false);   // (basic: the curve only joins the plates' points, and a press reads the points)
          for (const one of SLITS) dot(gr, on.px(Number(one)), on.py(wide(Number(one))), size * (one === v.slit ? 0.34 : 0.24), one === v.slit ? GOLD : color); if (v.slit === 'var') dot(gr, on.px(v.a), on.py(wide(v.a)), size * 0.34, GOLD);
        }
        gr.restore();
      },
    };
    ctx.pictures.manyG = {   // (advanced; dashed and faint: before the count or the light was changed)
      key: () => JSON.stringify([settingN(), beforeN]),
      paint(gr, w, h, size) {
        const now = settingN(), old = beforeN && !same(beforeN, now) ? beforeN : null, called = (one) => `${one.waves.join(', ')} nm, ${one.n}개`, keys = [[`지금: ${called(now)}`, pale(tintN())], ...(old ? [[`이전: ${called(old)}`, PALE]] : [])], rows = keys.reduce((sum, [text]) => sum + gr.measureText(text).width + size * 0.8, 0) > w ? 2 : 1, down = rows * size * 1.3;
        if (rows === 1) legend(gr, size, keys); else keys.forEach((one, k) => { gr.save(); gr.translate(0, k * size * 1.3); legend(gr, size, [one]); gr.restore(); }); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: -24, x1: 24, y0: 0, y1: 1, xTicks: [-20, -10, 0, 10, 20], yTicks: [0, 0.5, 1], fx: (x) => tidy(x).replace('-', '−'), xName: '위치 (mm)', yName: '조도', pad: 1.2, read: { x: 1, y: 2 } });
        if (old) { gr.globalAlpha = 0.6; line(gr, sample(-24, 24, 2400, (x) => lightN(x, old.n, old.waves)), on.px, on.py, PALE, 1.2, [4, 4]); gr.globalAlpha = 1; } line(gr, sample(-24, 24, 2400, (x) => lightN(x)), on.px, on.py, pale(tintN()), 1.8); gr.restore();
      },
    };
    ctx.pictures.zoomG = {   // (advanced) about the line watched: each wavelength's own, and the two together
      key: () => JSON.stringify([settingN(), vals().order]),
      paint(gr, w, h, size) {
        const waves = wavesN(), n = countNow(), m = orderNow(), mid = Math.round(lineAt(m, middleN())), two = waves.length > 1, down = size * 1.3; legend(gr, size, [[n > 1 ? `${m}번째 무늬` : '스크린의 일부', PALE], ...waves.map((nm) => [`${nm} nm`, pale(hue(nm))]), ...(two ? [['합', GOLD]] : [])]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: mid - 2, x1: mid + 2, y0: 0, y1: m > 1 ? 0.5 : 1, xTicks: [-2, -1, 0, 1, 2].map((k) => mid + k), yTicks: m > 1 ? [0, 0.25, 0.5] : [0, 0.5, 1], xName: '위치 (mm)', yName: '조도', pad: 1.2, read: { x: 1, y: 2 } });
        for (const nm of waves) line(gr, sample(mid - 2, mid + 2, 600, (x) => manyLight(x, n, nm) / waves.length), on.px, on.py, pale(hue(nm)), two ? 1.5 : 2.2); if (two) line(gr, sample(mid - 2, mid + 2, 600, (x) => lightN(x)), on.px, on.py, GOLD, 2.4); gr.restore();
      },
    };
    ctx.pictures.leastG = {   // (advanced) the least angle told apart, and the two lamps as they stand: above the curve they are told apart
      key: () => `${vals().apart}|${vals().lampP}|${vals().hole}`,
      paint(gr, w, h, size) {
        const v = vals(), at = (D) => holeRadius(D, nmP()) / 1e3, down = size * 1.3; legend(gr, size, [[`최소 각 (${LIGHT[v.lampP].name} ${nmP()} nm)`, ink(v.lampP)], ['두 광원', GOLD]]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: 0.5, y0: 0, y1: 0.01, xTicks: [0, 0.1, 0.2, 0.3, 0.4, 0.5], yTicks: [0, 0.002, 0.004, 0.006, 0.008, 0.01], xName: '구멍의 지름 (mm)', yName: '각 (rad)', pad: 1.6, read: { x: 2, y: 4 } });
        line(gr, sample(0.2, 0.5, 30, at), on.px, on.py, ink(v.lampP), 2.2); dot(gr, on.px(v.hole), on.py(at(v.hole)), size * 0.26, ink(v.lampP)); dot(gr, on.px(v.hole), on.py(v.apart / 1e3), size * 0.34, GOLD); gr.restore();
      },
    };
    ctx.pictures.pairG = {   // each lamp's own, and the two together
      key: () => `${vals().apart}|${vals().lampP}|${vals().hole}`,
      paint(gr, w, h, size) {
        const g = vals().apart / 2, down = size * 1.3; legend(gr, size, [['광원 1', SKY], ['광원 2', WARM], ['합', GOLD]]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: -12, x1: 12, y0: 0, y1: 2, xTicks: [-10, -5, 0, 5, 10], yTicks: [0, 1, 2], fx: (x) => tidy(x).replace('-', '−'), xName: '위치 (mm)', yName: '조도', pad: 1.2, read: { x: 1, y: 2 } });
        line(gr, sample(-12, 12, 480, (x) => holeLight(x - g, vals().hole, nmP())), on.px, on.py, SKY, 1.5); line(gr, sample(-12, 12, 480, (x) => holeLight(x + g, vals().hole, nmP())), on.px, on.py, WARM, 1.5); line(gr, sample(-12, 12, 480, sumP), on.px, on.py, GOLD, 2.4); gr.restore();
      },
    };

    // ---------- the picture ----------
    function draw() {
      const v = vals(), out = []; for (const [id, g] of Object.entries(rigs)) g.visible = id === v.scene; for (const one of Object.values(L)) if (one !== L.tip) one.l.show(false);
      if (v.scene === 'film') placeFilm(); ({ film: drawFilm, tank: drawTank, slit: drawSlit, pair: drawPair })[v.scene](out);
      if (v.numbers && out.length) {
        const deep = V3(0, 1, 0), r = flow.panelBox(), el = L.list.l.el, rect = view.renderer.domElement.getBoundingClientRect(); L.list.l.show(true); L.list.l.write(out.join('<br>'));
        const clock = isTank(v) && view.renderer.domElement.parentElement.querySelector('.play')?.parentElement.getBoundingClientRect();   // (over the tank, under the clock: the waves behind the gap stay in sight, and the width is written on its line)
        if (r && tall()) S.onScreen(L.list, (rect.width - el.offsetWidth) / 2, clock ? clock.bottom - rect.top + 2 : r.top - rect.top - 8 - el.offsetHeight, deep); else if (tall()) S.overPremise(L.list, 8, deep); else if (isFilm(v)) S.pinRight(L.list, 16, 10, deep); else S.pin(L.list, 16, 10, deep);   // (film: clear of the ring)
      }
      flow.underPanel();
    }
    let sizeWas = '', last = performance.now();
    return {
      state: () => ({ clockT, film: { d: thickness(vals().h, clockT) }, tank: { wave: tank.wave, wide: tank.across?.wide }, pair: state }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), c = view.renderer.domElement, size = `${c.clientWidth}x${c.clientHeight}`; last = now;
        if (size !== sizeWas) { sizeWas = size; frame(true); moved = true; }
        for (const [id, one] of Object.entries(slit.plates)) {   // (each plate goes to its place, or follows the hand; in the holder it stands across the beam)
          const inIt = vals().slit === id, held = grab?.plate === id && grab.to, to = held || (inIt ? SEAT : homeOf(one)), p = one.g.position, turn = inIt && !held ? -Math.PI / 2 : RACK.turn, far = p.distanceTo(to) + Math.abs(one.g.rotation.y - turn); if (far < 1e-4) continue;
          if (far < 0.004) { p.copy(to); one.g.rotation.y = turn; } else { const k = held ? 1 : 1 - Math.exp(-dt * 10); p.lerp(to, k); one.g.rotation.y += (turn - one.g.rotation.y) * (held ? 1 - Math.exp(-dt * 10) : k); } moved = true;
        }
        flow.tick(dt); if (cameraMoved()) moved = true; if (!moved) return false; moved = false; draw(); layOut(Object.values(L)); return true;
      },
    };
  },
};
