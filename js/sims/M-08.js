// M-08 Changes of state and the ideal gas (3D). Two scenes (2026-12-06, the user's choice: heat and temperature with two
// arrangements, and the gas; the liquefying and the heating of the vapour left out, the outer pressure left out, thermal
// equilibrium in (advanced), the pace of pushing left to M-09, the everyday examples left out).
//
// Scene 1, heat and temperature (pages 63–65).
//   Specific heat and heat capacity (figure II-8, table II-3): two insulated cups A and B, each with an immersion heater of
//   100 W hung over it. The two heaters move together (the same heat always given to both: the user's wish, 2026-12-07). A heater lowered into its cup heats what is in it (water, or a block of metal): Q = P t, and the
//   temperature rises by ΔT = Q / (c m). The heat capacity is C = Q / ΔT.
//   (advanced) Thermal equilibrium (problem 4 of page 75): a hot (100 ℃) or cold (0 ℃) block of metal carried into a
//   calorimeter of water at 20 ℃; both reach T = (c₁m₁T₁ + c₂m₂T₂) / (c₁m₁ + c₂m₂), the heat one gives being the heat the
//   other takes.
//   Changes of state and latent heat (figure II-10, table II-4, the example): crushed ice in an insulated cup, an immersion
//   heater. One account of the heat given: the ice warms (c = 2090) to 0 ℃, melts (3.33 × 10⁵ J/kg) at 0 ℃, the water warms
//   (4190) to 100 ℃ and boils away (2.26 × 10⁶ J/kg) at 100 ℃. The cup is open: the vapour leaves as it forms (100 g of it
//   would fill about 170 L), so the textbook's last part (the vapour heated, liquefying) is not shown. Two magnifiers show
//   the particles where they are put: in the ice (shaking about their places), in the water (moving among each other, packed
//   as closely), over the boiling water (far apart). At one temperature the particles' mean kinetic energy is the same in all
//   three: they are drawn with the same rms speed.
// Scene 2, the gas's pressure, volume and temperature (pages 66–68, the sensor experiments): a glass cylinder of 200 cm²
// (1 L is 5 cm of height) with a piston, in a water jacket on a hot plate; a pressure sensor and a thermometer. What is held
// fixed is chosen by buttons (figure II-16): the temperature (the piston is dragged), the volume (the piston is pinned and the
// water warmed), or the pressure (weights on a free piston, the water warmed). P V = N k T, with k = 1.38 × 10⁻²³ J/K and
// T(K) = ℃ + 273 (as figure II-15), worked out and shown with the same numbers. Inside, balls fly and collide with the walls
// and with each other (one drawn ball stands for 5 × 10²⁰ molecules); their speeds are those of the real molecules, scaled.
//   (advanced) The gas chosen (nitrogen, helium, oxygen: the same pressure, lighter molecules faster); the spread of the
//   balls' speeds with Maxwell's curve; the pressure worked out from the hits on the piston (how many a second × the mean
//   impulse of one ÷ the area), beside the sensor's. (Every ball given the same speed, to watch it spread: made, timed and
//   left out — the user's choice, 2026-12-07.)

import { axes, line, dot, readDot } from '../frame/stage.js';

const TAU = Math.PI * 2, ROOM = 20;
const GOLD = '#e3c26b', BLUE = '#6fa8e8';
const minus = (s) => s.replace('-', '−');
const fix = (x, d) => { const k = 10 ** d, r = Math.sign(x) * Math.round(Math.abs(x) * k + 1e-6) / k; return minus((r === 0 ? 0 : r).toFixed(d)); };
const capText = (x) => (x < 100 ? fix(x, 1) : comma(x));   // a heat capacity (gold 100 g: 12.9 J/℃)
const comma = (x) => minus(Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','));
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sci = (x, d = 1) => {   // 5.9 × 10²⁵
  if (!x) return '0';
  let e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e;
  if (Math.abs(Number(m.toFixed(d))) >= 10) { m /= 10; e += 1; }
  return `${fix(m, d)} × 10${(e < 0 ? '⁻' : '') + String(Math.abs(e)).split('').map((c) => SUP[c]).join('')}`;
};
// the 1, 2, 2.5, 5 step at or above x (the axes' ends)
const niceUp = (x) => { const e = 10 ** Math.floor(Math.log10(x || 1)), m = x / e; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * e; };
// real time, as the clock writes it
function timeText(s) {
  if (s < 60) return `${s.toFixed(1)} s`;
  if (s < 3600) { const m = Math.floor(s / 60); return `${m}분 ${String(Math.floor(s - 60 * m)).padStart(2, '0')}초`; }
  const h = Math.floor(s / 3600); return `${h}시간 ${String(Math.floor((s - 3600 * h) / 60)).padStart(2, '0')}분`;
}
// temperature as a colour (blue cold to red hot), q from 0 to 1 (as M-07)
const STOPS = [[0, [0.13, 0.18, 0.55]], [0.25, [0.18, 0.5, 0.85]], [0.5, [0.25, 0.75, 0.45]], [0.75, [0.95, 0.76, 0.2]], [1, [0.86, 0.25, 0.17]]];
function heatRGB(q) {
  q = Math.min(1, Math.max(0, q));
  for (let k = 1; k < STOPS.length; k++) if (q <= STOPS[k][0]) {
    const [a, ca] = STOPS[k - 1], [b, cb] = STOPS[k], f = (q - a) / (b - a);
    return ca.map((x, i) => x + (cb[i] - x) * f);
  }
  return STOPS[STOPS.length - 1][1];
}

// ---------- scene 1: specific heat ----------
// table II-3 (J/kg·℃), with the density (g/cm³) for the size drawn
const SAMPLES = {
  water: { name: '물', c: 4190, rho: 1.0, color: 0x7fb6e0 },
  iron: { name: '철', c: 449, rho: 7.87, color: 0x8a8f96 },
  aluminium: { name: '알루미늄', c: 900, rho: 2.7, color: 0xd3d6da },
  copper: { name: '구리', c: 385, rho: 8.96, color: 0xc77a4a },
  gold: { name: '금', c: 129, rho: 19.3, color: 0xe0b84a },
};
const HEATER_W = 100;                  // W, each heater
const SPEC_PACE = 10;                  // real seconds for one second of the screen
const WATER_STOP = 95, METAL_STOP = 300;   // ℃: a heater turns itself off here (the water not to boil)
const sampleOf = (v, s) => SAMPLES[v[`mat${s}`]] || SAMPLES.water;

// ---------- scene 1: changes of state ----------
const C_ICE = 2090, C_WATER = 4190, L_MELT = 3.33e5, L_BOIL = 2.26e6;
const PHASE_SCREEN = 40;               // the screen's seconds for the whole run, from the ice to the last of the water boiled away
const COOL_TO = -20;                   // ℃: the cooler stops here
const PHASE_PACE = { now: 1 };         // real seconds for one second of the screen (set by the scene, read by the clock)

// ---------- scene 2: the gas ----------
const K_B = 1.38e-23, ZERO = 273;      // T(K) = ℃ + 273
const AREA = 200;                      // cm²: 1 L is 5 cm of height
const L_UNIT = 1000 / AREA / 10;       // scene units of height for 1 L (0.5)
const P_AIR = 100, P_WEIGHT = 10;      // kPa: the air on the piston, and each weight (200 N on 200 cm²)
const PER_BALL = 5e20;                 // molecules for one drawn ball
const GASES = { n2: { name: '질소', m: 28 }, he: { name: '헬륨', m: 4 }, o2: { name: '산소', m: 32 } };
const AMU = 1.6605e-27;
const SPEED_K = 0.0032;                // scene units a second for 1 m/s of the real molecules (nitrogen at 20 ℃: about 1.5 a second)
const pressureOf = (N, VL, tC) => N * K_B * (tC + ZERO) / (VL * 1e-3) / 1e3;   // kPa
const volumeOf = (N, PkPa, tC) => N * K_B * (tC + ZERO) / (PkPa * 1e3) * 1e3;  // L

const isSpec = (v) => v.scene === 'heat' && (v.view1 || 'spec') === 'spec';
const isMix = (v) => v.scene === 'heat' && v.view1 === 'mix';
const isPhase = (v) => v.scene === 'heat' && v.view1 === 'phase';
const isGas = (v) => v.scene === 'gas';
const HOLDS = { T: '온도 일정', V: '부피 일정', P: '압력 일정' };
// The prediction (the change of state). answered: its answer is marked (결과), once the ice, heated from the start after a
// guess, has all melted.
let answered = false;

