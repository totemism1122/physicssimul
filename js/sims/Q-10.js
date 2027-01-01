// Q-10 Polarization (3D): light goes through sheets of polarizer to the eye or to a light meter. The light is chosen — a lamp's
// (not polarized), that reflected from water (partly polarized), a display's (polarized).
// Light that is not polarized is not drawn as one wave whose direction jumps: it is the sum of eight waves, each polarized its
// own way and each of a slightly different frequency, all added at every point (see WAVES).
// Lengths: 1 unit of the scene = 10 cm. Angles in degrees: 0 upright, growing clockwise as the eye looks back at the source.
import { createStage, GOLD, TAU, fix, axes, line, dot } from '../frame/stage.js';
import { createFlow } from '../frame/flow.js';

const RAD = Math.PI / 180, clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// ====================================== the physics ======================================
// The field at a place s (along the ray) and a time t, in parts of the amplitude of a polarized wave of the same intensity:
// [upright, level], upright and level both across the ray.
export const LAMBDA = 1.6, SPEED = 1.6;               // units, units a second: one swing a second
// Eight waves polarized 22.5° apart, of equal amplitude 1/√8. Each has its own frequency (within ±18 %), so that over a long time
// no two of them keep step: the mean intensity through a polarizer at any angle is exactly one half. All go equally fast.
// (phases and order: of 400 tries the one whose swings of the last seconds lie most evenly in all directions — see docs/progress.md)
export const WAVES = (() => {
  const N = 8, spread = 0.18, list = []; let seed = 265; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; rnd(); rnd();
  const f = Array.from({ length: N }, (_, i) => 1 + spread * (2 * (i + 0.5) / N - 1 + (rnd() - 0.5) * 0.15));
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [f[i], f[j]] = [f[j], f[i]]; }
  for (let i = 0; i < N; i++) list.push({ up: Math.cos(i * Math.PI / N) / Math.sqrt(N), side: Math.sin(i * Math.PI / N) / Math.sqrt(N), f: f[i], phase: rnd() * TAU });
  return list;
})();
const turnOf = (w, s, t) => Math.cos(TAU * w.f * (s - SPEED * t) / LAMBDA + w.phase);
export function natural(s, t) { let up = 0, side = 0; for (const w of WAVES) { const c = turnOf(w, s, t); up += w.up * c; side += w.side * c; } return [up, side]; }
export const straight = (deg) => (s, t) => { const c = Math.cos(TAU * (s - SPEED * t) / LAMBDA); return [Math.cos(deg * RAD) * c, Math.sin(deg * RAD) * c]; };
// circularly polarized light, of the same intensity: the field keeps its size and only turns
export const circular = (s, t) => { const a = TAU * (s - SPEED * t) / LAMBDA; return [Math.cos(a) * Math.SQRT1_2, Math.sin(a) * Math.SQRT1_2]; };
// through an ideal polarizer: only the part along its axis is left
export const through = (field, deg) => (s, t) => { const [a, b] = field(s, t), c = Math.cos(deg * RAD), d = Math.sin(deg * RAD), e = a * c + b * d; return [e * c, e * d]; };
export const sifted = (parts, deg) => (w, s, t) => through((x, y) => parts(w, x, y), deg)(s, t);   // each of the eight waves through a polarizer
export const between = (a, b) => { const d = Math.abs(a - b) % 180; return Math.min(d, 180 - d); };
// water: what part of the amplitude is reflected, for the swing in the plane of incidence and for the swing level with the water
export const WATER = 1.33;
export function fresnel(deg, n = WATER) { const c = Math.cos(deg * RAD), q = Math.sqrt(1 - (Math.sin(deg * RAD) / n) ** 2); return { p: (n * c - q) / (n * c + q), s: (c - n * q) / (c + n * q), out: Math.asin(Math.sin(deg * RAD) / n) / RAD }; }
// what is left of the light from the water behind sunglasses tilted by `tilt`, in parts of what there was without them
export function behindGlasses(kind, tilt, inc) {
  if (kind === 'none') return { glare: 1, fish: 1 }; if (kind === 'dark') return { glare: 0.5, fish: 0.5 };
  const { p, s } = fresnel(inc), part = (a, b) => (a * Math.cos(tilt * RAD) ** 2 + b * Math.sin(tilt * RAD) ** 2) / (a + b); return { glare: part(p * p, s * s), fish: part(1 - p * p, 1 - s * s) };
}
export const SCREENS = { phone: { name: '스마트폰', deg: 0, ink: '#8fb8f5' }, clock: { name: '탁상시계', deg: 45, ink: '#8fd6a0' }, pad: { name: '스마트패드', deg: 90, ink: '#f2a35e' }, beam: { name: '빔프로젝터', deg: null, ink: '#c9a6f0' }, circ: { name: '스마트폰 (원편광)', short: '원편광', deg: null, ink: '#f29ac0', advanced: true } };
export const luxPart = (device, angle) => (SCREENS[device].deg === null ? 0.5 : Math.cos(between(SCREENS[device].deg, angle) * RAD) ** 2);
const LUX = 200, INC = 60, SKY = 50, BREWSTER = Math.atan(WATER) / RAD;   // (INC: the angle of incidence in the basic mode)
// (SKY: how many times as bright as the fish the sky is)

const isLamp = (v) => v.scene === 'lamp', isWater = (v) => v.scene === 'water', isScreen = (v) => v.scene === 'screen';
const plates = (v) => (isLamp(v) ? Number(v.count) : isScreen(v) ? 1 : 0), worn = (v) => isWater(v) && v.glasses !== 'none';
const mixed = (v) => !isScreen(v) || v.device === 'beam';   // (light that is not polarized comes from the source)
// the polarizers the lamp's light goes through, in order: the value that holds each one's angle (the one put between is of the advanced mode)
const SETS = { 0: [], 1: ['a1'], 2: ['a1', 'a2'], 3: ['a1', 'aM', 'a2'] }, steps = (v) => { const a = SETS[v.count].map((id) => v[id]); return a.slice(1).map((one, k) => between(a[k], one)); };
export const lampPart = (v) => (plates(v) ? steps(v).reduce((part, d) => part * Math.cos(d * RAD) ** 2, 0.5) : 1);
const swingOf = (v) => steps(v).reduce((part, d) => part * Math.cos(d * RAD), 1);   // the amplitude, that behind the first polarizer being 1
const reflected = (inc) => { const { p, s } = fresnel(inc); return [100 * s * s, 100 * p * p]; };   // % of the light: level with the water, in the plane of incidence
const farFrom = (v, d) => (SCREENS[v.device].deg === null ? null : between(SCREENS[v.device].deg, d));
const answers = { turnQ: '', tiltQ: '' };                         // the answers of the predictions, once seen: the option is marked (결과)
const asked = (id, label, when, options) => ({ id, label, kind: 'choice', value: '', when, options: options.map(([one, text]) => ({ id: one, get label() { return text + (answers[id] === one ? ' (결과)' : ''); } })) });

