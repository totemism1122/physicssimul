// M-09 The first law of thermodynamics (3D). Two scenes (2026-12-07, the user's choice: the fire syringe of the textbook's
// first activity, and the four processes; the second activity (föhn, aircraft, egg) left out, cycles left to M-10).
//
// Scene 1, the fire syringe (page 69, figure II-18): a thick clear tube of 1.0 cm bore with 10 cm of air, a cotton tuft (or
// tissue) at its floor, a rod with a knob. Pushed down, the air takes the work and warms: P V = N k T, the air (diatomic,
// C_V = 5/2 N k) warmed by the work, cooled by the heat lost to the tube's wall: dT = (−P dV) / C_V − (T − T₀) dt / τ.
// Pushed fast, little heat is lost and the air passes the tuft's burning point (cotton about 400 ℃, tissue about 220 ℃ —
// the user's values); pushed slowly, it does not (the textbook's "빠르게"; the pace of pushing in the basic mode — the
// user's choice). The screen runs 10 times slower than real time. A magnifier shows the molecules under the rod's seal
// bouncing off it faster while it comes down.
// Scene 2, the processes (pages 70–73, figures II-19 to II-24, table II-5): 1 mol of an ideal monatomic gas (the user's
// choice) in a glass cylinder of 1,000 cm² (1 L is 1 cm), Q = W + ΔU. Chosen by buttons (plan 3.6):
//   isothermal — a water jacket at 27 ℃, the piston dragged (it follows the hand slowly: the textbook's "서서히");
//   adiabatic — an insulating sleeve, the piston dragged; isobaric — a free piston under the air (100 kPa), a hot or cold
//   plate slid under the cylinder; isochoric — the piston pinned, the plates as for isobaric.
// Inside, balls fly; they come off a piston moving in faster, off one moving out slower, off a hot plate faster.

import { createStage, TAU, GOLD, INK, fix, comma, niceUp, heatRGB, axes, line, dot, readDot, ticks, fifths } from '../frame/stage.js';

const K_B = 1.38e-23, ZERO = 273;
const ORANGE = '#f08a5a', GREEN = '#7fd08a', ADIA = 'rgba(190, 160, 240, 0.95)';

// ---------- scene 1: the fire syringe ----------
const SLOW = 10;                         // screen seconds for a real second
const TAU_LOSS = 0.06;                   // s (real): how fast the air's heat goes into the tube's wall (a rough value)
const ROOM_K = 293, P_ATM = 1e5;         // 20 ℃, 100 kPa
const BORE = Math.PI * 0.5 ** 2 * 1e-4;  // m²: a bore of 1.0 cm
const COL0 = 1.0, COL_MIN = 0.06;        // scene units (10 cm, 0.6 cm) of air under the seal
const N_AIR = P_ATM * BORE * COL0 * 0.1 / (K_B * ROOM_K);
const CV_AIR = 2.5 * N_AIR * K_B;        // J/K (air: diatomic)
const TINDER = { cotton: { name: '솜', burn: 400 }, tissue: { name: '휴지', burn: 220 } };   // ℃ (about: the user's values)
const airVolume = (col) => BORE * col * 0.1;   // m³

// ---------- scene 2: the processes ----------
const N_MOL = 6.02e23, NK = N_MOL * K_B;  // 1 mol: N k = 8.31 J/K, and kPa × L = J
// (advanced) the gas: monatomic (helium; its energy the molecules' flight, U = 3/2 N k T) or diatomic (nitrogen; their
// turning too, U = 5/2 N k T). The basic mode is monatomic.
const GASES = { mono: { f: 3, name: '단원자 분자', short: '단원자', g: '5/3', g1: '2/3' }, di: { f: 5, name: '이원자 분자', short: '이원자', g: '7/5', g1: '2/5', more: '분자가 회전하는 에너지도 내부 에너지에 들고, 진동은 무시합니다. ' } };
const gasOf = (v, adv) => (adv && v.gas === 'di' ? GASES.di : GASES.mono);
const T_START = 300, P_AIR = 100;        // K, kPa
const V_START = NK * T_START / P_AIR;    // 24.9 L
const WEIGHT_N = 200, AREA = 0.1;        // N: a weight on the isobaric piston (the user's choice); m²: the piston
const WEIGHT_KPA = WEIGHT_N / AREA / 1000;   // 2 kPa a weight
const V_MIN = 6, V_MAX = 50;             // L
const PLATE_W = 400;                     // W (the user's choice, 2026-12-07): the hot plate gives, the cold plate takes, this much heat a second
const T_HOT = 900, T_COLD = 100;         // K: the plates (the gas stops warming or cooling there)
const SPEED = { T: 3, A: 12 };           // L/s: the most the piston moves (isothermal slowly; adiabatic: kept well under the balls' speed)
const PROCS = { T: '등온 과정', A: '단열 과정', P: '등압 과정', V: '등적 과정' };
const PROC_SHORT = { T: '등온', A: '단열', P: '등압', V: '등적' };
const grouped = (x, d = 1) => fix(x, d).replace(/^([−-]?)(\d+)/, (m, s, n) => s + n.replace(/\B(?=(\d{3})+(?!\d))/g, ','));   // (−2,196.0)
const signed = (x, d = 1) => (x > 0.5 * 10 ** -d ? '+' : '') + grouped(x, d);

const isFire = (v) => v.scene === 'fire';
const isProc = (v) => v.scene === 'proc';
const procOf = (v) => (PROCS[v.proc] ? v.proc : 'T');
const handPiston = (v) => isProc(v) && (procOf(v) === 'T' || procOf(v) === 'A');
const byPlate = (v) => isProc(v) && (procOf(v) === 'P' || procOf(v) === 'V');
// The prediction (the processes). answered: its answer is marked (결과), once an adiabatic expansion, begun after a guess,
// has stopped (a part that is written in the record table). A stop on the way that is gone on with is the same start.
let answered = false;