export default {
  premise: (v) => {
    if (isPhase(v)) return (v.dev === 'cool' ? '냉각기는 용기 속 물질에서만 열을 빼앗고' : '가열기가 낸 열은 모두 용기 속 물질이 받고') + ', 용기와 주위로 새는 열은 없으며, 물질 전체의 온도가 고르다고 봅니다. 수증기는 생기는 대로 빠져나가고, 끓기 전의 증발은 무시합니다. 돋보기 속 입자는 아주 크고 적게 그렸고, 화면은 실제보다 빠르게 재생합니다';
    if (isMix(v)) return `열은 물체와 열량계 속 물 사이에서만 오가고, 물체를 옮기는 동안이나 열량계 밖으로 새는 열은 없으며, 물을 저어 물체와 물 각각의 온도가 고르다고 봅니다. 화면은 실제보다 ${SPEC_PACE}배 빠르게 재생합니다`;
    if (isGas(v)) return '기체는 이상 기체이고, 피스톤의 무게와 마찰은 무시하며, 기체의 온도는 물 재킷의 물과 같다고 봅니다. 그린 공 하나는 분자 5 × 10²⁰ 개를 나타내며 실제 분자보다 아주 크고 느리게 그렸습니다';
    return `가열기가 낸 열은 모두 용기 속 물질이 받고, 용기와 주위로 새는 열은 없으며, 물질 전체의 온도가 고르다고 봅니다. 화면은 실제보다 ${SPEC_PACE}배 빠르게 재생합니다`;
  },
  clock: (t, v) => (isGas(v) ? `${t.toFixed(1)} s` : timeText(t * (isPhase(v) ? PHASE_PACE.now : SPEC_PACE))),
  fixedViews: ['front', 'left', 'right', 'top'],
  camera: { target: [0, 1.4, 0], r: 12, theta: 0, phi: 1.2, rMax: 40 },
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'heat', options: [{ id: 'heat', label: '열과 온도 변화' }, { id: 'gas', label: '기체의 압력·부피·온도' }] },
      { id: 'view1', label: '보기', kind: 'choice', value: 'spec', when: (v) => v.scene === 'heat', options: [{ id: 'spec', label: '비열과 열용량' }, { id: 'phase', label: '상태 변화와 잠열' }, { id: 'mix', label: '열평형', advanced: true }] },
      { id: 'matA', label: '용기 A의 물질', kind: 'choice', value: 'water', when: isSpec, options: Object.entries(SAMPLES).map(([id, m]) => ({ id, label: m.name })) },
      { id: 'massA', label: '용기 A의 질량', kind: 'slider', min: 100, max: 500, step: 100, value: 100, unit: ' g', when: isSpec },
      { id: 'matB', label: '용기 B의 물질', kind: 'choice', value: 'water', when: isSpec, options: Object.entries(SAMPLES).map(([id, m]) => ({ id, label: m.name })) },
      { id: 'massB', label: '용기 B의 질량', kind: 'slider', min: 100, max: 500, step: 100, value: 200, unit: ' g', when: isSpec },
      { id: 'objA', label: '물체 A의 물질', kind: 'choice', value: 'aluminium', when: isMix, options: ['iron', 'aluminium', 'copper', 'gold'].map((id) => ({ id, label: SAMPLES[id].name })) },
      { id: 'objB', label: '물체 B의 물질', kind: 'choice', value: 'copper', when: isMix, options: ['iron', 'aluminium', 'copper', 'gold'].map((id) => ({ id, label: SAMPLES[id].name })) },
      { id: 'objM', label: '물체의 질량 (A·B 같음)', kind: 'slider', min: 100, max: 500, step: 100, value: 200, unit: ' g', when: isMix },
      { id: 'mixW', label: '열량계 속 물의 질량 (A·B 같음)', kind: 'slider', min: 200, max: 500, step: 100, value: 200, unit: ' g', when: isMix },
      { id: 'from', label: '물체를 꺼낼 곳', kind: 'choice', value: 'hot', when: isMix, options: [{ id: 'hot', label: '끓는 물 (100 ℃)' }, { id: 'cold', label: '얼음물 (0 ℃)' }] },
      { id: 'ice', label: '얼음의 질량', kind: 'slider', min: 100, max: 500, step: 100, value: 100, unit: ' g', when: isPhase },
      { id: 'ice0', label: '얼음의 처음 온도', kind: 'slider', min: -20, max: 0, step: 5, value: -10, unit: ' ℃', when: isPhase },
      { id: 'dev', label: '컵에 꽂는 장치', kind: 'choice', value: 'heat', when: isPhase, options: [{ id: 'heat', label: '가열기' }, { id: 'cool', label: '냉각기' }] },
      { id: 'power', label: (v) => (v.dev === 'cool' ? '냉각기가 1초에 빼앗는 열' : '가열기의 일률'), kind: 'slider', min: 200, max: 1000, step: 100, value: 500, unit: ' W', when: isPhase },
      { id: 'hold', label: '일정하게 둘 양', kind: 'choice', value: 'T', when: isGas, options: Object.entries(HOLDS).map(([id, label]) => ({ id, label })) },
      { id: 'gas', label: '기체의 종류', kind: 'choice', value: 'n2', advanced: true, when: isGas, options: [{ id: 'n2', label: '질소 (N₂)' }, { id: 'he', label: '헬륨 (He)', advanced: true }, { id: 'o2', label: '산소 (O₂)', advanced: true }] },
      { id: 'n', label: '기체 분자 수 N', kind: 'slider', min: 2, max: 7, step: 1, value: 5, digits: 1, unit: ' × 10²² 개', when: isGas },
      { id: 'vol', label: '기체의 부피 V', kind: 'slider', min: 0.5, max: 4, step: 0.1, value: 2, digits: 1, unit: ' L', when: (v) => isGas(v) && v.hold === 'T' },
      { id: 'bath', label: '물 재킷의 온도', kind: 'slider', min: 0, max: 100, step: 10, value: 20, unit: ' ℃', when: isGas },
      { id: 'weights', label: '피스톤 위 추의 개수', kind: 'slider', min: 0, max: 5, step: 1, value: 0, unit: ' 개', when: (v) => isGas(v) && v.hold === 'P' },
    ],
    graph: [
      { id: 'gSpec', label: '온도–가한 열', kind: 'graph', picture: 'specCurve', when: isSpec },
      { id: 'gMix', label: '온도–시간', kind: 'graph', picture: 'mixCurve', when: isMix },
      { id: 'gPhase', label: '온도–받은 열', kind: 'graph', picture: 'phaseCurve', when: isPhase },
      { id: 'gPV', label: '압력–부피', kind: 'graph', picture: 'pv', when: (v) => isGas(v) && v.hold === 'T' },
      { id: 'gPT', label: '압력–절대 온도', kind: 'graph', picture: 'pt', when: (v) => isGas(v) && v.hold === 'V' },
      { id: 'gVT', label: '부피–온도', kind: 'graph', picture: 'vt', when: (v) => isGas(v) && v.hold === 'P' },
      { id: 'gSpeed', label: '분자의 속력 분포', kind: 'graph', picture: 'speeds', advanced: true, when: isGas },
      { id: 'gHits', label: '충돌로 잰 압력', kind: 'graph', picture: 'hits', tall: true, advanced: true, when: isGas },
    ],
    time: [
      { id: 'reset', label: '처음으로', kind: 'action' },
      { id: 'same', label: 'A·B를 60초 동안 가열 (실제 시간)', kind: 'action', when: isSpec },
      { id: 'both', label: '물체 A·B를 함께 넣기', kind: 'action', when: isMix },
    ],
    layers: [
      { id: 'lens', label: '입자 돋보기', kind: 'toggle', value: true, when: isPhase },
      { id: 'hue', label: '공의 색으로 온도 보기', kind: 'toggle', value: true, when: isGas },
      { id: 'flash', label: '피스톤에 부딪힐 때 표시', kind: 'toggle', value: true, when: isGas },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      { id: 'guess', label: '예측: 얼음이 녹는 동안 온도는', kind: 'choice', value: '', when: isPhase,
        options: [{ id: 'up', label: '올라간다' }, { id: 'same', get label() { return answered ? '그대로이다 (결과)' : '그대로이다'; } }, { id: 'down', label: '내려간다' }] },
      { id: 'specLog', label: '기록 표', kind: 'table', rows: 8, wide: true, when: isSpec,
        text: '가열기를 꺼내거나 60초 가열이 끝나면 용기마다 한 줄씩 적힙니다. 가한 열과 온도 변화는 처음(20 ℃)부터 잰 값입니다. 나눗셈은 반올림하기 전의 값으로 합니다.',
        columns: [{ label: '용기' }, { label: '물질' }, { label: '질량 m', unit: 'g' }, { label: '가한 열 Q', unit: 'J' }, { label: '온도 변화 ΔT', unit: '℃', result: true },
          { label: '열용량 Q ÷ ΔT', unit: 'J/℃', result: true }, { label: 'Q ÷ (mΔT)', unit: 'J/kg·℃', result: true }] },
      { id: 'mixLog', label: '기록 표', kind: 'table', rows: 8, wide: true, when: isMix,
        text: '물체와 물의 온도가 같아지면 한 줄씩 적힙니다. 온도는 열량계의 온도계로 잰 값이고, 열은 얻으면 +, 잃으면 −로 적습니다. 열은 반올림하기 전의 온도로 계산합니다.',
        columns: [{ label: '열량계' }, { label: '물체' }, { label: '물체 m', unit: 'g' }, { label: '물 m', unit: 'g' }, { label: '물체의<br>처음 온도', unit: '℃' }, { label: '열평형<br>온도', unit: '℃', result: true },
          { label: '물체의 열<br>cmΔT', unit: 'J', result: true }, { label: '물의 열<br>cmΔT', unit: 'J', result: true }] },
      { id: 'phaseLog', label: '기록 표', kind: 'table', rows: 8, wide: true, when: isPhase,
        text: '한 구간을 처음부터 끝까지 지날 때마다 한 줄씩 적힙니다. 열은 들어오면 +, 나가면 −로 적습니다. 온도가 일정한 구간에서는 "출입한 열 ÷ 질량"이 잠열입니다.',
        columns: [{ label: '구간' }, { label: '질량 m', unit: 'g' }, { label: '출입한 열', unit: 'J', result: true }, { label: '온도 변화', unit: '℃', result: true }, { label: '출입한 열 ÷ 질량', unit: 'kJ/kg', result: true }] },
      { id: 'gasLog', label: '기록 표', kind: 'table', rows: 8, wide: true, when: isGas,
        text: '피스톤을 놓거나 물의 온도가 정한 온도에 다다라 값이 멈추면 한 줄씩 적힙니다. 압력은 압력 센서로, 온도는 온도계로, 부피는 실린더의 눈금으로 잰 값입니다.',
        columns: [{ label: '일정한 양' }, { label: 'N', unit: '× 10²² 개' }, { label: '부피 V', unit: 'L' }, { label: '압력 P', unit: 'kPa' }, { label: '온도 T', unit: 'K' },
          { label: 'PV ÷ T', unit: 'J/K', result: true }, { label: 'PV ÷ (NT)', unit: '× 10⁻²³ J/K', result: true }] },
      { id: 'specThink', label: '생각해 볼 것', kind: 'note', when: isSpec,
        text: '① "A·B를 60초 동안 가열 (실제 시간)"을 누르면 기록 표에서 물 100 g과 물 200 g 가운데 온도 변화 ΔT가 더 큰 것은 어느 것인가요?<br>② 그 두 줄에서 "열용량 Q ÷ ΔT"와 "Q ÷ (mΔT)" 가운데 값이 서로 같은 것은 어느 것인가요?<br>③ "용기 B의 물질"을 철로 바꿔 다시 60초 동안 가열하면 기록 표에서 철 200 g의 온도 변화 ΔT는 물 200 g과 비교해 어떤가요?' },
      { id: 'phaseThink', label: '생각해 볼 것', kind: 'note', when: isPhase,
        text: '① 얼음이 모두 수증기가 될 때까지 재생하면 "온도–받은 열" 그래프의 선은 얼음이 녹는 동안과 물이 끓는 동안에 각각 어떤 모양인가요?<br>② 기록 표에서 녹는 구간과 끓는 구간의 "출입한 열 ÷ 질량"은 어느 쪽이 더 큰가요?<br>③ "얼음의 질량"을 200 g으로 바꿔 다시 끝까지 재생하면 기록 표에서 "출입한 열"과 "출입한 열 ÷ 질량" 가운데 달라지지 않는 것은 어느 것인가요?' },
      { id: 'mixThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isMix,
        text: '① "물체 A·B를 함께 넣기"를 누르면 기록 표에서 물체의 열과 물의 열은 크기와 부호가 서로 어떤가요?<br>② 질량이 같은 알루미늄과 구리 가운데 기록 표의 "열평형 온도"가 더 높은 것은 어느 것인가요?' },
      { id: 'gasThink', label: '생각해 볼 것', kind: 'note', when: isGas,
        text: '① "일정하게 둘 양"을 "온도 일정"으로 두고 "기체의 부피 V"를 1.5 L, 1.0 L로 줄여 가면 기록 표에서 압력 P는 어떻게 달라지나요?<br>② "부피 일정"으로 바꾸고 "물 재킷의 온도"를 100 ℃까지 올리면 "압력–절대 온도" 그래프에서 압력은 절대 온도에 따라 어떻게 달라지나요?<br>③ 기록 표에서 "PV ÷ T"는 부피, 압력, 온도가 달라져도 서로 어떤가요?' },
      { id: 'gasThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isGas,
        text: '① "기체의 종류"를 "헬륨 (He)"으로 바꾸면 "분자의 속력 분포" 그래프에 적힌 "가장 많은 속력"은 질소일 때보다 큰가요, 작은가요?<br>② "값"을 켜고 보면 그때 압력 P는 질소일 때와 서로 어떤가요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('상태 변화와 이상 기체', 60, 96);
    g.font = 'italic 54px Georgia, serif'; g.fillText('Q = cmΔT', 120, 220); g.fillText('PV = NkT', 120, 320);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    answered = false;
    if (world.userData.things) world.userData.things.visible = false;   // (the whole bench is needed)
    const tall = () => window.matchMedia('(max-aspect-ratio: 4/5)').matches;
    const squat = () => window.matchMedia('(max-height: 500px) and (min-aspect-ratio: 4/5)').matches;
    const short = () => tall() && (view.renderer.domElement.clientHeight || innerHeight) < 740;   // (an upright screen with little height: 375×667)
    let moved = true;

    // ---------- shared: labels kept clear of the bars (as in M-06) ----------
    const labelOf = (lines = false, shift = 0) => { const at = new T.Vector3(), one = { at, lines, shift0: shift, l: view.label(at, lines, shift) }; return one; };
    function name(one, on, where, text) { one.l.show(on); if (!on) return; one.at.copy(where); one.base = where.clone(); one.first = false; one.l.write(text); }
    // a name moved sideways on the screen, so that its edge (not its middle) is at its point: dir -1, it stands to the left
    function beside(one, dir) {
      const el = one.l.el, W = el.parentElement?.clientWidth || innerWidth, q = one.at.clone().project(view.camera);
      q.x += dir * (el.offsetWidth / 2 + 3) / W * 2; q.unproject(view.camera); if (!Number.isFinite(q.x)) { moved = true; return; }   // (before the camera has its size: tried again next frame)
      one.at.copy(q); one.base = one.at.clone();
    }
    // a list put at a place on the screen, whatever the view, at the depth of `depth`: its top-left at (left, top) px in the canvas
    function onScreen(one, left, top, depth) {
      const c = view.renderer.domElement, W = c.clientWidth, H = c.clientHeight, z = depth.clone().project(view.camera).z;
      one.at.copy(new T.Vector3((left + one.l.el.offsetWidth / 2) / W * 2 - 1, 1 - top / H * 2, z).unproject(view.camera)); one.base = one.at.clone(); one.wantShift = -1e-6;
      one.first = true;   // (put on the screen: placed before the names, which step aside from it)
    }
    const boxOf = (sel) => { const e = view.renderer.domElement.parentElement.querySelector(sel); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width > 1 ? r : null; };
    // on the left, under the title (and under the key, where they would meet). `below` must be more than layOut's margin (4 px)
    function pin(one, left, below, depth) {
      const el = one.l.el, bx = view.renderer.domElement.getBoundingClientRect(), title = boxOf('.title-pill'), key = boxOf('.key');
      let top = (title ? title.bottom - bx.top : 0) + below;
      if (key && key.left - bx.left < left + el.offsetWidth + 8) top = Math.max(top, key.bottom - bx.top + 6);
      onScreen(one, left, top, depth);
    }
    // on the right, under the mode buttons
    function pinRight(one, right, below, depth) {
      const el = one.l.el, bx = view.renderer.domElement.getBoundingClientRect(), modes = boxOf('.modes');
      onScreen(one, bx.width - right - el.offsetWidth, (modes ? modes.bottom - bx.top : 0) + below, depth);
    }
    // in the middle, just over the premise (or the view bar)
    function overPremise(one, gap, depth) {
      const el = one.l.el, bx = view.renderer.domElement.getBoundingClientRect(), under = boxOf('.premise') || boxOf('.viewbar');
      onScreen(one, (bx.width - el.offsetWidth) / 2, (under ? under.top - bx.top : bx.height) - gap - el.offsetHeight, depth);
    }
    const sprite = new T.Vector3(), upScreen = new T.Vector3();
    // ---------- shared: the names kept clear of each other and of the frame's buttons ----------
    // Every frame each name of the arrangement on screen goes where it was put (its point and its own shift up the screen) if
    // that is clear; else to the nearest clear place, up or down first, then sideways, inside the screen. A list put at a place
    // on the screen (onScreen) goes first, then the names by the things, the other lists of values (keep) last, so a thing's
    // name stays nearest to it. A fixed view that lines things
    // up along the line of sight (the two stations seen from the end of the bench) would otherwise pile their names on each other.
    const FRAME_UI = '.title-pill, .play-pill, .modes, .key, .fan-toggle, .premise, .viewbar, .panel-host .panel, .dock .panel';
    const clash = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
    function layOut(labels) {
      const c = view.renderer.domElement, bx = c.getBoundingClientRect(), W = bx.width, H = bx.height, M = 4;
      const taken = [...c.parentElement.querySelectorAll(FRAME_UI)].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 1 && r.height > 1)
        .map((r) => ({ l: r.left - bx.left - M, t: r.top - bx.top - M, r: r.right - bx.left + M, b: r.bottom - bx.top + M }));
      upScreen.set(0, 1, 0).applyQuaternion(view.camera.quaternion);
      let changed = false;
      for (const one of [...labels.filter((o) => o.first), ...labels.filter((o) => !o.first && !o.keep), ...labels.filter((o) => !o.first && o.keep)]) {
        const el = one.l.el; if (el.hidden || !one.base) continue;
        const want = one.wantShift ?? one.shift0, w = el.offsetWidth, h = el.offsetHeight;
        const p = sprite.copy(one.base).addScaledVector(upScreen, want).project(view.camera);
        if (p.z > 1 || !Number.isFinite(p.x + p.y + p.z)) continue;
        const x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H, left0 = x - w / 2, top0 = want < 0 ? y : y - h;
        const inside = (l, t) => [Math.min(Math.max(l, M), Math.max(M, W - M - w)), Math.min(Math.max(t, M), Math.max(M, H - M - h))];
        const free = (l, t) => !taken.some((r) => clash({ l, t, r: l + w, b: t + h }, r));
        let best = null;
        for (let d = 0; d <= 360 && !best; d += 6) {
          for (const [dx, dy] of d ? [[0, d], [0, -d], [d, 0], [-d, 0], [d, d], [-d, d], [d, -d], [-d, -d]] : [[0, 0]]) {
            const [l, t] = inside(left0 + dx, top0 + dy); if (free(l, t)) { best = [l, t]; break; }
          }
        }
        const [left, top] = best || inside(left0, top0);
        taken.push({ l: left - M, t: top - M, r: left + w + M, b: top + h + M });
        let shift = want, at = one.base;
        if (Math.abs(left - left0) > 0.5 || Math.abs(top - top0) > 0.5) { shift = -1e-6; at = new T.Vector3((left + w / 2) / W * 2 - 1, 1 - top / H * 2, p.z).unproject(view.camera); }
        if (shift === one.l.shift && at.distanceTo(one.at) < 1e-4) continue;
        one.l.shift = shift; one.at.copy(at); changed = true;
      }
      return changed;
    }
    // where a pointer's ray comes nearest to a line (P-15's rule for dragging along a rail)
    const w0 = new T.Vector3();
    function along(ray, point, dir) {
      w0.copy(ray.origin).sub(point);
      const b = ray.direction.dot(dir), d = ray.direction.dot(w0), e = dir.dot(w0), den = 1 - b * b;
      if (den < 0.05) return null;   // (the line within about 13° of the line of sight, as from the top: a small move would throw it end to end)
      return (e - b * d) / den;
    }
    const picker = new T.Raycaster();
    const hitOf = (ray, list) => { picker.ray.copy(ray); world.updateMatrixWorld(true); return picker.intersectObjects(list.filter((o) => o.visible && o.parent?.visible !== false), true)[0] || null; };
    const steel = mat(0x9aa0a8, { roughness: 0.5, metalness: 0.4 }), dark = mat(0x2c2a28);
    const glass = new T.MeshStandardMaterial({ color: 0xd6e8ef, transparent: true, opacity: 0.2, roughness: 0.15, depthWrite: false });
    const openCyl = (r, h, n = 40) => new T.CylinderGeometry(r, r, h, n, 1, true);
    const UPV = new T.Vector3(0, 1, 0);
    // the fixed top view: a drag up or down (a heater, the piston, the weights) is along the line of sight there and is not
    // taken — its hint is not written (the user, 2026-12-08)
    const fromTop = () => ctx.view.kind === 'fixed' && ctx.view.dir === 'top';
    const across = () => Math.tan(view.camera.fov * Math.PI / 360) * view.camera.aspect, upward = () => Math.tan(view.camera.fov * Math.PI / 360);
    // a wide screen's framing: the frame's bar at the top (about 50 px) and the premise with the view buttons at the bottom
    // (about 120 px) take more of a low screen (a phone held sideways, 640×360), so the part of the scene that stands between
    // them on a screen 800 px high is fitted between them on this one: farther back, looking lower. 800 px or more: as given.
    function wideLook(ty, r, phi) {
      const k = upward(), band = (H) => [1 - 100 / H, -1 + 240 / H], [t8, b8] = band(800), [t, b] = band(Math.min(800, window.innerHeight || 800));
      const hi = ty + t8 * r * k, lo = ty + b8 * r * k, far = Math.max(r, (hi - lo) / (t - b) / k);
      view.look({ target: [0, hi - t * far * k, 0], r: far, theta: 0, phi });
    }

    // ---------- shared: a display on a small box (a thermometer's or a sensor's reading) ----------
    function screenBox(parent, w, h, x, y, z) {
      const grp = new T.Group(); parent.add(grp); grp.position.set(x, y, z);
      add(grp, kit.roundedBox(w + 0.12, h + 0.12, 0.12, 0.03), mat(0x3a3f47), 0, 0, 0);
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.round(256 * h / w);
      const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
      // (the face stands clear of the box and is drawn over it: seen from farther, it sank into the box's front — 2026-12-07)
      add(grp, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0, 0.1, false);
      let shown = '';
      grp.userData.write = (title, value) => {
        const key = `${title}|${value}`; if (key === shown) return; shown = key;
        const c = cv.getContext('2d'), W = cv.width, H = cv.height;
        c.fillStyle = '#1c2026'; c.fillRect(0, 0, W, H); c.textAlign = 'center';
        c.fillStyle = '#e8e4d8'; c.font = `600 ${Math.round(H * 0.24)}px "Noto Serif KR", serif`; c.fillText(title, W / 2, H * 0.36);
        c.fillStyle = '#ffd38a'; let px = Math.round(H * 0.36); c.font = `700 ${px}px Georgia, serif`;
        const wide = c.measureText(value).width; if (wide > W * 0.9) { px = Math.floor(px * W * 0.9 / wide); c.font = `700 ${px}px Georgia, serif`; }   // (a long value made smaller to fit)
        c.fillText(value, W / 2, H * 0.82);
        tex.needsUpdate = true;
      };
      return grp;
    }
    // ---------- shared: an immersion heater hung from a stand behind its cup (the heater slides up and down) ----------
    function heaterOf(parent, standZ) {
      const h = new T.Group(); parent.add(h);   // (its origin: the heater's tip)
      const coilMat = new T.MeshStandardMaterial({ color: 0x7a5a4a, roughness: 0.6 });
      add(h, cyl(0.03, 0.03, 1.5, 10), steel, 0, 0.9, 0);
      add(h, cyl(0.055, 0.055, 0.42, 14), coilMat, 0, 0.22, 0);
      add(h, cyl(0.085, 0.085, 0.5, 16), dark, 0, 1.85, 0);
      add(h, box(0.08, 0.06, -standZ), steel, 0, 1.95, standZ / 2);   // (the arm to the stand)
      add(h, box(0.16, 0.2, 0.16), dark, 0, 1.95, standZ);             // (the clamp on the stand)
      h.userData.coil = coilMat;
      return h;
    }
    // ---------- shared: an insulated cup of double glass on a cork foot ----------
    function cupOf(parent, height, inner, outer) {
      add(parent, cyl(outer + 0.05, outer + 0.08, 0.12, 40), mat(0xb48a5a), 0, 0.06, 0);
      add(parent, openCyl(outer, height), glass, 0, 0.12 + height / 2, 0, false, false);
      add(parent, openCyl(inner + 0.03, height), glass, 0, 0.12 + height / 2, 0, false, false);
      const rim = new T.RingGeometry(inner + 0.03, outer, 40); rim.rotateX(-Math.PI / 2);
      add(parent, rim, mat(0xe8e2d4, { side: T.DoubleSide }), 0, 0.12 + height, 0, false);
      add(parent, cyl(inner + 0.03, inner + 0.03, 0.02, 40), mat(0xe8e2d4), 0, 0.13, 0, false);
    }
    // ---------- shared: picture graphs ----------
    // (axes, line and dot are the frame's own: what they draw can be read by pressing the graph)
    const INK = '#f3eedf';
    const ticks = (lo, hi, n = 4) => Array.from({ length: n + 1 }, (_, k) => lo + (hi - lo) * k / n);
    const fifths = (hi) => { const m = hi / 10 ** Math.floor(Math.log10(hi)); return Math.abs(m - 2.5) < 1e-9 || Math.abs(m - 5) < 1e-9 ? 5 : 4; };   // (0, 0.5, … 2.5 rather than 0.625)
    const tidy = (x) => String(Number(x.toPrecision(6)));

    // ================= scene 1: specific heat and heat capacity =================
    const spec = (() => {
      const g = new T.Group(); world.add(g);
      const CUP_H = 1.7, IN_R = 0.45, OUT_R = 0.62, BASE = 0.13, RIM = 0.12 + CUP_H, PARK = RIM + 0.4, STAND_Z = -0.95;
      const stations = ['A', 'B'].map((id, k) => {
        const side = k ? 1 : -1, s = new T.Group(); g.add(s); s.position.x = side * 2.2;
        cupOf(s, CUP_H, IN_R, OUT_R);
        const waterM = new T.MeshStandardMaterial({ color: 0x7fb6e0, transparent: true, opacity: 0.55, roughness: 0.2, depthWrite: false });
        const water = add(s, cyl(IN_R - 0.005, IN_R - 0.005, 1, 40), waterM, 0, 0, 0, false, false);
        const metalM = new T.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.45, metalness: 0.35 });
        const block = add(s, cyl(1, 1, 1, 32), metalM, 0, 0, 0);
        const hole = add(s, cyl(0.05, 0.05, 0.02, 16), dark, 0, 0, 0, false);
        // the stand behind the cup, the heater hung from it; the thermometer's probe and its display
        add(s, box(0.5, 0.06, 0.5), mat(0x6f6a60), 0, 0.03, STAND_Z); add(s, cyl(0.035, 0.035, 4.0, 10), steel, 0, 2.0, STAND_Z);
        const heater = heaterOf(s, STAND_Z); heater.userData.station = id;
        add(s, cyl(0.018, 0.018, CUP_H + 0.4, 8), mat(0xeeeeee), -side * 0.28, BASE + 0.05 + (CUP_H + 0.4) / 2, 0.12, false);
        const display = screenBox(s, 0.74, 0.46, side * 1.05, 0.36, 0.75);
        const st = { id, side, s, water, waterM, block, metalM, hole, heater, display, Q: 0, T: ROOM, on: false, cut: false, y: PARK, trace: [[0, ROOM]], logged: 0,
          name: labelOf(false, 0.2), list: labelOf(true, 0) };
        st.list.keep = true;
        return st;
      });
      let tReal = 0, until = null;
      const massOf = (st) => (Number(ctx.values[`mass${st.id}`]) || 100) / 1000;   // kg
      const isWater = (st) => sampleOf(ctx.values, st.id) === SAMPLES.water;
      // what is in the cup: water fills it to a height; a metal is a block as tall as it is wide, with a hole for the heater
      function shapeOf(st) {
        const m = sampleOf(ctx.values, st.id), cm3 = massOf(st) * 1000 / m.rho;
        if (m === SAMPLES.water) return { h: cm3 / (Math.PI * (IN_R * 10) ** 2) / 10, r: IN_R };
        const r = Math.cbrt(cm3 / (2 * Math.PI)); return { h: 2 * r / 10, r: r / 10 };
      }
      const tipIn = (st) => BASE + (isWater(st) ? 0.06 : shapeOf(st).h * 0.45);
      function resetOne(st) { Object.assign(st, { Q: 0, T: ROOM, on: false, cut: false, pair: false, y: PARK, trace: [[0, ROOM]], logged: 0 }); }
      function toStart() { stations.forEach(resetOne); tReal = 0; until = null; ctx.seek(0); moved = true; }
      function log(st) {
        if (st.Q <= 0 || Math.abs(st.Q - st.logged) < 1e-6) return;
        st.logged = st.Q;
        const m = sampleOf(ctx.values, st.id), kg = massOf(st), dT = st.T - ROOM;
        ctx.tables.specLog?.add([st.id, m.name, String(kg * 1000), comma(st.Q), fix(dT, 2), capText(st.Q / dT), comma(st.Q / (kg * dT))]);
      }
      function advance(dt) {
        let real = dt * SPEC_PACE;
        if (until !== null) real = Math.min(real, until - tReal);
        // (the step ends where a heater turns itself off: the other has had just as much heat until then)
        const capOf = (st) => sampleOf(ctx.values, st.id).c * massOf(st), stopOf = (st) => (isWater(st) ? WATER_STOP : METAL_STOP);
        for (const st of stations) if (st.on && !st.cut) real = Math.min(real, (stopOf(st) - st.T) * capOf(st) / HEATER_W);
        let cutNow = false;
        for (const st of stations) {
          if (!st.on || st.cut || real <= 0) continue;
          const C = capOf(st), stop = stopOf(st);
          st.Q += HEATER_W * real; st.T = ROOM + st.Q / C;
          if (st.T >= stop - 1e-9) { st.T = stop; st.cut = true; cutNow = true; }
          const last = st.trace[st.trace.length - 1];
          if (st.Q - last[0] > 20 || st.cut) st.trace.push([st.Q, st.T]);
        }
        // (one heater turned itself off: the other is turned off with it, so that both always give the same heat)
        if (cutNow) for (const st of stations) if (st.on && !st.cut) { st.cut = true; st.pair = true; st.trace.push([st.Q, st.T]); }
        tReal += Math.max(0, real);
        const ended = until !== null && tReal >= until - 1e-9;
        // (one heater turned itself off: both stop, so that both have had the same heat until then)
        if (cutNow || ended || !stations.some((st) => st.on && !st.cut)) {
          ctx.setPlaying(false); ctx.seek(tReal / SPEC_PACE);
          if (until !== null && (ended || cutNow)) { until = null; stations.forEach(log); }
        }
        moved = true;
      }
      // both heaters lowered at once, from the start, for one minute of real time
      function same() {
        stations.forEach(resetOne); tReal = 0; ctx.seek(0);
        for (const st of stations) { st.on = true; st.y = tipIn(st); }
        until = 60; ctx.setPlaying(true); moved = true;
      }
      const COLORS = { A: GOLD, B: BLUE };
      ctx.pictures.specCurve = {
        key: () => stations.map((st) => `${st.trace.length}:${st.Q.toFixed(0)}:${ctx.values[`mat${st.id}`]}:${ctx.values[`mass${st.id}`]}`).join('/'),
        paint(gr, w, h, size) {
          // (heat in kJ along the bottom: the numbers stay short on a small graph)
          const qMax = niceUp(Math.max(1, ...stations.map((st) => st.Q * 1.05 / 1000))), tMax = niceUp(Math.max(40, ...stations.map((st) => st.T * 1.05)));
          const a = axes(gr, w, h, size, { x0: 0, x1: qMax, y0: 0, y1: tMax, xTicks: ticks(0, qMax, fifths(qMax)), yTicks: ticks(0, tMax, 2), xName: '가한 열 Q (kJ)', yName: '온도 (℃)', read: { y: 2 } });
          const px = (q) => a.px(q / 1000);
          stations.forEach((st, k) => {
            line(gr, st.trace, px, a.py, COLORS[st.id], 2.2);
            dot(gr, px(st.Q), a.py(st.T), size * 0.25, COLORS[st.id]);
            const label = `${st.id}: ${sampleOf(ctx.values, st.id).name} ${Math.round(massOf(st) * 1000)} g`;
            gr.fillStyle = COLORS[st.id]; gr.textAlign = 'left'; gr.fillText(label, a.px(0) + size * 0.5, size * (2.9 + 1.2 * k));   // (one under the other, in the graph's empty top left)
          });
        },
      };
      function draw() {
        const v = ctx.values;
        for (const st of stations) {
          const m = sampleOf(v, st.id), sh = shapeOf(st), water = m === SAMPLES.water;
          st.water.visible = water; st.block.visible = !water; st.hole.visible = !water;
          if (water) { st.water.scale.set(1, sh.h, 1); st.water.position.y = BASE + sh.h / 2; st.waterM.color.setRGB(...heatRGB((st.T - ROOM) / 80)).lerp(new T.Color(0x7fb6e0), 0.55); }
          else { st.block.scale.set(sh.r, sh.h, sh.r); st.block.position.y = BASE + sh.h / 2; st.metalM.color.setHex(m.color); st.hole.position.y = BASE + sh.h + 0.005; }
          st.heater.position.y = st.y;
          st.heater.userData.coil.emissive.setHex(st.on && !st.cut ? 0x8a2a10 : 0x000000);
          st.display.userData.write(`온도계 ${st.id}`, `${fix(st.T, 2)} ℃`);
          const x = st.s.position.x;
          name(st.name, true, new T.Vector3(x + st.side * 0.12, st.y + 1.85, 0), st.on || fromTop() ? `용기 ${st.id}` : `용기 ${st.id}<br>(가열기를 끌어<br>내려 꽂기)`);
          beside(st.name, st.side);
          const dT = st.T - ROOM, kg = massOf(st);
          const lines = [`<b>${st.id}</b>: ${m.name} ${Math.round(kg * 1000)} g (비열 ${comma(m.c)} J/kg·℃)`, `가한 열 Q = <b>${comma(st.Q)} J</b>`,
            `온도 변화 ΔT = <b>${fix(dT, 2)} ℃</b>`, `열용량 Q ÷ ΔT = ${dT > 0.05 ? `${capText(st.Q / dT)} J/℃` : '—'}`,
            st.cut ? (st.pair ? `용기 ${st.id === 'A' ? 'B' : 'A'}의 가열기와 함께 꺼졌습니다` : water ? `물이 끓지 않도록 ${WATER_STOP} ℃에서 가열기가 꺼졌습니다` : `${METAL_STOP} ℃에서 가열기가 꺼졌습니다`) : ''];
          name(st.list, !!v.numbers, new T.Vector3(x, 0, 0.9), lines.filter(Boolean).join('<br>'));
          st.list.wantShift = -0.05;
          // (a low wide screen seen from the side or the top: from the side the two lists stand in a line, from the top they fall
          // under the premise, and no room is left by them — A at the top left, B at the top right, as in the mixing arrangement)
          if (v.numbers && squat() && ctx.view.kind === 'fixed' && ['left', 'right', 'top'].includes(ctx.view.dir)) { if (st.id === 'A') pin(st.list, 16, 10, st.list.at.clone()); else pinRight(st.list, 16, 10, st.list.at.clone()); }
        }
      }
      return {
        g, labels: stations.flatMap((st) => [st.name, st.list]), toStart, advance, draw, same, idle: () => !stations.some((st) => st.on && !st.cut),
        moving: () => false,
        handles: () => stations.map((st) => st.heater),
        grip(found) {
          let o = found.object; while (o && !o.userData.station) o = o.parent;
          const st = o && stations.find((one) => one.id === o.userData.station);
          return st ? { kind: 'heater', st, wasOn: st.on } : null;
        },
        drag(grip, ray) {
          const st = grip.st, s = along(ray, new T.Vector3(st.s.position.x, 0, 0), UPV); if (s === null) return;
          // (the two heaters move together: both in, or both out — the same heat always given to A and B; the user's wish, 2026-12-07)
          if (grip.off === undefined) { grip.off = s - st.y; until = null; stations.forEach((o) => { o.on = false; }); ctx.setPlaying(false); }   // (a timed run broken off by hand is no longer timed)
          st.y = Math.min(PARK, Math.max(tipIn(st), s - grip.off));
          for (const o of stations) if (o !== st) o.y = Math.min(PARK, Math.max(tipIn(o), st.y));
          moved = true;
        },
        drop(grip) {
          const st = grip.st;
          if (st.y < RIM - 0.1) { for (const o of stations) { o.y = tipIn(o); o.on = true; } if (!stations.some((o) => o.cut)) ctx.setPlaying(true); }
          else { for (const o of stations) { o.y = PARK; o.on = false; } if (grip.wasOn) stations.forEach(log); }
          moved = true;
        },
        frame() { const r = Math.max(11.5, 3.9 / across(), 3.3 / upward()); if (tall()) view.look({ target: [0, 1.2, 0], r, theta: 0, phi: 1.25 }); else wideLook(1.8, r, 1.25); },
        state: () => stations.map((st) => ({ id: st.id, Q: st.Q, T: st.T, on: st.on, cut: st.cut })),
      };
    })();

    // ================= scene 1, the other arrangement: changes of state and latent heat =================
    const phase = (() => {
      const g = new T.Group(); world.add(g);
      const CUP_H = 2.0, IN_R = 0.45, OUT_R = 0.62, BASE = 0.13, RIM = 0.12 + CUP_H, PARK = RIM + 0.4, STAND_Z = -0.95;
      const AREA_CM = Math.PI * (IN_R * 10) ** 2;   // cm²
      cupOf(g, CUP_H, IN_R, OUT_R);
      const waterM = new T.MeshStandardMaterial({ color: 0x7fb6e0, transparent: true, opacity: 0.55, roughness: 0.2, depthWrite: false });
      const water = add(g, cyl(IN_R - 0.005, IN_R - 0.005, 1, 40), waterM, 0, 0, 0, false, false);
      // crushed ice: cubes of 1.2 cm, laid in layers from the bottom (a cube for about 2 g)
      const CUBE = 0.12, MAXC = 270, spots = [];
      for (let j = 0; spots.length < MAXC; j++) for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) {
        const x = (a + (j % 2) * 0.5) * 0.125 + (Math.random() - 0.5) * 0.03, z = (b + (j % 2) * 0.5) * 0.125 + (Math.random() - 0.5) * 0.03;
        if (Math.hypot(x, z) < IN_R - 0.08 && spots.length < MAXC) spots.push({ x, y: j * 0.112 + CUBE / 2, z, r: [Math.random() * TAU, Math.random() * TAU, Math.random() * TAU] });
      }
      const PER_LAYER = spots.filter((p) => p.y < 0.1).length;
      const iceMesh = new T.InstancedMesh(new T.BoxGeometry(CUBE, CUBE, CUBE), new T.MeshStandardMaterial({ color: 0xe9f5fc, transparent: true, opacity: 0.85, roughness: 0.25 }), MAXC);
      iceMesh.frustumCulled = false; g.add(iceMesh);
      const BUBBLES = 30, bubbleMesh = new T.InstancedMesh(new T.SphereGeometry(0.028, 8, 6), new T.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.8 }), BUBBLES);
      bubbleMesh.frustumCulled = false; g.add(bubbleMesh);
      const bubbles = Array.from({ length: BUBBLES }, () => ({ x: 0, y: -1, z: 0, s: 0 }));
      // the white mist forms a little above the water (tiny drops of water); the vapour itself cannot be seen
      const puffs = Array.from({ length: 10 }, () => { const m = add(g, new T.SphereGeometry(0.16, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }), 0, 0, 0, false, false); return { m, age: Math.random() * 2 }; });
      add(g, box(0.5, 0.06, 0.5), mat(0x6f6a60), 0, 0.03, STAND_Z); add(g, cyl(0.035, 0.035, 4.4, 10), steel, 0, 2.2, STAND_Z);
      const heater = heaterOf(g, STAND_Z); heater.userData.station = 'P';
      add(g, cyl(0.018, 0.018, CUP_H + 0.4, 8), mat(0xeeeeee), 0.28, BASE + 0.05 + (CUP_H + 0.4) / 2, 0.12, false);
      const display = screenBox(g, 0.74, 0.46, 1.05, 0.36, 0.75);

      // the magnifiers, left and right, each dragged up and down beside the cup: the particles where its line points
      const LENS_R = 0.5, NP = 30, SPACE = 0.155, V0 = 0.18;   // V0: the particles' rms speed in the magnifier at 0 ℃ (the same in ice, water and vapour)
      const atomGeo = new T.SphereGeometry(0.05, 12, 8);
      const lenses = [-1, 1].map((side) => {
        const l = new T.Group(); g.add(l);
        const face = new T.Group(); l.add(face);
        add(face, new T.TorusGeometry(LENS_R + 0.06, 0.045, 10, 48), mat(0x2c2a28), 0, 0, 0, false);
        const back = add(face, new T.CircleGeometry(LENS_R + 0.05, 48), new T.MeshBasicMaterial({ color: 0x1b2233, transparent: true, opacity: 0.88 }), 0, 0, -0.01, false);
        const atoms = new T.InstancedMesh(atomGeo, new T.MeshBasicMaterial({ color: 0xffffff }), NP); atoms.frustumCulled = false; face.add(atoms);
        const pointer = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: 0x2c2a28 })); g.add(pointer);
        const ps = Array.from({ length: NP }, (_, k) => ({ hx: ((k % 6) - 2.5) * SPACE + (Math.floor(k / 6) % 2) * SPACE / 2, hy: (Math.floor(k / 6) - 2) * SPACE * 0.87, x: 0, y: 0, vx: 0, vy: 0, w: [6 + Math.random() * 2, 6 + Math.random() * 2], p: [Math.random() * TAU, Math.random() * TAU] }));
        back.userData.lens = l;
        l.userData = { side, face, atoms, pointer, ps, back, kind: '', at: side < 0 ? 0.03 : 0.35, label: labelOf(true, 0.6) };
        return l;
      });
      const list = labelOf(true, 0); list.keep = true;
      const heaterName = labelOf(false, 0.2);

      let E = 0, on = false, y = PARK, trace = [[0, -10, 1]], lowest = 0, highest = 0, seg = { from: 0, dir: 1 }, guessed = false;   // (guessed: a guess had been made when the heating began)
      const massKg = () => (Number(ctx.values.ice) || 100) / 1000, t0 = () => Number(ctx.values.ice0) || 0, power = () => Number(ctx.values.power) || 500;
      const cooling = () => ctx.values.dev === 'cool';
      // the ends of the four parts: the ice warmed, melted, the water warmed, boiled away
      function ends() { const m = massKg(), e1 = C_ICE * m * (0 - t0()), e2 = e1 + L_MELT * m, e3 = e2 + C_WATER * m * 100, e4 = e3 + L_BOIL * m; return [e1, e2, e3, e4]; }
      // (cooling: down to −20 ℃, and only before the water has begun to boil — the vapour gone does not come back)
      const coldest = () => C_ICE * massKg() * (COOL_TO - t0());
      const boiled = () => E > ends()[2] + 1e-6;
      function stateAt(e) {
        const m = massKg(), [e1, e2, e3, e4] = ends();
        if (e < e1) return { T: t0() + e / (C_ICE * m), ice: m, water: 0, part: 0 };
        if (e < e2) { const ice = m - (e - e1) / L_MELT; return { T: 0, ice, water: m - ice, part: 1 }; }
        if (e < e3) return { T: (e - e2) / (C_WATER * m), ice: 0, water: m, part: 2 };
        if (e < e4) return { T: 100, ice: 0, water: m - (e - e3) / L_BOIL, part: 3 };
        return { T: 100, ice: 0, water: 0, part: 4 };
      }
      const PARTS = ['얼음의 온도가 오름 (고체)', '녹음 (고체 + 액체)', '물의 온도가 오름 (액체)', '끓음 (액체 + 기체)'];
      const COOL_PARTS = ['얼음의 온도가 내려감 (고체)', '얼음이 됨 (액체 + 고체)', '물의 온도가 내려감 (액체)'];
      const PART_NAMES = ['고체', '고체 + 액체', '액체', '액체 + 기체'];
      // (the screen's pace is set at the start: the whole heating takes about 40 s of the screen with the power then set)
      function setPace() { PHASE_PACE.now = ends()[3] / power() / PHASE_SCREEN; }
      function toStart() { E = 0; lowest = 0; highest = 0; on = false; y = PARK; trace = [[0, t0(), 1]]; seg = { from: 0, dir: 1 }; setPace(); ctx.seek(0); moved = true; }
      // A row of the record table for each whole part gone through in one direction (from one of its ends to the other; the
      // start and −20 ℃ count as ends): the heat in (+) or out (−), the change of temperature, and that heat for 1 kg.
      function stops() { return [coldest(), 0, ...ends()].filter((x, k, all) => all.findIndex((o) => Math.abs(o - x) < 1e-6) === k).sort((a, b) => a - b); }
      const atStop = (e) => stops().some((x) => Math.abs(x - e) < 1e-6);
      function row(from, to) {
        if (Math.abs(to - from) < 1) return;   // (a part of no length: turned back right at an end)
        const m = massKg(), part = stateAt((from + to) / 2).part, q = to - from, dT = stateAt(to).T - stateAt(from).T;
        const name = q > 0 ? PARTS[part] : COOL_PARTS[part];
        const perKg = (x) => (Math.abs(x) < 100 ? fix(x, 1) : comma(x));   // kJ/kg (the user's choice, 2026-12-07: 2,260 kJ/kg, not 2,260,000 J/kg)
        ctx.tables.phaseLog?.add([name, String(Math.round(m * 1000)), (q > 0 ? '+' : '') + comma(q), (dT > 0 ? '+' : '') + fix(dT, 0), (q > 0 ? '+' : '') + perKg(q / m / 1000)]);
      }
      const canRun = () => (cooling() ? !boiled() && E > coldest() + 1e-6 : E < ends()[3] - 1e-9);
      function advance(dt) {
        const dir = cooling() ? -1 : 1;
        if (!on || !canRun()) { ctx.setPlaying(false); moved = true; return; }
        if (dir > 0 && E === 0) guessed = Boolean(ctx.values.guess);
        if (seg.dir !== dir) seg = { from: atStop(E) ? E : null, dir };   // (turned back inside a part: that part is not a whole one)
        const b = ends(), before = E, lo = coldest();
        E = dir > 0 ? Math.min(b[3], E + power() * dt * PHASE_PACE.now) : Math.max(lo, E - power() * dt * PHASE_PACE.now);
        // the ends passed in this step, in the order passed
        const passed = stops().filter((x) => (dir > 0 ? x > before + 1e-9 && x <= E + 1e-9 : x < before - 1e-9 && x >= E - 1e-9));
        if (dir < 0) passed.reverse();
        for (const x of passed) { if (seg.from !== null) row(seg.from, x); seg.from = x; }
        if (dir > 0 && guessed && passed.some((x) => Math.abs(x - b[1]) < 1e-6) && ctx.values.guess && !answered) { answered = true; ctx.set('guess', ctx.values.guess); }   // (the answer of the prediction: its option is written anew)
        lowest = Math.min(lowest, E); highest = Math.max(highest, E);
        const st = stateAt(E), last = trace[trace.length - 1];
        if (Math.abs(E - last[0]) > b[3] / 400 || st.part !== stateAt(last[0]).part || last[2] !== dir || E >= b[3] || E <= lo) trace.push([E, st.T, dir]);
        if ((dir > 0 && E >= b[3] - 1e-9) || (dir < 0 && E <= lo + 1e-9)) { on = dir < 0; ctx.setPlaying(false); }
        moved = true;
      }
      ctx.pictures.phaseCurve = {
        key: () => `${trace.length}:${E.toFixed(0)}:${ctx.values.ice}:${ctx.values.ice0}:${ctx.values.dev}`,
        paint(gr, w, h, size) {
          // the heat axis grows with the heat taken in (so each part can be seen while it happens); below 0 once heat is taken out
          const xMax = niceUp(Math.max(5, highest / 1000 * 1.08)), xMin = lowest < -1 ? -niceUp(-lowest / 1000 * 1.08) : 0;
          const step = niceUp((xMax - xMin) / 4), xTicks = []; for (let x = Math.ceil(xMin / step) * step; x <= xMax + 1e-9; x += step) xTicks.push(Math.round(x * 1e6) / 1e6);
          const a = axes(gr, w, h, size, { x0: xMin, x1: xMax, y0: -20, y1: 120, xTicks, yTicks: [-20, 0, 50, 100], xName: lowest < -1 || ctx.values.dev === 'cool' ? '받은 열 (kJ, 잃으면 −)' : '받은 열 (kJ)', yName: '온도 (℃)', fx: (x) => minus(tidy(x)), read: { y: 1 } });
          // heating in gold, cooling in blue (the cooling goes back along the same line)
          // (gold drawn wide first, blue narrow over it: where the cooling goes back along the heating, both are seen)
          for (const dir of [1, -1]) for (let k = 1; k < trace.length; k++) if (trace[k][2] === dir) line(gr, [[trace[k - 1][0] / 1000, trace[k - 1][1]], [trace[k][0] / 1000, trace[k][1]]], a.px, a.py, dir > 0 ? GOLD : BLUE, dir > 0 ? 4 : 1.8);
          const st = stateAt(E); if (E !== 0 || trace.length > 1) dot(gr, a.px(E / 1000), a.py(st.T), size * 0.25, cooling() ? BLUE : GOLD);
          // the parts' names over them, where there is room
          const b = ends(); gr.fillStyle = 'rgba(243, 238, 223, 0.85)'; gr.textAlign = 'center';
          b.forEach((end, k) => {
            const from = k ? b[k - 1] : lowest, to = Math.min(highest, end); if (to <= from) return;
            const x0 = a.px(from / 1000), x1 = a.px(to / 1000), name = PART_NAMES[k], tw = gr.measureText(name).width;
            if (x1 - x0 < tw + size * 0.4) return;
            const yMid = k === 1 ? 0 : k === 3 ? 100 : k === 0 ? (stateAt(from).T + 0) / 2 : 50;
            gr.fillText(name, (x0 + x1) / 2, a.py(yMid) - size * 0.7);
          });
          if (lowest < -1 || ctx.values.dev === 'cool') { gr.textAlign = 'right'; gr.fillStyle = BLUE; gr.fillText('냉각', a.right, size * 0.75); gr.fillStyle = GOLD; gr.fillText('가열', a.right - gr.measureText('냉각').width - size * 0.6, size * 0.75); }
        },
      };
      // the particles in a magnifier: in ice, shaking about their places; in water, moving among each other, as closely packed;
      // above boiling water, far apart. The same rms speed at the same temperature.
      const kindName = { solid: '얼음 (고체)', liquid: '물 (액체)', gas: '수증기 (기체)', none: '수면 위' };
      function stepLens(l, dt, kind, TK) {
        const { ps } = l.userData, vrms = V0 * Math.sqrt(TK / ZERO), now = performance.now() / 1000;
        if (l.userData.kind !== kind) {
          l.userData.kind = kind;
          ps.forEach((p, k) => {
            if (kind === 'gas') { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 0.4; p.x = r * Math.cos(a); p.y = r * Math.sin(a); }
            else { p.x = p.hx + (kind === 'liquid' ? (Math.random() - 0.5) * 0.05 : 0); p.y = p.hy; }
            const a = Math.random() * TAU; p.vx = vrms * Math.cos(a); p.vy = vrms * Math.sin(a);
          });
        }
        const n = kind === 'gas' ? 4 : kind === 'none' ? 0 : NP;
        if (kind === 'liquid') {
          for (let s = 0; s < 3; s++) {
            const h = dt / 3;
            for (const p of ps) { p.vx += (Math.random() - 0.5) * vrms * 2.5 * h * 10; p.vy += (Math.random() - 0.5) * vrms * 2.5 * h * 10; }
            for (let i = 0; i < NP; i++) for (let j = i + 1; j < NP; j++) {
              const a = ps[i], b = ps[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
              if (d < SPACE * 0.97 && d > 1e-6) { const push = (SPACE * 0.97 - d) * 0.5, ux = dx / d, uy = dy / d; a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
                const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy; if (rel < 0) { a.vx += rel * ux; a.vy += rel * uy; b.vx -= rel * ux; b.vy -= rel * uy; } }
            }
            let sum = 0;
            for (const p of ps) {
              p.x += p.vx * h; p.y += p.vy * h;
              const r = Math.hypot(p.x, p.y), lim = LENS_R - 0.06;
              if (r > lim) { const ux = p.x / r, uy = p.y / r, out = p.vx * ux + p.vy * uy; if (out > 0) { p.vx -= 2 * out * ux; p.vy -= 2 * out * uy; } p.x = ux * lim; p.y = uy * lim; }
              sum += p.vx * p.vx + p.vy * p.vy;
            }
            const f = vrms / Math.sqrt(sum / NP || 1); for (const p of ps) { p.vx *= f; p.vy *= f; }
          }
        } else if (kind === 'gas') {
          for (let k = 0; k < n; k++) {
            const p = ps[k], sp = Math.hypot(p.vx, p.vy) || 1; p.vx *= vrms / sp; p.vy *= vrms / sp;
            p.x += p.vx * dt; p.y += p.vy * dt;
            const r = Math.hypot(p.x, p.y), lim = LENS_R - 0.06;
            if (r > lim) { const ux = p.x / r, uy = p.y / r, out = p.vx * ux + p.vy * uy; if (out > 0) { p.vx -= 2 * out * ux; p.vy -= 2 * out * uy; } p.x = ux * lim; p.y = uy * lim; }
          }
        }
        const mtx = new T.Matrix4(), col = new T.Color().setRGB(...heatRGB((TK - ZERO + 20) / 120)), amp = vrms / 6.5;
        for (let k = 0; k < NP; k++) {
          const p = ps[k];
          if (k >= n) { mtx.makeScale(0, 0, 0); l.userData.atoms.setMatrixAt(k, mtx); continue; }
          const x = kind === 'solid' ? p.hx + amp * Math.sin(p.w[0] * now + p.p[0]) : p.x, yy = kind === 'solid' ? p.hy + amp * Math.sin(p.w[1] * now + p.p[1]) : p.y;
          mtx.makeTranslation(x, yy, 0.02); l.userData.atoms.setMatrixAt(k, mtx); l.userData.atoms.setColorAt(k, col);
        }
        l.userData.atoms.instanceMatrix.needsUpdate = true; if (l.userData.atoms.instanceColor) l.userData.atoms.instanceColor.needsUpdate = true;
      }
      let layout = { hw: 0, iceBase: 0, iceTop: 0 }, lastNow = performance.now();
      function draw() {
        const v = ctx.values, st = stateAt(E), m = massKg(), now = performance.now(), dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
        const hw = st.water * 1000 / AREA_CM / 10;   // units
        water.visible = hw > 0.002; water.scale.set(1, Math.max(hw, 0.001), 1); water.position.y = BASE + hw / 2;
        // the ice: as many cubes as its mass (packed loosely), floating once there is water under it
        const total = Math.min(MAXC, Math.round(m * 1000 * 0.52)), shown = Math.round(total * st.ice / m), layers = Math.ceil(shown / PER_LAYER);
        const iceH = layers * 0.112, base = BASE + Math.max(0, hw - iceH * 0.9);
        const mtx = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(1, 1, 1), at = new T.Vector3();
        for (let k = 0; k < MAXC; k++) {
          if (k < shown) { const p = spots[k]; e.set(...p.r); q.setFromEuler(e); at.set(p.x, base + p.y, p.z); mtx.compose(at, q, one); }
          else mtx.makeScale(0, 0, 0);
          iceMesh.setMatrixAt(k, mtx);
        }
        iceMesh.instanceMatrix.needsUpdate = true;
        layout = { hw, iceBase: base - BASE, iceTop: shown ? base - BASE + iceH : 0 };
        // boiling: bubbles from the heater up through the water, and the mist above the cup
        const boiling = on && st.part === 3;
        bubbles.forEach((b, k) => {
          if (boiling && (b.y < 0 || b.y > BASE + hw)) { b.x = (Math.random() - 0.5) * 0.3; b.z = (Math.random() - 0.5) * 0.3; b.y = BASE + 0.1 + Math.random() * 0.2; b.s = 0.4 + Math.random() * 0.4; }
          if (boiling || (b.y >= 0 && b.y < BASE + hw)) b.y += b.s * dt; if (b.y > BASE + hw) b.y = -1;
          mtx.makeTranslation(b.x, b.y < 0 ? -9 : b.y, b.z); bubbleMesh.setMatrixAt(k, mtx);
        });
        bubbleMesh.instanceMatrix.needsUpdate = true;
        puffs.forEach((p, k) => {
          p.age += dt; if (p.age > 2) p.age -= 2;
          p.m.material.opacity = boiling ? 0.22 * Math.sin(Math.PI * p.age / 2) : Math.max(0, p.m.material.opacity - dt * 0.3);
          p.m.position.set(Math.sin(k * 2.1) * 0.2 + p.age * 0.08 * Math.cos(k), RIM + 0.25 + p.age * 0.45, Math.cos(k * 1.7) * 0.15);
          p.m.scale.setScalar(0.6 + p.age * 0.5);
        });
        const cool = cooling(), running = on && (cool ? !boiled() && E > coldest() + 1e-6 : E < ends()[3]);
        heater.position.y = y; heater.userData.coil.color.setHex(cool ? 0x7fa6d8 : 0x7a5a4a); heater.userData.coil.emissive.setHex(running ? (cool ? 0x1c3f80 : 0x8a2a10) : 0x000000);
        display.userData.write('온도계', `${fix(st.T, 1)} ℃`);
        name(heaterName, true, new T.Vector3(-0.12, y + 1.85, 0), y < RIM - 0.1 || fromTop() ? (cool ? '냉각기' : '가열기') : `${cool ? '냉각기' : '가열기'}<br>(끌어 내려 꽂기)`);   // (in the cup, though stopped: no hint)
        beside(heaterName, -1);
        // the magnifiers
        for (const l of lenses) {
          const { side, face, pointer, label } = l.userData, show = !!v.lens;
          l.visible = show; pointer.visible = show; if (!show) { label.l.show(false); continue; }
          const yy = BASE + l.userData.at * CUP_H, inside = new T.Vector3(side * 0.22, yy, 0.1);
          const rel = yy - BASE, kind = layout.iceTop > rel && rel >= layout.iceBase - 0.01 ? 'solid' : rel < layout.hw ? 'liquid' : st.part === 3 && on ? 'gas' : 'none';
          const ly = Math.max(yy, LENS_R + 0.15);   // (the magnifier stays over the bench: its line points down to the place it shows)
          l.position.set(side * 1.75, ly, 0.2); face.quaternion.copy(view.camera.quaternion);
          const pts = pointer.geometry.attributes.position; pts.setXYZ(0, side * (1.75 - LENS_R - 0.08), ly, 0.2); pts.setXYZ(1, inside.x, inside.y, inside.z); pts.needsUpdate = true;
          stepLens(l, dt, kind, st.T + ZERO);
          const text = kind === 'none' ? (st.part === 4 ? '<b>빈 컵</b><br>(수증기는 빠져나감)' : '<b>수면 위</b><br>(끓기 시작하면 수증기)') : `<b>${fix(st.T, 1)} ℃</b> ${kindName[kind]}<br>입자의 평균 운동 에너지<br>0 ℃의 ${fix((st.T + ZERO) / ZERO, 2)}배`;
          name(label, true, new T.Vector3(side * 1.75, ly + LENS_R + 0.05, 0.2), text);
          if (tall()) beside(label, side);
        }
        // the values
        const lines = [`얼음 ${Math.round(m * 1000)} g (처음 ${minus(String(t0()))} ℃), ${cool ? '냉각기' : '가열기'} ${power()} W`, `${cool || E < 0 ? '받은 열 (잃으면 −)' : '받은 열'} <b>${comma(E)} J</b>`, `온도 <b>${fix(st.T, 1)} ℃</b>`,
          `얼음 ${fix(st.ice * 1000, 1)} g, 물 ${fix(st.water * 1000, 1)} g${st.part >= 3 ? `, 빠져나간 수증기 ${fix((m - st.water) * 1000, 1)} g` : ''}`,
          st.part === 4 ? '물이 모두 수증기가 되었습니다' : '', cool && boiled() ? '끓기 시작한 뒤에는 냉각기가 작동하지 않습니다' : cool && on && E <= coldest() + 1e-6 ? `${minus(String(COOL_TO))} ℃에서 냉각기가 꺼졌습니다` : ''];
        name(list, !!v.numbers, new T.Vector3(0, 0, 1.0), lines.filter(Boolean).join('<br>'));
        list.wantShift = undefined;
        if (v.numbers) { if (tall()) overPremise(list, 8, new T.Vector3(0, 1, 0)); else pin(list, 16, 10, new T.Vector3(0, 1, 0)); }
      }
      return {
        g, labels: [list, heaterName, ...lenses.map((l) => l.userData.label)], toStart, advance, draw,
        // (the play button with the device out: it is put in — as the other arrangements of this scene)
        putIn() { if (on) return; y = BASE + 0.06; on = true; moved = true; },
        repace() { if (E === 0 && trace.length < 2) setPace(); },   // (not started yet: the screen's pace follows the power set)
        moving: () => !!ctx.values.lens || on,
        handles: () => [heater, ...lenses.map((l) => l.userData.back)],
        grip(found) {
          let o = found.object; while (o && !o.userData.lens && !o.userData.station) o = o.parent;
          if (o?.userData.lens) return { kind: 'lens', lens: o.userData.lens };
          return o ? { kind: 'heater', wasOn: on } : null;
        },
        drag(grip, ray) {
          const s = along(ray, grip.kind === 'lens' ? new T.Vector3(grip.lens.userData.side * 1.75, 0, 0.2) : new T.Vector3(0, 0, 0), UPV); if (s === null) return;
          if (grip.kind === 'lens') {
            if (grip.off === undefined) grip.off = s - (BASE + grip.lens.userData.at * CUP_H);
            grip.lens.userData.at = Math.min(1.15, Math.max(0.02, (s - grip.off - BASE) / CUP_H)); moved = true; return;
          }
          if (grip.off === undefined) { grip.off = s - y; on = false; ctx.setPlaying(false); }
          y = Math.min(PARK, Math.max(BASE + 0.06, s - grip.off)); moved = true;
        },
        drop(grip) {
          if (grip.kind === 'lens') return;
          if (y < RIM - 0.1) { y = BASE + 0.06; on = true; if (canRun()) ctx.setPlaying(true); }
          else { y = PARK; on = false; }
          moved = true;
        },
        frame() { const r = Math.max(10.5, 2.55 / across(), 3.4 / upward()); if (tall()) view.look({ target: [0, 1.3, 0], r, theta: 0, phi: 1.28 }); else wideLook(2.0, r, 1.28); },
        state: () => ({ E, on, ...stateAt(E) }),
      };
    })();

    // ================= scene 1, advanced: thermal equilibrium (problem 4 of page 75) =================
    // Two calorimeters A and B, each with water at 20 ℃, and beside each a bath (boiling water, or water with ice) where a
    // block of metal hangs on a thread from a rail. Lifted out, carried over and lowered into the calorimeter, the block and
    // the water exchange heat until they are at one temperature: T = (c₁m₁T₁ + c₂m₂T₂) / (c₁m₁ + c₂m₂). Both temperatures
    // approach it as e^(−t/τ) (τ the same for all: how fast is not what is studied), so the heat the block gives is the heat
    // the water takes at every moment.
    const mix = (() => {
      const g = new T.Group(); world.add(g);
      const CUP_H = 1.7, IN_R = 0.4, OUT_R = 0.55, BASE = 0.13, RIM = 0.12 + CUP_H, CLEAR = RIM + 0.15, TOP = 2.75, RAIL_Y = 3.35;
      const AREA_CM = Math.PI * (IN_R * 10) ** 2;   // cm²
      const BATH_R = 0.42, BATH_FLOOR = 0.27, BATH_RIM = 0.22 + 1.0, BATH_WATER = 0.78;
      const stations = ['A', 'B'].map((id, k) => {
        const side = k ? 1 : -1, s = new T.Group(); g.add(s); s.position.x = side * 2.3;
        const cupX = -side * 0.8, bathX = side * 0.8;
        // the calorimeter, its water, the thermometer's probe and display
        const cup = new T.Group(); s.add(cup); cup.position.x = cupX; cupOf(cup, CUP_H, IN_R, OUT_R);
        const waterM = new T.MeshStandardMaterial({ color: 0x7fb6e0, transparent: true, opacity: 0.55, roughness: 0.2, depthWrite: false });
        const water = add(cup, cyl(IN_R - 0.005, IN_R - 0.005, 1, 40), waterM, 0, 0, 0, false, false);
        add(cup, cyl(0.018, 0.018, CUP_H + 0.4, 8), mat(0xeeeeee), -side * 0.24, BASE + 0.05 + (CUP_H + 0.4) / 2, 0.28, false);
        const display = screenBox(s, 0.74, 0.46, cupX - side * 0.95, 0.36, 0.75);
        // the bath: a beaker on a hot plate (boiling water) or with ice in it
        const plateTop = mat(0x8c4a3c);
        add(s, box(1.0, 0.2, 1.0), mat(0x3a3f47), bathX, 0.1, 0); add(s, cyl(0.4, 0.4, 0.02, 32), plateTop, bathX, 0.21, 0, false);
        add(s, openCyl(BATH_R + 0.03, 1.0), glass, bathX, 0.22 + 0.5, 0, false, false);
        add(s, cyl(BATH_R + 0.03, BATH_R + 0.03, 0.02, 32), glass, bathX, 0.23, 0, false, false);
        const bathM = new T.MeshStandardMaterial({ color: 0x7fb6e0, transparent: true, opacity: 0.5, roughness: 0.2, depthWrite: false });
        add(s, cyl(BATH_R, BATH_R, BATH_WATER - 0.24, 32), bathM, bathX, 0.24 + (BATH_WATER - 0.24) / 2, 0, false, false);
        const ice = Array.from({ length: 5 }, (_, j) => { const c = add(s, box(0.13, 0.13, 0.13), new T.MeshStandardMaterial({ color: 0xe9f5fc, transparent: true, opacity: 0.85, roughness: 0.25 }), bathX + Math.cos(j * 1.3 + k) * 0.27, BATH_WATER - 0.02, Math.sin(j * 1.3 + k) * 0.27); c.rotation.set(j, j * 0.7, 0); return c; });
        const puffs = Array.from({ length: 4 }, (_, j) => ({ m: add(s, new T.SphereGeometry(0.13, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }), bathX, 0, 0, false, false), age: j * 0.5 }));
        // the rail over both, on a stand behind; the slider, the thread and the block
        add(s, box(0.5, 0.06, 0.5), mat(0x6f6a60), 0, 0.03, -0.85); add(s, cyl(0.035, 0.035, RAIL_Y + 0.1, 10), steel, 0, (RAIL_Y + 0.1) / 2, -0.85);
        add(s, box(0.06, 0.06, 0.85), steel, 0, RAIL_Y, -0.425);
        add(s, box(2.0, 0.06, 0.06), steel, 0, RAIL_Y, 0);
        const slider = add(s, box(0.14, 0.12, 0.12), dark, 0, RAIL_Y - 0.03, 0);
        const thread = add(s, cyl(0.007, 0.007, 1, 6), mat(0xf0ede4), 0, 0, 0, false);
        const metalM = new T.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.45, metalness: 0.35 });
        const block = add(s, cyl(1, 1, 1, 32), metalM, 0, 0, 0);
        const hook = add(s, new T.TorusGeometry(0.035, 0.01, 6, 16), dark, 0, 0, 0, false);
        const grab = add(s, cyl(0.36, 0.36, 0.8, 12), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }), 0, 0, 0, false, false);
        grab.userData.station = id;
        const st = { id, side, s, cupX, bathX, water, waterM, display, plateTop, bathM, ice, puffs, slider, thread, block, metalM, hook, grab,
          x: bathX, y: BATH_FLOOR, inCup: false, settled: false, t: 0, Tb: 100, Tw: ROOM, trace: [],
          name: labelOf(false, 0.2), list: labelOf(true, 0) };
        st.list.keep = true;
        return st;
      });
      let tReal = 0;
      const hot = () => ctx.values.from !== 'cold';
      const T0 = () => (hot() ? 100 : 0);
      const metalOf = (st) => SAMPLES[ctx.values[`obj${st.id}`]] || SAMPLES.iron;
      const mb = () => (Number(ctx.values.objM) || 200) / 1000, mw = () => (Number(ctx.values.mixW) || 200) / 1000;   // kg
      const MIX_TAU = 15;                  // real seconds
      const evenT = (st) => { const cb = metalOf(st).c * mb(), cw = C_WATER * mw(); return (cb * T0() + cw * ROOM) / (cb + cw); };
      const sizeOf = (st) => { const r = Math.cbrt(mb() * 1000 / metalOf(st).rho / (2 * Math.PI)); return { r: r / 10, h: 2 * r / 10 }; };   // units (as tall as wide)
      // the water's top in the calorimeter (units above its floor), with the block's bottom at yb (units above the floor)
      function levelOf(st, yb) {
        const { r, h } = sizeOf(st), Vw = mw() * 1000, Ab = Math.PI * (r * 10) ** 2, ybc = Math.max(0, yb * 10), hbc = h * 10;
        const L0 = Vw / AREA_CM; if (L0 <= ybc) return L0 / 10;
        const L1 = (Vw - Ab * ybc) / (AREA_CM - Ab); if (L1 <= ybc + hbc) return L1 / 10;
        return (Vw + Ab * hbc) / AREA_CM / 10;
      }
      function resetOne(st) { Object.assign(st, { x: st.bathX, y: BATH_FLOOR, inCup: false, settled: false, t: 0, Tb: T0(), Tw: ROOM, trace: [] }); }
      function toStart() { stations.forEach(resetOne); tReal = 0; ctx.seek(0); moved = true; }
      function log(st) {
        const m = metalOf(st), qb = m.c * mb() * (st.Tb - T0()), qw = C_WATER * mw() * (st.Tw - ROOM);
        const signed = (q) => (q > 0 ? '+' : '') + comma(q);
        ctx.tables.mixLog?.add([st.id, m.name, String(Math.round(mb() * 1000)), String(Math.round(mw() * 1000)), String(T0()), fix(st.Tw, 2), signed(qb), signed(qw)]);
      }
      function putIn(st) { st.x = st.cupX; st.y = BASE + 0.01; st.inCup = true; st.t = 0; st.trace = [[tReal, st.Tb, st.Tw]]; }
      function advance(dt) {
        const real = dt * SPEC_PACE;
        tReal += real;
        for (const st of stations) {
          if (!st.inCup || st.settled) continue;
          st.t += real;
          const Te = evenT(st), f = Math.exp(-st.t / MIX_TAU);
          st.Tb = Te + (T0() - Te) * f; st.Tw = Te + (ROOM - Te) * f;
          if (Math.abs(st.Tb - st.Tw) < 0.05) { st.Tb = st.Tw = Te; st.settled = true; }
          const last = st.trace[st.trace.length - 1];
          if (tReal - last[0] > 0.5 || st.settled) st.trace.push([tReal, st.Tb, st.Tw]);
          if (st.settled) log(st);
        }
        if (!stations.some((st) => st.inCup && !st.settled)) { ctx.setPlaying(false); ctx.seek(tReal / SPEC_PACE); }
        moved = true;
      }
      // both blocks put in at once, from the start
      function both() { stations.forEach(resetOne); tReal = 0; ctx.seek(0); stations.forEach(putIn); ctx.setPlaying(true); moved = true; }
      const COLORS = { A: GOLD, B: BLUE };
      ctx.pictures.mixCurve = {
        key: () => stations.map((st) => `${st.trace.length}:${st.Tb.toFixed(2)}:${ctx.values[`obj${st.id}`]}`).join('/') + `:${ctx.values.from}:${ctx.values.objM}:${ctx.values.mixW}`,
        paint(gr, w, h, size) {
          const tMax = niceUp(Math.max(60, tReal * 1.05));
          const a = axes(gr, w, h, size, { x0: 0, x1: tMax, y0: 0, y1: 100, xTicks: ticks(0, tMax, fifths(tMax)), yTicks: [0, 50, 100], xName: '실제 시간 (s)', yName: '온도 (℃)', read: { y: 2 } });
          stations.forEach((st, k) => {
            line(gr, st.trace.map(([t, b]) => [t, b]), a.px, a.py, COLORS[st.id], 2, [size * 0.35, size * 0.25]);
            line(gr, st.trace.map(([t, , wt]) => [t, wt]), a.px, a.py, COLORS[st.id], 2.2);
            gr.fillStyle = COLORS[st.id]; gr.textAlign = 'right';
            gr.fillText(`${st.id}: ${metalOf(st).name} (점선 물체, 실선 물)`, a.right, size * (2.9 + 1.2 * k));
          });
        },
      };
      function draw() {
        const v = ctx.values, now = performance.now() / 1000;
        for (const st of stations) {
          const m = metalOf(st), sz = sizeOf(st);
          // the block on its thread, the slider over it
          st.block.scale.set(sz.r, sz.h, sz.r); st.block.position.set(st.x, st.y + sz.h / 2, 0); st.metalM.color.setHex(m.color);
          st.hook.position.set(st.x, st.y + sz.h + 0.03, 0);
          st.grab.position.set(st.x, st.y + Math.max(0.4, sz.h / 2), 0);
          st.slider.position.x = st.x;
          const top = st.y + sz.h + 0.06, len = RAIL_Y - 0.09 - top; st.thread.scale.set(1, Math.max(0.01, len), 1); st.thread.position.set(st.x, top + len / 2, 0);
          // the calorimeter's water rises round the block put in it
          const yb = st.x === st.cupX ? st.y - BASE : 99, hw = levelOf(st, yb);
          st.water.scale.set(1, hw, 1); st.water.position.y = BASE + hw / 2;
          st.waterM.color.setRGB(...heatRGB((st.Tw - ROOM) / 80 + 0.3)).lerp(new T.Color(0x7fb6e0), 0.55);
          // the bath
          const h = hot();
          st.plateTop.color.setHex(h ? 0xc8553c : 0x6f6a60);
          st.bathM.color.setRGB(...heatRGB(h ? 1 : 0.1)).lerp(new T.Color(0x7fb6e0), 0.5);
          st.ice.forEach((c) => { c.visible = !h; });
          st.puffs.forEach((p, j) => {
            p.age = (now * 0.5 + j * 0.25) % 1;
            p.m.material.opacity = h ? 0.2 * Math.sin(Math.PI * p.age) : 0;
            p.m.position.set(st.bathX + Math.sin(j * 2.3) * 0.15, BATH_RIM + 0.15 + p.age * 0.6, Math.cos(j * 1.9) * 0.1); p.m.scale.setScalar(0.6 + p.age * 0.7);
          });
          st.display.userData.write(`열량계 ${st.id}`, `${fix(st.Tw, 2)} ℃`);
          name(st.name, true, new T.Vector3(st.s.position.x + st.x, st.y + sz.h + 0.45, 0), st.inCup ? `물체 ${st.id}` : `물체 ${st.id}<br>(끌어서 열량계에 넣기)`);
          const cb = m.c * mb(), qb = Math.abs(cb * (st.Tb - T0())), qw = Math.abs(C_WATER * mw() * (st.Tw - ROOM));
          const lines = [`<b>${st.id}</b>: ${m.name} ${Math.round(mb() * 1000)} g → 물 ${Math.round(mw() * 1000)} g`,
            `물체의 온도 <b>${fix(st.Tb, 2)} ℃</b> (처음 ${T0()} ℃)`, `물의 온도 <b>${fix(st.Tw, 2)} ℃</b> (처음 ${ROOM} ℃)`,
            st.inCup ? `물체가 ${h ? '잃은' : '얻은'} 열 = <b>${comma(qb)} J</b>` : '', st.inCup ? `물이 ${h ? '얻은' : '잃은'} 열 = <b>${comma(qw)} J</b>` : '',
            st.settled ? '열평형: 두 온도가 같아졌습니다' : ''];
          name(st.list, !!v.numbers, new T.Vector3(st.s.position.x, 0, 0.9), lines.filter(Boolean).join('<br>'));
          st.list.wantShift = -0.05;
          // (a low wide screen seen from the side: the stations stand in a line and no room is left by them — A at the top left, B at the top right)
          if (v.numbers && squat() && ctx.view.kind === 'fixed' && ['left', 'right'].includes(ctx.view.dir)) { if (st.id === 'A') pin(st.list, 16, 10, st.list.at.clone()); else pinRight(st.list, 16, 10, st.list.at.clone()); }
          // (an upright screen with little height (375×667) seen from the side: no room is left by the cups for both lists —
          // A just under the play pill, B just under A, in the middle; the names of the things find room under them. 2026-12-08)
          if (v.numbers && short() && ctx.view.kind === 'fixed' && ['left', 'right'].includes(ctx.view.dir)) {
            const bx = view.renderer.domElement.getBoundingClientRect(), play = boxOf('.play-pill'), w = st.list.l.el.offsetWidth, a = stations[0].list.l.el;
            const top = (play ? play.bottom - bx.top : 0) + 10 + (st.id === 'A' ? 0 : a.offsetHeight + 8);
            onScreen(st.list, (bx.width - w) / 2, top, st.list.at.clone());
          }
        }
      }
      const plane = new T.Plane(new T.Vector3(0, 0, 1), 0), hit = new T.Vector3();
      return {
        g, labels: stations.flatMap((st) => [st.name, st.list]), toStart, advance, draw, both, idle: () => !stations.some((st) => st.inCup && !st.settled),
        moving: () => hot(),
        handles: () => stations.filter((st) => !st.inCup).map((st) => st.grab),
        grip(found) { const st = stations.find((one) => one.id === found.object.userData.station); return st && !st.inCup ? { kind: 'block', st } : null; },
        // up out of a vessel, across over the rims, down into the other (a view along the bench gives no height: up and down by itself)
        drag(grip, ray) {
          const st = grip.st, wx = st.s.position.x, lo = Math.min(st.cupX, st.bathX), hi = Math.max(st.cupX, st.bathX);
          const floorOf = (x) => (x === st.cupX ? BASE + 0.01 : BATH_FLOOR);
          const flat = Math.abs(ray.direction.z) < 0.2;
          let px, py;
          if (!flat && ray.intersectPlane(plane, hit)) { px = hit.x - wx; if (grip.off === undefined) grip.off = hit.y - st.y; py = hit.y - grip.off; }
          else { const p = new T.Plane(UPV, -CLEAR); if (!ray.intersectPlane(p, hit)) return; px = hit.x - wx; py = null; }
          const near = (x) => (Math.abs(x - st.cupX) < 0.25 ? st.cupX : Math.abs(x - st.bathX) < 0.25 ? st.bathX : null);
          if (st.y < CLEAR - 1e-6) {   // in a vessel: only up and down
            const want = py === null ? (near(px) === st.x ? floorOf(st.x) : CLEAR) : py;
            st.y = Math.min(TOP, Math.max(floorOf(st.x), want));
          } else {
            const x = Math.min(hi, Math.max(lo, px)), at = near(x);
            st.x = at ?? x;
            const want = py === null ? (at !== null ? floorOf(at) : CLEAR) : py;
            st.y = Math.min(TOP, Math.max(at !== null ? floorOf(at) : CLEAR, want));
          }
          moved = true;
        },
        drop(grip) {
          const st = grip.st;
          if (st.x === st.cupX && st.y < RIM) { putIn(st); ctx.setPlaying(true); }
          else { st.x = st.bathX; st.y = BATH_FLOOR; }   // (let go anywhere else: back into its bath)
          moved = true;
        },
        frame() { const r = Math.max(11.5, 4.1 / across(), 3.5 / upward()); if (tall()) view.look({ target: [0, 1.3, 0], r, theta: 0, phi: 1.25 }); else wideLook(1.8, r, 1.25); },
        state: () => stations.map((st) => ({ id: st.id, Tb: st.Tb, Tw: st.Tw, x: st.x, y: st.y, inCup: st.inCup, settled: st.settled, even: evenT(st) })),
      };
    })();

    // ================= scene 2: the gas's pressure, volume and temperature =================
    const gas = (() => {
      const g = new T.Group(); world.add(g);
      const Y0 = 0.62, R = Math.sqrt(AREA / Math.PI) / 10, WALL = R + 0.035, CYL_H = 4.4 * L_UNIT, JR = 1.25, JTOP = Y0 + 2.15;
      // the hot plate, the water jacket (a wide glass with water around the cylinder), the cylinder
      add(g, box(2.9, 0.3, 2.9), mat(0x3a3f47), 0, 0.15, 0);
      add(g, cyl(1.3, 1.3, 0.03, 40), mat(0x8c4a3c), 0, 0.315, 0, false);
      // the hot plate's knob: dragged left and right, it sets the jacket's water (0 to 100 ℃, the mark turning with it)
      const KNOB = new T.Vector3(0.9, 0.13, 1.48), knob = new T.Group(); g.add(knob); knob.position.copy(KNOB);
      add(knob, cyl(0.08, 0.08, 0.1, 20), mat(0xd9584a), 0, 0, 0).rotation.x = Math.PI / 2;
      add(knob, box(0.022, 0.06, 0.02), mat(0xf3eedf), 0, 0.04, 0.055, false);
      const knobPick = add(g, new T.SphereGeometry(0.26, 12, 8), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }), KNOB.x, KNOB.y, KNOB.z + 0.05, false, false);
      knobPick.userData.knob = true;
      // the dial on the plate's face, round the knob (512 px for 1 unit; its middle 44 px under the picture's middle)
      const dial = kit.canvasTexture(256, 128, (c, w, h) => {
        c.clearRect(0, 0, w, h); c.strokeStyle = '#e8e4d8'; c.fillStyle = '#e8e4d8'; c.font = '600 19px Georgia, serif'; c.textAlign = 'center';
        for (let k = 0; k <= 10; k++) {
          const a = Math.PI - Math.PI * k / 10, r1 = k % 5 ? 53 : 57;
          c.lineWidth = k % 5 ? 2 : 3; c.beginPath(); c.moveTo(w / 2 + 46 * Math.cos(a), 108 - 46 * Math.sin(a)); c.lineTo(w / 2 + r1 * Math.cos(a), 108 - r1 * Math.sin(a)); c.stroke();
          if (k % 5 === 0) c.fillText(String(k * 10), w / 2 + 72 * Math.cos(a), 115 - 72 * Math.sin(a));
        }
      });
      add(g, new T.PlaneGeometry(0.5, 0.25), new T.MeshBasicMaterial({ map: dial, transparent: true, depthWrite: false }), KNOB.x, KNOB.y + 44 / 512, 1.452, false, false);
      add(g, openCyl(JR, JTOP - 0.33), glass, 0, 0.33 + (JTOP - 0.33) / 2, 0, false, false);
      const jWaterM = new T.MeshStandardMaterial({ color: 0x7fb6e0, transparent: true, opacity: 0.22, roughness: 0.2, depthWrite: false, side: T.DoubleSide });
      add(g, openCyl(JR - 0.03, JTOP - 0.1 - 0.34), jWaterM, 0, 0.34 + (JTOP - 0.1 - 0.34) / 2, 0, false, false);
      const jTop = new T.RingGeometry(WALL + 0.01, JR - 0.03, 48); jTop.rotateX(-Math.PI / 2);
      add(g, jTop, jWaterM, 0, JTOP - 0.1, 0, false, false);
      add(g, openCyl(WALL, CYL_H + 0.1), glass, 0, Y0 + (CYL_H + 0.1) / 2 - 0.05, 0, false, false);
      add(g, cyl(WALL + 0.06, WALL + 0.06, 0.12, 40), steel, 0, Y0 - 0.06, 0);
      add(g, cyl(0.3, 0.3, Y0 - 0.45, 20), steel, 0, 0.33 + (Y0 - 0.45) / 2, 0, false);
      // the volume scale on the cylinder's front (0 to 4 L)
      const scaleTex = kit.canvasTexture(64, 512, (c, w, h) => {
        c.clearRect(0, 0, w, h); c.strokeStyle = '#2c2a28'; c.fillStyle = '#2c2a28'; c.font = '600 22px Georgia, serif'; c.textAlign = 'left';
        for (let k = 0; k <= 40; k++) { const yy = h - 8 - k / 40 * (h - 16); c.lineWidth = k % 5 === 0 ? 3 : 1.5; c.beginPath(); c.moveTo(0, yy); c.lineTo(k % 10 === 0 ? 30 : k % 5 === 0 ? 22 : 12, yy); c.stroke(); if (k % 10 === 0) c.fillText(String(k / 10), 34, yy + 8); }
      });
      const scaleH = 4 * L_UNIT * 512 / (512 - 16);
      add(g, new T.PlaneGeometry(0.16, scaleH), new T.MeshBasicMaterial({ map: scaleTex, transparent: true, depthWrite: false }), -0.22, Y0 + 4 * L_UNIT / 2, WALL + 0.012, false, false);
      // the piston, its rod and handle, the tray for the weights; the pin (the volume held)
      const piston = new T.Group(); g.add(piston);
      add(piston, cyl(R - 0.005, R - 0.005, 0.14, 40), mat(0x5d6168), 0, 0.07, 0);
      add(piston, cyl(R, R, 0.04, 40), mat(0x2c2a28), 0, 0.03, 0, false);
      add(piston, cyl(0.05, 0.05, CYL_H + 0.5, 12), steel, 0, (CYL_H + 0.5) / 2 + 0.14, 0);
      add(piston, box(0.8, 0.08, 0.08), dark, 0, CYL_H + 0.45, 0);
      const TRAY_Y = CYL_H + 0.66;
      add(piston, cyl(0.42, 0.42, 0.05, 32), steel, 0, TRAY_Y, 0);
      const weights = Array.from({ length: 5 }, (_, k) => add(piston, cyl(0.36, 0.36, 0.12, 32), mat(0xb08d57, { roughness: 0.5, metalness: 0.3 }), 0, TRAY_Y + 0.085 + k * 0.13, 0));
      const pinRod = add(g, cyl(0.035, 0.035, 2 * WALL + 0.5, 10), mat(0xc0392b), 0, 0, 0); pinRod.rotation.z = Math.PI / 2;
      // the pressure sensor (a tube from the cylinder's foot) and the thermometer in the jacket's water
      add(g, cyl(0.025, 0.025, 1.0, 8), steel, WALL + 0.5, Y0 - 0.06, 0).rotation.z = Math.PI / 2;
      add(g, cyl(0.025, 0.025, 0.4, 8), steel, 1.83, Y0 - 0.06 + 0.2 - 0.2, 0);
      const sensor = screenBox(g, 0.8, 0.5, 1.95, 0.7, 0.55);
      add(g, cyl(0.018, 0.018, 1.8, 8), mat(0xeeeeee), -1.0, Y0 + 0.9, 0.55, false);
      const thermo = screenBox(g, 0.8, 0.5, -1.95, 0.7, 0.55);
      // the balls (collide with each other through a smaller radius than they are drawn: Fable's review — a gas of large balls
      // would press harder than N k T / V)
      const MAXB = 140, BALL = 0.045, RC = 0.025;
      const ballMesh = new T.InstancedMesh(new T.SphereGeometry(BALL, 10, 8), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), MAXB);
      ballMesh.frustumCulled = false; g.add(ballMesh);
      const bx = new Float64Array(MAXB), by = new Float64Array(MAXB), bz = new Float64Array(MAXB), vx = new Float64Array(MAXB), vy = new Float64Array(MAXB), vz = new Float64Array(MAXB);
      // the flashes where balls strike the piston
      const FLASHES = 24, flashMat = new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9, depthWrite: false });
      const flashMesh = new T.InstancedMesh(new T.CircleGeometry(0.06, 16).rotateX(Math.PI / 2), flashMat, FLASHES); flashMesh.frustumCulled = false; g.add(flashMesh);
      const flashes = Array.from({ length: FLASHES }, () => ({ x: 0, z: 0, age: 9 })); let flashNext = 0;
      const L = { list: labelOf(true, 0), piston: labelOf(false, 0.15), sensor: labelOf(false, 0.3), thermo: labelOf(false, 0.3), jacket: labelOf(false, 0), knob: labelOf(false, 0) }; L.list.keep = true;

      let playingNow = false;
      ctx.on("play", (on) => { playingNow = on; });
      let tw = ROOM, V = 2, Vpin = 2, nBalls = 0, pending = false, lastKey = '', dragging = false;
      const series = [], COLS = [GOLD, BLUE, '#f08a5a', '#7fd08a', '#c99be8'];
      const N = () => (Number(ctx.values.n) || 5) * 1e22;
      const gasId = () => (ctx.advanced && GASES[ctx.values.gas] ? ctx.values.gas : 'n2');
      const gasM = () => GASES[gasId()].m * AMU;
      // (advanced) the piston's hits counted since the last change (of the gas, N, V or T): how many, the sum of their speeds
      // towards the piston (scene units), the time. REAL_T: real seconds for a second of the scene (1 unit is 10 cm)
      const hits = { key: '', n: 0, vy: 0, t: 0 }, REAL_T = 0.1 * SPEED_K;
      // (advanced) the balls' speeds (m/s of the real molecules), a snapshot every 0.1 s, the last 3 s kept
      const snaps = []; let snapT = 0, snapCount = 0;
      const hold = () => ctx.values.hold || 'T';
      const pOut = () => P_AIR + P_WEIGHT * (Number(ctx.values.weights) || 0);
      const P = () => pressureOf(N(), V, tw);
      function targetV() {
        const h = hold();
        const t = h === 'T' ? Number(ctx.values.vol) || 2 : h === 'V' ? Vpin : volumeOf(N(), pOut(), tw);
        return Math.min(4.4, Math.max(0.3, t));
      }
      const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random());
      function giveSpeed(i) { const s = Math.sqrt(K_B * (tw + ZERO) / gasM()) * SPEED_K; vx[i] = s * gauss(); vy[i] = s * gauss(); vz[i] = s * gauss(); }
      function setBalls() {
        const want = Math.round(N() / PER_BALL), h = V * L_UNIT;
        for (let i = nBalls; i < want; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * (R - 0.02); bx[i] = r * Math.cos(a); bz[i] = r * Math.sin(a); by[i] = Math.random() * h; giveSpeed(i); }
        nBalls = want; moved = true;
      }
      // the series drawn on the graphs: a new one when what is held fixed (or the amount of gas) changes
      function seriesKey() { const h = hold(); return `${h}/${ctx.values.n}/${h === 'T' ? ctx.values.bath : h === 'V' ? Vpin.toFixed(2) : ctx.values.weights}`; }
      function current() {
        const key = seriesKey(); let s = series.find((one) => one.key === key);
        if (!s) { s = { key, hold: hold(), color: COLS[series.filter((o) => o.hold === hold()).length % COLS.length], pts: [], path: [] }; series.push(s); }
        return s;
      }
      const xyOf = (h) => (h === 'T' ? [V, P()] : h === 'V' ? [tw + ZERO, P()] : [tw, V]);
      function log() {
        const key = `${hold()}/${ctx.values.n}/${V.toFixed(2)}/${tw.toFixed(1)}`; if (key === lastKey) return; lastKey = key;
        const TK = tw + ZERO, p = P(), n = N();
        ctx.tables.gasLog?.add([HOLDS[hold()], fix(n / 1e22, 1), fix(V, 2), fix(p, 1), String(Math.round(TK)), fix(p * V / TK, 3), fix(p * V / (n * TK) * 1e23, 2)]);
        current().pts.push(xyOf(hold()));
      }
      function toStart() {
        const b = Number(ctx.values.bath); tw = Number.isFinite(b) ? b : ROOM;   // (0 ℃ is a temperature: not || ROOM)
        V = targetV(); Vpin = V; nBalls = 0; setBalls(); pending = false; lastKey = ''; series.length = 0; snaps.length = 0;
        ctx.seek(0); moved = true;
      }
      // (playing) the jacket's water warms or cools towards the temperature set, 5 ℃ a second; the gas with it
      function advance(dt) {
        const want = Number(ctx.values.bath), d = want - tw;
        tw += Math.sign(d) * Math.min(Math.abs(d), 5 * dt);
        // (held at one temperature: the warming between two isotherms is not drawn — the new isotherm starts where it settles)
        if (hold() !== 'T') { const s = current(), [x, y] = xyOf(hold()), last = s.path[s.path.length - 1]; if (!last || Math.hypot(x - last[0], y - last[1]) > 0.002) s.path.push([x, y]); }
        if (Math.abs(want - tw) < 1e-9) { tw = want; pending = true; ctx.setPlaying(false); }
        moved = true;
      }
      // every frame, played or not: the piston glides to its place, the balls fly
      function tick(dt) {
        const tV = targetV(), before = V;
        V += (tV - V) * (1 - Math.exp(-dt / 0.2)); if (Math.abs(tV - V) < 1e-4) V = tV;
        if (hold() === 'T' && Math.abs(V - before) > 1e-6) { const s = current(), last = s.path[s.path.length - 1]; if (!last || Math.abs(V - last[0]) > 0.01) s.path.push([V, P()]); }
        if (pending && !dragging && Math.abs(V - tV) < 2e-3 && !playingNow) { V = tV; pending = false; log(); }
        // the balls: straight flights, the walls and the piston turn them back, they collide with each other
        const h = V * L_UNIT, top = Math.max(0.0, h), Rb = R - 0.005;
        const hk = `${gasId()}/${nBalls}/${V}/${tw}`; if (hk !== hits.key) { hits.key = hk; hits.n = 0; hits.vy = 0; hits.t = 0; }
        let most = 0; for (let i = 0; i < nBalls; i++) most = Math.max(most, Math.abs(vx[i]) + Math.abs(vy[i]) + Math.abs(vz[i]));
        const steps = Math.min(24, Math.max(1, Math.ceil(most * dt / RC))), sh = dt / steps, d2 = (2 * RC) ** 2;   // (helium: fast, more steps)
        for (let s = 0; s < steps; s++) {
          for (let i = 0; i < nBalls; i++) {
            bx[i] += vx[i] * sh; by[i] += vy[i] * sh; bz[i] += vz[i] * sh;
            const r2 = bx[i] * bx[i] + bz[i] * bz[i];
            if (r2 > Rb * Rb) { const r = Math.sqrt(r2), nx = bx[i] / r, nz = bz[i] / r, out = vx[i] * nx + vz[i] * nz; if (out > 0) { vx[i] -= 2 * out * nx; vz[i] -= 2 * out * nz; } bx[i] = nx * Rb; bz[i] = nz * Rb; }
            if (by[i] < 0) { by[i] = 0; vy[i] = Math.abs(vy[i]); }
            if (by[i] > top) {
              by[i] = top; if (vy[i] > 0) { hits.n++; hits.vy += vy[i]; vy[i] = -vy[i]; if (ctx.values.flash) { const f = flashes[flashNext]; flashNext = (flashNext + 1) % FLASHES; f.x = bx[i]; f.z = bz[i]; f.age = 0; } }
            }
          }
          for (let i = 0; i < nBalls; i++) for (let j = i + 1; j < nBalls; j++) {
            const dx = bx[j] - bx[i], dy = by[j] - by[i], dz = bz[j] - bz[i], q = dx * dx + dy * dy + dz * dz;
            if (q >= d2 || q < 1e-12) continue;
            const k = ((vx[j] - vx[i]) * dx + (vy[j] - vy[i]) * dy + (vz[j] - vz[i]) * dz) / q;
            if (k >= 0) continue;
            vx[i] += k * dx; vy[i] += k * dy; vz[i] += k * dz; vx[j] -= k * dx; vy[j] -= k * dy; vz[j] -= k * dz;
          }
        }
        // the water keeps the gas at its temperature: all speeds scaled by one factor (the spread of speeds keeps its shape)
        let sum = 0; for (let i = 0; i < nBalls; i++) sum += vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i];
        const want = 3 * K_B * (tw + ZERO) / gasM() * SPEED_K * SPEED_K;
        if (sum > 0) { const f = Math.sqrt(want / (sum / nBalls)); for (let i = 0; i < nBalls; i++) { vx[i] *= f; vy[i] *= f; vz[i] *= f; } }
        for (const f of flashes) f.age += dt;
        hits.t += dt; snapT += dt;
        if (snapT >= 0.1) {
          snapT = 0; snapCount++;
          const one = new Float32Array(nBalls); for (let i = 0; i < nBalls; i++) one[i] = Math.hypot(vx[i], vy[i], vz[i]) / SPEED_K;
          snaps.push(one); if (snaps.length > 30) snaps.shift();
        }
      }
      // (advanced) the pressure from the hits: the molecules striking the piston in a second × the mean impulse of one ÷ its area
      // (fewer than 30 hits: null — still counting)
      function measured() {
        if (hits.n < 30) return null;
        const rate = hits.n * PER_BALL / (hits.t * REAL_T), imp = 2 * gasM() * (hits.vy / hits.n) / SPEED_K;
        return { rate, imp, p: rate * imp / (AREA * 1e-4) / 1e3 };
      }
      // the panel: the reckoning (each name with its value at the right, or under it when the line is too short), then the
      // pressure from the hits and the sensor's side by side as bars
      ctx.pictures.hits = {
        key: () => `${hits.key}:${hits.n < 30 ? hits.n : Math.floor(hits.t * 4)}:${P().toFixed(1)}`,
        paint(gr, w, h, size) {
          const m = measured(), sensor = P(), gap = Math.max(size * 1.35, Math.min(size * 1.9, h / 8.6));   // (the rows spread over the panel's height)
          let y = size * 0.9;
          const row = (name, value, color = GOLD) => {
            gr.textAlign = 'left'; gr.fillStyle = INK; gr.fillText(name, 0, y);
            if (gr.measureText(name).width + gr.measureText(value).width + size > w) y += gap * 0.85;
            gr.textAlign = 'right'; gr.fillStyle = color; gr.fillText(value, w - 2, y); y += gap;
          };
          row('피스톤에 1초에 부딪히는 분자', m ? `${sci(m.rate)} 개` : '세는 중');
          row('한 번 부딪힐 때의 평균 충격량', m ? `${sci(m.imp)} N·s` : '세는 중');
          row('피스톤의 넓이', `${AREA} cm²`, INK);
          gr.textAlign = 'left'; gr.fillStyle = INK; gr.fillText('압력 = 횟수 × 충격량 ÷ 넓이', 0, y); y += gap * 1.1;
          // the bars
          const most = Math.max(sensor, m ? m.p : 0) * 1.15, left = 0, room = w - 2;
          const bar = (name, value, text, color) => {
            gr.textAlign = 'left'; gr.fillStyle = color; gr.fillText(name, left, y);
            gr.textAlign = 'right'; gr.fillText(text, room, y);
            if (value > 0) { gr.globalAlpha = 0.6; gr.fillRect(left, y + size * 0.3, room * value / most, size * 0.7); gr.globalAlpha = 1; }
            y += gap * 1.3;
          };
          bar('충돌로 잰 압력', m ? m.p : 0, m ? `${comma(m.p)} kPa` : `세는 중 (${hits.n}번)`, GOLD);
          bar('압력 센서', sensor, `${fix(sensor, 1)} kPa`, INK);
          if (m) { gr.textAlign = 'left'; gr.fillStyle = 'rgba(243, 238, 223, 0.7)'; gr.fillText(`그린 공이 피스톤에 부딪힌 ${comma(hits.n)}번을 세어 구한 값`, 0, Math.min(y, h - size * 0.3)); }
        },
      };
      // the graphs: the rows recorded (dots), the path while it changed (line), now (a gold dot); the law as a dashed line
      const plotted = (h) => series.filter((s) => s.hold === h);
      const keyOf = (h) => `${h}:${plotted(h).map((s) => `${s.pts.length}.${s.path.length}`).join(',')}:${V.toFixed(3)}:${tw.toFixed(2)}:${ctx.values.n}`;
      function marks(gr, a, h, size) {
        for (const s of plotted(h)) { line(gr, s.path, a.px, a.py, s.color, 1.6); for (const [x, y] of s.pts) dot(gr, a.px(x), a.py(y), size * 0.28, s.color); }
        const [x, y] = xyOf(h); gr.strokeStyle = GOLD; gr.lineWidth = 2; gr.beginPath(); gr.arc(a.px(x), a.py(y), size * 0.4, 0, TAU); gr.stroke(); readDot(gr, a.px(x), a.py(y));
      }
      ctx.pictures.pv = {
        key: () => keyOf('T'),
        paint(gr, w, h, size) {
          const pMax = niceUp(Math.max(200, P() * 1.1, ...plotted('T').flatMap((s) => [...s.pts, ...s.path].map((p) => p[1] * 1.05))));
          const a = axes(gr, w, h, size, { x0: 0, x1: 4, y0: 0, y1: pMax, xTicks: [0, 1, 2, 3, 4], yTicks: ticks(0, pMax, 2), xName: '부피 V (L)', yName: '압력 P (kPa)', read: { x: 2, y: 1 } });
          const curve = []; for (let x = 0.3; x <= 4.001; x += 0.05) { const y = pressureOf(N(), x, tw); if (y <= pMax) curve.push([x, y]); }
          line(gr, curve, a.px, a.py, 'rgba(243, 238, 223, 0.45)', 1.2, [size * 0.3, size * 0.3]);
          marks(gr, a, 'T', size);
        },
      };
      ctx.pictures.pt = {
        key: () => keyOf('V'),
        paint(gr, w, h, size) {
          const pMax = niceUp(Math.max(150, P() * 1.1, ...plotted('V').flatMap((s) => [...s.pts, ...s.path].map((p) => p[1] * 1.05))));
          const a = axes(gr, w, h, size, { x0: 0, x1: 400, y0: 0, y1: pMax, xTicks: [0, 100, 200, 300, 400], yTicks: ticks(0, pMax, 2), xName: '절대 온도 T (K)', yName: '압력 P (kPa)', read: { y: 1 } });
          line(gr, [[0, 0], [400, pressureOf(N(), V, 400 - ZERO)]], a.px, a.py, 'rgba(243, 238, 223, 0.45)', 1.2, [size * 0.3, size * 0.3]);
          marks(gr, a, 'V', size);
        },
      };
      ctx.pictures.vt = {
        key: () => keyOf('P'),
        paint(gr, w, h, size) {
          const vMax = niceUp(Math.max(4, V * 1.1));
          const a = axes(gr, w, h, size, { x0: -300, x1: 100, y0: 0, y1: vMax, xTicks: [-300, -200, -100, 0, 100], yTicks: ticks(0, vMax, 2), xName: '온도 (℃)', yName: '부피 V (L)', fx: (x) => minus(String(x)), read: { x: 1, y: 2 } });
          line(gr, [[-ZERO, 0], [100, volumeOf(N(), pOut(), 100)]], a.px, a.py, 'rgba(243, 238, 223, 0.45)', 1.2, [size * 0.3, size * 0.3]);
          gr.fillStyle = 'rgba(243, 238, 223, 0.8)'; gr.textAlign = 'center'; gr.fillText('−273 ℃ (0 K)', a.px(-ZERO), a.bottom - size * 0.6);
          gr.textAlign = 'left'; gr.fillText('실제 기체는 매우 낮은 온도에서 액체가 됩니다', a.left + size * 0.4, a.top + size * 1.5);   // (under the top number)
          marks(gr, a, 'P', size);
        },
      };
      // (advanced) the spread of speeds: the share of the molecules in each twentieth of the range (the balls of the last 3 s),
      // and Maxwell's curve for this temperature, its peak marked
      const SPEED_MAX = { n2: 1500, o2: 1500, he: 4000 };
      ctx.pictures.speeds = {
        key: () => `${gasId()}:${snapCount}:${snaps.length}:${tw.toFixed(1)}`,
        paint(gr, w, h, size) {
          const xMax = SPEED_MAX[gasId()], BINS = 20, dv = xMax / BINS, m = gasM(), kT = K_B * (tw + ZERO);
          const count = new Array(BINS).fill(0); let total = 0;
          for (const one of snaps) for (const v of one) { total++; if (v < xMax) count[Math.floor(v / dv)]++; }
          const share = count.map((c) => (total ? c / total * 100 : 0));
          const f = (v) => 4 * Math.PI * (m / (TAU * kT)) ** 1.5 * v * v * Math.exp(-m * v * v / (2 * kT)) * dv * 100;
          const yMax = Math.max(20, niceUp(Math.max(...share) * 1.05));
          const a = axes(gr, w, h, size, { x0: 0, x1: xMax, y0: 0, y1: yMax, xTicks: ticks(0, xMax, xMax > 2000 ? 4 : 3), yTicks: ticks(0, yMax, 2), xName: '분자의 속력 (m/s)', yName: '분자 수의 비율 (%)' });
          gr.fillStyle = 'rgba(227, 194, 107, 0.6)';
          const bw = a.px(dv) - a.px(0);
          share.forEach((y, k) => { if (y > 0) gr.fillRect(a.px(k * dv) + 1, a.py(y), bw - 2, a.py(0) - a.py(y)); });
          const curve = []; for (let v = 0; v <= xMax + 1e-9; v += xMax / 150) curve.push([v, f(v)]);
          line(gr, curve, a.px, a.py, INK, 1.8);
          const vp = Math.sqrt(2 * kT / m);
          line(gr, [[vp, 0], [vp, f(vp)]], a.px, a.py, 'rgba(243, 238, 223, 0.7)', 1.2, [size * 0.25, size * 0.25]);
          gr.textAlign = 'right'; gr.fillStyle = GOLD; gr.fillText('막대: 그린 공 (최근 3초)', a.right, a.top + size * 0.4);
          gr.fillStyle = INK; gr.fillText('곡선: 이론 (맥스웰 분포)', a.right, a.top + size * 1.5);
          gr.fillText(`점선: 가장 많은 속력 ${comma(vp)} m/s`, a.right, a.top + size * 2.6);
        },
      };
      const tmp = new T.Matrix4(), col = new T.Color();
      function draw() {
        const v = ctx.values, h = V * L_UNIT, TK = tw + ZERO, p = P();
        piston.position.y = Y0 + h;
        weights.forEach((wt, k) => { wt.visible = hold() === 'P' && k < (Number(v.weights) || 0); });
        pinRod.visible = hold() === 'V'; pinRod.position.y = Y0 + h + 0.2;
        jWaterM.color.setRGB(...heatRGB(tw / 100)).lerp(new T.Color(0x7fb6e0), 0.5);
        col.setRGB(...(v.hue ? heatRGB(tw / 100) : [0.95, 0.95, 0.95]));
        for (let i = 0; i < MAXB; i++) {
          if (i < nBalls) tmp.makeTranslation(bx[i], Y0 + by[i], bz[i]); else tmp.makeScale(0, 0, 0);
          ballMesh.setMatrixAt(i, tmp); ballMesh.setColorAt(i, col);
        }
        ballMesh.instanceMatrix.needsUpdate = true; if (ballMesh.instanceColor) ballMesh.instanceColor.needsUpdate = true;
        flashes.forEach((f, k) => { if (f.age < 0.18 && v.flash) tmp.makeTranslation(f.x, Y0 + h - 0.005, f.z); else tmp.makeScale(0, 0, 0); flashMesh.setMatrixAt(k, tmp); });
        flashMesh.instanceMatrix.needsUpdate = true;
        sensor.userData.write('압력 센서', `${fix(p, 1)} kPa`);
        thermo.userData.write('온도계', `${fix(tw, 1)} ℃`);
        const hd = hold();
        name(L.piston, true, new T.Vector3(0, Y0 + h + CYL_H + 0.5 + (hd === 'P' ? 0.75 : 0), 0),
          hd === 'T' ? (fromTop() ? '피스톤' : '피스톤 (끌어서 부피 정하기)') : hd === 'V' ? '핀으로 고정한 피스톤' : fromTop() ? '추' : '추 (끌어서 개수 정하기)');
        name(L.sensor, true, new T.Vector3(1.95, 1.0, 0.55), '압력 센서');
        name(L.thermo, true, new T.Vector3(-1.95, 1.0, 0.55), '온도계');
        knob.rotation.z = (0.5 - (Number(v.bath) || 0) / 100) * Math.PI;
        name(L.knob, true, new T.Vector3(KNOB.x - 0.14, KNOB.y, KNOB.z), '가열판 손잡이<br>(좌우로 끌기)'); beside(L.knob, -1);   // (to its left, on the plate's face: under it the values' list may stand, to its right the sensor's display)
        name(L.jacket, true, new T.Vector3(-JR, Y0 + 1.7, 0.3), '물 재킷');
        if (!tall()) beside(L.jacket, -1);
        const lines = [`일정한 양: <b>${HOLDS[hd]}</b>${hd === 'P' ? ` (대기압 ${P_AIR} kPa + 추 ${Number(v.weights) || 0}개 × ${P_WEIGHT} kPa)` : ''}`,
          `기체 분자 수 N = ${fix(N() / 1e22, 1)} × 10²² 개 (${ctx.advanced ? `${GASES[gasId()].name}, ` : ''}그린 공 ${nBalls}개)`,
          `부피 V = <b>${fix(V, 2)} L</b>`, `압력 P = <b>${fix(p, 1)} kPa</b>`, `온도 T = ${fix(tw, 1)} ℃ = <b>${Math.round(TK)} K</b>`,
          `PV ÷ T = ${fix(p * V / TK, 3)} J/K`, ];
        name(L.list, !!v.numbers, new T.Vector3(0, 0, 1.4), lines.join('<br>'));
        L.list.wantShift = undefined;
        if (v.numbers) { if (tall()) overPremise(L.list, 8, new T.Vector3(0, 1.5, 0)); else pin(L.list, 16, 10, new T.Vector3(0, 1.5, 0)); }
      }
      return {
        g, labels: Object.values(L), toStart, advance, draw, tick,
        moving: () => true,
        setHold() { Vpin = V; if (hold() === 'T') ctx.set('vol', Math.min(4, Math.max(0.5, Math.round(V * 10) / 10))); pending = true; moved = true; },
        setN() { if (Math.round(N() / PER_BALL) < nBalls) nBalls = Math.round(N() / PER_BALL); else setBalls(); pending = true; moved = true; },
        touched() { pending = true; },
        setGas() { snaps.length = 0; snapT = 0; moved = true; },   // (the speeds follow at the next frame: the water sets them)
        handles: () => [piston, knobPick],
        grip(found) {
          if (found.object.userData.knob) return { kind: 'knob', t0: Number(ctx.values.bath) || 0 };
          const hd = hold(); if (hd === 'V') return null;
          if (hd === 'P') return { kind: 'weights', w0: Number(ctx.values.weights) || 0 };   // (in this mode the piston is free: a pull on it adds or takes weights)
          return { kind: 'piston' };
        },
        drag(grip, ray) {
          if (grip.kind === 'knob') {   // (1 unit to the right: 30 ℃ more, in steps of 10 ℃ — the whole range over about the plate's width)
            if (ctx.locked.has('bath')) return;
            const s = along(ray, KNOB, new T.Vector3(1, 0, 0)); if (s === null) return;
            if (grip.s0 === undefined) grip.s0 = s;
            const t = Math.min(100, Math.max(0, Math.round((grip.t0 + (s - grip.s0) * 30) / 10) * 10));
            if (t !== Number(ctx.values.bath)) ctx.set('bath', t);
            moved = true; return;
          }
          const s = along(ray, new T.Vector3(0, 0, 0), UPV); if (s === null) return;
          dragging = true;
          if (grip.kind === 'piston') {
            if (ctx.locked.has('vol')) return;
            if (grip.off === undefined) grip.off = s - (Y0 + V * L_UNIT);
            const vol = Math.min(4, Math.max(0.5, Math.round((s - grip.off - Y0) / L_UNIT * 10) / 10));
            if (vol !== Number(ctx.values.vol)) ctx.set('vol', vol);
          } else {
            if (ctx.locked.has('weights')) return;
            if (grip.s0 === undefined) grip.s0 = s;
            const n = Math.min(5, Math.max(0, Math.round(grip.w0 + (s - grip.s0) / 0.13)));
            if (n !== Number(ctx.values.weights)) ctx.set('weights', n);
          }
          moved = true;
        },
        drop(grip) { dragging = false; if (grip.kind !== 'knob') pending = true; moved = true; },
        // (upright: the scene kept in the upper part of the screen, the values' list and the premise under it — the hot plate's knob seen)
        frame() {
          if (tall()) { view.look({ target: [0, 1.0, 0], r: Math.max(9, 2.5 / across(), 5.0 / upward()), theta: 0, phi: 1.2 }); return; }
          // wide: from the knob (low, at the front) to the weights, between the bar at the top and the premise with the view
          // buttons at the bottom (about 50 and 120 pixels): on a low screen those take more of it, so stand back and look lower
          const h = window.innerHeight || 800, top = 1 - 100 / h, bottom = -1 + 240 / h, lo = -0.4, hi = 4.9;
          const r = Math.max(9, 2.5 / across(), (hi - lo) / (top - bottom) / upward());
          view.look({ target: [0, hi - top * r * upward(), 0], r, theta: 0, phi: 1.2 });
        },
        state: () => ({ V, tw, P: P(), nBalls, hold: hold(), series: series.length }),
      };
    })();

    // ---------- which arrangement is on ----------
    const all = [spec, phase, mix, gas];
    const active = () => (isPhase(ctx.values) ? phase : isMix(ctx.values) ? mix : isGas(ctx.values) ? gas : spec);
    function showOnly() {
      const on = active();
      for (const one of all) { one.g.visible = one === on; if (one !== on) for (const o of one.labels) o.l.show(false); }
      ctx.key([]);
      on.frame(); moved = true;
    }
    let tallWas = tall();
    view.onUpdate(() => { if (tall() === tallWas) return false; tallWas = tall(); active().frame(); moved = true; return true; });
    view.onUpdate(() => layOut(active().labels));

    // dragging (the dragging follows the variables' locks)
    let grab = null;
    view.setTool({
      pick(r) {
        const on = active(); if (!on.handles) return null;
        const found = hitOf(r, on.handles()); return found ? on.grip(found) : null;
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip) { grab = grip; return true; },
      move(r) { if (grab) active().drag(grab, r); },
      end() { const held = grab; grab = null; if (held) active().drop(held); moved = true; },
    });

    // (the frame turns off the toggles of an arrangement put away: set again as the student last left them when it comes back)
    const shownNow = (id) => { const v = ctx.values; return { lens: isPhase(v), hue: isGas(v), flash: isGas(v) }[id]; };
    const pref = { lens: true, hue: true, flash: true };
    function showAgain() { for (const id of Object.keys(pref)) if (shownNow(id) && !!ctx.values[id] !== pref[id]) ctx.set(id, pref[id]); }
    // a run ended by a change (of a setting, the arrangement or the mode): no row is written at a stop, so a stop is all
    const halt = () => ctx.setPlaying(false);
    // (a choice pressed again sends the same value: nothing is done; was: the values as last seen)
    const was = { ...ctx.values };
    ctx.on('change', (id) => {
      moved = true;
      if (ctx.values[id] === was[id]) return;
      was[id] = ctx.values[id];
      const v = ctx.values;
      if (id in pref && shownNow(id)) pref[id] = !!v[id];
      if (id === 'scene' || id === 'view1') { halt(); showOnly(); active().toStart(); showAgain(); return; }
      if (/^(mat|mass)[AB]$/.test(id) && active() === spec) { halt(); spec.toStart(); }   // (both: A and B always have had the same heat)
      if (['ice', 'ice0'].includes(id) && active() === phase) { halt(); phase.toStart(); }
      if (['power', 'dev'].includes(id) && active() === phase) { halt(); phase.repace(); }   // (the run goes on from where it is: heated, then cooled back)
      if (['objA', 'objB', 'objM', 'mixW', 'from'].includes(id) && active() === mix) { halt(); mix.toStart(); }
      if (active() === gas) {
        if (id === 'hold') { halt(); gas.setHold(); }
        if (id === 'n') gas.setN();
        if (id === 'gas') gas.setGas();
        if (id === 'vol' || id === 'weights') gas.touched();
        if (id === 'bath') ctx.setPlaying(true);
      }
    });
    ctx.on('tick', (t, dt) => { if (dt) active().advance(dt); });
    // (the play button with nothing heating: A and B together, as the time menu's action — the user's wish, 2026-12-07)
    ctx.on('play', (on) => {
      if (!on) return;
      if (active() === spec && spec.idle()) spec.same();
      if (active() === mix && mix.idle()) mix.both();
      if (active() === phase) phase.putIn();
    });
    ctx.on('action', (id) => {
      if (id === 'reset') { ctx.setPlaying(false); active().toStart(); }
      if (id === 'same' && active() === spec) spec.same();
      if (id === 'both' && active() === mix) mix.both();
    });
    ctx.on('view', () => { moved = true; });
    // basic ↔ advanced: started again (the record tables are kept); 수업 ↔ 탐구 changes nothing here
    let advWas = ctx.advanced;
    ctx.on('mode', () => { moved = true; Object.assign(was, ctx.values); if (ctx.advanced === advWas) return; advWas = ctx.advanced; halt(); active().toStart(); showAgain(); });

    for (const one of all) one.toStart();
    ctx.seek(0);
    let framed = false, lastNow = performance.now(), camWas = [];
    return {
      state: () => ({ spec: spec.state(), phase: phase.state(), mix: mix.state(), gas: gas.state() }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
        if (!framed) { framed = true; showOnly(); }
        const on = active();
        if (on === gas) gas.tick(dt);
        // (the camera gliding to a fixed view: drawn again, so a list put at a place on the screen (pin) is put there from where
        // the camera is now, not from where it was when the glide began; also when the window changes its shape — 2026-12-08)
        const c = view.camera, camNow = [...c.position.toArray(), ...c.quaternion.toArray(), c.aspect, boxOf('.premise')?.height || 0];   // (and the premise opened or folded — 2026-12-10)
        if (camNow.some((x, i) => !(Math.abs(x - camWas[i]) <= 1e-5))) { camWas = camNow; moved = true; }
        if (!moved && !(on.moving && on.moving())) return false;
        moved = false;
        on.draw(); layOut(on.labels);
        return true;
      },
    };
  },
};
