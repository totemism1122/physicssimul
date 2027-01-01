// Q-11 The photoelectric effect and what is made with it (3D), in two scenes.
// 'tube': a phototube in a circuit. Light of one frequency (a mercury lamp behind a colour filter) frees electrons from a metal
//   plate; a supply helps them over to the other plate or holds them back; an ammeter reads how many arrive.
// 'cell': a solar cell under lamps, with a meter that reads its current, and its cross-section enlarged behind.
// Every photon and electron drawn is a function of its number and the clock alone (nothing is added up from frame to frame): the
// picture is that of a steady state from the start, and a voltage turned slowly moves each electron smoothly to its new place.
// Lengths: 1 unit of the scene = 2 cm. Energies in eV, frequencies in 10¹⁴ Hz.
import { createStage, GOLD, TAU, fix, axes, line, dot } from '../frame/stage.js';
import { createFlow } from '../frame/flow.js';

// ====================================== the physics: the photoelectric effect ======================================
// The constants are the textbook's. hf is rounded to two places before anything is taken from it, so that what is written adds up.
const PLANCK = 6.63e-34, CHARGE = 1.6e-19, LIGHT = 3e8;
const two = (x) => Math.round(x * 100 + 1e-6) / 100;
export const photonOf = (f) => two(PLANCK * f * 1e14 / CHARGE);
export const FILTERS = {
  red: { name: '빨강', f: 4.3, ink: 0xff4a3d }, yellow: { name: '노랑', f: 5.2, ink: 0xffd23a }, green: { name: '초록', f: 5.5, ink: 0x5fdc62 },
  blue: { name: '파랑', f: 6.9, ink: 0x4a7dff }, violet: { name: '보라', f: 7.4, ink: 0x9a52ff }, uv: { name: '자외선', f: 11.8, ink: 0xd6c4ff, unseen: true },
};
export const METALS = { cs: { name: '세슘', work: 1.95, tint: 0xd9c27a }, na: { name: '나트륨', work: 2.36, tint: 0xbcc3d2 }, zn: { name: '아연', work: 3.63, tint: 0x808a9a }, cu: { name: '구리', work: 4.48, tint: 0xc27a45 } };
// the greatest kinetic energy of the electrons freed (eV), which is also the stopping voltage (V); 0 or less: none is freed
export const fastest = (light, metal) => two(photonOf(FILTERS[light].f) - METALS[metal].work);
// The plates: GAP apart, of radius PLATE, the light on a spot of radius SPOT. The electrons leave with a kinetic energy across the
// gap of x times the greatest (x spread as 6x(1 − x): none at 0 or at the greatest, most half way), and a small one sideways, of
// up to SIDE eV (less for the faster), which carries some of the slow ones past the other plate.
export const GAP = 3.2, PLATE = 1.5, SPOT = 0.5, SIDE = 0.08, FULL = 100;   // (FULL: nA at the strength 1 when all arrive)
// what part of the electrons freed reach the other plate; volt: that plate's above the metal's
export function share(most, volt) {
  if (most <= 0) return 0; const u = Math.max(0, -volt / most); if (u >= 1 - 1e-9) return 0;
  const N = 60; let sum = 0;
  for (let k = 0; k < N; k++) {
    const x = u + (1 - u) * (k + 0.5) / N, along = x * most, q = Math.sqrt(along) + Math.sqrt(Math.max(0, along + volt)); let hit = 0;
    for (let j = 0; j < 8; j++) { const far = 2 * GAP * Math.sqrt((j + 0.5) / 8 * SIDE * (1 - x)) / q; for (let a = 0; a < 16; a++) { const r = SPOT * Math.sqrt(((a * 7) % 16 + 0.5) / 16), turn = (a + 0.5) / 16 * TAU; if (Math.hypot(r + far * Math.cos(turn), far * Math.sin(turn)) < PLATE) hit++; } }
    sum += 6 * x * (1 - x) * (1 - u) / N * hit / 128;
  }
  return Math.min(1, sum);
}
export const voltOf = (v) => (v.link === 'help' ? v.volt : -v.volt);
// Another filter: the same number of photons a second, or (advanced) the same energy of light a second as the blue one's.
// dose: the photons a second that reach the plate, of those of the blue light at the strength 1
export const dose = (v) => Number(v.power) * (v.evenL === 'energy' ? photonOf(FILTERS.blue.f) / photonOf(FILTERS[v.light].f) : 1);
const ELECTRON = 9e-31, speedOf = (most) => Math.sqrt(2 * most * CHARGE / ELECTRON) / 1e5;   // kg (the textbook's); 10⁵ m/s
export const currentOf = (v) => FULL * dose(v) * share(fastest(v.light, v.metal), voltOf(v));   // nA

// ---------- the model drawn ----------
const PACE = 2.4, PHOTONS = 12, EACH = 3, FLIGHT = 6.5;   // units a second at 1 eV; photons a second at the strength 1, one electron for every EACH; units a second of a photon
// numbers that fill the space of choices evenly, in whatever order they are taken (six choices for each photon)
const ROOT = (() => { let x = 1.2; for (let k = 0; k < 40; k++) x = (1 + x) ** (1 / 7); return x; })(), STEPS = Array.from({ length: 6 }, (_, k) => (1 / ROOT ** (k + 1)) % 1);
const draw01 = (i, k) => { const q = 0.5 + i * STEPS[k]; return q - Math.floor(q); };
const spreadOf = (p) => { let lo = 0, hi = 1; for (let k = 0; k < 24; k++) { const x = (lo + hi) / 2; if (3 * x * x - 2 * x ** 3 < p) lo = x; else hi = x; } return (lo + hi) / 2; };   // (the x that this part of the electrons stay under)
const bornAt = (i, rate) => (i + 0.7 * draw01(i, 5)) / rate;
const spotOf = (i) => { const r = SPOT * Math.sqrt(draw01(i, 3)), a = TAU * draw01(i, 4); return [r * Math.cos(a), r * Math.sin(a)]; };   // (up, towards the eye)
// where an electron is at an age: [across the gap, up, towards the eye], or null once it has arrived, come back or met the glass
const WALL = 1.8;
export function electronAt(i, age, most, volt) {
  const x = spreadOf(draw01(i, 0)), s = PACE * Math.sqrt(x * most) * age + PACE ** 2 * volt / (4 * GAP) * age * age; if (s < 0 || s > GAP) return null;
  const side = PACE * Math.sqrt(draw01(i, 1) * SIDE * (1 - x)) * age, a = TAU * draw01(i, 2), [y, z] = spotOf(i), p = [s, y + side * Math.cos(a), z + side * Math.sin(a)];
  return Math.hypot(p[1], p[2]) > WALL ? null : p;
}

// ====================================== the physics: the solar cell ======================================
// Three kinds of lamp, each sending the same number of photons a second to a cell (ARRIVE). Of the photons that arrive a part (share)
// make a pair of an electron and a hole that adds to the current; the six cells stand in a row, so the current is that of one.
// One photon makes one pair at most: what its energy has above the gap (BAND) turns to heat.
const ARRIVE = 8e15, BAND = 1.12;   // photons a second, eV
export const LAMPS = { phone: { name: '스마트폰 전등', nm: 560, share: 90, ink: 0xfff2c0 }, ir: { name: '적외선등', nm: 940, share: 80, ink: 0xd98a8a, unseen: true }, uv: { name: '자외선등', nm: 365, share: 35, ink: 0xd6c4ff, unseen: true } };
const energyOf = (nm) => two(PLANCK * LIGHT / (nm * 1e-9) / CHARGE);
// (advanced) a lamp of any one wavelength. What part of its photons adds to the current (%), by the wavelength: little below 400 nm
// (the glass), most in the middle, none past the gap's 1110 nm. The three lamps above lie on it.
const PARTS = [[300, 5], [350, 25], [365, 35], [400, 60], [450, 80], [560, 90], [700, 92], [800, 91], [900, 87], [940, 80], [1000, 65], [1050, 40], [1100, 12], [1110, 0], [1200, 0]];
const between = (list, x) => { const k = Math.max(1, list.findIndex((one) => one[0] >= x)), a = list[k - 1], b = list[k], q = (x - a[0]) / (b[0] - a[0]); return a.slice(1).map((c, n) => c + (b[n + 1] - c) * q); };
const HUES = [[400, 150, 60, 255], [440, 80, 80, 255], [490, 0, 200, 255], [530, 40, 225, 80], [580, 255, 235, 40], [620, 255, 120, 30], [700, 255, 48, 36]];   // (as P-14, Q-08)
const inkOf = (nm) => (nm < 400 ? LAMPS.uv.ink : nm > 750 ? LAMPS.ir.ink : between(HUES, Math.min(700, nm)).reduce((sum, c) => sum * 256 + Math.round(c), 0));
export const lampIn = (v) => (v.lamp === 'tune' ? { name: '파장을 정하는 등', nm: v.nm, share: Math.round(between(PARTS, v.nm)[0]), ink: inkOf(v.nm), unseen: v.nm < 400 || v.nm > 750 } : LAMPS[v.lamp]);
// the photons a second from one lamp: alike for all, or (advanced) the light's energy alike, that of the phone's lamp; rounded as it is written
export const arrive = (v) => (v.evenK === 'energy' ? Math.round(ARRIVE / 1e14 * energyOf(LAMPS.phone.nm) / energyOf(lampIn(v).nm)) * 1e14 : ARRIVE);
export const cellCurrent = (v) => two(Number(v.on) * arrive(v) * lampIn(v).share / 100 * CHARGE * 1000);   // mA (rounded once, from the numbers as they are written)

const isTube = (v) => v.scene === 'tube', isCell = (v) => v.scene === 'cell', isTuned = (v) => isCell(v) && v.lamp === 'tune', isThree = (v) => isCell(v) && v.lamp !== 'tune';
// a prediction: once what was done has answered it, the answer is marked among the choices
const answers = { powerQ: '' };
const asked = (id, label, when, options) => ({ id, label, kind: 'choice', value: '', when, options: options.map(([one, text]) => ({ id: one, get label() { return text + (answers[id] === one ? ' (결과)' : ''); } })) });

