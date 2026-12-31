// Q-09 Optical instruments with lenses and mirrors (3D), in four scenes: the image of a concave mirror, telescopes (Keplerian,
// Newtonian, Cassegrain), a microscope, and the aberrations with what mends them.
//
// Lengths of the instruments are in cm, angles in radians (degrees where they are written), what falls on the film in mm.
// Scenes 1 to 3 are the textbook's thin lenses and shallow mirrors (every ray from a point meets in its image); scene 4 follows
// each ray through every face by the law of refraction or reflection, in space, with real glasses.
import { createStage, GOLD, TAU, fix, axes, line, dot } from '../frame/stage.js';
import { createFlow, it } from '../frame/flow.js';

// ====================================================================================================================
// the physics
// ====================================================================================================================
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), DEG = 360 / TAU;

// ---------- scene 1: a concave mirror ----------
// tall: the letter, which stands on the axis; far: from the mirror to the eye that looks into it, when the screen is away
export const DISH = { f: 10, r: 6, tall: 3, far: 60 };
// the image of a thing o cm before a mirror (or a lens) of focal length f: how far from it (less than nought: a virtual one), and how many times as large (less than nought: upside down)
export function imageOf(o, f) { const turn = 1 / f - 1 / o, b = Math.abs(turn) < 1e-9 ? Infinity : 1 / turn; return { b, m: b === Infinity ? -Infinity : -b / o }; }

// ---------- the eye ----------
// It sees sharply what is 25 cm away or farther; pupil: 3 mm. How blurred a thing is whose light comes as from s cm before the eye
// (less than nought: light that runs together behind it): the width of the patch each point makes, as an angle
export const EYE = { pupil: 0.3, near: 25, back: 4 };   // (back: how far behind the eyepiece it stands)
export function eyeBlur(s) { const turn = 1 / s; return EYE.pupil * (turn > 1 / EYE.near ? turn - 1 / EYE.near : turn < 0 ? -turn : 0); }

// ---------- scenes 2 and 3: two lenses ----------
export const SHIP = { slope: 0.05 };                  // the ship's top and foot stand 0.05 over and under the axis: 50 m high, 500 m away
export const FLEA = { half: 0.05, bigger: 2.5 };      // the water flea is 1 mm long; its height and its images' are drawn 2.5 times as large (so that the last image, too, has room where it is seen clearly)
export const SCOPE = { long: 9, short: 3 }, MICRO = { fo: 2, fe: 3, at: { near: 2.4, mid: 2.6, far: 3.0 }, fit: 12 };   // (fit: where the middle image stays, in the advanced mode, when the thing is moved to suit the objective)
// The eyepiece fe looks at a middle image that is `half` high on either side of the axis, u cm before it.
// v: where the last image is (cm before the eyepiece; Infinity; less than nought: behind it). angle: what the whole of it takes up at the eye
// back: how far behind the eyepiece the eye stands
export function throughEyepiece(half, u, fe, back = EYE.back) {
  const turn = 1 / u - 1 / fe, v = Math.abs(turn) < 1e-9 ? Infinity : 1 / turn, s = v === Infinity ? Infinity : v + back;
  return { v, s, blur: s === Infinity ? 0 : eyeBlur(s), angle: 2 * Math.atan(half / Math.abs(u * (1 + back * turn))) };
}
// the mirrors of the reflecting telescopes: each has the Keplerian's 9 cm in all, so each shows the ship as large
export const NEWTON = { f: 9, flat: 6.4, flatR: 0.8 }, CASSE = { f1: 6, f2: -8.4, gap: 3.2, r2: 0.85 };

// ---------- scene 4: ray by ray ----------
const LINES = { red: 656.3, green: 546, blue: 450 };
const cauchy = (n, abbe) => { const B = (n - 1) / abbe / (1 / 486.1 ** 2 - 1 / 656.3 ** 2), A = n - B / 587.6 ** 2; return (nm) => A + B / nm ** 2; };
export const CROWN = cauchy(1.5168, 64.2), FLINT = cauchy(1.62, 36.4), AIR = () => 1;
// each face: where it stands on the axis (cm), its radius (more than nought: its middle lies on the far side), what comes after it
export const GLASS = { single: [[-0.5, 12.25, FLINT], [0.5, -12.25, AIR]], double: [[-1.06, 4.843, CROWN], [0.317, -4.632, FLINT], [0.846, -61.02, AIR]] };
export const BOWL = 20;                               // the mirrors' radius of curvature (the paraboloid's at its middle)
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], go = (a, b, k) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
function onSphere(p, d, x, R) {
  const c = go(p, [x + R, 0, 0], -1), b = dot3(c, d), q = b * b - dot3(c, c) + R * R; if (q < 0) return null;
  const near = [-b - Math.sqrt(q), -b + Math.sqrt(q)].map((t) => go(p, d, t)).sort((u, v) => Math.abs(u[0] - x) - Math.abs(v[0] - x))[0];
  let n = go(near, [x + R, 0, 0], -1).map((one) => one / Math.abs(R)); if (dot3(n, d) > 0) n = n.map((one) => -one); return [near, n];
}
// A ray of the wavelength nm that makes for the point (y, z) of the plane x = 0, `slope` downward for each cm onward. Gives the
// points where it is bent, and its way on from the last; null: it misses, or is thrown back inside the glass.
export function follow(kind, y, z, slope, nm) {
  const size = Math.hypot(1, slope); let d = [1 / size, -slope / size, 0], p = [-30, y + 30 * slope, z]; const pts = [];
  if (GLASS[kind]) {
    let n = 1;
    for (const [x, R, after] of GLASS[kind]) {
      const hit = onSphere(p, d, x, R); if (!hit) return null; const m = after(nm), r = n / m, c = -dot3(d, hit[1]), k = 1 - r * r * (1 - c * c); if (k < 0) return null;
      d = d.map((one, i) => r * one + (r * c - Math.sqrt(k)) * hit[1][i]); p = hit[0]; pts.push(p); n = m;
    }
    return { pts, d };
  }
  let n;
  if (kind === 'sphere') { const hit = onSphere(p, d, 0, -BOWL); if (!hit) return null; [p, n] = hit; }
  else { const A = (d[1] ** 2 + d[2] ** 2) / (2 * BOWL), B = d[0] + (p[1] * d[1] + p[2] * d[2]) / BOWL, C = p[0] + (p[1] ** 2 + p[2] ** 2) / (2 * BOWL), t = A < 1e-12 ? -C / B : (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A); p = go(p, d, t); const long = Math.hypot(BOWL, p[1], p[2]); n = [BOWL / long, p[1] / long, p[2] / long]; }
  return { pts: [p], d: go(d, n, -2 * dot3(d, n)) };
}
export const isBowl = (kind) => kind === 'sphere' || kind === 'para';
// where it crosses the film that stands `far` cm behind the lens, or before the mirror: [y, z] (cm)
export function onFilm(ray, kind, far) { const p = ray.pts[ray.pts.length - 1], t = ((isBowl(kind) ? -far : far) - p[0]) / ray.d[0]; return [p[1] + t * ray.d[1], p[2] + t * ray.d[2]]; }
// The moon on the film: its picture 10 cm behind is 0.9 mm wide. How much of the light that a point sends to a ring of the radius
// r falls inside a round patch of the radius a whose middle is q away: the part of the ring that lies in it
export const MOON = { r: 0.454, seas: [[-0.3, 0.5, 0.29], [0.28, 0.45, 0.19], [0.42, 0.14, 0.23], [-0.62, 0.08, 0.29], [-0.24, -0.32, 0.2], [0.76, 0.3, 0.1], [0.68, -0.1, 0.15], [-0.62, -0.42, 0.11]] };   // (in mm; its dark plains in parts of its radius)
export const inside = (q, r, a) => (q + r <= a ? 1 : Math.abs(q - r) >= a ? 0 : Math.acos(clamp((q * q + r * r - a * a) / (2 * q * r), -1, 1)) / Math.PI);
// how far from the lens (or the mirror) a ray that came in parallel to the axis at the height h crosses the axis
export function crossing(kind, h, nm) { const ray = follow(kind, h, 0, 0, nm); if (!ray) return null; const p = ray.pts[ray.pts.length - 1]; return Math.abs(p[0] - p[1] / ray.d[1] * ray.d[0]); }

