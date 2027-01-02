// Q-12 The laser: how it works and what it is used for (3D), in four scenes.
// 'traits': a torch, an LED and a laser of the same power before a screen on a rail; a prism or a double slit may stand in the light.
// 'emit': six atoms in a row; light passes them, and is taken in or joined by a photon just like it, by the state of each.
// 'laser': sixty atoms between two mirrors, and a supply that lifts them. Every photon and atom is counted one by one.
// 'fiber': an optical fibre cut open; the light put in at an angle carries a signal to the other end, or leaks out.
// Lengths: in 'traits' 1 unit of the scene = 1 m along the rail (the things on it are drawn larger); in 'fiber' 1 mm = CORE units.
import { createStage, GOLD, TAU, fix, comma, axes, line, dot } from '../frame/stage.js';
import { createFlow } from '../frame/flow.js';

// ====================================== the physics: light of three sources ======================================
// Each source sends out 1 mJ of light a second. The torch and the LED spread over the same angle, the LED and the laser have the
// same middle wavelength. The laser's light spreads by diffraction alone (the rule of a round hole, as in Q-08).
const WIDTH0 = 2, WAVE = 650e-9, SPREAD = 15 * Math.PI / 180;   // mm (the laser's light as it leaves; in the advanced mode 1 to 10), m, half the angle of the others
export const SOURCES = {
  torch: { name: '손전등', size: 0.03, ink: 0xfff3d6, waves: '380~750 nm', line: '#f3eedf' },   // size: m across where the light leaves
  led: { name: 'LED', size: 0.005, ink: 0xff5340, waves: '약 640~660 nm', line: '#b9a6ff' },
  laser: { name: '레이저', size: 0.002, ink: 0xff2a20, waves: '650 nm', line: '#ff6a5c' },
};
export const acrossOf = (source, far, first = WIDTH0) => (source === 'laser' ? (first + 2 * 1.22 * WAVE * far / (first / 1000) * 1000) / 1000 : SOURCES[source].size + 2 * far * Math.tan(SPREAD));   // m
// (as it is written: to 0.1 mm for the laser, to 1 cm for the others; the area is worked out from that)
export const shownAcross = (source, far, first) => { const k = source === 'laser' ? 1e4 : 100; return Math.round(acrossOf(source, far, first) * k + 1e-6) / k; };
export const areaOf = (source, far, first) => Math.PI / 4 * (shownAcross(source, far, first) * 100) ** 2;   // cm²
// how strong a source is at a wavelength (nm), of its own greatest (the torch: a filament at 2800 K, the part of its light that is seen)
const SEEN = [380, 750], glowAt = (nm) => nm ** -5 / (Math.exp(1.4388e7 / (nm * 2800)) - 1), HALF = 20 / 2.355;   // nm: the LED's light is 20 nm wide at half its height
export const strengthAt = (source, nm) => (source === 'laser' ? Number(nm === 650) : source === 'led' ? Math.exp(-((nm - 650) ** 2) / 2 / HALF ** 2) : nm < SEEN[0] || nm > SEEN[1] ? 0 : glowAt(nm) / glowAt(SEEN[1]));
// the prism: how far a wavelength is turned (radians; drawn much larger than a real prism's spread)
const TURN = (nm) => (3.09 + 1.425e6 / nm ** 2) * Math.PI / 180;
// the double slit, 0.3 m from the source: the brightness at an angle up or down, the light of every part of the source added up
const SLOTFAR = 0.3, GAPS = 1e-4, SLITW = 3e-5;
export function fringe(source, angle) {
  const one = (a, wave) => { const b = Math.PI * SLITW * a / wave, e = Math.abs(b) < 1e-6 ? 1 : (Math.sin(b) / b) ** 2; return e * (1 + Math.cos(TAU * GAPS * a / wave)) / 2; };
  if (source === 'laser') return one(angle, WAVE);
  const wide = SOURCES[source].size / SLOTFAR, waves = source === 'led' ? [640, 650, 660] : [450, 500, 550, 600, 650]; let sum = 0;
  let all = 0; for (const nm of waves) for (let k = 0; k < 40; k++) { const u = (k + 0.5) / 40 - 0.5, part = Math.sqrt(0.25 - u * u); sum += part * one(angle + wide * u, nm * 1e-9); all += part; }   // (a round source: its middle is the widest)
  return sum / all;
}
export const fringeGap = (far) => Math.round(WAVE * (far - SLOTFAR) / GAPS * 1e4 + 1e-6) / 10;   // mm (as it is written)

// ====================================== the physics: atoms and light ======================================
// The levels are ruby's (eV). 1.79 eV is the light of 694 nm; that of 620 nm (2.00 eV) fits no step.
export const HIGH = 2.25, META = 1.79;
export const LIGHTS = { fit: { nm: 694, ink: 0xff3a30 }, other: { nm: 620, ink: 0xff9a2e } };
// A row of atoms (true: in the metastable state) met by n photons together. Each atom deals with the light once: a metastable
// one adds a photon, one below takes one in. Gives what happens at each atom and the states left.
export function pass(states, n, fits = true) {
  const steps = [], left = [...states];
  states.forEach((up, k) => { const act = !n || !fits ? 0 : up ? 1 : -1; n += act; if (act) left[k] = !up; steps.push({ act, n }); });
  return { steps, left, out: n };
}
// numbers that look drawn by chance, the same every time
export const chance = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// The laser: ATOMS atoms along a tube of length 10 (its own lengths), light going 8 a second. A second: an atom below is lifted
// with the chance W, one above comes down to the metastable state with the chance 3, one there gives out light by itself with the
// chance 0.1 (a tenth of it along the tube). Light along the tube meets each atom it passes with the chance 0.04.
export const ATOMS = 60, PUMPS = { off: 0, low: 0.05, mid: 0.2, high: 0.4 };
const DT = 0.01, FALL = 3, ALONE = 0.1, MEET = 0.04, ALONG = 0.1, PACE = 8;
export function createCavity(seed = 91) {   // (this seed: a run near the mean of many)
  const u = chance(seed), atoms = Array.from({ length: ATOMS }, (_, k) => { const r = 0.62 * Math.sqrt((k * 0.618034) % 1), a = k * 2.39996; return { x: 1 + 8 * (k + 0.5) / ATOMS, y: r * Math.cos(a), z: r * Math.sin(a), level: 0 }; });   // level: 0 below, 1 metastable, 2 above
  const C = { atoms, photons: [], aside: [], t: 0, lifted: 0, warmed: 0, right: 0, lost: 0, past: [] };
  const count = (level) => atoms.reduce((n, a) => n + (a.level === level), 0);
  // R: what part the right mirror sends back; mirrors: whether the two are there
  C.step = ({ W, mirrors, R }) => {
    const added = [];
    for (const a of atoms) {
      if (a.level === 0) { if (u() < W * DT) { a.level = 2; C.lifted++; } } else if (a.level === 2) { if (u() < FALL * DT) { a.level = 1; C.warmed++; } } else if (u() < ALONE * DT) {
        a.level = 0; if (u() < ALONG) added.push({ x: a.x, d: u() < 0.5 ? 1 : -1, y: a.y * 0.8, z: a.z * 0.8, age: 1 }); else { C.lost++; const turn = TAU * u(), lean = (u() - 0.5) * 1.2; C.aside.push({ x: a.x, y: a.y, z: a.z, age: 0, dir: [Math.sin(lean), Math.cos(lean) * Math.cos(turn), Math.cos(lean) * Math.sin(turn)] }); }
      }
    }
    for (const p of C.photons) {
      const from = p.x, to = from + p.d * PACE * DT; p.age += DT;
      for (const a of atoms) if (!p.gone && (a.x - from) * (a.x - to) < 0 && u() < MEET) {
        if (a.level === 1) { a.level = 0; const turn = TAU * u(), y = p.y + 0.24 * Math.cos(turn), z = p.z + 0.24 * Math.sin(turn), r = Math.hypot(y, z), k = r > 0.6 ? 0.6 / r : 1; added.push({ x: a.x, d: p.d, y: y * k, z: z * k, age: 0, fy: a.y, fz: a.z }); } else if (a.level === 0) { a.level = 1; p.gone = true; }
      }
      p.x = to; if (p.gone) continue;
      if (p.out) { if (to > 13.5 || to < -3.5) p.gone = true; continue; }   // (outside: only drawn)
      if (to > 10) { if (mirrors && u() < R) { p.d = -1; p.x = 20 - to; } else { p.out = true; C.right++; } } else if (to < 0) { if (mirrors) { p.d = 1; p.x = -to; } else { p.out = true; C.lost++; } }
    }
    C.photons = C.photons.filter((p) => !p.gone).concat(added); for (const p of C.aside) p.age += DT; if (C.aside.length && C.aside[0].age > 0.8) C.aside = C.aside.filter((p) => p.age <= 0.8);
    C.t += DT; if (C.t >= C.past.length * 0.5 - 1e-6) C.past.push({ t: C.t, low: count(0), up: count(1), inside: C.inside(), right: C.right });
  };
  // where the energy given to the rod has gone (eV): what was taken in = out at the right + out elsewhere + heat + still there
  C.energy = () => ({ taken: HIGH * C.lifted, right: META * C.right, lost: META * C.lost, heat: (HIGH - META) * C.warmed, left: META * (C.inside() + count(1)) + HIGH * count(2) });
  C.inside = () => C.photons.reduce((n, p) => n + !p.out, 0);
  // the mean of the last ten seconds (of what there is of them)
  C.mean = () => { const list = C.past.slice(-20), n = list.length, first = C.past[Math.max(0, C.past.length - 21)]; if (n < 2) return null; const of = (id) => list.reduce((sum, one) => sum + one[id], 0) / n; return { low: of('low'), up: of('up'), inside: of('inside'), rate: (C.right - first.right) / (C.t - first.t) }; };
  return C;
}

// (advanced) What part of the atoms is up when nothing changes any more, with no light kept in the rod: of atoms of three levels
// those in the metastable state, and of atoms of two levels those above, where the light given lifts and brings down alike.
export const upOfThree = (W) => { const a = W / ALONE; return a / (1 + a + W / FALL); }, upOfTwo = (W) => W / (2 * W + ALONE);

// ====================================== the physics: the optical fibre ======================================
// A fibre 1 m long, its core and the cladding round it: of plastic (1 mm across) or, in the advanced mode, of glass. Light is
// put into the middle of its end.
export const FIBERS = { plastic: { name: '플라스틱', core: 1.49, clad: 1.40 }, glass: { name: '유리', core: 1.48, clad: 1.46 } }, C0 = 3e8, LENGTH = 1;
const deg = (x) => x * 180 / Math.PI, rad = (x) => x * Math.PI / 180;
export const criticalOf = ({ core, clad }) => Math.asin(clad / core), widestOf = ({ core, clad }) => Math.asin(Math.sqrt(core ** 2 - clad ** 2));   // the critical angle; the greatest angle at which light put in goes on
export function fiberAt(angle, made = 'plastic') {
  const { core, clad } = FIBERS[made], inside = Math.asin(Math.sin(rad(angle)) / core), meets = Math.PI / 2 - inside, s = core / clad * Math.sin(meets), total = s >= 1;
  let back = 1; if (!total) { const a = Math.cos(meets), b = Math.sqrt(1 - s * s), rs = (core * a - clad * b) / (core * a + clad * b), rp = (clad * a - core * b) / (clad * a + core * b); back = (rs * rs + rp * rp) / 2; }
  return { inside, meets, total, out: total ? null : Math.asin(s), back, time: LENGTH / Math.cos(inside) * core / C0 * 1e9 };   // out: the angle in the cladding; back: what part is sent back each time; ns
}
export const BIT = 10, SIGNALS = { a: '10110010', b: '11001010', c: '10101100' };   // ns
const NS = 5;   // ns in a second of the screen
const bitAt = (signal, t) => t >= 0 && t < BIT * 8 && SIGNALS[signal][Math.floor(t / BIT)] === '1';

const HUES = [[400, 150, 60, 255], [440, 80, 80, 255], [490, 0, 200, 255], [530, 40, 225, 80], [580, 255, 235, 40], [620, 255, 120, 30], [700, 255, 48, 36]];   // (as P-14, Q-08)
const rgbOf = (nm) => { const x = Math.max(400, Math.min(700, nm)), k = Math.max(1, HUES.findIndex((one) => one[0] >= x)), a = HUES[k - 1], b = HUES[k], q = (x - a[0]) / (b[0] - a[0]); return a.slice(1).map((c, n) => Math.round(c + (b[n + 1] - c) * q)); };
const sig2 = (x) => { const d = Math.max(0, 1 - Math.floor(Math.log10(x))); return x >= 100 ? comma(Number(x.toPrecision(2))) : fix(x, d); };

const isTraits = (v) => v.scene === 'traits', isEmit = (v) => v.scene === 'emit', isLaser = (v) => v.scene === 'laser', isFiber = (v) => v.scene === 'fiber';
let shared = null;   // (the frame's ctx, for what is on offer in the basic mode alone)
let stepNow = 0.2;   // (what '한 단계씩' takes, by the scene)
// a prediction: once what was done has answered it, the answer is marked among the choices
const answers = { passQ: '', mirrorQ: '', angleQ: '' };
const asked = (id, label, when, options) => ({ id, label, kind: 'choice', value: '', when, options: options.map(([one, text]) => ({ id: one, get label() { return text + (answers[id] === one ? ' (결과)' : ''); } })) });