export default {
  premise: (v) => (isTube(v) ? `광자와 광전자는 수를 크게 줄이고 빠르기를 크게 늦춘 모형입니다. 필터를 바꾸어도 1초 동안 금속판에 도달하는 ${v.evenL === 'energy' ? '빛에너지가' : '광자의 수가'} 같게 맞추었고, 광자가 광전자를 내는 비율도 모두 같다고 봅니다(실제로는 빛과 금속에 따라 다르고 훨씬 작음). 두 극판 사이의 접촉 전위차는 없다고 봅니다. 유리관은 자외선도 통과시키는 석영 유리입니다.`
    : `${v.lamp === 'tune' ? '파장을 바꾸어도' : '세 종류의'} 등이 태양 전지에 1초 동안 보내는 ${v.evenK === 'energy' ? '빛에너지가' : '광자의 수가'} 같다고 봅니다.${v.lamp === 'tune' ? '' : ' 실제 등은 밝기가 저마다 달라 전류의 차례가 바뀔 수 있습니다.'} 전류에 이바지하는 광자의 비율은 실제 태양 전지의 경향에 맞추어 정한 값입니다. 나머지 광자는 자외선이면 앞면의 유리에 흡수되고, 다른 빛이면 겉면에서 반사되는 것으로 나타냈습니다.${v.lamp === 'tune' ? ' 파장이 1000 nm보다 길면 태양 전지를 지나가는 것으로 나타냈습니다.' : ''} 광자, 전자, 양공은 수를 크게 줄이고 빠르기를 크게 늦춘 모형입니다.`),
  fixedViews: ['front', 'top'],
  camera: { target: [0, 3, 0], r: 12, theta: 0.3, phi: 1.3, rMax: 28 },
  stepTime: 0.2,
  menus: {
    vars: [
      { id: 'scene', label: '장면', kind: 'choice', value: 'tube', options: [{ id: 'tube', label: '광전 효과 실험' }, { id: 'cell', label: '태양 전지' }] },
      { id: 'light', label: '색 필터 (진동수, ×10¹⁴ Hz)', kind: 'choice', value: 'blue', when: isTube, options: Object.entries(FILTERS).map(([id, { name, f }]) => ({ id, label: `${name} ${fix(f, 1)}` })) },
      { id: 'metal', label: '금속판', kind: 'choice', value: 'cs', when: isTube, options: Object.entries(METALS).map(([id, { name }]) => ({ id, label: name })) },
      { id: 'power', label: '빛의 세기', kind: 'choice', value: '1', when: isTube, options: ['1', '2', '3'].map((id) => ({ id, label: `${id}배` })) },
      { id: 'volt', label: '전원 장치의 전압', kind: 'slider', min: 0, max: 4, step: 0.05, value: 1, digits: 2, unit: ' V', when: isTube },
      { id: 'link', label: '전원 장치의 연결', kind: 'choice', value: 'help', when: isTube, options: [{ id: 'help', label: '금속판에 음(−)극' }, { id: 'stop', label: '금속판에 양(+)극' }] },
      { id: 'evenL', label: '필터를 바꿀 때 같게 맞추는 것', kind: 'choice', value: 'photons', advanced: true, when: isTube, options: [{ id: 'photons', label: '광자의 수' }, { id: 'energy', label: '빛에너지' }] },
      { id: 'lamp', label: '등의 종류', kind: 'choice', value: 'phone', when: isCell, options: [...Object.entries(LAMPS).map(([id, { name }]) => ({ id, label: name })), { id: 'tune', label: '파장을 정하는 등', advanced: true }] },
      { id: 'nm', label: '빛의 파장', kind: 'slider', min: 300, max: 1200, step: 10, value: 700, unit: ' nm', advanced: true, when: isTuned },
      { id: 'on', label: '켠 등의 수', kind: 'choice', value: '1', when: isCell, options: ['0', '1', '2', '3'].map((id) => ({ id, label: `${id}개` })) },
      { id: 'evenK', label: '등을 바꿀 때 같게 맞추는 것', kind: 'choice', value: 'photons', advanced: true, when: isCell, options: [{ id: 'photons', label: '광자의 수' }, { id: 'energy', label: '빛에너지' }] },
    ],
    graph: [{ id: 'currentG', label: '광전류–전압', kind: 'graph', picture: 'currentG', tall: true, when: isTube },
      { id: 'energyG', label: '운동 에너지–진동수', kind: 'graph', picture: 'energyG', tall: true, when: isTube },
      { id: 'lampsG', label: '전류–등의 수', kind: 'graph', picture: 'lampsG', tall: true, when: isThree },
      { id: 'waveG', label: '전류–파장', kind: 'graph', picture: 'waveG', tall: true, advanced: true, when: isTuned }],
    time: [{ id: 'reset', label: '처음으로', kind: 'action' }, { id: 'slow', label: '느리게', kind: 'toggle' }, { id: 'step', label: '한 단계씩', kind: 'action' }],
    layers: [
      { id: 'grains', label: '광자와 광전자(모형)', kind: 'toggle', value: true, when: isTube },
      { id: 'levels', label: '에너지 그림', kind: 'toggle', value: true, when: isTube },
      { id: 'force', label: '전기력 화살표', kind: 'toggle', value: true, when: isTube },
      { id: 'pairs', label: '광자, 전자와 양공(모형)', kind: 'toggle', value: true, when: isCell },
      { id: 'bands', label: '에너지띠 그림', kind: 'toggle', value: false, when: isCell },
      { id: 'flow', label: '전류 화살표', kind: 'toggle', value: false },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      asked('powerQ', '예측: 빛을 세게 하면 정지 전압은', isTube, [['up', '커진다'], ['same', '그대로이다'], ['down', '작아진다']]),
      { id: 'sweep', label: '정지 전압 찾기', kind: 'action', when: isTube },
      { id: 'log1', label: '기록 표', kind: 'table', wide: true, rows: 10, when: isTube, text: '"정지 전압 찾기"를 누르면 한 줄씩 적습니다. 광전류의 최댓값은 금속판에 음(−)극을 연결하고 4 V를 걸어 잰 값입니다.',
        columns: [{ label: '금속판' }, { label: '진동수', unit: '×10¹⁴ Hz' }, { label: '빛의 세기', unit: '배' }, { label: '맞춘 것', advanced: true }, { label: '광전류의 최댓값', unit: 'nA', result: true }, { label: '정지 전압', unit: 'V', result: true }, { label: '최대 운동 에너지', unit: 'eV', result: true }] },
      { id: 'think1', label: '생각해 볼 것', kind: 'note', when: isTube,
        text: '① 빛의 세기를 1배에서 3배로 바꾸면 광전류의 최댓값은 어떻게 되나요?<br>② 정지 전압을 걸어 광전류가 0이 되었을 때, 금속판에서는 광전자가 나오고 있나요?<br>③ 헤르츠의 실험에서 금속 전극에 자외선을 비추었을 때 방전이 더 쉽게 일어난 까닭은 무엇인가요?' },
      { id: 'think1a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isTube,
        text: '① "운동 에너지–진동수" 그래프에서 세슘과 나트륨의 직선이 나란한 까닭은 무엇인가요?<br>② "필터를 바꿀 때 같게 맞추는 것"을 "빛에너지"로 하면, 진동수가 큰 빛일수록 광전류의 최댓값이 작아지는 까닭은 무엇인가요?' },
      { id: 'rec2', label: '지금 값 기록', kind: 'action', when: isThree },
      { id: 'log2', label: '기록 표', kind: 'table', wide: true, rows: 4, when: isThree, text: '등의 종류와 켠 등의 수를 고르고 "지금 값 기록"을 누르면 그 칸에 전류(mA)를 적습니다.',
        columns: [{ label: '켠 등의 수', unit: '개', result: true }, ...Object.values(LAMPS).map(({ name }) => ({ label: name, unit: 'mA', result: true }))] },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: isCell,
        text: '① 빛을 받은 전자는 "광전 효과 실험"의 금속판과 태양 전지에서 각각 어디로 이동하나요?<br>② 켠 등의 수를 늘리면 전류는 어떻게 되나요?<br>③ 자동문의 센서에 비추던 적외선을 사람이 가리면, 센서에 흐르는 전류는 어떻게 되나요?' },
      { id: 'think2a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isCell,
        text: '① "파장을 정하는 등"의 파장이 1110 nm보다 길면 전류가 흐르지 않는 까닭은 무엇인가요?<br>② 자외선등은 광자 1개의 에너지가 가장 큰데도 전류가 가장 작은 까닭은 무엇인가요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5; g.font = '52px Georgia, serif'; g.fillText('광전 효과', 60, 90);
    g.beginPath(); g.moveTo(120, 330); g.lineTo(480, 330); g.moveTo(160, 360); g.lineTo(160, 150); g.moveTo(250, 330); g.lineTo(450, 180); g.stroke();
    g.font = 'italic 60px Georgia, serif'; g.fillText('E = hf', 600, 260);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;
    let moved = true, time = 0;
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, layOut, cameraMoved } = S;
    const vals = () => ctx.values, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V3(0, 1, 0);
    const plain = (color, more = {}) => new T.MeshBasicMaterial({ color, toneMapped: false, ...more });
    const clear = (color, opacity) => plain(color, { transparent: true, opacity, depthWrite: false, side: T.DoubleSide });
    const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;
    const INK = { electron: 0x2f6fd6, hole: 0xc9483b, force: 0x8fe08a, flow: 0xffc857, n: 0x86b6e6, p: 0xe9a6b4 };
    const M = { steel: mat(0x8f96a8, { roughness: 0.5 }), dark: mat(0x3a4057), black: mat(0x1b1d24), panel: plain(0x232a3d), white: mat(0xf6f3ee), red: mat(0xc9483b), cable: mat(0x2b2d36), cableRed: mat(0xa8392f), tray: mat(0xd9c4a0) };
    const glass = new T.MeshStandardMaterial({ color: 0xcfe6f5, transparent: true, opacity: 0.16, roughness: 0.1, depthWrite: false, side: T.DoubleSide });
    const L = {}; for (const id of ['metal', 'far', 'lamp', 'force', 'flow', 'levels', 'electron', 'photon', 'posts', 'tray', 'kinds', 'sun', 'lamps', 'dmm', 'cut', 'glass', 'n', 'p', 'bands']) L[id] = labelOf(false, 0.06);
    L.list = labelOf(true, 0); L.list.keep = true; L.tray.shift0 = L.kinds.shift0 = -0.04; L.tip = labelOf(false, 0.1);
    const rig = { tube: new T.Group(), cell: new T.Group() }; world.add(rig.tube, rig.cell);

    // ---------- pieces ----------
    const cable = (parent, pts, ink, r = 0.045) => add(parent, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => V3(...p)), false, 'centripetal'), 40, r, 8), ink, 0, 0, 0);
    const lay = (mesh, a, b) => { const d = b.clone().sub(a), long = d.length(); mesh.position.copy(a).addScaledVector(d, 0.5); mesh.scale.y = long; mesh.quaternion.setFromUnitVectors(UP, d.divideScalar(long)); return mesh; };
    // many small things of one kind, each put somewhere (and turned) every time the picture is drawn
    function swarm(parent, geometry, ink, most) {
      const mesh = new T.InstancedMesh(geometry, ink, most), m = new T.Matrix4(), q = new T.Quaternion(), one = V3(1, 1, 1); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); parent.add(mesh); let n = 0;
      return { mesh, ink, start() { n = 0; }, put(at, turn = null, size = 1) { if (n < most) mesh.setMatrixAt(n++, m.compose(at, turn || q.identity(), one.setScalar(size))); }, end() { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; } };
    }
    // a photon: a bright head and a tail behind it, its head at its place, flying along +y until turned
    const photonShape = (() => { const g = new T.ConeGeometry(0.07, 0.42, 10).rotateX(Math.PI).translate(0, -0.21, 0).toNonIndexed(), h = new T.SphereGeometry(0.07, 12, 8).toNonIndexed(), out = new T.BufferGeometry(); for (const id of ['position', 'normal']) { const a = g.attributes[id].array, b = h.attributes[id].array, all = new Float32Array(a.length + b.length); all.set(a); all.set(b, a.length); out.setAttribute(id, new T.BufferAttribute(all, 3)); } return out; })();
    // an electron and a hole: round signs that face the eye (a colour alone would be taken for that of the light)
    const signShape = new T.PlaneGeometry(0.3, 0.3), signOf = (fill, mark) => plain(0xffffff, { transparent: true, depthWrite: false, map: kit.canvasTexture(96, 96, (p) => { p.fillStyle = '#ffffff'; p.beginPath(); p.arc(48, 48, 46, 0, TAU); p.fill(); p.fillStyle = fill; p.beginPath(); p.arc(48, 48, 38, 0, TAU); p.fill(); p.fillStyle = '#ffffff'; p.fillRect(26, 42, 44, 12); if (mark === '+') p.fillRect(42, 26, 12, 44); }) });
    const electronInk = signOf(hex(INK.electron), '−'), holeInk = signOf(hex(INK.hole), '+');
    // a face with writing on it (drawn again only when the writing changes)
    function face(parent, w, h, x, y, z, px = 512) {
      const tex = kit.canvasTexture(px, Math.round(px * h / w), () => {}), pen = tex.image.getContext('2d'), mesh = add(parent, new T.PlaneGeometry(w, h), plain(0xffffff, { map: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), x, y, z, false, false); let was = null;
      return { mesh, paint(key, work) { if (key === was) return; was = key; pen.setTransform(1, 0, 0, 1, 0, 0); work(pen, tex.image.width, tex.image.height); tex.needsUpdate = true; } };
    }
    const readOut = (title, value) => (p, w, h) => { p.fillStyle = '#1c2026'; p.fillRect(0, 0, w, h); p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillStyle = '#e8e4d8'; p.font = `600 ${Math.round(h * 0.25)}px "Noto Serif KR", serif`; p.fillText(title, w / 2, h * 0.24); p.fillStyle = '#ffd38a'; let size = Math.round(h * 0.46); p.font = `700 ${size}px Georgia, serif`; const wide = p.measureText(value).width; if (wide > w * 0.92) { size = Math.floor(size * w * 0.92 / wide); p.font = `700 ${size}px Georgia, serif`; } p.fillText(value, w / 2, h * 0.68); };

    // ====================================== the phototube and its circuit ======================================
    const AY = 3.3, XM = -GAP / 2, XF = GAP / 2, SPOTAT = V3(XM, AY, 0), BEAM = V3(5, 1.9, 2.6).normalize(), FAR = 5, HOLDER = SPOTAT.clone().addScaledVector(BEAM, FAR);
    const metalInk = new T.MeshStandardMaterial({ color: METALS.cs.tint, roughness: 0.45, metalness: 0.15 }), filterInk = clear(FILTERS.blue.ink, 0.75), beamInk = clear(FILTERS.blue.ink, 0.13), dashInk = plain(FILTERS.uv.ink, { transparent: true, opacity: 0.8 });
    {
      const g = rig.tube, across = (geometry) => geometry.rotateZ(Math.PI / 2);
      add(g, across(new T.CylinderGeometry(1.88, 1.88, 5, 48, 1, true)), glass, 0, AY, 0, false, false).renderOrder = 4;
      for (const side of [1, -1]) {
        add(g, across(new T.CircleGeometry(1.88, 48).rotateX(-Math.PI / 2).toNonIndexed()), glass, side * 2.5, AY, 0, false, false).renderOrder = 4; add(g, new T.TorusGeometry(1.88, 0.045, 10, 56).rotateY(Math.PI / 2), M.steel, side * 2.5, AY, 0);
        add(g, across(cyl(0.07, 0.07, 1.3, 12)), M.steel, side * 2.25, AY, 0); add(g, across(cyl(0.2, 0.2, 0.24, 20)), M.dark, side * 2.6, AY, 0); add(g, new T.SphereGeometry(0.13, 16, 12), M.steel, side * 2.95, AY, 0);
        add(g, cyl(0.09, 0.09, AY - 1.88, 12), M.steel, side * 1.9, (AY - 1.88) / 2, 0); add(g, box(0.7, 0.14, 1.6), M.dark, side * 1.9, 0.07, 0);
      }
      add(g, across(cyl(PLATE, PLATE, 0.1, 56)), metalInk, XM - 0.05, AY, 0); add(g, across(cyl(PLATE, PLATE, 0.1, 56)), M.steel, XF + 0.05, AY, 0);
      // the lamp, with the slot for a filter before it
      const lamp = new T.Group(); g.add(lamp); lamp.position.copy(HOLDER); lamp.quaternion.setFromUnitVectors(UP, BEAM);
      add(lamp, cyl(0.62, 0.62, 1.5, 32), M.dark, 0, 1.05, 0); add(lamp, cyl(0.5, 0.62, 0.2, 32), M.steel, 0, 1.9, 0); add(lamp, kit.ringGeometry(0.5, 0.68, 0.16), M.steel, 0, 0.1, 0); add(lamp, cyl(0.5, 0.5, 0.05, 32), filterInk, 0, 0.04, 0, false, false); add(lamp, new T.CircleGeometry(0.5, 32).rotateX(Math.PI / 2), plain(0xffffff), 0, 0.28, 0, false, false);
      const base = HOLDER.clone().addScaledVector(BEAM, 1.05); add(g, cyl(0.07, 0.07, base.y - 0.5, 12), M.steel, base.x, (base.y - 0.5) / 2, base.z); add(g, cyl(0.5, 0.55, 0.14, 28), M.dark, base.x, 0.07, base.z);
      rig.beam = lay(add(g, cyl(SPOT, SPOT, 1, 32), beamInk, 0, 0, 0, false, false), SPOTAT, HOLDER); rig.beam.renderOrder = 3;
      rig.dashes = new T.Group(); g.add(rig.dashes); const ring = [0, 1, 2, 3].map((k) => V3(0, Math.cos(k / 4 * TAU) * SPOT, Math.sin(k / 4 * TAU) * SPOT)); for (const r of ring) for (let s = 0.1; s < FAR - 0.2; s += 0.4) lay(add(rig.dashes, cyl(0.02, 0.02, 1, 6), dashInk, 0, 0, 0, false, false), SPOTAT.clone().add(r).addScaledVector(BEAM, s), SPOTAT.clone().add(r).addScaledVector(BEAM, s + 0.22));
    }
    // the supply (its display is the voltmeter too), the ammeter and the wires
    const SUP = V3(-1.75, 0, 1.75), AMP = V3(1.55, 0, 1.75), POST = 0.95, BOX = 1.4, signs = {};
    {
      const g = rig.tube; add(g, kit.roundedBox(2.7, BOX, 1, 0.08), M.dark, SUP.x, BOX / 2, SUP.z); add(g, kit.roundedBox(1.9, BOX, 1, 0.08), M.dark, AMP.x, BOX / 2, AMP.z);
      signs.volt = face(g, 1.5, 0.72, SUP.x - 0.42, 0.9, SUP.z + 0.6); signs.amp = face(g, 1.6, 0.72, AMP.x, 0.9, AMP.z + 0.6);
      const knob = rig.knob = new T.Group(); g.add(knob); knob.position.set(SUP.x + 0.9, 0.88, SUP.z + 0.56); add(knob, cyl(0.28, 0.3, 0.2, 28).rotateX(Math.PI / 2), M.steel, 0, 0, 0.1); add(knob, box(0.06, 0.24, 0.04), M.red, 0, 0.14, 0.21, false);
      for (const side of ['left', 'right']) { const x = SUP.x + (side === 'left' ? -POST : POST), ink = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }); add(g, cyl(0.12, 0.12, 0.24, 16), ink, x, BOX + 0.14, SUP.z); signs[side] = { ink, face: face(g, 0.4, 0.4, x, BOX + 0.24, SUP.z + 0.14, 96) }; }
      for (const side of [-0.6, 0.6]) add(g, cyl(0.1, 0.1, 0.22, 14), M.steel, AMP.x + side, BOX + 0.13, AMP.z);
      rig.wires = [[[-2.95, AY, 0], [-3.7, 2.8, 0.5], [-3.6, 2, 1.4], [-2.95, 1.78, 1.75], [SUP.x - POST, BOX + 0.2, SUP.z]], [[SUP.x + POST, BOX + 0.2, SUP.z], [-0.35, 1.84, 1.75], [0.45, 1.82, 1.75], [AMP.x - 0.6, BOX + 0.2, AMP.z]], [[AMP.x + 0.6, BOX + 0.2, AMP.z], [2.8, 1.8, 1.6], [3.4, 2.1, 1], [3.5, 2.9, 0.4], [2.95, AY, 0]]];
      rig.wires.forEach((pts, k) => cable(g, pts, k ? M.cableRed : M.cable));
    }
    // the tray: six filters and four plates, without the two in use
    const spares = {};
    {
      const g = rig.tray = new T.Group(); rig.tube.add(g); const row = [...Object.keys(FILTERS), ...Object.keys(METALS)], STEP = 0.84, WIDE = STEP * 10 + 0.5, at = (k) => -WIDE / 2 + 0.45 + k * STEP + (k > 5 ? 0.25 : 0);
      add(g, box(WIDE, 0.16, 0.5), M.tray, 0, 0.08, 0); const text = face(g, WIDE, 0.34, 0, 0.17, 0.42, 1680); text.mesh.rotation.x = -1.0; text.mesh.position.set(0, 0.16, 0.4);
      const write = () => text.paint('names', (p, w, h) => { p.fillStyle = '#3b3326'; p.fillRect(0, 0, w, h); p.fillStyle = '#f3eedf'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = '700 46px "Noto Serif KR", serif'; row.forEach((id, k) => p.fillText((FILTERS[id] || METALS[id]).name, (at(k) / WIDE + 0.5) * w, h / 2)); }); write(); document.fonts?.load('700 46px "Noto Serif KR"', '자외선나트륨').then(() => { text.paint('', () => {}); write(); moved = true; });
      row.forEach((id, k) => { const one = spares[id] = new T.Group(); g.add(one); one.position.set(at(k), 0.34, 0.05); one.rotation.x = -0.95; one.userData.home = { at: one.position.clone(), turn: one.quaternion.clone() }; if (FILTERS[id]) { add(one, new T.TorusGeometry(0.32, 0.04, 10, 32), M.black, 0, 0, 0); add(one, new T.CircleGeometry(0.31, 32), clear(FILTERS[id].ink, 0.85), 0, 0, 0, false, false); } else add(one, cyl(0.34, 0.34, 0.06, 32).rotateX(Math.PI / 2), mat(METALS[id].tint, { roughness: 0.45, metalness: 0.15 }), 0, 0, 0); });
    }
    const XX = V3(1, 0, 0), ZZ = V3(0, 0, 1), goldInk = plain(0xffd38a, { transparent: true, opacity: 0.95 });
    // the two places a piece goes to: where, how it stands there, how much larger than in the tray, how near is near enough; a gold ring round each
    const SEATS = { light: { at: HOLDER.clone().addScaledVector(BEAM, -0.08), turn: new T.Quaternion().setFromUnitVectors(ZZ, BEAM), grow: 0.5 / 0.32, near: 1.1, ring: 0.78 }, metal: { at: V3(XM + 0.06, AY, 0), turn: new T.Quaternion().setFromUnitVectors(ZZ, XX), grow: PLATE / 0.34, near: 1.5, ring: 1.62 } };
    for (const seat of Object.values(SEATS)) { seat.mark = add(rig.tube, new T.TorusGeometry(seat.ring, 0.05, 10, 56), goldInk, 0, 0, 0, false, false); seat.mark.position.copy(seat.at); seat.mark.quaternion.copy(seat.turn); seat.mark.visible = false; seat.mark.renderOrder = 5; }
    const forceArrow = kit.arrow(INK.force, 0.05), flowArrows = [0, 1, 2].map(() => kit.arrow(INK.flow, 0.05)); rig.tube.add(forceArrow, ...flowArrows.slice(0, 2)); rig.cell.add(flowArrows[2]);
    const photons = swarm(rig.tube, photonShape, plain(0xffffff), 60), electrons = swarm(rig.tube, signShape, electronInk, 160);

    // ---------- the picture of the energies: its left part in the metal, the rest between the plates (drawn to the width of the tube) ----------
    const levels = { group: new T.Group(), W: 6.4, H: 3 }; rig.tube.add(levels.group); add(levels.group, box(levels.W + 0.16, levels.H + 0.16, 0.08), M.dark, 0, 0, -0.06); levels.face = face(levels.group, levels.W, levels.H, 0, 0, 0, 960); levels.posts = [5.4, 9.4].map((x) => add(rig.tube, cyl(0.06, 0.06, AY - 0.9, 10), M.steel, x, (AY - 0.9) / 2, -2.1)); rig.back = add(rig.tube, box(1, 1, 0.08), M.panel, 0, 0, -2.16, true);
    function paintLevels(v) {
      return (p, w, h) => {
        const ePhoton = photonOf(FILTERS[v.light].f), work = METALS[v.metal].work, most = fastest(v.light, v.metal), volt = voltOf(v), reach = Math.max(work + 0.35, Math.max(most, 0) + 0.35, Math.abs(volt) + 0.1) > 3.3 ? 5 : 3.3;
        const X = (x) => (x / levels.W + 0.5) * w, Y = (e) => h / 2 - e / reach * h / 2, ink = hex(FILTERS[v.light].ink), xm = X(XM), xf = X(XF), slope = (q) => -volt * q;   // (q: 0 at the metal, 1 at the other plate)
        p.fillStyle = '#1b1f2b'; p.fillRect(0, 0, w, h); p.lineCap = 'round'; p.lineJoin = 'round';
        p.fillStyle = '#4a5065'; p.fillRect(0, Y(-work), xm, h - Y(-work)); p.strokeStyle = '#c9cede'; p.lineWidth = 5; p.beginPath(); p.moveTo(0, Y(-work)); p.lineTo(xm, Y(-work)); p.lineTo(xm, Y(0)); p.stroke();
        p.strokeStyle = 'rgba(243, 238, 223, 0.35)'; p.lineWidth = 2; p.setLineDash([8, 10]); p.beginPath(); p.moveTo(0, Y(0)); p.lineTo(xm, Y(0)); p.stroke(); p.setLineDash([]);
        if (most > 0) { const end = volt < 0 ? Math.min(1, most / -volt) : 1, xe = xm + (xf - xm) * end; p.fillStyle = 'rgba(90, 162, 255, 0.28)'; p.beginPath(); p.moveTo(xm, Y(most)); p.lineTo(xe, Y(most)); p.lineTo(xe, Y(slope(end))); p.lineTo(xm, Y(0)); p.fill(); p.strokeStyle = '#7db6ff'; p.lineWidth = 5; p.beginPath(); p.moveTo(xm, Y(most)); p.lineTo(xe, Y(most)); p.stroke(); }
        p.strokeStyle = '#f3eedf'; p.lineWidth = 5; p.beginPath(); p.moveTo(xm, Y(0)); p.lineTo(xf, Y(slope(1))); p.stroke(); p.fillStyle = '#59617a'; p.fillRect(xf, 0, w - xf, h); p.fillStyle = '#8f96a8'; p.fillRect(xf, 0, 10, h);
        const arrow = (x, from, to, color) => { const d = Math.sign(to - from), head = Math.min(26, Math.abs(Y(to) - Y(from)) * 0.6); p.strokeStyle = p.fillStyle = color; p.lineWidth = 8; p.beginPath(); p.moveTo(x, Y(from)); p.lineTo(x, Y(to) + d * head * 0.8); p.stroke(); p.beginPath(); p.moveTo(x, Y(to)); p.lineTo(x - head * 0.6, Y(to) + d * head); p.lineTo(x + head * 0.6, Y(to) + d * head); p.fill(); };
        p.font = '700 54px Georgia, serif'; p.textBaseline = 'middle'; p.textAlign = 'right';
        arrow(X(-2.05), -work, ePhoton - work, ink); p.fillStyle = ink; p.fillText(fix(ePhoton, 2), X(-2.2), Y(ePhoton / 2 - work));
        if (most > 0) { p.fillStyle = '#9cc8ff'; p.textAlign = 'left'; p.fillText(fix(most, 2), xm + 14, Y(most) + (Y(most) < 70 ? 38 : -34)); }
      };
    }

    // ====================================== the solar cell ======================================
    const SUN = V3(-2.1, 0, 1.1), TILT = 0.4, LAMPY = 4.1, lampSets = {}, seats = [-1.15, 0, 1.15].map((x) => V3(SUN.x + x, LAMPY, SUN.z + 0.1)), cones = [], coneInk = clear(0xfff2c0, 0.13), SHELF = V3(SUN.x, 0, 3.5), KINDS = { phone: -1.25, ir: 0.3, uv: 1.5 }, lampSpares = {}, lit = [true, false, false];   // (lit: which of the three shine; how many is the value 'on')
    {
      const g = rig.cell, sheet = new T.Group(); g.add(sheet); sheet.position.set(SUN.x, 0.95, SUN.z); sheet.rotation.x = TILT; add(sheet, box(3.4, 0.14, 2.5), M.dark, 0, 0, 0); for (let k = 0; k < 6; k++) { const x = (k % 3 - 1) * 1.08, z = (Math.floor(k / 3) - 0.5) * 1.14; add(sheet, box(1.02, 0.03, 1.08), mat(0x1e3566, { roughness: 0.35 }), x, 0.08, z, false); for (const d of [-0.3, 0, 0.3]) add(sheet, box(0.98, 0.012, 0.02), mat(0xbfc7d6), x, 0.1, z + d, false, false); add(sheet, box(0.035, 0.014, 1.04), mat(0xbfc7d6), x, 0.1, z, false, false); }
      for (const x of [-1.4, 1.4]) add(g, box(0.16, 1.2, 0.16), M.steel, SUN.x + x, 0.6, SUN.z - 0.9); add(g, box(3.2, 0.1, 2.1), M.steel, SUN.x, 0.05, SUN.z);
      for (const x of [-2.1, 2.1]) { add(g, cyl(0.07, 0.07, LAMPY + 0.5, 12), M.steel, SUN.x + x, (LAMPY + 0.5) / 2, SUN.z - 0.7); add(g, box(0.5, 0.12, 0.9), M.dark, SUN.x + x, 0.06, SUN.z - 0.7); } add(g, cyl(0.07, 0.07, 4.2, 12).rotateZ(Math.PI / 2), M.steel, SUN.x, LAMPY + 0.5, SUN.z - 0.7);
      const lampOf = (one, id, ink) => {
        if (id === 'phone') { add(one, kit.roundedBox(0.78, 1.5, 0.1, 0.1).rotateX(Math.PI / 2), M.black, 0, 0.1, 0); add(one, cyl(0.2, 0.2, 0.05, 20), M.dark, 0.14, 0.02, -0.5); }
        if (id === 'ir') { add(one, box(0.8, 0.34, 0.8), M.black, 0, 0.15, 0); }
        if (id === 'uv') { add(one, cyl(0.3, 0.4, 0.5, 28), mat(0x5b4a86), 0, 0.25, 0); add(one, cyl(0.2, 0.2, 0.6, 20), mat(0x5b4a86), 0, 0.75, 0); }
        if (id === 'tune') { add(one, cyl(0.34, 0.34, 0.5, 28), M.dark, 0, 0.25, 0); add(one, cyl(0.36, 0.36, 0.1, 28), M.steel, 0, 0.05, 0); }
        const bulbs = id === 'ir' ? [-0.2, 0, 0.2].flatMap((x) => [-0.2, 0, 0.2].map((z) => [x, z, 0.07])) : id === 'uv' ? [[0, 0, 0.3]] : id === 'tune' ? [[0, 0, 0.24]] : [[0, 0, 0.12]]; for (const [x, z, r] of bulbs) add(one, cyl(r, r, 0.04, 18), ink, x, id === 'phone' ? 0.03 : -0.02, z, false, false);
      };
      for (const id of [...Object.keys(LAMPS), 'tune']) lampSets[id] = seats.map((seat) => { const one = new T.Group(), ink = plain(0x333844); g.add(one); one.position.copy(seat); add(one, box(0.08, 0.08, 0.9), M.steel, 0, 0.3, -0.35); lampOf(one, id, ink); return { one, ink }; });
      // the tray: a lamp of each kind, without the kind in use, turned so that the side that shines is seen
      const shelf = new T.Group(), WIDE = 4.4; g.add(shelf); shelf.position.copy(SHELF); add(shelf, box(WIDE, 0.16, 0.5), M.tray, 0, 0.08, 0); const text = face(shelf, WIDE, 0.34, 0, 0.16, 0.4, 830); text.mesh.rotation.x = -1.0;
      const write = () => text.paint('names', (p, w, h) => { p.fillStyle = '#3b3326'; p.fillRect(0, 0, w, h); p.fillStyle = '#f3eedf'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = '700 46px "Noto Serif KR", serif'; for (const [id, x] of Object.entries(KINDS)) p.fillText(LAMPS[id].name, (x / WIDE + 0.5) * w, h / 2); }); write(); document.fonts?.load('700 46px "Noto Serif KR"', '스마트폰적외선등').then(() => { text.paint('', () => {}); write(); moved = true; });
      for (const [id, x] of Object.entries(KINDS)) { const one = lampSpares[id] = new T.Group(); shelf.add(one); one.position.set(x, 0.5, 0); one.rotation.x = -2.1; one.scale.setScalar(0.62); lampOf(one, id, plain(0x9aa3b5)); }
      for (const seat of seats) { const cone = lay(add(g, new T.CylinderGeometry(0.16, 1.05, 1, 32, 1, true), coneInk, 0, 0, 0, false, false), V3(SUN.x, 1.1, SUN.z), seat); cone.renderOrder = 3; cones.push(cone); }
      const dmm = V3(1.5, 0, 2), body = mat(0xe0a636); add(g, kit.roundedBox(1.6, 2.3, 0.5, 0.14), body, dmm.x, 1.2, dmm.z); signs.dmm = face(g, 1.3, 0.72, dmm.x, 1.78, dmm.z + 0.34); add(g, cyl(0.36, 0.36, 0.12, 32).rotateX(Math.PI / 2), M.dark, dmm.x, 0.95, dmm.z + 0.34); add(g, box(0.07, 0.5, 0.04), M.white, dmm.x, 0.95, dmm.z + 0.42, false); for (const [x, ink] of [[-0.35, M.black], [0.35, M.red]]) add(g, cyl(0.1, 0.1, 0.1, 16).rotateX(Math.PI / 2), ink, dmm.x + x, 0.32, dmm.z + 0.34);
      cable(g, [[SUN.x + 1.7, 0.85, SUN.z + 0.2], [0, 0.4, 2.2], [0.6, 0.12, 3.1], [dmm.x + 0.35, 0.16, 3.1], [dmm.x + 0.35, 0.32, dmm.z + 0.4]], M.cableRed); cable(g, [[SUN.x + 1.7, 0.7, SUN.z + 0.6], [-0.1, 0.25, 2.6], [0.5, 0.1, 3.3], [dmm.x - 0.35, 0.14, 3.1], [dmm.x - 0.35, 0.32, dmm.z + 0.4]], M.cable);
    }
    const sunPhotons = swarm(rig.cell, photonShape, plain(0xffffff), 120);
    // the cross-section, enlarged: n above, p below, the electrodes, and the wire outside with the meter in it (its own lengths; put and scaled as a whole)
    const CUT = { W: 4.4, n: 0.8, p: 1.7, D: 0.5, glass: 1.02, thick: 0.34 }, cut = new T.Group(); rig.cell.add(cut);
    const LOOP = (() => { const x = CUT.W / 2, r = x + 1.15, a = CUT.n + 0.12, b = -CUT.p - 0.12; return [V3(x - 0.2, a, 0), V3(r, a, 0), V3(r, b, 0), V3(x - 0.2, b, 0)]; })(), LOOPS = LOOP.slice(1).map((p, k) => p.distanceTo(LOOP[k])), ROUND = LOOPS.reduce((a, b) => a + b, 0);
    const onLoop = (s, out) => { for (let k = 0; k < 3; k++) { if (s <= LOOPS[k] || k === 2) return out.lerpVectors(LOOP[k], LOOP[k + 1], s / LOOPS[k]); s -= LOOPS[k]; } return out; };
    {
      add(cut, box(CUT.W + 3.6, CUT.n + CUT.p + 2, 0.08), M.panel, 0.1, (CUT.n - CUT.p) / 2 + 0.35, -CUT.D / 2 - 0.1, true); rig.cutPosts = [-2, 2].map((x) => add(rig.cell, cyl(0.06, 0.06, 1, 10), M.steel, x, 0, 0));
      add(cut, box(CUT.W, CUT.n, CUT.D), clear(INK.n, 0.42), 0, CUT.n / 2, 0, false, false).renderOrder = 1; add(cut, box(CUT.W, CUT.p, CUT.D), clear(INK.p, 0.4), 0, -CUT.p / 2, 0, false, false).renderOrder = 1; add(cut, box(CUT.W, 0.03, CUT.D + 0.02), M.white, 0, 0, 0, false, false);
      for (let k = 0; k < 6; k++) add(cut, box(0.26, 0.12, CUT.D), M.steel, (k - 2.5) * 0.8, CUT.n + 0.07, 0, false, false); add(cut, box(CUT.W, 0.04, 0.1), M.steel, 0, CUT.n + 0.14, -0.2, false, false); add(cut, box(CUT.W, 0.14, CUT.D), M.steel, 0, -CUT.p - 0.08, 0, false, false);
      for (let k = 0; k < 3; k++) lay(add(cut, cyl(0.035, 0.035, 1, 8), mat(0xd9dde6), 0, 0, 0, false, false), LOOP[k], LOOP[k + 1]); add(cut, cyl(0.42, 0.42, 0.1, 36).rotateX(Math.PI / 2), M.white, LOOP[1].x, -0.45, 0, false, false); const a = face(cut, 0.56, 0.56, LOOP[1].x, -0.45, 0.07, 96); a.paint('A', (p, w) => { p.fillStyle = '#f6f3ee'; p.fillRect(0, 0, w, w); p.fillStyle = '#23262f'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = '700 76px Georgia, serif'; p.fillText('A', w / 2, w / 2 + 4); });
    }
    add(cut, box(CUT.W, CUT.thick, CUT.D), clear(0xcfe6ee, 0.3), 0, CUT.glass + CUT.thick / 2, 0, false, false).renderOrder = 1;   // the glass in front
    const cutPhotons = swarm(cut, photonShape, sunPhotons.ink, 70), cutElectrons = swarm(cut, signShape, electronInk, 120), cutHoles = swarm(cut, signShape, holeInk, 90);
    const bands = { group: new T.Group(), W: 3.2, H: 3.2 }; rig.cell.add(bands.group); add(bands.group, box(bands.W + 0.16, bands.H + 0.16, 0.08), M.dark, 0, 0, -0.06); bands.face = face(bands.group, bands.W, bands.H, 0, 0, 0, 480); bands.post = add(rig.cell, cyl(0.06, 0.06, 1, 10), M.steel, 0, 0, 0);
    function paintBands(v) {   // silicon's two bands and the photon's energy beside the gap, to one scale; the electron comes down to the foot of the upper band
      return (p, w, h) => {
        const one = lampIn(v), e = energyOf(one.nm), per = h * Math.min(0.2, 0.7 / e), low = h * 0.8, high = low - BAND * per, ink = hex(one.ink); p.fillStyle = '#1b1f2b'; p.fillRect(0, 0, w, h); p.fillStyle = 'rgba(233, 166, 180, 0.5)'; p.fillRect(0, low, w, h - low); p.fillStyle = 'rgba(134, 182, 230, 0.35)'; p.fillRect(0, 0, w, high);
        p.textAlign = 'left'; p.textBaseline = 'middle'; p.fillStyle = '#f3eedf'; p.font = '700 36px "Noto Serif KR", serif'; p.fillText('전도띠', 16, 34); p.fillText('원자가 띠', 16, h - 34); p.font = '700 36px Georgia, serif'; p.fillText(`${fix(BAND, 2)} eV`, 16, (low + high) / 2);
        if (!Number(v.on)) return; const x = w * 0.43, x2 = w * 0.56, to = low - e * per, rest = high - 14;
        const arrow = (x, from, to, ink) => { const d = Math.sign(to - from); p.strokeStyle = p.fillStyle = ink; p.lineWidth = 7; p.beginPath(); p.moveTo(x, from); p.lineTo(x, to - 18 * d); p.stroke(); p.beginPath(); p.moveTo(x, to); p.lineTo(x - 13, to - 22 * d); p.lineTo(x + 13, to - 22 * d); p.fill(); };
        arrow(x, low, to, ink); p.textAlign = 'center'; p.fillText(`${fix(e, 2)} eV`, x + 8, Math.max(24, to - 24));
        if (e <= BAND) return;   // (it does not reach the upper band: nothing is lifted)
        if (rest - to > 40) arrow(x2, to, rest - 14, '#e8a15c'); p.fillStyle = '#f0b57a'; p.textAlign = 'left'; p.font = '700 32px "Noto Serif KR", serif'; p.fillText(`열 ${fix(e - BAND, 2)} eV`, x2 + 20, Math.min((to + high) / 2, high - 20));
        p.fillStyle = hex(INK.electron); p.beginPath(); p.arc(x2, rest, 13, 0, TAU); p.fill(); p.strokeStyle = hex(INK.hole); p.lineWidth = 6; p.beginPath(); p.arc(x, low + 2, 12, 0, TAU); p.stroke();
      };
    }

    // ====================================== where everything stands ======================================
    function place() {
      const v = vals(), up = tall(), low = S.squat(); rig.tube.visible = isTube(v); rig.cell.visible = isCell(v);
      rig.tray.position.set(fromTop() ? -1.6 : 0, 0, 3.35);   // (seen from above the lamp would hide its right end)
      levels.group.visible = v.levels; levels.group.position.set(low ? 7.4 : 0, low ? AY + 0.55 : AY + 1.88 + 0.35 + levels.H / 2, -2); levels.posts.forEach((one) => { one.visible = low && v.levels; }); const high = AY + 2.05 + (v.levels && !low ? levels.H + 0.35 : 0); rig.back.scale.set(7, high, 1); rig.back.position.y = high / 2;
      const small = up && v.bands ? 0.72 : up ? 0.95 : 1; cut.scale.setScalar(small); cut.position.set(up ? (v.bands ? -1.5 : 0) : 3.6, up ? 6.7 : 2.75, -1.6);
      rig.cutPosts.forEach((one, k) => { const low = cut.position.y - small * (CUT.p + 0.45); one.scale.y = low; one.position.set(cut.position.x + small * (0.55 + (k ? 2 : -2)), low / 2, -1.9); });
      bands.group.visible = bands.post.visible = v.bands; const bs = up ? 0.86 : 0.95; bands.group.scale.setScalar(bs); bands.group.position.set(up ? 2.95 : low ? 9.3 : 3.7, up ? 6.45 : low ? 3 : 6.95, up ? -1.9 : -2.1); bands.post.scale.y = bands.group.position.y - 1.5; bands.post.position.set(bands.group.position.x, bands.post.scale.y / 2, bands.group.position.z - 0.15);
      const shine = lampIn(v), on = Number(v.on), count = () => lit.filter(Boolean).length; while (count() < on) lit[lit.indexOf(false)] = true; while (count() > on) lit[lit.lastIndexOf(true)] = false;   // (chosen in the menu: from the left)
      for (const [id, set] of Object.entries(lampSets)) { if (lampSpares[id]) lampSpares[id].visible = id !== v.lamp; set.forEach(({ one, ink }, k) => { one.visible = id === v.lamp; ink.color.set(lit[k] && id === v.lamp ? shine.ink : 0x333844); }); } cones.forEach((one, k) => { one.visible = lit[k]; }); coneInk.color.set(shine.ink); coneInk.opacity = shine.unseen ? 0.07 : 0.16; sunPhotons.ink.color.set(shine.ink);
      const light = FILTERS[v.light]; metalInk.color.set(METALS[v.metal].tint); filterInk.color.set(light.ink); beamInk.color.set(light.ink); beamInk.opacity = light.unseen ? 0.05 : 0.06 + 0.05 * Number(v.power); rig.dashes.visible = Boolean(light.unseen); photons.ink.color.set(light.ink); for (const [id, one] of Object.entries(spares)) one.visible = id !== v.light && id !== v.metal;
    }
    function sight() {   // the points the picture must hold
      const v = vals(), up = tall(), low = S.squat(), top = fromTop(); if (isTube(v)) return [V3(top ? -6.05 : -4.45, 0, 3.7), V3(top ? 2.9 : 4.45, 0, 3.7), V3(4.2, AY + 2.4, 2.4), ...(v.levels && !top && low ? [V3(-2.6, AY + 2.3, 0), V3(10.7, AY + 2.2, -2)] : v.levels && !top ? [V3(-3.5, AY + 5.5, -2), V3(3.5, AY + 5.5, -2)] : top ? [V3(-3, AY + 0.5, -1.9), V3(3, AY + 0.5, -1.9), V3(5.8, AY + 2, 3.4)] : [V3(-2.6, AY + 2, 0), V3(2.6, AY + 2, 0)])];
      return up ? [V3(-4.3, 0, 3.9), V3(3.9, 0, 3.2), V3(-4, 8.5, -1.6), V3(3.9, 8.5, -1.6)] : [V3(-4.5, 0, 3.9), V3(v.bands && low ? 10.6 : 6.8, 0, 0), V3(-4.3, 5.2, 0.4), V3(6.6, v.bands && !low ? 8.9 : 5.2, -1.6)];
    }
    const fromTop = () => ctx.view.kind === 'fixed' && ctx.view.dir === 'top', FROM = () => (tall() ? [0.26, 1.3] : [0.3, 1.3]);
    function frame(turn) {   // the camera is drawn back or up until the arrangement just fills the clear part of the screen (as Q-09, Q-10)
      const up = tall(), c = view.renderer.domElement, H = c.clientHeight || innerHeight, fixed = ctx.view.kind === 'fixed', [theta, phi] = fixed ? view.FIXED[ctx.view.dir] : FROM(), pts = sight(), ky = S.upward(), kx = S.across(), low = H < 500;
      const top = 1 - 2 * (up ? 162 : low ? 72 : 100) / H, foot = -1 + 2 * (up ? (isTube(vals()) ? (ctx.advanced ? 281 : 240) : ctx.advanced ? 246 : 208) + (c.clientWidth > 600 ? 65 : 0) : low ? (isTube(vals()) ? 108 : 92) : isTube(vals()) ? 150 : 122) / H, left = up ? -0.97 : isCell(vals()) && S.squat() ? (vals().bands ? -0.52 : -0.66) : isTube(vals()) ? (low ? -0.66 : -0.82) : low ? -0.82 : vals().bands ? -0.9 : -0.62, right = up ? 0.97 : 0.92;
      const away = V3(Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta)), side = V3(Math.cos(theta), 0, -Math.sin(theta)), rise = away.clone().cross(side), at = pts.reduce((sum, p) => sum.add(p), V3()).divideScalar(pts.length), d = V3(); let r = 24;
      for (let n = 0; n < 40; n++) {
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { d.copy(p).sub(at); const deep = Math.max(1, r - d.dot(away)), x = d.dot(side) / deep / kx, y = d.dot(rise) / deep / ky; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        at.addScaledVector(side, ((x0 + x1) / 2 - (left + right) / 2) * kx * r * 0.7).addScaledVector(rise, ((y0 + y1) / 2 - (top + foot) / 2) * ky * r * 0.7); r *= Math.max((x1 - x0) / (right - left), (y1 - y0) / (top - foot), 0.2) ** 0.8;
      }
      view.look({ target: at.toArray(), r: r / (up ? 1.3 : 1), ...(turn && { theta: FROM()[0], phi: FROM()[1] }) });
    }

    // ====================================== the frame's events ======================================
    for (const id of Object.keys(answers)) answers[id] = '';   // (the unit opened again)
    const sayAt = () => (isTube(vals()) ? V3(1.9, -0.75, 4) : V3(2.4, 0.1, 3.9));   // (under the tray, beside its name; before the meter)
    // ---------- what has been measured: the current at the voltages gone through, and the stopping voltages found ----------
    const INKS = ['#8fb8f5', '#f2a35e', '#8fd6a0', '#e59ac8'], tried = new Map(), found = {}, twice = new Map(); let sweep = null;   // tried: the last four arrangements, each with its voltages; found: [metal][light]; twice: the stopping voltages since the prediction, by the strength
    const EVEN = { photons: '광자의 수', energy: '빛에너지' };
    const keyOf = (v) => `${v.light}|${v.metal}|${v.power}|${v.evenL}`;
    function noteVolt() {
      const v = vals(); if (!isTube(v)) return; const key = keyOf(v), one = tried.get(key) || { light: v.light, metal: v.metal, power: v.power, evenL: v.evenL, at: new Map() }; tried.delete(key); tried.set(key, one); one.at.set(voltOf(v) || 0, currentOf(v));
      if (tried.size > INKS.length) { const old = [...tried.keys()].filter((id) => id !== key); tried.delete(old.find((id) => tried.get(id).at.size < 2) || old[0]); }   // (one only passed by goes first)
      if (!one.ink) one.ink = INKS.find((ink) => ![...tried.values()].some((other) => other.ink === ink));
    }
    const seenOn = new Map(), kept = { photons: {}, energy: {} };   // the numbers of lamps tried, for each kind and way of making them even (for the lamp of any wavelength, the wavelengths tried for each number); what is written in the table: [way][kind][number]
    const seenKey = (v, lamp = v.lamp) => (lamp === 'tune' ? `${v.evenK}|tune|${v.on}` : `${v.evenK}|${lamp}`), seenBy = (key) => seenOn.get(key) || new Set();
    function noteLamps() { const v = vals(), key = seenKey(v); if (isCell(v)) seenOn.set(key, seenBy(key).add(v.lamp === 'tune' ? v.nm : Number(v.on))); }
    // the table of the textbook: a line for every number of lamps, a column for each kind (of what was measured in the way of now)
    function record2() { const v = vals(), now = kept[v.evenK]; if (!isThree(v)) return; (now[v.lamp] = now[v.lamp] || {})[v.on] = fix(cellCurrent(v), 2); write2(); flow.say('기록 표에 적었습니다', sayAt(), 2); }
    function write2() { const t = ctx.tables.log2, now = kept[vals().evenK]; if (!Object.keys(now).length) { if (t.rows.length) t.clear(); return; } const rows = [0, 1, 2, 3].map((n) => [String(n), ...Object.keys(LAMPS).map((id) => (now[id] && now[id][n]) || '')]); t.rows.splice(0, t.rows.length, ...rows.slice(0, 3)); t.add(rows[3]); }
    function tell(id, answer, why) { const mine = vals()[id]; answers[id] = answer; ctx.set(id, mine); flow.say(`${mine === answer ? '예측이 맞았습니다' : '예측과 다릅니다'} (${why})`, sayAt(), 3.5); }   // (set again: an open panel is drawn with the answer marked)
    function forget(all) { twice.clear(); if (sweep) sweep.late = true; for (const id of Object.keys(answers)) if (all || answers[id]) { answers[id] = ''; if (vals()[id]) flow.set(id, ''); } }   // (a choice that has had no answer yet stays)
    function jot(t, row) { const last = t.rows[t.rows.length - 1]; if (!last || last.join() !== row.join()) t.add(row); }   // (the same again: no new line)
    // The stopping voltage is looked for by the clock: first the greatest current is read, with the supply helping at 4 V, then the
    // supply is turned round and raised from 0 by 0.3 V a second until nothing arrives. A pause halts it; a hand on anything ends it.
    const LEAD = 1.5, RISE = 30, heldFast = () => ctx.locked.has('volt') || ctx.locked.has('link');   // seconds; hundredths of a volt a second
    function endSweep() { if (!sweep) return; const { was } = sweep; sweep = null; if (!was) ctx.setPlaying(false); }   // (the clock goes back to how it was)
    function startSweep() {
      if (heldFast()) { flow.say('잠금', sayAt()); return; } const was = sweep ? sweep.was : flow.isPlaying(); flow.hush(); flow.set('link', 'help'); flow.set('volt', 4); noteVolt(); const v = vals(), most = fastest(v.light, v.metal);
      if (most <= 0) { write(0, null); flow.say('광전자가 나오지 않아 정지 전압이 없습니다', sayAt(), 3); return; }
      sweep = { from: time, at: -1, end: Math.round(100 * most), top: currentOf(v), was, late: false }; flow.say('먼저 광전류의 최댓값을 잽니다', sayAt(), LEAD); ctx.setPlaying(true);
    }
    function goOn() {
      if (!sweep) return; if (heldFast()) { endSweep(); flow.say('잠금', sayAt()); return; }
      const to = Math.min(sweep.end, Math.floor((time - sweep.from - LEAD) * RISE + 1e-6)); if (to < 0 || to === sweep.at) return; if (sweep.at < 0) flow.set('link', 'stop');
      while (sweep.at < to) { sweep.at++; if (sweep.at % 5 && sweep.at !== to) continue; flow.set('volt', sweep.at / 100); if (sweep.at % 5 === 0 || sweep.at === sweep.end) noteVolt(); }
      if (to < sweep.end) return; const done = sweep; endSweep(); write(done.top, done.end / 100, done.late);
    }
    function write(top, stop, late) {
      const v = vals(), volts = stop === null ? '–' : fix(stop, 2); jot(ctx.tables.log1, [METALS[v.metal].name, fix(FILTERS[v.light].f, 1), v.power, EVEN[v.evenL], fix(top, 2), volts, volts]); if (stop === null) return; (found[v.metal] = found[v.metal] || {})[v.light] = stop;
      if (v.powerQ && !answers.powerQ && !late) { const pair = `${v.light}|${v.metal}|${v.evenL}`, runs = twice.get(pair) || {}; runs[v.power] = volts; twice.set(pair, runs); if (Object.keys(runs).length > 1) { tell('powerQ', 'same', `세기 ${Object.keys(runs).map((n) => `${n}배`).join('와 ')}에서 모두 ${volts} V`); return; } }
      flow.say(`정지 전압 ${volts} V를 기록 표에 적었습니다`, sayAt(), 3);
    }
    ctx.on('action', (id) => { if (id === 'sweep') startSweep(); if (id === 'rec2') record2(); });
    ctx.on('wipe', (id) => { if (id === 'log1') for (const one of Object.keys(found)) delete found[one]; if (id === 'log2') kept[vals().evenK] = {}; });
    const flow = createFlow({ ctx, T, stage: S, view, names: L, tip: L.tip, again: () => { moved = true; }, on: {
      scene() { endSweep(); forget(true); noteVolt(); noteLamps(); place(); frame(true); },
      change(id) {
        if (['light', 'metal', 'power', 'volt', 'link', 'evenL'].includes(id)) { endSweep(); noteVolt(); } if (['lamp', 'on', 'nm', 'evenK'].includes(id)) noteLamps(); if (id === 'evenK') write2();
        if (id === 'powerQ') { answers.powerQ = ''; twice.clear(); if (sweep) sweep.late = true; if (vals().powerQ) flow.say('빛의 세기만 바꾸어 정지 전압을 두 번 찾아보세요', sayAt(), 3.5); }
        place(); if (['levels', 'bands'].includes(id)) frame(false);
      },
      mode(advanced) {   // what belongs to the advanced mode alone is let go, and what was measured with it
        endSweep();
        if (!advanced) {
          for (const id of ['evenL', 'evenK']) flow.set(id, 'photons'); if (vals().lamp === 'tune') flow.set('lamp', 'phone'); kept.energy = {}; write2();
          for (const [key, one] of tried) if (one.evenL === 'energy') tried.delete(key); for (const key of seenOn.keys()) if (/energy|tune/.test(key)) seenOn.delete(key);
          const t = ctx.tables.log1, rows = t.rows.filter((row) => row[3] === EVEN.photons), gone = t.rows.filter((row) => !rows.includes(row)); if (gone.length) { t.clear(); for (const row of rows) t.add(row); }
          for (const [name, f] of gone) { if (rows.some((row) => row[0] === name && row[1] === f)) continue; const metal = Object.keys(METALS).find((id) => METALS[id].name === name), light = Object.keys(FILTERS).find((id) => fix(FILTERS[id].f, 1) === f); if (found[metal]) delete found[metal][light]; }
        }
        noteVolt(); noteLamps(); place(); frame(false);
      },
      reset() { endSweep(); flow.hush(); forget(false); if (isTube(vals())) { tried.clear(); noteVolt(); } else { seenOn.clear(); noteLamps(); } },
    } });
    ctx.on('view', () => { place(); frame(false); });
    ctx.on('tick', (t) => { time = t; moved = true; goOn(); });
    noteVolt();

    // ====================================== handling ======================================
    // The tray's pieces are dragged to their places (or tapped), the supply's knob is drawn sideways (1.5 for a volt), its two posts and
    // the lamp are tapped. What is taken is the thing nearest to the pointer's line, so that it works alike from every side.
    let grab = null; const hit = V3(), spare = V3(), seg = [V3(), V3()], facing = new T.Plane();
    const near = (r, a, b = a) => Math.sqrt(Math.max(0, r.distanceSqToSegment(seg[0].copy(a), seg[1].copy(b))));
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), slotOf = (id) => (FILTERS[id] ? 'light' : 'metal'), homeOf = (id) => spare.copy(spares[id].userData.home.at).add(rig.tray.position);
    const KNOB = V3(SUP.x + 0.9, 0.88, SUP.z + 0.7), LAMPEND = HOLDER.clone().addScaledVector(BEAM, 1.9), postAt = (side) => V3(SUP.x + side * POST, BOX + 0.2, SUP.z + 0.1);
    const next = (id, at) => { if (ctx.locked.has(id)) { flow.say('잠금', at); return; } const list = ctx.spec.menus.vars.find((one) => one.id === id).options.map((one) => one.id); ctx.set(id, list[(list.indexOf(vals()[id]) + 1) % list.length]); };
    function carry() {   // the pieces in the tray, and the one in the hand: where it is held, or already in its place when near enough
      for (const [id, one] of Object.entries(spares)) { const { at, turn } = one.userData.home; one.position.copy(at); one.quaternion.copy(turn); one.scale.setScalar(1); if (!grab || grab.piece !== id || !grab.to) continue; const seat = SEATS[slotOf(id)]; one.position.copy(grab.in ? seat.at : grab.to).sub(rig.tray.position); if (grab.in) { one.quaternion.copy(seat.turn); one.scale.setScalar(seat.grow); } }
      for (const [id, seat] of Object.entries(SEATS)) seat.mark.visible = Boolean(grab && grab.to && slotOf(grab.piece) === id);
    }
    view.setTool({
      pick(r) {
        const more = tall() ? 0.1 : 0;
        if (isCell(vals())) {   // a lamp in its place is lit or put out; one in the tray takes the place of those in use
          const all = seats.map((seat, k) => ({ id: 'on', k, press: seat, d: near(r, V3(seat.x, seat.y + 0.1, seat.z - 0.4), V3(seat.x, seat.y + 0.1, seat.z + 0.4)) - 0.5 })); for (const [id, one] of Object.entries(lampSpares)) if (one.visible) { const at = one.position.clone().add(SHELF); all.push({ id: 'lamp', to: id, press: at, d: near(r, at) - 0.42 - more }); }
          const best = all.sort((a, b) => a.d - b.d)[0]; return best.d < 0 ? best : null;
        }
        const list = [{ id: 'volt', d: near(r, KNOB) - 0.36 - more }, { id: 'power', press: LAMPEND, d: near(r, HOLDER, LAMPEND) - 0.6 }];
        for (const side of [-1, 1]) list.push({ id: 'link', press: postAt(side), d: near(r, postAt(side)) - 0.27 - more }); for (const [id, one] of Object.entries(spares)) if (one.visible) { const at = homeOf(id).clone(); list.push({ id: slotOf(id), piece: id, at, d: near(r, at) - 0.4 }); }
        const best = list.sort((a, b) => a.d - b.d)[0]; return best.d < 0 ? best : null;
      },
      cursor: (grip) => (grip ? (grip.press ? 'pointer' : 'grab') : ''),
      start(grip, r) {
        if (grip.piece) { facing.setFromNormalAndCoplanarPoint(view.camera.getWorldDirection(spare), grip.at); if (!r.intersectPlane(facing, hit)) return false; grab = { ...grip, from: hit.clone(), to: null, in: false }; return true; }
        if (grip.press) { grab = { ...grip }; return true; }
        const x = S.along(r, KNOB, XX); if (x === null) return false; grab = { ...grip, x0: x, v0: vals().volt }; return true;
      },
      move(r) {
        moved = true; if (grab.press) return;
        if (grab.piece) {
          if (!r.intersectPlane(facing, hit) || (!grab.to && !grab.told && hit.distanceTo(grab.from) < 0.12)) return; if (ctx.locked.has(grab.id)) { if (!grab.told) flow.say('잠금', grab.at.clone().addScaledVector(UP, 0.6)); grab.told = true; return; }
          const seat = SEATS[grab.id]; grab.to = (grab.to || V3()).copy(hit).sub(grab.from).add(grab.at); grab.to.y = Math.max(0.2, grab.to.y); grab.in = near(r, seat.at) < seat.near; return;
        }
        const x = S.along(r, KNOB, XX); if (x === null) return; const by = (x - grab.x0) / 1.5, to = Math.abs(by) < 0.025 ? grab.v0 : Number((clamp(Math.round((grab.v0 + by) * 20), 0, 80) / 20).toFixed(2)); if (to === vals().volt) return; if (ctx.locked.has('volt')) { flow.say('잠금', KNOB.clone().addScaledVector(UP, 0.5)); return; } ctx.set('volt', to);
      },
      end() {
        const held = grab; grab = null; moved = true; if (!held) return; if (held.press) {
          const at = held.press.clone().addScaledVector(UP, 0.5); if (isTube(vals())) { next(held.id, at); return; } if (ctx.locked.has(held.id)) { flow.say('잠금', at); return; }
          if (held.to) ctx.set('lamp', held.to); else { lit[held.k] = !lit[held.k]; ctx.set('on', String(lit.filter(Boolean).length)); } return;
        }
        if (!held.piece || held.told) return; if (held.to ? !held.in : false) return; if (ctx.locked.has(held.id)) { flow.say('잠금', held.at.clone().addScaledVector(UP, 0.6)); return; } ctx.set(held.id, held.piece);   // (dropped in its place, or only tapped)
      },
    });

    // ====================================== the graphs ======================================
    // the names of what is drawn, in as many lines as they take; gives the height they have taken
    function legend(gr, w, size, list) { let x = 0, n = 0; gr.textAlign = 'left'; for (const [text, color] of list) { const wide = gr.measureText(text).width; if (x && x + wide > w) { x = 0; n++; } gr.fillStyle = color; gr.fillText(text, x, size * (0.75 + 1.3 * n)); x += wide + size * 0.8; } return size * 1.3 * (n + 1); }
    ctx.pictures.currentG = {   // the ammeter's readings at the voltages gone through, and no others
      key: () => JSON.stringify([keyOf(vals()), voltOf(vals()), ...[...tried].map(([id, one]) => [id, one.at.size])]),
      paint(gr, w, h, size) {
        const v = vals(), all = [...tried.values()], top = Math.max(1, ...all.map(dose)), step = top > 2 ? 100 : top > 1 ? 50 : 20;
        const down = legend(gr, w, size, [['지금', GOLD], ...all.map((one) => [`${FILTERS[one.light].name}·${METALS[one.metal].name}·${one.power}배${one.evenL === 'energy' ? '·빛에너지' : ''}`, one.ink])]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: -4, x1: 4, y0: 0, y1: 108 * top, xTicks: [-4, -3, -2, -1, 0, 1, 2, 3, 4], yTicks: Array.from({ length: Math.floor(100 * top / step) + 1 }, (_, k) => k * step), xName: '전압 (V)', yName: '광전류 (nA)', pad: 1.2, read: { x: 2, y: 2 } });
        gr.strokeStyle = 'rgba(255,255,255,0.35)'; gr.lineWidth = 1; gr.beginPath(); gr.moveTo(on.px(0), on.top); gr.lineTo(on.px(0), on.bottom); gr.stroke();   // (0 V)
        for (const one of all) for (const [volt, nA] of one.at) dot(gr, on.px(volt), on.py(nA), size * 0.2, one.ink); dot(gr, on.px(voltOf(v)), on.py(currentOf(v)), size * 0.3, GOLD); gr.restore();
      },
    };
    const METAL_INK = { cs: '#f2a35e', na: '#8fb8f5', zn: '#8fd6a0', cu: '#e59ac8' };
    // the straight line nearest to the points of a metal (least squares): [slope, height at 0], or null with fewer than two
    const fitOf = (metal) => { const pts = Object.entries(found[metal] || {}).map(([light, stop]) => [FILTERS[light].f, stop]), n = pts.length; if (n < 2) return null; const mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n, slope = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0); return [slope, my - slope * mx]; };
    ctx.pictures.energyG = {   // the greatest kinetic energies found from the stopping voltages; with two or more of a metal, the line through them
      key: () => JSON.stringify([ctx.advanced, vals().light, vals().metal, found]),
      paint(gr, w, h, size) {
        const v = vals(), list = Object.keys(METALS).filter((id) => found[id]), now = found[v.metal] && found[v.metal][v.light];
        const down = legend(gr, w, size, list.length ? [...(now ? [['지금', GOLD]] : []), ...list.map((id) => [METALS[id].name, METAL_INK[id]])] : [['"정지 전압 찾기"로 재면 점이 찍힙니다', 'rgba(255,255,255,0.8)']]) + (ctx.advanced ? size * 2.6 : 0);
        if (ctx.advanced) {   // the slope of the line of the metal in the tube, and Planck's constant from it (from the slope as it is written)
          const fit = fitOf(v.metal), slope = fit && two(fit[0] * 10), lines = fit ? [`기울기 ${fix(slope, 2)} ×10⁻¹⁵ eV·s, 세로축 절편 ${fix(fit[1], 2)} eV`, `h = ${fix(slope, 2)} ×10⁻¹⁵ × 1.6 ×10⁻¹⁹ = ${fix(slope * 1.6, 2)} ×10⁻³⁴ J·s`] : [`${METALS[v.metal].name}: 점이 둘 이상이면`, '직선의 기울기를 계산합니다'];
          gr.fillStyle = fit ? METAL_INK[v.metal] : 'rgba(255,255,255,0.8)'; gr.textAlign = 'left'; lines.forEach((text, k) => gr.fillText(text, 0, down - size * (1.85 - 1.3 * k)));
        }
        gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: 13, y0: -3, y1: 3.2, xTicks: [0, 2, 4, 6, 8, 10, 12], yTicks: [-3, -2, -1, 0, 1, 2, 3], xName: '진동수 (×10¹⁴ Hz)', yName: '최대 운동 에너지 (eV)', pad: 1.2, read: { x: 1, y: 2 } });
        for (const id of list) { const fit = fitOf(id); if (fit) { const [a, b] = fit, zero = -b / a, far = Math.min(13, (3.2 - b) / a); line(gr, [[0, b], [zero, 0]], on.px, on.py, METAL_INK[id], 1.6, [size * 0.35, size * 0.3]); line(gr, [[zero, 0], [far, b + far * a]], on.px, on.py, METAL_INK[id], 2); } for (const [light, stop] of Object.entries(found[id])) dot(gr, on.px(FILTERS[light].f), on.py(stop), size * 0.24, METAL_INK[id]); }
        if (now) dot(gr, on.px(FILTERS[v.light].f), on.py(now), size * 0.3, GOLD); gr.restore();
      },
    };

    const LAMP_INK = { phone: '#8fb8f5', ir: '#f2a35e', uv: '#c9a6f5' };
    ctx.pictures.lampsG = {   // the meter's readings with the numbers of lamps tried, for each kind
      key: () => JSON.stringify([vals().lamp, vals().on, vals().evenK, ...[...seenOn].map(([key, one]) => [key, one.size])]),
      paint(gr, w, h, size) {
        const v = vals(), list = Object.keys(LAMPS).filter((id) => seenBy(seenKey(v, id)).size), down = legend(gr, w, size, [['지금', GOLD], ...list.map((id) => [LAMPS[id].name, LAMP_INK[id]])]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: 3, y0: 0, y1: v.evenK === 'energy' ? 5.6 : 3.8, xTicks: [0, 1, 2, 3], yTicks: v.evenK === 'energy' ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3], xName: '켠 등의 수 (개)', yName: '전류 (mA)', pad: 1.2, read: { x: 0, y: 2 } });
        for (const id of list) for (const n of seenBy(seenKey(v, id))) dot(gr, on.px(n), on.py(cellCurrent({ ...v, lamp: id, on: n })), size * 0.24, LAMP_INK[id]); dot(gr, on.px(Number(v.on)), on.py(cellCurrent(v)), size * 0.3, GOLD); gr.restore();
      },
    };

    ctx.pictures.waveG = {   // (advanced) the meter's readings at the wavelengths tried, for the number of lamps of now, with the curve through them
      key: () => JSON.stringify([vals().nm, vals().on, vals().evenK, seenBy(seenKey(vals())).size]),
      paint(gr, w, h, size) {
        const v = vals(), n = Math.max(1, Number(v.on)), at = (nm) => cellCurrent({ ...v, nm }), down = legend(gr, w, size, [['지금', GOLD], ['지나온 파장', '#8fb8f5'], ['계산한 값', '#8fd6a0']]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 300, x1: 1200, y0: 0, y1: 2 * n, xTicks: [300, 500, 700, 900, 1100], yTicks: [0, 0.5, 1, 1.5, 2].map((y) => y * n), xName: '파장 (nm)', yName: '전류 (mA)', pad: 1.2, read: { x: 0, y: 2 } });
        line(gr, Array.from({ length: 91 }, (_, k) => [300 + 10 * k, at(300 + 10 * k)]), on.px, on.py, '#8fd6a0', 1.6);
        for (const nm of seenBy(seenKey(v))) dot(gr, on.px(nm), on.py(at(nm)), size * 0.22, '#8fb8f5'); dot(gr, on.px(v.nm), on.py(at(v.nm)), size * 0.3, GOLD); gr.restore();
      },
    };

    // ====================================== the picture ======================================
    const at = V3(), turn = new T.Quaternion().setFromUnitVectors(UP, BEAM.clone().negate()), DOWN = new T.Quaternion().setFromUnitVectors(UP, V3(0, -1, 0)), BACK = new T.Quaternion().setFromUnitVectors(UP, V3(0.25, 3, 0).normalize());
    const last = new Map(), remember = (key, work) => { if (last.get('key') !== key) { last.set('key', key); last.set('value', work()); } return last.get('value'); };   // (the current is worked out again only when something it hangs on changes)
    function grains(v) {
      const rate = PHOTONS * dose(v), most = fastest(v.light, v.metal), volt = voltOf(v), fly = (FAR - 0.1) / FLIGHT; photons.start(); electrons.start();
      if (v.grains) for (let i = Math.ceil(time * rate), stop = Math.floor((time - 30) * rate); i >= stop; i--) {
        const age = time - bornAt(i, rate); if (age < 0) continue;
        if (age < fly) { const [y, z] = spotOf(i); at.set(SPOTAT.x, SPOTAT.y + y, SPOTAT.z + z).addScaledVector(BEAM, (fly - age) * FLIGHT); photons.put(at, turn); } else if (most > 0 && i % EACH === 0) { const p = electronAt(i / EACH, age - fly, most, volt); if (p) electrons.put(at.set(XM + 0.08 + p[0] * (GAP - 0.1) / GAP, AY + p[1], p[2]), view.camera.quaternion); }
      }
      photons.end(); electrons.end();
    }
    const RAIN = 0.42e-15, GAPS = 0.4, STROLL = 1.1;   // photons a second drawn for each that arrives; the distance between two electrons in the wire; how fast a pair goes apart
    function pairs(v) {
      const one = lampIn(v), on = Number(v.on), per = arrive(v) * RAIN, rate = per * on; for (const s of [sunPhotons, cutPhotons, cutElectrons, cutHoles]) s.start();
      if (v.pairs) {
        for (let k = 0; k < 3; k++) { if (!lit[k]) continue; const fall = 2.9, pace = 4; for (let i = Math.ceil(time * per), stop = Math.floor((time - fall / pace) * per) - 1; i >= stop; i--) { const age = time - bornAt(i, per); if (age < 0 || age * pace > fall) continue; const q = age * pace / fall, x = (draw01(i + 97 * k, 0) - 0.5) * 2.9, z = (draw01(i + 97 * k, 1) - 0.5) * 2; sunPhotons.put(at.set(seats[k].x + (SUN.x + x - seats[k].x) * q, LAMPY - 0.1 - fall * q - z * Math.sin(TILT) * q, seats[k].z + (SUN.z + z - seats[k].z) * q), DOWN); } }
        if (rate) for (let i = Math.ceil(time * rate), stop = Math.floor((time - 4) * rate); i >= stop; i--) {
          let age = time - bornAt(i, rate); if (age < 0) continue; const x = (draw01(i, 0) - 0.5) * (CUT.W - 0.3), good = (i * 37 % 100 + 100) % 100 < one.share, soaked = !good && one.nm < 400, through = !good && one.nm > 1000, z = (draw01(i, 2) - 0.5) * 0.3;
          const depth = good ? 0.35 - draw01(i, 1) * 1.3 : soaked ? CUT.glass + CUT.thick * (0.3 + 0.5 * draw01(i, 1)) : CUT.n + 0.04, sky = CUT.n + 1.1, fall = (sky - (through ? -CUT.p : depth)) / 3;
          if (age < fall) { cutPhotons.put(at.set(x, sky - 3 * age, z), DOWN); continue; } age -= fall;
          if (soaked) { if (age < 0.35) cutPhotons.put(at.set(x, depth, z), DOWN, 1 - age / 0.35); continue; }   // it ends in the glass
          if (through) continue;   // it has gone out below
          if (!good) { if (age < fall) cutPhotons.put(at.set(x + 0.25 * age, depth + 3 * age, z), BACK); continue; }   // it is thrown back
          if (depth + STROLL * age < CUT.n) cutElectrons.put(at.set(x + 0.06, depth + STROLL * age, z), view.camera.quaternion); if (depth - STROLL * age > -CUT.p) cutHoles.put(at.set(x - 0.06, depth - STROLL * age, z), view.camera.quaternion);
        }
        // the wire: the electrons in it move all together, one by for every pair that adds to the current
        const shift = (time * rate * one.share / 100 * GAPS) % GAPS; for (let s = shift; s < ROUND; s += GAPS) cutElectrons.put(onLoop(s, at), view.camera.quaternion);
      }
      for (const s of [sunPhotons, cutPhotons, cutElectrons, cutHoles]) s.end();
    }
    const signed = (x) => (x > 0 ? `+${fix(x, 2)}` : fix(x, 2));
    const wireDir = (pts, k) => V3(...pts[k + 1]).sub(V3(...pts[k])).normalize();
    function draw() {
      const v = vals(), out = [], top = fromTop(); for (const one of Object.values(L)) if (one !== L.tip) one.l.show(false); for (const one of [forceArrow, ...flowArrows]) one.visible = false;
      if (isTube(v)) {
        carry(); grains(v); const ePhoton = photonOf(FILTERS[v.light].f), work = METALS[v.metal].work, most = fastest(v.light, v.metal), volt = voltOf(v), nA = remember(`${keyOf(v)}|${volt}`, () => currentOf(v)), amps = nA > 0 && nA < 0.005 ? '0.01 nA보다 작음' : `${fix(nA, 2)} nA`;
        signs.volt.paint(`${volt}`, readOut('전압', `${signed(volt)} V`)); signs.amp.paint(amps, readOut('광전류', nA > 0 && nA < 0.005 ? '< 0.01 nA' : amps)); rig.knob.rotation.z = (135 - 270 * v.volt / 4) * Math.PI / 180;
        for (const side of ['left', 'right']) { const plus = (side === 'left') === (v.link === 'stop'); signs[side].ink.color.set(plus ? 0xc9483b : 0x23262f); signs[side].face.paint(`${plus}`, (p, w) => { p.fillStyle = plus ? '#c9483b' : '#23262f'; p.fillRect(0, 0, w, w); p.fillStyle = '#ffffff'; p.fillRect(w * 0.18, w * 0.42, w * 0.64, w * 0.16); if (plus) p.fillRect(w * 0.42, w * 0.18, w * 0.16, w * 0.64); }); }
        if (v.levels) levels.face.paint(`${v.light}|${v.metal}|${volt}`, paintLevels(v));
        if (v.force && volt && most > 0) { forceArrow.visible = true; const long = 0.7 * Math.abs(volt), dir = Math.sign(volt); forceArrow.position.set(-dir * long / 2, AY - 1.15, 1.45); forceArrow.aim(V3(dir, 0, 0)); forceArrow.setLength(long); name(L.force, true, V3(long / 2 + 0.12, AY - 1.27, 1.45), '전기력'); S.beside(L.force, 1); }
        if (v.flow && nA >= 0.005) { const long = 1.2 * nA / 300; [[2, 2], [0, 1]].forEach(([w, k], n) => { const a = flowArrows[n], dir = wireDir(rig.wires[w], k); a.visible = true; a.position.set(...rig.wires[w][k]); a.aim(dir); a.setLength(long); }); name(L.flow, true, V3(...rig.wires[2][3]).add(V3(0.2, 0, 0)), '전류'); }
        name(L.metal, true, V3(XM, AY + 1.5, 0), `금속판 (${METALS[v.metal].name})`); name(L.far, true, V3(XF + 0.1, AY + 1.5, 0), '반대편 극판'); name(L.lamp, true, HOLDER.clone().addScaledVector(BEAM, 1).add(V3(0, 0.55, 0)), `수은등 · 세기 ${v.power}배${S.squat() ? flow.hint('누르기').replace(' ', '<br>') : flow.hint('누르기')}`); if (v.levels && !top) name(L.levels, true, levels.group.position.clone().add(V3(0, levels.H / 2 + 0.05, 0.1)), '에너지 그림 (eV)');
        if (flow.hint('x')) { name(L.posts, true, V3(SUP.x, BOX + 0.35, SUP.z), tall() || S.squat() ? '단자 (누르기)<br>손잡이 (드래그)' : '단자 (누르기), 손잡이 (드래그)'); name(L.tray, true, V3(rig.tray.position.x - 2.4, -0.1, 4), '색 필터, 금속판 (드래그)'); }
        if (v.grains && !tall() && !S.squat()) name(L.photon, true, SPOTAT.clone().addScaledVector(BEAM, 2.2).add(V3(0, 0.6, 0)), '광자');
        if (v.grains && most > 0 && !tall() && !S.squat()) name(L.electron, true, V3(0.9, AY - 0.95, 0), '광전자');
        const few = S.squat() && ctx.advanced, speed = `${fix(speedOf(most), 1)} ×10⁵ m/s`;   // (a low screen in the advanced mode: fewer lines)
        out.push(`빛의 진동수 ${fix(FILTERS[v.light].f, 1)} ×10¹⁴ Hz (${FILTERS[v.light].name}${FILTERS[v.light].unseen ? ', 눈에 보이지 않음' : ''})`, ...(few ? [`광자 1개의 에너지 ${fix(ePhoton, 2)} eV, 일함수 ${fix(work, 2)} eV`] : [`광자 1개의 에너지 ${fix(ePhoton, 2)} eV`, `일함수 ${fix(work, 2)} eV (문턱 진동수 ${fix(work * CHARGE / PLANCK / 1e14, 1)} ×10¹⁴ Hz)`]), most > 0 && few ? `최대 운동 에너지 ${fix(most, 2)} eV, 그때의 속력 ${speed}` : most > 0 ? `최대 운동 에너지 ${fix(ePhoton, 2)} − ${fix(work, 2)} = ${fix(most, 2)} eV` : '최대 운동 에너지 – (광전자가 나오지 않음)', `전압 ${signed(volt)} V (금속판에 ${v.link === 'help' ? '음(−)극' : '양(+)극'}${found[v.metal] && volt && found[v.metal][v.light] === -volt ? ', 정지 전압' : ''})`, ...(ctx.advanced ? [...(few ? [] : [`가장 빠른 광전자의 속력 ${most > 0 ? speed : '–'}`]), `1초 동안 도달하는 광자의 수 ${fix(100 * dose(v), 1)} (파랑, 1배일 때 100)`] : []), `광전류 ${amps}`);
      } else {
        pairs(v); const one = lampIn(v), mA = cellCurrent(v), even = v.lamp === 'tune' ? (v.evenK === 'energy' ? ['빛에너지를 같게 맞춤', '빛에너지는 파장을 바꾸어도 같음'] : ['파장을 바꾸어도 같음', '광자의 수는 파장을 바꾸어도 같음']) : v.evenK === 'energy' ? ['빛에너지를 같게 맞춤', '빛에너지는 어느 등이나 같음'] : ['어느 등이나 같음', '광자의 수는 어느 등이나 같음']; signs.dmm.paint(`${mA}`, readOut('전류', `${fix(mA, 2)} mA`)); if (v.bands) bands.face.paint(`${v.lamp}|${v.nm}|${v.on}`, paintBands(v));
        const k = cut.scale.x, where = (x, y) => cut.position.clone().add(V3(x * k, y * k, 0.3)); if (v.flow && mA) { const a = flowArrows[2], long = mA / 5.18 * 1.6; a.visible = true; a.position.copy(where(LOOP[1].x + 0.25, -0.45 - long / 2)); a.aim(UP); a.setLength(long); name(L.flow, true, where(LOOP[1].x + 0.38, -1.5), '전류'); S.beside(L.flow, 1); }
        name(L.sun, true, V3(SUN.x - 0.9, 0.62, SUN.z + 1.2), '태양 전지'); name(L.lamps, true, V3(SUN.x, LAMPY + 0.75, SUN.z), `${one.name}${flow.hint('누르기')}`); if (flow.hint('x')) name(L.kinds, true, V3(SHELF.x - 1.1, -0.1, 4), '다른 등 (누르기)'); name(L.dmm, true, V3(1.5, 2.45, 2), '멀티 미터');
        if (!top) { name(L.cut, true, where(0.1, CUT.n + 1.35), '태양 전지의 단면 (확대)'); name(L.glass, true, where(-2.85, CUT.glass + CUT.thick / 2), '유리'); name(L.n, true, where(-2.85, CUT.n * 0.3), 'n형'); name(L.p, true, S.squat() ? where(-1.7, -CUT.p * 0.72) : where(-2.85, -CUT.p * 0.6), 'p형'); if (v.bands) name(L.bands, true, bands.group.position.clone().add(V3(0, bands.H / 2 * bands.group.scale.x + 0.06, 0.1)), '에너지띠 그림'); }
        out.push(...(v.lamp === 'tune' ? [`빛의 파장 ${v.nm} nm${one.unseen ? (v.nm < 400 ? ' (자외선)' : ' (적외선)') : ''}`] : []), `광자 1개의 에너지 ${fix(energyOf(one.nm), 2)} eV`, ...(v.lamp === 'tune' ? [`띠 간격 ${fix(BAND, 2)} eV${energyOf(one.nm) <= BAND ? ' (광자가 넘지 못함)' : ''}`] : []), ...(S.squat() ? [] : [`켠 등의 수 ${v.on}개`]), `1초 동안 도달하는 광자의 수 ${Number(v.on) ? `${fix(arrive(v) * Number(v.on) / 1e15, 1)} ×10¹⁵${S.squat() ? '' : ` (${even[0]})`}` : '0'}`, ...(S.squat() ? [`(${even[1]})`] : []), `전류에 이바지하는 광자의 비율 ${Number(v.on) ? `${one.share} %` : '–'}`, `전류 ${fix(mA, 2)} mA`);
      }
      if (v.numbers) { const deep = V3(0, AY, 0); L.list.l.show(true); L.list.l.write(out.join('<br>')); if (flow.panelBox() && tall()) L.list.l.show(false); else if (tall()) S.overPremise(L.list, 8, deep); else S.pin(L.list, 16, 10, deep); }
      flow.underPanel();
    }
    document.fonts?.load('600 40px "Noto Serif KR"', '전압광류').then(() => { for (const one of [signs.volt, signs.amp, signs.dmm, levels.face, bands.face]) one.paint('', () => {}); moved = true; });   // (written again once the letters have come)
    let sizeWas = ''; place();
    return {
      update(dt) {
        const c = view.renderer.domElement, size = `${c.clientWidth}x${c.clientHeight}`; if (size !== sizeWas) { sizeWas = size; place(); frame(true); moved = true; }
        flow.tick(dt || 0.016); if (cameraMoved()) moved = true; if (!moved) return false; moved = false; draw(); layOut(Object.values(L)); return true;
      },
    };
  },
};