export default {
  // (shortened, the user's wording, 2026-12-07)
  premise: (v, adv) => {
    if (isFire(v)) return '공기는 이상 기체이고 마찰은 없으며, 열은 관 벽으로만 빠져나갑니다. 불이 붙는 온도에 이르면 곧 불이 붙습니다. 돋보기 속 분자는 크고 느리게 그렸고, 화면은 실제보다 10배 느립니다';
    const how = {
      T: '피스톤을 천천히 움직여 기체의 온도가 물(27 ℃)과 같게 유지됩니다',
      A: '단열재와 피스톤으로는 열이 드나들지 않습니다',
      P: `피스톤을 누르는 압력(${v.weights ? '공기 + 추' : '공기'})은 일정하고, 판은 1초에 ${PLATE_W} J의 열을 주거나 빼앗으며, 옆면과 피스톤으로는 열이 드나들지 않습니다`,
      V: `판은 1초에 ${PLATE_W} J의 열을 주거나 빼앗으며, 옆면과 피스톤으로는 열이 드나들지 않습니다`,
    }[procOf(v)];
    return `기체는 이상 기체(1 mol, ${gasOf(v, adv).name})이고, 피스톤의 무게와 마찰은 무시합니다. ${how}. ${gasOf(v, adv).more || ''}공 하나는 분자 6.02 × 10²¹ 개이며, 크고 느리게 그렸습니다`;
  },
  clock: (t, v) => (isFire(v) ? `${(t / SLOW).toFixed(3)} s` : `${t.toFixed(1)} s`),
  fixedViews: ['front', 'left', 'right', 'top'],
  camera: { target: [0, 1.4, 0], r: 8, theta: 0, phi: 1.25, rMax: 40 },
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'fire', options: [{ id: 'fire', label: '공기 압축 점화 장치' }, { id: 'proc', label: '열역학 과정' }] },
      { id: 'push', label: '재생 단추로 누를 때 걸리는 시간 (실제)', kind: 'slider', min: 0.02, max: 0.5, step: 0.01, value: 0.05, digits: 2, unit: ' s', when: isFire },
      { id: 'tinder', label: '관 속에 넣은 것', kind: 'choice', value: 'cotton', advanced: true, when: isFire, options: [{ id: 'cotton', label: '솜 (약 400 ℃에서 불이 붙음)' }, { id: 'tissue', label: '휴지 (약 220 ℃에서 불이 붙음)' }] },
      { id: 'proc', label: '과정', kind: 'choice', value: 'T', when: isProc, options: Object.entries(PROCS).map(([id, label]) => ({ id, label })) },
      { id: 'gas', label: '기체', kind: 'choice', value: 'mono', advanced: true, when: isProc, options: [{ id: 'mono', label: '단원자 분자 (헬륨처럼)' }, { id: 'di', label: '이원자 분자 (질소처럼)' }] },
      { id: 'weights', label: `피스톤 위 추의 개수 (하나에 ${WEIGHT_N} N)`, kind: 'slider', min: 0, max: 5, step: 1, value: 0, unit: ' 개', when: (v) => isProc(v) && procOf(v) === 'P' },
    ],
    graph: [
      { id: 'gFire', label: '공기의 온도–시간', kind: 'graph', picture: 'fireT', when: isFire },
      { id: 'gFirePV', label: '압력–부피', kind: 'graph', picture: 'firePV', tall: true, advanced: true, when: isFire },
      { id: 'gPV', label: '압력–부피', kind: 'graph', picture: 'pv', when: isProc },
      { id: 'gEnergy', label: '열·일·내부 에너지 변화', kind: 'graph', picture: 'energy', when: isProc },
      { id: 'gFormula', label: '식', kind: 'graph', picture: 'formula', tall: true, advanced: true, when: isProc },
    ],
    time: [
      { id: 'reset', label: '처음으로', kind: 'action' },
      { id: 'expand', label: '부피를 2배로', kind: 'action', when: handPiston },
      { id: 'squeeze', label: '부피를 ½로', kind: 'action', when: handPiston },
    ],
    layers: [
      { id: 'lens', label: '분자 돋보기', kind: 'toggle', value: true, when: isFire },
      { id: 'fireArrows', label: '일과 열 화살표', kind: 'toggle', value: true, when: isFire },
      { id: 'hue', label: '공의 색으로 온도 보기', kind: 'toggle', value: true, when: isProc },
      { id: 'flash', label: '부딪혀 빨라지거나 느려질 때 표시', kind: 'toggle', value: true, when: isProc },
      { id: 'procArrows', label: '일과 열 화살표', kind: 'toggle', value: true, when: isProc },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      { id: 'guess', label: '예측: 단열 팽창하면 기체의 온도는', kind: 'choice', value: '', when: isProc,
        options: [{ id: 'down', get label() { return answered ? '내려간다 (결과)' : '내려간다'; } }, { id: 'same', label: '그대로이다' }, { id: 'up', label: '올라간다' }] },
      { id: 'fireLog', label: '기록 표', kind: 'table', rows: 8, wide: true, when: isFire,
        text: '불이 붙거나, 누른 뒤 공기가 다시 실온으로 식으면 한 줄씩 적힙니다. 누른 시간은 압축봉이 내려가기 시작해 멈출 때(또는 불이 붙을 때)까지의 실제 시간이고, 온도와 에너지는 모형으로 계산한 값입니다.',
        columns: [{ label: '태울 것' }, { label: '누른 시간', unit: 's' }, { label: '가장 높았던<br>공기 온도', unit: '℃', result: true },
          { label: '불', result: true }, { label: '공기가<br>받은 일', unit: 'J', result: true }, { label: '관 벽으로<br>빠져나간 열', unit: 'J', result: true }] },
      { id: 'procLog', label: '기록 표', kind: 'table', rows: 8, wide: true, when: isProc,
        text: '피스톤이나 판이 멈출 때마다 한 줄씩 적힙니다. 부피는 실린더의 눈금, 온도 변화는 온도계로 잰 값이고, 받은 열은 물이나 판이 기체에 준 열, 한 일은 압력–부피 그래프의 넓이로 구한 값입니다.',
        columns: [{ label: '과정' }, { label: '부피', unit: 'L' }, { label: '온도<br>변화 ΔT', unit: 'K', result: true }, { label: '받은<br>열 Q', unit: 'J', result: true },
          { label: '한<br>일 W', unit: 'J', result: true }, { label: 'Q − W', unit: 'J', result: true }, { label: '(Q − W)<br>÷ ΔT', unit: 'J/K', result: true }] },
      { id: 'adiaLog', label: '단열 과정 기록 표', kind: 'table', rows: 8, wide: true, advanced: true, when: (v) => isProc(v) && procOf(v) === 'A',
        text: '피스톤이 멈출 때마다 한 줄씩 적힙니다. 압력은 압력 센서, 부피는 실린더의 눈금으로 잰 값입니다(압력은 kPa, 부피는 L로 계산). 식으로 구한 일은 (P₁V₁ − P₂V₂) ÷ (γ − 1), 넓이로 구한 일은 압력–부피 그래프의 넓이입니다.',
        columns: [{ label: '기체' }, { label: '부피', unit: 'L' }, { label: 'P₁V₁<sup>γ</sup>', result: true }, { label: 'P₂V₂<sup>γ</sup>', result: true },
          { label: '식으로<br>구한 일', unit: 'J', result: true }, { label: '넓이로<br>구한 일', unit: 'J', result: true }] },
      { id: 'fireThink', label: '생각해 볼 것', kind: 'note', when: isFire,
        text: '① "재생 단추로 누를 때 걸리는 시간 (실제)"을 0.30 s, 0.10 s, 0.05 s로 줄여 가며 재생하면 기록 표에서 "가장 높았던 공기 온도"는 어떻게 달라지나요?<br>② 기록 표에서 불이 붙지 않은 줄의 "공기가 받은 일"과 "관 벽으로 빠져나간 열"은 서로 어떤가요?<br>③ "값"을 켜고 보면 불이 붙은 순간 공기가 받은 일은 내부 에너지 증가와 관 벽으로 빠져나간 열 가운데 어느 쪽으로 더 많이 갔나요?' },
      { id: 'fireThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isFire,
        text: '① "관 속에 넣은 것"을 휴지로 바꾸고 누를 때 걸리는 시간을 0.10 s로 두어 재생하면 솜에는 붙지 않던 불이 휴지에는 붙나요?<br>② 누를 때 걸리는 시간을 0.50 s로 늘려 재생하면 "압력–부피" 그래프의 금색 선은 두 점선 가운데 어느 쪽에 가까워지나요?' },
      { id: 'procThink', label: '생각해 볼 것', kind: 'note', when: isProc,
        text: '① "과정"을 "등온 과정"으로 두고 "부피를 2배로"를 누르면 기록 표에서 받은 열 Q와 한 일 W는 서로 어떤가요?<br>② "과정"을 "단열 과정"으로 바꾸고 "부피를 ½로"를 누르면 기록 표에서 한 일 W와 Q − W는 크기와 부호가 서로 어떤가요?<br>③ "등압 과정"과 "등적 과정"에서 각각 재생해 기체를 가열하면 기록 표에서 한 일 W가 0인 과정은 어느 것인가요?' },
      { id: 'procThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isProc,
        text: '① "기체"를 "이원자 분자 (질소처럼)"로 바꿔 "등적 과정"으로 가열하면 기록 표의 "(Q − W) ÷ ΔT"는 단원자 분자일 때와 비교해 어떤가요?<br>② "단열 과정"에서 "부피를 ½로"를 누르면 "단열 과정 기록 표"에서 P₁V₁<sup>γ</sup>과 P₂V₂<sup>γ</sup>은 서로 어떤가요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('열역학 제1법칙', 60, 96);
    g.font = 'italic 54px Georgia, serif'; g.fillText('Q = W + ΔU', 120, 220); g.fillText('W = PΔV', 120, 320);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    answered = false;
    if (world.userData.things) world.userData.things.visible = false;   // (the whole bench is needed)
    let moved = true;
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, short, across, upward, labelOf, name, beside, pin, overPremise, layOut, along, hitOf, wideLook, screenBox, cameraMoved } = S;
    const steel = mat(0x9aa0a8, { roughness: 0.5, metalness: 0.4 }), dark = mat(0x2c2a28);
    const glass = new T.MeshStandardMaterial({ color: 0xd6e8ef, transparent: true, opacity: 0.2, roughness: 0.15, depthWrite: false });
    const openCyl = (r, h, n = 40) => new T.CylinderGeometry(r, r, h, n, 1, true);
    const UPV = new T.Vector3(0, 1, 0), XV = new T.Vector3(1, 0, 0);
    // the fixed top view: a drag up or down (the rod, the piston) is along the line of sight there and is not taken — its hint
    // is not written (the user, 2026-12-08)
    const fromTop = () => ctx.view.kind === 'fixed' && ctx.view.dir === 'top';
    const tmp = new T.Matrix4(), hue = new T.Color();

    // ================= scene 1: the fire syringe =================
    const fire = (() => {
      const g = new T.Group(); world.add(g);
      const RIN = 0.05, ROUT = 0.12, FLOOR = 0.24, TOP = FLOOR + COL0 + 0.3, ROD = 1.35;
      const green = mat(0x2f9a5e, { roughness: 0.6 });
      const acrylic = new T.MeshStandardMaterial({ color: 0xe4f3f6, transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false });
      add(g, cyl(0.34, 0.38, 0.1, 40), green, 0, 0.05, 0);
      add(g, cyl(0.17, 0.2, 0.1, 32), green, 0, 0.15, 0);
      add(g, openCyl(ROUT, TOP - 0.1), acrylic, 0, 0.1 + (TOP - 0.1) / 2, 0, false, false);
      add(g, openCyl(RIN, TOP - FLOOR, 24), acrylic, 0, FLOOR + (TOP - FLOOR) / 2, 0, false, false);
      add(g, cyl(RIN, RIN, 0.012, 24), mat(0xdde6e8), 0, FLOOR - 0.006, 0, false);
      add(g, cyl(ROUT + 0.03, ROUT + 0.03, 0.08, 32), green, 0, TOP, 0);
      // the air under the seal, tinted by its temperature
      const airM = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false });
      const air = add(g, cyl(RIN - 0.004, RIN - 0.004, 1, 20), airM, 0, 0, 0, false, false);
      // the rod: the seal, the rod, the knob (the piston's origin is the seal's face)
      const rod = new T.Group(); g.add(rod);
      add(rod, cyl(RIN - 0.002, RIN - 0.002, 0.05, 24), mat(0x2a2624), 0, 0.025, 0);
      add(rod, cyl(0.022, 0.022, ROD, 12), steel, 0, ROD / 2 + 0.05, 0);
      add(rod, cyl(0.2, 0.2, 0.08, 32), green, 0, ROD + 0.09, 0);
      add(rod, new T.SphereGeometry(0.12, 20, 10, 0, TAU, 0, Math.PI / 2), green, 0, ROD + 0.13, 0);
      const grab = add(rod, new T.SphereGeometry(0.32, 12, 8), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }), 0, ROD + 0.1, 0, false, false);
      // the tuft at the floor, its flame
      const tuftM = new T.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 1, emissive: 0x000000 });
      const tuft = new T.Group(); g.add(tuft); tuft.position.y = FLOOR;
      for (const [x, y, z, r] of [[0, 0.016, 0, 0.022], [0.018, 0.012, 0.01, 0.016], [-0.017, 0.013, -0.006, 0.017], [0.004, 0.03, -0.012, 0.015], [-0.006, 0.028, 0.014, 0.014]]) add(tuft, new T.SphereGeometry(r, 10, 8), tuftM, x, y, z, false);
      const flameM = new T.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: 0, depthWrite: false });
      const flame = add(g, new T.ConeGeometry(0.038, 0.16, 16), flameM, 0, FLOOR + 0.1, 0, false, false);
      // (the flash: a glow spread past the tube, the flame itself being under 1 cm across)
      const glowM = new T.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0, depthWrite: false });   // (not added light: on the bright bench it went white)
      add(g, new T.SphereGeometry(0.2, 20, 12), glowM, 0, FLOOR + 0.05, 0, false, false);
      const coreM = new T.MeshBasicMaterial({ color: 0xffc23a, transparent: true, opacity: 0, depthWrite: false });
      add(g, new T.SphereGeometry(0.08, 16, 10), coreM, 0, FLOOR + 0.04, 0, false, false);

      // the magnifier: the molecules just under the seal, bouncing off it
      const LENS_R = 0.5, NP = 18, LENS = new T.Vector3(1.0, 1.3, 0.25), BAND = 0.34;
      const lens = new T.Group(); g.add(lens);
      const face = new T.Group(); lens.add(face);
      add(face, new T.TorusGeometry(LENS_R + 0.06, 0.045, 10, 48), dark, 0, 0, 0, false);
      add(face, new T.CircleGeometry(LENS_R + 0.05, 48), new T.MeshBasicMaterial({ color: 0x1b2233, transparent: true, opacity: 0.88 }), 0, 0, -0.01, false);
      add(face, new T.PlaneGeometry(0.62, 0.1), new T.MeshBasicMaterial({ color: 0x55504a }), 0, BAND + 0.05, 0.005, false);
      const atoms = new T.InstancedMesh(new T.SphereGeometry(0.04, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff }), NP); atoms.frustumCulled = false; face.add(atoms);
      const sparks = new T.InstancedMesh(new T.CircleGeometry(0.05, 16), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }), 8); sparks.frustumCulled = false; face.add(sparks);
      const sparkList = Array.from({ length: 8 }, () => ({ x: 0, age: 9, gain: true })); let sparkNext = 0;
      const pointerLine = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: 0x2c2a28 })); g.add(pointerLine);
      // the arrows: the work the air takes (gold, down onto it at the seal) and the heat it loses through the wall (orange, out
      // of the tube's side), both since the push began; their lengths on one scale, 0.2 a joule
      const PER_J = 0.2, workArrow = kit.arrow(0xe3c26b, 0.022), heatArrow = kit.arrow(0xf08a5a, 0.022); g.add(workArrow, heatArrow);
      workArrow.aim(new T.Vector3(0, -1, 0)); heatArrow.aim(new T.Vector3(1, 0, 0));
      const ps = Array.from({ length: NP }, () => { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 0.4; const b = Math.random() * TAU; return { x: r * Math.cos(a), y: Math.min(BAND - 0.05, r * Math.sin(a)), vx: Math.cos(b), vy: Math.sin(b) }; });
      const V_LENS = 0.3;   // lens units a second at 20 ℃

      const L = { list: labelOf(true, 0), knob: labelOf(false, 0.15), lens: labelOf(true, 0.62), tube: labelOf(false, 0), work: labelOf(false, 0), heat: labelOf(false, -0.04) }; L.list.keep = true;

      // the state of a run: the air column (scene units), the air's temperature (K), the work it took and the heat it lost (J)
      let col = COL0, goal = COL0, temp = ROOM_K, work = 0, lost = 0, hottest = ROOM_K, burning = false, burnAt = 0, tReal = 0, holding = false, auto = null, pushed = false, finished = false;
      let pushFrom = null, pushTo = 0;   // (real s: when the seal began to go down, when it last went down)
      let speedNow = 0;   // (scene units a second of the screen, the seal's speed down: for the magnifier)
      const runs = [];    // the temperature–time records: { pts: [[ms, ℃]] }, the last one is the run now
      const tinder = () => TINDER[ctx.advanced ? ctx.values.tinder : 'cotton'] || TINDER.cotton;
      const pressure = () => N_AIR * K_B * temp / airVolume(col);   // Pa
      function toStart() {
        col = COL0; goal = COL0; temp = ROOM_K; work = 0; lost = 0; hottest = ROOM_K; burning = false; tReal = 0; auto = null; pushed = false; finished = false; speedNow = 0; pushFrom = null; pushTo = 0;
        const last = runs[runs.length - 1];
        const fresh = () => ({ pts: [[0, ROOM_K - ZERO]], pv: [[airVolume(COL0) * 1e6, P_ATM / 1000]] });
        if (last && last.pts.length <= 1) Object.assign(last, fresh()); else { runs.push(fresh()); if (runs.length > 5) runs.shift(); }
        ctx.seek(0); moved = true;
      }
      // (playing) the seal goes from where it was to where the hand (or the play button) puts it, evenly over the step; the
      // air takes the work (exactly adiabatic over a small step) and loses heat to the wall (exponentially)
      function advance(dt) {
        if (burning) { ctx.setPlaying(false); return; }
        const dtR = dt / SLOW;
        if (auto) { const f = Math.min(1, (tReal + dtR - auto.t0) / auto.dur); goal = COL0 - (COL0 - COL_MIN) * f; if (f >= 1) auto = null; }
        const from = col, to = Math.max(COL_MIN, Math.min(col, goal)), n = 40;
        for (let i = 1; i <= n; i++) {
          const c0 = from + (to - from) * (i - 1) / n, c1 = from + (to - from) * i / n;
          const before = temp; temp *= (c0 / c1) ** 0.4;   // (γ − 1 = 0.4 for air)
          work += CV_AIR * (temp - before);
          const out = (temp - ROOM_K) * (1 - Math.exp(-dtR / n / TAU_LOSS)); temp -= out; lost += CV_AIR * out;
          hottest = Math.max(hottest, temp);
          if (c1 < c0 - 1e-12) { if (pushFrom === null) pushFrom = tReal + dtR * (i - 1) / n; pushTo = tReal + dtR * i / n; }
          if (temp - ZERO >= tinder().burn) { burning = true; burnAt = performance.now(); col = c1; break; }
        }
        if (!burning) col = to;
        speedNow = dt > 0 ? (from - col) / dt : 0;
        if (col < COL0 - 1e-6) pushed = true;
        tReal += dtR;
        const r = runs[runs.length - 1], last = r.pts[r.pts.length - 1];
        if (tReal * 1000 - last[0] > 0.2 || burning) { r.pts.push([tReal * 1000, temp - ZERO]); r.pv.push([airVolume(col) * 1e6, pressure() / 1000]); }
        // a run ends when it burns, or when the seal stands still and the air is back near the room's temperature: a row
        if (burning || (!auto && !holding && Math.abs(goal - col) < 1e-6 && temp - ROOM_K < 0.5 && pushed)) {
          finished = true; auto = null; ctx.setPlaying(false);   // (auto: lit partway down a push of the play button, that push is over — the next press starts again)
          ctx.tables.fireLog?.add([tinder().name, fix(pushTo - (pushFrom ?? 0), 3), comma(hottest - ZERO), burning ? '붙음' : '안 붙음', fix(work, 2), fix(lost, 2)]);
        }
        moved = true;
      }

      // the graph: the air's temperature against real time (ms), the burning point dashed, earlier runs grey
      ctx.pictures.fireT = {
        key: () => `${runs.length}:${runs.map((r) => r.pts.length).join(',')}:${ctx.values.tinder}:${ctx.advanced}`,
        paint(gr, w, h, size) {
          const most = Math.max(50, ...runs.flatMap((r) => r.pts.map((p) => p[0]))), xMax = niceUp(most * 1.05);
          const yMax = niceUp(Math.max(500, ...runs.flatMap((r) => r.pts.map((p) => p[1] * 1.05))));
          const a = axes(gr, w, h, size, { x0: 0, x1: xMax, y0: 0, y1: yMax, xTicks: ticks(0, xMax, 4), yTicks: ticks(0, yMax, fifths(yMax)), xName: '시간 (ms, 실제)', yName: '공기의 온도 (℃)', read: { y: 0 } });
          const b = tinder().burn;
          line(gr, [[0, b], [xMax, b]], a.px, a.py, 'rgba(240, 138, 90, 0.8)', 1.4, [size * 0.3, size * 0.3]);
          gr.fillStyle = ORANGE; gr.textAlign = 'right'; gr.fillText(`${tinder().name}에 불이 붙는 온도 약 ${b} ℃`, a.right, a.py(b) - size * 0.4);
          runs.forEach((r, k) => line(gr, r.pts, a.px, a.py, k === runs.length - 1 ? GOLD : 'rgba(243, 238, 223, 0.35)', k === runs.length - 1 ? 2.2 : 1.4));
        },
      };

      // (advanced) pressure–volume on even scales (the user's choice, 2026-12-07: logarithmic scales are not known in the
      // second year): the runs' paths, and from the start the adiabatic curve (no heat lost: P V^1.4 the same) and the
      // isothermal one (the temperature kept: P V the same), dashed, down to the smallest volume the seal reaches
      ctx.pictures.firePV = {
        key: () => `${runs.length}:${runs.map((r) => r.pv.length).join(',')}`,
        paint(gr, w, h, size) {
          // (the plot keeps the shape of an ordinary panel's plot with its volume axis drawn a third as long and its pressure
          //  axis 5/3 as tall: the two curves part where the air is most squeezed. Made as large as the tall panel lets it be,
          //  leaving room on the right for the curves' names.)
          const V0 = airVolume(COL0) * 1e6, P0 = P_ATM / 1000, vMin = airVolume(COL_MIN) * 1e6, yTicks = [0, 2000, 4000, 6000];
          const left = Math.max(size * 3.2, ...yTicks.map((y) => gr.measureText(comma(y)).width + size * 0.6));
          const plotW = (w - size - left) / 3, plotH = (5 / 3) * (h * 190 / 330 - size * 4.4);   // (an ordinary panel is 190 tall to this one's 330)
          const grow = Math.min((h - size * 4.4) / plotH, (w - left - size * 9) / plotW), right = left + grow * plotW, hh = grow * plotH + size * 4.4;
          gr.save(); gr.translate(0, h - hh);
          const a = axes(gr, w, hh, size, { x0: 0, x1: 8, y0: 0, y1: 6000, xTicks: [0, 2, 4, 6, 8], yTicks, fy: comma, xName: '', yName: '압력 P (kPa)', pad: (w - right) / size, read: { x: '부피 V (cm³)' } });   // (read: the axis's name is written by hand, just below)
          gr.fillStyle = INK; gr.textAlign = 'left'; gr.fillText('부피 V (cm³)', left, hh - size * 0.45);
          const names = [];
          const curve = (k, color, text) => {
            const pts = []; for (let x = V0; x >= vMin - 1e-9; x /= 1.01) pts.push([x, P0 * (V0 / x) ** k]);
            pts.push([vMin, P0 * (V0 / vMin) ** k]);
            line(gr, pts, a.px, a.py, color, 1.4, [size * 0.3, size * 0.3]);
            names.push([color, text]);
          };
          curve(1.4, 'rgba(240, 138, 90, 0.9)', '열이 빠져나가지 않을 때');
          curve(1, 'rgba(111, 168, 232, 0.95)', '온도가 그대로일 때');
          runs.forEach((r, k) => line(gr, r.pv, a.px, a.py, k === runs.length - 1 ? GOLD : 'rgba(243, 238, 223, 0.35)', k === runs.length - 1 ? 2.2 : 1.4));
          const pv = runs[runs.length - 1].pv, now = pv[pv.length - 1];
          gr.strokeStyle = GOLD; gr.lineWidth = 2; gr.beginPath(); gr.arc(a.px(now[0]), a.py(now[1]), size * 0.4, 0, TAU); gr.stroke(); readDot(gr, a.px(now[0]), a.py(now[1]));
          // the names, beside the plot (a name too long for the room is broken at its spaces)
          const x0 = right + size * 1.6, room = w - x0 - size * 0.3; let y = a.top + size * 0.4;
          for (const [color, text] of names) {
            const rows = []; let row = '';
            for (const word of text.split(' ')) { const t = row ? `${row} ${word}` : word; if (row && gr.measureText(t).width > room - size * 1.4) { rows.push(row); row = word; } else row = t; }
            rows.push(row);
            line(gr, [[x0, y], [x0 + size, y]], (x) => x, (v) => v, color, 1.4, [size * 0.3, size * 0.3]);
            gr.fillStyle = color; gr.textAlign = 'left'; rows.forEach((r, i) => gr.fillText(r, x0 + size * 1.4, y + size * 0.35 + i * size * 1.2));
            y += rows.length * size * 1.2 + size * 0.6;
          }
          gr.restore();
        },
      };

      let lastNow = performance.now();
      function stepLens(dt) {
        const vrms = V_LENS * Math.sqrt(temp / ROOM_K), u = -Math.min(vrms * 0.6, Math.max(0, speedNow) * 0.15);   // (the seal coming down: u < 0 in the lens; kept well under the molecules' speed)
        for (const p of ps) {
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.y > BAND) { p.y = BAND; if (p.vy > u) { const before = Math.hypot(p.vx, p.vy); p.vy = 2 * u - p.vy; if (u < -0.005) { const s = sparkList[sparkNext]; sparkNext = (sparkNext + 1) % sparkList.length; s.x = p.x; s.age = 0; s.gain = Math.hypot(p.vx, p.vy) > before; } } }
          const r = Math.hypot(p.x, p.y), lim = LENS_R - 0.05;
          if (r > lim) { const ux = p.x / r, uy = p.y / r, out = p.vx * ux + p.vy * uy; if (out > 0) { p.vx -= 2 * out * ux; p.vy -= 2 * out * uy; } p.x = ux * lim; p.y = uy * lim; }
        }
        // the molecules' mean kinetic energy follows the air's temperature (the work shared out among them)
        let sum = 0; for (const p of ps) sum += p.vx * p.vx + p.vy * p.vy;
        const f = vrms / Math.sqrt(sum / NP || 1); for (const p of ps) { p.vx *= f; p.vy *= f; }
        hue.setRGB(...heatRGB((temp - ZERO) / 700));
        ps.forEach((p, k) => { tmp.makeTranslation(p.x, p.y, 0.02); atoms.setMatrixAt(k, tmp); atoms.setColorAt(k, hue); });
        atoms.instanceMatrix.needsUpdate = true; if (atoms.instanceColor) atoms.instanceColor.needsUpdate = true;
        sparkList.forEach((s, k) => { s.age += dt; if (s.age < 0.25) { tmp.makeTranslation(s.x, BAND, 0.03); sparks.setMatrixAt(k, tmp); sparks.setColorAt(k, hue.set(s.gain ? 0xffb060 : 0x8ab8ff)); } else { tmp.makeScale(0, 0, 0); sparks.setMatrixAt(k, tmp); } });
        sparks.instanceMatrix.needsUpdate = true; if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
      }
      function draw() {
        const v = ctx.values, now = performance.now(), dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
        rod.position.y = FLOOR + col;
        air.scale.set(1, col, 1); air.position.y = FLOOR + col / 2;
        airM.color.setRGB(...heatRGB((temp - ZERO) / 700)); airM.opacity = Math.min(0.55, 0.12 + (temp - ROOM_K) / 600);
        // the flame: bright for two and a half seconds, then the tuft is left charred and glowing
        const since = burning ? (now - burnAt) / 1000 : 99, flick = 0.75 + 0.25 * Math.sin(now / 40), fade = Math.max(0, 1 - since / 2.5);
        flameM.opacity = 0.9 * flick * fade; flame.scale.set(1, Math.max(0.2, Math.min(1, col / 0.16)) * (0.7 + 0.5 * flick), 1); flame.position.y = FLOOR + Math.min(0.08, col / 2);
        glowM.opacity = 0.45 * flick * fade; coreM.opacity = 0.9 * flick * fade;
        tuftM.color.setHex(burning ? (since < 2.5 ? 0xffc070 : 0x2c2622) : 0xf6f3ee); tuftM.emissive.setHex(burning && since < 5 ? 0x7a2a08 : 0x000000);
        // the magnifier
        const show = !!v.lens; lens.visible = show; pointerLine.visible = show;
        if (show) {
          lens.position.copy(LENS); face.quaternion.copy(view.camera.quaternion);
          const p = pointerLine.geometry.attributes.position; p.setXYZ(0, LENS.x - LENS_R - 0.07, LENS.y, LENS.z); p.setXYZ(1, RIN, FLOOR + col - 0.03, 0); p.needsUpdate = true;
          stepLens(dt);
          name(L.lens, true, new T.Vector3(LENS.x, LENS.y + LENS_R + 0.05, LENS.z), `<b>돋보기</b> 압축봉 바로 아래의 공기 분자<br>압축봉이 내려올 때 부딪히면 더 빠르게 튕겨 나감`);
        } else L.lens.l.show(false);
        // the arrows (shown from a fifth of a joule)
        const arrowsOn = !!v.fireArrows, wLen = work * PER_J, hLen = lost * PER_J, sealY = FLOOR + col;
        workArrow.visible = arrowsOn && work > 0.2; heatArrow.visible = arrowsOn && lost > 0.2;
        if (workArrow.visible) { workArrow.setLength(wLen); workArrow.position.set(-0.26, sealY + wLen, 0); }
        if (heatArrow.visible) { heatArrow.setLength(hLen); heatArrow.position.set(ROUT + 0.02, FLOOR + Math.min(col / 2, 0.3), 0); }
        name(L.work, workArrow.visible, new T.Vector3(-0.3, sealY + wLen * 0.6, 0), `공기가 받은 일 ${fix(work, 2)} J`); if (workArrow.visible) beside(L.work, -1);
        name(L.heat, heatArrow.visible, new T.Vector3(ROUT + 0.02 + hLen * 0.5, FLOOR + Math.min(col / 2, 0.3), 0), `${short() ? '' : '관 벽으로 '}빠져나간 열 ${fix(lost, 2)} J`);   // (375×667: no room is left for the long name — the arrow shows the wall)
        const P = pressure(), tn = tinder();
        name(L.knob, true, new T.Vector3(0, FLOOR + col + ROD + 0.2, 0), fromTop() ? '압축봉' : burning || col < COL_MIN + 1e-6 ? '압축봉 (위로 끌면 처음으로)' : pushed ? '압축봉 (더 누르기, 위로 끌면 처음으로)' : '압축봉 (손잡이를 빠르게 끌어 내리기)');
        name(L.tube, true, new T.Vector3(-ROUT - 0.02, FLOOR + 0.03, 0), tn.name); beside(L.tube, -1);
        const lines = [`관 속 공기 기둥 <b>${fix(col * 10, 1)} cm</b> (부피 ${fix(airVolume(col) * 1e6, 2)} cm³)`,
          `공기의 압력 <b>${comma(P / 1000)} kPa</b>`, `공기의 온도 <b>${comma(temp - ZERO)} ℃</b> (가장 높았던 온도 ${comma(hottest - ZERO)} ℃)`,
          `공기가 압축봉을 미는 힘 ${fix(P * BORE, 1)} N`,
          `공기가 받은 일 <b>${fix(work, 2)} J</b>`, `= 공기의 내부 에너지 증가 ${fix(work - lost, 2)} J`, `+ 관 벽으로 빠져나간 열 ${fix(lost, 2)} J`,   // (two lines: one was wider than 360 px)
          ctx.advanced ? `열이 빠져나가지 않았다면 공기의 온도 ${comma(ROOM_K * (COL0 / col) ** 0.4 - ZERO)} ℃` : '',
          burning ? `<b>${tn.name}에 불이 붙었습니다</b>` : `${tn.name}에 불이 붙는 온도: 약 ${tn.burn} ℃`];
        name(L.list, !!v.numbers, new T.Vector3(0, 0, 1.0), lines.filter(Boolean).join('<br>'));
        L.list.wantShift = undefined;
        if (v.numbers) { if (tall()) overPremise(L.list, 8, new T.Vector3(0, 1, 0)); else pin(L.list, 16, 10, new T.Vector3(0, 1, 0)); }
      }
      return {
        g, labels: Object.values(L), toStart, advance, draw,
        moving: () => !!ctx.values.lens || burning,   // (the molecules fly, the flame flickers)
        // (the play button: a push over the time set, from the start)
        // (a run paused partway goes on; a run ended starts again)
        play() { if (auto || holding || (pushed && !finished && !burning)) return; if (pushed || burning) toStart(); auto = { t0: tReal, dur: ctx.values.push }; },
        handles: () => [grab],
        grip() { return { kind: 'knob' }; },
        drag(grip, ray) {
          if (grip.dead) return;
          const s = along(ray, new T.Vector3(0, 0, 0), UPV); if (s === null) return;
          if (grip.off === undefined) { grip.off = s - (FLOOR + col + ROD); holding = true; auto = null; }
          const hand = s - grip.off - FLOOR - ROD;
          if ((pushed || burning) && hand > col + 0.15) { ctx.setPlaying(false); toStart(); grip.dead = true; return; }   // (pulled up: the start again)
          if (burning) return;
          const next = Math.max(COL_MIN, Math.min(goal, hand));
          if (next < goal - 1e-6) { goal = next; finished = false; ctx.setPlaying(true); }
          moved = true;
        },
        drop() { if (!burning && Math.abs(goal - col) > 1e-6) ctx.setPlaying(true); holding = false; moved = true; },
        frame() {
          // (upright: the device in the upper part of the screen, over the list of values and the premise)
          if (tall()) { const r = Math.max(6, 1.45 / across(), 2.2 / upward()); view.look({ target: [0.6, 1.45 - 0.3 * r * upward(), 0], r, theta: 0, phi: 1.3 }); return; }
          wideLook(1.35, Math.max(6, 1.8 / across(), 1.55 / upward()), 1.3);
        },
        state: () => ({ col, temp, P: pressure(), work, lost, hottest, burning, tReal }),
      };
    })();

    // ================= scene 2: the processes =================
    const proc = (() => {
      const g = new T.Group(); world.add(g);
      const R = Math.sqrt(1000 / Math.PI) / 10, Y0 = 0.42, PER_L = 0.1, CYL_H = V_MAX * PER_L + 0.25;   // 1,000 cm²: 1 L is 1 cm
      // the stand: a steel base plate on four legs, room under it for a plate to slide in
      add(g, cyl(R + 0.1, R + 0.1, 0.1, 48), steel, 0, Y0 - 0.05, 0);
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) add(g, cyl(0.07, 0.07, Y0 - 0.1, 10), steel, x * 1.38, (Y0 - 0.1) / 2, z * 1.38);
      add(g, openCyl(R + 0.03, CYL_H), glass, 0, Y0 + CYL_H / 2, 0, false, false);
      // the volume scale on the cylinder's front (0 to 50 L)
      const scaleTex = kit.canvasTexture(64, 1024, (c, w, h) => {
        c.clearRect(0, 0, w, h); c.strokeStyle = '#2c2a28'; c.fillStyle = '#2c2a28'; c.font = '600 22px Georgia, serif'; c.textAlign = 'left';
        for (let k = 0; k <= 50; k++) { const yy = h - 8 - k / 50 * (h - 16); c.lineWidth = k % 5 === 0 ? 3 : 1.5; c.beginPath(); c.moveTo(0, yy); c.lineTo(k % 10 === 0 ? 30 : k % 5 === 0 ? 22 : 12, yy); c.stroke(); if (k % 10 === 0) c.fillText(String(k), 34, yy + 8); }
      });
      const scaleH = V_MAX * PER_L * 1024 / (1024 - 16);
      add(g, new T.PlaneGeometry(0.2, scaleH), new T.MeshBasicMaterial({ map: scaleTex, transparent: true, depthWrite: false }), -0.5, Y0 + V_MAX * PER_L / 2, R + 0.045, false, false);
      // the piston, its rod and handle
      const piston = new T.Group(); g.add(piston);
      add(piston, cyl(R - 0.01, R - 0.01, 0.18, 48), mat(0x5d6168), 0, 0.09, 0);
      add(piston, cyl(R, R, 0.04, 48), mat(0x2c2a28), 0, 0.03, 0, false);
      // (the rod and handle only where the hand moves the piston; the weights only for isobaric: 200 N of iron, 20 kg, a disc of 2.5 L)
      const handle = new T.Group(); piston.add(handle);
      add(handle, cyl(0.07, 0.07, 1.1, 12), steel, 0, 0.18 + 0.55, 0);
      add(handle, box(1.2, 0.12, 0.12), dark, 0, 1.3, 0);
      const DISC_H = 0.32, ironM = mat(0x4a4e55);
      const discs = Array.from({ length: 5 }, (_, k) => add(piston, cyl(1.58, 1.58, DISC_H - 0.02, 40), ironM, 0, 0.18 + DISC_H * k + DISC_H / 2, 0));
      const pistonGrab = add(piston, cyl(0.7, 0.7, 1.5, 12), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }), 0, 0.75, 0, false, false);
      const pinRod = add(g, cyl(0.045, 0.045, 2 * R + 0.6, 10), mat(0xc0392b), 0, 0, 0); pinRod.rotation.z = Math.PI / 2;
      // the water jacket (isothermal) and the insulating sleeve, open at the front (adiabatic)
      const jacket = new T.Group(); g.add(jacket);
      add(jacket, openCyl(R + 0.45, CYL_H + 0.1), glass, 0, Y0 - 0.1 + (CYL_H + 0.1) / 2, 0, false, false);
      const jWaterM = new T.MeshStandardMaterial({ color: 0x7fb6e0, transparent: true, opacity: 0.22, roughness: 0.2, depthWrite: false, side: T.DoubleSide });
      add(jacket, openCyl(R + 0.42, CYL_H - 0.1), jWaterM, 0, Y0 + (CYL_H - 0.1) / 2, 0, false, false);
      const jTop = new T.RingGeometry(R + 0.04, R + 0.42, 48); jTop.rotateX(-Math.PI / 2);
      add(jacket, jTop, jWaterM, 0, Y0 + CYL_H - 0.1, 0, false, false);
      add(jacket, cyl(R + 0.5, R + 0.5, 0.08, 48), mat(0x6f8796), 0, Y0 - 0.14, 0);
      const sleeve = new T.Group(); g.add(sleeve);
      const foam = mat(0xe9dcc0, { side: T.DoubleSide });
      add(sleeve, new T.CylinderGeometry(R + 0.2, R + 0.2, CYL_H + 0.05, 48, 1, true, 1.05, TAU - 2.1), foam, 0, Y0 + CYL_H / 2, 0);
      add(sleeve, new T.CylinderGeometry(R + 0.08, R + 0.08, CYL_H + 0.05, 48, 1, true, 1.05, TAU - 2.1), foam, 0, Y0 + CYL_H / 2, 0, false);
      add(sleeve, cyl(R + 0.2, R + 0.2, 0.12, 48), foam, 0, Y0 - 0.16, 0);
      // the plates: hot and cold, parked to the sides, slid under the cylinder along the bench
      const PARK = 3.2, SLOT = 0;
      const plates = ['hot', 'cold'].map((kind, k) => {
        const p = new T.Group(); g.add(p);
        add(p, box(2.0, 0.24, 2.0), mat(0x3a3f47), 0, 0.12, 0);
        const topM = new T.MeshStandardMaterial({ color: kind === 'hot' ? 0xb4513c : 0x4f7fb8, roughness: 0.7, emissive: 0x000000 });
        add(p, box(1.8, 0.03, 1.8), topM, 0, 0.255, 0, false);
        p.userData = { kind, x: (k ? 1 : -1) * PARK, park: (k ? 1 : -1) * PARK, topM, label: labelOf(false, 0.1) };
        return p;
      });
      // the pressure sensor (a tube from the base) and the thermometer (a probe up into the gas)
      // (the displays stand behind the plates' path, on posts; a tube and a wire run to them from the base)
      const pipe = (a, b, r, m) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), o = add(g, cyl(r, r, d.length(), 8), m, 0, 0, 0, false); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(UPV, d.normalize()); return o; };
      const DX = R + 1.35, DY = 1.25, DZ = -1.4;
      const sensor = screenBox(g, 0.9, 0.56, DX, DY, DZ), thermo = screenBox(g, 0.9, 0.56, -DX, DY, DZ);
      for (const x of [DX, -DX]) add(g, cyl(0.04, 0.05, DY - 0.34, 10), dark, x, (DY - 0.34) / 2, DZ);
      const PROBE = new T.Vector3(-0.9, 0, -0.7);
      add(g, cyl(0.02, 0.02, 0.45, 8), mat(0xd8d8d8), PROBE.x, Y0 + 0.225, PROBE.z, false);
      pipe([R * 0.6, Y0 - 0.05, -R * 0.6], [DX, Y0 - 0.05, DZ + 0.05], 0.035, steel);
      pipe([DX, Y0 - 0.05, DZ + 0.05], [DX, DY - 0.3, DZ + 0.05], 0.035, steel);
      pipe([PROBE.x, Y0 - 0.06, PROBE.z], [-DX, Y0 - 0.06, DZ + 0.05], 0.02, dark);
      pipe([-DX, Y0 - 0.06, DZ + 0.05], [-DX, DY - 0.3, DZ + 0.05], 0.02, dark);

      // the balls (1 mol: 100 balls of 6.02 × 10²¹ molecules), their flashes where they come off faster or slower
      const NB = 100, BALL = 0.075, RC = 0.04, V300 = 3.0;   // V300: the balls' rms speed at 300 K (scene units a second)
      const ballMesh = new T.InstancedMesh(new T.SphereGeometry(BALL, 10, 8), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), NB);
      ballMesh.frustumCulled = false; g.add(ballMesh);
      const bx = new Float64Array(NB), by = new Float64Array(NB), bz = new Float64Array(NB), vx = new Float64Array(NB), vy = new Float64Array(NB), vz = new Float64Array(NB);
      const FL = 40, flashMesh = new T.InstancedMesh(new T.SphereGeometry(0.07, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }), FL);
      flashMesh.frustumCulled = false; g.add(flashMesh);
      const flashes = Array.from({ length: FL }, () => ({ x: 0, y: 0, z: 0, age: 9, gain: true })); let flashNext = 0;
      const flashAt = (x, y, z, gain) => { if (!ctx.values.flash) return; const f = flashes[flashNext]; flashNext = (flashNext + 1) % FL; f.x = x; f.y = y; f.z = z; f.age = 0; f.gain = gain; };
      const L = { list: labelOf(true, 0), piston: labelOf(false, 0.15), wrap: labelOf(false, 0), heat: labelOf(false, 0), work: labelOf(false, 0) }; L.list.keep = true;
      // the arrows: heat and work since the start (one length for a joule, so the two can be compared; isochoric heating
      // to 900 K, 7,500 J, still fits under the piston; isobaric cooling below about 130 K reaches past it)
      const PER_KJ = 0.3;
      const heatArrow = kit.arrow(0xf08a5a, 0.05), workArrow = kit.arrow(0xe3c26b, 0.05);
      g.add(heatArrow, workArrow);
      // an arrow from a to b (b: the tip), or none if too short to see
      const span = (arrow, a, b) => { const d = b.clone().sub(a), n = d.length(); arrow.visible = n > 0.04; if (!arrow.visible) return; arrow.position.copy(a); arrow.aim(d.divideScalar(n)); arrow.setLength(n); };
      const allLabels = [...Object.values(L), ...plates.map((p) => p.userData.label)];

      // the state: volume (L), temperature (K); heat taken in and work done by the gas since the start (J); the hand's aim
      const pOut = () => P_AIR + (kind() === 'P' ? ctx.values.weights * WEIGHT_KPA : 0);   // kPa: what presses on the piston from above (isobaric)
      let V = V_START, temp = T_START, Q = 0, W = 0, aim = V_START, dragging = false, plate = null, used = false, vFrame = V_START, note = '';
      let path = [[V_START, P_AIR]], seg = null, segAt = 0;
      const segStart = () => Math.min(segAt, path.length - 1);
      const P = () => NK * temp / V;   // kPa (L × kPa = J)
      const kind = () => procOf(ctx.values);
      // the gas: its heat capacities (J/K) and γ
      const gas = () => gasOf(ctx.values, ctx.advanced), CV = () => gas().f / 2 * NK, CP = () => CV() + NK, gamma = () => CP() / CV();
      function toStart() {
        V = NK * T_START / pOut(); temp = T_START; Q = 0; W = 0; aim = V; dragging = false; plate = null; used = false; vFrame = V; note = '';
        for (const p of plates) p.userData.x = p.userData.park;
        path = [[V, P()]]; seg = { V, P: P(), T: temp, Q: 0, W: 0 }; segAt = 0;
        const vr = V300;
        for (let i = 0; i < NB; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * (R - 0.08); bx[i] = r * Math.cos(a); bz[i] = r * Math.sin(a); by[i] = Math.random() * V * PER_L; const s = vr / Math.sqrt(3); vx[i] = s * gauss(); vy[i] = s * gauss(); vz[i] = s * gauss(); }
        ctx.seek(0); moved = true;
      }
      const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random());
      function track() { const last = path[path.length - 1]; if (Math.abs(V - last[0]) > 0.05 || Math.abs(P() - last[1]) > 0.5) path.push([V, P()]); }
      // (playing) the piston towards the hand's aim at its most speed (isothermal, adiabatic), or the plate's heat (isobaric, isochoric)
      function advance(dt) {
        const k = kind();
        if (k === 'T' || k === 'A') {
          const d = aim - V, step = Math.sign(d) * Math.min(Math.abs(d), SPEED[k] * dt), n = 20;
          for (let i = 0; i < n; i++) {
            const v0 = V, v1 = V + step / n;
            if (k === 'T') { const w = NK * temp * Math.log(v1 / v0); W += w; Q += w; }
            else { const t1 = temp * (v0 / v1) ** (gamma() - 1); W -= CV() * (t1 - temp); temp = t1; }
            V = v1;
          }
          if (Math.abs(aim - V) < 1e-9) { V = aim; if (!dragging) ctx.setPlaying(false); }
        } else if (plate) {
          const hot = plate === 'hot', q = (hot ? 1 : -1) * PLATE_W * dt;
          if (k === 'V') {
            const t1 = Math.min(T_HOT, Math.max(T_COLD, temp + q / CV())); Q += CV() * (t1 - temp); temp = t1;
            if (t1 >= T_HOT || t1 <= T_COLD) { note = hot ? `기체가 가열판의 온도(${T_HOT} K)에 이르렀습니다` : `기체가 냉각판의 온도(${T_COLD} K)에 이르렀습니다`; ctx.setPlaying(false); }
          } else {
            let t1 = Math.min(T_HOT, Math.max(T_COLD, temp + q / CP())), v1 = NK * t1 / pOut();
            if (v1 > V_MAX) { v1 = V_MAX; t1 = pOut() * V_MAX / NK; note = '피스톤이 실린더의 위 끝에 닿았습니다'; ctx.setPlaying(false); }
            else if (t1 <= T_COLD) { note = `기체가 냉각판의 온도(${T_COLD} K)에 이르렀습니다`; ctx.setPlaying(false); }
            Q += CP() * (t1 - temp); W += pOut() * (v1 - V); temp = t1; V = v1;
          }
        } else ctx.setPlaying(false);
        track(); moved = true;
      }
      // every frame: the balls fly; they come off the piston moving in faster and off one moving out slower, off a hot
      // plate faster and a cold one slower, off the jacket's wall (isothermal) slower or faster as heat goes out or in;
      // then all speeds are scaled by one factor so their mean kinetic energy is the gas's temperature
      function tick(dt) {
        if (dt <= 0) return;
        const k = kind(), top = V * PER_L, u = (V - vFrame) * PER_L / dt, Rb = R - 0.02; vFrame = V;
        const heatSign = k === 'T' ? Math.sign(u) * (Math.abs(u) > 0.005 ? 1 : 0) : 0;   // (isothermal: expanding, heat comes in through the wall)
        const floorGain = (k === 'P' || k === 'V') && plate && playingNow ? (plate === 'hot' ? 1.25 : 0.8) : 1;
        let most = 0; for (let i = 0; i < NB; i++) most = Math.max(most, Math.abs(vx[i]) + Math.abs(vy[i]) + Math.abs(vz[i]));
        const steps = Math.min(16, Math.max(1, Math.ceil(most * dt / RC))), sh = dt / steps, d2 = (2 * RC) ** 2;
        for (let s = 0; s < steps; s++) {
          for (let i = 0; i < NB; i++) {
            bx[i] += vx[i] * sh; by[i] += vy[i] * sh; bz[i] += vz[i] * sh;
            const r2 = bx[i] * bx[i] + bz[i] * bz[i];
            if (r2 > Rb * Rb) {
              const r = Math.sqrt(r2), nx = bx[i] / r, nz = bz[i] / r, out = vx[i] * nx + vz[i] * nz;
              if (out > 0) { vx[i] -= 2 * out * nx; vz[i] -= 2 * out * nz; if (heatSign) { const f = heatSign > 0 ? 1.12 : 0.9; vx[i] *= f; vy[i] *= f; vz[i] *= f; if (Math.random() < 0.5) flashAt(nx * Rb, by[i], nz * Rb, heatSign > 0); } }
              bx[i] = nx * Rb; bz[i] = nz * Rb;
            }
            if (by[i] < 0) { by[i] = 0; if (vy[i] < 0) { vy[i] = -vy[i] * floorGain; vx[i] *= floorGain; vz[i] *= floorGain; if (floorGain !== 1 && Math.random() < 0.6) flashAt(bx[i], 0, bz[i], floorGain > 1); } }
            if (by[i] > top) { by[i] = top; if (vy[i] > u) { vy[i] = 2 * u - vy[i]; if (Math.abs(u) > 0.01) flashAt(bx[i], top, bz[i], u < 0); } }
          }
          for (let i = 0; i < NB; i++) for (let j = i + 1; j < NB; j++) {
            const dx = bx[j] - bx[i], dy = by[j] - by[i], dz = bz[j] - bz[i], q = dx * dx + dy * dy + dz * dz;
            if (q >= d2 || q < 1e-12) continue;
            const kk = ((vx[j] - vx[i]) * dx + (vy[j] - vy[i]) * dy + (vz[j] - vz[i]) * dz) / q;
            if (kk >= 0) continue;
            vx[i] += kk * dx; vy[i] += kk * dy; vz[i] += kk * dz; vx[j] -= kk * dx; vy[j] -= kk * dy; vz[j] -= kk * dz;
          }
        }
        let sum = 0; for (let i = 0; i < NB; i++) sum += vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i];
        const want = V300 * V300 * temp / T_START;
        if (sum > 0) { const f = Math.sqrt(want / (sum / NB)); for (let i = 0; i < NB; i++) { vx[i] *= f; vy[i] *= f; vz[i] *= f; } }
        for (const f of flashes) f.age += dt;
      }
      let playingNow = false; ctx.on('play', (on) => { playingNow = on; });

      // the graphs: pressure–volume (the path since the start; the area under the part since the last stop, gold for work done
      // by the gas, blue for work done on it; the isotherm of the start and of now, dashed)
      ctx.pictures.pv = {
        key: () => `${kind()}:${path.length}:${V.toFixed(2)}:${temp.toFixed(1)}:${ctx.advanced}:${gas().f}`,
        paint(gr, w, h, size) {
          const pMax = niceUp(Math.max(150, P() * 1.1, ...path.map((p) => p[1] * 1.05)));
          const a = axes(gr, w, h, size, { x0: 0, x1: V_MAX, y0: 0, y1: pMax, xTicks: [0, 10, 20, 30, 40, 50], yTicks: ticks(0, pMax, 4), xName: '부피 V (L)', yName: '압력 P (kPa)', read: { x: 1, y: 1 } });
          // (the isotherms dashed, named at their right ends: the hotter one above its line, the other below)
          const hotter = temp > T_START;
          const iso = (t, color, above) => {
            const pts = []; for (let x = 4; x <= V_MAX + 1e-9; x += 0.25) { const y = NK * t / x; if (y <= pMax) pts.push([x, y]); }
            if (pts.length < 2) return;
            line(gr, pts, a.px, a.py, color, 1.2, [size * 0.3, size * 0.3]);
            const [lx, ly] = pts[pts.length - 1]; gr.fillStyle = color; gr.textAlign = 'right';
            gr.fillText(`${Math.round(t)} K`, a.px(lx), a.py(ly) + (above ? -size * 0.35 : size * 0.95));
          };
          const moved8 = Math.abs(temp - T_START) > 8;
          iso(T_START, 'rgba(243, 238, 223, 0.5)', !moved8 || !hotter);
          if (moved8) iso(temp, 'rgba(240, 138, 90, 0.8)', hotter);
          // (advanced) the adiabatic curve through the start, P V^γ the same, named at the plot's top right (empty: the
          // curves fall to the right; at its left end the name met the ring of the state now)
          if (ctx.advanced) {
            const [v0, p0] = path[0], g1 = gamma(), pts = [];
            for (let x = V_MIN; x <= V_MAX + 1e-9; x += 0.25) { const y = p0 * (v0 / x) ** g1; if (y <= pMax) pts.push([x, y]); }
            if (pts.length > 1) {
              line(gr, pts, a.px, a.py, ADIA, 1.4, [size * 0.15, size * 0.3]);
              const text = '단열 곡선', tw = gr.measureText(text).width, y = a.top + size * 0.6;
              line(gr, [[a.right - tw - size * 1.6, y], [a.right - tw - size * 0.4, y]], (x) => x, (q) => q, ADIA, 1.4, [size * 0.15, size * 0.3]);
              gr.fillStyle = ADIA; gr.textAlign = 'right'; gr.fillText(text, a.right, y);
            }
          }
          // the area under the part since the last stop
          const part = path.slice(segStart());
          if (part.length > 1 && Math.abs(part[part.length - 1][0] - part[0][0]) > 0.05) {
            const grow = part[part.length - 1][0] > part[0][0];
            gr.fillStyle = grow ? 'rgba(227, 194, 107, 0.3)' : 'rgba(111, 168, 232, 0.3)';
            gr.beginPath(); gr.moveTo(a.px(part[0][0]), a.py(0)); for (const [x, y] of part) gr.lineTo(a.px(x), a.py(y)); gr.lineTo(a.px(part[part.length - 1][0]), a.py(0)); gr.closePath(); gr.fill();
          }
          line(gr, path, a.px, a.py, GOLD, 2.2);
          dot(gr, a.px(path[0][0]), a.py(path[0][1]), size * 0.25, INK);
          gr.strokeStyle = GOLD; gr.lineWidth = 2; gr.beginPath(); gr.arc(a.px(V), a.py(P()), size * 0.4, 0, TAU); gr.stroke(); readDot(gr, a.px(V), a.py(P()));
        },
      };
      // heat, work and the change of internal energy since the start, as signed bars, and Q = W + ΔU with the numbers
      ctx.pictures.energy = {
        key: () => `${Q.toFixed(1)}:${W.toFixed(1)}:${temp.toFixed(2)}:${gas().f}`,
        paint(gr, w, h, size) {
          const dU = CV() * (temp - T_START), vals = [Q, W, dU], top = niceUp(Math.max(100, ...vals.map(Math.abs)) * 1.05);
          const names = ['받은 열 Q', '한 일 W', '내부 에너지 변화 ΔU'], colors = [ORANGE, GOLD, GREEN];
          const t0 = size * 2.6, b0 = h - size * 4.4, mid = (t0 + b0) / 2, half = (b0 - t0) / 2, cw = w / 3;
          gr.strokeStyle = 'rgba(243, 238, 223, 0.5)'; gr.lineWidth = 1.2; gr.beginPath(); gr.moveTo(0, mid); gr.lineTo(w, mid); gr.stroke();
          vals.forEach((x, k) => {
            const cx = cw * (k + 0.5), bh = x / top * half;
            gr.fillStyle = colors[k]; gr.globalAlpha = 0.75; gr.fillRect(cx - cw * 0.22, Math.min(mid, mid - bh), cw * 0.44, Math.abs(bh)); gr.globalAlpha = 1;
            gr.textAlign = 'center'; gr.fillText(`${signed(x)} J`, cx, x >= 0 ? mid - bh - size * 0.4 : mid - bh + size * 1.1);
            gr.fillStyle = INK; gr.fillText(names[k], cx, h - size * 1.9);
          });
          gr.textAlign = 'center'; gr.fillStyle = INK;
          gr.fillText(`Q = W + ΔU : ${signed(Q)} = ${signed(W)} + (${signed(dU)})`, w / 2, h - size * 0.5);
          gr.textAlign = 'left'; gr.fillText('처음 상태부터', 0, size * 0.75);
        },
      };

      // (advanced) the formulas of the process, with the numbers since the start. A line of the card: a text with ^{…} raised
      // small, and its colour (INK the law, GOLD the numbers put in). The whole card is made smaller if a line is too wide.
      ctx.pictures.formula = {
        key: () => `${kind()}:${gas().f}:${Q.toFixed(1)}:${W.toFixed(1)}:${V.toFixed(2)}:${temp.toFixed(2)}`,
        paint(gr, w, h, size) {
          const k = kind(), gs = gas(), g1 = gamma(), [v0, p0] = path[0], dT = temp - T_START, dU = CV() * dT, p = P(), nk = fix(NK, 2);
          const rows = [['처음 상태부터 (압력 kPa × 부피 L = J)', 'rgba(243, 238, 223, 0.6)'], ['Q = W + ΔU', INK], [`${signed(Q)} J = ${signed(W)} J + (${signed(dU)} J)`, GOLD], ['', 0],
            [`ΔU = (${gs.f}/2) N k ΔT`, INK], [`= (${gs.f}/2) × ${nk} J/K × (${signed(dT)} K) ≈ ${signed(dU)} J`, GOLD], ['', 0]];
          if (k === 'T') rows.push(['온도가 그대로이므로 ΔU = 0, Q = W', INK], ['W = N k T ln (V₂ ÷ V₁)', INK], [`= ${nk} J/K × ${T_START} K × ln (${fix(V, 1)} ÷ ${fix(v0, 1)}) ≈ ${signed(W)} J`, GOLD]);
          if (k === 'A') rows.push(['열이 드나들지 않으므로 Q = 0, W = −ΔU', INK], [`P V^{γ} 일정 (γ = ${gs.g})`, INK], ['W = (P₁V₁ − P₂V₂) ÷ (γ − 1)', INK],
            [`= (${comma(p0 * v0)} − ${comma(p * V)}) ÷ (${gs.g1}) ≈ ${signed((p0 * v0 - p * V) / (g1 - 1))} J`, GOLD]);
          if (k === 'P') rows.push(['W = P ΔV', INK], [`= ${fix(pOut(), 0)} kPa × (${signed(V - v0)} L) ≈ ${signed(W)} J`, GOLD], [`Q = ΔU + W = (${gs.f + 2}/2) N k ΔT`, INK],
            [`= (${gs.f + 2}/2) × ${nk} J/K × (${signed(dT)} K) ≈ ${signed(Q)} J`, GOLD]);
          if (k === 'V') rows.push(['부피가 그대로이므로 W = 0, Q = ΔU', INK], [`Q = (${gs.f}/2) N k ΔT = ${signed(Q)} J`, GOLD]);
          const font = gr.font, small = font.replace(/[\d.]+px/, `${size * 0.7}px`);
          const pieces = (t) => t.split(/\^\{([^}]*)\}/);
          const widthOf = (t) => pieces(t).reduce((sum, part, i) => { gr.font = i % 2 ? small : font; const x = gr.measureText(part).width; gr.font = font; return sum + x; }, 0);
          const lineH = size * 1.55, needH = rows.length * lineH + size;
          const widest = Math.max(...rows.map(([t]) => widthOf(t)));
          const f = Math.min(1, (w - size * 0.4) / widest, h / needH);
          gr.save(); gr.scale(f, f);
          let y = size * 0.9;
          for (const [t, color] of rows) {
            if (!t) { y += lineH * 0.45; continue; }
            let x = size * 0.2; gr.fillStyle = color; gr.textAlign = 'left';
            pieces(t).forEach((part, i) => { gr.font = i % 2 ? small : font; gr.fillText(part, x, i % 2 ? y - size * 0.35 : y); x += gr.measureText(part).width; });
            gr.font = font; y += lineH;
          }
          gr.restore();
        },
      };

      function draw() {
        const v = ctx.values, k = kind(), h = V * PER_L, p = P();
        piston.position.y = Y0 + h;
        handle.visible = k === 'T' || k === 'A';
        const nW = k === 'P' ? ctx.values.weights : 0; discs.forEach((d, j) => { d.visible = j < nW; });
        pinRod.visible = k === 'V'; pinRod.position.y = Y0 + V_START * PER_L + 0.26;
        jacket.visible = k === 'T'; sleeve.visible = k === 'A';
        // (looking along the bench, left or right: the far plate is behind the cylinder, and its name is not written; nor is the
        // hint to drag in the fixed left and right views, as a drag along the line of sight is not taken there. The hint is
        // written only until a plate has been put under the cylinder, and again after 처음으로: on a crowded screen (375×667)
        // it had no room — 2026-12-08)
        const cam = view.camera.position, endOn = Math.abs(cam.x) > 0.85 * Math.hypot(cam.x, cam.z);
        for (const pl of plates) {
          const ud = pl.userData, show = k === 'P' || k === 'V'; pl.visible = show;
          const hidden = endOn && plate !== ud.kind && Math.sign(ud.x) !== Math.sign(cam.x);
          pl.position.set(ud.x, 0, 0);
          const on = plate === ud.kind && playingNow;
          ud.topM.emissive.setHex(on ? (ud.kind === 'hot' ? 0x6a1a08 : 0x0a2a60) : 0x000000);
          name(ud.label, show && !hidden, new T.Vector3(ud.x, 0.3, 1.0), `${ud.kind === 'hot' ? `가열판 (약 ${T_HOT} K)` : `냉각판 (약 ${T_COLD} K)`}${plate === ud.kind || used || (ctx.view.kind === 'fixed' && ['left', 'right'].includes(ctx.view.dir)) ? '' : '<br>(끌어서 실린더 밑에 대기)'}`);
        }
        hue.setRGB(...(v.hue ? heatRGB((temp - T_COLD) / (T_HOT - T_COLD)) : [0.95, 0.95, 0.95]));
        for (let i = 0; i < NB; i++) { tmp.makeTranslation(bx[i], Y0 + by[i], bz[i]); ballMesh.setMatrixAt(i, tmp); ballMesh.setColorAt(i, hue); }
        ballMesh.instanceMatrix.needsUpdate = true; if (ballMesh.instanceColor) ballMesh.instanceColor.needsUpdate = true;
        flashes.forEach((f, j) => { if (f.age < 0.22 && v.flash) { tmp.makeTranslation(f.x, Y0 + f.y, f.z); flashMesh.setMatrixAt(j, tmp); flashMesh.setColorAt(j, hue.set(f.gain ? 0xffa850 : 0x7fb4ff)); } else { tmp.makeScale(0, 0, 0); flashMesh.setMatrixAt(j, tmp); } });
        flashMesh.instanceMatrix.needsUpdate = true; if (flashMesh.instanceColor) flashMesh.instanceColor.needsUpdate = true;
        sensor.userData.write('압력 센서', `${fix(p, 1)} kPa`);
        thermo.userData.write('온도계 (기체)', `${fix(temp, 1)} K`);
        name(L.piston, true, new T.Vector3(0, Y0 + h + (k === 'P' ? 0.3 + DISC_H * nW : k === 'V' ? 0.4 : 1.45), 0), k === 'T' || k === 'A' ? (fromTop() ? '피스톤' : '피스톤 (끌어서 부피 정하기)') : k === 'V' ? '핀으로 고정한 피스톤' : nW ? `피스톤과 추 ${nW}개 (공기 ${P_AIR} kPa + 추 ${fix(nW * WEIGHT_KPA, 0)} kPa로 누름)` : `피스톤 (위에서 공기가 ${P_AIR} kPa로 누름)`);
        name(L.wrap, k === 'T' || k === 'A', new T.Vector3(-R - (k === 'T' ? 0.45 : 0.2), Y0 + 3.2, 0.3), k === 'T' ? '실린더를 감싼 물 (27 ℃)' : '단열재');
        if (k === 'T' || k === 'A') beside(L.wrap, -1);
        const dU = CV() * (temp - T_START), say = (x, plus, minusText) => (Math.abs(x) < 0.05 ? '' : ` (${x > 0 ? plus : minusText})`);
        const gs = gas(), adia = ctx.advanced && k === 'A', [v0, p0] = path[0], g1 = gamma();
        const lines = [ctx.advanced ? `<b>${PROCS[k]}</b> · ${gs.name} 기체 1 mol (γ = ${gs.g})` : `<b>${PROCS[k]}</b> · 기체 1 mol (분자 6.02 × 10²³ 개)`,
          `부피 V = <b>${fix(V, 1)} L</b>, 압력 P = <b>${fix(p, 1)} kPa</b>, 온도 T = <b>${fix(temp, 1)} K</b>`,
          `처음 상태부터 기체가 받은 열 Q = <b>${signed(Q)} J</b>${say(Q, '열을 흡수함', '열을 방출함')}`,
          `기체가 한 일 W = <b>${signed(W)} J</b>${say(W, '일을 함', '일을 받음')}`,
          `내부 에너지 변화 ΔU = <b>${signed(dU)} J</b>${say(dU, '온도가 올라감', '온도가 내려감')}`,
          adia ? `잰 값으로 구한 P V<sup>γ</sup> = <b>${comma(p * V ** g1)}</b> kPa·L<sup>γ</sup> (처음 ${comma(p0 * v0 ** g1)})` : '',
          adia ? `잰 값으로 구한 T V<sup>γ − 1</sup> = <b>${comma(temp * V ** (g1 - 1))}</b> K·L<sup>γ − 1</sup> (처음 ${comma(T_START * v0 ** (g1 - 1))})` : '', note];
        name(L.list, !!v.numbers, new T.Vector3(0, 0, 1.4), lines.filter(Boolean).join('<br>'));
        L.list.wantShift = undefined;
        if (v.numbers) { if (tall()) overPremise(L.list, 8, new T.Vector3(0, 2, 0)); else pin(L.list, 16, 10, new T.Vector3(0, 2, 0)); }

        // heat: in through the water jacket's wall (isothermal) or up from the plate through the floor; out the same way.
        // work: through the piston, up out of the gas when the gas does work, down into it when work is done on it.
        const bottom = Y0 + h, face = bottom + 0.18, Z = 0.3, on = !!v.procArrows;
        const qLen = Math.abs(Q) / 1000 * PER_KJ, wLen = Math.abs(W) / 1000 * PER_KJ;
        if (on && k !== 'A' && Math.abs(Q) >= 1) {
          let a, b;
          if (k === 'T') { const y = Y0 + Math.min(h / 2, 1.2); a = new T.Vector3(-R - 0.05 - qLen, y, Z); b = new T.Vector3(-R - 0.05, y, Z); }
          else { a = new T.Vector3(-1.0, Y0, Z); b = new T.Vector3(-1.0, Y0 + qLen, Z); }
          if (Q > 0) span(heatArrow, a, b); else span(heatArrow, b, a);
        } else heatArrow.visible = false;
        if (on && Math.abs(W) >= 1) {
          const a = new T.Vector3(1.2, face, Z), b = new T.Vector3(1.2, face + wLen, Z);
          if (W > 0) span(workArrow, a, b); else span(workArrow, b, a);
        } else workArrow.visible = false;
        const atHeat = heatArrow.visible ? (k === 'T' ? new T.Vector3(-R - 0.05 - qLen / 2, Y0 + Math.min(h / 2, 1.2), Z) : new T.Vector3(-1.0, Y0 + qLen / 2, Z)) : null;
        name(L.heat, heatArrow.visible, atHeat || new T.Vector3(), `${Q > 0 ? '기체가 받은 열' : '기체가 내보낸 열'} ${grouped(Math.abs(Q), 0)} J`);
        if (heatArrow.visible) beside(L.heat, -1);
        name(L.work, workArrow.visible, new T.Vector3(1.2, face + wLen / 2, Z), `${W > 0 ? '기체가 한 일' : '기체가 받은 일'} ${grouped(Math.abs(W), 0)} J`);
        if (workArrow.visible) beside(L.work, 1);
      }
      // a start: a new part of the path begins (its area is shaded until the next start)
      function begin() {
        const on = seg && seg.aim === aim && Math.abs(V - aim) > 1e-6;   // (stopped on the way to the same volume and gone on with: no new start)
        seg = { V, P: P(), T: temp, Q, W, aim, guessed: on ? seg.guessed : Boolean(ctx.values.guess) }; segAt = path.length - 1;   // (guessed: a guess had been made at this start)
      }
      // a stop: the part's row in the record table. Not when the arrangement is changed (a setting, the scene, the mode,
      // 처음으로): those start again in the same turn, which gives a new seg, and the row is dropped.
      function stopped() {
        const one = seg; if (!one || one.logged) return;
        queueMicrotask(() => {
          if (seg !== one || one.logged) return;
          const dT = temp - one.T, q = Q - one.Q, w = W - one.W;
          if (Math.abs(V - one.V) < 0.05 && Math.abs(dT) < 0.05 && Math.abs(q) < 0.5) return;
          if ((kind() === 'T' || kind() === 'A') && Math.abs(V - one.V) < 0.05) return;   // (the piston only touched: the aim is rounded to 0.1 L — the user, 2026-12-08)
          one.logged = true;
          if (kind() === 'A' && V > one.V + 0.05 && one.guessed && ctx.values.guess && !answered) { answered = true; ctx.set('guess', ctx.values.guess); }   // (the answer of the prediction: its option is written anew)
          const g1 = gamma(), p = P();
          ctx.tables.procLog?.add([ctx.advanced ? `${PROC_SHORT[kind()]}<br><small>${gas().short}</small>` : PROC_SHORT[kind()], `${fix(one.V, 1)} → ${fix(V, 1)}`, signed(dT, 1), signed(q, 0), signed(w, 0), signed(q - w, 0), Math.abs(dT) < 0.05 ? '—' : fix((q - w) / dT, 2)]);
          if (ctx.advanced && kind() === 'A') ctx.tables.adiaLog?.add([gas().short, `${fix(one.V, 1)} → ${fix(V, 1)}`,
            comma(one.P * one.V ** g1), comma(p * V ** g1), signed((one.P * one.V - p * V) / (g1 - 1), 0), signed(w, 0)]);
        });
      }
      return {
        g, labels: allLabels, toStart, advance, draw, tick, begin, stopped,
        moving: () => true,
        setAim(x) { aim = Math.min(V_MAX, Math.max(V_MIN, x)); note = ''; ctx.setPlaying(true); },
        get V() { return V; },
        putIn() { if (plate) return; plate = 'hot'; used = true; plates[0].userData.x = SLOT; note = ''; },
        idle: () => !plate,
        handles: () => [pistonGrab, ...plates],
        grip(found) {
          let o = found.object; while (o && !(o.userData && o.userData.kind) && o !== pistonGrab) o = o.parent;
          const k = kind();
          if (found.object === pistonGrab) return k === 'T' || k === 'A' ? { kind: 'piston' } : null;
          if (o && o.userData.kind && (k === 'P' || k === 'V')) return { kind: 'plate', plate: o };
          return null;
        },
        drag(grip, ray) {
          if (grip.kind === 'piston') {
            const s = along(ray, new T.Vector3(0, 0, 0), UPV); if (s === null) return;
            if (grip.off === undefined) { grip.off = s - (Y0 + V * PER_L); dragging = true; }
            const want = Math.round((s - grip.off - Y0) / PER_L * 10) / 10;
            aim = Math.min(V_MAX, Math.max(V_MIN, want)); note = ''; ctx.setPlaying(true); moved = true; return;
          }
          const ud = grip.plate.userData, s = along(ray, new T.Vector3(0, 0.12, 0), XV); if (s === null) return;
          if (grip.off === undefined) { grip.off = s - ud.x; if (plate === ud.kind) { plate = null; ctx.setPlaying(false); } }
          // (the other plate is in the way: this one stops beside it)
          const other = plates.find((p) => p !== grip.plate), lo = ud.park < 0 ? -PARK - 0.5 : other.userData.x + 2.1, hi = ud.park < 0 ? other.userData.x - 2.1 : PARK + 0.5;
          ud.x = Math.min(hi, Math.max(lo, s - grip.off)); moved = true;
        },
        drop(grip) {
          if (grip.kind === 'piston') { dragging = false; moved = true; return; }
          if (grip.off === undefined) return;   // (pressed and let go without moving: nothing)
          const ud = grip.plate.userData;
          if (Math.abs(ud.x - SLOT) < 1.1) { ud.x = SLOT; plate = ud.kind; used = true; note = ''; ctx.setPlaying(true); } else ud.x = ud.park;
          moved = true;
        },
        frame() {
          if (tall()) { const r = Math.max(12, 3.9 / across(), 4.1 / upward()); view.look({ target: [0, 3.4 - 0.28 * r * upward(), 0], r, theta: 0, phi: 1.35 }); return; }
          wideLook(2.5, Math.max(12, 4.6 / across(), 6.4 / upward()), 1.33);   // (the band between the bars: the base to five weights at 50 L)
        },
        canGo: () => !(kind() === 'T' || kind() === 'A') || dragging || Math.abs(aim - V) > 1e-9,   // (the piston moved by hand: nothing to play without an aim)
        state: () => ({ V, T: temp, P: P(), Q, W, dU: CV() * (temp - T_START), gamma: gamma(), plate, seg }),
      };
    })();

    // ---------- which scene is on ----------
    const all = [fire, proc];
    const active = () => (isProc(ctx.values) ? proc : fire);
    function showOnly() {
      const on = active();
      for (const one of all) { one.g.visible = one === on; if (one !== on) for (const o of one.labels) o.l.show(false); }
      ctx.key([]);
      on.frame(); moved = true;
    }
    let tallWas = tall();
    view.onUpdate(() => { if (tall() === tallWas) return false; tallWas = tall(); active().frame(); moved = true; return true; });
    view.onUpdate(() => layOut(active().labels));
    // (isothermal, adiabatic: the play button is put out while the piston has no aim to go to — the user, 2026-12-08)
    let playable = true;
    view.onUpdate(() => { const on = active() !== proc || proc.canGo(); if (on !== playable) { playable = on; ctx.setPlayable(on); } return false; });

    // dragging (no variable is set by a drag here, so there is no lock to follow)
    let grab = null;
    view.setTool({
      pick(r) { const on = active(); const found = hitOf(r, on.handles()); return found ? on.grip(found) : null; },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip) { grab = grip; return true; },
      move(r) { if (grab) active().drag(grab, r); },
      end() { const held = grab; grab = null; if (held) active().drop(held); moved = true; },
    });

    // (the frame turns off the toggles of a scene put away: set again as the student last left them when it comes back)
    const shownNow = (id) => { const v = ctx.values; return { lens: isFire(v), fireArrows: isFire(v), hue: isProc(v), flash: isProc(v), procArrows: isProc(v) }[id]; };
    const pref = { lens: true, fireArrows: true, hue: true, flash: true, procArrows: true };
    function showAgain() { for (const id of Object.keys(pref)) if (shownNow(id) && !!ctx.values[id] !== pref[id]) ctx.set(id, pref[id]); }
    const halt = () => ctx.setPlaying(false);
    // (a choice pressed again sends the same value: nothing is done; was: the values as last seen)
    const was = { ...ctx.values };
    ctx.on('change', (id) => {
      moved = true;
      if (ctx.values[id] === was[id]) return;
      was[id] = ctx.values[id];
      if (id in pref && shownNow(id)) pref[id] = !!ctx.values[id];
      if (id === 'scene') { halt(); showOnly(); active().toStart(); showAgain(); return; }
      if (id === 'proc' || id === 'tinder' || id === 'weights' || id === 'gas') { halt(); active().toStart(); showAgain(); }
    });
    ctx.on('tick', (t, dt) => { if (dt) active().advance(dt); });
    ctx.on('play', (on) => {
      if (!on) { if (active() === proc) proc.stopped(); return; }
      if (active() === fire) fire.play();
      if (active() === proc) { proc.begin(); if (byPlate(ctx.values) && proc.idle()) proc.putIn(); }
    });
    ctx.on('action', (id) => {
      if (id === 'reset') { ctx.setPlaying(false); active().toStart(); }
      if (id === 'expand' && active() === proc) proc.setAim(proc.V * 2);
      if (id === 'squeeze' && active() === proc) proc.setAim(proc.V / 2);
    });
    ctx.on('view', () => { moved = true; });
    // basic ↔ advanced: started again; 수업 ↔ 탐구 changes nothing here
    let advWas = ctx.advanced;
    ctx.on('mode', () => { moved = true; Object.assign(was, ctx.values); if (ctx.advanced === advWas) return; advWas = ctx.advanced; halt(); active().toStart(); showAgain(); });

    for (const one of all) one.toStart();
    ctx.seek(0);
    let framed = false, lastNow = performance.now();
    return {
      state: () => ({ fire: fire.state(), proc: proc.state() }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
        if (!framed) { framed = true; showOnly(); }
        const on = active();
        if (on === proc) proc.tick(dt);
        if (cameraMoved()) moved = true;   // (the lists put at a place on the screen follow a glide to a fixed view)
        if (!moved && !(on.moving && on.moving())) return false;
        moved = false;
        on.draw(); layOut(on.labels);
        return true;
      },
    };
  },
};