export default {
  premise: (v, advanced) => (isTraits(v) ? '세 광원이 1초 동안 내는 빛에너지(눈에 보이는 빛)가 같다고 봅니다. 발광 다이오드(LED)와 손전등은 퍼지는 각이, LED와 레이저는 가장 밝은 파장(650 nm)이 같습니다. 손전등은 백열전구를 쓴 것입니다. 레이저 빛은 회절로만 퍼진다고 보았으며, 실제로는 레이저마다 퍼지는 정도가 다릅니다. 레이저의 파장도 실제로는 아주 좁은 폭이 있고, 위상이 나란하게 이어지는 길이에도 한계가 있습니다. "밝기–파장"의 밝기는 광원마다 가장 밝은 파장을 100 %로 한 값입니다. ' + (v.slot === 'prism' ? '프리즘에는 빛을 가늘게 하는 틈이 붙어 있습니다. 색이 갈라지는 각과 레이저 빛의 점은 크게 나타냈습니다. ' : v.slot === 'slits' ? '이중 슬릿은 광원에서 0.3 m 앞에 있고, 슬릿의 간격은 0.1 mm입니다. 스크린에 비친 빛의 밝기는 광원마다 가운데를 기준으로 맞추었습니다. LED와 손전등의 빛도 단일 슬릿을 먼저 지나면 무늬가 생길 수 있습니다. ' : '') + '빛줄기의 굵기는 크게 나타냈습니다. 실제 빛줄기는 먼지나 안개가 없으면 옆에서 보이지 않습니다. 레이저 빛을 눈에 직접 비추면 안 됩니다.' + (advanced && v.source === 'laser' && v.slot === 'none' ? ' 레이저의 빛줄기는 굵기만 20배로 나타냈습니다.' : '')
    : isEmit(v) ? '원자의 에너지 준위는 루비의 값입니다. 광자와 전자는 모형이고, 광자 6개는 나란히 함께 나아갑니다. 원자 하나는 지나가는 빛과 꼭 한 번 주고받는다고 보았으며, 실제로는 확률로 일어납니다. 빛은 아주 빨라, 빛이 지나는 동안 자발 방출은 없다고 보았습니다. 루비의 전자는 준안정 상태에 평균 0.003초쯤 머물지만, 여기서는 시간을 크게 늦추었습니다. 자발 방출된 광자가 원자들이 놓인 줄의 방향으로 나가는 경우는 나타내지 않았습니다.'
    : isLaser(v) ? '원자 60개로 줄인 모형이고, 시간은 크게 늦추었습니다. 빛은 전자보다 훨씬 더 늦추어 나타냈습니다. 광자와 원자가 주고받는 일은 확률로 일어나, 값이 오르내립니다. 거울 쪽으로 나가는 자발 방출은 10번에 1번, 부분 반사 거울이 통과시키는 빛은 ' + (advanced ? `${100 - v.back} %라고` : '절반이라고') + ' 보았습니다. 매질이 받은 에너지는 에너지 공급원이 낸 빛 가운데 매질이 흡수한 것만 셉니다. 높은 에너지 준위에서 준안정 상태로 내려올 때 내놓는 에너지는 열이 됩니다. 루비 레이저는 실제로는 대개 짧게 번쩍이지만, 빛이 이어서 나오는 것으로 나타냈습니다.' + (advanced ? ' "원자 비율–에너지 공급"은 매질 속에 빛이 모이지 않을 때의 값을 계산한 것이고, 준위가 둘인 원자는 견주어 보려고 넣었습니다.' : '')
    : (!advanced ? '길이 1 m, 지름 1 mm인 플라스틱 광섬유입니다.' : v.made === 'glass' ? '길이 1 m인 유리 광섬유이고, 굴절률은 코어가 1.48, 클래딩이 1.46입니다. 코어의 지름은 실제로는 0.05 mm쯤이지만 플라스틱 광섬유와 같은 크기로 나타냈습니다.' : '길이 1 m, 지름 1 mm인 플라스틱 광섬유이고, 굴절률은 코어가 1.49, 클래딩이 1.40입니다.') + ' 길이는 가운데를 줄여 나타냈고, 송신기와 수신기의 크기는 실제 비율이 아닙니다. 가는 빛 한 줄기만 나타냈으며, 끝면에서 반사되는 빛과 코어에 흡수되는 빛은 넣지 않았습니다. 경계면에서 일부만 반사되는 빛은 1 m를 가는 동안 ' + (advanced && v.made === 'glass' ? '수천' : '수백') + ' 번 반사하며 거의 다 빠져나가고, 빠져나간 빛은 피복에 흡수됩니다. 전기 신호를 빛으로, 빛을 전기 신호로 바꾸는 데 걸리는 시간은 넣지 않았습니다. 화면의 1초는 5 ns이고, 실제 광통신에서는 훨씬 빠르게 켜고 끕니다.'),
  fixedViews: ['front', 'top'],
  camera: { target: [0, 3, 0], r: 12, theta: -0.4, phi: 1.3, rMax: 28 },
  get stepTime() { return stepNow; },
  clock: (t, v) => (isFiber(v) ? `${(t * NS).toFixed(1)} ns` : `${t.toFixed(1)} s`),
  menus: {
    vars: [
      { id: 'scene', label: '장면', kind: 'choice', value: 'traits', options: [{ id: 'traits', label: '레이저 빛의 특징' }, { id: 'emit', label: '유도 방출' }, { id: 'laser', label: '레이저 발생 장치' }, { id: 'fiber', label: '광섬유와 광통신' }] },
      { id: 'source', label: '광원', kind: 'choice', value: 'torch', when: isTraits, options: Object.entries(SOURCES).map(([id, { name }]) => ({ id, label: name })) },
      { id: 'slot', label: '빛에 끼우는 것', kind: 'choice', value: 'none', when: isTraits, options: [{ id: 'none', label: '없음' }, { id: 'prism', label: '프리즘' }, { id: 'slits', label: '이중 슬릿' }] },
      { id: 'd0', label: '레이저의 처음 지름', kind: 'slider', min: 1, max: 10, step: 1, value: WIDTH0, unit: ' mm', advanced: true, when: (v) => isTraits(v) && v.source === 'laser' },
      { id: 'far', label: '스크린까지의 거리', kind: 'slider', min: 1, max: 8, step: 0.5, value: 4, digits: 1, unit: ' m', when: isTraits },
      { id: 'light', label: '쪼이는 빛', kind: 'choice', value: 'fit', when: isEmit, options: [{ id: 'fit', label: '694 nm' }, { id: 'other', label: '620 nm' }, { id: 'none', label: '쪼이지 않음' }] },
      { id: 'sent', label: '쪼이는 광자의 수', kind: 'choice', value: '1', when: (v) => isEmit(v) && v.light !== 'none', options: [{ id: '1', label: '1개' }, { id: '6', label: '6개' }] },
      { id: 'up', label: '준안정 상태의 원자', kind: 'choice', value: '3', when: isEmit, options: ['0', '1', '2', '3', '4', '5', '6'].map((id) => ({ id, label: `${id}개` })) },
      { id: 'pump', label: '에너지 공급', kind: 'choice', value: 'high', when: isLaser, options: [{ id: 'off', label: '끄기' }, { id: 'low', label: '약하게' }, { id: 'mid', label: '중간' }, { id: 'high', label: '세게' }] },
      { id: 'mirrors', label: '거울', kind: 'choice', value: 'in', when: isLaser, options: [{ id: 'in', label: '끼움' }, { id: 'out', label: '뺌' }] },
      { id: 'back', label: '부분 반사 거울의 반사율', kind: 'choice', value: '50', advanced: true, when: (v) => isLaser(v) && v.mirrors === 'in', options: ['30', '50', '70'].map((id) => ({ id, label: `${id} %` })) },
      { id: 'made', label: '광섬유', kind: 'choice', value: 'plastic', advanced: true, when: isFiber, options: Object.entries(FIBERS).map(([id, { name }]) => ({ id, label: name })) },
      { id: 'angle', label: '빛을 넣는 각', kind: 'slider', min: 0, max: 60, step: 1, value: 20, unit: '°', when: isFiber },
      { id: 'signal', label: '보낼 신호', kind: 'choice', value: 'a', when: isFiber, options: Object.entries(SIGNALS).map(([id, label]) => ({ id, label })) },
    ],
    graph: [{ id: 'spectrumG', label: '밝기–파장', kind: 'graph', picture: 'spectrumG', tall: true, when: isTraits },
      { id: 'acrossG', label: '빛의 지름–거리', kind: 'graph', picture: 'acrossG', tall: true, when: isTraits },
      { id: 'outG', label: '나온 광자–준안정 원자', kind: 'graph', picture: 'outG', tall: true, when: isEmit },
      { id: 'countG', label: '원자의 수–시간', kind: 'graph', picture: 'countG', tall: true, when: isLaser },
      { id: 'energyG', label: '에너지 막대', kind: 'graph', picture: 'energyG', tall: true, when: isLaser },
      { id: 'levelsG', label: '원자 비율–에너지 공급', kind: 'graph', picture: 'levelsG', tall: true, advanced: true, when: isLaser },
      { id: 'signalG', label: '신호–시간', kind: 'graph', picture: 'signalG', tall: true, when: isFiber }],
    time: [{ id: 'reset', label: '처음으로', kind: 'action' }, { id: 'slow', label: '느리게', kind: 'toggle' }, { id: 'step', label: '한 단계씩', kind: 'action' }],
    layers: [
      { id: 'waves', label: '파동(모형)', kind: 'toggle', value: true, when: isTraits },
      { id: 'beam', label: '빛줄기', kind: 'toggle', value: true, when: isTraits },
      { id: 'levels', label: '에너지 준위 그림', kind: 'toggle', value: true, when: (v) => isEmit(v) || isLaser(v) },
      { id: 'grains', label: '광자(모형)', kind: 'toggle', value: true, when: (v) => isEmit(v) || isLaser(v) },
      { id: 'aside', label: '옆으로 나간 빛', kind: 'toggle', value: true, when: isLaser },
      { id: 'leak', label: '빠져나가는 빛', kind: 'toggle', value: true, when: isFiber },
      { id: 'crit', label: '임계각', kind: 'toggle', value: true, advanced: true, when: isFiber },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      { id: 'rec1', label: '지금 값 기록', kind: 'action', when: isTraits },
      { id: 'log1', label: '기록 표', kind: 'table', wide: true, rows: 9, when: isTraits, text: '"지금 값 기록"을 누르면 지금의 실험에 맞는 칸을 채웁니다. 광원과 거리가 같으면 같은 줄에 적습니다.',
        columns: [{ label: '광원' }, { label: '거리', unit: 'm' }, { label: '처음 지름', unit: 'mm', advanced: true }, { label: '빛의 지름', unit: '지향성', result: true }, { label: '프리즘: 파장', unit: '단색성', result: true }, { label: '이중 슬릿: 무늬', unit: '결맞음성', result: true }] },
      { id: 'think1', label: '생각해 볼 것', kind: 'note', when: isTraits,
        text: '① 레이저 거리 측정기에 손전등의 빛을 쓰면 어떤 문제가 생길까요?<br>② "밝기–파장" 그래프에서 LED와 레이저는 어떻게 다른가요?<br>③ "이중 슬릿"을 끼웠을 때 레이저 빛에서만 무늬가 생기는 까닭은 무엇인가요?' },
      { id: 'think1a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isTraits,
        text: '① "레이저의 처음 지름"이 1 mm와 4 mm인 레이저 가운데 8 m에서 빛의 지름이 더 작은 것은 어느 쪽인가요?<br>② 달까지 레이저 빛을 보낼 때 처음 지름을 크게 하는 까닭은 무엇인가요?' },
      asked('passQ', '예측: 원자가 준안정 상태이면 광자는', isEmit, [['lost', '흡수되어 없어진다'], ['same', '그대로 지나간다'], ['more', '똑같은 광자가 하나 더 나온다']]),
      { id: 'rec2', label: '지금 값 기록', kind: 'action', when: isEmit },
      { id: 'log2', label: '기록 표', kind: 'table', wide: true, rows: 9, when: isEmit, text: '광자 6개를 쪼여 빛이 다 지나간 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 원자의 수는 빛을 쪼이기 전의 값입니다.',
        columns: [{ label: '쪼인 빛', unit: 'nm' }, { label: '준안정 상태', unit: '원자, 개' }, { label: '낮은 준위', unit: '원자, 개' }, { label: '쪼인 광자', unit: '개' }, { label: '나온 광자', unit: '개', result: true }] },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: isEmit,
        text: '① 빛을 쪼인 뒤 늘어난 광자의 에너지는 어디에서 나왔나요?<br>② 광자 6개를 쪼였을 때 나온 광자가 6개보다 많으려면 준안정 상태의 원자는 몇 개보다 많아야 하나요?<br>③ 자발 방출된 빛과 유도 방출된 빛은 나아가는 방향이 어떻게 다른가요?' },
      asked('mirrorQ', '예측: 거울을 빼면 레이저 빛은', isLaser, [['up', '세진다'], ['same', '그대로이다'], ['down', '약해진다']]),
      { id: 'rec3', label: '지금 값 기록', kind: 'action', when: isLaser },
      { id: 'log3', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isLaser, text: '에너지 공급이나 거울을 바꾸고 20초가 지난 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 모두 지난 10초의 평균입니다.',
        columns: [{ label: '에너지', unit: '공급' }, { label: '거울' }, { label: '반사율', unit: '%', advanced: true }, { label: '준안정 상태', unit: '원자, 개', result: true }, { label: '낮은 준위', unit: '원자, 개', result: true }, { label: '매질 속 광자', unit: '개', result: true }, { label: '나온 광자', unit: '1초에, 개', result: true }] },
      { id: 'think3', label: '생각해 볼 것', kind: 'note', when: isLaser,
        text: '① 에너지 공급이 "약하게"일 때 레이저 빛이 거의 나오지 않는 까닭은 무엇인가요?<br>② 옆으로 나간 빛은 왜 증폭되지 않나요?<br>③ "에너지 막대"에서 오른쪽으로 나온 빛의 에너지는 매질이 받은 에너지보다 큰가요, 작은가요?' },
      { id: 'think3a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isLaser,
        text: '① 준위가 둘뿐이면 에너지를 아무리 세게 공급해도 밀도 반전이 되지 않는 까닭은 무엇인가요?<br>② "부분 반사 거울의 반사율"을 30 %에서 70 %로 바꾸면 매질 속의 광자의 수는 어떻게 되나요?' },
      asked('angleQ', '예측: 넣는 각이 커지면 신호는', isFiber, [['always', '늘 전달된다'], ['fade', '조금씩 약해진다'], ['stop', '어느 각부터 전달되지 않는다']]),
      { id: 'rec4', label: '지금 값 기록', kind: 'action', when: isFiber },
      { id: 'log4', label: '기록 표', kind: 'table', wide: true, rows: 10, when: isFiber, text: '송신기를 돌려 각을 바꾸고 "지금 값 기록"을 누르면 각이 작은 것부터 차례로 적습니다.',
        columns: [{ label: '광섬유', advanced: true }, { label: '넣는 각', unit: '°' }, { label: '입사각', unit: '°', advanced: true, result: true }, { label: '경계면에서', result: true }, { label: '지나는 시간', unit: 'ns', result: true }, { label: '신호', result: true }] },
      { id: 'why4', label: '전반사', kind: 'note', when: (v) => isFiber(v) && !(shared && shared.advanced),   // (in the advanced mode the angles themselves are written)
        text: '굴절률이 큰 코어에서 작은 클래딩으로 나아가던 빛이, 입사각이 어느 각보다 크면 경계면에서 모두 반사되는 현상입니다. 빛을 넣는 각이 커질수록 경계면에서의 입사각은 작아집니다.' },
      { id: 'think4', label: '생각해 볼 것', kind: 'note', when: isFiber,
        text: '① 빛을 넣는 각을 0°부터 키우면 몇 도부터 신호가 전달되지 않나요?<br>② 광섬유 속에서 빛은 휘어서 나아가나요, 곧게 나아가다가 반사하나요?<br>③ 광통신, 안과 수술, 레이저 쇼는 레이저의 어떤 특성을 이용하나요?' },
      { id: 'think4a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isFiber,
        text: '① 플라스틱 광섬유에 30°와 31°로 넣은 빛이 경계면에 닿는 입사각은 임계각과 비교해 각각 어떤가요?<br>② 플라스틱과 유리 광섬유 가운데 더 기울여 넣은 빛도 전달하는 것은 어느 쪽인가요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5; g.font = '52px Georgia, serif'; g.fillText('레이저', 60, 90);
    for (const y of [170, 330]) { g.beginPath(); g.moveTo(120, y); g.lineTo(480, y); g.stroke(); } g.beginPath(); g.moveTo(300, 180); g.lineTo(300, 318); g.moveTo(286, 296); g.lineTo(300, 320); g.lineTo(314, 296); g.stroke();
    g.font = 'italic 60px Georgia, serif'; g.fillText('E₂ − E₁ = hf', 560, 270);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;
    let moved = true, time = 0, grab = null; shared = ctx;
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, layOut, cameraMoved } = S;
    const vals = () => ctx.values, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V3(0, 1, 0), XX = V3(1, 0, 0), ZZ = V3(0, 0, 1);
    const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
    const plain = (color, more = {}) => new T.MeshBasicMaterial({ color, toneMapped: false, ...more });
    const clear = (color, opacity) => plain(color, { transparent: true, opacity, depthWrite: false, side: T.DoubleSide });
    const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;
    const fromTop = () => ctx.view.kind === 'fixed' && ctx.view.dir === 'top';
    const M = { steel: mat(0x8f96a8, { roughness: 0.5 }), dark: mat(0x3a4057), black: mat(0x1b1d24), white: mat(0xf6f3ee), red: mat(0xc9483b), cable: mat(0x2b2d36), tray: mat(0xd9c4a0), brass: mat(0xc9a35a, { roughness: 0.5 }) };
    const glass = (color, opacity) => new T.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.1, depthWrite: false, side: T.DoubleSide });
    const L = {}; for (const id of ['source', 'screen', 'look', 'waves', 'tray', 'lamp', 'atoms', 'rod', 'full', 'part', 'supply', 'beam', 'sender', 'taker', 'core', 'clad', 'jacket', 'angle']) L[id] = labelOf(false, 0.06);
    L.list = labelOf(true, 0); L.list.keep = true; for (const id of ['tray', 'supply', 'core', 'clad', 'jacket']) L[id].shift0 = -0.04; L.tip = labelOf(false, 0.1);
    const rig = {}; for (const id of ['traits', 'emit', 'laser', 'fiber']) { rig[id] = new T.Group(); world.add(rig[id]); }

    // ---------- pieces ----------
    const cable = (parent, pts, ink, r = 0.045) => add(parent, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => V3(...p)), false, 'centripetal'), 40, r, 8), ink, 0, 0, 0);
    const lay = (mesh, a, b) => { const d = b.clone().sub(a), long = Math.max(1e-4, d.length()); mesh.position.copy(a).addScaledVector(d, 0.5); mesh.scale.y = long; mesh.quaternion.setFromUnitVectors(UP, d.divideScalar(long)); return mesh; };
    const across = (geometry) => geometry.rotateZ(Math.PI / 2);
    // many small things of one kind, each put somewhere (and turned) every time the picture is drawn
    function swarm(parent, geometry, ink, most) {
      const mesh = new T.InstancedMesh(geometry, ink, most), m = new T.Matrix4(), still = new T.Quaternion(), one = V3(1, 1, 1); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); parent.add(mesh); let n = 0;
      return { mesh, ink, start() { n = 0; }, put(at, turn = null, size = 1) { if (n < most) mesh.setMatrixAt(n++, m.compose(at, turn || still, one.setScalar(size))); }, end() { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; } };
    }
    // a face with writing on it (drawn again only when the writing changes)
    function face(parent, w, h, x, y, z, px = 512) {
      const tex = kit.canvasTexture(px, Math.round(px * h / w), () => {}), pen = tex.image.getContext('2d'), mesh = add(parent, new T.PlaneGeometry(w, h), plain(0xffffff, { map: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), x, y, z, false, false); let was = null;
      return { mesh, forget() { was = null; }, paint(key, work) { if (key === was) return; was = key; pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, tex.image.width, tex.image.height); work(pen, tex.image.width, tex.image.height); tex.needsUpdate = true; } };
    }
    const readOut = (title, value) => (p, w, h) => { p.fillStyle = '#1c2026'; p.fillRect(0, 0, w, h); p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillStyle = '#e8e4d8'; p.font = `600 ${Math.round(h * 0.25)}px "Noto Serif KR", serif`; p.fillText(title, w / 2, h * 0.24); p.fillStyle = '#ffd38a'; p.font = `700 ${Math.round(h * 0.46)}px Georgia, serif`; p.fillText(value, w / 2, h * 0.68); };
    // a photon: a short train of waves flying along +x until turned; all alike, so that trains side by side are seen to keep step
    const LONG = 0.5, trainShape = (() => { const pts = Array.from({ length: 61 }, (_, k) => { const x = (k / 60 - 0.5) * LONG; return V3(x, 0.065 * Math.cos(TAU * x / 0.125) * Math.cos(Math.PI * x / LONG), 0); }); return new T.TubeGeometry(new T.CatmullRomCurve3(pts), 90, 0.02, 5); })();
    const signShape = new T.PlaneGeometry(0.3, 0.3), electronInk = plain(0xffffff, { transparent: true, depthWrite: false, map: kit.canvasTexture(96, 96, (p) => { p.fillStyle = '#ffffff'; p.beginPath(); p.arc(48, 48, 46, 0, TAU); p.fill(); p.fillStyle = '#2f6fd6'; p.beginPath(); p.arc(48, 48, 38, 0, TAU); p.fill(); p.fillStyle = '#ffffff'; p.fillRect(26, 42, 44, 12); }) });
    const post = (parent, x, z) => add(parent, cyl(0.06, 0.06, 1, 10), M.steel, x, 0, z);
    const stand = (one, high) => { one.scale.y = Math.max(0.01, high); one.position.y = high / 2; };

    // ====================================== 'traits': three sources, a screen ======================================
    const AY = 2.6, FROM0 = -4.2, SLOT = FROM0 + SLOTFAR, WALL = 4.6;
    const looks = {};   // the two boards behind: what is on the screen, and the waves
    {
      const g = rig.traits; add(g, box(9.4, 0.08, 0.5), M.steel, -0.2, 0.04, 0); add(g, box(9.4, 0.03, 0.16), M.dark, -0.2, 0.1, 0);   // the rail
      for (let k = 1; k <= 8; k++) add(g, box(0.03, 0.02, 0.5), M.white, FROM0 + k, 0.09, 0, false, false);
      add(g, cyl(0.09, 0.09, AY - 0.4, 14), M.steel, FROM0 - 0.55, (AY - 0.4) / 2, 0); add(g, cyl(0.42, 0.46, 0.14, 28), M.dark, FROM0 - 0.55, 0.14, 0);
      const wall = rig.wall = new T.Group(); g.add(wall); add(wall, box(0.06, WALL + 0.16, WALL + 0.16), M.steel, 0.05, AY, 0); looks.wall = face(wall, WALL, WALL, 0, AY, 0, 512); looks.wall.mesh.rotation.y = -Math.PI / 2; add(wall, box(0.5, 0.2, 1.4), M.dark, 0.1, 0.1, 0);
      for (const [id, w, h, px] of [['look', 3.4, 3.4, 480], ['waves', 5.2, 3.4, 720]]) { const one = new T.Group(); g.add(one); add(one, box(w + 0.16, h + 0.16, 0.08), M.dark, 0, 0, -0.06); looks[id] = { group: one, w, h, ...face(one, w, h, 0, 0, 0, px), post: post(g, 0, -2.1) }; }
    }
    // the sources and what may stand in the light: one of each in its place, the others in the tray
    const pieceOf = {
      torch(g) { add(g, across(cyl(0.3, 0.3, 1.1, 28)), M.dark, -0.75, 0, 0); add(g, across(cyl(0.46, 0.32, 0.32, 28)), M.steel, -0.16, 0, 0); add(g, across(new T.CircleGeometry(0.4, 28).rotateX(-Math.PI / 2)), plain(0xfff6df, { side: T.DoubleSide }), 0.01, 0, 0, false, false); },
      led(g) { add(g, across(cyl(0.4, 0.4, 0.2, 28)), M.steel, -0.5, 0, 0); const red = glass(0xff6a58, 0.85); add(g, across(cyl(0.25, 0.25, 0.3, 24)), red, -0.28, 0, 0); add(g, new T.SphereGeometry(0.25, 24, 16), red, -0.14, 0, 0); for (const z of [-0.1, 0.1]) add(g, across(cyl(0.025, 0.025, 0.5, 8)), M.steel, -0.8, 0, z); },
      laser(g) { add(g, kit.roundedBox(1.2, 0.56, 0.56, 0.08), M.black, -0.72, 0, 0); add(g, across(cyl(0.12, 0.12, 0.14, 20)), M.brass, -0.06, 0, 0); add(g, across(new T.CircleGeometry(0.05, 16).rotateX(-Math.PI / 2)), plain(0xff3a2a, { side: T.DoubleSide }), 0.02, 0, 0, false, false); },
      prism(g) { add(g, box(0.05, 0.95, 0.95), M.black, -0.2, 0, 0); add(g, box(0.06, 0.03, 0.6), M.white, -0.2, 0, 0, false, false); add(g, new T.CylinderGeometry(0.38, 0.38, 0.8, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI), glass(0xbfe3f5, 0.5), 0.12, -0.04, 0, false, false); },
      slits(g) { add(g, box(0.06, 1, 1), M.black, 0, 0, 0); for (const y of [-0.06, 0.06]) add(g, box(0.08, 0.035, 0.6), M.white, 0, y, 0, false, false); },
    };
    const PIECES = { torch: '손전등', led: 'LED', laser: '레이저', prism: '프리즘', slits: '이중 슬릿' }, seatOf = (id) => (SOURCES[id] ? V3(FROM0, AY, 0) : V3(SLOT, AY, 0)), slotOf = (id) => (SOURCES[id] ? 'source' : 'slot');
    const pieces = {}, TRAY = { z: 3.5, step: 1.5 }, trayX = (id) => (Object.keys(PIECES).indexOf(id) - 2) * TRAY.step;
    {
      const g = rig.traits, WIDE = TRAY.step * 5 + 0.1; add(g, box(WIDE, 0.16, 1), M.tray, 0, 0.08, TRAY.z); const text = face(g, WIDE, 0.36, 0, 0.14, TRAY.z + 0.62, 1100); text.mesh.rotation.x = -1;
      const write = () => text.paint('names', (p, w, h) => { p.fillStyle = '#3b3326'; p.fillRect(0, 0, w, h); p.fillStyle = '#f3eedf'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = '700 44px "Noto Serif KR", serif'; for (const [id, one] of Object.entries(PIECES)) p.fillText(one, (trayX(id) / WIDE + 0.5) * w, h / 2); }); write(); rig.writeTray = () => { text.forget(); write(); };
      for (const id of Object.keys(PIECES)) { const one = pieces[id] = new T.Group(); g.add(one); pieceOf[id](one); }
    }
    // the light: a cone before anything stands in it, and a wedge for each colour behind the prism or the slits
    const coneInk = clear(0xffffff, 0.2), cone = add(rig.traits, new T.CylinderGeometry(1, 1, 1, 48, 1, true).rotateZ(-Math.PI / 2), coneInk, 0, 0, 0, false, false); cone.renderOrder = 3;
    const wedges = Array.from({ length: 9 }, () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(24), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 3, 2, 6, 3, 6, 7]); const m = add(rig.traits, g, clear(0xffffff, 0.3), 0, 0, 0, false, false); m.frustumCulled = false; m.renderOrder = 3; return m; });
    // from a line (half high, half wide) at x0 to another at x1, whose middle is `down` lower
    const wedge = (m, x0, h0, w0, x1, h1, w1, down) => { const a = m.geometry.attributes.position; [[x0, h0, w0, 0], [x0, -h0, w0, 0], [x1, -h1, w1, down], [x1, h1, w1, down], [x0, h0, -w0, 0], [x0, -h0, -w0, 0], [x1, -h1, -w1, down], [x1, h1, -w1, down]].forEach(([x, y, z, d], k) => a.setXYZ(k, x, AY + y - d, z)); a.needsUpdate = true; m.visible = true; };
    const THIN = 0.022;   // (the half width of a ray drawn)
    const firstOf = (v) => (ctx.advanced ? v.d0 : WIDTH0);   // mm
    const downOf = (nm, far) => (far - SLOTFAR) * Math.tan(TURN(nm)), longAt = (down, far) => { const a = deg(Math.atan(down / (far - SLOTFAR))) - 3.09; return a > 2.2 ? Math.sqrt(1.425e6 / a) : 0; };   // m; the wavelength (nm) that comes to a place
    // what the light makes on the screen, on a canvas that is `span` metres across, its middle `mid` metres below the axis
    function paintSpot(p, w, h, span, mid, v, least) {
      const s = v.source, far = v.far, px = w / span, cx = w / 2, cy = h / 2 - mid * px, ink = hex(SOURCES[s].ink); p.fillStyle = '#15171f'; p.fillRect(0, 0, w, h);
      const disc = (r, color) => { const fill = p.createRadialGradient(cx, cy, 0, cx, cy, r); fill.addColorStop(0, s === 'laser' ? '#ffd9d2' : color); fill.addColorStop(s === 'laser' ? 0.35 : 0.9, color); fill.addColorStop(1, 'rgba(0,0,0,0)'); p.fillStyle = fill; p.beginPath(); p.arc(cx, cy, r, 0, TAU); p.fill(); };
      if (v.slot === 'none') { p.globalAlpha = s === 'laser' ? 1 : 0.85; disc(Math.max(least, acrossOf(s, far, firstOf(v)) / 2 * px), ink); p.globalAlpha = 1; return; }
      const half = far * Math.tan(SPREAD) * px, wide = Math.max(least, acrossOf('laser', far, firstOf(v)) / 2 * px);
      if (v.slot === 'prism') {
        if (s === 'laser') { const y = cy + downOf(650, far) * px; p.fillStyle = ink; p.beginPath(); p.arc(cx, y, Math.max(5, wide), 0, TAU); p.fill(); return; }
        for (let y = 0; y < h; y++) { const nm = longAt((y + 0.5 - cy) / px, far), bright = nm ? strengthAt(s, nm) ** 0.5 : 0; if (bright < 0.01) continue; p.fillStyle = `rgba(${rgbOf(nm)},${bright})`; p.fillRect(cx - half, y, 2 * half, 1); } return;
      }
      const [r, g, b] = [SOURCES[s].ink >> 16, SOURCES[s].ink >> 8 & 255, SOURCES[s].ink & 255];
      const most = fringe(s, 0); for (let y = 0; y < h; y += 2) { const bright = fringe(s, (y + 1 - cy) / px / (far - SLOTFAR)) / most; p.fillStyle = `rgba(${r},${g},${b},${bright})`; if (s === 'laser') p.fillRect(cx - wide, y, 2 * wide, 2); else p.fillRect(cx - half, y, 2 * half, 2); }
    }
    // how much of the screen the board shows, and how long the mark of its scale is (m)
    const spanOf = (v) => (v.slot === 'prism' ? 0.2 * v.far + 0.1 : v.slot === 'slits' ? 0.06 * (v.far - SLOTFAR) : v.source === 'laser' ? (ctx.advanced ? 0.018 : 0.012) : 5), midOf = (v) => (v.slot === 'prism' ? (downOf(400, v.far) + downOf(700, v.far)) / 2 : 0);
    const niceOf = (x) => { const e = 10 ** Math.floor(Math.log10(x)); return [5, 2, 1].map((k) => k * e).find((k) => k <= x); }, longOf = (m) => (m >= 0.9999 ? `${fix(m, 0)} m` : m >= 0.00999 ? `${fix(m * 100, 0)} cm` : `${fix(m * 1000, 0)} mm`);
    const paintLook = (v) => (p, w, h) => {
      const span = spanOf(v), mark = niceOf(span * 0.3), long = mark / span * w; paintSpot(p, w, h, span, midOf(v), v, 3);
      p.font = '700 38px Georgia, serif'; p.fillStyle = 'rgba(24,26,34,0.72)'; p.fillRect(8, h - 98, Math.max(long, p.measureText(longOf(mark)).width) + 32, 90);   // (to be read on bright light too)
      p.strokeStyle = p.fillStyle = '#f3eedf'; p.lineWidth = 4; p.beginPath(); p.moveTo(24, h - 40); p.lineTo(24, h - 24); p.lineTo(24 + long, h - 24); p.lineTo(24 + long, h - 40); p.stroke(); p.textAlign = 'left'; p.textBaseline = 'alphabetic'; p.fillText(longOf(mark), 24, h - 52);
    };
    // the waves: eight of them, each with its own wavelength and its own beginning (the laser's all alike), going on at one speed
    const ROWS = 8, LAM = 84, WAVEPACE = 130, TORCH = [470, 620, 530, 680, 430, 580, 500, 650], LEDS = [1, 0.985, 1.013, 0.992, 1.015, 1.004, 0.988, 1.009], SHIFT = [0.1, 0.62, 0.35, 0.87, 0.5, 0.02, 0.74, 0.27];
    const paintWaves = (v) => (p, w, h) => {
      p.fillStyle = '#1b1f2b'; p.fillRect(0, 0, w, h); p.lineWidth = 5; p.lineJoin = 'round'; const step = h / ROWS;
      for (let k = 0; k < ROWS; k++) { const s = v.source, long = s === 'laser' ? LAM : s === 'led' ? LAM * LEDS[k] : LAM * TORCH[k] / 650, from = s === 'laser' ? 0 : SHIFT[k], color = s === 'torch' ? `rgb(${rgbOf(TORCH[k])})` : hex(SOURCES[s].ink); p.strokeStyle = color; p.beginPath(); for (let x = 0; x <= w; x += 4) { const y = (k + 0.5) * step - step * 0.34 * Math.cos(TAU * ((x - WAVEPACE * time) / long + from)); if (x) p.lineTo(x, y); else p.moveTo(x, y); } p.stroke(); }
    };

    // ====================================== the picture of the levels (for 'emit' and 'laser') ======================================
    const BOARD = { W: 9.4, H: 3, x: -0.4, left: -5.1 }, levelY = [0.42, 0.42 + META / HIGH * 2, 2.42];   // heights over the board's foot: below, metastable, above
    function levelBoard(parent, y, z) {
      const g = new T.Group(); parent.add(g); g.position.set(BOARD.x, y + BOARD.H / 2, z); add(g, box(BOARD.W + 0.16, BOARD.H + 0.16, 0.08), M.dark, 0, 0, -0.06); const one = face(g, BOARD.W, BOARD.H, 0, 0, 0, 1180); const posts = [-4, 4].map((x) => { const p = post(g, x, -0.12); p.scale.y = y; p.position.y = -BOARD.H / 2 - y / 2; return p; });
      const write = () => one.paint('levels', (p, w, h) => {
        const k = w / BOARD.W; p.fillStyle = '#1b1f2b'; p.fillRect(0, 0, w, h); p.textBaseline = 'middle'; p.lineWidth = 5;
        [['낮은 에너지 준위', '0 eV'], ['준안정 상태', `${fix(META, 2)} eV`], ['높은 에너지 준위', `${fix(HIGH, 2)} eV`]].forEach(([text, e], n) => { const at = h - levelY[n] * k; p.strokeStyle = '#c9cede'; p.beginPath(); p.moveTo(2.2 * k, at); p.lineTo(8.1 * k, at); p.stroke(); p.fillStyle = '#f3eedf'; p.font = `700 ${0.255 * k}px "Noto Serif KR", serif`; p.textAlign = 'left'; p.fillText(text, 0.1 * k, at); p.font = `700 ${0.3 * k}px Georgia, serif`; p.textAlign = 'right'; p.fillText(e, w - 0.1 * k, at); });
      }); write();
      return { group: g, foot: y, set(to) { this.foot = to; g.position.y = to + BOARD.H / 2; for (const p of posts) { p.scale.y = to; p.position.y = -BOARD.H / 2 - to / 2; } }, write() { one.forget(); write(); } };
    }
    // the electrons on it: each goes to the next of the heights it has been given
    const RISE = 7, moving = (list, dt) => { let any = false; for (const e of list) { if (!e.to.length) continue; any = true; const d = e.to[0] - e.y, go = RISE * dt; if (Math.abs(d) <= go) { e.y = e.to.shift(); } else e.y += Math.sign(d) * go; } return any; };

    // ====================================== 'emit': six atoms ======================================
    const EY = 1.5, EX = (k) => -2.75 + k * 1.1, LAMP = -4.1, X0 = LAMP + 0.25, END = 3.6, FLY = 1.6, PITCH = 0.14, ROW = (n) => (n % 2 ? -1 : 1) * Math.ceil(n / 2) * PITCH;   // (the rows fill from the middle outwards)
    const eBoard = levelBoard(rig.emit, 2.85, -1.6), balls = [], ALONEAT = [2.1, 5.4, 0.9, 3.6, 7.2, 4.4], ALONETO = [[0.3, 0.55, 0.78], [-0.45, -0.35, 0.82], [0.1, 0.8, 0.6], [-0.35, 0.25, 0.9], [0.5, -0.3, 0.81], [-0.2, 0.9, 0.39]].map((a) => V3(...a).normalize());
    {
      const g = rig.emit; add(g, box(7, 0.1, 0.7), M.steel, 0, 0.05, 0);
      for (let k = 0; k < 6; k++) { const ink = new T.MeshStandardMaterial({ color: 0x7f8bb0, transparent: true, opacity: 0.5, roughness: 0.6, depthWrite: false }); add(g, cyl(0.04, 0.04, EY - 0.5, 10), M.steel, EX(k), (EY - 0.5) / 2, 0); balls.push({ ball: add(g, new T.SphereGeometry(0.47, 32, 24), ink, EX(k), EY, 0, true, false), ink, core: add(g, new T.SphereGeometry(0.1, 16, 12), M.red, EX(k), EY, 0, false, false) }); balls[k].ball.renderOrder = 2; }
      add(g, kit.roundedBox(1, 1.5, 1.1, 0.1), M.black, LAMP - 0.6, EY, 0); add(g, across(cyl(0.66, 0.66, 0.12, 32)), M.steel, LAMP - 0.06, EY, 0); rig.lampFace = add(g, across(new T.CircleGeometry(0.58, 32).rotateX(-Math.PI / 2)), plain(0xffffff, { side: T.DoubleSide }), LAMP + 0.01, EY, 0, false, false); add(g, box(0.7, EY - 0.7, 0.7), M.dark, LAMP - 0.6, (EY - 0.7) / 2, 0);
      add(g, kit.roundedBox(0.3, 2, 1.5, 0.08), M.dark, END + 0.25, EY, 0); rig.count = face(g, 1.3, 0.9, END + 0.35, EY + 0.15, 0.95, 320); add(g, kit.roundedBox(1.4, 1, 0.12, 0.05), M.dark, END + 0.35, EY + 0.15, 0.84); add(g, cyl(0.05, 0.05, EY - 0.3, 10), M.steel, END + 0.35, (EY - 0.3) / 2, 0.84);
    }
    const eElectrons = swarm(eBoard.group, signShape, electronInk, 6), trains = swarm(rig.emit, trainShape, plain(0xffffff), 30);
    let atoms = [true, false, true, false, true, false]; const eList = atoms.map((up) => ({ y: levelY[up ? 1 : 0], to: [] })); let seen = atoms.map(() => 0);   // atoms: as they are at 0 s; seen: what has happened to each, as drawn
    const spread = (n) => { const order = [0, 2, 4, 1, 3, 5]; return Array.from({ length: 6 }, (_, k) => order.indexOf(k) < n); };
    const meets = (k) => (EX(k) - X0) / FLY, shines = (v) => v.light !== 'none', story = (v) => pass(atoms, shines(v) ? Number(v.sent) : 0, v.light === 'fit');
    const endOf = (v) => (shines(v) ? (END - X0) / FLY : Math.max(0, ...atoms.map((up, k) => (up ? ALONEAT[k] + 2 : 0))));
    const acted = (v, k) => (shines(v) ? (time >= meets(k) ? story(v).steps[k].act : 0) : atoms[k] && time >= ALONEAT[k] ? 1 : 0);   // (1: it has given out a photon; −1: taken one in)
    const stateNow = (v, k) => atoms[k] !== Boolean(acted(v, k));
    function emitStart(v, list) { atoms = list; seen = atoms.map(() => 0); atoms.forEach((up, k) => { const e = eList[k], at = levelY[up ? 1 : 0]; if (Math.abs((e.to.at(-1) ?? e.y) - at) > 1e-6) e.to = up ? [levelY[2], at] : [at]; }); }

    // ====================================== 'laser': the tube between two mirrors ======================================
    const LY = 2.15, LX = (x) => (x / 10 - 0.5) * 6.8, ROD = 0.72, lBoard = levelBoard(rig.laser, 3.35, -1.6); let cavity = createCavity(), laserDue = 0, hung = 0;   // hung: 0 the mirrors in their places … 1 out, in front
    const lAtoms = []; {
      const g = rig.laser; add(g, across(new T.CylinderGeometry(ROD, ROD, 5.7, 40, 1, true)), glass(0xffb3bd, 0.2), 0, LY, 0, false, false).renderOrder = 4; for (const s of [-1, 1]) { add(g, new T.TorusGeometry(ROD, 0.03, 8, 48).rotateY(Math.PI / 2), M.steel, s * 2.85, LY, 0); add(g, box(0.16, LY - ROD, 0.5), M.steel, s * 2.5, (LY - ROD) / 2, 0); }
      rig.mirrors = new T.Group(); g.add(rig.mirrors); rig.discs = new T.Group(); rig.mirrors.add(rig.discs); rig.poles = []; add(rig.mirrors, box(7.3, 0.1, 0.3), M.brass, 0, 0.06, 0.75);
      for (const s of [-1, 1]) { const part = s > 0, disc = rig[part ? 'partInk' : 'fullInk'] = new T.MeshStandardMaterial({ color: part ? 0xcfe0f2 : 0xe6ebf2, roughness: 0.15, metalness: 0.2, transparent: part, opacity: part ? 0.5 : 1 }); add(rig.discs, across(cyl(0.95, 0.95, 0.12, 48)), disc, s * 3.48, LY, 0); add(rig.discs, new T.TorusGeometry(0.97, 0.06, 10, 48).rotateY(Math.PI / 2), part ? M.steel : M.dark, s * 3.48, LY, 0); if (!part) add(rig.discs, across(cyl(0.97, 0.97, 0.08, 48)), M.dark, s * 3.58, LY, 0); rig.poles.push(add(rig.mirrors, cyl(0.06, 0.06, 1, 10), M.steel, s * 3.48, 0, 0)); add(rig.mirrors, box(0.24, 0.1, 0.9), M.brass, s * 3.48, 0.06, 0.4); }
      add(g, kit.roundedBox(4.4, 0.5, 0.9, 0.06), M.black, 0, 0.3, 0); rig.glowInk = plain(0xffffff); add(g, box(4.1, 0.04, 0.6), rig.glowInk, 0, 0.57, 0, false, false);
      rig.knob = new T.Group(); g.add(rig.knob); rig.knob.position.set(0, 0.45, 2.1); add(g, kit.roundedBox(2.2, 0.9, 0.7, 0.08), M.dark, 0, 0.45, 1.7); add(rig.knob, cyl(0.28, 0.3, 0.2, 28).rotateX(Math.PI / 2), M.steel, 0, 0, 0.06); add(rig.knob, box(0.06, 0.24, 0.04), M.red, 0, 0.14, 0.17, false); cable(g, [[1.1, 0.3, 1.6], [1.7, 0.12, 1.3], [2.3, 0.2, 0.6], [2.1, 0.3, 0.2]], M.cable);
      for (let k = 0; k < 4; k++) add(g, cyl(0.035, 0.035, 0.04, 10).rotateX(Math.PI / 2), M.white, Math.sin((-135 + 90 * k) * Math.PI / 180) * 0.4, 0.45 + Math.cos((-135 + 90 * k) * Math.PI / 180) * 0.4, 2.08, false, false);
      for (const ink of [0x8f9bc4, 0xffb03a, 0x9be05a]) lAtoms.push(swarm(g, new T.SphereGeometry(0.075, 14, 10), mat(ink), ATOMS));
      rig.rays = [-1.8, -0.9, 0, 0.9, 1.8].map(() => { const a = kit.arrow(0x8fe05a, 0.045); g.add(a); return a; });
      rig.out = add(g, across(cyl(0.3, 0.3, 1.6, 24)), clear(0xff3a30, 0.2), 4.4, LY, 0, false, false); rig.out.renderOrder = 3;
    }
    const lElectrons = swarm(lBoard.group, signShape, electronInk, ATOMS), lTrains = swarm(rig.laser, trainShape, plain(LIGHTS.fit.ink), 170), lAside = swarm(rig.laser, trainShape, plain(LIGHTS.fit.ink, { transparent: true, opacity: 0.55 }), 60), lList = cavity.atoms.map(() => ({ y: levelY[0], to: [], level: 0 }));
    const lSpot = (k) => [2.36 + (k % 30) * 0.194 - BOARD.W / 2, Math.floor(k / 30) * 0.17 + 0.09];
    function laserStart() { cavity = createCavity(); laserDue = 0; lList.forEach((e) => { e.y = levelY[0]; e.to = []; e.level = 0; }); }

    // ====================================== 'fiber': a fibre cut open ======================================
    const FY = 2.5, CORE = 0.9, CLAD = 0.28, COAT = 0.24, F0 = -2.4, F1 = 3.1, CUT = 0.7, ARM = 1.5, TAG = FY - 1.35;   // CUT: where the middle is left out; TAG: how high the names of the layers stand
    {
      const g = rig.fiber, long = F1 - F0, mid = (F0 + F1) / 2, half = (r, ink, depth) => add(g, new T.CylinderGeometry(r, r, long, 40, 1, false, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), ink, mid, FY, depth, false, true);   // (cut along its middle: the far half)
      half(CORE / 2 + CLAD + COAT, mat(0x4a4e5c), -0.02); half(CORE / 2 + CLAD, mat(0x8fb7d9), 0); half(CORE / 2, mat(0xd9eefb), 0.02);
      const band = (y, h, ink, z) => add(g, box(long, h, 0.02), plain(ink), mid, FY + y, z, false, false); band(0, CORE, 0x35506b, 0.02); for (const s of [-1, 1]) { band(s * (CORE + CLAD) / 2, CLAD, 0x6d8fae, 0.02); band(s * (CORE / 2 + CLAD + COAT / 2), COAT, 0x2c2f3a, 0.02); }
      for (const [x, y] of [[-0.95, -0.28], [0.2, -(CORE + CLAD) / 2], [1.45, -CORE / 2 - CLAD - COAT / 2]]) { add(g, cyl(0.014, 0.014, FY + y - TAG, 6), M.white, x, (FY + y + TAG) / 2, 0.08, false, false); add(g, new T.SphereGeometry(0.045, 10, 8), M.white, x, FY + y, 0.08, false, false); }
      for (const d of [-0.1, 0.1]) add(g, new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 13 }, (_, k) => V3(CUT + d + 0.07 * Math.sin(k / 12 * TAU), FY + (k / 12 - 0.5) * (CORE + 2 * CLAD + 2 * COAT + 0.3), 0.06))), 40, 0.03, 6), M.white, 0, 0, 0, false, false); add(g, box(0.2, CORE + 2 * CLAD + 2 * COAT, 0.03), plain(0xe9e2d4), CUT, FY, 0.035, false, false);
      for (const x of [F0 + 0.7, F1 - 0.5]) { add(g, cyl(0.07, 0.07, FY - 0.9, 10), M.steel, x, (FY - 0.9) / 2, -0.25); add(g, cyl(0.35, 0.38, 0.1, 24), M.dark, x, 0.05, -0.25); }
      rig.sender = new T.Group(); g.add(rig.sender); rig.sender.position.set(F0, FY, 0.05); add(rig.sender, kit.roundedBox(1.1, 0.5, 0.5, 0.08), M.black, -ARM - 0.5, 0, 0); add(rig.sender, across(cyl(0.1, 0.1, 0.12, 16)), M.brass, -ARM + 0.08, 0, 0);
      add(g, cyl(0.06, 0.06, FY - 1.43, 10), M.steel, F0 - 0.82, (FY - 1.43) / 2, -0.35); add(g, cyl(0.35, 0.38, 0.1, 24), M.dark, F0 - 0.82, 0.05, -0.35); const arc = Array.from({ length: 31 }, (_, k) => { const a = Math.PI + rad(k * 2); return V3(F0 + (ARM + 0.15) * Math.cos(a), FY + (ARM + 0.15) * Math.sin(a), -0.35); }); add(g, new T.TubeGeometry(new T.CatmullRomCurve3(arc), 50, 0.035, 8), M.brass, 0, 0, 0); for (let k = 0; k <= 6; k++) { const a = Math.PI + rad(k * 10), d = V3(Math.cos(a), Math.sin(a), 0); lay(add(g, cyl(0.02, 0.02, 1, 6), M.dark, 0, 0, 0, false), V3(F0, FY, -0.34).addScaledVector(d, ARM + 0.08), V3(F0, FY, -0.34).addScaledVector(d, ARM + 0.24)); }
      add(g, kit.roundedBox(0.7, 1.5, 0.9, 0.08), M.black, F1 + 0.95, FY, 0); rig.takerInk = plain(0x3a4057); add(g, box(0.06, 1.1, 0.6), rig.takerInk, F1 + 0.58, FY, 0, false, false); add(g, box(0.5, FY - 0.7, 0.5), M.dark, F1 + 0.95, (FY - 0.7) / 2, 0);
      const s = rig.signal = new T.Group(); g.add(s); s.position.set(0.1, 5.35, -1.4); add(s, box(8.2 + 0.16, 2.6 + 0.16, 0.08), M.dark, 0, 0, -0.06); rig.signalFace = face(s, 8.2, 2.6, 0, 0, 0, 1000); rig.signalPosts = [-3.4, 3.4].map((x) => post(s, x, -0.12));
    }
    rig.normal = add(rig.fiber, cyl(0.014, 0.014, 1, 6), M.white, 0, 0, 0, false, false); rig.edge = add(rig.fiber, cyl(0.02, 0.02, 1, 6), plain(0xffd38a), 0, 0, 0, false, false);
    const rayInk = plain(0xff3a30), dimInk = plain(0xff8a80, { transparent: true, opacity: 0.35, depthWrite: false }), rays = Array.from({ length: 26 }, () => { const m = add(rig.fiber, cyl(0.035, 0.035, 1, 8), rayInk, 0, 0, 0, false, false); m.renderOrder = 5; return m; }), leakInks = Array.from({ length: 10 }, () => clear(0xff3a30, 0.5));
    let took = [];   // the angles the light was put in at, each from its moment on (ns), with what becomes of light put in so
    const putIn = (from) => { const v = vals(), one = [from, v.angle, fiberAt(v.angle, v.made)]; if (from <= 0) took = [one]; else { if (took.at(-1)[0] === from) took.pop(); took.push(one); } };
    // the light that comes out at t: put in at an angle that was held then, each angle with its own time on the way
    const gotAt = (v, t) => took.some(([from, , f], k) => { const back = t - f.time; return f.total && back >= from && back < (k + 1 < took.length ? took[k + 1][0] : Infinity) && bitAt(v.signal, back); });
    const SPAN = 90;   // ns
    const paintSignal = (v, now) => (p, w, h) => {
      p.fillStyle = '#1b1f2b'; p.fillRect(0, 0, w, h); const x0 = 210, x1 = w - 24, X = (t) => x0 + t / SPAN * (x1 - x0); p.textBaseline = 'middle'; p.lineJoin = 'round';
      [['보낸 신호', '#ffd38a', (t) => bitAt(v.signal, t)], ['받은 신호', '#8fd6a0', (t) => gotAt(v, t)]].forEach(([text, color, on], n) => {
        const low = h * (n ? 0.9 : 0.42), high = low - h * 0.24; p.fillStyle = '#f3eedf'; p.font = '700 40px "Noto Serif KR", serif'; p.textAlign = 'left'; p.fillText(text, 16, (low + high) / 2);
        p.strokeStyle = 'rgba(243,238,223,0.3)'; p.lineWidth = 2; p.beginPath(); p.moveTo(x0, low); p.lineTo(x1, low); p.stroke(); p.strokeStyle = color; p.lineWidth = 6; p.beginPath(); p.moveTo(X(0), low); let was = false; for (let t = 0; t <= Math.min(now, SPAN) + 1e-9; t += 0.25) { const is = on(t); if (is !== was) { p.lineTo(X(t), was ? high : low); p.lineTo(X(t), is ? high : low); was = is; } p.lineTo(X(t), is ? high : low); } p.stroke();
        if (!n) { p.font = '700 38px Georgia, serif'; p.textAlign = 'center'; [...SIGNALS[v.signal]].forEach((one, k) => { p.fillStyle = now >= k * BIT ? '#ffd38a' : 'rgba(243,238,223,0.45)'; p.fillText(one, X((k + 0.5) * BIT), high - h * 0.075); }); }
      });
      p.strokeStyle = GOLD; p.lineWidth = 3; p.setLineDash([8, 8]); p.beginPath(); p.moveTo(X(Math.min(now, SPAN)), 10); p.lineTo(X(Math.min(now, SPAN)), h - 10); p.stroke(); p.setLineDash([]);
    };

    // ====================================== where everything stands ======================================
    function place() {
      const v = vals(), up = tall(), low = S.squat(); for (const id of Object.keys(rig)) if (['traits', 'emit', 'laser', 'fiber'].includes(id)) rig[id].visible = v.scene === id;
      rig.wall.position.x = FROM0 + v.far; for (const id of Object.keys(PIECES)) { const one = pieces[id], used = v.source === id || v.slot === id, held = grab && grab.piece === id && grab.to; one.position.copy(held ? grab.to : used ? seatOf(id) : V3(trayX(id) + (SOURCES[id] ? 0.45 : 0), 0.62, TRAY.z)); one.scale.setScalar(used || held ? 1 : 0.8); }
      const both = v.waves; looks.look.group.position.set(low ? 6.1 : up || both ? -2.75 : -0.2, low ? AY : 7.45, low ? 2 : -2); looks.waves.group.position.set(low ? 10.7 : 1.85, low ? AY : 7.45, low ? 2 : -2); looks.waves.group.visible = looks.waves.post.visible = both && !fromTop(); looks.look.group.visible = looks.look.post.visible = !fromTop();
      for (const id of ['look', 'waves']) { const { group, post: p, h } = looks[id]; stand(p, group.position.y - h / 2); p.position.x = group.position.x; p.position.z = group.position.z - 0.15; }
      eBoard.group.visible = lBoard.group.visible = v.levels && !fromTop(); rig.signal.visible = !fromTop(); eBoard.set(up ? 3.75 : 2.85); lBoard.set(up ? 3.75 : low ? 3.95 : 3.35); rig.signal.position.y = up ? 6.15 : 5.35; for (const p of rig.signalPosts) { p.scale.y = rig.signal.position.y - 1.3; p.position.y = -1.3 - p.scale.y / 2; } rig.knob.rotation.z = (135 - 90 * Object.keys(PUMPS).indexOf(v.pump)) * Math.PI / 180; rig.sender.rotation.z = rad(v.angle);
      stepNow = isTraits(v) ? (waving(v) ? LAM / 8 / WAVEPACE : 1e-6) : isFiber(v) ? 0.5 : stepNow;
    }
    function sight() {   // the points the picture must hold
      const v = vals(), up = tall(), low = S.squat(), top = fromTop(), shown = v.levels && !top;
      const boardAt = (one, bare) => { const y = shown ? one.foot + 3.1 : bare, left = V3(-5.1, y, -1.6); left.clear = shown && !up && !low; return [left, V3(4.3, y, -1.6)]; };   // (clear: to stand to the right of the list of values)
      if (isTraits(v)) return [V3(-5.5, 0, 0), V3(-3.8, 0, 4.1), V3(3.9, 0, 4.1), V3(4, 0, 0), ...(top ? [V3(-4, AY, -2.3), V3(4, AY, -2.3)] : low ? [V3(v.waves ? 13.3 : 7.8, AY - 1.7, 2), V3(v.waves ? 13.3 : 7.8, AY + 1.9, 2), V3(3.8, AY + 2.3, 0)] : [V3(-4.5, 9.25, -2), V3(4.5, 9.25, -2)])];
      if (isEmit(v)) return [V3(-5.2, 0, 0.6), V3(4.7, 0, 1), ...boardAt(eBoard, 2.7)];
      if (isLaser(v)) return [V3(-4.2, 0, 2.3), V3(4.2, 0, 2.3), V3(5.1, LY, 0), ...boardAt(lBoard, 3.2)];
      return [V3(-4.6, 0.3, 0.6), V3(4.5, 0, 0.6), V3(-4, top ? 3.4 : rig.signal.position.y + 1.4, -1.4), V3(4.2, top ? 3.4 : rig.signal.position.y + 1.4, -1.4), ...(up ? [] : [V3(-4.5, 2.5, 0)])];
    }
    const FROM = () => [isTraits(vals()) ? -0.42 : isFiber(vals()) ? 0.12 : 0.2, 1.32];
    function frame(turn) {   // the camera is drawn back or up until the arrangement just fills the clear part of the screen (as Q-09 to Q-11)
      const up = tall(), c = view.renderer.domElement, H = c.clientHeight || innerHeight, fixed = ctx.view.kind === 'fixed', [theta, phi] = fixed ? view.FIXED[ctx.view.dir] : FROM(), pts = sight(), ky = S.upward(), kx = S.across(), low = H < 500;
      const top = 1 - 2 * (up ? 162 : low ? 72 : 100) / H, foot = -1 + 2 * (up ? (isEmit(vals()) || isFiber(vals()) ? 195 : 225) + (c.clientWidth > 600 ? 65 : 0) : low ? 92 : 130) / H, left = up ? (isTraits(vals()) ? -0.8 : isLaser(vals()) ? -0.84 : -0.94) : low ? -0.6 : -0.78, right = up ? 0.97 : 0.92;
      const LIST = -0.42 - left;   // (how much further right the board of levels begins)
      const away = V3(Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta)), side = V3(Math.cos(theta), 0, -Math.sin(theta)), rise = away.clone().cross(side), at = pts.reduce((sum, p) => sum.add(p), V3()).divideScalar(pts.length), d = V3(); let r = 24;
      for (let n = 0; n < 40; n++) {
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { d.copy(p).sub(at); const deep = Math.max(1, r - d.dot(away)), x = d.dot(side) / deep / kx, y = d.dot(rise) / deep / ky; x0 = Math.min(x0, p.clear ? x - LIST : x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        at.addScaledVector(side, ((x0 + x1) / 2 - (left + right) / 2) * kx * r * 0.7).addScaledVector(rise, ((y0 + y1) / 2 - (top + foot) / 2) * ky * r * 0.7); r *= Math.max((x1 - x0) / (right - left), (y1 - y0) / (top - foot), 0.2) ** 0.8;
      }
      view.look({ target: at.toArray(), r: r / (up ? 1.3 : 1), ...(turn && { theta: FROM()[0], phi: FROM()[1] }) });
    }

    // ====================================== time ======================================
    const sayAt = () => (isTraits(vals()) ? V3(0, 1, 4.2) : isEmit(vals()) ? V3(0, 0.2, 1) : isLaser(vals()) ? V3(0, 1.1, 2.3) : V3(0.4, 1, 0.5));
    const ended = (v) => (isEmit(v) ? time >= endOf(v) - 1e-6 : isFiber(v) ? time * NS >= SPAN - 1e-6 : false);
    function toZero() { const v = vals(); time = 0; ctx.seek(0); moved = true; judged = false; since = true; if (isEmit(v)) emitStart(v, atoms); if (isLaser(v)) { laserStart(); heldAt = askedAt = 0; turns.length = 0; seenM.in = seenM.out = null; } if (isFiber(v)) { putIn(-1e9); lit4 = 0; asked4 = -1e9; } idle(); }
    // nothing would move (no light, and no atom that could give any out; the waves put away): the clock does not go either
    const waving = (v) => v.waves && !fromTop();   // ('traits': the waves are all that moves, and they are not seen from above)
    const quiet = (v) => isLaser(v) && v.pump === 'off' && !cavity.photons.length && cavity.atoms.every((a) => !a.level) && cavity.past.slice(-21).every((one) => !one.up && !one.inside);   // ('laser': the supply off and everything come down, for as long as the means look back)
    function idle() { const v = vals(); ctx.setPlayable(!(isEmit(v) && endOf(v) === 0) && !(isTraits(v) && !waving(v)) && !quiet(v)); nextStep(); }
    function nextStep() { const v = vals(); if (isLaser(v)) stepNow = quiet(v) ? 1e-6 : 0.2; if (!isEmit(v)) return; const marks = [...(shines(v) ? atoms.map((_, k) => meets(k) + 0.25) : atoms.map((up, k) => (up ? ALONEAT[k] + 0.35 : 0))), endOf(v)].filter((t) => t > time + 1e-3).sort((a, b) => a - b); stepNow = marks.length ? marks[0] - time : 1e-6; }
    ctx.on('play', (on) => { if (on && ended(vals())) toZero(); });
    ctx.on('tick', (t) => {
      const v = vals(), gone = t - time; time = t; moved = true; if (isFiber(v)) look4(v, gone * NS);
      if (isLaser(v)) { const set = { W: PUMPS[v.pump], mirrors: v.mirrors === 'in', R: v.back / 100 }; let n = 0; while (laserDue < t - 1e-6 && n++ < 60) { cavity.step(set); laserDue += DT; } watch(v); if (quiet(v)) { ctx.setPlaying(false); idle(); } }
      if (ended(v)) { time = isEmit(v) ? endOf(v) : SPAN / NS; ctx.seek(time); ctx.setPlaying(false); if (!judged) { judged = true; if (isEmit(v) && shines(v)) passed(v); } } nextStep();
    });
    // ---------- predictions ----------
    let judged = false, since = true;   // judged: this run has been looked at; since: it was begun after the prediction was made
    const fold = () => (tall() ? '<br>' : ' ');   // (a long word is folded on an upright phone)
    function tell(id, answer, why) { const mine = vals()[id]; answers[id] = answer; ctx.set(id, mine); flow.say(`${mine === answer ? '예측이 맞았습니다' : '예측과 다릅니다'}${fold()}(${why})`, sayAt(), 5); }   // (set again: an open panel is drawn with the answer marked)
    function forget(all) { for (const id of Object.keys(answers)) if (all || answers[id]) { answers[id] = ''; if (vals()[id]) flow.set(id, ''); } }   // (a choice that has had no answer yet stays)
    // ---------- 'emit': the light has passed ----------
    const outs = new Map(), noted = [];   // outs: with six photons of 694 nm, how many came out by how many atoms were metastable; noted: the lines of the table
    function passed(v) {
      const n = Number(v.sent), out = story(v).out; if (v.light === 'fit' && n === 6) outs.set(atoms.filter(Boolean).length, out);
      if (!v.passQ || answers.passQ || !since) return;
      if (out > n) tell('passQ', 'more', `광자 ${n}개를 쪼여 ${out}개가 나옴`); else flow.say(v.light === 'fit' ? `낮은 준위의 원자가 광자를 흡수했습니다.${fold()}준안정 상태의 원자를 늘려 보세요` : `620 nm의 빛은 이 원자와 에너지를 주고받지 않습니다.${fold()}694 nm로 해 보세요`, sayAt(), 5);
    }
    function record2() {   // the same light and the same atoms: one line
      const v = vals(); if (!isEmit(v)) return; if (!shines(v) || v.sent !== '6') { flow.say('광자 6개를 쪼여야 기록할 수 있습니다', sayAt(), 2.5); return; } if (!ended(v)) { flow.say('빛이 다 지나간 뒤에 기록할 수 있습니다', sayAt(), 2.5); return; }
      const ups = atoms.filter(Boolean).length, row = [String(LIGHTS[v.light].nm), String(ups), String(6 - ups), '6', String(story(v).out)], was = noted.findIndex((one) => one[0] === row[0] && one[1] === row[1]); if (was >= 0) noted.splice(was, 1); noted.push(row); if (noted.length > 9) noted.shift();
      const t = ctx.tables.log2; t.rows.splice(0, t.rows.length, ...noted.slice(0, -1)); t.add(row); flow.say('기록 표에 적었습니다', sayAt(), 2);
    }
    // ---------- 'traits': what has been measured ----------
    const tried = { torch: new Map(), led: new Map(), laser: new Map() }, kept = []; const written = (s, far, first) => (s === 'laser' ? `${fix(shownAcross(s, far, first) * 1000, 1)} mm` : `${fix(shownAcross(s, far) * 100, 0)} cm`);   // tried: the sources seen, each with the distances its light was measured at, and how wide it was as it left
    const seenS = new Set();
    function noteFar() { const v = vals(); if (!isTraits(v)) return; seenS.add(v.source); if (v.slot === 'none') tried[v.source].set(v.far, firstOf(v)); }
    function record1() {   // the same source at the same distance: the other cells of its line
      const v = vals(); if (!isTraits(v)) return; const first = v.source === 'laser' ? firstOf(v) : 0; let one = kept.find((k) => k.source === v.source && k.far === v.far && k.first === first); if (!one) { one = { source: v.source, far: v.far, first, cells: ['', '', ''] }; kept.push(one); if (kept.length > 9) kept.shift(); }
      if (v.slot === 'none') one.cells[0] = written(v.source, v.far, first); if (v.slot === 'prism') one.cells[1] = SOURCES[v.source].waves; if (v.slot === 'slits') one.cells[2] = v.source === 'laser' ? `간격 ${fix(fringeGap(v.far), 1)} mm` : '생기지 않음';
      write1(); flow.say('기록 표에 적었습니다', sayAt(), 2);
    }
    const refill = (id, rows) => { const t = ctx.tables[id], end = rows.at(-1); t.rows.splice(0, t.rows.length, ...rows.slice(0, -1)); if (end) t.add(end); else t.clear(); };   // (a table written anew)
    const write1 = () => refill('log1', kept.map((k) => [SOURCES[k.source].name, fix(k.far, 1), k.first ? String(k.first) : '–', ...k.cells]));
    ctx.on('action', (id) => { if (id === 'rec1') record1(); if (id === 'rec2') record2(); if (id === 'rec3') record3(); if (id === 'rec4') record4(); });
    ctx.on('wipe', (id) => { if (id === 'log1') { kept.length = 0; for (const one of Object.values(tried)) one.clear(); noteFar(); } if (id === 'log2') { noted.length = 0; outs.clear(); } if (id === 'log3') jotted.length = 0; if (id === 'log4') angles.clear(); moved = true; });   // (the points of the graph go with the lines)
    // ---------- 'laser': what has been held long enough to be read ----------
    const SETTLE = 20, WORDS = { off: '끄기', low: '약하게', mid: '중간', high: '세게' }, turns = [], jotted = [], seenM = { in: null, out: null }; let heldAt = 0, askedAt = 0, urged = false;   // heldAt: when the supply or the mirrors were last changed; turns: every such time; seenM: for the prediction, the last mean with the mirrors in and out
    function turned(id) { if (time > 0) turns.push(time); heldAt = time; urged = false; if (id !== 'mirrors') seenM.in = seenM.out = null; }
    function watch(v) {
      if (!v.mirrorQ || answers.mirrorQ || v.pump !== 'high') return; const from = Math.max(heldAt, askedAt); if (time - from < SETTLE) return;
      const first = seenM[v.mirrors] === null, other = v.mirrors === 'in' ? 'out' : 'in'; seenM[v.mirrors] = Number(fix(cavity.mean().rate, 1));
      if (seenM[other] === null) { if (first) flow.say(`이제 거울을 ${v.mirrors === 'in' ? '빼고' : '끼우고'} 20초를 지켜보세요`, sayAt(), 4); return; }
      if (seenM.in >= 1 && seenM.in > 2 * seenM.out) tell('mirrorQ', 'down', `1초에 나온 광자: 끼웠을 때 ${fix(seenM.in, 1)}개, 뺐을 때 ${fix(seenM.out, 1)}개`);
      else if (!urged && time - from > SETTLE + 10) { urged = true; flow.say(`차이가 뚜렷하지 않습니다.${fold()}거울을 ${v.mirrors === 'in' ? '빼고' : '끼우고'} 20초를 더 지켜보세요`, sayAt(), 4); }
    }
    function record3() {   // the same supply and the same mirrors (and as much sent back): one line
      const v = vals(); if (!isLaser(v)) return; if (time - heldAt < SETTLE) { flow.say('바꾸고 20초가 지난 뒤에 기록할 수 있습니다', sayAt(), 2.5); return; }
      const m = cavity.mean(), row = [WORDS[v.pump], v.mirrors === 'in' ? '끼움' : '뺌', v.mirrors === 'in' ? v.back : '–', fix(m.up, 0), fix(m.low, 0), fix(m.inside, 0), fix(m.rate, 1)], was = jotted.findIndex((one) => one.slice(0, 3).join() === row.slice(0, 3).join()); if (was >= 0) jotted.splice(was, 1); jotted.push(row); if (jotted.length > 8) jotted.shift();
      refill('log3', jotted); flow.say('기록 표에 적었습니다', sayAt(), 2);
    }
    // ---------- 'fiber': the angles tried ----------
    const angles = new Map(), passedAt = new Set(), failedAt = new Set(); let lit4 = 0, asked4 = -1e9;   // angles: the lines of the table; passedAt, failedAt: for the prediction, the angles at which light has had the time to come out, and has or has not; lit4: for how long it has (ns)
    function look4(v, gone) {
      if (!v.angleQ || answers.angleQ || gone <= 0) return; const f = fiberAt(v.angle, v.made), now = Math.min(time * NS, SPAN), back = now - f.time; if (back < Math.max(took.at(-1)[0], asked4) || !bitAt(v.signal, back)) return;
      const was = lit4; lit4 += gone; if (was >= 5 || lit4 < 5) return; (f.total ? passedAt : failedAt).add(v.angle);
      const ok = [...passedAt].sort((a, b) => a - b), wide = ok.length > 1 && ok.at(-1) - ok[0] >= 10;
      if (wide && failedAt.size) tell('angleQ', 'stop', `${ok[0]}°와 ${ok.at(-1)}°는 전달됨, ${Math.min(...failedAt)}°는 전달되지 않음`);
      else flow.say(f.total ? (wide ? '각을 더 키워 보세요' : `신호가 그대로 전달되었습니다.${fold()}각을 10° 넘게 바꾸어 보세요`) : `신호가 전달되지 않았습니다.${fold()}더 작은 각과 견주어 보세요`, sayAt(), 4);
    }
    function record4() {
      const v = vals(); if (!isFiber(v)) return; const f = fiberAt(v.angle, v.made), key = (v.made === 'glass' ? 100 : 0) + v.angle; angles.delete(key); if (angles.size > 9) angles.delete(angles.keys().next().value);
      angles.set(key, [FIBERS[v.made].name, String(v.angle), v.angle ? meetsText(v, f)[0] : '–', atEdge(v, f), f.total ? fix(f.time, 1) : '–', f.total ? '전달됨' : '전달되지 않음']); write4(); flow.say('기록 표에 적었습니다', sayAt(), 2);
    }
    const write4 = () => refill('log4', [...angles].sort((a, b) => a[0] - b[0]).map((one) => one[1]));   // (the plastic fibre's first)
    const meetsText = (v, f) => { const a = deg(f.meets), c = deg(criticalOf(FIBERS[v.made])), d = fix(a, 1) === fix(c, 1) ? 2 : 1; return [fix(a, d), fix(c, d)]; };   // the angle at the edge and the critical angle (°): one more digit where they would look alike
    const atEdge = (v, f) => (!v.angle ? '닿지 않음' : f.total ? '전반사' : '일부만 반사');
    const flow = createFlow({ ctx, T, stage: S, view, names: L, tip: L.tip, again: () => { moved = true; }, on: {
      scene() { ctx.setPlaying(false); grab = null; forget(true); place(); toZero(); noteFar(); frame(true); },
      change(id) {
        const v = vals();
        if (id === 'up') { const now = atoms.map((_, k) => stateNow(v, k)); if (now.filter(Boolean).length !== Number(v.up) || time) { ctx.setPlaying(false); emitStart(v, spread(Number(v.up))); toZero(); } }
        if (id === 'light' || id === 'sent') { ctx.setPlaying(false); toZero(); }
        if (id === 'angle') lit4 = 0;
        if (id === 'angleQ') { answers.angleQ = ''; lit4 = 0; asked4 = time * NS; passedAt.clear(); failedAt.clear(); if (v.angleQ) flow.say('재생하면서 송신기를 여러 각으로 돌려 보세요', sayAt(), 4); }
        if (id === 'angle' && took.at(-1)[1] !== v.angle) putIn(time ? time * NS : -1e9);
        if (id === 'signal' || id === 'made') { ctx.setPlaying(false); toZero(); } if (id === 'made') { passedAt.clear(); failedAt.clear(); }
        if (id === 'pump' || id === 'mirrors' || id === 'back') { turned(id); idle(); }
        if (id === 'mirrorQ') { answers.mirrorQ = ''; askedAt = time; seenM.in = seenM.out = null; urged = false; if (v.mirrorQ) flow.say('"세게"에서 거울을 끼울 때와 뺄 때를 20초씩 지켜보세요', sayAt(), 4); }
        if (id === 'passQ') { answers.passQ = ''; since = ended(v) || !time; if (v.passQ) flow.say('694 nm의 빛을 쪼여 확인해 보세요', sayAt(), 3); }
        place(); if (isTraits(v)) { noteFar(); idle(); } if (id === 'waves' || id === 'levels') frame(false);
      },
      mode(advanced) {   // what belongs to the advanced mode alone is let go, and what was measured with it (whichever scene is open)
        const v = { ...vals() };   // (as it was)
        if (!advanced) {
          const anew = isLaser(v) && v.back !== '50' || isFiber(v) && v.made !== 'plastic'; flow.set('d0', WIDTH0); flow.set('back', '50'); flow.set('made', 'plastic');
          const sift = (list, ok) => { const left = list.filter(ok), gone = left.length < list.length; if (gone) list.splice(0, list.length, ...left); return gone; };
          if (sift(kept, (k) => !k.first || k.first === WIDTH0)) write1(); for (const [far, first] of tried.laser) if (first !== WIDTH0) tried.laser.delete(far);
          if (sift(jotted, (row) => row[2] === '50' || row[2] === '–')) refill('log3', jotted);
          let glass = false; for (const key of [...angles.keys()]) if (key >= 100) { angles.delete(key); glass = true; } if (glass) write4(); if (v.made !== 'plastic') { passedAt.clear(); failedAt.clear(); }
          if (anew) { ctx.setPlaying(false); toZero(); }
        }
        noteFar(); place(); frame(false); idle();
      },
      reset() { forget(false); toZero(); },
    } });
    ctx.on('view', () => { place(); frame(false); idle(); });
    document.fonts?.load('700 44px "Noto Serif KR"', '레이저준위신호').then(() => { rig.writeTray(); eBoard.write(); lBoard.write(); rig.count.forget(); rig.signalFace.forget(); moved = true; });

    // ====================================== dragging and pressing ======================================
    const facing = new T.Plane(), spare = V3(), hit = V3(), SLIDE = 2.6, SINK = 1.05;
    const near = (r, a, b = a) => Math.sqrt(r.distanceSqToSegment(a, b));
    const MIRROR = (s) => V3(s * 3.48, LY - hung * SINK, hung * SLIDE), hang = () => { rig.mirrors.position.z = hung * SLIDE; rig.discs.position.y = -hung * SINK; for (const p of rig.poles) stand(p, LY - 0.95 - hung * SINK); };   // (out: in front of the tube, and lower)
    view.setTool({
      pick(r) {
        const v = vals(), more = tall() ? 0.12 : 0, list = [];
        if (isTraits(v)) {
          const wx = rig.wall.position.x; list.push({ id: 'far', at: V3(wx, AY, 0), d: Math.min(near(r, V3(wx, 0.4, 0), V3(wx, AY + 2.2, 0)), near(r, V3(wx, AY, -2.1), V3(wx, AY, 2.1))) - 0.5 });
          for (const id of Object.keys(PIECES)) { const at = pieces[id].position.clone(); list.push({ id: slotOf(id), piece: id, at, d: near(r, at.clone().add(V3(SOURCES[id] ? -0.9 : 0, 0, 0)), at) - 0.45 - more }); }
        } else if (isEmit(v)) { balls.forEach((_, k) => list.push({ id: 'up', k, press: V3(EX(k), EY + 0.5, 0), d: near(r, V3(EX(k), EY, 0)) - 0.5 - more })); list.push({ id: 'shine', press: V3(LAMP - 0.4, EY + 1, 0), d: near(r, V3(LAMP - 0.8, EY, 0), V3(LAMP - 0.2, EY, 0)) - 0.8 }); } else if (isLaser(v)) { list.push({ id: 'pump', press: V3(0, 1, 2.1), d: near(r, V3(-0.5, 0.45, 2.1), V3(0.5, 0.45, 2.1)) - 0.5 - more }); for (const s of [-1, 1]) list.push({ id: 'mirrors', at: MIRROR(s), d: near(r, MIRROR(s)) - 0.95 }); } else if (!fromTop()) { const a = Math.PI + rad(v.angle), d = V3(Math.cos(a), Math.sin(a), 0), P = V3(F0, FY, 0.05); list.push({ id: 'angle', at: P, d: near(r, P.clone().addScaledVector(d, ARM), P.clone().addScaledVector(d, ARM + 1)) - 0.45 - more }); }
        const best = list.sort((a, b) => a.d - b.d)[0]; return best && best.d < 0 ? best : null;
      },
      cursor: (grip) => (grip ? (grip.press ? 'pointer' : 'grab') : ''),
      start(grip, r) {
        grab = { ...grip }; if (grip.press) return true;
        if (grip.id === 'far') { const x = S.along(r, grip.at, XX); if (x === null) { grab = null; return false; } grab.x0 = x; grab.v0 = vals().far; return true; }
        facing.setFromNormalAndCoplanarPoint(grip.id === 'angle' ? ZZ : view.camera.getWorldDirection(spare), grip.at); if (!r.intersectPlane(facing, hit)) { grab = null; return false; } grab.from = hit.clone(); return true;
      },
      move(r) {
        if (!grab || grab.press) return; moved = true; const v = vals(), locked = () => { if (!ctx.locked.has(grab.id)) return false; if (!grab.told) flow.say('잠금', grab.at.clone().addScaledVector(UP, 0.8)); grab.told = true; return true; };
        if (grab.id === 'far') { const x = S.along(r, grab.at, XX); if (x === null) return; const to = clamp(Math.round((grab.v0 + x - grab.x0) * 2) / 2, 1, 8); if (to !== v.far && !locked()) ctx.set('far', to); return; }
        if (!r.intersectPlane(facing, hit)) return;
        if (grab.id === 'angle') { const a = clamp(Math.round(deg(Math.atan2(FY - hit.y, F0 - hit.x))), 0, 60); if (hit.distanceTo(grab.at) > 0.3 && a !== v.angle && !locked()) ctx.set('angle', a); return; }
        if (!grab.to && hit.distanceTo(grab.from) < 0.15) return; if (locked()) return;
        if (grab.id === 'mirrors') { grab.to = true; const was = v.mirrors === 'out' ? 1 : 0; hung = clamp(was + (grab.from.y - hit.y) / 1.2 + (hit.z - grab.from.z) / SLIDE, 0, 1); return; }
        grab.to = (grab.to || V3()).copy(hit).sub(grab.from).add(grab.at); grab.to.y = Math.max(0.5, grab.to.y); grab.in = near(r, seatOf(grab.piece)) < 1; if (grab.in) grab.to.copy(seatOf(grab.piece)); place();
      },
      end() {
        const held = grab; grab = null; moved = true; if (!held) return; const v = vals(), set = (id, to) => { if (ctx.locked.has(id)) { flow.say('잠금', (held.press || held.at).clone().addScaledVector(UP, 0.5)); return; } ctx.set(id, to); };
        if (held.told || held.id === 'far' || held.id === 'angle') return;
        if (held.id === 'up') { if (ctx.locked.has('up')) { set('up'); return; } const now = atoms.map((_, k) => stateNow(v, k)); now[held.k] = !now[held.k]; ctx.setPlaying(false); emitStart(v, now); toZero(); flow.set('up', String(now.filter(Boolean).length)); return; }
        if (held.id === 'shine') { if (shines(v)) ctx.setPlaying(true); return; }
        if (held.id === 'pump') { const all = Object.keys(PUMPS); set('pump', all[(all.indexOf(v.pump) + 1) % all.length]); return; }
        if (held.id === 'mirrors') { const to = held.to ? (hung > 0.5 ? 'out' : 'in') : v.mirrors === 'in' ? 'out' : 'in'; if (to !== v.mirrors) set('mirrors', to); return; }
        const used = v[held.id] === held.piece; if (!held.to || held.in !== used) { if (used) { if (held.id === 'slot') set('slot', 'none'); } else set(held.id, held.piece); } place();   // (tapped, or let go in its place; one in its place, taken out)
      },
    });

    // ====================================== the graphs ======================================
    // the names of what is drawn, in as many lines as they take; gives the height they have taken
    function legend(gr, w, size, list) { let x = 0, n = 0; gr.textAlign = 'left'; for (const [text, color] of list) { const wide = gr.measureText(text).width; if (x && x + wide > w) { x = 0; n++; } gr.fillStyle = color; gr.fillText(text, x, size * (0.75 + 1.3 * n)); x += wide + size * 0.8; } return size * 1.3 * (n + 1); }
    ctx.pictures.spectrumG = {   // the sources seen so far, each against its own brightest wavelength; a strip of the colours along the foot
      key: () => JSON.stringify([vals().source, [...seenS]]),
      paint(gr, w, h, size) {
        const now = vals().source, list = Object.keys(SOURCES).filter((id) => seenS.has(id)), down = legend(gr, w, size, list.map((id) => [id === now ? `${SOURCES[id].name} (지금)` : SOURCES[id].name, SOURCES[id].line])); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 380, x1: 760, y0: 0, y1: 105, xTicks: [400, 500, 600, 700], yTicks: [0, 50, 100], xName: '파장 (nm)', yName: '밝기 (%)', pad: 1.2, read: { x: 0, y: 0 } });
        for (let x = on.px(380); x < on.px(750); x += 2) { gr.fillStyle = `rgb(${rgbOf(380 + (x - on.left) / (on.right - on.left) * 380)})`; gr.fillRect(x, on.bottom - size * 0.3, 2.5, size * 0.3); }
        for (const id of list) { const wide = id === now ? 2.6 : 1.5; if (id === 'laser') line(gr, [[650, 0], [650, 100]], on.px, on.py, SOURCES.laser.line, wide + 0.6); else line(gr, id === 'led' ? Array.from({ length: 71 }, (_, k) => [615 + k, 100 * strengthAt('led', 615 + k)]) : Array.from({ length: 75 }, (_, k) => [380 + 5 * k, 100 * strengthAt('torch', 380 + 5 * k)]), on.px, on.py, SOURCES[id].line, wide); }
        if (seenS.has('laser')) dot(gr, on.px(650), on.py(100), size * 0.2, SOURCES.laser.line); gr.restore();
      },
    };
    ctx.pictures.acrossG = {   // the widths measured, at the distances the screen has stood at (all three to one scale)
      key: () => JSON.stringify([vals().source, vals().far, vals().slot, firstOf(vals()), ...Object.values(tried).map((one) => one.size)]),
      paint(gr, w, h, size) {
        const v = vals(), list = Object.keys(SOURCES).filter((id) => tried[id].size), here = v.slot === 'none', down = legend(gr, w, size, [...(here ? [['지금', GOLD]] : []), ...list.map((id) => [SOURCES[id].name, SOURCES[id].line])]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: 8.4, y0: 0, y1: 450, xTicks: [0, 2, 4, 6, 8], yTicks: [0, 100, 200, 300, 400], xName: '스크린까지의 거리 (m)', yName: '빛의 지름 (cm)', pad: 1.2, read: { x: 1, y: 0 } }), put = (id, far, first, r, ink) => dot(gr, on.px(far), on.py(shownAcross(id, far, first) * 100), r, ink, ...(id === 'laser' ? [() => written(id, far, first) + (ctx.advanced ? ` (처음 ${first} mm)` : '')] : []));
        if (here) put(v.source, v.far, firstOf(v), size * 0.62, GOLD); for (const id of list) for (const [far, first] of tried[id]) put(id, far, first, size * (id === 'torch' ? 0.42 : 0.22), SOURCES[id].line); gr.restore();   // (now: a gold rim; the torch's and the LED's widths nearly agree, so the torch's dots are the larger)
      },
    };

    ctx.pictures.outG = {   // six photons of 694 nm sent in: how many came out, by the atoms metastable at first
      key: () => JSON.stringify([...outs, vals().light, vals().sent, vals().up, ended(vals()), S.squat()]),
      paint(gr, w, h, size) {
        const v = vals(), up = atoms.filter(Boolean).length, here = ended(v) && v.light === 'fit' && v.sent === '6' && outs.has(up), down = legend(gr, w, size, [['694 nm 광자 6개를 쪼였을 때', '#f3eedf'], ...(here ? [['지금', GOLD]] : [])]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: 6.3, y0: 0, y1: 12.6, xTicks: [0, 1, 2, 3, 4, 5, 6], yTicks: [0, 3, 6, 9, 12], xName: '처음 준안정 상태의 원자 (개)', yName: '나온 광자 (개)', pad: 1.2, read: { x: 0, y: 0 } });
        gr.setLineDash([size * 0.4, size * 0.3]); gr.strokeStyle = 'rgba(243,238,223,0.6)'; gr.lineWidth = 1.2; gr.beginPath(); gr.moveTo(on.left, on.py(6)); gr.lineTo(on.right, on.py(6)); gr.stroke(); gr.setLineDash([]); gr.fillStyle = 'rgba(243,238,223,0.85)'; gr.textAlign = 'right'; gr.fillText('쪼인 광자 6개', on.right, on.py(6) + size * 1.15);
        if (here) dot(gr, on.px(up), on.py(outs.get(up)), size * 0.5, GOLD); for (const [x, y] of outs) dot(gr, on.px(x), on.py(y), size * 0.28, '#ff6a5c'); gr.restore();
      },
    };

    ctx.pictures.countG = {   // the atoms in the metastable state and below, as the cavity has noted them twice a second
      key: () => JSON.stringify([cavity.past.length, turns.length, time < 1]),
      paint(gr, w, h, size) {
        const end = Math.max(20, time), x0 = Math.max(0, end - 60), past = cavity.past.filter((one) => one.t >= x0), marks = turns.filter((t) => t > x0), down = legend(gr, w, size, [['준안정 상태', '#ffc04d'], ['낮은 준위', '#9fb2ff'], ...(marks.length ? [['점선: 바꾼 때', '#cfc9ba']] : [])]); gr.save(); gr.translate(0, down);
        const gap = end - x0 > 30 ? 20 : 5, on = axes(gr, w, h - down, size, { x0, x1: end, y0: 0, y1: 62, xTicks: Array.from({ length: 20 }, (_, k) => (Math.ceil(x0 / gap) + k) * gap).filter((x) => x <= end), yTicks: [0, 20, 40, 60], xName: '시간 (s)', yName: '원자의 수 (개)', pad: 1.2, read: { x: 1, y: 0 } });
        gr.save(); gr.setLineDash([size * 0.25, size * 0.3]); gr.strokeStyle = 'rgba(207,201,186,0.7)'; gr.lineWidth = 1.1; for (const t of marks) { gr.beginPath(); gr.moveTo(on.px(t), on.top); gr.lineTo(on.px(t), on.bottom); gr.stroke(); } gr.restore();
        if (past.length > 1) for (const [id, color] of [['low', '#9fb2ff'], ['up', '#ffc04d']]) line(gr, past.map((one) => [one.t, one[id]]), on.px, on.py, color, 2); gr.restore();
      },
    };
    ctx.pictures.levelsG = {   // (advanced) the atoms that are up, by how strongly energy is given: with a metastable state below the highest level, and without
      key: () => vals().pump,
      paint(gr, w, h, size) {
        const W = PUMPS[vals().pump], most = PUMPS.high, down = legend(gr, w, size, [['준위 셋: 준안정 상태', '#ffc04d'], ['준위 둘: 높은 준위', '#8fd6a0'], ...(W ? [['지금의 공급', GOLD]] : [])]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: 5.2, y0: 0, y1: 104, xTicks: [0, 1, 2, 3, 4, 5], yTicks: [0, 50, 100], xName: '에너지 공급 ("세게"를 1로)', yName: '그 준위에 있는 원자 (%)', pad: 1.2, read: { x: 1, y: 0 } });
        gr.setLineDash([size * 0.4, size * 0.3]); gr.strokeStyle = 'rgba(243,238,223,0.6)'; gr.lineWidth = 1.2; gr.beginPath(); gr.moveTo(on.left, on.py(50)); gr.lineTo(on.right, on.py(50)); gr.stroke(); gr.setLineDash([]); gr.fillStyle = 'rgba(243,238,223,0.85)'; gr.textAlign = 'right'; gr.fillText('절반', on.right, on.py(50) - size * 0.7);
        for (const [of, color] of [[upOfThree, '#ffc04d'], [upOfTwo, '#8fd6a0']]) { line(gr, Array.from({ length: 131 }, (_, k) => [k * 0.04, 100 * of(k * 0.04 * most)]), on.px, on.py, color, 2.2); if (W) { dot(gr, on.px(W / most), on.py(100 * of(W)), size * 0.42, GOLD); dot(gr, on.px(W / most), on.py(100 * of(W)), size * 0.24, color, false); } } gr.restore();
      },
    };
    // parts of a whole written as whole numbers that add up to it: each rounded down, and what is missing given to those cut the most
    function wholes(list, all) { const near = list.map((x) => Math.round(x * 1e6) / 1e6), out = near.map(Math.floor), order = near.map((x, k) => [x - out[k], k]).sort((a, b) => b[0] - a[0]); let rest = all - out.reduce((sum, x) => sum + x, 0); for (const [, k] of order) if (rest > 0) { out[k]++; rest--; } return out; }
    ctx.pictures.energyG = {   // since 0 s: what the rod took in, and below it the four parts it has gone into, each beginning where the one above ends
      key: () => JSON.stringify([cavity.lifted, cavity.right, cavity.lost, cavity.warmed]),
      paint(gr, w, h, size) {
        const e = cavity.energy(), all = Math.round(e.taken), parts = wholes([e.right, e.lost, e.heat, e.left], all), top = legend(gr, w, size, [['0초부터 지금까지', '#f3eedf']]) + size * 0.3, each = (h - top) / 5, thick = Math.min(size * 1.1, each - size * 1.5);   // (whole eV, and the numbers written add up)
        let from = 0; [['매질이 받은 에너지', all, '#a6ef6a'], ['오른쪽으로 나온 빛', parts[0], '#ff6a5c'], ['그 밖으로 나간 빛', parts[1], '#ffab9f'], ['열', parts[2], '#d9a86a'], ['매질과 빛에 남아 있는 것', parts[3], '#9fb2ff']].forEach(([text, much, color], k) => {
          const y = top + each * k; gr.textAlign = 'left'; gr.fillStyle = '#f3eedf'; gr.fillText(text, 0, y + size * 0.55); gr.textAlign = 'right'; gr.fillText(all ? `${comma(much)} eV` : '–', w, y + size * 0.55);
          gr.fillStyle = 'rgba(243,238,223,0.14)'; gr.fillRect(0, y + size * 1.2, w, thick); if (all) { gr.fillStyle = color; gr.fillRect(from / all * w, y + size * 1.2, much / all * w, thick); if (k) from += much; }
        });
      },
    };

    ctx.pictures.signalG = {   // the signal put in and the one that comes out, over one another with one time
      key: () => JSON.stringify([time, vals().signal, vals().angle, vals().made, took.length]),
      paint(gr, w, h, size) {
        const v = vals(), now = Math.min(time * NS, SPAN), each = h / 2;
        [['보낸 신호', '#ffd38a', (t) => bitAt(v.signal, t)], ['받은 신호', '#8fd6a0', (t) => gotAt(v, t)]].forEach(([text, color, is], k) => {
          gr.save(); gr.translate(0, each * k); const on = axes(gr, w, each, size, { x0: 0, x1: SPAN + 2, y0: 0, y1: 1.25, xTicks: [0, 20, 40, 60, 80], yTicks: [0, 1], xName: k ? '시간 (ns)' : '', yName: text, pad: 1.2 }), pts = [[0, is(0) ? 1 : 0]]; let was = is(0);
          for (let t = 0.1; t <= now + 1e-9; t += 0.1) { const one = is(t); if (one !== was) { pts.push([t, was ? 1 : 0], [t, one ? 1 : 0]); was = one; } } pts.push([now, was ? 1 : 0]); if (pts.length > 1) line(gr, pts, on.px, on.py, color, 2.2); gr.restore();
        });
      },
    };

    // ====================================== the picture ======================================
    const at = V3(), turn = new T.Quaternion(), dir = V3();
    function drawTraits(v, out) {
      const s = v.source, far = v.far, x1 = FROM0 + far, ink = SOURCES[s].ink, first = firstOf(v), key = `${s}|${v.slot}|${far}|${first}|${ctx.advanced}`, true20 = ctx.advanced && s === 'laser' && v.slot === 'none';   // true20: (advanced) the laser's light drawn twenty times as thick as it is
      for (const m of wedges) m.visible = false; cone.visible = false; pieces.slits.visible = pieces.prism.visible = true;
      looks.wall.paint(key, (p, w, h) => paintSpot(p, w, h, WALL, 0, v, 4)); looks.look.paint(key, paintLook(v)); if (v.waves) looks.waves.paint(`${s}|${time}`, paintWaves(v));
      if (v.beam) {
        const long = v.slot === 'none' ? far : SLOTFAR, r0 = s === 'torch' ? 0.38 : s === 'led' ? 0.2 : true20 ? first / 100 : THIN, r1 = true20 ? 10 * acrossOf(s, far, first) : s === 'laser' ? THIN : Math.max(r0 * 1.05, acrossOf(s, long) / 2); coneInk.color.set(ink); coneInk.opacity = true20 ? 0.6 : s === 'laser' ? 0.95 : 0.16;
        const a = cone.geometry.attributes.position; for (let k = 0; k < a.count; k++) { const near0 = k < a.count / 2, q = (k % 49) / 48 * TAU, r = near0 ? r1 : r0; a.setXYZ(k, near0 ? long : 0, r * Math.cos(q), r * Math.sin(q)); } a.needsUpdate = true; cone.position.set(FROM0, AY, 0); cone.visible = true; cone.frustumCulled = false;
        const wide = s === 'laser' ? THIN : far * Math.tan(SPREAD), draw = (m, color, opacity, high, down) => { m.material.color.set(color); m.material.opacity = opacity; wedge(m, SLOT + 0.1, THIN, s === 'laser' ? THIN : 0.28, x1, high, wide, down); };
        if (v.slot === 'prism') { const list = s === 'torch' ? [700, 650, 600, 570, 530, 490, 460, 430, 400] : [650]; list.forEach((nm, k) => { const [r, g, b] = rgbOf(nm); draw(wedges[k], s === 'torch' ? r * 65536 + g * 256 + b : ink, s === 'laser' ? 0.95 : s === 'led' ? 0.5 : 0.3, s === 'torch' ? 0.06 * far / 4 : THIN, downOf(nm, far)); }); }
        if (v.slot === 'slits') draw(wedges[0], ink, s === 'laser' ? 0.4 : 0.22, 0.02 * (far - SLOTFAR) + THIN, 0);
      }
      const top = fromTop(), hint = flow.hint('x'); name(L.source, true, V3(FROM0 - 0.7, AY + 0.55, 0), PIECES[s]); name(L.screen, true, V3(x1, AY + WALL / 2 + 0.1, 0), `스크린${flow.hint('드래그')}`); if (hint) { name(L.tray, true, tall() ? V3(0, -0.1, TRAY.z + 0.9) : V3(-3.95, 0.45, TRAY.z), tall() ? '광원, 프리즘, 이중 슬릿 (누르기)' : '광원, 프리즘,<br>이중 슬릿 (누르기)'); if (!tall()) S.beside(L.tray, -1); }
      if (!top) { const { group, h } = looks.look; name(L.look, true, group.position.clone().add(V3(0, h / 2 + 0.06, 0.1)), '스크린에 비친 모습'); if (v.waves) name(L.waves, true, looks.waves.group.position.clone().add(V3(0, h / 2 + 0.06, 0.1)), '파동(모형)'); }
      out.push(`1초 동안 내는 빛에너지 1 mJ${S.squat() ? '' : ' (어느 광원이나 같음)'}`, `스크린까지의 거리 ${fix(far, 1)} m${v.slot === 'slits' ? ` (이중 슬릿에서는 ${fix(far - SLOTFAR, 1)} m)` : ''}`, ...(v.slot === 'none' ? [`빛의 지름 ${written(s, far, first)}${ctx.advanced && s === 'laser' ? ` (처음 ${first} mm)` : ''}`, `빛이 비친 넓이 ${sig2(areaOf(s, far, first))} cm²`] : v.slot === 'prism' ? [`프리즘을 지난 빛의 파장 ${SOURCES[s].waves}`] : [`밝은 무늬의 간격 ${s === 'laser' ? `${fix(fringeGap(far), 1)} mm` : '– (무늬가 생기지 않음)'}`]));
    }
    const INKS = { low: new T.Color(0x7f8bb0), up: new T.Color(0xffb03a) };
    function drawEmit(v, out) {
      const light = LIGHTS[v.light] || LIGHTS.fit, { steps, out: left } = story(v), x = X0 + FLY * time, n0 = shines(v) ? Number(v.sent) : 0; trains.ink.color.set(light.ink); rig.lampFace.material.color.set(n0 ? light.ink : 0x4a4f5c);
      balls.forEach(({ ink }, k) => { const up = stateNow(v, k), act = acted(v, k); ink.color.copy(up ? INKS.up : INKS.low); ink.opacity = up ? 0.62 : 0.45; if (act !== seen[k]) { seen[k] = act; eList[k].to = [levelY[act ? (act > 0 ? 0 : 1) : atoms[k] ? 1 : 0]]; } });
      trains.start(); let now = n0, arrived = 0;
      if (shines(v)) {
        const made = Array.from({ length: n0 }, () => null); steps.forEach(({ act }, k) => { if (x < EX(k)) return; if (act > 0) { made.push(k); now++; } else if (act < 0) { made.pop(); now--; if (v.grains && x < EX(k) + 0.45) trains.put(at.set(EX(k), EY + ROW(now) * (1 - (x - EX(k)) / 0.45), 0), null, 1 - (x - EX(k)) / 0.45); } });
        if (v.grains) made.forEach((from, n) => { const q = from === null ? 1 : clamp((x - EX(from)) / 0.5, 0, 1); trains.put(at.set(x + 0.12, EY + ROW(n) * q, 0)); }); if (time >= endOf(v) - 1e-6) arrived = now;
      } else if (v.grains) atoms.forEach((up, k) => { const age = time - ALONEAT[k]; if (!up || age < 0 || age > 2) return; trains.put(at.set(EX(k), EY, 0).addScaledVector(ALONETO[k], 0.2 + FLY * age), turn.setFromUnitVectors(XX, ALONETO[k]), Math.min(1, (2 - age) * 3)); });
      trains.end(); eElectrons.start(); eList.forEach((e, k) => eElectrons.put(at.set(EX(k) - BOARD.x, e.y - BOARD.H / 2 + 0.15, 0.06))); eElectrons.end();
      const done = shines(v) && time >= endOf(v) - 1e-6; rig.count.paint(`${done}|${arrived}`, readOut('나온 광자', done ? `${arrived}개` : '–'));
      const ups = atoms.map((_, k) => stateNow(v, k)).filter(Boolean).length; L.lamp.shift0 = tall() ? -0.04 : 0.06; name(L.lamp, true, V3(LAMP - 0.5, tall() ? -0.05 : EY + 0.8, 0), `빛 쪼이는 장치${shines(v) ? flow.hint('누르기') : ''}`); name(L.atoms, true, V3(EX(2) + 0.55, 0.45, 0.5), `원자${flow.hint('누르기')}`);
      const first = atoms.filter(Boolean).length, each = v.light === 'fit' ? 1.79 : 2; out.push(shines(v) ? `쪼인 광자 ${n0}개 (${light.nm} nm, 하나에 ${fix(each, 2)} eV)` : '쪼인 광자 없음', `준안정 상태의 원자: 처음 ${first}개, 지금 ${ups}개`, ...(S.squat() ? [] : [`낮은 준위의 원자: 처음 ${6 - first}개, 지금 ${6 - ups}개`]), shines(v) ? `나온 광자 ${done ? `${left}개${left ? ` (모두 ${fix(each * left, 2)} eV)` : ''}` : '–'}` : `자발 방출된 광자 ${atoms.filter((up, k) => up && time >= ALONEAT[k]).length}개`);
    }
    function drawLaser(v, out) {
      const W = PUMPS[v.pump]; hang(); rig.glowInk.color.set([0x3a4057, 0x5f8a45, 0x7cc04f, 0xa6ef6a][Object.keys(PUMPS).indexOf(v.pump)]);
      for (const s of lAtoms) s.start(); cavity.atoms.forEach((a) => lAtoms[a.level].put(at.set(LX(a.x), LY + a.y, a.z))); for (const s of lAtoms) s.end();
      lTrains.start(); lAside.start(); const back = turn.setFromUnitVectors(XX, V3(-1, 0, 0));
      if (v.grains) for (const p of cavity.photons) { const q = p.fy === undefined ? 1 : clamp(p.age / 0.15, 0, 1); lTrains.put(at.set(LX(p.x), LY + (p.fy ?? 0) * (1 - q) + p.y * q, (p.fz ?? 0) * (1 - q) + p.z * q), p.d < 0 ? back : null, 0.72); }
      if (v.aside) for (const p of cavity.aside) { dir.set(...p.dir); lAside.put(at.set(LX(p.x), LY + p.y, p.z).addScaledVector(dir, p.age * 3), new T.Quaternion().setFromUnitVectors(XX, dir), 0.72 * Math.min(1, (0.8 - p.age) * 4)); }
      lTrains.end(); lAside.end(); lElectrons.start(); lList.forEach((e, k) => { const now = cavity.atoms[k].level; if (now !== e.level) { e.level = now; e.to = [levelY[now]]; } const [x, y] = lSpot(k); lElectrons.put(at.set(x, e.y - BOARD.H / 2 + y, 0.06), null, 0.46); }); lElectrons.end();
      rig.partInk.opacity = v.back / 100; rig.rays.forEach((a, k) => { a.visible = W > 0; a.position.set(-1.8 + 0.9 * k, 0.62, 0); a.aim(UP); a.setLength(2 * W); });
      const m = cavity.mean(), rate = m ? m.rate : 0; rig.out.visible = rate > 0; rig.out.material.opacity = clamp(rate * 0.05, 0, 0.4);
      const top = fromTop(); name(L.supply, true, S.squat() ? V3(1.2, 0.35, 2.1) : V3(0, -0.02, 2.5), `에너지 공급원${flow.hint('누르기')}`); if (S.squat()) S.beside(L.supply, 1); name(L.full, true, MIRROR(-1).add(V3(0, 1.05, 0)), '완전 반사 거울'); name(L.part, true, MIRROR(1).add(V3(0, 1.05, 0)), '부분 반사 거울'); if (!top) name(L.rod, true, V3(0, LY + ROD, 0.2), '매질 (원자 60개)'); if (rate > 1) name(L.beam, true, V3(4.5, LY - 0.9, 0), '레이저 빛');
      const n = (x, d = 0) => (m ? `${fix(x(m), d)}개` : '–'), more = m && Number(fix(m.up, 0)) > Number(fix(m.low, 0));
      out.push(...(S.squat() ? [] : [`에너지 공급 ${WORDS[v.pump]}, 거울 ${v.mirrors === 'in' ? `끼움${ctx.advanced ? ` (반사율 ${v.back} %)` : ''}` : '뺌'}`]), `준안정 상태의 원자 ${n((a) => a.up)}, 낮은 준위의 원자 ${n((a) => a.low)}`, `밀도 반전 ${m ? (more ? '일어남' : '일어나지 않음') : '–'}`, `매질 속의 광자 ${n((a) => a.inside)}`, `1초 동안 오른쪽으로 나온 광자 ${n((a) => a.rate, 1)}`, S.squat() && ctx.advanced && v.mirrors === 'in' ? `(지난 10초의 평균. 반사율 ${v.back} %)` : '(지난 10초의 평균)');
    }
    function drawFiber(v, out) {
      const now = time * NS, f = fiberAt(v.angle, v.made), a = rad(v.angle), sent = bitAt(v.signal, now), got = gotAt(v, now), R = CORE / 2, slope = Math.tan(f.inside), Z = 0.1; let n = 0, k = 0;
      const ray = (x0, y0, x1, y1, ink) => { if (n >= rays.length) return; const m = rays[n++]; m.visible = true; m.material = ink; lay(m, V3(x0, FY + y0, Z), V3(x1, FY + y1, Z)); }, lit = (on) => (on ? rayInk : dimInk);
      ray(F0 - (ARM - 0.15) * Math.cos(a), -(ARM - 0.15) * Math.sin(a), F0, 0, lit(sent));
      let x = F0, y = 0, d = 1, part = 1; while (x < F1 - 1e-6 && n < 22) {
        const reach = slope < 1e-6 ? F1 : x + (R - d * y) / slope, far = x < CUT ? CUT : F1, to = Math.min(reach, far), y1 = y + d * slope * (to - x), past = x >= CUT - 1e-6; if (past && !f.total) break;
        if (part < 0.999) { const ink = leakInks[k++ % 10]; ink.opacity = part * (sent ? 1 : 0.3); if (part > 0.01) ray(x, y, to, y1, ink); } else ray(x, y, to, y1, lit(past ? got : sent));
        if (to === reach && reach < far) { if (!f.total) { if (v.leak && part > 0.01) { const ink = leakInks[k++ % 10], run = CLAD * Math.tan(f.out); ink.opacity = part * (1 - f.back) * (sent ? 1 : 0.3); ray(to, y1, Math.min(to + run, CUT - 0.1), y1 + d * CLAD * Math.min(1, (CUT - 0.1 - to) / run), ink); } part *= f.back; } d = -d; } x = to; y = y1;
      }
      if (f.total) { const go = F1 + 0.55, rise = d * Math.tan(a) * 0.55; ray(F1, y, go, clamp(y + rise, -0.5, 0.5), lit(got)); }
      for (let m = n; m < rays.length; m++) rays[m].visible = false; rig.takerInk.color.set(got ? 0xff6a5a : 0x3a4057);
      const edge = criticalOf(FIBERS[v.made]), hitX = F0 + R / Math.max(slope, 1e-6), marked = v.crit && hitX < CUT - 0.3; rig.normal.visible = rig.edge.visible = marked;   // (advanced) where the light first meets the cladding: the line square to it, and the critical angle from that line
      if (marked) { const long = Math.min(0.75, (hitX - F0 + 0.1) / Math.sin(edge)); lay(rig.normal, V3(hitX, FY + R + 0.2, 0.14), V3(hitX, FY + R - 0.6, 0.14)); lay(rig.edge, V3(hitX, FY + R, 0.14), V3(hitX - long * Math.sin(edge), FY + R - long * Math.cos(edge), 0.14)); name(L.angle, true, V3(hitX, FY + R + CLAD + COAT + 0.02, 0.1), `금색 선: 임계각 ${fix(deg(edge), 1)}°`); }
      rig.signalFace.paint(`${now}|${v.signal}|${v.angle}|${v.made}|${took.length}`, paintSignal(v, now));
      const top = fromTop(); L.sender.shift0 = tall() ? -0.04 : 0.06; name(L.sender, true, tall() ? V3(F0 - 0.82, -0.05, 0) : V3(F0 - (ARM + 0.5) * Math.cos(a), FY - (ARM + 0.5) * Math.sin(a) + 0.4, 0), `송신기${top ? '' : flow.hint('드래그')}`); name(L.taker, true, V3(F1 + 0.95, FY + 0.8, 0), '수신기'); if (!top) { name(L.core, true, V3(-0.95, TAG, 0.1), '코어'); name(L.clad, true, V3(0.2, TAG, 0.1), '클래딩'); name(L.jacket, true, V3(1.45, TAG, 0.1), '피복'); }
      const adv = ctx.advanced, spent = f.total ? `${fix(f.time, 1)} ns` : '–';
      out.push(`빛을 넣는 각 ${v.angle}°${adv ? ` (전달되는 가장 큰 각 ${fix(deg(widestOf(FIBERS[v.made])), 1)}°)` : ''}`, !adv ? `코어와 클래딩의 경계면: ${atEdge(v, f)}` : v.angle ? `입사각 ${meetsText(v, f)[0]}°, 임계각 ${meetsText(v, f)[1]}°: ${atEdge(v, f)}` : `경계면에 닿지 않음 (임계각 ${fix(deg(edge), 1)}°)`, adv ? `${FIBERS[v.made].name} 광섬유 1 m를 지나는 시간 ${spent}` : `광섬유의 길이 1 m, 지나는 시간 ${spent}`, `넣은 빛이 수신기까지 ${f.total ? '전달됨' : '전달되지 않음'}`);
    }
    function draw() {
      const v = vals(), out = []; for (const one of Object.values(L)) if (one !== L.tip) one.l.show(false);
      ({ traits: drawTraits, emit: drawEmit, laser: drawLaser, fiber: drawFiber })[v.scene](v, out);
      if (v.numbers) { const deep = V3(0, AY, 0); L.list.l.show(true); L.list.l.write(out.join('<br>')); if (flow.panelBox() && tall()) L.list.l.show(false); else if (tall()) S.overPremise(L.list, 8, deep); else S.pin(L.list, 16, 10, deep); }
      flow.underPanel();
    }
    let sizeWas = ''; place(); idle(); noteFar();
    return {
      update(dt) {
        const c = view.renderer.domElement, size = `${c.clientWidth}x${c.clientHeight}`, d = Math.min(0.05, dt || 0.016); if (size !== sizeWas) { sizeWas = size; place(); frame(true); moved = true; }
        flow.tick(d); if (cameraMoved()) moved = true; const v = vals(); if (isEmit(v) && moving(eList, d)) moved = true; if (isLaser(v)) { if (moving(lList, d)) moved = true; const to = v.mirrors === 'out' ? 1 : 0; if (!(grab && grab.id === 'mirrors' && grab.to) && hung !== to) { hung = Math.abs(to - hung) < d * 3 ? to : hung + Math.sign(to - hung) * d * 3; moved = true; } }
        if (!moved) return false; moved = false; draw(); layOut(Object.values(L)); return true;
      },
    };
  },
};