// === THE SPEC =======================================================================================================
const isDish = (v) => v.scene === 'dish', isScope = (v) => v.scene === 'scope', isMicro = (v) => v.scene === 'micro', isFlaws = (v) => v.scene === 'flaws';
const isKepler = (v) => isScope(v) && v.tube === 'kepler', isStill = (v) => isScope(v) && v.tube !== 'kepler';
const isFar = (v) => isDish(v) && v.cardD === 'far', isVar = (v) => isKepler(v) && v.order === 'var', isFit = (v) => isMicro(v) && v.place === 'fit';   // (in the advanced mode: the screen beyond the thing; lenses of one's choice; the middle image kept in its place)
const hasCard = (v) => isFar(v) || (isDish(v) ? v.cardD : isKepler(v) ? v.cardS : isMicro(v) ? v.cardM : '') === 'in';
const ONLY = { fD: DISH.f, af: 15, fo: SCOPE.long, fe: SCOPE.short, fom: MICRO.fo, fem: MICRO.fe, shotM: 'moon' };   // what the advanced mode alone can change, as it is at first
// how far the screen may stand from the thing, so that the mirror still finds a place on the bench where the image is sharp: between the two (45 cm at most), and beyond the thing (24 cm)
const TENTH = (x, way) => Math[way](x * 10 + (way === 'ceil' ? -1e-6 : 1e-6)) / 10, gapAt = (o, f) => o - o * f / (o - f), mostA = (v) => Math.min(30, TENTH(gapAt(45, v.fD), 'floor')), leastA = (v) => Math.max(5, TENTH(-gapAt(24, v.fD), 'ceil'));
const nearBy = (v) => (isVar(v) ? [1, v.fe < 2.5 ? 0.9 : 1] : [2, 2]);   // how much nearer and farther than the sum of their focal lengths the telescope's lenses go
const KINDS = { sphere: '구면 거울', para: '포물면 거울', single: '볼록 렌즈', double: '복합 렌즈' };
const START = { o: 28, L: 11, Lm: 14, film: 10.2 };  // what playing changes, as it is at first
const isHalf = (v) => isDish(v) && hasCard(v) && v.half === 'cover';   // (the lower half of the mirror is covered: the light that is left passes over the screen)
const isClear = (blur) => blur * DEG < 0.05, angleText = (see) => (isClear(see.blur) ? fix(see.angle * DEG, 1) : '');          // (each point spread over less than is written: 0.0°)
const answers = { halfQ: '', swapQ: '', placeQ: '', stopQ: '' };                       // the answers of the predictions, once seen: the option is marked (결과)
const asked = (id, label, when, options) => ({ id, label, kind: 'choice', value: '', when, options: options.map(([one, text]) => ({ id: one, get label() { return text + (answers[id] === one ? ' (결과)' : ''); } })) });
const inOut = (id, when, value) => ({ id, label: '스크린', kind: 'choice', value, when, options: [{ id: 'in', label: '끼우기' }, { id: 'out', label: '치우기' }] });
let stepOf = () => 0.1;
export default {
  premise: (v, adv) => (isDish(v) ? `거울의 지름은 12 cm이고 광축 가까이 지나는 광선의 규칙을 거울 전체에 썼습니다. ${isFar(v) ? '물체가 거울에서 스크린으로 가는 빛을' : '스크린이 물체에서 거울로 가는 빛을'} 일부 가리는 것은 넣지 않았습니다`
    : isScope(v) ? `돛단배는 500 m 앞에 있고 높이는 50 m입니다. 실험대에는 그 빛만 나란하게 들어옵니다. 눈은 25 cm보다 먼 상을 또렷하게 본다고 보았습니다<br>둥근 판의 지름은 보이는 각 40°에 해당합니다${v.tube === 'newton' ? '. 반사경의 초점 거리는 9 cm이고, 부경이 빛을 가려 어두워지는 정도는 나타내지 않았습니다' : v.tube === 'casse' ? '. 두 거울을 합친 초점 거리는 9 cm이고, 부경이 빛을 가려 어두워지는 정도는 나타내지 않았습니다. 반사경은 단면이 보이게 그렸습니다' : hasCard(v) ? '. 스크린의 모습은 접안렌즈 쪽에서 비쳐 본 것입니다' : '. 흐려진 정도는 한 점에서 온 빛이 퍼져 보이는 각입니다'}${adv ? `<br>각배율은 두 초점이 겹쳤을 때 보이는 각의 절반의 탄젠트끼리 비교한 값입니다${isVar(v) ? '. 초점 거리를 바꾸면 접안렌즈와 눈도 맞춰 옮깁니다' : ''}` : ''}`
      : isMicro(v) ? `물체의 길이는 1 mm이고, 물체와 상의 높이는 ${FLEA.bigger}배로 확대해 그렸습니다(거리와 둥근 판의 모습은 실제 비율). 맨눈으로 본 모습은 물체를 눈앞 25 cm에 놓은 것이고, 눈은 25 cm보다 먼 상을 또렷하게 본다고 보았습니다<br>둥근 판의 지름은 보이는 각 40°에 해당합니다. 실제 현미경은 재물대를 옮겨 맞추지만, 여기서는 접안렌즈를 옮겨 맞춥니다${hasCard(v) ? '. 스크린의 모습은 접안렌즈 쪽에서 비쳐 본 것입니다' : ''}${adv ? `<br>전체 배율은 중간 상이 접안렌즈의 초점에 있을 때의 값입니다. 초점 거리를 바꾸면 접안렌즈와 눈도 맞춰 옮깁니다` : ''}`
        : `빛이 면마다 ${isBowl(v.kind) ? '반사' : '굴절'}하는 방향을 하나하나 계산했고, 사진의 가운데로 가는 광선만 그렸습니다. ${v.light === 'white' ? '백색광은 적색, 녹색, 청색 빛을 합친 것으로 나타냈습니다. ' : ''}빛의 회절${isBowl(v.kind) ? '과 촬영면이 가리는 빛' : ''}은 넣지 않았습니다<br>조리개는 ${isBowl(v.kind) ? '거울' : '렌즈'}에 붙어 있다고 보고 계산했으며, 잘 보이게 떼어 그렸습니다. ${isBowl(v.kind) ? '' : '초점 부근의 그림은 세로를 2배 더 늘렸습니다. '}사진의 밝기는 거울끼리, 렌즈끼리만 비교할 수 있습니다${adv ? '<br>퍼진 폭은 한 점에서 온 빛이 촬영면에 닿은 자리의 지름(가장자리에서는 가장 긴 쪽의 길이)입니다. 그래프 "퍼진 폭–조리개의 지름"의 선은 그 폭이 가장 작은 곳에 촬영면을 두었을 때의 값입니다' : ''}${adv && (isBowl(v.kind) ? v.shotM : v.shot) === 'lamps' ? '. 기록 표에는 가운데, 가장자리의 차례로 적습니다' : ''}`),
  fixedViews: ['front', 'left'],   // (from the right the backs of the boards would be seen, from the top the light as one line)
  camera: { target: [0, 3, 0], r: 11, theta: 0.12, phi: 1.36, rMax: 26 },
  get stepTime() { return stepOf(); },   // (each step moves what is set by about the least that is written)
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'dish', options: [{ id: 'dish', label: '오목 거울에 의한 상' }, { id: 'scope', label: '망원경' }, { id: 'micro', label: '현미경' }, { id: 'flaws', label: '수차와 보정' }] },
      { id: 'o', label: '물체에서 거울까지', kind: 'slider', min: 5, max: (v) => (isFar(v) ? 24 : 45), step: 0.1, digits: 1, value: START.o, unit: ' cm', when: isDish },
      { id: 'fD', label: '거울의 초점 거리', kind: 'slider', min: 5, max: 15, step: 1, value: ONLY.fD, unit: ' cm', advanced: true, when: isDish },
      { id: 'cardD', label: '스크린', kind: 'choice', value: 'in', when: isDish, options: [{ id: 'in', label: '끼우기' }, { id: 'far', label: '물체보다 먼 곳에 끼우기', advanced: true }, { id: 'out', label: '치우기' }] },
      { id: 'a', label: '물체에서 스크린까지 a', kind: 'slider', min: 5, max: mostA, step: 0.1, digits: 1, value: 15, unit: ' cm', when: (v) => isDish(v) && hasCard(v) && !isFar(v) },
      { id: 'af', label: '물체에서 스크린까지 a', kind: 'slider', min: leastA, max: 24, step: 0.1, digits: 1, value: ONLY.af, unit: ' cm', advanced: true, when: isFar },
      { id: 'half', label: '거울의 절반', kind: 'choice', value: 'open', when: (v) => isDish(v) && hasCard(v), options: [{ id: 'open', label: '가리지 않기' }, { id: 'cover', label: '가리기' }] },
      { id: 'tube', label: '망원경의 종류', kind: 'choice', value: 'kepler', when: isScope, options: [{ id: 'kepler', label: '케플러식' }, { id: 'newton', label: '뉴턴식' }, { id: 'casse', label: '카세그레인식' }] },
      { id: 'order', label: '대물렌즈와 접안렌즈', kind: 'choice', value: 'long', when: isKepler, options: [{ id: 'long', label: '9 cm와 3 cm' }, { id: 'short', label: '3 cm와 9 cm' }, { id: 'var', label: '초점 거리 조절', advanced: true }] },
      { id: 'fo', label: '대물렌즈의 초점 거리', kind: 'slider', min: 6, max: 12, step: 1, value: ONLY.fo, unit: ' cm', advanced: true, when: isVar },
      { id: 'fe', label: '접안렌즈의 초점 거리', kind: 'slider', min: 2, max: 4, step: 0.5, digits: 1, value: ONLY.fe, unit: ' cm', advanced: true, when: isVar },
      { id: 'L', label: '두 렌즈 사이의 거리', kind: 'slider', min: (v) => (isVar(v) ? v.fo + v.fe : 12) - nearBy(v)[0], max: (v) => (isVar(v) ? v.fo + v.fe : 12) + nearBy(v)[1], step: 0.1, digits: 1, value: START.L, unit: ' cm', when: isKepler },
      inOut('cardS', isKepler, 'out'),
      { id: 'cs', label: '대물렌즈에서 스크린까지', kind: 'slider', min: 2, max: (v) => (isVar(v) ? 14 : 12), step: 0.1, digits: 1, value: 7, unit: ' cm', when: (v) => isKepler(v) && hasCard(v) },
      { id: 'place', label: '대물렌즈에서 물체까지', kind: 'choice', value: 'near', when: isMicro, options: Object.entries(MICRO.at).map(([id, x]) => ({ id, label: `${x.toFixed(1)} cm` })).concat({ id: 'fit', label: '중간 상 12 cm에 맞춤', advanced: true }) },
      { id: 'fom', label: '대물렌즈의 초점 거리', kind: 'slider', min: 1.2, max: 2, step: 0.2, digits: 1, value: ONLY.fom, unit: ' cm', advanced: true, when: isFit },
      { id: 'fem', label: '접안렌즈의 초점 거리', kind: 'slider', min: 2, max: 4, step: 0.5, digits: 1, value: ONLY.fem, unit: ' cm', advanced: true, when: isMicro },
      { id: 'Lm', label: '두 렌즈 사이의 거리', kind: 'slider', min: (v) => (v.fem < 3 ? 7 : 8), max: 17, step: 0.1, digits: 1, value: START.Lm, unit: ' cm', when: isMicro },
      inOut('cardM', isMicro, 'out'),
      { id: 'cm', label: '대물렌즈에서 스크린까지', kind: 'slider', min: 4, max: 15, step: 0.1, digits: 1, value: 10, unit: ' cm', when: (v) => isMicro(v) && hasCard(v) },
      { id: 'kind', label: '거울과 렌즈', kind: 'choice', value: 'sphere', when: isFlaws, options: Object.entries(KINDS).map(([id, label]) => ({ id, label })) },
      { id: 'light', label: '빛의 색', kind: 'choice', value: 'white', when: isFlaws, options: [{ id: 'white', label: '백색광' }, { id: 'red', label: '적색' }] },
      { id: 'apM', label: '조리개의 지름', kind: 'slider', min: 2, max: 10, step: 1, value: 10, unit: ' cm', when: (v) => isFlaws(v) && isBowl(v.kind) },
      { id: 'apL', label: '조리개의 지름', kind: 'slider', min: 1, max: 4, step: 0.5, digits: 1, value: 4, unit: ' cm', when: (v) => isFlaws(v) && !isBowl(v.kind) },
      { id: 'film', label: '촬영면까지의 거리', kind: 'slider', min: 9, max: 10.8, step: 0.02, digits: 2, value: START.film, unit: ' cm', when: isFlaws },
      { id: 'shot', label: '촬영 대상', kind: 'choice', value: 'moon', when: (v) => isFlaws(v) && !isBowl(v.kind), options: [{ id: 'moon', label: '달' }, { id: 'lamps', label: '먼 불빛들' }] },
      { id: 'shotM', label: '촬영 대상', kind: 'choice', value: ONLY.shotM, advanced: true, when: (v) => isFlaws(v) && isBowl(v.kind), options: [{ id: 'moon', label: '달' }, { id: 'lamps', label: '먼 불빛들' }] },
    ],
    graph: [
      { id: 'abG', label: '거리 b–거리 a', kind: 'graph', picture: 'abG', tall: true, when: isDish },
      { id: 'blurG', label: '흐려진 정도–거리', kind: 'graph', picture: 'blurG', tall: true, when: isKepler },
      { id: 'angleG', label: '보이는 각–초점 거리', kind: 'graph', picture: 'angleG', tall: true, advanced: true, when: isVar },
      { id: 'sizeG', label: '중간 상의 크기–거리', kind: 'graph', picture: 'sizeG', tall: true, when: isMicro },
      { id: 'focusG', label: '초점 위치–광선 높이', kind: 'graph', picture: 'focusG', tall: true, advanced: true, when: isFlaws },
      { id: 'widthG', label: '퍼진 폭–조리개의 지름', kind: 'graph', picture: 'widthG', tall: true, advanced: true, when: isFlaws },
    ],
    time: [{ id: 'reset', label: '처음으로', kind: 'action' }, { id: 'slow', label: '느리게', kind: 'toggle' }, { id: 'step', label: '한 단계씩', kind: 'action' }],
    layers: [
      { id: 'four', label: '광선 추적', kind: 'toggle', value: true, when: isDish },
      { id: 'sheaf', label: '빛다발', kind: 'toggle', value: true, when: (v) => !isFlaws(v) },
      { id: 'focus', label: '초점과 구심', kind: 'toggle', value: true, when: isDish },
      { id: 'focusS', label: '초점', kind: 'toggle', value: false, when: (v) => isKepler(v) || isMicro(v) },
      { id: 'image', label: '상(모형)', kind: 'toggle', value: true, when: (v) => !isFlaws(v) },
      { id: 'nearF', label: '초점 부근 (확대)', kind: 'toggle', value: true, when: isFlaws },
      { id: 'focusF', label: '초점', kind: 'toggle', value: true, when: isFlaws },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      asked('halfQ', '예측: 거울의 절반을 가리면 상은', isDish, [['half', '절반만 보인다'], ['dark', '전체가 어두워진다'], ['gone', '사라진다']]),
      { id: 'rec1', label: '지금 값 기록', kind: 'action', when: isDish },
      { id: 'log1', label: '기록 표', kind: 'table', wide: true, rows: 9, when: isDish, text: '스크린에 상을 또렷하게 맞춘 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다.',
        columns: [{ label: '초점 거리', unit: 'cm', advanced: true }, { label: '물체–스크린 a', unit: 'cm' }, { label: '스크린–거울 b', unit: 'cm', result: true }, { label: '물체–거울', unit: 'cm' }, { label: '거울' }, { label: '상', result: true }, { label: '두 역수의 합', unit: '1/cm', advanced: true, result: true }] },
      { id: 'think1', label: '생각해 볼 것', kind: 'note', when: isDish,
        text: '① 스크린에 또렷하게 맺힌 실상은 물체와 위아래, 좌우가 각각 어떻게 다른가요?<br>② 상이 또렷하게 맺혔을 때 스크린을 치우면 실상도 사라지는지, 거울에 비친 모습을 보고 설명해 보세요.<br>③ 거울의 절반을 가리기 전과 가린 뒤에 상에서 달라지는 것과 달라지지 않는 것을 찾고, 그 까닭을 "빛다발"로 설명해 보세요.' },
      { id: 'think1a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isDish,
        text: '① 상을 또렷하게 맞춰 여러 번 기록하고, "두 역수의 합"인 1 ÷ (물체–거울) + 1 ÷ b가 거울의 초점 거리와 어떤 관계인지 찾아보세요.<br>② 물체를 초점에 놓으면 상이 생기지 않는 까닭을 반사된 빛이 나아가는 방향으로 설명해 보세요.' },
      asked('swapQ', '예측: 두 렌즈를 맞바꾸면 돛단배는', isKepler, [['big', '더 크게 보인다'], ['same', '그대로이다'], ['small', '더 작게 보인다']]),
      { id: 'rec2', label: '지금 값 기록', kind: 'action', when: isScope },
      { id: 'log2', label: '기록 표', kind: 'table', wide: true, rows: 9, when: isScope, text: '상을 또렷하게 맞추거나 망원경의 종류를 바꾼 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다.',
        columns: [{ label: '망원경' }, { label: '초점 거리', unit: 'cm' }, { label: '렌즈 사이', unit: 'cm' }, { label: '대물–스크린', unit: 'cm' }, { label: '보이는 각', unit: '°', result: true }, { label: '각배율', unit: '배', advanced: true, result: true }, { label: '모습', result: true }] },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: isScope,
        text: '① 접안렌즈로 또렷하게 본 돛단배는 맨눈으로 본 모습과 방향, 크기가 각각 어떻게 다른가요?<br>② 중간 상의 높이는 9 mm로 실제 돛단배보다 훨씬 작은데도 접안렌즈로 보면 크게 보이는 까닭을 "보이는 각"으로 설명해 보세요.<br>③ 반사 망원경의 부경은 들어오는 빛의 가운데를 가리는데도 접안렌즈로 본 돛단배에 검은 부분이 없는 까닭을 "빛다발"로 설명해 보세요.' },
      { id: 'think2a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isScope,
        text: '① "초점 거리 조절"에서 각배율이 커지게 두 렌즈의 초점 거리를 바꾸고, 그때 각배율이 커지는 까닭을 중간 상의 높이와 보이는 각으로 설명해 보세요.<br>② 카세그레인식은 뉴턴식과 보이는 각이 같은데도 길이가 더 짧은 까닭을 부경의 모양과 "빛다발"로 설명해 보세요.' },
      asked('placeQ', '예측: 물체를 멀리 하면 중간 상은', isMicro, [['big', '커진다'], ['same', '그대로이다'], ['small', '작아진다']]),
      { id: 'rec3', label: '지금 값 기록', kind: 'action', when: isMicro },
      { id: 'log3', label: '기록 표', kind: 'table', wide: true, rows: 9, when: isMicro, text: '물체의 자리를 바꾸고 상을 또렷하게 맞춘 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다.',
        columns: [{ label: '초점 거리', unit: 'cm', advanced: true }, { label: '대물–물체', unit: 'cm' }, { label: '렌즈 사이', unit: 'cm' }, { label: '대물–스크린', unit: 'cm' }, { label: '중간 상', unit: 'mm', result: true }, { label: '보이는 각', unit: '°', result: true }, { label: '전체 배율', unit: '배', advanced: true, result: true }, { label: '모습', result: true }] },
      { id: 'think3', label: '생각해 볼 것', kind: 'note', when: isMicro,
        text: '① 중간 상과 최종 상 가운데 스크린에 맺힐 수 있는 상을 고르고, 그 까닭을 빛이 지나는 길로 설명해 보세요.<br>② 망원경의 중간 상은 물체보다 작은데 현미경의 중간 상은 물체보다 큰 까닭을 물체와 대물렌즈 사이의 거리로 설명해 보세요.<br>③ 물체를 2.4 cm와 3.0 cm에 놓고 각각 또렷하게 맞췄을 때, 접안렌즈로 보이는 각이 다른 까닭을 중간 상으로 설명해 보세요.' },
      { id: 'think3a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isMicro,
        text: '① 접안렌즈의 초점 거리를 줄이면 중간 상의 크기는 그대로인데 전체 배율이 커지는 까닭을 접안렌즈의 역할로 설명해 보세요.<br>② "중간 상 12 cm에 맞춤"에서 대물렌즈의 초점 거리를 줄이면 중간 상이 커지는 까닭을 물체와 대물렌즈 사이의 거리로 설명해 보세요.' },
      asked('stopQ', '예측: 조리개를 좁히면 상은', isFlaws, [['bright', '또렷하고 밝아진다'], ['dim', '또렷하고 어두워진다'], ['blur', '흐리고 어두워진다']]),
      { id: 'rec4', label: '지금 값 기록', kind: 'action', when: isFlaws },
      { id: 'log4', label: '기록 표', kind: 'table', wide: true, rows: 9, when: isFlaws, text: '거울이나 렌즈, 조리개를 바꾸고 촬영면을 맞춘 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 빛의 양은 조리개를 가장 넓게 열었을 때를 100 %로 한 값입니다.',
        columns: [{ label: '거울, 렌즈' }, { label: '빛의 색' }, { label: '조리개', unit: 'cm' }, { label: '촬영면', unit: 'cm' }, { label: '빛의 양', unit: '%', result: true }, { label: '퍼진 폭', unit: 'mm', advanced: true, result: true }, { label: '모습', result: true }] },
      { id: 'think4', label: '생각해 볼 것', kind: 'note', when: isFlaws,
        text: '① 볼록 렌즈로 촬영한 달의 가장자리에 다른 색이 나타나는 까닭을 "초점 부근 (확대)"에서 색마다 빛이 모이는 자리로 설명해 보세요.<br>② 포물면 거울로 촬영하면 백색광에서도 색이 번지지 않는 까닭을 반사와 굴절의 차이로 설명해 보세요.<br>③ 정밀한 카메라가 렌즈를 하나만 쓰지 않는 까닭을 볼록 렌즈와 복합 렌즈로 촬영한 사진을 비교하여 설명해 보세요.' },
      { id: 'think4a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isFlaws,
        text: '① 볼록 렌즈의 조리개를 4 cm에서 2 cm로 줄이고 촬영면을 다시 맞췄을 때 적색과 백색광에서 퍼진 폭이 줄어드는 정도를 비교하고, 조리개로 줄이기 더 어려운 수차는 무엇인지 설명해 보세요.<br>② 포물면 거울로 "먼 불빛들"을 촬영하면 가운데는 또렷한데 가장자리는 흐린 까닭을 빛이 들어오는 방향으로 설명해 보세요.' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5; g.font = '52px Georgia, serif'; g.fillText('렌즈와 거울', 60, 90);
    g.beginPath(); g.moveTo(80, 240); g.lineTo(960, 240); g.moveTo(420, 130); g.quadraticCurveTo(470, 240, 420, 350); g.quadraticCurveTo(370, 240, 420, 130); g.moveTo(820, 190); g.quadraticCurveTo(845, 240, 820, 290); g.quadraticCurveTo(795, 240, 820, 190); g.stroke();
    g.beginPath(); for (const y of [-80, 80]) { g.moveTo(120, 240 + y); g.lineTo(420, 240 + y); g.lineTo(820, 240 - y / 3); g.lineTo(940, 240 - y / 3); } g.stroke();
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;
    let moved = true;
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, layOut, cameraMoved } = S;
    const vals = () => ctx.values, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V3(0, 1, 0), XX = V3(1, 0, 0);
    // the word that a thing can be dragged, left out where the view looks along the way it moves (S.along gives nothing there)
    const eyeAt = V3(), slide = (at) => (1 - eyeAt.copy(at).sub(view.camera.position).normalize().dot(XX) ** 2 < 0.05 ? '' : flow.hint('드래그'));
    const plain = (color, more = {}) => new T.MeshBasicMaterial({ color, toneMapped: false, ...more });
    const M = { steel: mat(0x8f96a8, { roughness: 0.5 }), dark: mat(0x3a4057), black: mat(0x1b1d24), panel: plain(0x232a3d), card: mat(0xf2efe9), silver: mat(0xd3dbe6, { roughness: 0.3, metalness: 0.25, side: T.DoubleSide }), white: mat(0xf6f3ee), cut: plain(0x8fa3c4, { side: T.DoubleSide }) };
    const clear = (color, opacity) => plain(color, { transparent: true, opacity, depthWrite: false, side: T.DoubleSide });
    const glass = new T.MeshStandardMaterial({ color: 0xbfe0f5, transparent: true, opacity: 0.42, roughness: 0.12, depthWrite: false, side: T.DoubleSide });
    const L = {}; for (const id of ['thing', 'card', 'main', 'piece', 'mid', 'light', 'focus', 'center', 'image', 'last', 'cover', 'flat', 'iris', 'p0', 'p1']) L[id] = labelOf(false, 0.06);
    L.list = labelOf(true, 0); L.list.keep = true; L.tip = labelOf(false, 0.1);
    const rigs = {}; for (const id of ['dish', 'scope', 'micro', 'flaws']) { rigs[id] = new T.Group(); world.add(rigs[id]); }

    // ====================================== what the scenes share ======================================
    // The axis runs along x at the height AY. CM: units to a cm (scene 1; scenes 2 to 4).
    const AY = 1.75, AF = 2.5, CM = { dish: 0.2, scope: 0.4, micro: 0.33, flaws: 0.4 };
    // light drawn as threads: set(list of polylines [[x, y], ...]) in the upright plane of the axis
    function threads(parent, ink, r = 0.014) {
      const pool = [], q = V3(), geo = cyl(r, r, 1, 6);
      return { set(lines) {
        let n = 0; for (const pts of lines) for (let k = 0; k + 1 < pts.length; k++) {
          const [x, y] = pts[k], [u, w] = pts[k + 1], long = Math.hypot(u - x, w - y); if (long < 1e-5) continue;
          const one = pool[n] || (pool[n] = add(parent, geo, ink, 0, 0, 0, false, false)); n++; one.visible = true; one.position.set((x + u) / 2, (y + w) / 2, 0); one.scale.y = long; one.quaternion.setFromUnitVectors(UP, q.set((u - x) / long, (w - y) / long, 0));
        }
        for (; n < pool.length; n++) pool[n].visible = false;
      } };
    }
    // light drawn as a sheet between two rays (polylines with as many points): where the two cross, the sheet goes through that point
    function sheet(parent, ink) {
      const g = new T.BufferGeometry(), mesh = new T.Mesh(g, ink), at = new T.BufferAttribute(new Float32Array(3 * 180), 3); g.setAttribute('position', at); mesh.frustumCulled = false; mesh.renderOrder = 2; parent.add(mesh);
      return { mesh, set(pairs) {
        let n = 0; const put = (...pts) => { for (const [x, y] of pts) at.setXYZ(n++, x, y, 0); };
        for (const [a, b] of pairs) for (let k = 0; k + 1 < a.length; k++) {
          const [p, q, u, w] = [a[k], a[k + 1], b[k], b[k + 1]], ex = q[0] - p[0], ey = q[1] - p[1], fx = w[0] - u[0], fy = w[1] - u[1], den = ex * fy - ey * fx, t = Math.abs(den) < 1e-9 ? -1 : ((u[0] - p[0]) * fy - (u[1] - p[1]) * fx) / den, s = Math.abs(den) < 1e-9 ? -1 : ((u[0] - p[0]) * ey - (u[1] - p[1]) * ex) / den;
          if (t > 1e-6 && t < 1 - 1e-6 && s > 1e-6 && s < 1 - 1e-6) { const c = [p[0] + ex * t, p[1] + ey * t]; put(p, u, c, c, q, w); } else put(p, u, q, u, w, q);
        }
        g.setDrawRange(0, n); at.needsUpdate = true;
      } };
    }
    // light carried on backwards, dashed: set(list of [[x, y], [x, y]]) — flat strips in the plane of the axis
    function dashes(parent, ink, wide = 0.02) {
      const g = new T.BufferGeometry(), mesh = new T.Mesh(g, ink), at = new T.BufferAttribute(new Float32Array(3 * 6 * 200), 3); g.setAttribute('position', at); mesh.frustumCulled = false; mesh.renderOrder = 2; parent.add(mesh);
      return { set(lines) {
        let n = 0; for (const [[x, y], [u, w]] of lines) { const long = Math.hypot(u - x, w - y); if (long < 1e-5) continue; const ex = (u - x) / long, ey = (w - y) / long, sx = -ey * wide / 2, sy = ex * wide / 2;
          for (let t = 0; t < long && n < 1194; t += 0.2) { const e = Math.min(long, t + 0.12), [a, b, c, d] = [x + ex * t, y + ey * t, x + ex * e, y + ey * e]; for (const [q, m] of [[a + sx, b + sy], [a - sx, b - sy], [c + sx, d + sy], [c + sx, d + sy], [a - sx, b - sy], [c - sx, d - sy]]) at.setXYZ(n++, q, m, 0.01); } }
        g.setDrawRange(0, n); at.needsUpdate = true;
      } };
    }
    const cone = (parent, ink, size = 0.05) => { const one = add(parent, new T.ConeGeometry(size, size * 2.6, 12), ink, 0, 0, 0, false, false); return (from, to, t = 0.5) => { one.position.set(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, 0); one.rotation.z = Math.atan2(to[1] - from[1], to[0] - from[0]) - Math.PI / 2; }; };
    // a thin lens in a ring on a post, r units in radius; it slides on the rail as a whole
    function lensOn(parent, r, y = AY) {
      const g = new T.Group(); parent.add(g); add(g, new T.SphereGeometry(r, 40, 28).scale(0.2, 1, 1), glass, 0, y, 0, false, false).renderOrder = 3;
      add(g, new T.TorusGeometry(r + 0.03, 0.035, 10, 56).rotateY(Math.PI / 2), M.steel, 0, y, 0); add(g, cyl(0.04, 0.04, y - r - 0.2, 10), M.steel, 0, (y - r - 0.06 + 0.2) / 2, 0); add(g, box(0.44, 0.16, 0.6), M.dark, 0, 0.2, 0); return g;
    }
    // a mirror whose face is x = shape(r) (units; its middle at 0, its rim towards −x), hollow in the middle to the radius hole
    // (cut: only its far half, with the cut face — so that the light through its hole is seen)
    function dishOf(parent, r, shape, hole = 0, thick = 0.09, cut = false) {
      const pts = []; for (let k = 0; k <= 24; k++) { const q = hole + (r - hole) * k / 24; pts.push(new T.Vector2(q, shape(q))); } for (let k = 24; k >= 0; k--) { const q = hole + (r - hole) * k / 24; pts.push(new T.Vector2(q, shape(q) + thick)); } if (hole) pts.push(pts[0].clone());
      if (cut) for (const side of [1, -1]) add(parent, new T.ShapeGeometry(new T.Shape(pts.map((p) => new T.Vector2(p.y, side * p.x)))), M.cut, 0, 0, 0, false, false);
      return add(parent, new T.LatheGeometry(pts, 64, ...(cut ? [Math.PI / 2, Math.PI] : [])).rotateZ(-Math.PI / 2), M.silver, 0, 0, 0, true, false);
    }
    const bowl = (R) => (r) => -(R - Math.sqrt(R * R - r * r));
    function eyeball(parent) {   // it looks towards −x, its pupil at its place
      const g = new T.Group(); parent.add(g); add(g, new T.SphereGeometry(0.36, 32, 24), M.white, 0.35, 0, 0); add(g, new T.SphereGeometry(0.19, 28, 20).scale(0.35, 1, 1), mat(0x6b4a2f), 0.04, 0, 0, false); add(g, new T.SphereGeometry(0.085, 20, 14).scale(0.4, 1, 1), M.black, -0.015, 0, 0, false, false); return g;
    }
    // a screen (its middle at the height y): half high on either side
    function cardOn(parent, half, y = AY, foot = true) {
      const g = new T.Group(); parent.add(g); add(g, box(0.05, 2 * half, 2 * half), M.card, 0, y, 0);
      if (foot) { add(g, cyl(0.035, 0.035, y - half - 0.2, 10), M.steel, 0, (y - half + 0.2) / 2, 0); add(g, box(0.36, 0.16, 0.6), M.dark, 0, 0.2, 0); } return g;
    }
    const railOf = (parent, from, to) => add(parent, box(to - from, 0.12, 0.42), M.steel, (from + to) / 2, 0.06, 0);
    const back = add(world, box(1, 1, 0.08), M.panel, 0, 0, 0, true); const axisInk = plain(0x8d97b4), axisLine = add(world, box(1, 0.012, 0.012), axisInk, 0, AY, 0, false, false);

    // ---------- the boards on which it is drawn what the eye sees, or what falls on the screen ----------
    const N = 360;
    function board() {
      const g = new T.Group(), tex = kit.canvasTexture(N, N, () => {}), pen = tex.image.getContext('2d'), post = add(world, cyl(0.06, 0.06, 1, 12), M.steel, 0, 0, 0); world.add(g); add(g, box(1.06, 1.06, 0.03), M.dark, 0, 0, -0.018); add(g, new T.PlaneGeometry(1, 1), plain(0xffffff, { map: tex }), 0, 0, 0.002, false, false);
      let was = ''; return { g, post, paint(key, work) { if (key === was) return; was = key; pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalAlpha = 1; pen.fillStyle = '#1b1f2b'; pen.fillRect(0, 0, N, N); work(pen); tex.needsUpdate = true; } };
    }
    const boards = [board(), board()];
    // A picture blurred: the light of every point of it is shared out evenly over a round patch `wide` px across (side: over the
    // half of the patch towards the bottom, 1, or the top, −1). Worked out from sums along the rows; where the patch is wide, on a smaller sheet.
    const sheetC = document.createElement('canvas'), meanC = document.createElement('canvas'), sheetP = sheetC.getContext('2d', { willReadFrequently: true }), meanP = meanC.getContext('2d');
    function blurred(pen, wide, draw, side = 0) {
      const r = Math.min(wide / 2, N), less = r > 4 ? 4 / r : 1, n = Math.max(10, Math.round(N * less)), q = n / N, far = r * q, edge = Math.ceil(far) + 2, m = n + 2 * edge;
      sheetC.width = sheetC.height = m; sheetP.setTransform(q, 0, 0, q, edge, edge); draw(sheetP); if (far < 0.3) { pen.drawImage(sheetC, edge, edge, n, n, 0, 0, N, N); return; }
      const from = sheetP.getImageData(0, 0, m, m).data, sums = new Float64Array(3 * (m + 1) * m), out = new ImageData(n, n), rows = [];
      for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) for (let c = 0; c < 3; c++) sums[3 * (y * (m + 1) + x + 1) + c] = sums[3 * (y * (m + 1) + x) + c] + from[4 * (y * m + x) + c];
      for (let d = side > 0 ? 0 : -Math.floor(far); d <= (side < 0 ? 0 : Math.floor(far)); d++) { const half = Math.sqrt(far * far - d * d) + 0.5, whole = Math.floor(half - 0.5), part = half - 0.5 - whole; rows.push([d, whole, part]); }   // (each row of the patch: how far down, so many whole px to either side, and a part of the next)
      const area = rows.reduce((sum, [, whole, part]) => sum + 2 * whole + 1 + 2 * part, 0);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = 4 * (y * n + x); out.data[k + 3] = 255; for (let c = 0; c < 3; c++) { let sum = 0; for (const [d, whole, part] of rows) { const row = y + edge - d, at = 3 * (row * (m + 1) + x + edge) + c, px = 4 * (row * m + x + edge) + c; sum += sums[at + 3 * (whole + 1)] - sums[at - 3 * whole] + part * (from[px + 4 * (whole + 1)] + from[px - 4 * (whole + 1)]); } out.data[k + c] = sum / area; } }
      meanC.width = meanC.height = n; meanP.putImageData(out, 0, 0); pen.imageSmoothingQuality = 'high'; pen.drawImage(meanC, 0, 0, n, n, 0, 0, N, N);
    }
    const inRound = (pen, work) => { pen.save(); pen.beginPath(); pen.arc(N / 2, N / 2, N / 2 - 4, 0, TAU); pen.clip(); work(); pen.restore(); pen.strokeStyle = '#8d97b4'; pen.lineWidth = 3; pen.beginPath(); pen.arc(N / 2, N / 2, N / 2 - 4, 0, TAU); pen.stroke(); };
    // the ship on the sea, `high` px from its foot to its top, its middle in the middle; over: turned half round
    const drawShip = (high, over) => (p) => {
      p.save(); p.translate(N / 2, N / 2); if (over) p.rotate(Math.PI); p.fillStyle = '#a9cfe8'; p.fillRect(-N, -N, 2 * N, 2 * N); p.scale(high, high); p.fillStyle = '#2f6d94'; p.fillRect(-N, 0.44, 2 * N, 2 * N);
      p.fillStyle = '#8a3b2c'; p.beginPath(); p.moveTo(-0.42, 0.3); p.lineTo(0.46, 0.3); p.lineTo(0.32, 0.5); p.lineTo(-0.3, 0.5); p.fill(); p.fillStyle = '#4a3a2c'; p.fillRect(-0.015, -0.5, 0.03, 0.82);
      p.fillStyle = '#fffaf0'; p.beginPath(); p.moveTo(0.03, -0.42); p.quadraticCurveTo(0.34, 0, 0.38, 0.24); p.lineTo(0.03, 0.24); p.fill(); p.fillStyle = '#f0b43c'; p.beginPath(); p.moveTo(-0.03, -0.3); p.lineTo(-0.3, 0.24); p.lineTo(-0.03, 0.24); p.fill(); p.fillStyle = '#d9483b'; p.fillRect(0.015, -0.5, 0.16, 0.08); p.restore();
    };
    // the water flea, `high` px long, lit from behind
    const drawFlea = (high, over) => (p) => {
      p.save(); p.translate(N / 2, N / 2); if (over) p.rotate(Math.PI); p.fillStyle = '#eef3dd'; p.fillRect(-N, -N, 2 * N, 2 * N); p.scale(high, high);
      p.fillStyle = '#b9c98a'; p.beginPath(); p.ellipse(0.02, 0, 0.27, 0.38, 0.12, 0, TAU); p.fill(); p.beginPath(); p.moveTo(-0.08, 0.34); p.lineTo(0.03, 0.5); p.lineTo(0.1, 0.33); p.fill(); p.beginPath(); p.arc(-0.1, -0.36, 0.14, 0, TAU); p.fill();
      p.fillStyle = '#8a7a35'; p.beginPath(); p.ellipse(0.05, 0.06, 0.1, 0.24, 0.2, 0, TAU); p.fill(); p.fillStyle = '#20242e'; p.beginPath(); p.arc(-0.16, -0.38, 0.05, 0, TAU); p.fill();
      p.strokeStyle = '#7c8a4c'; p.lineWidth = 0.03; p.beginPath(); p.moveTo(-0.18, -0.28); p.lineTo(-0.4, -0.12); p.lineTo(-0.5, 0.06); p.moveTo(-0.4, -0.12); p.lineTo(-0.36, 0.1); p.stroke(); p.restore();
    };
    // the letter: 1 high, its foot at 0 and its middle at 0 from side to side (y goes up)
    function letter(p, color) {
      p.save(); p.scale(1, -1); p.font = '700 200px "Noto Serif KR", serif'; p.textAlign = 'left'; p.textBaseline = 'alphabetic'; const m = p.measureText('가'), k = 1 / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent); p.scale(k, k); p.fillStyle = color; p.fillText('가', (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, -m.actualBoundingBoxDescent); p.restore();
    }

    // ====================================== 1. the concave mirror ======================================
    let XO = -4.4;   // where the letter stands: it moves up the bench when the screen is set beyond it
    const SHINE = '#ffd98a', RAYS = [0x6fa8ff, 0x5fcf7c, 0xff8a72, 0xe6c35a];
    const hoodInk = mat(0x3d4763, { roughness: 0.9, side: T.DoubleSide });
    const dish = { x: (cm) => XO + cm * CM.dish, y: (cm) => AY + cm * CM.dish };
    {
      const g = rigs.dish, u = CM.dish; railOf(g, XO - 0.6, dish.x(46.5));
      dish.src = new T.Group(); g.add(dish.src); dish.src.position.x = XO; add(dish.src, box(0.36, 1.05, 0.9), M.black, -0.2, AY + 1.5 * u, 0); dish.post = add(dish.src, box(0.3, AY - 0.36, 0.5), M.dark, -0.2, (AY - 0.36) / 2 + 0.12, 0);
      const face = add(dish.src, new T.PlaneGeometry(0.75, 0.75).rotateY(Math.PI / 2), plain(0xffffff, { map: kit.canvasTexture(256, 256, (p, w) => { p.fillStyle = '#14171f'; p.fillRect(0, 0, w, w); p.translate(w / 2, w * 0.9); p.scale(w * 0.8, -w * 0.8); letter(p, SHINE); }) }), -0.016, AY + 0.3, 0, false, false); face.castShadow = false;
      dish.mirror = new T.Group(); g.add(dish.mirror); const top = new T.Group(); top.position.y = AY; dish.mirror.add(top); add(dish.mirror, cyl(0.05, 0.05, AY - DISH.r * u, 10), M.steel, 0.12, (AY - DISH.r * u + 0.25) / 2 + 0.05, 0); add(dish.mirror, box(0.5, 0.16, 0.7), M.dark, 0.1, 0.2, 0);
      dish.shape = (f) => {   // the mirror of the focal length f, and what covers its lower half: a dark hood over face and back
        if (dish.of === f) return; dish.of = f; for (const one of [dish.glass, dish.hood]) if (one) { top.remove(one); one.geometry.dispose(); }
        const R = 2 * f * u, end = DISH.r * u + 0.035, face2 = bowl(R), pts = []; for (let k = 0; k <= 16; k++) pts.push(new T.Vector2(end * k / 16, face2(end * k / 16) - 0.02)); for (let k = 16; k >= 0; k--) pts.push(new T.Vector2(end * k / 16, face2(end * k / 16) + 0.12));
        dish.glass = dishOf(top, DISH.r * u, face2); dish.hood = add(top, new T.LatheGeometry(pts, 40, 0, Math.PI).rotateZ(-Math.PI / 2), hoodInk, 0, 0, 0, true, false);
      };
      dish.card = cardOn(g, 0.4, AY - 0.36); dish.wide = cardOn(g, 0.7, AY - 0.66); dish.sheaf = sheet(g, clear(0xffd98a, 0.22)); dish.rays = RAYS.map((c) => { const ink = plain(c); return { t: threads(g, ink), tips: [cone(g, ink), cone(g, ink)] }; });
      dish.focus = add(g, new T.SphereGeometry(0.05, 16, 12), plain(0xe3a93b), 0, AY, 0, false, false); dish.center = add(g, new T.SphereGeometry(0.05, 16, 12), plain(0xc7cfe4), 0, AY, 0, false, false); dish.image = kit.arrow(0xffd98a, 0.022, false); g.add(dish.image);
    }
    // bs: from the screen to the mirror. Sharp: near enough to the image (beyond the thing the image is large and lies deep: there in the same proportion as in the middle of the bench)
    function dishNow() { const v = vals(), i = imageOf(v.o, v.fD), far = isFar(v), b = far ? v.o + v.af : v.o - v.a; return { ...i, bs: b, sharp: hasCard(v) && i.b > 0 && Math.abs(b - i.b) < (far ? 0.016 * i.b : 0.25) }; }
    function drawDish(out) {
      const v = vals(), far = isFar(v), F = v.fD, half2 = far ? 0.7 : 0.4, drop = half2 - 0.04; XO = far ? 0.4 : -4.4; dish.shape(F); dish.src.position.x = XO; dish.post.scale.set(far ? 0.3 : 1, 1, far ? 0.2 : 1);   // (half2, drop: half the screen's height, and how far its middle lies under the axis)
      const i = dishNow(), on = hasCard(v), half = isHalf(v), u = CM.dish, xm = dish.x(v.o), h = DISH.tall, end = -5.6, xc = far ? XO - v.af * u : dish.x(v.a), wall = xc + 0.03;
      dish.mirror.position.x = xm; dish.card.visible = on && !far; dish.wide.visible = far; dish.card.position.x = dish.wide.position.x = xc; dish.focus.position.x = dish.x(v.o - F); dish.center.position.x = dish.x(v.o - 2 * F); dish.focus.visible = v.focus; dish.center.visible = v.focus && v.o > 2 * F - 2; dish.hood.visible = half;
      // From the letter's top to a point of the mirror, and on through the image (or as from the virtual one) to where it is stopped
      const aim = (y) => { const from = [xm + bowl(2 * F * u)(y * u), AY + y * u], at = i.b === Infinity ? null : [xm - i.b * u, AY + i.m * h * u], dir = at ? [(at[0] - from[0]) * Math.sign(i.b), (at[1] - from[1]) * Math.sign(i.b)] : [-v.o, -h]; return (x) => (x === undefined ? from : [x, from[1] + dir[1] * (x - from[0]) / dir[0]]); };
      const high = (y) => aim(y)(wall)[1] - AY + drop, meets = (y) => on && Math.abs(high(y)) <= half2;   // (how far over the screen's middle it comes there; whether it falls on it — else it goes on past it)
      const ray = (y, held = meets(y)) => { const to = aim(y); return [[XO, AY + h * u], to(), to(held ? wall : end)]; };
      dish.sheaf.mesh.visible = v.sheaf; if (v.sheaf) {   // (parted where it passes the screen's edges)
        const from = half ? 0 : -DISH.r + 0.05, to = DISH.r - 0.05, cuts = [from], [p, q] = [high(from), high(to)]; if (on) for (const edge of p < q ? [-half2, half2] : [half2, -half2]) if ((edge - p) * (edge - q) < 0) { let [lo, hi] = [from, to]; for (let n = 0; n < 24; n++) { const mid = (lo + hi) / 2; if ((high(mid) - edge) * (p - edge) > 0) lo = mid; else hi = mid; } cuts.push(lo); } cuts.push(to);
        dish.sheaf.set(cuts.slice(1).map((y, k) => { const held = meets((y + cuts[k]) / 2); return [ray(y, held), ray(cuts[k], held)]; }));
      }
      const near = v.o - F, heights = [h, near ? -h * F / near : 99, v.o === 2 * F ? 99 : -h * 2 * F / (v.o - 2 * F), 0];   // where the textbook's four meet the mirror: parallel to the axis, through the focus, through the middle of the sphere, at the mirror's own middle
      dish.rays.forEach((one, k) => { const y = heights[k], ok = v.four && Math.abs(y) <= DISH.r - 0.05; const held = half && y < -1e-6, way = ok && ray(y); one.t.set(ok ? [held ? way.slice(0, 2) : way] : []); if (ok) { const [p, q, w] = way; one.tips[0](p, q, 0.5); if (held) one.tips[1]([0, -9], [1, -9]); else one.tips[1](q, w, 0.35); } else for (const tip of one.tips) tip([0, -9], [1, -9]); });
      const show = v.image && i.b !== Infinity && xm - i.b * u > -5.9 && xm - i.b * u < 5.1 && Math.abs(i.m) * h * u < (i.m < 0 ? 1.65 : 2.05); dish.image.visible = show; if (show) { dish.image.position.set(xm - i.b * u, AY, 0); dish.image.aim(V3(0, Math.sign(i.m), 0)); dish.image.setLength(Math.abs(i.m) * h * u); }
      boards[0].paint(`d|${v.cardD}|${half}|${v.o}|${v.a}|${v.af}|${F}`, (pen) => {
        if (on) { const s = i.bs / v.o * h, k = N / (far ? 7 : 4), open = 1 - i.bs * (1 / F - 1 / v.o); blurred(pen, 2 * DISH.r * Math.abs(open) * k, (p) => { p.fillStyle = '#20242f'; p.fillRect(-N, -N, 3 * N, 3 * N); p.save(); p.translate(N / 2, 0.2 * k); p.scale(-s * k, s * k); letter(p, SHINE); p.restore(); }, half ? -Math.sign(open) : 0); if (half) { pen.globalAlpha = 0.5; pen.fillStyle = '#20242f'; pen.fillRect(0, 0, N, N); pen.globalAlpha = 1; } return; }   // (the screen as it is: 4 cm wide, or 7, from 0.2 cm over the axis down)
        const D = DISH.far, q = i.b === Infinity ? -D / v.o : i.b / v.o * D / (Math.abs(D - i.b) < 1e-6 ? 1e-6 : D - i.b), k = N * 0.94 / (2 * DISH.r); inRound(pen, () => blurred(pen, Math.min(N, eyeBlur(D - i.b) * D * k), (p) => { p.fillStyle = '#46566c'; p.fillRect(-N, -N, 3 * N, 3 * N); p.save(); p.translate(N / 2, N / 2); p.scale(q * h * k, q * h * k); letter(p, SHINE); p.restore(); }));   // (the mirror as the eye sees it; the letter where the lines to its image cross it)
      });
      name(L.thing, true, V3(XO, AY + 0.86, 0), '물체'); name(L.main, true, V3(xm + 0.1, AY + 1.2, 0), `오목 거울${slide(V3(xm, AY, 0))}`); if (on) name(L.card, true, V3(xc, AY - (far ? 1.4 : 1.25), 0), `스크린${slide(V3(xc, AY, 0))}`); name(L.focus, v.focus, V3(dish.focus.position.x, AY - 0.05, 0), '초점'); name(L.center, dish.center.visible, V3(dish.center.position.x, AY - 0.05, 0), '구심'); if (half) name(L.cover, true, V3(xm + 0.5, AY - 0.75, 0), '가리개');
      if (show) name(L.image, !on || Math.abs(i.bs - i.b) > 1, V3(xm - i.b * u, AY + i.m * h * u + (i.m > 0 ? 0.05 : -0.05), 0), i.b < 0 ? '허상' : on && i.b > i.bs ? '실상이 생길 자리' : '실상'); for (const one of [L.focus, L.center, L.card]) one.shift0 = -0.02; L.image.shift0 = i.b > 0 ? -0.02 : 0.06;
      name(L.p0, true, top0(0), on ? '스크린에 맺힌 모습' : '거울에 비친 모습');
      const kindOf = i.b === Infinity ? '상이 생기지 않음' : i.b < 0 ? '확대된 허상' : `${i.m < -1.005 ? '확대된' : i.m > -0.995 ? '축소된' : '크기가 같은'} 실상`;
      const size = (m) => (ctx.advanced ? [`상의 크기는 물체의 ${fix(m, 2)}배`] : []); if (ctx.advanced) out.push(`거울의 초점 거리 ${F} cm`);
      if (on) out.push(`물체에서 스크린까지 ${it('a')} ${fix(far ? v.af : v.a, 1)} cm`, `스크린에서 거울까지 ${it('b')} ${fix(i.bs, 1)} cm`, ...(i.sharp ? size(i.bs / v.o) : []), gold(i.sharp ? `또렷하게 맺힘: ${kindOf}${far && i.bs / v.o * h > 6.8 ? ' (스크린보다 큼)' : ''}` : '흐림')); else out.push(`물체에서 거울까지 ${fix(v.o, 1)} cm`, ...(ctx.advanced && i.b !== Infinity ? [`거울에서 ${i.b > 0 ? '실상' : '허상'}까지 ${fix(Math.abs(i.b), 1)} cm`, ...size(Math.abs(i.m))] : []), gold(kindOf));
    }

    // ====================================== 2 and 3: two lenses ======================================
    // Heights along the way in cm from the axis; the way itself unfolded: s cm on from the first lens (or mirror).
    const INKS = [0xffb35c, 0x7fc4ff];   // from the thing's top, from its foot
    // the edges of the light from one point that gets through: at the first lens it is y0 high and rises `up` for each cm; f1, then after L the eyepiece fe, then the eye
    const through = (y0, up, f1, L, fe, tail) => { const s1 = up - y0 / f1, y1 = y0 + s1 * L, s2 = s1 - y1 / fe; return [[0, y0], [L, y1], [L + tail, y1 + s2 * tail]]; };
    const pairRig = (id, r1, r2) => { const g = new T.Group(); rigs[id].add(g); return { g, first: lensOn(g, r1), second: lensOn(g, r2), eye: eyeball(g), card: cardOn(g, 0.55), sheets: INKS.map((c) => sheet(g, clear(c, 0.24))), edges: INKS.map((c) => threads(g, plain(c), 0.011)), tips: INKS.map((c) => { const ink = plain(c); return [0, 1].map(() => [cone(g, ink, 0.042), cone(g, ink, 0.042)]); }), mid: kit.arrow(0xffd98a, 0.024, false) }; };
    const scope = pairRig('scope', 0.6, 0.58), micro = pairRig('micro', 0.34, 0.6); for (const one of [scope, micro]) one.g.add(one.mid);
    for (const one of [scope, micro]) {
      one.back = INKS.map((c) => dashes(one.g, clear(c, 0.75))); one.last = kit.arrow(0xffd98a, 0.024, false); one.last.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.6; } }); one.g.add(one.last);
      one.dots = [0xe3a93b, 0xc7cfe4].map((c) => add(one.g, new T.SphereGeometry(0.05, 16, 12), plain(c), 0, AY, 0, false, false));
    }
    railOf(scope.g, -3.9, 5); railOf(micro.g, -4.4, 5.1);
    micro.stage = new T.Group(); micro.g.add(micro.stage); add(micro.stage, box(0.05, 0.62, 0.7), new T.MeshStandardMaterial({ color: 0xdcecf5, transparent: true, opacity: 0.55 }), -0.03, AY, 0); add(micro.stage, cyl(0.035, 0.035, AY - 0.5, 10), M.steel, -0.03, (AY - 0.31 + 0.2) / 2, 0); add(micro.stage, box(0.3, 0.16, 0.6), M.dark, -0.03, 0.2, 0); micro.thing = kit.arrow(0xffd98a, 0.012, false); micro.stage.add(micro.thing); micro.thing.position.set(0.02, AY - FLEA.half * FLEA.bigger * CM.micro, 0); micro.thing.setLength(2 * FLEA.half * FLEA.bigger * CM.micro);
    // One pair of lenses: x0: where the first stands; pts: the light's edges for the two points ([[y0, up], [y0, up]] each); mid: the middle image [how far on, half its height with its sign]
    function drawPair(rig, u, x0, L, fe, f1, beams, mid, card, before) {
      const behind = eyeAway();
      const X = (s) => x0 + s * u, Y = (y) => AY + y * u; rig.first.position.x = x0; rig.second.position.x = X(L); rig.eye.position.set(X(L + behind), AY, 0); rig.card.visible = card !== null; if (card !== null) rig.card.position.x = X(card);
      beams.forEach((edges, k) => {
        const lines = edges.map(([y0, up]) => { const pts = through(y0, up, f1, L, fe, behind), cut = card === null ? pts : [pts[0], [card, y0 + (up - y0 / f1) * card]]; return [[-before, y0 - up * before], ...cut].map(([s, y]) => [X(s), Y(y)]); });
        const on = vals().sheaf; rig.sheets[k].mesh.visible = on; if (on) rig.sheets[k].set([lines]); rig.edges[k].set(on ? lines : []);
        rig.tips[k].forEach(([one, two], n) => { if (on) one(lines[n][0], lines[n][1], 0.6); else one([0, -9], [1, -9]); if (on && card === null && L > mid[0] + 0.5) two(lines[n][1], lines[n][2], (mid[0] + (L - mid[0]) * 0.55) / L); else two([0, -9], [1, -9]); });   // (the second past the middle image: the light goes on)
      });
      rig.mid.visible = card === null && vals().image && L > mid[0]; rig.mid.position.set(X(mid[0]), Y(-mid[1]), 0); rig.mid.aim(V3(0, Math.sign(mid[1]), 0)); rig.mid.setLength(2 * Math.abs(mid[1]) * u);
    }
    // The last image: where the light seems to come from, seen from behind the eyepiece. It is drawn where there is room for it (from `far` cm on, to `high` cm from the axis);
    // the light is carried on back to it, or as far as there is room. mid: as above. Not drawn along the axis: it would stand before all the rest. Gives [where, half its height] (units), or null
    function drawLast(rig, u, x0, L, fe, f1, beams, mid, card, far, high) {
      const half = Math.abs(mid[1]), v = throughEyepiece(half, L - mid[0], fe).v, room = card === null && vals().image && v > 0 && !fromEnd(), tall2 = half * v / (L - mid[0]), at = [x0 + (L - v) * u, tall2 * u], on = rig.last.visible = room && v !== Infinity && L - v > far && tall2 < high;
      if (on) { rig.last.position.set(at[0], AY + at[1], 0); rig.last.aim(V3(0, -1, 0)); rig.last.setLength(2 * at[1]); }
      beams.forEach((edges, k) => rig.back[k].set(!room || !vals().sheaf ? [] : edges.map(([y0, up]) => { const [, [, y1], [, y2]] = through(y0, up, f1, L, fe, 1), rise = y2 - y1; let s = Math.max(far, v === Infinity ? -99 : L - v); const y = y1 + rise * (s - L); if (Math.abs(y) > high) s = L + (Math.sign(y) * high - y1) / rise; return [[x0 + L * u, AY + y1 * u], [x0 + s * u, AY + (y1 + rise * (s - L)) * u]]; })));
      return on ? at : null;
    }
    // the two foci the lenses' work turns on (cm from the first lens): the first lens's and the eyepiece's
    function drawFoci(rig, u, x0, first, second, on) {
      const at1 = x0 + first * u, at2 = x0 + second * u, one = Math.abs(at1 - at2) < 0.02, short = first < 0 && tall(); rig.dots.forEach((ball, k) => { ball.visible = on && !(one && k); ball.position.x = k ? at2 : at1; });
      name(L.focus, on, V3(at1, AY + (first < 0 ? -0.05 : 0.05), 0), one ? '두 렌즈의 초점' : short ? '초점' : '대물렌즈의 초점'); name(L.center, on && !one, V3(at2, AY + (first < 0 ? 0.05 : -0.05), 0), short ? '초점' : '접안렌즈의 초점'); L.focus.shift0 = first < 0 ? -0.02 : 0.06; L.center.shift0 = first < 0 ? 0.06 : -0.02;   // (in the microscope the other way up: its middle image hangs by the eyepiece's focus)
    }
    const PXD = N / 40;   // px to a degree on the round boards
    const seenAs = (blur, angle) => [blur * DEG * PXD, 2 * Math.tan(angle / 2) / Math.tan(20 / DEG) * N / 2];
    let XS = -2.6;   // where the objective stands: nearer the end of the bench when the lenses are chosen freely
    const tubeG = {}; { for (const id of ['newton', 'casse']) { tubeG[id] = new T.Group(); rigs.scope.add(tubeG[id]); } }
    const pairOf = (order) => (order === 'var' ? [vals().fo, vals().fe] : order === 'long' ? [SCOPE.long, SCOPE.short] : [SCOPE.short, SCOPE.long]), lenses = () => pairOf(vals().order);
    // how far behind the eyepiece the eye stands: with lenses of one's choice, where all the light that has come through the objective meets
    function eyeAway() { const v = vals(), at = (fe, far) => fe * (far + fe) / far; return isVar(v) ? at(v.fe, v.fo) : isMicro(v) && v.fem !== MICRO.fe ? at(v.fem, microAt(v).b) : EYE.back; }
    function drawScope(out) {
      const v = vals(), kep = isKepler(v), card = kep && hasCard(v), free = isVar(v); XS = free ? -3.6 : -2.6; scope.g.visible = kep; tubeG.newton.visible = v.tube === 'newton'; tubeG.casse.visible = v.tube === 'casse'; const u = CM.scope;
      const [f1, fe] = kep ? lenses() : [9, 3], half = SHIP.slope * f1, see = throughEyepiece(half, kep ? v.L - f1 : 3, fe, eyeAway()), power = ctx.advanced ? [`각배율 = ${f1} cm ÷ ${fe} cm = ${fix(f1 / fe, 1)}배`] : [];
      boards[0].paint('naked ship', (pen) => inRound(pen, () => blurred(pen, 0, drawShip(seenAs(0, 2 * Math.atan(SHIP.slope))[1], false)))); const [w, high] = seenAs(see.blur, see.angle);
      if (kep && !card) walk(v); else walked = null;
      boards[1].paint(`s|${card}|${v.tube}|${v.order}|${f1}|${fe}|${kep ? v.L : 0}|${v.cs}`, (pen) => { if (card) { const k = N / 1.6; blurred(pen, 2 * ap1() * Math.abs(1 - v.cs / f1) * k, drawShip(2 * SHIP.slope * v.cs * k, true)); } else inRound(pen, () => blurred(pen, w, drawShip(high, true))); });
      name(L.p0, true, top0(0), '맨눈으로 본 모습'); name(L.p1, true, top0(1), card ? '스크린에 맺힌 모습 (확대)' : '접안렌즈로 본 모습');
      if (!kep) { drawTube(v.tube); out.push(`반사경에서 부경까지 ${fix(v.tube === 'newton' ? NEWTON.flat : CASSE.gap, 1)} cm`, `중간 상의 높이 ${fix(2 * half * 10, 0)} mm`, `보이는 각: 맨눈 5.7°, 접안렌즈 ${fix(see.angle * DEG, 1)}°`, ...power, gold('또렷함')); return; }
      const swapped = v.order === 'short'; [scope.first, scope.second].forEach((one, k) => { one.children[0].scale.x = (k ? fe : f1) > 5 ? 0.75 : 1.6; }); const A = ap1(), beam = (s) => [[A, s], [-A, s]];
      drawPair(scope, u, XS, v.L, fe, f1, [beam(-SHIP.slope), beam(SHIP.slope)], [f1, -half], card ? v.cs : null, free ? 5 : 5.5);
      const last = drawLast(scope, u, XS, v.L, fe, f1, [beam(-SHIP.slope), beam(SHIP.slope)], [f1, -half], card ? v.cs : null, free ? -5 : -5.6, 2.85); if (last) { name(L.last, true, V3(last[0], AY - last[1], 0), '최종 상'); L.last.shift0 = -0.02; }
      drawFoci(scope, u, XS, f1, v.L - fe, v.focusS && !card);
      lightName(V3(XS - 1.7, AY + 0.75, 0), V3(XS - 1.3, AY - 0.8, 0)); name(L.main, true, V3(XS, AY + 0.68, 0), `대물렌즈 ${f1} cm`); name(L.piece, true, V3(XS + v.L * u, AY + 0.66, 0), `접안렌즈 ${fe} cm${slide(V3(XS + v.L * u, AY, 0))}`); if (card) name(L.card, true, V3(XS + v.cs * u, AY - 0.6, 0), `스크린${slide(V3(XS + v.cs * u, AY, 0))}`); else name(L.mid, v.image, V3(XS + f1 * u, AY - half * u - 0.05, 0), '중간 상'); L.card.shift0 = L.mid.shift0 = -0.02;
      out.push(`두 렌즈 사이의 거리 ${fix(v.L, 1)} cm${swapped ? ' (맞바꿈)' : ''}`); if (card) out.push(`대물렌즈에서 스크린까지 ${fix(v.cs, 1)} cm`, gold(onCard() ? '또렷하게 맺힘' : '흐림')); else out.push(`중간 상의 높이 ${fix(2 * half * 10, 0)} mm`, `보이는 각: 맨눈 5.7°, 접안렌즈 ${fix(see.angle * DEG, 1)}°`, ...power, gold(isClear(see.blur) ? '또렷함' : `흐려진 정도 ${fix(see.blur * DEG, 1)}°`));
    }
    const ink = (k, text) => `<span style="color: #${INKS[k].toString(16)}">${text}</span>`;
    const lightName = (over, under, whose = '돛단배의 ') => { name(L.light, vals().sheaf, tall() ? under : over, `${tall() ? '' : whose}${ink(0, '위')}와 ${ink(1, '아래')}에서 온 빛`); L.light.shift0 = tall() ? -0.02 : 0.06; };   // (on an upright screen under the light, and shorter)
    // what is seen through the Keplerian with its lenses L cm apart, and whether the screen stands in the middle image (to 1 mm)
    const lookAt = (order, L) => { const [f1, fe] = pairOf(order); return throughEyepiece(SHIP.slope * f1, L - f1, fe, eyeAway()); };
    const onCard = () => { const v = vals(); return isMicro(v) ? Math.abs(v.cm - microAt(v).b) < 0.15 : Math.abs(v.cs - lenses()[0]) < 0.15; };
    const objective = (v) => (isFit(v) ? v.fom : MICRO.fo), thingAt = (v) => (isFit(v) ? MICRO.fit * v.fom / (MICRO.fit - v.fom) : MICRO.at[v.place]), whereIs = (v) => fix(thingAt(v), isFit(v) ? 2 : 1), microAt = (v) => imageOf(thingAt(v), objective(v)), midThere = (v) => (hasCard(v) ? onCard() : v.Lm > microAt(v).b + 1e-6);   // (the microscope's middle image; whether it is to be seen: on the screen, or with the eyepiece behind it)
    // how far apart the lenses have stood while one looked through them (mm), in either order: the graph is drawn there
    const seen = { long: new Set(), short: new Set(), var: new Set() }; let walked = null;
    function walk(v) { const now = Math.round(v.L * 10), from = walked && walked.order === v.order ? walked.at : now; for (let k = Math.min(from, now); k <= Math.max(from, now); k++) seen[v.order].add(k); walked = { order: v.order, at: now }; }
    const sizes = new Set(), forgetSeen = () => { seen.long.clear(); seen.short.clear(); seen.var.clear(); walked = null; sizes.clear(); };   // (sizes: the places of the microscope's thing in which its middle image has been seen)
    const ap1 = () => (vals().order === 'short' ? 0.35 : 1.2);   // half as wide as the light that gets through both lenses (cm)
    // ---------- the two reflecting telescopes: nothing in them moves, so their light is drawn once ----------
    const tubes = { newton: { x: -1.2 }, casse: { x: 0.4 } };
    {
      const u = CM.scope, R = 1.5, tube = (g, x0, x1, r) => { const one = add(g, cyl(r, r, x1 - x0, 48).rotateZ(Math.PI / 2), clear(0x9fb4d6, 0.13), (x0 + x1) / 2, AY, 0, false, false); one.geometry.dispose(); one.geometry = new T.CylinderGeometry(r, r, x1 - x0, 48, 1, true).rotateZ(Math.PI / 2); one.renderOrder = 1; for (const x of [x0, x1]) add(g, new T.TorusGeometry(r, 0.025, 8, 56).rotateY(Math.PI / 2), M.steel, x, AY, 0); for (const x of [x0 + 0.5, x1 - 0.5]) add(g, box(0.16, AY - r, 0.5), M.dark, x, (AY - r) / 2, 0); };
      const lightOf = (g, k, pairs) => {   // (all of it in g.light; arrowheads on the outer edges — the third past the middle image)
        const ink = plain(INKS[k]), all = g.light || (g.light = new T.Group()); g.add(all); sheet(all, clear(INKS[k], 0.26)).set(pairs); threads(all, ink, 0.009).set(pairs.flat()); for (const [way] of pairs) [0.45, 0.5, 0.78, 0.55].forEach((t, n) => cone(all, ink, 0.038)(way[n], way[n + 1], t));
      };
      const midOf = (g, x, y, dir) => { g.mid = kit.arrow(0xffd98a, 0.024, false); g.add(g.mid); g.mid.position.set(x, y, 0); g.mid.aim(dir); g.mid.setLength(2 * SHIP.slope * 9 * u); };   // (from the ship's foot to its top)
      {   // Newton's: a flat mirror at 45° throws the light up out of the tube
        const g = tubeG.newton, x = tubes.newton.x, xf = x - NEWTON.flat * u; tube(g, x - 9.4 * u, x + 0.2, 0.78); const main = new T.Group(); main.position.set(x, AY, 0); g.add(main); dishOf(main, 0.66, bowl(2 * NEWTON.f * u));
        const flat = add(g, cyl(NEWTON.flatR * u, NEWTON.flatR * u, 0.05, 40).scale(1.41, 1, 1), M.silver, xf - 0.018, AY - 0.018, 0); flat.rotation.z = -Math.PI / 4; add(g, box(0.02, 0.78 - 0.1, 0.02), M.steel, xf - 0.1, AY - 0.45, 0);
        const ring = lensOn(g, 0.52, 9); ring.children.slice(2).forEach((one) => { one.visible = false; }); const hold = new T.Group(); g.add(hold); hold.add(ring); ring.position.set(0, -9, 0); hold.rotation.z = Math.PI / 2; const up = 12 - NEWTON.flat; hold.position.set(xf, AY + up * u, 0); const eye = eyeball(g); eye.position.set(xf, AY + (up + EYE.back) * u, 0); eye.rotation.z = Math.PI / 2;
        INKS.forEach((_, k) => { const s = k ? SHIP.slope : -SHIP.slope, pairs = [1, -1].map((side) => [R, NEWTON.flatR + 0.02].map((q) => { const y0 = side * q, pts = through(y0, s, 9, 12, 3, EYE.back), y1 = pts[1][1], rise = (y1 - y0) / 12, hit = (NEWTON.flat + y0) / (1 - rise), fold = ([d, y]) => [xf - y * u, AY + (d - NEWTON.flat) * u];   // (on the flat mirror: as far on as it is high)
          return [[x - 14 * u, AY + (y0 - s * 14) * u], [x + bowl(18 * u)(y0 * u), AY + y0 * u], fold([hit, y0 + rise * hit]), fold(pts[1]), fold(pts[2])]; })); lightOf(g, k, pairs); });
        const half = SHIP.slope * 9 * u, ym = AY + (9 - NEWTON.flat) * u; midOf(g, xf - half, ym, XX);
        tubes.newton.at = { flat: V3(xf, AY - 0.5, 0), main: V3(x, AY + 0.8, 0), piece: V3(xf + 0.55, AY + up * u, 0), mid: V3(xf + half + 0.08, ym, 0), light: V3(x - 12.8 * u, AY + 0.95, 0), under: V3(x - 12 * u, AY - 1, 0) };
      }
      {   // Cassegrain's: a bulging mirror sends it back through a hole in the first
        const g = tubeG.casse, x = tubes.casse.x, x2 = x - CASSE.gap * u; tube(g, x - 4.4 * u, x + 0.2, 0.78); const main = new T.Group(); main.position.set(x, AY, 0); g.add(main); const face = bowl(2 * CASSE.f1 * u); tubes.casse.whole = dishOf(main, 0.66, face, 0.27); const open = tubes.casse.open = new T.Group(); main.add(open); dishOf(open, 0.66, face, 0.27, 0.09, true); const small = new T.Group(); small.position.set(x2, AY, 0); g.add(small); dishOf(small, CASSE.r2 * u, bowl(-2 * CASSE.f2 * u), 0, -0.05); for (const q of [-1, 1]) add(g, box(0.02, 0.44, 0.02), M.steel, x2 - 0.04, AY + q * 0.56, 0);
        const ring = lensOn(g, 0.52); ring.position.x = x + 4 * u; const eye = eyeball(g); eye.position.set(x + (4 + EYE.back) * u, AY, 0);
        INKS.forEach((_, k) => { const s = k ? SHIP.slope : -SHIP.slope, pairs = [1, -1].map((side) => [R, CASSE.r2 + 0.02].map((q) => { const y0 = side * q, s1 = s - y0 / CASSE.f1, y1 = y0 + s1 * CASSE.gap, s2 = s1 - y1 / CASSE.f2, y2 = y1 + s2 * (CASSE.gap + 4), s3 = s2 - y2 / 3; return [[x - 12 * u, AY + (y0 - s * 12) * u], [x + bowl(12 * u)(y0 * u), AY + y0 * u], [x2 + bowl(16.8 * u)(y1 * u), AY + y1 * u], [x + 4 * u, AY + y2 * u], [x + (4 + EYE.back) * u, AY + (y2 + s3 * EYE.back) * u]]; })); lightOf(g, k, pairs); });
        const half = SHIP.slope * 9 * u; midOf(g, x + u, AY + half, V3(0, -1, 0));
        tubes.casse.at = { flat: V3(x2, AY - 0.4, 0), main: V3(x, AY + 0.8, 0), piece: V3(x + 4 * u, AY + 0.62, 0), mid: V3(x + u, AY - half - 0.05, 0), light: V3(x - 10 * u, AY + 0.95, 0), under: V3(x - 9.4 * u, AY - 1, 0) };
      }
    }
    function drawTube(id) {
      const v = vals(), at = tubes[id].at, g = tubeG[id], newton = id === 'newton', low = tall() || (S.squat() && !newton); g.light.visible = v.sheaf; g.mid.visible = v.image; tubes.casse.whole.visible = fromEnd(); tubes.casse.open.visible = !fromEnd();
      name(L.main, true, at.main, '반사경 (오목 거울)'); name(L.flat, true, low ? at.flat.clone().setY(AY - 0.8) : at.flat, newton ? '부경 (평면거울)' : '부경 (볼록 거울)'); S.beside(L.flat, low && !tall() ? -1 : 0); L.flat.shift0 = -0.02; name(L.piece, true, at.piece, '접안렌즈 3 cm'); S.beside(L.piece, newton ? 1 : 0); name(L.mid, v.image, at.mid, '중간 상'); S.beside(L.mid, newton ? 1 : 0); L.mid.shift0 = newton ? 0 : -0.02; lightName(at.light, at.under);
    }
    const XM = -1.35;
    function drawMicro(out) {
      const v = vals(), u = CM.micro, o = thingAt(v), fo = objective(v), fe = v.fem, i = microAt(v), card = hasCard(v), half = FLEA.half * -i.m, there = v.Lm > i.b + 1e-6, see = throughEyepiece(half, v.Lm - i.b, fe, eyeAway()), B = FLEA.bigger; micro.stage.position.x = XM - o * u; if (midThere(v)) sizes.add(v.place);
      const edge = (h) => [0.5, -0.5].map((y0) => [y0, (y0 - h) / o]), beams = [edge(FLEA.half * B), edge(-FLEA.half * B)], mid = [i.b, i.m * FLEA.half * B], at = card ? v.cm : null; drawPair(micro, u, XM, v.Lm, fe, fo, beams, mid, at, o);
      const last = drawLast(micro, u, XM, v.Lm, fe, fo, beams, mid, at, -11.8, 4.75); if (last) { const aside = last[0] > -4 && last[0] < XM; name(L.last, true, V3(last[0] - (aside ? 0.06 : 0), AY + (aside ? 0.3 - last[1] : last[1]), 0), '최종 상'); S.beside(L.last, aside ? -1 : 0); L.last.shift0 = aside ? 0 : 0.06; }
      drawFoci(micro, u, XM, -fo, v.Lm - fe, v.focusS && !card);
      boards[0].paint('naked flea', (pen) => inRound(pen, () => blurred(pen, 0, drawFlea(seenAs(0, 0.004)[1], false)))); const [w, high] = v.Lm - i.b > 0.01 ? seenAs(see.blur, see.angle) : [N, N];
      boards[1].paint(`m|${card}|${v.place}|${fo}|${fe}|${v.Lm}|${v.cm}`, (pen) => { if (card) { const k = N / 1; blurred(pen, 1 * Math.abs(1 - v.cm / i.b) * k, drawFlea(2 * FLEA.half * v.cm / o * k, true)); } else inRound(pen, () => blurred(pen, w, drawFlea(Math.min(high, 4 * N), true))); });
      name(L.p0, true, top0(0), '맨눈으로 본 모습'); name(L.p1, true, top0(1), card ? '스크린에 맺힌 모습 (확대)' : '접안렌즈로 본 모습');
      const xp = XM + v.Lm * u, low = S.squat(), under = low ? V3(XM + 1.7, AY + 0.5, 0) : V3(XM + 1.1, AY - 0.42, 0); lightName(under, under, low ? '' : '물체의 '); L.light.shift0 = low ? 0.06 : -0.02;   // (on a low screen over the light: under it stands the frame's button)
      name(L.thing, true, V3(XM - o * u, AY + 0.33, 0), '물체 1 mm'); name(L.main, true, V3(XM, AY + 0.4, 0), `대물렌즈 ${fo} cm`); name(L.piece, true, V3(xp, AY + 0.68, 0), `접안렌즈 ${fe} cm${slide(V3(xp, AY, 0))}`); if (card) name(L.card, true, V3(XM + v.cm * u, AY - 0.6, 0), `스크린${slide(V3(XM + v.cm * u, AY, 0))}`); else name(L.mid, v.image && there, V3(XM + i.b * u, AY - Math.abs(mid[1]) * u, 0), '중간 상'); L.card.shift0 = L.mid.shift0 = -0.02;
      if (isFit(v)) out.push(`대물렌즈에서 물체까지 ${whereIs(v)} cm`); out.push(`두 렌즈 사이의 거리 ${fix(v.Lm, 1)} cm`); if (card) out.push(`대물렌즈에서 스크린까지 ${fix(v.cm, 1)} cm`, ...(onCard() ? [`중간 상의 크기 ${fix(-i.m, 1)} mm`] : []), gold(onCard() ? '또렷하게 맺힘' : '흐림'));
      else if (!there) out.push('접안렌즈 앞에 중간 상이 생기지 않음', gold('흐림')); else out.push(`중간 상의 크기 ${fix(-i.m, 1)} mm`, `보이는 각: 맨눈 0.23°, 접안렌즈 ${angleText(see) ? `${angleText(see)}°` : '–'}`, ...(ctx.advanced ? [`전체 배율 = ${fix(-i.m, 2)} × 25 cm ÷ ${fe} cm = ${fix(-i.m * EYE.near / fe, 1)}배`] : []), gold(isClear(see.blur) ? '또렷함' : '흐림'));
    }

    // ====================================== 4. the aberrations ======================================
    const HUES = { red: [0.82, 0.11, 0.08], green: [0.08, 0.71, 0.15], blue: [0.1, 0.18, 0.77] }, flaws = { pieces: {} }, XL = { lens: -0.6, bowl: 2.6 };
    {
      const g = rigs.flaws, u = CM.flaws; railOf(g, -5.2, 4.6);
      const stand = (one, x = 0, low = AF - 2.1) => { add(one, cyl(0.06, 0.06, low - 0.1, 10), M.steel, x, (low + 0.28) / 2, 0); add(one, box(0.6, 0.16, 0.8), M.dark, x, 0.2, 0); };
      for (const kind of ['sphere', 'para']) { const one = flaws.pieces[kind] = new T.Group(), top = new T.Group(); g.add(one); one.add(top); top.position.y = AF; dishOf(top, 5.2 * u, kind === 'sphere' ? bowl(BOWL * u) : (r) => -r * r / (2 * BOWL * u)); stand(one, 0.12); one.position.x = XL.bowl; }
      for (const kind of ['single', 'double']) {   // each glass between its two faces, as they are
        const one = flaws.pieces[kind] = new T.Group(), faces = GLASS[kind], r = 2.3, face = ([x, R]) => (q) => x + R - Math.sign(R) * Math.sqrt(R * R - q * q); g.add(one);
        for (let k = 0; k + 1 < faces.length; k++) { const pts = []; for (let n = 0; n <= 16; n++) pts.push(new T.Vector2(r * n / 16 * u, face(faces[k])(r * n / 16) * u)); for (let n = 16; n >= 0; n--) pts.push(new T.Vector2(r * n / 16 * u, face(faces[k + 1])(r * n / 16) * u)); add(one, new T.LatheGeometry(pts, 48).rotateZ(-Math.PI / 2), k ? new T.MeshStandardMaterial({ color: 0x9fc7a8, transparent: true, opacity: 0.5, roughness: 0.12, depthWrite: false, side: T.DoubleSide }) : glass, 0, AF, 0, false, false).renderOrder = 3; }
        add(one, new T.TorusGeometry(r * u + 0.03, 0.04, 10, 56).rotateY(Math.PI / 2), M.steel, 0, AF, 0); stand(one, 0, AF - r * u); one.position.x = XL.lens;
      }
      flaws.iris = new T.Group(); g.add(flaws.iris); flaws.film = { lens: cardOn(g, 0.8, AF), bowl: cardOn(g, 0.22, AF), wide: cardOn(g, 0.7, AF) };   // (wide: for the whole field before a mirror)
      flaws.rays = { white: threads(g, plain(0xf3eedf), 0.009), red: threads(g, plain(0xff6a55), 0.009), green: threads(g, plain(0x63d97d), 0.009), blue: threads(g, plain(0x6f9bff), 0.009) };
    }
    const wideNow = () => (isBowl(vals().kind) ? vals().apM : vals().apL), coloursNow = () => (vals().light === 'white' ? ['red', 'green', 'blue'] : ['red']);
    const widest = (kind) => (isBowl(kind) ? 10 : 4), whole = () => (isBowl(vals().kind) ? vals().shotM : vals().shot) === 'lamps';
    let irisWas = '', traced = { key: '' };
    function traceAll() {   // the light from the middle of the moon (rays at 100 heights), and that of the lamps all over the field (a net of rays): worked out once for each glass and stop
      const v = vals(), D = wideNow(), key = `${v.kind}|${D}|${v.light}|${whole()}`; if (key === traced.key) return traced;
      const mid = coloursNow().map((c) => ({ c, rays: Array.from({ length: 100 }, (_, k) => (k + 0.5) / 100 * D / 2).map((h) => ({ h, ray: follow(v.kind, h, 0, 0, LINES[c]) })) })), field = {};
      if (whole()) { const net = []; for (let k = 0; k < 700; k++) { const q = Math.sqrt((k + 0.5) / 700) * D / 2, at = k * 2.39996; net.push([q * Math.cos(at), q * Math.sin(at)]); }   // (as the seeds of a sunflower: spread evenly, in no rows)
        for (const q of [0, 1, 2, 4, 5, 8]) field[q] = coloursNow().map((c) => ({ c, rays: net.map(([y, z]) => follow(v.kind, y, z, Math.sqrt(q) * 0.08, LINES[c])).filter(Boolean) })); }
      return (traced = { key, mid, field });
    }
    // how far the light of one point is spread on the film (root mean square, mm): in the middle for each colour, and in the corner of the field
    function spread() {
      const v = vals(), { mid, field } = traceAll(), rms = (list) => Math.sqrt(list.reduce((sum, [w, r]) => sum + w * r * r, 0) / list.reduce((sum, [w]) => sum + w, 0));
      const each = mid.map(({ rays }) => rms(rays.map(({ h, ray }) => [h, onFilm(ray, v.kind, v.film)[0] * 10]))), most = Math.max(...each), apart = most - Math.min(...each); if (!whole()) return { most, apart };
      const spots = field[8].flatMap(({ rays }) => rays.map((ray) => onFilm(ray, v.kind, v.film).map((x) => x * 10))), m = [0, 1].map((k) => spots.reduce((sum, p) => sum + p[k], 0) / spots.length); let corner = 0; for (let k = 0; k < 24; k++) { const c = Math.cos(k / 48 * TAU), n = Math.sin(k / 48 * TAU); let [lo, hi] = [Infinity, -Infinity]; for (const [y, z] of spots) { const x = y * c + z * n; lo = Math.min(lo, x); hi = Math.max(hi, x); } corner = Math.max(corner, hi - lo); }   // (corner: how wide the patch is, across its longest way)
      return { most, apart, corner, edge: rms(spots.map((p) => [1, Math.hypot(p[0] - m[0], p[1] - m[1])])) };
    }
    // (advanced) how wide (mm) the patch is that one point of the middle of the picture makes, all the light in these colours together: rays at 40 heights, up to the stop's edge
    const fans = {}, fanOf = (kind, c) => (fans[kind + c] ??= Array.from({ length: 40 }, (_, k) => (k + 1) / 80 * widest(kind)).map((h) => ({ h, ray: follow(kind, h, 0, 0, LINES[c]) })));
    function widthAt(kind, colours, D, film) { let most = 0; for (const c of colours) for (const { h, ray } of fanOf(kind, c)) if (h < D / 2 + 1e-9) most = Math.max(most, Math.abs(onFilm(ray, kind, film)[0])); return 20 * most; }
    // and the same with the film where the patch is least (it grows to either side of that place)
    const least = {}, leastOf = (kind, colours, D) => (least[`${kind}|${colours}|${D}`] ??= (() => { let [a, b] = [9, 10.8]; for (let n = 0; n < 30; n++) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (widthAt(kind, colours, D, p) < widthAt(kind, colours, D, q)) b = q; else a = p; } return widthAt(kind, colours, D, a); })());
    const widthText = () => { const v = vals(), mid = fix(widthAt(v.kind, coloursNow(), wideNow(), v.film), 2); return whole() ? [mid, fix(spread().corner, 2)] : [mid]; };
    function exactly() {   // what the advanced mode writes besides
      const v = vals(), cs = coloursNow(), at = (c, h) => fix(crossing(v.kind, h, LINES[c]), 2), [mid, corner] = widthText();
      return [isBowl(v.kind) || cs.length < 2 ? `초점의 위치: 광축 가까이 ${at('red', 0.05)} cm, 조리개 끝 ${at('red', wideNow() / 2)} cm` : `초점의 위치: 적색 ${at('red', 0.05)}, 녹색 ${at('green', 0.05)}, 청색 ${at('blue', 0.05)} cm`, `퍼진 폭: ${corner ? `가운데 ${mid} mm, 가장자리 ${corner} mm` : `${mid} mm`}`];
    }
    // in words, as the picture shows it: the whole field is drawn 17 times smaller than the moon, so there it takes more to be seen
    function lookOf() { const { most, apart, edge } = spread(), one = (x, much) => (x > much ? '흐림' : '또렷함'), hue = (much) => (apart > much ? ', 색이 번짐' : ''); return whole() ? `가운데 ${one(most, 0.25)}${hue(0.2)} / 가장자리 ${one(edge, 0.25)}` : one(most, 0.07) + hue(0.06); }
    function looksShort() {   // the same for the table, whose column is narrow
      const [mid, edge] = lookOf().split(' / '); if (!edge) return mid; const clear = [mid, edge].map((x) => x.includes('또렷함')), hue = mid.includes('번짐') ? ', 색이 번짐' : '';
      return (clear[0] === clear[1] ? `모두 ${clear[0] ? '또렷함' : '흐림'}` : `${clear[0] ? '가운데' : '가장자리'}만 또렷함`) + hue;
    }
    const picture = document.createElement('canvas'), pictureP = picture.getContext('2d');
    function develop(pen, light, n, tone) {   // light: how much of [r, g, b] on each dot
      picture.width = picture.height = n; const image = pictureP.createImageData(n, n); for (let k = 0; k < n * n; k++) { for (let c = 0; c < 3; c++) image.data[4 * k + c] = 12 + 243 * tone(light[3 * k + c]); image.data[4 * k + 3] = 255; } pictureP.putImageData(image, 0, 0); pen.imageSmoothingQuality = 'high'; pen.drawImage(picture, 0, 0, N, N);
    }
    function scaleBar(pen, px, text, x = N - 20 - px) { pen.fillStyle = '#d8d2c4'; pen.fillRect(x, N - 20, px, 4); pen.font = '600 24px Georgia, serif'; pen.textAlign = 'center'; pen.fillText(text, Math.min(x + px / 2, N - 56), N - 30); }
    const SPOT = 1.5, FIELD = 2.6, NEAR = [9.9, 0.95], TALLER = 2;   // half as wide as the pictures: the moon (mm), the whole field (cm); about the focus: where its middle is, and half its width (cm); how many times as large its heights are drawn for a lens, whose light is slender
    function paintMoon(pen) {   // every patch of even light (the moon; less, its dark plains) spread as the light of its points is: worked out along one radius, for each colour
      const { mid } = traceAll(), v = vals(), n = 160, cells = 130, cell = 2.7 / cells, light = new Float32Array(n * n * 3), full = (widest(v.kind) / 2) ** 2, patches = [[0, 0, 1, 1], ...MOON.seas.map(([x, y, a]) => [x, y, a, -0.3])];
      for (const { c, rays } of isBowl(v.kind) ? mid.slice(0, 1) : mid) {   // (a mirror sends every colour the same way)
        const hue = isBowl(v.kind) ? [0, 1, 2].map((m) => mid.reduce((sum, one) => sum + HUES[one.c][m], 0)) : HUES[c], step = wideNow() / 2 / rays.length, rings = rays.map(({ h, ray }) => [2 * h * step / full, Math.abs(onFilm(ray, v.kind, v.film)[0]) * 10]), sum = new Float32Array(n * n);
        for (const [x, y, a, much] of patches) {
          const along = new Float32Array(cells + 2); for (let k = 0; k <= cells; k++) for (const [w, r] of rings) along[k] += much * w * inside(k * cell, r, a * MOON.r);
          for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = ((i + 0.5) / n * 2 - 1) * SPOT - x * MOON.r, o = (1 - (j + 0.5) / n * 2) * SPOT - y * MOON.r, q = Math.sqrt(p * p + o * o) / cell, k = q | 0; if (k < cells) sum[j * n + i] += along[k] + (along[k + 1] - along[k]) * (q - k); }
        }
        for (let k = 0; k < n * n; k++) for (let m = 0; m < 3; m++) light[3 * k + m] += sum[k] * hue[m];
      }
      develop(pen, light, n, (e) => clamp(e, 0, 1) ** 0.45); scaleBar(pen, N / (2 * SPOT), '1 mm');
    }
    function paintField(pen) {
      const { field } = traceAll(), v = vals(), n = 220, light = new Float32Array(n * n * 3), part = (wideNow() / widest(v.kind)) ** 2;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const turn = Math.atan2(b, a), cs = Math.cos(turn), sn = Math.sin(turn); for (const { c, rays } of field[a * a + b * b]) for (const ray of rays) { const [y, z] = onFilm(ray, v.kind, v.film), px = ((y * cs - z * sn) / FIELD + 1) * n / 2 - 0.5, py = ((y * sn + z * cs) / FIELD + 1) * n / 2 - 0.5, i = Math.floor(px), j = Math.floor(py), fx = px - i, fy = py - j; for (const [p, q, w] of [[i, j, (1 - fx) * (1 - fy)], [i + 1, j, fx * (1 - fy)], [i, j + 1, (1 - fx) * fy], [i + 1, j + 1, fx * fy]]) if (p >= 0 && q >= 0 && p < n && q < n) for (let m = 0; m < 3; m++) light[3 * (q * n + p) + m] += w * part * HUES[c][m]; } }
      develop(pen, light, n, (e) => (1 - Math.exp(-0.13 * e)) ** 0.6); scaleBar(pen, N / (2 * FIELD), '1 cm');
    }
    // The rays that are drawn: at the same heights whatever the stop, so that it is seen which of them it holds back
    const HEIGHTS = { bowl: [0.9, 1.9, 2.9, 3.9, 4.9], lens: [0.45, 0.95, 1.45, 1.95] }, INK = { white: '#f3eedf', red: '#ff6a55', green: '#66ee84', blue: '#6f9bff' };
    function drawnRays() { const v = vals(), mirror = isBowl(v.kind), white = v.light === 'white'; return HEIGHTS[mirror ? 'bowl' : 'lens'].flatMap((q) => [q, -q]).map((h) => ({ h, parts: Math.abs(h) > wideNow() / 2 ? [] : (white && !mirror ? ['red', 'green', 'blue'] : ['red']).map((c) => ({ ink: white && mirror ? 'white' : c, ray: follow(v.kind, h, 0, 0, LINES[c]) })) })); }
    function paintNear(pen) {   // the light about the focus, as it lies in the scene: how far from the glass goes the same way
      const v = vals(), mirror = isBowl(v.kind), k = N / (2 * NEAR[1]), X = (far) => N / 2 + (mirror ? -1 : 1) * (far - NEAR[0]) * k, Y = (y) => N / 2 - y * k * (mirror ? 1 : TALLER), [from, to] = [NEAR[0] - 1, NEAR[0] + 1];
      const stroke = (color, wide, faint, a, b) => { pen.globalAlpha = faint; pen.strokeStyle = color; pen.lineWidth = wide; pen.beginPath(); pen.moveTo(...a); pen.lineTo(...b); pen.stroke(); pen.globalAlpha = 1; };
      pen.fillStyle = '#232a3d'; pen.fillRect(0, 0, N, N); stroke('#8d97b4', 1.5, 1, [0, N / 2], [N, N / 2]);
      pen.globalCompositeOperation = 'lighten';   // (where the three colours run together the light is white, where one crosses itself it stays as it is)
      for (const { parts } of drawnRays()) for (const { ink, ray } of parts) { const at = (far) => [X(far), Y(onFilm(ray, v.kind, far)[0])]; stroke(INK[ink], 2, 1, at(from), at(v.film)); stroke(INK[ink], 2, 0.3, at(v.film), at(to)); }   // (past the film: where the light would go on)
      pen.globalCompositeOperation = 'source-over'; stroke('#f2efe9', 5, 1, [X(v.film), N * 0.1], [X(v.film), N * 0.9]);
      if (v.focusF) { const all = coloursNow(), apart = (c) => crossing(v.kind, 0.05, LINES[c]), one = mirror || all.every((c) => Math.abs(apart(c) - apart('red')) < 0.05), list = one ? [[INK[v.light], mirror ? 'red' : all[all.length >> 1]]] : all.map((c) => [INK[c], c]), at = list.map(([, c]) => X(crossing(v.kind, 0.05, LINES[c]))); list.forEach(([color], n) => { pen.fillStyle = color; pen.strokeStyle = '#141826'; pen.lineWidth = 2; pen.beginPath(); pen.arc(at[n], N / 2, 6.5, 0, TAU); pen.fill(); pen.stroke(); }); pen.fillStyle = '#f6f3ea'; pen.font = '600 24px "Noto Serif KR", serif'; pen.textAlign = 'center'; const c = at.reduce((a, b) => a + b, 0) / at.length, x = X(v.film); pen.fillText('초점', Math.abs(c - x) < 36 ? x + (c < x ? -36 : 36) : c, N * 0.86); }   // (clear of the film)
      scaleBar(pen, 0.5 * k, '5 mm', mirror ? undefined : 20);
    }
    function drawFlaws(out) {
      const v = vals(), u = CM.flaws, mirror = isBowl(v.kind), D = wideNow(), x0 = mirror ? XL.bowl : XL.lens, xf = x0 + (mirror ? -v.film : v.film) * u; for (const [id, one] of Object.entries(flaws.pieces)) one.visible = id === v.kind; const film = !mirror ? 'lens' : whole() ? 'wide' : 'bowl'; for (const [id, one] of Object.entries(flaws.film)) { one.visible = id === film; one.position.x = xf + (mirror ? -0.03 : 0.03); }
      const key = `${mirror}|${D}`; if (key !== irisWas) { irisWas = key; for (const one of [...flaws.iris.children]) { flaws.iris.remove(one); one.geometry.dispose(); } const g = kit.ringGeometry(D / 2 * u, (mirror ? 5.5 : 2.4) * u, 0.04).rotateZ(Math.PI / 2); add(flaws.iris, g, M.black, 0, AF, 0, true, false); add(flaws.iris, box(0.05, AF - (mirror ? 2.2 : 0.95), 0.16), M.steel, 0, (AF - (mirror ? 2.2 : 0.95)) / 2 + 0.06, 0); }
      const xs = flaws.iris.position.x = x0 - (mirror ? 3 : 1.7) * u, sets = { white: [], red: [], green: [], blue: [] };
      for (const { h, parts } of drawnRays()) { let end = [xs, AF + h * u]; const ends = parts.map(({ ray }) => onFilm(ray, v.kind, v.film)[0]), one = parts.length > 1 && Math.max(...ends) - Math.min(...ends) < 0.025; for (const { ink, ray } of one ? [{ ink: 'white', ray: parts[1].ray }] : parts) {   // (colours less apart than the threads are thick: white)
        const pts = ray.pts.map(([x, y]) => [x0 + x * u, AF + y * u]); end = pts[0]; sets[ink].push([...pts, [xf, AF + onFilm(ray, v.kind, v.film)[0] * u]]); } sets[v.light].push([[-5.4, AF + h * u], end]); }
      for (const [id, one] of Object.entries(flaws.rays)) one.set(sets[id]);
      const state = `${v.kind}|${D}|${v.light}|${v.film}`; boards[0].paint(`f|${state}|${whole()}`, whole() ? paintField : paintMoon); if (v.nearF) boards[1].paint(`g|${state}|${v.focusF}`, paintNear);
      name(L.main, true, V3(x0 + 0.1, AF + (mirror ? 2.12 : 1), 0), KINDS[v.kind]); const low = mirror && S.squat(); name(L.card, true, V3(xf - (low ? 0.15 : 0), AF - (low ? 0.1 : { lens: 0.82, wide: 0.72, bowl: 0.25 }[film]), 0), `촬영면${slide(V3(xf, AF, 0))}`); if (low) S.beside(L.card, -1); L.card.shift0 = low ? 0 : -0.02;   // (on a low screen the frame's button stands under it)
      name(L.iris, true, V3(xs, AF - (mirror ? 2.2 : 0.97), 0), '조리개'); L.iris.shift0 = -0.02;
      name(L.p0, true, top0(0), whole() ? '촬영된 불빛들' : '촬영된 달 (확대)'); if (v.nearF) name(L.p1, true, top0(1), '초점 부근 (확대)');
      out.push(`촬영면까지의 거리 ${fix(v.film, 2)} cm`, `조리개의 지름 ${fix(D, mirror ? 0 : 1)} cm`, ...(ctx.advanced ? exactly() : []), gold(lookOf().replace(' / ', '<br>')));
    }

    // ====================================== where the boards stand, and the framing ======================================
    // For each arrangement: the dark board behind it [left, right, top, how far back], the round boards [x, y, size] on a wide
    // screen and on an upright one, how high the axis is, and how far the axis is drawn
    const END = 5.6, fromEnd = () => ctx.view.kind === 'fixed' && ctx.view.dir === 'left';   // (seen along the axis the round boards stand behind the far end of the rail and face the one who looks)
    function plan() {
      const v = vals(), up = tall(), two = (y, s, gap = 0.15) => [[-s / 2 - gap, y, s], [s / 2 + gap, y, s]];
      if (fromEnd()) { const one = isDish(v) || (isFlaws(v) && !v.nearF), y = isFlaws(v) && isBowl(v.kind) ? 7.2 : 5.4, s = up ? 3.6 : 3; return { back: [-5, 5, 3, -1], boards: one ? [[0, y, s]] : two(y, s), axis: [-4.6, 4.6, isFlaws(v) ? AF : AY] }; }
      if (isDish(v)) return { back: [-5.3, isFar(v) ? 5.6 : 5.2, 3.2, -1.35], boards: up ? [[0, 5.6, 4.2]] : [[0, 4.95, 2.9]], axis: [isFar(v) ? -4.7 : -4.4, 5, AY] };
      if (isStill(v)) { const newton = v.tube === 'newton'; return newton ? { back: [-7, -0.6, 6.3, -1], boards: up ? two(9.2, 3.9).map(([x, y, s]) => [x - 2.6, y, s]) : [[1.3, 3.3, 3], [4.55, 3.3, 3]], axis: [-6.8, -1.2, AY] } : { back: [-4.8, 4.6, 3, -1], boards: up ? two(5.5, 4.3) : two(4.7, 2.9), axis: [-4.6, 4.4, AY] }; }
      if (isFlaws(v)) {   // (what lies about the focus stands on the side where the film is)
        const bowls = isBowl(v.kind), mid = bowls ? -0.75 : -0.3, y = bowls ? (up ? 6.95 : 6.4) : up ? 6.3 : 5.4, s = up ? (bowls ? 4.2 : 4.5) : 3.1, pair = two(y, s, 0.1).map(([x, ...rest]) => [x + mid, ...rest]);
        return { back: bowls ? [-5.5, 4, 4.8, -2.2] : [-5.2, 4.6, 3.75, -1.2], boards: !v.nearF ? [[mid, y, s]] : bowls ? pair.reverse() : pair, axis: [bowls ? -5.4 : -5.1, bowls ? 3.8 : 4.4, AF] };
      }
      if (isMicro(v)) return { back: [-5.9, 5.3, 3.45, -1], boards: up ? two(6, 4.6) : two(5.05, 2.9), axis: [-5.7, 5, AY] };
      if (isVar(v)) return { back: [-5.7, 5.8, 3, -1], boards: up ? two(5.6, 4.6) : two(4.7, 2.9), axis: [-5.6, 5.6, AY] };
      return { back: [-5, 5.2, 3, -1], boards: up ? two(5.6, 4.6) : two(4.7, 2.9), axis: [-4.9, 5, AY] };
    }
    // where a board's name stands: on its upper edge; on a low wide screen, where that is close under the clock and the name would lie on the picture, on its lower one (scene 4 has its scale there)
    const spots = [V3(), V3()], top0 = (k) => { const p = plan(), [x, y, s] = p.boards[k], under = S.squat() && !fromEnd() && !isFlaws(vals()); L[`p${k}`].shift0 = under ? 0 : 0.06; if (under) return spots[k].set(x, y - s / 2 + 0.05, p.back[3] + 0.1); return fromEnd() ? spots[k].set(END - 0.1, y + s / 2 + 0.04, x) : spots[k].set(x, y + s / 2 + 0.04, p.back[3] + 0.1); };
    function place() {
      const p = plan(), [l, r, h, z] = p.back, end = fromEnd(); back.visible = !end; back.position.set((l + r) / 2, h / 2, z); back.scale.set(r - l, h, 1); axisLine.scale.x = p.axis[1] - p.axis[0]; axisLine.position.set((p.axis[0] + p.axis[1]) / 2, p.axis[2], 0);
      boards.forEach((one, k) => { const at = p.boards[k]; one.g.visible = one.post.visible = !!at; if (at) { const low = at[1] - at[2] / 2; one.post.scale.y = low; if (end) { one.post.position.set(END + 0.06, low / 2, at[0]); one.g.position.set(END, at[1], at[0]); } else { one.post.position.set(at[0], low / 2, z - 0.1); one.g.position.set(at[0], at[1], z + 0.06); } one.g.rotation.y = end ? -Math.PI / 2 : 0; one.g.scale.set(at[2], at[2], 1); } });
    }
    function sight() { const p = plan(), pts = [], [l, r, h, z] = p.back; if (fromEnd()) { for (const [q, y, s] of p.boards) for (const a of [-1, 1]) pts.push(V3(END, y + s / 2 + 0.35, q + a * s / 2)); for (const a of [-1.3, 1.3]) pts.push(V3(-2, 0, a)); return pts; } for (const x of [l, r]) for (const y of [0, h]) pts.push(V3(x, y, z)); for (const [x, y, s] of p.boards) for (const a of [-1, 1]) pts.push(V3(x + a * s / 2, y + s / 2 + 0.35, z)); pts.push(V3(p.axis[0] - (isDish(vals()) ? 0.45 : 0), p.axis[2], 0.4), V3(p.axis[1] + (isMicro(vals()) ? 0.35 : 0), p.axis[2], 0.4)); return pts; }
    const FROM = [0.12, 1.36];
    function frame(turn) {   // the camera is drawn back or up until the arrangement just fills the clear part of the screen (as Q-08); an upright screen has room to spare: it stands at the foot of it, clear of the menu button
      const up = tall(), c = view.renderer.domElement, H = c.clientHeight || innerHeight, fixed = ctx.view.kind === 'fixed', [theta, phi] = fixed ? view.FIXED[ctx.view.dir] : FROM, pts = sight(), ky = S.upward(), kx = S.across(), low = H < 500;
      const top = 1 - 2 * (up ? 130 : low ? 50 : 66) / H, foot = -1 + 2 * (up ? 235 : low ? 60 : 100) / H, left = up ? -0.96 : -0.9, right = up ? 0.96 : 0.92;
      const away = V3(Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta)), side = V3(Math.cos(theta), 0, -Math.sin(theta)), rise = away.clone().cross(side), at = pts.reduce((sum, p) => sum.add(p), V3()).divideScalar(pts.length), d = V3(); let r = 24;
      for (let n = 0; n < 40; n++) {
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { d.copy(p).sub(at); const deep = Math.max(1, r - d.dot(away)), x = d.dot(side) / deep / kx, y = d.dot(rise) / deep / ky; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        at.addScaledVector(side, ((x0 + x1) / 2 - (left + right) / 2) * kx * r * 0.7).addScaledVector(rise, (up ? y0 - foot : (y0 + y1) / 2 - (top + foot) / 2) * ky * r * 0.7); r *= Math.max((x1 - x0) / (right - left), (y1 - y0) / (top - foot), 0.2) ** 0.8;
      }
      if (fromEnd()) r = Math.max(r, 15);   // (from so far back the camera looks over the things that stand nearer)
      view.look({ target: at.toArray(), r: r / (up ? 1.3 : 1), ...(turn && { theta: FROM[0], phi: FROM[1] }) });
    }
    ctx.on('view', () => { place(); frame(false); });

    // ====================================== the frame's events ======================================
    const gold = (text) => `<span style="color: ${GOLD}">${text}</span>`;
    // what is set to bring the picture into focus, in each scene: playing moves it from one end of its way to the other in 8 s
    function fitted() {
      const v = vals(); if (isStill(v)) return null;
      if (isDish(v) && hasCard(v) && (isFar(v) || v.fD !== DISH.f)) { const far = isFar(v), a = far ? -v.af : v.a, at = Math.round((a + 2 * v.fD + Math.hypot(a, 2 * v.fD)) / 2), [lo, hi] = far ? [5, 24] : [v.a + 2, 45]; return { id: 'o', from: clamp(at - (far ? 4 : 6), lo, hi - 4), to: Math.min(hi, at + 5) }; }   // (at: where the image falls on the screen)
      if (isDish(v)) return hasCard(v) ? { id: 'o', from: v.a + 9, to: Math.min(45, v.a + 20) } : { id: 'o', from: 40, to: 5 };
      if (isScope(v)) { const [f1, fe] = lenses(); return { id: 'L', from: f1 + fe - 1, to: f1 + fe + Math.min(1, nearBy(v)[1]) }; }
      if (isMicro(v)) { const b = microAt(v).b; return { id: 'Lm', from: Number((b + v.fem - 1).toFixed(1)), to: Number((b + v.fem + 1).toFixed(1)) }; }
      return { id: 'film', from: 9.4, to: 10.4 };
    }
    stepOf = () => (isScope(vals()) || isMicro(vals()) ? 0.4 : 0.1);
    let run = null;
    const halt = () => { ctx.setPlaying(false); ctx.seek(0); run = null; };
    function start() { halt(); ctx.setPlayable(!isStill(vals())); place(); }
    // ---------- the predictions: an answer is marked only when what was asked about has been seen, begun after the choice ----------
    for (const id of Object.keys(answers)) answers[id] = '';   // (the unit opened again)
    let before = {};   // for each prediction: whether what it starts from has been seen since the choice
    const chosen = (id) => vals()[id] && !answers[id], sayDish = () => V3(-0.6, 3.1, 0), saySome = () => V3(0, 3.1, 0), sayStop = () => V3(-0.6, isBowl(vals().kind) ? 4.6 : 3.8, 0);
    function tell(id, answer, why, where) {
      const mine = vals()[id]; if (!chosen(id)) return; answers[id] = answer; ctx.set(id, mine);   // (set again: an open panel is drawn with the answer marked)
      flow.say(`${mine === answer ? '예측이 맞았습니다' : '예측과 다릅니다'} (${why})`, where, 3.5);
    }
    function forget(all = true) { before = {}; for (const id of Object.keys(answers)) if (all || answers[id]) { answers[id] = ''; if (vals()[id]) flow.set(id, ''); } }   // (from the beginning again: a choice that has had no answer yet stays)
    // The mirror half covered: answered when the image has stood sharp on the screen with the mirror open, and then with half of it covered
    function covered() {
      const v = vals(); if (!isDish(v) || !chosen('halfQ') || flow.isPlaying() || !dishNow().sharp) return;
      if (!isHalf(v)) before.halfQ = true; else if (before.halfQ) tell('halfQ', 'dark', '남은 절반에서 반사된 빛도 상의 모든 점에 모입니다', sayDish());
    }
    // The lenses exchanged: answered when the ship has been seen clearly with the long one before, and then with the short one before
    function swapped() {
      const v = vals(); if (!isKepler(v) || !chosen('swapQ') || flow.isPlaying() || hasCard(v) || !isClear(lookAt(v.order, v.L).blur)) return;
      if (v.order === 'long') before.swapQ = true; else if (v.order === 'short' && before.swapQ) tell('swapQ', 'small', '중간 상이 작아지고 접안렌즈도 덜 확대합니다', saySome());
    }
    // The thing farther from the objective: answered when the middle image has been seen, and then seen again with the thing farther off
    function placed() {
      const v = vals(), o = thingAt(v); if (isFit(v)) before.placeQ = 0; if (!isMicro(v) || isFit(v) || !chosen('placeQ') || flow.isPlaying() || !midThere(v)) return;
      if (before.placeQ && o > before.placeQ) tell('placeQ', 'small', '중간 상이 대물렌즈에 더 가까이 생기고 작아집니다', saySome()); else before.placeQ = Math.min(before.placeQ || 9, o);
    }
    // The stop made narrower: answered when a picture that was not sharp has been seen, and then the same far sharper: clear, or with the stop as narrow as it goes
    const blurry = () => spread().most > (whole() ? 0.25 : 0.07);   // (as the list of values says)
    function narrowed() {
      const v = vals(); if (!isFlaws(v) || !chosen('stopQ') || flow.isPlaying()) return;
      const now = { of: `${v.kind}|${v.light}|${v.film}`, D: wideNow(), most: spread().most, blurry: blurry() }, was = before.stopQ;
      if (was && was.of === now.of && now.D < was.D && was.blurry) { if (now.most < was.most * 0.6 && (!now.blurry || now.D <= ends(isBowl(v.kind) ? 'apM' : 'apL')[0])) tell('stopQ', 'dim', '가장자리의 빛이 빠져 전보다 또렷하고 어둡습니다', sayStop()); } else before.stopQ = now;
    }
    // ---------- the tables ----------
    const flat = (list) => list.map((row) => row.join()).join('|'), put = (t, rows) => { if (flat(t.rows.slice(-rows.length)) !== flat(rows)) for (const row of rows) t.add(row); };   // (the same again: no new lines)
    function record1() {
      const v = vals(), i = dishNow(), on = hasCard(v), half = isHalf(v), size = i.m > 1.005 || i.m < -1.005 ? '확대' : i.m > -0.995 ? '축소' : '같은 크기';
      put(ctx.tables.log1, [[String(v.fD), on ? fix(isFar(v) ? v.af : v.a, 1) : '–', on ? fix(i.bs, 1) : '–', fix(v.o, 1), half ? '절반' : '전체', on ? (i.sharp ? `또렷함${half ? ', 어두움' : ''}` : '흐림') : i.b === Infinity ? '없음' : `${i.b > 0 ? '실상' : '허상'}, ${size}`, i.sharp ? fix(1 / v.o + 1 / i.bs, 3) : '–']]);
    }
    function record2() {
      if (isStill(vals())) { put(ctx.tables.log2, [[vals().tube === 'newton' ? '뉴턴식' : '카세그레인식', '9, 3', '–', '–', fix(throughEyepiece(SHIP.slope * 9, 3, 3).angle * DEG, 1), '3.0', '또렷함']]); return; }
      const v = vals(), on = hasCard(v), see = lookAt(v.order, v.L); put(ctx.tables.log2, [['케플러식', lenses().join(', '), fix(v.L, 1), on ? fix(v.cs, 1) : '–', on ? '–' : fix(see.angle * DEG, 1), fix(lenses()[0] / lenses()[1], 1), (on ? onCard() : isClear(see.blur)) ? '또렷함' : '흐림']]);
    }
    function record3() {
      const v = vals(), i = microAt(v), on = hasCard(v), there = midThere(v), see = throughEyepiece(FLEA.half * -i.m, v.Lm - i.b, v.fem, eyeAway());
      put(ctx.tables.log3, [[`${objective(v)}, ${v.fem}`, whereIs(v), fix(v.Lm, 1), on ? fix(v.cm, 1) : '–', there ? fix(-i.m, 1) : '–', (!on && there && angleText(see)) || '–', fix(-i.m * EYE.near / v.fem, 1), there && (on || isClear(see.blur)) ? '또렷함' : '흐림']]);
    }
    function record4() { const v = vals(), D = wideNow(); put(ctx.tables.log4, [[KINDS[v.kind], v.light === 'white' ? '백색광' : '적색', fix(D, isBowl(v.kind) ? 0 : 1), fix(v.film, 2), fix((D / widest(v.kind)) ** 2 * 100, 0), widthText().join(', '), looksShort()]]); }
    ctx.on('action', (id) => { ({ rec1: record1, rec2: record2, rec3: record3, rec4: record4 })[id]?.(); });
    // a slider's ends as things stand, and its value brought within them
    const ends = (id) => { const one = slider(id), at = (x) => (typeof x === 'function' ? x(vals()) : x); return [at(one.min), at(one.max)]; }, within = (id, to = vals()[id]) => flow.set(id, Number(clamp(to, ...ends(id)).toFixed(1)));
    let sum = 0, fem = 0; const noted = () => { sum = lenses()[0] + lenses()[1]; fem = vals().fem; }; noted();   // (the lenses' focal lengths before the last change: the eyepiece is moved as much as they grow, so that what was clear stays clear)
    function clearOf() { within('af'); within('a'); within('o'); const v = vals(); if (v.cardD === 'in' && v.o < v.a + 2) flow.set('o', Number((v.a + 2).toFixed(1))); }   // (the screen between the letter and the mirror, or beyond the letter; kept so in the other scenes too, from which the advanced mode may be left)
    const flow = createFlow({ ctx, T, stage: S, view, names: L, tip: L.tip, again: () => { moved = true; }, on: {
      scene() { forget(); forgetSeen(); start(); frame(true); },
      change(id) {
        const v = vals(); if (id === 'cardD' || id === 'order') { halt(); before.halfQ = false; clearOf(); place(); frame(false); } if (id === 'fD') clearOf();
        if (['order', 'fo', 'fe'].includes(id)) { if (id !== 'order') { seen.var.clear(); walked = null; } within('L', id === 'order' ? v.L : v.L + v.fo + v.fe - sum); } if (id === 'fem') within('Lm', v.Lm + v.fem - fem); noted();
        if (id === 'tube' || id === 'kind') { start(); frame(false); } if (id === 'nearF') { place(); frame(false); }
        if (isDish(v) && hasCard(v) && !isFar(v)) { if (id === 'o' && v.o < v.a + 2) flow.set('o', Number((v.a + 2).toFixed(1))); if ((id === 'a' || id === 'cardD') && v.a > v.o - 2) { if (v.o < 7) flow.set('o', 7); flow.set('a', Number((Math.min(ends('a')[1], vals().o - 2)).toFixed(1))); } }   // (the screen stays between the letter and the mirror)
        if (id === 'halfQ') { answers.halfQ = ''; before.halfQ = false; if (v.halfQ) { covered(); if (!before.halfQ) flow.say(!hasCard(v) ? '스크린을 끼우고 상을 또렷하게 맞춰 보세요' : isHalf(v) ? '가리지 않은 거울로 상을 또렷하게 맞춘 뒤 가려 보세요' : '스크린에 상을 또렷하게 맞춘 뒤 거울의 절반을 가려 보세요', sayDish(), 3); } }
        if (['o', 'a', 'af', 'cardD', 'half'].includes(id)) covered();
        if (id === 'swapQ') { answers.swapQ = ''; before.swapQ = false; if (v.swapQ) { swapped(); flow.say(hasCard(v) ? '스크린을 치우고 접안렌즈로 또렷하게 보세요' : before.swapQ ? '이제 두 렌즈를 맞바꿔 보세요' : v.order === 'long' ? '접안렌즈를 옮겨 또렷하게 맞춘 뒤 맞바꿔 보세요' : '9 cm와 3 cm로 또렷하게 맞춘 뒤 맞바꿔 보세요', saySome(), 3); } }
        if (['L', 'order', 'cardS', 'tube'].includes(id)) swapped();
        if (id === 'placeQ') { answers.placeQ = ''; before.placeQ = 0; if (v.placeQ) { placed(); flow.say(!before.placeQ ? (hasCard(v) && !isFit(v) ? '스크린에 중간 상을 또렷하게 맞춰 보세요' : isFit(v) ? '물체까지의 거리를 2.4 cm로 골라 보세요' : '접안렌즈를 중간 상보다 뒤로 옮겨 보세요') : v.place === 'far' ? '물체를 더 가까이 놓았다가 멀리 해 보세요' : '이제 물체를 대물렌즈에서 더 멀리 놓아 보세요', saySome(), 3); } }
        if (['place', 'Lm', 'cardM', 'cm'].includes(id)) placed();
        if (id === 'stopQ') { answers.stopQ = ''; before.stopQ = null; if (v.stopQ) { narrowed(); flow.say(wideNow() <= (isBowl(v.kind) ? 2 : 1) ? '조리개를 넓혔다가 좁혀 보세요' : before.stopQ?.blurry ? '이제 조리개의 지름을 줄여 보세요' : '상이 흐린 자리로 촬영면을 옮긴 뒤 조리개를 좁혀 보세요', sayStop(), 3); } }
        if (['apM', 'apL', 'film', 'kind', 'light'].includes(id)) narrowed();
        cardBefore();
      },
      mode(advanced) {   // what belongs to the advanced mode alone is let go, and what was found with it
        if (!advanced) {
          halt(); for (const [id, x] of Object.entries(ONLY)) flow.set(id, x); noted(); seen.var.clear(); walked = null; clearOf(); for (const id of ['L', 'cs', 'Lm']) within(id); cardBefore();
          const own = { log1: (row) => row[0] === String(DISH.f) && !(Number(row[2]) > Number(row[3])), log2: (row) => ['9, 3', '3, 9'].includes(row[1]), log3: (row) => row[0] === `${MICRO.fo}, ${MICRO.fe}` && Object.values(MICRO.at).some((x) => fix(x, 1) === row[1]), log4: (row) => !(row[0].endsWith('거울') && row[5].includes(', ')) };
          for (const [id, keep] of Object.entries(own)) { const t = ctx.tables[id], rows = t.rows.filter(keep); if (rows.length < t.rows.length) { t.clear(); for (const row of rows) t.add(row); } }
        }
        place(); frame(false); moved = true;
      },
      reset() { halt(); forget(false); flow.hush(); if (isScope(vals()) || isMicro(vals())) forgetSeen(); const id = fitted()?.id; if (id && !ctx.locked.has(id)) flow.set(id, id === 'film' ? START.film : id !== 'o' ? fitted().from : !hasCard(vals()) ? START.o : isFar(vals()) || vals().fD !== DISH.f ? fitted().from : vals().a + 13); cardBefore(); covered(); swapped(); placed(); narrowed(); },
    } });
    function cardBefore() { const v = vals(), [c, l] = isMicro(v) ? ['cm', 'Lm'] : ['cs', 'L']; if ((isKepler(v) || isMicro(v)) && hasCard(v) && v[c] > v[l] - 1) flow.set(c, Number((v[l] - 1).toFixed(1))); }   // (the screen stays between the two lenses)
    ctx.on('play', (on) => { if (!on) { covered(); swapped(); placed(); narrowed(); return; } const f = fitted(); if (!f) return; if (ctx.locked.has(f.id)) { ctx.setPlaying(false); flow.say('잠금', V3(0, AY + 1, 0)); return; } const now = vals()[f.id], way = Math.sign(f.to - f.from); if (!run || run.id !== f.id || Math.abs(run.at - now) > 0.06 || (now - f.to) * way >= -1e-9) { ctx.seek(0); run = { ...f, at: f.from }; flow.set(f.id, f.from); cardBefore(); } });
    ctx.on('tick', (t, dt) => {
      moved = true; if (!dt) return; const f = fitted(), now = f && vals()[f.id], way = f && Math.sign(f.to - f.from); if (!f || ctx.locked.has(f.id) || (now - f.to) * way >= -1e-9) { ctx.seek(Math.max(0, t - dt)); ctx.setPlaying(false); return; }   // (nothing left to move: the clock stands too)
      if (!run || run.id !== f.id || run.to !== f.to || Math.abs(run.at - now) > 0.06) run = { ...f, at: now };   // (moved by hand since: on from there)
      const at = run.at + (run.to - run.from) / 8 * dt; run.at = (at - run.to) * way >= 0 ? run.to : at; flow.set(run.id, Number(run.at.toFixed(run.id === 'film' ? 2 : 1))); if (run.at === run.to) { ctx.setPlaying(false); }
    });

    // ====================================== handling ======================================
    let grab = null; const seg = [V3(), V3()], near = (r, a, b) => Math.sqrt(Math.max(0, r.distanceSqToSegment(seg[0].set(...a), seg[1].set(...b)))), slider = (id) => ctx.spec.menus.vars.find((one) => one.id === id);
    view.setTool({
      pick(r) {
        const v = vals(), list = [], put = (id, x, y, half, wide, u, way = 1) => list.push({ id, at: V3(x, y, 0), per: u * way, d: near(r, [x, y - half, 0], [x, y + half, 0]) - wide });
        if (isDish(v)) { put('o', dish.x(v.o), AY - 0.2, 1.1, 0.3, CM.dish); if (isFar(v)) put('af', XO - v.af * CM.dish, AY - 0.75, 0.75, 0.26, CM.dish, -1); else if (hasCard(v)) put('a', dish.x(v.a), AY - 0.75, 0.75, 0.26, CM.dish); }
        if (isKepler(v)) { put('L', XS + v.L * CM.scope, AY - 0.4, 0.9, 0.3, CM.scope); if (hasCard(v)) put('cs', XS + v.cs * CM.scope, AY - 0.4, 0.9, 0.3, CM.scope); }
        if (isMicro(v)) { put('Lm', XM + v.Lm * CM.micro, AY - 0.4, 0.9, 0.3, CM.micro); if (hasCard(v)) put('cm', XM + v.cm * CM.micro, AY - 0.4, 0.9, 0.3, CM.micro); }
        if (isFlaws(v)) { const m = isBowl(v.kind); put('film', (m ? XL.bowl : XL.lens) + (m ? -1 : 1) * v.film * CM.flaws, AF - 0.6, 1.4, 0.3, CM.flaws * 2, m ? -1 : 1); }   // (the film goes half as far as the hand: it is set finely)
        const best = list.sort((a, b) => a.d - b.d)[0]; return best && best.d < 0.04 ? best : null;
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) { const x = S.along(r, grip.at, XX); if (x === null) return false; grab = { ...grip, x0: x, v0: vals()[grip.id], moved: false }; return true; },
      move(r) {
        moved = true; const x = S.along(r, grab.at, XX); if (x === null || (!grab.moved && Math.abs(x - grab.x0) < 0.02)) return; grab.moved = true;
        const [min, max] = ends(grab.id), { step } = slider(grab.id), to = Number(clamp(Math.round((grab.v0 + (x - grab.x0) / grab.per) / step) * step, min, max).toFixed(2)); if (to === vals()[grab.id]) return;
        if (ctx.locked.has(grab.id)) { flow.say('잠금', grab.at.clone().add(UP)); return; } ctx.setPlaying(false); ctx.set(grab.id, to);
      },
      end() { grab = null; moved = true; },
    });

    // ====================================== graphs ======================================
    const SKY = '#8fb8f5', LEAF = '#8fd6a5';
    const legend = (gr, size, items) => { let x = 0; gr.textAlign = 'left'; for (const [text, color] of items) { gr.fillStyle = color; gr.fillText(text, x, size * 0.75); x += gr.measureText(text).width + size * 0.8; } };
    ctx.pictures.abG = {   // where the screen and the mirror stand now, and the places written down at which the image was sharp
      key: () => JSON.stringify([ctx.advanced, vals().cardD, vals().a, vals().af, vals().fD, vals().o, ctx.tables.log1.rows]),
      paint(gr, w, h, size) {
        const v = vals(), down = size * 1.3, i = dishNow(), far = isFar(v), high = far ? 50 : ctx.advanced ? 30 : 25; legend(gr, size, [['지금', GOLD], ['기록한 또렷한 상', SKY], ...(ctx.advanced ? [[`f = ${v.fD} cm`, LEAF]] : [])]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: 30, y0: 0, y1: high, xTicks: [0, 10, 20, 30], yTicks: far ? [0, 10, 20, 30, 40, 50] : [0, 5, 10, 15, 20, 25, 30].filter((y) => y <= high), xName: 'a (cm)', yName: 'b (cm)', pad: 1.2, read: { x: 1, y: 1 } });
        if (ctx.advanced) { const pts = [], [lo, hi] = far ? ends('af') : [0, ends('a')[1]]; for (let k = 0; k <= 60; k++) { const a = lo + (hi - lo) * k / 60, b = (2 * v.fD + (far ? a : -a) + Math.hypot(a, 2 * v.fD)) / 2; if (b <= high) pts.push([a, b]); } line(gr, pts, on.px, on.py, LEAF, 2); }   // (from the mirror's equation, as far as the bench allows)
        for (const [f, a, b, o, , how] of ctx.tables.log1.rows) if (how.startsWith('또렷함') && f === String(v.fD) && (Number(b) > Number(o)) === far) dot(gr, on.px(Number(a)), on.py(Number(b)), size * 0.3, SKY);
        if (hasCard(v) && i.bs <= high) { const x = on.px(far ? v.af : v.a), y = on.py(i.bs); if (i.sharp) dot(gr, x, y, size * 0.22, GOLD); else { gr.strokeStyle = GOLD; gr.lineWidth = 2; gr.beginPath(); gr.arc(x, y, size * 0.26, 0, TAU); gr.stroke(); } }
        gr.restore();
      },
    };

    ctx.pictures.blurG = {   // how blurred the ship is with the lenses so far apart: drawn where one has looked
      key: () => JSON.stringify([hasCard(vals()), vals().order, vals().L, vals().fo, vals().fe, seen.long.size, seen.short.size, seen.var.size]),
      paint(gr, w, h, size) {
        const v = vals(), down = size * 1.3, blur = (order, L) => lookAt(order, L).blur * DEG, runs = [['long', '9 cm와 3 cm', SKY], ['short', '3 cm와 9 cm', LEAF], ['var', `${v.fo} cm와 ${v.fe} cm`, SKY]].filter(([id]) => (id === 'var') === isVar(v) && seen[id].size > 1), mid = isVar(v) ? v.fo + v.fe : 12, wide = isVar(v) ? 1 : 2; legend(gr, size, [...(hasCard(v) ? [] : [['지금', GOLD]]), ...runs.map(([, text, color]) => [text, color])]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: mid - wide, x1: mid + wide, y0: 0, y1: 5, xTicks: [-1, -0.5, 0, 0.5, 1].map((x) => mid + x * wide), yTicks: [0, 1, 2, 3, 4, 5], xName: '렌즈 사이의 거리 (cm)', yName: '흐려진 정도 (°)', pad: 1.2, read: { x: 1, y: 1 } });
        for (const [id, , color] of runs) { let run = []; for (let k = Math.round((mid - wide) * 10); k <= (mid + wide) * 10 + 1; k++) { if (seen[id].has(k)) { run.push([k / 10, blur(id, k / 10)]); continue; } line(gr, run, on.px, on.py, color, 2.2); run = []; } }
        if (!hasCard(v)) dot(gr, on.px(v.L), on.py(blur(v.order, v.L)), size * 0.26, GOLD); gr.restore();
      },
    };

    ctx.pictures.angleG = {   // (advanced) how large the ship is seen with the two foci one on the other, for each eyepiece
      key: () => JSON.stringify([hasCard(vals()), vals().L, vals().fo, vals().fe]),
      paint(gr, w, h, size) {
        const v = vals(), down = size * 1.3, pts = []; legend(gr, size, [...(hasCard(v) ? [] : [['지금', GOLD]]), [`대물렌즈 ${v.fo} cm`, SKY]]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 1.5, x1: 4.5, y0: 0, y1: 40, xTicks: [2, 2.5, 3, 3.5, 4], yTicks: [0, 10, 20, 30, 40], xName: '접안렌즈의 초점 거리 (cm)', yName: '보이는 각 (°)', pad: 1.2, read: { x: 1, y: 1 } });
        for (let k = 20; k <= 40; k++) pts.push([k / 10, 2 * Math.atan(SHIP.slope * v.fo / (k / 10)) * DEG]); line(gr, pts, on.px, on.py, SKY, 2.2);
        if (!hasCard(v)) dot(gr, on.px(v.fe), on.py(lookAt('var', v.L).angle * DEG), size * 0.26, GOLD); gr.restore();
      },
    };

    ctx.pictures.sizeG = {   // how large the middle image is with the thing in each of its places: those one has seen
      key: () => JSON.stringify([hasCard(vals()), vals().place, vals().fom, ctx.advanced, midThere(vals()), [...sizes]]),
      paint(gr, w, h, size) {
        const v = vals(), down = size * 1.3, now = midThere(v), fit = isFit(v), old = fit ? [] : Object.keys(MICRO.at).filter((id) => sizes.has(id) && !(now && id === v.place)), fo = objective(v); legend(gr, size, [...(now ? [['지금', GOLD]] : []), ...(old.length ? [['앞서 본 자리', SKY]] : []), ...(ctx.advanced ? [[`대물렌즈 ${fo} cm`, LEAF]] : [])]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: fit ? 1 : 2.2, x1: 3.2, y0: 0, y1: fit ? 10 : 6, xTicks: fit ? [1, 1.5, 2, 2.5, 3] : [2.4, 2.6, 2.8, 3], yTicks: fit ? [0, 2, 4, 6, 8, 10] : [0, 1, 2, 3, 4, 5, 6], xName: '대물렌즈에서 물체까지 (cm)', yName: '중간 상의 크기 (mm)', pad: 1.2, read: { x: fit ? 2 : 1, y: 1 } });
        if (ctx.advanced) { const pts = []; for (let k = 0; k <= 200; k++) { const o = fo * (1 + 1 / (fit ? 10 : 6)) + k * 0.01; if (o <= 3.2) pts.push([o, fo / (o - fo)]); } line(gr, pts, on.px, on.py, LEAF, 2); }
        for (const id of [...old, ...(now ? [v.place] : [])]) dot(gr, on.px(id === v.place ? thingAt(v) : MICRO.at[id]), on.py(id === v.place ? -microAt(v).m : -imageOf(MICRO.at[id], MICRO.fo).m), size * 0.3, now && id === v.place ? GOLD : SKY); gr.restore();
      },
    };

    const TINTS = { red: '#ff8a72', green: '#8fd6a5', blue: '#8fb8f5' }, HUE = { red: '적색', green: '녹색', blue: '청색' };
    ctx.pictures.focusG = {   // (advanced) where a ray that came in parallel to the axis at each height crosses it: past the stop's edge, dashed
      key: () => JSON.stringify([vals().kind, vals().light, vals().apM, vals().apL, vals().film]),
      paint(gr, w, h, size) {
        const v = vals(), mirror = isBowl(v.kind), down = size * 1.3, lines = mirror ? [['red', KINDS[v.kind], SKY]] : coloursNow().map((c) => [c, HUE[c], TINTS[c]]), end = widest(v.kind) / 2, D = wideNow() / 2, [y0, y1] = mirror ? [9.6, 10.2] : [9.2, 10.4], shown = v.film >= y0 && v.film <= y1;
        legend(gr, size, [...(shown ? [['촬영면', GOLD]] : []), ...lines.map(([, text, color]) => [text, color])]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: end, y0, y1, xTicks: mirror ? [0, 1, 2, 3, 4, 5] : [0, 0.5, 1, 1.5, 2], yTicks: mirror ? [9.6, 9.7, 9.8, 9.9, 10, 10.1, 10.2] : [9.2, 9.4, 9.6, 9.8, 10, 10.2, 10.4], fy: (y) => y.toFixed(1), xName: '광선의 높이 (cm)', yName: '초점의 위치 (cm)', pad: 1.2, read: { x: 1, y: 2 } });
        if (shown) line(gr, [[0, v.film], [end, v.film]], on.px, on.py, GOLD, 1.6, null, false);
        for (const [c, , color] of lines) { const pts = Array.from({ length: 41 }, (_, k) => Math.max(0.02, k / 40 * end)).map((q) => [q, crossing(v.kind, q, LINES[c])]); line(gr, pts.filter(([q]) => q < D + 1e-9), on.px, on.py, color, 2.4); line(gr, pts.filter(([q]) => q > D - 1e-9), on.px, on.py, color, 1.4, [size * 0.25, size * 0.25]); }
        gr.restore();
      },
    };
    ctx.pictures.widthG = {   // (advanced) how wide the patch of one point is with the film set as well as may be, for each stop; and as it is now
      key: () => JSON.stringify([vals().kind, vals().light, vals().apM, vals().apL, vals().film]),
      paint(gr, w, h, size) {
        const v = vals(), mirror = isBowl(v.kind), down = size * 1.3, most = widest(v.kind), now = widthAt(v.kind, coloursNow(), wideNow(), v.film), top = [1.2, 3, 6, 12].find((y) => now <= y) ?? 24, lines = mirror ? [[['red'], KINDS[v.kind], SKY]] : [[['red'], '적색', TINTS.red], [['red', 'green', 'blue'], '백색광', '#f3eedf']];
        legend(gr, size, [['지금', GOLD], ...lines.map(([, text, color]) => [text, color])]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: most, y0: 0, y1: top, xTicks: mirror ? [0, 2, 4, 6, 8, 10] : [0, 1, 2, 3, 4], yTicks: Array.from({ length: 7 }, (_, k) => Number((k * top / 6).toFixed(1))), xName: '조리개의 지름 (cm)', yName: '퍼진 폭 (mm)', pad: 1.2, read: { x: 1, y: 2 } });
        for (const [colours, , color] of lines) line(gr, Array.from({ length: 19 }, (_, k) => (k + 2) / 20 * most).map((D) => [D, leastOf(v.kind, colours, D)]), on.px, on.py, color, 2.2);
        dot(gr, on.px(wideNow()), on.py(now), size * 0.26, GOLD); gr.restore();
      },
    };

    // ---------- the picture ----------
    function draw() {
      const v = vals(), out = []; for (const [id, g] of Object.entries(rigs)) g.visible = id === v.scene; for (const one of Object.values(L)) if (one !== L.tip) one.l.show(false);
      ({ dish: drawDish, scope: drawScope, micro: drawMicro, flaws: drawFlaws })[v.scene](out);
      if (v.numbers && out.length) { const deep = V3(0, AY, 0), r = flow.panelBox(), el = L.list.l.el, rect = view.renderer.domElement.getBoundingClientRect(); L.list.l.show(true); L.list.l.write(out.join('<br>')); if (r && tall()) { const clear = (1 - eyeAt.copy(top0(0)).project(view.camera).y) / 2 * rect.height - 36 - el.offsetHeight; const low = clear > 114 ? 114 : r.top - rect.top - 8 - el.offsetHeight; if (low < 108) L.list.l.show(false); else S.onScreen(L.list, (rect.width - el.offsetWidth) / 2, low, deep); }   // (over a panel: on the bare wall under the clock, where the boards leave room for it; with a tall panel over an opened premise on a small screen there is none at all: not shown till that is folded)
       else if (tall()) S.overPremise(L.list, 8, deep); else S.pin(L.list, 16, 10, deep); }
      if (fromEnd()) for (const id of ['light', 'mid', 'focus', 'center', 'image', 'last', 'cover', 'iris', 'card']) L[id].l.show(false);   // (they would stand one on the other)
      if (tall() && flow.panelBox()) for (const one of [L.center, L.image, L.light, L.last, ...(isStill(v) ? [L.main, L.flat, L.mid, L.piece] : [])]) one.l.show(false);   // (over a panel there is little room: these would be pushed far from their marks)
      flow.underPanel();
    }
    let sizeWas = ''; start();
    return {
      update(dt) {
        const c = view.renderer.domElement, size = `${c.clientWidth}x${c.clientHeight}`; if (size !== sizeWas) { sizeWas = size; place(); frame(true); moved = true; }
        flow.tick(dt || 0.016); if (cameraMoved()) moved = true; if (!moved) return false; moved = false; draw(); layOut(Object.values(L)); return true;
      },
    };
  },
};