export default {
  premise: (v, adv) => `화살표는 각 자리의 전기장이고, 빛은 곧게 나아갑니다. 파장은 크게 늘리고 진동은 아주 느리게 그렸습니다(녹색 빛은 1초에 약 545조 번 진동)${mixed(v) ? '. 편광되지 않은 빛은 진동 방향과 진동수가 조금씩 다른 여덟 파동을 더한 것으로 나타냈고, 밝기는 평균값입니다' : ''}${v.dials && plates(v) > 1 ? '. 뒤쪽의 단면들은 같은 빛이 편광판을 차례로 지난 모습입니다' : ''}<br>${isWater(v) ? `${adv ? '' : `입사각은 ${INC}°이고, `}반사광의 화살표는 ${adv ? '1.5' : '3'}배로 늘려 그렸습니다. 수면 가까이와 물속의 전기장은 그리지 않았습니다. 하늘은 물고기보다 ${SKY}배 밝게 두었습니다. 두 빛의 %는 각각 안경을 쓰지 않을 때를 100 %로 한 값입니다${adv ? `. 물의 굴절률은 ${WATER}입니다` : ''}${worn(v) ? (v.glasses === 'polar' ? '. 편광 선글라스는 편광축 방향의 빛을 모두 통과시키는 것으로 계산했습니다' : '. 어둡기만 한 선글라스는 어느 방향으로 진동하는 빛이든 절반을 통과시킵니다') : ''}` : `편광축 방향의 빛을 모두 통과시키는 이상적인 편광판으로 계산했습니다(실제 편광판 한 장은 편광되지 않은 빛의 40 %쯤 통과)${isLamp(v) ? `. ${adv && plates(v) > 1 ? '진폭은 편광판 1을 지난 빛을 1.00으로, ' : ''}밝기는 편광판이 없을 때를 100 %로 한 값입니다` : ''}${isScreen(v) ? `. 편광판이 없을 때의 조도는 모두 ${LUX} lx로 두었습니다. 화면의 진동 방향은 보기로 정한 것이며 제품마다 다릅니다${v.device === 'circ' ? '. 이 스마트폰은 화면에 원편광 필름을 붙여, 크기는 그대로이고 방향만 도는 전기장을 내보냅니다' : ''}` : ''}`}`,
  fixedViews: ['front', 'right', 'top'],   // (from the left the lamp would stand before everything)
  camera: { target: [0, 3, 0], r: 12, theta: 0.42, phi: 1.3, rMax: 28 },
  stepTime: 0.1,
  charts: { eyeG: { names: ['반사광', '물고기의 빛'], colors: ['#8fb8f5', '#f2a35e'], groups: ['쓰지 않음', '편광', '어둡기만'], title: '(%)', signed: false, range: 110, read: (x) => fix(x, 1) } },
  menus: {
    vars: [
      { id: 'scene', label: '편광판에 들어오는 빛', kind: 'choice', value: 'lamp', options: [{ id: 'lamp', label: '전구의 빛' }, { id: 'water', label: '수면의 반사광' }, { id: 'screen', label: '디스플레이의 빛' }] },
      { id: 'count', label: '편광판의 수', kind: 'choice', value: '1', when: isLamp, options: [{ id: '0', label: '없음' }, { id: '1', label: '1장' }, { id: '2', label: '2장' }, { id: '3', label: '2장 사이에 1장 더', advanced: true }] },
      { id: 'a1', label: '편광판 1의 각도', kind: 'slider', min: 0, max: 180, step: 5, value: 0, unit: '°', when: (v) => isLamp(v) && plates(v) > 0 },
      { id: 'a2', label: '편광판 2의 각도', kind: 'slider', min: 0, max: 180, step: 5, value: 30, unit: '°', when: (v) => isLamp(v) && plates(v) > 1 },
      { id: 'aM', label: '끼운 편광판의 각도', kind: 'slider', min: 0, max: 180, step: 5, value: 45, unit: '°', advanced: true, when: (v) => isLamp(v) && plates(v) > 2 },
      { id: 'inc', label: '입사각', kind: 'slider', min: 10, max: 80, step: 1, value: INC, unit: '°', advanced: true, when: isWater },
      { id: 'glasses', label: '안경', kind: 'choice', value: 'none', when: isWater, options: [{ id: 'none', label: '쓰지 않음' }, { id: 'polar', label: '편광 선글라스' }, { id: 'dark', label: '어둡기만 한 선글라스' }] },
      { id: 'tilt', label: '안경을 기울인 각', kind: 'slider', min: 0, max: 90, step: 5, value: 0, unit: '°', when: worn },
      { id: 'device', label: '디스플레이', kind: 'choice', value: 'phone', when: isScreen, options: Object.entries(SCREENS).map(([id, { name, advanced }]) => ({ id, label: name, advanced })) },
      { id: 'aS', label: '편광판의 각도', kind: 'slider', min: 0, max: 180, step: 5, value: 0, unit: '°', when: isScreen },
    ],
    graph: [{ id: 'lampG', label: '밝기–각도', kind: 'graph', picture: 'lampG', tall: true, when: (v) => isLamp(v) && plates(v) > 0 },
      { id: 'waterG', label: '빛의 세기 막대', kind: 'graph', bars: 'eyeG', tall: true, when: isWater },
      { id: 'reflG', label: '반사율–입사각', kind: 'graph', picture: 'reflG', tall: true, advanced: true, when: isWater },
      { id: 'screenG', label: '조도–각도', kind: 'graph', picture: 'screenG', tall: true, when: isScreen }],
    time: [{ id: 'reset', label: '처음으로', kind: 'action' }, { id: 'slow', label: '느리게', kind: 'toggle' }, { id: 'step', label: '한 단계씩', kind: 'action' }],
    layers: [
      { id: 'parts', label: '더하기 전의 여덟 파동', kind: 'toggle', value: true, when: mixed },
      { id: 'magnet', label: '자기장 화살표', kind: 'toggle', value: false },
      { id: 'dials', label: '빛을 마주 본 단면', kind: 'toggle', value: true },
      { id: 'split', label: '편광축 방향의 성분', kind: 'toggle', value: false, when: (v) => v.dials && (plates(v) > 0 || (worn(v) && v.glasses === 'polar')) },
      { id: 'normal', label: '법선과 입사면', kind: 'toggle', value: false, when: isWater },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      asked('turnQ', '예측: 편광판 1장을 돌리면 밝기는', isLamp, [['wave', '어두워졌다 밝아진다'], ['same', '변하지 않는다'], ['dark', '점점 어두워진다']]),
      { id: 'rec1', label: '지금 값 기록', kind: 'action', when: isLamp },
      { id: 'log1', label: '기록 표', kind: 'table', wide: true, rows: 9, when: isLamp, text: '편광판을 돌린 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 밝기는 편광판이 없을 때를 100 %로 한 값입니다.',
        columns: [{ label: '편광판 1', unit: '°' }, { label: '끼운 편광판', unit: '°', advanced: true }, { label: '편광판 2', unit: '°' }, { label: '두 편광축 사이', unit: '°' }, { label: '진폭', advanced: true, result: true }, { label: '밝기', unit: '%', result: true }] },
      { id: 'think1', label: '생각해 볼 것', kind: 'note', when: isLamp,
        text: '① 편광판이 1장일 때 돌려도 밝기가 변하지 않는 까닭을 "전구의 빛" 단면에 나타난 진동 방향으로 설명해 보세요.<br>② 편광판이 2장일 때 가장 밝은 경우와 가장 어두운 경우에 두 편광축은 각각 어떻게 놓여 있나요?<br>③ 3차원 영화는 왼쪽 눈과 오른쪽 눈에 보일 영상을 진동 방향이 서로 수직인 빛으로 비추는데, 안경의 두 렌즈는 편광축을 어떻게 놓아야 할까요?' },
      { id: 'think1a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isLamp,
        text: '① 편광판이 2장일 때 두 편광축 사이의 각이 45°, 60°이면, 진폭과 밝기는 각각 0°일 때의 몇 배인가요?<br>② 편광축이 서로 수직인 두 편광판 사이에 45°로 한 장을 더 끼우면 빛이 다시 나오는 까닭은 무엇인가요?' },
      asked('tiltQ', '예측: 편광 선글라스를 90° 돌리면', isWater, [['up', '반사광이 더 밝아진다'], ['same', '반사광이 그대로이다'], ['down', '반사광이 더 어두워진다']]),
      { id: 'rec2', label: '지금 값 기록', kind: 'action', when: isWater },
      { id: 'log2', label: '기록 표', kind: 'table', wide: true, rows: 9, when: isWater, text: '안경을 바꾸거나 기울인 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 두 빛은 각각 안경을 쓰지 않을 때를 100 %로 한 값입니다.',
        columns: [{ label: '입사각', unit: '°', advanced: true }, { label: '안경' }, { label: '기울인 각', unit: '°' }, { label: '반사광', unit: '%', result: true }, { label: '물고기의 빛', unit: '%', result: true }] },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: isWater,
        text: '① "반사광" 단면에서 전기장은 주로 어느 방향으로 진동하나요?<br>② 두 선글라스는 물고기의 빛을 비슷하게 줄이는데, "편광 선글라스"를 썼을 때 물고기가 더 잘 보이는 까닭은 무엇인가요?<br>③ 편광 선글라스를 기울이지 않고 썼을 때 물고기의 빛이 절반쯤만 남는 까닭을 진동 방향으로 설명해 보세요.' },
      { id: 'think2a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isWater,
        text: '① 반사광이 완전히 편광되는 입사각에서, 반사 광선과 굴절 광선 사이의 각은 몇 도인가요?<br>② 입사각이 80°일 때 편광 선글라스를 기울이지 않고 써도 반사광이 많이 남는 까닭은 무엇인가요?' },
      { id: 'sweep', label: '0°부터 90°까지 재기', kind: 'action', when: isScreen },
      { id: 'rec3', label: '지금 값 기록', kind: 'action', when: isScreen },
      { id: 'log3', label: '기록 표', kind: 'table', wide: true, rows: 10, when: isScreen, text: '디스플레이를 고르고 "0°부터 90°까지 재기"를 누르면 10°마다 조도(lx)를 적습니다. 디스플레이를 바꾸어 누르면 옆 칸에 적습니다.',
        columns: [{ label: '각도', unit: '°', result: true }, ...Object.values(SCREENS).map(({ name, short, advanced }) => ({ label: short || name, unit: 'lx', advanced, result: true }))] },
      { id: 'think3', label: '생각해 볼 것', kind: 'note', when: isScreen,
        text: '① 잰 조도로 보아 스마트폰, 탁상시계, 스마트패드에서 나오는 빛은 각각 몇 도 방향으로 진동하나요?<br>② 편광판을 돌려도 "빔프로젝터"의 조도가 변하지 않는 까닭은 무엇인가요?<br>③ 편광축이 수직인 편광 선글라스를 쓰면 스마트패드가 어둡게 보이는데, 선글라스를 벗지 않고 밝게 보려면 어떻게 해야 할까요?' },
      { id: 'think3a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isScreen,
        text: '"스마트폰 (원편광)"과 "빔프로젝터"에서 나오는 빛을 편광판을 돌려 조도를 재는 것만으로 구별할 수 있나요? 단면에 나타난 전기장과 함께 설명해 보세요.' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5; g.font = '52px Georgia, serif'; g.fillText('편광', 60, 90);
    g.beginPath(); g.moveTo(80, 240); g.lineTo(960, 240); for (let x = 80; x <= 440; x += 4) { const y = 240 - 80 * Math.sin((x - 80) / 180 * TAU); if (x === 80) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke();
    for (const x of [520, 800]) { g.beginPath(); g.ellipse(x, 240, 34, 110, 0, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(520, 130); g.lineTo(520, 350); g.moveTo(766, 240); g.lineTo(834, 240); g.stroke();
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;
    let moved = true, time = 0;
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, layOut, cameraMoved } = S;
    const vals = () => ctx.values, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V3(0, 1, 0), ZZ = V3(0, 0, 1);
    const plain = (color, more = {}) => new T.MeshBasicMaterial({ color, toneMapped: false, ...more });
    const clear = (color, opacity) => plain(color, { transparent: true, opacity, depthWrite: false, side: T.DoubleSide });
    const INK = { e: 0x6fb4ff, b: 0xff8a72, ray: 0x9fe3a8, part: 0xd9cfff, along: 0x7fe08a };
    const M = { steel: mat(0x8f96a8, { roughness: 0.5 }), dark: mat(0x3a4057), black: mat(0x1b1d24), panel: plain(0x232a3d), white: mat(0xf6f3ee), gold: plain(0xffc857), film: new T.MeshStandardMaterial({ color: 0x69748c, transparent: true, opacity: 0.42, roughness: 0.4, depthWrite: false, side: T.DoubleSide }) };
    const glass = new T.MeshStandardMaterial({ color: 0xbfe0f5, transparent: true, opacity: 0.22, roughness: 0.12, depthWrite: false, side: T.DoubleSide });
    const L = {}; for (const id of ['source', 'p1', 'p2', 'p3', 'glasses', 'end', 'surface', 'fish', 'd0', 'd1', 'd2', 'd3', 'view', 'normal', 'inplane']) L[id] = labelOf(false, 0.06);
    L.list = labelOf(true, 0); L.list.keep = true; L.tip = labelOf(false, 0.1);
    const rigs = {}; for (const id of ['lamp', 'water', 'screen']) { rigs[id] = new T.Group(); world.add(rigs[id]); }
    const AMP = 0.68, more = () => (ctx.advanced ? 1.5 : 3);   // units for the amplitude 1; how many times longer the arrows of the reflected light are (at 80° it is strong)

    // ====================================== the light ======================================
    // a beam from a place along a way in the upright plane; `up` and z are the two ways across it
    const HIT = V3(0, 1.3, 0), AY = 2.05;
    const beamOf = (from, way, s0, s1, field, more = 1, parts = null) => ({ from, way, up: ZZ.clone().cross(way), s0, s1, field, more, parts });
    const spot = (b, s, [a, c] = [0, 0], out = V3()) => out.copy(b.from).addScaledVector(b.way, s).addScaledVector(b.up, a * AMP * b.more).addScaledVector(ZZ, c * AMP * b.more * -1);   // (level: to the right as the eye sees it, −z)
    // a thread through many points that may turn any way: a thin pipe
    function thread(ink, most, r) {
      const R = 5, g = new T.BufferGeometry(), at = new T.BufferAttribute(new Float32Array(most * R * 3), 3), idx = []; at.setUsage(T.DynamicDrawUsage); g.setAttribute('position', at);
      for (let k = 0; k + 1 < most; k++) for (let j = 0; j < R; j++) { const a = k * R + j, b = k * R + (j + 1) % R; idx.push(a, b, a + R, b, b + R, a + R); } g.setIndex(idx);
      const mesh = new T.Mesh(g, ink); mesh.frustumCulled = false; world.add(mesh); const dir = V3(), n1 = V3(), n2 = V3();
      return { mesh, set(pts) {
        n1.set(0.3, 0.5, 0.8); pts.forEach((p, k) => {
          dir.copy(pts[Math.min(k + 1, pts.length - 1)]).sub(pts[Math.max(k - 1, 0)]).normalize(); n1.addScaledVector(dir, -n1.dot(dir)).normalize(); n2.crossVectors(dir, n1);
          for (let j = 0; j < R; j++) { const c = Math.cos(j / R * TAU) * r, d = Math.sin(j / R * TAU) * r; at.setXYZ(k * R + j, p.x + n1.x * c + n2.x * d, p.y + n1.y * c + n2.y * d, p.z + n1.z * c + n2.z * d); }
        }); g.setDrawRange(0, Math.max(0, pts.length - 1) * R * 6); at.needsUpdate = true;
      } };
    }
    // many arrows at once, each as long as it is told (a short one is smaller as a whole, as kit.arrow)
    function quiver(color, most, thick) {
      const ink = plain(color), shaft = new T.InstancedMesh(cyl(thick, thick, 1, 8), ink, most), tip = new T.InstancedMesh(new T.ConeGeometry(thick * 2.8, thick * 7, 10), ink, most), m = new T.Matrix4(), q = new T.Quaternion(), w = V3(), c = V3(), size = V3(), head = thick * 7, least = thick * 8;
      for (const one of [shaft, tip]) { one.frustumCulled = false; one.instanceMatrix.setUsage(T.DynamicDrawUsage); world.add(one); }
      return { shaft, tip, set(list) {
        list.forEach(([from, to], i) => {
          w.copy(to).sub(from); const long = w.length(), k = Math.min(1, Math.max(1e-4, long / least)), body = Math.max(1e-4, long - head * k); if (long > 1e-6) q.setFromUnitVectors(UP, w.divideScalar(long));
          shaft.setMatrixAt(i, m.compose(c.copy(from).addScaledVector(w, body / 2), q, size.set(k, body, k))); tip.setMatrixAt(i, m.compose(c.copy(from).addScaledVector(w, body + head * k / 2), q, size.setScalar(k)));
        }); for (const one of [shaft, tip]) { one.count = list.length; one.instanceMatrix.needsUpdate = true; }
      } };
    }
    // the faint sheet between the ray and the curve through the arrows' tips
    function veil(ink, most) {
      const g = new T.BufferGeometry(), at = new T.BufferAttribute(new Float32Array(most * 6), 3), idx = []; at.setUsage(T.DynamicDrawUsage); g.setAttribute('position', at); for (let k = 0; k + 1 < most; k++) idx.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 1, 2 * k + 3, 2 * k + 2); g.setIndex(idx);
      const mesh = new T.Mesh(g, ink); mesh.frustumCulled = false; mesh.renderOrder = 2; world.add(mesh);
      return { set(feet, tips) { feet.forEach((p, k) => { at.setXYZ(2 * k, p.x, p.y, p.z); at.setXYZ(2 * k + 1, tips[k].x, tips[k].y, tips[k].z); }); g.setDrawRange(0, Math.max(0, feet.length - 1) * 6); at.needsUpdate = true; } };
    }
    const MOST = 190, STEP = 0.05, GAP = 0.2, inkE = plain(INK.e), inkB = plain(INK.b), inkPart = clear(INK.part, 0.5);
    const light = [0, 1, 2, 3].map(() => ({ e: thread(inkE, MOST, 0.018), b: thread(inkB, MOST, 0.014), veil: veil(clear(INK.e, 0.16), MOST), parts: WAVES.map(() => thread(inkPart, MOST, 0.008)) }));
    const arrowsE = quiver(INK.e, 120, 0.014), arrowsB = quiver(INK.b, 120, 0.011), rays = [0, 1, 2, 3, 4].map(() => add(world, cyl(0.014, 0.014, 1, 8), plain(INK.ray), 0, 0, 0, false, false));
    const layRay = (mesh, a, b) => { const d = b.clone().sub(a), long = d.length(); mesh.visible = true; mesh.position.copy(a).addScaledVector(d, 0.5); mesh.scale.y = long; mesh.quaternion.setFromUnitVectors(UP, d.divideScalar(long)); };
    const cross = ([a, c]) => [c, -a];   // the magnetic field beside the electric one: (way) × E, in the same two ways across
    function drawLight(beams, v) {
      const listE = [], listB = [];
      light.forEach((one, k) => {
        const b = beams[k], tips = [], feet = [], mag = []; if (b) for (let i = 0, n = Math.round((b.s1 - b.s0) / STEP); i <= n; i++) { const s = b.s0 + (b.s1 - b.s0) * i / n, e = b.field(s, time); feet.push(spot(b, s)); tips.push(spot(b, s, e)); if (v.magnet) mag.push(spot(b, s, cross(e))); }
        one.e.set(tips); one.veil.set(feet, tips); one.b.set(mag); one.parts.forEach((p, i) => p.set(b && b.parts && v.parts ? feet.map((_, j) => { const s = b.s0 + (b.s1 - b.s0) * j / (feet.length - 1); return spot(b, s, b.parts(WAVES[i], s, time)); }) : []));
        if (b) for (let i = Math.ceil((b.s0 + 0.04) / GAP); i * GAP < b.s1 - 0.03; i++) { const s = i * GAP, e = b.field(s, time), foot = spot(b, s); listE.push([foot, spot(b, s, e)]); if (v.magnet) listB.push([foot, spot(b, s, cross(e))]); }
      });
      arrowsE.set(listE); arrowsB.set(listB);
    }

    // ====================================== the apparatus ======================================
    const footOf = (parent, x, top, z = 0) => { add(parent, cyl(0.045, 0.045, top - 0.16, 10), M.steel, x, (top + 0.16) / 2, z); add(parent, box(0.5, 0.16, 0.8), M.dark, x, 0.08, z); };
    const railOf = (parent, from, to) => add(parent, box(to - from, 0.1, 0.4), M.steel, (from + to) / 2, 0.05, 0);
    function eyeball(parent) {   // it looks back along its own −x, its pupil at its place
      const g = new T.Group(); parent.add(g); add(g, new T.SphereGeometry(0.36, 32, 24), M.white, 0.35, 0, 0); add(g, new T.SphereGeometry(0.19, 28, 20).scale(0.35, 1, 1), mat(0x6b4a2f), 0.04, 0, 0, false); add(g, new T.SphereGeometry(0.085, 20, 14).scale(0.4, 1, 1), M.black, -0.015, 0, 0, false, false); return g;
    }
    // a round sheet of polarizer that turns in a fixed ring with a scale; on the sheet only its axis is marked (no stripes: they are taken for slits)
    const RIM = { film: 1.14, out: 1.46 };
    const scaleTex = kit.canvasTexture(640, 640, (g) => {
      const C = 320, K = 318 / RIM.out; g.fillStyle = '#eef0f4'; g.beginPath(); g.arc(C, C, 318, 0, TAU); g.arc(C, C, RIM.film * K, 0, TAU, true); g.fill(); g.strokeStyle = g.fillStyle = '#2b3145'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 34px Georgia, serif';
      for (let d = 0; d < 360; d += 10) { const c = Math.sin(d * RAD), s = -Math.cos(d * RAD), big = d % 30 === 0; g.lineWidth = big ? 4 : 2; g.beginPath(); g.moveTo(C + c * (RIM.film * K + 2), C + s * (RIM.film * K + 2)); g.lineTo(C + c * (RIM.film * K + (big ? 18 : 12)), C + s * (RIM.film * K + (big ? 18 : 12))); g.stroke(); if (big) { g.save(); g.translate(C + c * (RIM.film * K + 42), C + s * (RIM.film * K + 42)); g.rotate(d * RAD); g.fillText(String(d), 0, 0); g.restore(); } }
    });
    function polarizer(parent) {
      const g = new T.Group(), spin = new T.Group(); parent.add(g); g.add(spin);
      add(g, new T.RingGeometry(RIM.film, RIM.out, 72).rotateY(Math.PI / 2), mat(0xffffff, { map: scaleTex }), 0.03, 0, 0, false); add(g, kit.ringGeometry(RIM.film, RIM.out, 0.05).rotateZ(Math.PI / 2), M.steel, 0.02, 0, 0);
      add(spin, new T.CircleGeometry(RIM.film, 64).rotateY(Math.PI / 2), M.film, 0, 0, 0, false, false).renderOrder = 3;
      for (const side of [0.035, -0.035]) add(spin, box(0.012, 2 * RIM.film, 0.045), M.gold, side, 0, 0, false, false); for (const end of [1, -1]) add(spin, new T.SphereGeometry(0.1, 20, 14), M.gold, 0.06, end * (RIM.film - 0.02), 0, false, false);
      const post = add(g, cyl(0.045, 0.045, 1, 10), M.steel, 0, 0, 0), foot = add(g, box(0.5, 0.16, 0.8), M.dark, 0, 0, 0);
      return { g, spin, put(x, y) { g.position.set(x, y, 0); post.scale.y = y - RIM.out - 0.16; post.position.y = (0.16 - y - RIM.out) / 2; foot.position.y = 0.08 - y; }, turn(deg) { spin.rotation.x = -deg * RAD; } };
    }

    // ---------- the lamp ----------
    const XL = { lamp: -4.9, from: -4.35, eye: 4.35, one: -0.5, two: [-1.95, 1.1], three: [-2.45, -0.45, 1.55] };
    { const g = rigs.lamp; railOf(g, -5.4, 4.9); add(g, new T.SphereGeometry(0.42, 32, 24), plain(0xfff3cf), XL.lamp, AY, 0, false, false); add(g, new T.SphereGeometry(0.62, 32, 20, 0, TAU, 0, Math.PI / 2).rotateZ(Math.PI / 2), mat(0x59617a, { side: T.DoubleSide }), XL.lamp - 0.05, AY, 0); footOf(g, XL.lamp - 0.3, AY - 0.4); }
    const sheets = [0, 1, 2].map(() => polarizer(world)), eye = eyeball(world), eyePost = new T.Group(); rigs.lamp.add(eyePost); footOf(eyePost, XL.eye + 0.35, AY - 0.34);

    // ---------- the water ----------
    // the lit panel and the eye stand at equal angles from the normal (in the advanced mode they go round, nearer, and the panel is narrower: at 10° they must pass)
    const inWay = V3(), outWay = V3(), glassesRig = new T.Group(), sky = new T.Group(), FISH = 0.68;
    const FAR = () => (ctx.advanced ? { sky: 3.5, near: clamp(0.55 / Math.sin(vals().inc * RAD), 0.8, 1.5), glasses: 2.6, eye: 3.75 } : { sky: 4.1, near: 0.8, glasses: 2.55, eye: 4.3 });
    {
      const g = rigs.water; g.add(sky); add(sky, box(0.12, 2, 2.2), M.dark, -0.08, 0, 0); add(sky, new T.PlaneGeometry(2.05, 1.85).rotateY(Math.PI / 2), plain(0xe9f4ff), 0, 0, 0, false, false); add(sky, box(0.08, 0.1, 1.4), M.steel, -0.18, 0, -0.7);
      rigs.pole = add(g, cyl(0.06, 0.06, 1, 12), M.steel, 0, 0, -1.4); rigs.base = add(g, box(0.7, 0.14, 0.5), M.dark, 0, 0.07, -1.4);
      const W = 4.2, D = 2.2, y = HIT.y; add(g, box(W, y - 0.12, D), new T.MeshStandardMaterial({ color: 0x4fa3c7, transparent: true, opacity: 0.34, roughness: 0.2, depthWrite: false }), 0, (y + 0.12) / 2, 0, false, false).renderOrder = 1;
      for (const side of [1, -1]) { add(g, box(W + 0.1, y + 0.16, 0.05), glass, 0, (y + 0.16) / 2, side * (D / 2 + 0.03), false, false); add(g, box(0.05, y + 0.16, D + 0.1), glass, side * (W / 2 + 0.03), (y + 0.16) / 2, 0, false, false); } add(g, box(W + 0.1, 0.08, D + 0.1), mat(0xcbb98f), 0, 0.06, 0);
      const marks = rigs.marks = new T.Group(); g.add(marks); add(marks, new T.PlaneGeometry(3.6, 1.9), clear(0xf3e3b5, 0.2), 0, y + 0.95, 0, false, false).renderOrder = 2; for (let k = -6; k < 16; k++) add(marks, cyl(0.014, 0.014, 0.09, 8), plain(0xfff0b8), 0, y + 0.07 + k * 0.14, 0, false, false);   // (the normal, and the plane of incidence: that of the rays)
      const fish = new T.Group(), body = mat(0xf0863a); g.add(fish); rigs.fish = fish; add(fish, new T.SphereGeometry(0.3, 28, 20).scale(1, 0.55, 0.4), body, 0, 0, 0); add(fish, new T.ConeGeometry(0.17, 0.26, 4).scale(1, 1, 0.3).rotateZ(-Math.PI / 2), body, -0.37, 0, 0); for (const side of [1, -1]) add(fish, new T.SphereGeometry(0.035, 12, 8), M.black, 0.18, 0.04, side * 0.09, false);
      g.add(glassesRig);
    }
    function setWater() {   // everything that goes with the angle of incidence
      const inc = vals().inc, far = FAR(), out = fresnel(inc).out * RAD; inWay.set(Math.sin(inc * RAD), -Math.cos(inc * RAD), 0); outWay.set(inWay.x, -inWay.y, 0);
      sky.position.copy(HIT).addScaledVector(inWay, -far.sky - 0.1); sky.quaternion.setFromUnitVectors(V3(1, 0, 0), inWay); sky.scale.y = ctx.advanced ? 0.7 : 1;
      const arm = sky.position.clone().addScaledVector(inWay, -0.18); rigs.pole.position.set(arm.x, arm.y / 2, -1.4); rigs.pole.scale.y = arm.y; rigs.base.position.x = arm.x; rigs.fish.position.set(-Math.tan(out) * FISH, HIT.y - FISH, 0);
      glassesRig.position.copy(HIT).addScaledVector(outWay, far.glasses); glassesRig.quaternion.setFromUnitVectors(V3(1, 0, 0), outWay);
      if (isWater(vals())) { eye.position.copy(HIT).addScaledVector(outWay, far.eye); eye.quaternion.copy(glassesRig.quaternion); }
    }
    const tint = { polar: M.film, dark: new T.MeshStandardMaterial({ color: 0x4b4238, transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide }) }, specs = new T.Group(); glassesRig.add(specs); const LENS = 0.78, lenses = [], marks = [];
    for (const z of [0, -1.85]) { lenses.push(add(specs, new T.CircleGeometry(LENS, 48).rotateY(Math.PI / 2), M.film, 0, 0, z, false, false)); add(specs, new T.TorusGeometry(LENS + 0.02, 0.05, 12, 56).rotateY(Math.PI / 2), M.black, 0, 0, z); for (const side of [0.02, -0.02]) marks.push(add(specs, box(0.012, 2 * LENS, 0.04), M.gold, side, 0, z, false, false)); }
    add(specs, box(0.07, 0.09, 0.3), M.black, 0, 0.12, -0.925); for (const z of [LENS + 0.03, -1.85 - LENS - 0.03]) add(specs, box(0.7, 0.08, 0.05), M.black, 0.35, 0.1, z); for (const one of lenses) one.renderOrder = 3;

    // ---------- the displays and the light meter ----------
    const XD = { from: -4.3, sheet: -0.4, meter: 4.2 }, devices = {};
    const facePen = (w, h, work) => plain(0xffffff, { map: kit.canvasTexture(w, h, work) });
    const face = {   // what stands on each display, in a square of side 1 whose middle is the middle (used for its face in the scene and for what is seen through the polarizer)
      phone: { w: 0.95, h: 1.9, work(p) { p.fillStyle = '#eaf3ff'; p.fillRect(-0.5, -0.5, 1, 1); p.fillStyle = '#31456f'; p.font = '700 0.16px Georgia, serif'; p.textAlign = 'center'; p.fillText('10:08', 0, -0.2); ['#ef7f5a', '#f2b84b', '#63b58a', '#5b93e0', '#9a7bd0', '#e06f9b'].forEach((c, k) => { p.fillStyle = c; p.fillRect(-0.18 + (k % 3) * 0.135, 0.02 + Math.floor(k / 3) * 0.15, 0.1, 0.1); }); } },
      clock: { w: 2, h: 1.15, work(p) { p.fillStyle = '#dfe9d6'; p.fillRect(-0.5, -0.5, 1, 1); p.fillStyle = '#26332a'; p.font = '700 0.26px Georgia, serif'; p.textAlign = 'center'; p.fillText('12:30', 0, 0.09); } },
      pad: { w: 1.75, h: 2.3, work(p) { p.fillStyle = '#fffdf6'; p.fillRect(-0.5, -0.5, 1, 1); p.fillStyle = '#5b93e0'; p.fillRect(-0.3, -0.38, 0.6, 0.3); p.fillStyle = '#f2b84b'; p.beginPath(); p.arc(0.13, -0.27, 0.06, 0, TAU); p.fill(); p.fillStyle = '#63b58a'; p.beginPath(); p.moveTo(-0.3, -0.08); p.lineTo(-0.1, -0.27); p.lineTo(0.08, -0.08); p.fill(); p.fillStyle = '#31456f'; for (let k = 0; k < 5; k++) p.fillRect(-0.3, 0.02 + k * 0.075, k === 4 ? 0.34 : 0.6, 0.028); } },
      beam: { w: 0.9, h: 0.9, work(p) { p.fillStyle = '#3a4057'; p.fillRect(-0.5, -0.5, 1, 1); p.fillStyle = '#fffbe9'; p.beginPath(); p.arc(0, 0, 0.3, 0, TAU); p.fill(); } },
    };
    const faceOf = (v) => face[v.device === 'circ' ? 'phone' : v.device];
    railOf(rigs.screen, -5.4, 4.9);
    for (const [id, { w, h, work }] of Object.entries(face)) {
      const g = new T.Group(); rigs.screen.add(g); devices[id] = g; const q = Math.max(w, h), pic = facePen(Math.round(360 * w / q), Math.round(360 * h / q), (p, W, H) => { p.translate(W / 2, H / 2); p.scale(360, 360); work(p); });
      if (id === 'beam') { add(g, kit.roundedBox(1.9, 1, 1.9, 0.1).rotateY(Math.PI / 2), M.white, XD.from - 1, AY, 0); add(g, cyl(0.36, 0.36, 0.3, 32).rotateZ(Math.PI / 2), M.dark, XD.from - 0.1, AY, 0); add(g, new T.CircleGeometry(0.29, 40).rotateY(Math.PI / 2), plain(0xfffbe9), XD.from + 0.06, AY, 0, false, false); footOf(g, XD.from - 1, AY - 0.55); }
      else { add(g, kit.roundedBox(w + 0.14, h + 0.14, 0.12, 0.08).rotateY(Math.PI / 2), M.black, XD.from - 0.16, AY, 0); add(g, new T.PlaneGeometry(w, h).rotateY(Math.PI / 2), pic, XD.from, AY, 0, false, false); footOf(g, XD.from - 0.2, AY - h / 2 - 0.07); }
    }
    const quarter = add(rigs.screen, new T.PlaneGeometry(face.phone.w + 0.1, face.phone.h + 0.1).rotateY(Math.PI / 2), clear(0xf29ac0, 0.3), XD.from + 0.06, AY, 0, false, false);   // (the film of the advanced mode that makes the light circular)
    const meter = new T.Group(); rigs.screen.add(meter); add(meter, box(0.3, 0.9, 1), M.dark, XD.meter + 0.18, AY, 0); add(meter, cyl(0.24, 0.24, 0.06, 32).rotateZ(Math.PI / 2), M.white, XD.meter + 0.01, AY, 0); footOf(meter, XD.meter + 0.2, AY - 0.45); const reading = S.screenBox(meter, 1.3, 0.62, XD.meter + 0.35, AY + 0.95, 0.1);

    // ====================================== the boards behind ======================================
    const back = add(world, box(1, 1, 0.08), M.panel, 0, 0, 0, true), N = 320;
    function board() {
      const g = new T.Group(), tex = kit.canvasTexture(N, N, () => {}), pen = tex.image.getContext('2d'), post = add(world, cyl(0.06, 0.06, 1, 12), M.steel, 0, 0, 0); world.add(g); add(g, box(1.06, 1.06, 0.03), M.dark, 0, 0, -0.018); add(g, new T.PlaneGeometry(1, 1), plain(0xffffff, { map: tex }), 0, 0, 0.002, false, false);
      let was = ''; return { g, post, paint(key, work) { if (key === was) return; was = key; pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalAlpha = 1; pen.fillStyle = '#1b1f2b'; pen.fillRect(0, 0, N, N); work(pen); tex.needsUpdate = true; } };
    }
    const seen = board(), dials = [0, 1, 2, 3].map(board), hex = (c) => `#${c.toString(16).padStart(6, '0')}`;
    // The light met face to face at one place: where the electric field points now, and the way its tip has gone in the last seconds.
    const PAST = 6, DIAL_R = N / 2 - 42, PX = DIAL_R / 1.56;   // (the eight waves seldom add up to more than 1.56: then, for a moment, the arrow goes a little past the ring)
    // (place: one and the same for all the dials of a row, so that each shows what the next polarizer makes of the very light the one before it shows;
    //  next: the axis of the polarizer the light is going to, or null)
    function paintDial(b, axis, v, place, next) {
      return (p) => {
        const s = place, at = ([a, c], k = 1) => [N / 2 + c * PX * b.more * k, N / 2 - a * PX * b.more * k], stroke = (from, to) => { p.beginPath(); p.moveTo(...from); p.lineTo(...to); p.stroke(); };
        p.lineCap = p.lineJoin = 'round'; p.fillStyle = '#121622'; p.beginPath(); p.arc(N / 2, N / 2, DIAL_R + 4, 0, TAU); p.fill(); p.strokeStyle = '#8d97b4'; p.lineWidth = 2.5; p.stroke();
        for (let d = 0; d < 360; d += 30) { const x = Math.sin(d * RAD), y = -Math.cos(d * RAD); stroke([N / 2 + x * (DIAL_R + 4), N / 2 + y * (DIAL_R + 4)], [N / 2 + x * (DIAL_R - 6), N / 2 + y * (DIAL_R - 6)]); }
        p.fillStyle = '#d8dce8'; p.font = '600 22px Georgia, serif'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText('0°', N / 2, 19); p.fillText('90°', N - 18, N / 2); p.fillText('180°', N / 2, N - 18);
        if (axis !== null) { p.strokeStyle = GOLD; p.lineWidth = 3; p.setLineDash([9, 9]); const x = Math.sin(axis * RAD) * DIAL_R, y = -Math.cos(axis * RAD) * DIAL_R; stroke([N / 2 - x, N / 2 - y], [N / 2 + x, N / 2 + y]); p.setLineDash([]); }
        if (b.parts && v.parts) for (const w of WAVES) { const e = b.parts(w, s, time); p.strokeStyle = hex(INK.part); p.globalAlpha = 0.9; p.lineWidth = 3; stroke([N / 2, N / 2], at(e)); }
        p.strokeStyle = hex(INK.e); p.lineWidth = 2; let was = at(b.field(s, time - PAST)); for (let k = 1, n = 180; k <= n; k++) { const now = at(b.field(s, time - PAST * (1 - k / n))); p.globalAlpha = 0.12 + 0.5 * (k / n) ** 2; stroke(was, now); was = now; } p.globalAlpha = 1;
        if (v.split && next !== null) {
          const e = b.field(s, time), to = at(through(() => e, next)(s, time)), x = Math.sin(next * RAD) * DIAL_R, y = -Math.cos(next * RAD) * DIAL_R; p.strokeStyle = hex(INK.along); p.globalAlpha = 0.6; p.lineWidth = 2; p.setLineDash([3, 8]); stroke([N / 2 - x, N / 2 - y], [N / 2 + x, N / 2 + y]); p.globalAlpha = 1; p.setLineDash([6, 6]); stroke(at(e), to); p.setLineDash([]); p.lineWidth = 9; stroke([N / 2, N / 2], to);
        }
        const [x, y] = at(b.field(s, time)), long = Math.hypot(x - N / 2, y - N / 2); p.strokeStyle = p.fillStyle = '#ffffff'; p.lineWidth = 6; if (long > 1) { const ux = (x - N / 2) / long, uy = (y - N / 2) / long, h = Math.min(20, long); stroke([N / 2, N / 2], [x - ux * h * 0.8, y - uy * h * 0.8]); p.beginPath(); p.moveTo(x, y); p.lineTo(x - ux * h - uy * h * 0.5, y - uy * h + ux * h * 0.5); p.lineTo(x - ux * h + uy * h * 0.5, y - uy * h - ux * h * 0.5); p.fill(); }
      };
    }

    // What the eye sees. The brightness of the picture goes as the light does (sRGB: the 2.2th root).
    const shade = (part) => 1 - clamp(part, 0, 1) ** (1 / 2.2);   // how much black to lay over a picture to leave this part of its light
    function disc(p, r, part, deg) {   // a polarizer seen from the front: behind it, this part of the light that came to it
      p.save(); p.beginPath(); p.arc(N / 2, N / 2, r, 0, TAU); p.clip(); p.fillStyle = `rgba(0, 0, 0, ${shade(part)})`; p.fillRect(0, 0, N, N); p.restore();
      p.strokeStyle = '#8f96a8'; p.lineWidth = 5; p.beginPath(); p.arc(N / 2, N / 2, r, 0, TAU); p.stroke(); p.fillStyle = '#ffc857'; for (const e of [1, -1]) { p.beginPath(); p.arc(N / 2 + e * Math.sin(deg * RAD) * r, N / 2 - e * Math.cos(deg * RAD) * r, 7, 0, TAU); p.fill(); }
    }
    function paintPaper(v) {
      return (p) => {
        p.fillStyle = '#fffdf4'; p.fillRect(0, 0, N, N); p.fillStyle = '#20242f'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = '700 40px "Noto Serif KR", serif'; p.fillText('전자기와', N / 2, N / 2 - 27); p.fillText('양자', N / 2, N / 2 + 27); p.font = '600 24px "Noto Serif KR", serif';
        const list = SETS[v.count], apart = steps(v), size = [[], [118], [96, 138], [84, 111, 138]][list.length]; list.forEach((id, k) => disc(p, size[k], k === list.length - 1 ? 0.5 : Math.cos(apart[k] * RAD) ** 2, v[id]));   // (the nearer sheet looks larger: round the farther one it dims the paper alone)
      };
    }
    function paintDevice(v) { return (p) => { const one = faceOf(v), q = Math.max(one.w, one.h), k = 270 / q; p.fillStyle = '#39405a'; p.fillRect(0, 0, N, N); p.save(); p.translate(N / 2, N / 2); p.beginPath(); p.rect(-one.w * k / 2, -one.h * k / 2, one.w * k, one.h * k); p.clip(); p.scale(270, 270); one.work(p); p.restore(); disc(p, 104, luxPart(v.device, v.aS), v.aS); }; }
    // the water: the light of the fish and of the sky in the water are two pictures, added point by point as light adds
    const SEE = 200, layers = ['fish', 'sky'].map((id) => {
      const c = document.createElement('canvas'); c.width = c.height = SEE; const p = c.getContext('2d', { willReadFrequently: true }), g = p.createLinearGradient(0, 0, 0, SEE);
      if (id === 'fish') { g.addColorStop(0, '#2f7f96'); g.addColorStop(1, '#8fb39a'); p.fillStyle = g; p.fillRect(0, 0, SEE, SEE); p.fillStyle = '#b9a577'; for (let k = 0; k < 26; k++) { p.beginPath(); p.ellipse((k * 53) % SEE, 168 + (k * 29) % 34, 12 + k % 5 * 2, 7, 0, 0, TAU); p.fill(); } p.fillStyle = '#ff8f33'; p.beginPath(); p.ellipse(106, 98, 46, 24, 0, 0, TAU); p.fill(); p.beginPath(); p.moveTo(66, 98); p.lineTo(34, 76); p.lineTo(34, 120); p.fill(); p.fillStyle = '#ffffff'; p.fillRect(92, 76, 9, 44); p.fillStyle = '#15171d'; p.beginPath(); p.arc(134, 92, 5, 0, TAU); p.fill(); }
      else { p.fillStyle = '#dfeefd'; p.fillRect(0, 0, SEE, SEE); p.fillStyle = '#ffffff'; for (const [x, y, r] of [[40, 50, 26], [70, 44, 32], [102, 54, 24], [140, 130, 30], [170, 124, 24], [112, 138, 20]]) { p.beginPath(); p.arc(x, y, r, 0, TAU); p.fill(); } }
      const d = p.getImageData(0, 0, SEE, SEE).data, out = new Float32Array(SEE * SEE * 3); for (let k = 0; k < SEE * SEE; k++) for (let j = 0; j < 3; j++) out[3 * k + j] = (d[4 * k + j] / 255) ** 2.2; return out;
    }), mixC = document.createElement('canvas'); mixC.width = mixC.height = SEE;
    function paintWater(v) {
      return (p) => {
        const { glare, fish } = behindGlasses(v.glasses, v.tilt, v.inc), { p: rp, s: rs } = fresnel(v.inc), back0 = (rp * rp + rs * rs) / 2, glow = SKY * back0, own = 1 - back0, whole = own + glow, pen = mixC.getContext('2d'), img = pen.createImageData(SEE, SEE);
        for (let k = 0; k < SEE * SEE; k++) { img.data[4 * k + 3] = 255; for (let j = 0; j < 3; j++) img.data[4 * k + j] = 255 * clamp((fish * own * layers[0][3 * k + j] + glare * glow * layers[1][3 * k + j]) / whole, 0, 1) ** (1 / 2.2); } pen.putImageData(img, 0, 0); p.imageSmoothingQuality = 'high'; p.drawImage(mixC, 0, 0, N, N);
      };
    }

    // ====================================== the arrangement ======================================
    const partOf = (w, s, t) => { const c = turnOf(w, s, t); return [w.up * c, w.side * c]; }, EAST = V3(1, 0, 0);
    // the beams as things stand, each with the axis of the polarizer it has come through (for its dial)
    function beamsNow(v) {
      if (isWater(v)) {
        const FARS = FAR(), MORE = more(), { p, s } = fresnel(v.inc), back0 = (q, t) => { const [a, c] = natural(q, t); return [p * a, s * c]; }, end = worn(v) ? FARS.glasses : FARS.eye - 0.1, list = [{ b: beamOf(HIT, inWay, -FARS.sky, -FARS.near, natural, 1, partOf), axis: null, word: '수면에 들어오는 빛' }, { b: beamOf(HIT, outWay, FARS.near, end, back0, MORE, (w, q, t) => { const [a, c] = partOf(w, q, t); return [p * a, s * c]; }), axis: null, word: '반사광' }];
        if (worn(v)) list.push({ b: beamOf(HIT, outWay, FARS.glasses, FARS.eye - 0.1, v.glasses === 'polar' ? through(back0, v.tilt) : (q, t) => back0(q, t).map((x) => x * Math.SQRT1_2), MORE, v.glasses === 'polar' ? sifted(list[1].b.parts, v.tilt) : (w, q, t) => list[1].b.parts(w, q, t).map((x) => x * Math.SQRT1_2)), axis: v.glasses === 'polar' ? v.tilt : null, word: '안경을 지난 반사광' }); return list;
      }
      const from = V3(0, AY, 0), along = (a, b, field, parts) => beamOf(from, EAST, a, b, field, 1, parts);
      if (isScreen(v)) { const { deg } = SCREENS[v.device], first = mixed(v) ? natural : deg === null ? circular : straight(deg); return [{ b: along(XD.from + 0.1, XD.sheet, first, mixed(v) ? partOf : null), axis: null, word: '디스플레이에서 나온 빛' }, { b: along(XD.sheet, XD.meter - 0.05, through(first, v.aS), mixed(v) ? sifted(partOf, v.aS) : null), axis: v.aS, word: '편광판을 지난 빛' }]; }
      const ids = SETS[v.count], xs = spotsOf(v), list = [{ b: along(XL.from, ids.length ? xs[0] : XL.eye - 0.05, natural, partOf), axis: null, word: '전구의 빛' }]; let field = natural, parts = partOf;
      ids.forEach((id, k) => { field = through(field, v[id]); parts = sifted(parts, v[id]); list.push({ b: along(xs[k], k + 1 < xs.length ? xs[k + 1] : XL.eye - 0.05, field, parts), axis: v[id], word: ids.length === 1 ? '편광판을 지난 빛' : PAST_OF[id] }); }); return list;
    }
    const PAST_OF = { a1: '편광판 1을 지난 빛', aM: '끼운 편광판을 지난 빛', a2: '편광판 2를 지난 빛' };
    const SHORT = { '편광판 1을 지난 빛': '1을 지난 빛', '편광판 2를 지난 빛': '2를 지난 빛', '끼운 편광판을 지난 빛': '사이를 지난 빛', '편광판을 지난 빛': '지난 빛', '디스플레이에서 나온 빛': '나온 빛', '수면에 들어오는 빛': '들어오는 빛', '안경을 지난 반사광': '지난 반사광' };   // (on a low screen the boards are small)
    const spotsOf = (v) => (isScreen(v) ? [XD.sheet] : [[], [XL.one], XL.two, XL.three][plates(v)]);

    const fromEnd = () => ctx.view.kind === 'fixed' && ctx.view.dir === 'right', END = -6.1;
    function plan() {   // back: [left, right, height, z]; seen, dials: [x, y, size] (from the end: z in place of x)
      const v = vals(), up = tall(), n = beamsNow(v).length, mids = beamsNow(v).map(({ b }) => b.from.x + b.way.x * (b.s0 + b.s1) / 2), water = isWater(v);
      if (fromEnd()) { const w = up ? 2.3 : 1.9, y = 5; return { back: null, seen: up ? [0, y + 3, 3] : [-(n + 1) * w / 2 + w / 2 - 0.3, y + 0.3, 2.4], dials: mids.map((_, k) => (up ? [(n - 1) * w / 2 - k * w, y, w - 0.25] : [(n + 1) * w / 2 - w / 2 - k * w, y, w - 0.25])) }; }
      const base = water ? (ctx.advanced ? 5.3 : 4.55) : 3.75, s = up ? (water ? 2.45 : 2.5) : 1.8, x0 = up && n === 4 ? [-4.15, -1.4, 1.35, 4.1] : up && n === 3 && !water ? [-3, 0, 3] : water ? (up ? [-4.3, -1.65, 1] : [-2.5, 0.3, 2.35]) : mids.map((x) => Math.min(x, 2.7));
      return { back: [water && ctx.advanced && !up ? -4.4 : -5.7, up ? 5.4 : 6.5, water ? 4 : 3.45, -1.7], seen: up && water ? [3.95, base + 1.5, 3] : up ? [1.9, base + s + 0.5 + 1.75, 3.3] : [5.15, base + 1.35, 2.6], dials: mids.map((_, k) => [x0[k], base + s / 2, s]) };
    }
    function place() {
      const v = vals(), p = plan(), end = fromEnd(); back.visible = !end; if (p.back) { const [l, r, h, z] = p.back; back.position.set((l + r) / 2, h / 2, z); back.scale.set(r - l, h, 1); }
      [seen, ...dials].forEach((one, k) => {
        const at = k ? v.dials && p.dials[k - 1] : p.seen; one.g.visible = one.post.visible = !!at; if (!at) return; const low = at[1] - at[2] / 2; one.post.scale.y = low;
        if (end) { one.post.position.set(END - 0.06, low / 2, at[0]); one.g.position.set(END, at[1], at[0]); } else { one.post.position.set(at[0], low / 2, p.back[3] - 0.1); one.g.position.set(at[0], at[1], p.back[3] + 0.06); } one.g.rotation.y = end ? Math.PI / 2 : 0; one.g.scale.set(at[2], at[2], 1);
      });
      const xs = spotsOf(v); sheets.forEach((one, k) => { one.g.visible = k < xs.length; if (k < xs.length) one.put(xs[k], AY); });
      eye.visible = !isScreen(v) && !end; eyePost.visible = !end; setWater(); if (!isWater(v)) { eye.position.set(XL.eye, AY, 0); eye.quaternion.identity(); }
      glassesRig.visible = worn(v); for (const one of lenses) one.material = tint[v.glasses] || M.film; for (const one of marks) one.visible = v.glasses === 'polar'; for (const [id, g] of Object.entries(devices)) g.visible = id === v.device || (id === 'phone' && v.device === 'circ'); quarter.visible = v.device === 'circ';
    }
    function sight() {
      const p = plan(), pts = [], boards = [p.seen, ...(vals().dials ? p.dials : [])]; if (fromEnd()) { for (const [q, y, s] of boards) for (const a of [-1, 1]) pts.push(V3(END, y + s / 2 + 0.3, q + a * s / 2)); for (const a of [-1.5, 1.5]) pts.push(V3(0, 0, a)); return pts; }
      const [l, r, , z] = p.back; for (const x of [l, r]) pts.push(V3(x, 0, z), V3(x * 0.92, 0, 0.6)); for (const [x, y, s] of boards) for (const a of [-1, 1]) pts.push(V3(x + a * s / 2, y + s / 2 + 0.35, z)); return pts;
    }
    const FROM = () => (tall() ? [0.3, 1.3] : [0.42, 1.3]);
    function frame(turn) {   // the camera is drawn back or up until the arrangement just fills the clear part of the screen (as Q-09)
      const up = tall(), c = view.renderer.domElement, H = c.clientHeight || innerHeight, fixed = ctx.view.kind === 'fixed', [theta, phi] = fixed ? view.FIXED[ctx.view.dir] : FROM(), pts = sight(), ky = S.upward(), kx = S.across(), low = H < 500;
      const top = 1 - 2 * (up ? (S.short() ? 172 : 136) : low ? 84 : ctx.advanced && view.camera.aspect < 1.6 ? 130 : 66) / H, foot = -1 + 2 * (up ? 235 : low ? 60 : 100) / H, left = up ? -0.96 : -0.9, right = up ? 0.96 : 0.92;
      const away = V3(Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta)), side = V3(Math.cos(theta), 0, -Math.sin(theta)), rise = away.clone().cross(side), at = pts.reduce((sum, p) => sum.add(p), V3()).divideScalar(pts.length), d = V3(); let r = 24;
      for (let n = 0; n < 40; n++) {
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { d.copy(p).sub(at); const deep = Math.max(1, r - d.dot(away)), x = d.dot(side) / deep / kx, y = d.dot(rise) / deep / ky; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        at.addScaledVector(side, ((x0 + x1) / 2 - (left + right) / 2) * kx * r * 0.7).addScaledVector(rise, (up ? y0 - foot : (y0 + y1) / 2 - (top + foot) / 2) * ky * r * 0.7); r *= Math.max((x1 - x0) / (right - left), (y1 - y0) / (top - foot), 0.2) ** 0.8;
      }
      view.look({ target: at.toArray(), r: r / (up ? 1.3 : 1), ...(turn && { theta: FROM()[0], phi: FROM()[1] }) });
    }

    // ====================================== the frame's events ======================================
    // ---------- what has been seen: the angles turned to, for the graph; and the prediction ----------
    for (const id of Object.keys(answers)) answers[id] = '';   // (the unit opened again)
    const sayAt = () => (isWater(vals()) ? V3(0, 0.1, 2) : V3(-0.3, 0.1, 1.5));   // (on the bare bench before the things)
    const seenAt = { one: new Set(), two: new Set(), three: new Set() }; let turned = [], level = false, hadThree = false;   // (hadThree: another light was chosen while a third sheet stood between the two)
    const read = Object.fromEntries(Object.keys(SCREENS).map((id) => [id, new Set()])), kept = {}; let sweep = null;   // the angles turned to before each display; what is written in the table, [display][angle]; the measuring by itself
    const worth = new Map();   // the glasses tried: what of the two lights each has let through (the polarizing ones as last tilted)
    function noteAngle() {
      const v = vals(); if (isWater(v)) { noteGlasses(v); return; } if (isScreen(v)) { read[v.device].add(v.aS); return; } if (plates(v) === 1) seenAt.one.add(v.a1); if (plates(v) === 2) seenAt.two.add(between(v.a1, v.a2)); if (plates(v) === 3) seenAt.three.add(v.aM);
      // answered when one sheet alone has been turned, since the choice, through about a right angle
      if (!v.turnQ || answers.turnQ) return; if (plates(v) !== 1) { turned = []; return; }
      turned.push(v.a1); if (turned.some((a) => between(a, v.a1) >= 80)) tell('turnQ', 'same', '어느 각도에서나 빛의 절반이 지나갑니다');
    }
    function noteGlasses(v) {
      const { glare, fish } = behindGlasses(v.glasses, v.tilt, v.inc); worth.set(v.glasses, [100 * glare, 100 * fish]); const chart = ctx.charts.eyeG; if (v.glasses === 'polar') chart.groups[1] = `편광 ${v.tilt}°`; ['none', 'polar', 'dark'].forEach((id, k) => chart.set(k, worth.get(id) || (k ? null : [100, 100])));
      // answered when the polarizing glasses, worn level since the choice, have been turned through the right angle
      if (!v.tiltQ || answers.tiltQ) return; if (v.glasses !== 'polar') level = false; else if (v.tilt === 0) level = true; else if (v.tilt === 90 && level) tell('tiltQ', 'up', `반사광이 ${fix(100 * behindGlasses('polar', 0, v.inc).glare, 1)} %에서 ${fix(100 * glare, 1)} %로`);
    }
    function tell(id, answer, why) { const mine = vals()[id]; answers[id] = answer; ctx.set(id, mine); flow.say(`${mine === answer ? '예측이 맞았습니다' : '예측과 다릅니다'} (${why})`, sayAt(), 3.5); }   // (set again: an open panel is drawn with the answer marked)
    function forget(all) { turned = []; level = false; for (const id of Object.keys(answers)) if (all || answers[id]) { answers[id] = ''; if (vals()[id]) flow.set(id, ''); } }   // (a choice that has had no answer yet stays)
    function record1() {
      const v = vals(), n = plates(v); jot(ctx.tables.log1, [n ? String(v.a1) : '–', n > 2 ? String(v.aM) : '–', n > 1 ? String(v.a2) : '–', n > 1 ? steps(v).join(', ') : '–', n ? fix(swingOf(v), 2) : '–', fix(100 * lampPart(v), 1)]);
    }
    function drop(t, keep) { const rows = t.rows.filter(keep); if (rows.length < t.rows.length) { t.clear(); for (const row of rows) t.add(row); } }
    function jot(t, row) { const last = t.rows[t.rows.length - 1]; if (!last || last.join() !== row.join()) t.add(row); }   // (the same again: no new line)
    ctx.on('action', (id) => { if (id === 'rec1') record1(); if (id === 'rec2') record2(); if (id === 'rec3' && !record3()) flow.say('0°부터 90°까지 10°마다 적습니다', sayAt(), 2.5); if (id === 'sweep') startSweep(); });
    ctx.on('wipe', (id) => { if (id === 'log3') for (const one of Object.keys(kept)) delete kept[one]; });
    // the table of the textbook, turned on its side: a line for every 10°, a column for each display
    function record3() {
      const v = vals(); if (v.aS > 90 || v.aS % 10) return false; (kept[v.device] = kept[v.device] || {})[v.aS] = String(Math.round(LUX * luxPart(v.device, v.aS))); write3(); return true;
    }
    function write3() {
      const rows = Array.from({ length: 10 }, (_, k) => [String(10 * k), ...Object.keys(SCREENS).map((id) => (kept[id] && kept[id][10 * k]) || '')]), t = ctx.tables.log3; t.rows.splice(0, t.rows.length, ...rows.slice(0, 9)); t.add(rows[9]);
    }
    // the sheet turns by itself through a right angle in ten seconds of the clock, writing down every 10° (a pause halts it; a hand on it ends it)
    function startSweep() { if (ctx.locked.has('aS')) { flow.say('잠금', sayAt()); return; } flow.hush(); sweep = { from: time, at: -5 }; goOn(); ctx.setPlaying(true); }
    function goOn() {
      if (!sweep) return; if (ctx.locked.has('aS')) { sweep = null; ctx.setPlaying(false); flow.say('잠금', sayAt()); return; } const to = Math.min(90, Math.floor((time - sweep.from) * 9 / 5 + 1e-6) * 5);
      while (sweep.at < to) { sweep.at += 5; flow.set('aS', sweep.at); noteAngle(); record3(); }
      if (to === 90) { sweep = null; ctx.setPlaying(false); flow.say('기록 표에 적었습니다', sayAt(), 2.5); }
    }
    function record2() {
      const v = vals(), { glare, fish } = behindGlasses(v.glasses, v.tilt, v.inc); jot(ctx.tables.log2, [String(v.inc), { none: '쓰지 않음', polar: '편광', dark: '어둡기만' }[v.glasses], worn(v) ? String(v.tilt) : '–', fix(100 * glare, 1), fix(100 * fish, 1)]);
    }
    const flow = createFlow({ ctx, T, stage: S, view, names: L, tip: L.tip, again: () => { moved = true; }, on: {
      scene() { hadThree = vals().count === '3'; sweep = null; forget(true); noteAngle(); place(); frame(true); },
      change(id, before) {
        if (id === 'count') hadThree = false; if (id === 'count' && before === '3' && !ctx.advanced) { flow.set('count', '2'); }   // (the basic mode goes on with the two sheets, without the one between)
        if (id === 'inc') { worth.clear(); ctx.charts.eyeG.groups[1] = '편광'; level = false; setWater(); noteAngle(); } if (['a1', 'a2'].includes(id)) seenAt.three.clear();
        if (['aS', 'device'].includes(id)) { sweep = null; noteAngle(); }
        if (['count', 'glasses', 'device', 'dials'].includes(id)) { place(); frame(false); }
        if (id === 'turnQ') { answers.turnQ = ''; turned = []; noteAngle(); if (vals().turnQ) flow.say(plates(vals()) === 1 ? '이제 편광판을 90°쯤 돌려 보세요' : '편광판을 1장으로 하고 돌려 보세요', sayAt(), 3); }
        if (id === 'tiltQ') { answers.tiltQ = ''; level = false; noteAngle(); if (vals().tiltQ) flow.say(level ? '이제 안경을 90°까지 돌려 보세요' : '편광 선글라스를 0°에서 90°까지 돌려 보세요', sayAt(), 3); }
        if (['count', 'a1', 'a2', 'aM', 'glasses', 'tilt'].includes(id)) noteAngle();
      },
      mode(advanced) {   // what belongs to the advanced mode alone is let go, and what was found with it
        sweep = null; if (!advanced) { flow.set('inc', INC); worth.clear(); level = false; seenAt.three.clear(); ctx.charts.eyeG.groups[1] = '편광'; read.circ.clear(); if (kept.circ) { delete kept.circ; if (Object.keys(kept).length) write3(); else ctx.tables.log3.clear(); } if (hadThree) { hadThree = false; flow.set('count', '2'); } drop(ctx.tables.log1, (row) => row[1] === '–'); drop(ctx.tables.log2, (row) => row[0] === String(INC)); } noteAngle(); place(); frame(false); },
      reset() { sweep = null; for (const one of Object.values(read)) one.clear(); flow.hush(); forget(false); seenAt.one.clear(); seenAt.two.clear(); seenAt.three.clear(); worth.clear(); ctx.charts.eyeG.groups[1] = '편광'; noteAngle(); },
    } });
    ctx.on('view', () => { place(); frame(false); });
    ctx.on('tick', (t) => { time = t; moved = true; goOn(); });

    // ====================================== handling ======================================
    // a sheet of polarizer, or the glasses, is turned about the ray, by as much as the hand goes round it
    // (in the advanced mode the lit panel and the eye go round the place where the light meets the water, both at the same angle)
    const plane = new T.Plane(), hit = V3(), look = V3(); let grab = null;
    const grips = () => { const v = vals(), list = spotsOf(v).map((x, k) => ({ id: isScreen(v) ? 'aS' : SETS[v.count][k], at: V3(x, AY, 0), way: EAST, r: RIM.out })); if (worn(v)) list.push({ id: 'tilt', at: glassesRig.position.clone(), way: outWay, r: LENS + 0.1, far: true }); if (isWater(v) && ctx.advanced) for (const [thing, r, side] of [[sky, 1, -1], [eye, 0.5, 1]]) list.push({ id: 'inc', at: thing.position.clone(), way: ZZ, r, arc: side }); return list; };
    const edgeOn = (grip) => (ctx.view.kind === 'fixed' && ctx.view.dir !== (grip.arc ? 'front' : 'right')) || Math.abs(look.copy(grip.at).sub(view.camera.position).normalize().dot(grip.way)) < 0.2;   // (seen from the side a sheet is a line: no turning it there)
    const onPlane = (r, grip) => { if (grip.arc) { plane.setFromNormalAndCoplanarPoint(ZZ, HIT); if (!r.intersectPlane(plane, hit)) return null; const x = (hit.x - HIT.x) * grip.arc, y = hit.y - HIT.y; return { far: Math.hypot(x, y), deg: Math.atan2(x, y) / RAD }; } plane.setFromNormalAndCoplanarPoint(grip.way, grip.at); if (!r.intersectPlane(plane, hit)) return null; hit.sub(grip.at); const up = hit.dot(look.copy(ZZ).cross(grip.way)), side = -hit.z; return { up, side, far: Math.hypot(up, side), deg: Math.atan2(side, up) / RAD }; };
    const hintFor = (id) => { const grip = grips().find((one) => one.id === id); return grip && !edgeOn(grip) ? flow.hint('드래그') : ''; };
    view.setTool({
      pick(r) {
        let best = null; for (const grip of grips()) { if (edgeOn(grip)) continue; if (grip.arc) { if (r.distanceToPoint(grip.at) < grip.r) { const near = r.origin.distanceTo(grip.at); if (!best || near < best.near) best = { ...grip, near }; } continue; } const p = onPlane(r, grip); if (!p) continue; let on = p.far < grip.r; if (grip.far) { const t = vals().tilt * RAD; on = on || Math.hypot(p.up + 1.85 * Math.sin(t), p.side - 1.85 * Math.cos(t)) < grip.r; } if (on) { const near = r.origin.distanceTo(hit.add(grip.at)); if (!best || near < best.near) best = { ...grip, near }; } } return best;
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) { const p = onPlane(r, grip); if (!p) return false; grab = { ...grip, deg: p.deg, to: vals()[grip.id] }; return true; },
      move(r) {
        moved = true; const p = onPlane(r, grab); if (!p || p.far < 0.12) return; const turn = ((p.deg - grab.deg + 540) % 360) - 180; grab.deg = p.deg; grab.to += turn;
        if (grab.id === 'tilt') grab.to = clamp(grab.to, 0, 90); else if (grab.arc) grab.to = clamp(grab.to, 10, 80); else grab.to = grab.to > 180 ? grab.to - 180 : grab.to < 0 ? grab.to + 180 : grab.to;   // (an axis turned by 180° is the same axis)
        const to = grab.arc ? Math.round(grab.to) : Math.round(grab.to / 5) * 5; if (to === vals()[grab.id]) return; if (ctx.locked.has(grab.id)) { flow.say('잠금', grab.at.clone().addScaledVector(UP, grab.r + 0.2)); return; } ctx.set(grab.id, to);
      },
      end() { grab = null; moved = true; },
    });

    // ====================================== graphs ======================================
    const BLUE = '#8fb8f5', LEAF = '#8fd6a0';
    function legend(gr, size, list) { let x = 0; gr.textAlign = 'left'; for (const [text, color] of list) { gr.fillStyle = color; gr.fillText(text, x, size * 0.75); x += gr.measureText(text).width + size * 0.8; } }
    const curve = (gr, on, f, from, to, ink) => line(gr, Array.from({ length: 91 }, (_, k) => { const x = from + (to - from) * k / 90; return [x, f(x)]; }), on.px, on.py, ink, 2);
    ctx.pictures.lampG = {   // the brightness at the angles turned to, and no others: with one sheet by its angle, with two by the angle between their axes
      key: () => JSON.stringify([ctx.advanced, vals().count, vals().a1, vals().a2, vals().aM, seenAt.one.size, seenAt.two.size, seenAt.three.size]),
      paint(gr, w, h, size) {   // (with one more between the two: by its angle, the two staying as they are; in the advanced mode with the curve)
        const v = vals(), n = plates(v), now = n === 3 ? v.aM : n === 2 ? between(v.a1, v.a2) : v.a1, down = size * 1.3, two = n === 2, at = (d) => 100 * lampPart(n === 3 ? { ...v, aM: d } : n === 2 ? { ...v, a1: 0, a2: d } : v);
        legend(gr, size, [['지금', GOLD], ['지나온 각도', BLUE], ...(ctx.advanced ? [['계산한 값', LEAF]] : [])]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: two ? 90 : 180, y0: 0, y1: 60, xTicks: two ? [0, 15, 30, 45, 60, 75, 90] : [0, 30, 60, 90, 120, 150, 180], yTicks: [0, 10, 20, 30, 40, 50, 60], xName: two ? '두 편광축 사이의 각 (°)' : n === 3 ? '끼운 편광판의 각도 (°)' : '편광판의 각도 (°)', yName: '밝기 (%)', pad: 1.2, read: { x: 0, y: 1 } }), y = (d) => on.py(at(d));
        if (ctx.advanced) curve(gr, on, at, 0, two ? 90 : 180, LEAF);
        for (const d of [null, seenAt.one, seenAt.two, seenAt.three][n]) if (d !== now) dot(gr, on.px(d), y(d), size * 0.24, BLUE); dot(gr, on.px(now), y(now), size * 0.3, GOLD); gr.restore();
      },
    };

    ctx.pictures.reflG = {   // (advanced) how much of the light the water reflects, for the two ways of swinging
      key: () => String(vals().inc),
      paint(gr, w, h, size) {
        const inc = vals().inc, down = size * 2.6; legend(gr, size, [['수면과 나란한 진동', BLUE]]); gr.save(); gr.translate(0, size * 1.3); legend(gr, size, [['입사면 안의 진동', '#f2a35e']]); gr.restore(); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: 80, y0: 0, y1: 50, xTicks: [0, 10, 20, 30, 40, 50, 60, 70, 80], yTicks: [0, 10, 20, 30, 40, 50], xName: '입사각 (°)', yName: '반사율 (%)', pad: 1.2, read: { x: 0, y: 1 } });
        [BLUE, '#f2a35e'].forEach((ink, k) => { curve(gr, on, (d) => reflected(d)[k], 0, 80, ink); dot(gr, on.px(inc), on.py(reflected(inc)[k]), size * 0.3, GOLD); }); gr.restore();
      },
    };

    ctx.pictures.screenG = {   // the light meter's readings at the angles turned to, for each display tried
      key: () => JSON.stringify([ctx.advanced, vals().device, vals().aS, ...Object.values(read).map((one) => one.size)]),
      paint(gr, w, h, size) {
        const v = vals(), tried = Object.entries(SCREENS).filter(([id]) => read[id].size); let x = 0, lines = 0; gr.textAlign = 'left';
        for (const [text, color] of [['지금', GOLD], ...tried.map(([, one]) => [one.name, one.ink])]) { const wide = gr.measureText(text).width; if (x && x + wide > w) { x = 0; lines++; } gr.fillStyle = color; gr.fillText(text, x, size * (0.75 + 1.3 * lines)); x += wide + size * 0.7; }
        const down = size * 1.3 * (lines + 1); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: 180, y0: 0, y1: 240, xTicks: [0, 30, 60, 90, 120, 150, 180], yTicks: [0, 50, 100, 150, 200], xName: '편광판의 각도 (°)', yName: '조도 (lx)', pad: 1.2, read: { x: 0, y: 0 } }), y = (id, d) => on.py(LUX * luxPart(id, d));
        if (ctx.advanced) for (const [id, one] of tried) curve(gr, on, (d) => LUX * luxPart(id, d), 0, 180, one.ink);   // (the curve through the readings)
        for (const [id, one] of tried) for (const d of read[id]) if (id !== v.device || d !== v.aS) dot(gr, on.px(d), y(id, d), size * 0.22, one.ink); dot(gr, on.px(v.aS), y(v.device, v.aS), size * 0.3, GOLD); gr.restore();
      },
    };

    // ====================================== the picture ======================================
    const canvasKey = () => { const e = view.renderer.domElement.parentElement.querySelector('.key'), b = e && !e.hidden && e.getBoundingClientRect(); return b && b.height > 1 ? b : null; };
    const pct = (x) => `${fix(100 * x, 1)} %`;
    function draw() {
      const v = vals(), out = [], beams = beamsNow(v), p = plan(), end = fromEnd(); for (const id of ['lamp', 'water', 'screen']) rigs[id].visible = id === v.scene; for (const one of Object.values(L)) if (one !== L.tip) one.l.show(false);
      drawLight(beams.map(({ b }) => b), v); rays.forEach((one) => { one.visible = false; }); beams.forEach(({ b }, k) => layRay(rays[k], spot(b, isWater(v) && k === 1 ? 0 : b.s0), spot(b, isWater(v) && !k ? 0 : b.s1)));
      rigs.marks.visible = v.normal; if (isWater(v)) { const o = fresnel(v.inc).out * RAD; layRay(rays[3], HIT, V3(Math.tan(o) * 1.1, HIT.y - 1.1, 0)); layRay(rays[4], rigs.fish.position, HIT); }
      const ends = spotsOf(v), ids = isScreen(v) ? ['aS'] : isLamp(v) ? SETS[v.count] : []; ends.forEach((x, k) => { sheets[k].turn(v[ids[k]]); name(L[`p${k + 1}`], true, V3(x, AY + RIM.out + 0.02, 0), `${ids.length === 1 ? '편광판' : { a1: '편광판 1', aM: '끼운 편광판', a2: '편광판 2' }[ids[k]]}${ids.length > 2 && tall() ? '' : hintFor(ids[k])}`); });
      if (worn(v)) { specs.rotation.x = -v.tilt * RAD; name(L.glasses, true, glassesRig.position.clone().addScaledVector(UP, LENS + 0.15), `${v.glasses === 'polar' ? '편광 선글라스' : '선글라스'}${hintFor('tilt')}`); }
      if (!end) {
        if (isLamp(v)) { name(L.source, true, V3(XL.lamp, AY + 0.65, 0), '전구'); name(L.end, true, V3(XL.eye + 0.35, AY + 0.4, 0), '눈'); }
        if (isWater(v)) { name(L.source, true, sky.position.clone().add(V3(-0.1, ctx.advanced ? 0.15 + 0.72 * Math.sin(v.inc * RAD) : 1, 0)), `하늘${hintFor('inc')}`); name(L.end, true, eye.position.clone().add(V3(0.35, 0.5, 0)), `눈${hintFor('inc')}`); name(L.surface, true, V3(1.35, HIT.y, 1.1), '수면'); L.surface.shift0 = -0.04; name(L.fish, true, rigs.fish.position.clone().add(V3(0, -0.2, 0.2)), '물고기'); L.fish.shift0 = -0.04; if (v.normal) { name(L.normal, true, HIT.clone().add(V3(0, 2.3, 0)), '법선'); name(L.inplane, true, HIT.clone().add(V3(-1.3, 1.9, 0)), '입사면'); } }
        if (isScreen(v)) { name(L.source, true, V3(XD.from - (v.device === 'beam' ? 1 : 0), AY + (v.device === 'beam' ? 0.6 : faceOf(v).h / 2 + 0.1), 0), SCREENS[v.device].name); name(L.end, true, V3(XD.meter + 0.35, AY + 1.35, 0.1), '조도 센서'); }
      }
      if (isScreen(v)) reading.userData.write('조도', `${Math.round(LUX * luxPart(v.device, v.aS))} lx`);
      // the boards
      const over = ([x, y, s]) => (end ? V3(END + 0.1, y + s / 2 + 0.04, x) : V3(x, y + s / 2 + 0.04, p.back[3] + 0.1));
      seen.paint(isLamp(v) ? `l|${v.count}|${v.a1}|${v.a2}|${v.aM}` : isWater(v) ? `w|${v.glasses}|${v.tilt}|${v.inc}` : `s|${v.device}|${v.aS}`, isLamp(v) ? paintPaper(v) : isWater(v) ? paintWater(v) : paintDevice(v));
      name(L.view, true, over(p.seen), isLamp(v) ? (plates(v) ? '편광판을 통해 본 모습' : '눈에 보이는 모습') : isWater(v) ? '눈에 보이는 모습' : '편광판을 통해 본 화면');
      const place0 = isWater(v) ? 1.1 : isScreen(v) ? 1 : ends.length ? ends[0] : 0; if (v.dials) beams.forEach(({ b, axis, word }, k) => { const next = beams[k + 1] && beams[k + 1].axis !== null ? beams[k + 1].axis : null; dials[k].paint(`${v.scene}|${time}|${axis}|${next}|${v.parts}|${v.split}|${v.device}|${v.glasses}|${v.count}|${v.a1}|${v.aM}|${v.inc}|${ctx.advanced}`, paintDial(b, axis, v, place0, next)); name(L[`d${k}`], true, over(p.dials[k]), S.squat() || beams.length > 3 || (tall() && (end || beams.length > 2)) ? SHORT[word] || word : word); });
      // the values
      const adv = ctx.advanced, gold = (text) => `<span style="color: ${GOLD}">${text}</span>`;
      if (isLamp(v)) {
        const n = plates(v), apart = steps(v), cosines = (sign) => apart.map((d) => ` × cos${sign} ${d}°`).join(''); if (n === 1) out.push(`편광판의 각도 ${v.a1}°`); if (n > 1) out.push(`편광판 1 ${v.a1}°, 편광판 2 ${v.a2}°`, n === 2 ? `두 편광축 사이의 각 ${apart[0]}°` : `끼운 편광판 ${v.aM}° (1과 ${apart[0]}°, 2와 ${apart[1]}°)`);
        if (adv && n > 1) out.push(`진폭 1.00${cosines('')} = ${fix(swingOf(v), 2)}`, `밝기 50 %${cosines('²')} = ${pct(lampPart(v))}`); else out.push(`밝기 ${pct(lampPart(v))}`);
      }
      if (isWater(v)) {
        const { glare, fish } = behindGlasses(v.glasses, v.tilt, v.inc), [across, inPlane] = reflected(v.inc); if (adv) out.push(`입사각 ${v.inc}°, 굴절각 ${fix(fresnel(v.inc).out, 1)}°`, ...(Math.round(BREWSTER) === v.inc ? [gold(`브루스터 각 ${fix(BREWSTER, 1)}°: 완전히 편광됨`)] : []), `반사율: 수면과 나란한 진동 ${pct(across / 100)}`, `반사율: 입사면 안의 진동 ${pct(inPlane / 100)}`);
        if (worn(v)) out.push(`안경을 기울인 각 ${v.tilt}°`); out.push(`눈에 들어오는 반사광 ${pct(glare)}`, `눈에 들어오는 물고기의 빛 ${pct(fish)}`);
      }
      if (isScreen(v)) { const far = farFrom(v, v.aS), lx = `${Math.round(LUX * luxPart(v.device, v.aS))} lx`; out.push(`편광판의 각도 ${v.aS}°`, ...(adv && far !== null ? [`진동 방향과 편광축 사이의 각 ${far}°`] : []), adv ? `조도 ${LUX} lx × ${far === null ? '1/2' : `cos² ${far}°`} = ${lx}` : `조도 ${lx}`); }
      if (v.numbers) { const deep = V3(0, AY, 0), r = flow.panelBox(), el = L.list.l.el, rect = view.renderer.domElement.getBoundingClientRect(); L.list.l.show(true); L.list.l.write(out.join('<br>')); if (r && tall()) { const key = canvasKey(), top = key ? key.bottom - rect.top + 8 : 114; if (top + el.offsetHeight > r.top - rect.top - 6) L.list.l.show(false); else S.onScreen(L.list, 10, top, deep); }   // (over a panel: at the left, beside the board with what the eye sees)
        else if (tall()) S.overPremise(L.list, 8, deep); else S.pin(L.list, 16, 10, deep); }
      ctx.key([{ color: hex(INK.e), name: '전기장' }, ...(v.magnet ? [{ color: hex(INK.b), name: '자기장' }] : []), ...(v.parts && mixed(v) ? [{ color: hex(INK.part), name: '더하기 전의 파동' }] : []), ...(v.split && v.dials && beams.some(({ axis }) => axis !== null) ? [{ color: hex(INK.along), name: '편광축 방향의 성분' }] : [])]);
      flow.underPanel();
    }
    let sizeWas = ''; place(); noteAngle();
    return {
      update(dt) {
        const c = view.renderer.domElement, size = `${c.clientWidth}x${c.clientHeight}`; if (size !== sizeWas) { sizeWas = size; place(); frame(true); moved = true; }
        flow.tick(dt || 0.016); if (cameraMoved()) moved = true; if (!moved) return false; moved = false; draw(); layOut(Object.values(L)); return true;
      },
    };
  },
};
