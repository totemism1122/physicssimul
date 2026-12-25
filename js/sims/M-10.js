// M-10 Heat engines in our life (3D). Two scenes (2026-12-10, the user's choice):
//
// Scene 1, the model engine (the textbook's activity, page 78): a low-temperature-difference Stirling engine set on a mug
// of hot water (or water at the room's temperature; ice water in the advanced mode). Given a turn by hand it keeps
// turning while the water is much warmer than the air; the water cools and the wheel slows and stops. The wheel's speed
// is a rough model (the user's choice: written as 빠르게/느리게/멈춤, no graph of it); the heat in and out drawn about
// equal, the work very thin (a real model turns less than 1 % of the heat into work). A cut-away (drawn large) shows the
// displacer moving the air between the hot and the cool plate, 90° ahead of the power piston.
//
// Scene 2, cycles (pages 78–79, figures II-25 to II-27; P-07's question, 2026-11-22: why the cold reservoir is needed):
// M-09's cylinder (1 mol of a monatomic ideal gas, 1,000 cm², 1 L is 1 cm, 6 to 50 L), moved between three places on
// the bench: the hot reservoir, an insulating pad, the cold reservoir (the user's choice, 2026-12-10: a thought experiment,
// the usual picture of the Carnot cycle in university textbooks; it replaced reservoirs slid under a standing cylinder).
//   on a reservoir, the gas at its temperature, the piston dragged — isothermal (Q = W = N k T ln (V₂/V₁));
//   on the pad (or moving), the piston dragged — adiabatic (P V^γ the same, Q = 0, W = −ΔU);
//   put on a reservoir at another temperature — isochoric (the piston locked until the gas has its temperature).
// The state back at the start (the same volume, on the hot reservoir, its temperature) closes a cycle: W = Q₁ − Q₂.
// The auto cycles go round until paused.
// Cycles chosen (the user's choice): by hand / back while hot (④: the net work 0) / the Stirling engine / the Carnot engine.
//
// The balls, the cylinder and the pressure–volume drawing are copied from M-09 (the user's choice,
// 2026-12-10: copied, M-09 left as it is). Here the heat goes in and out through the floor only.

import { createStage, TAU, GOLD, INK, fix, comma, niceUp, heatRGB, axes, line, dot, readDot, ticks } from '../frame/stage.js';

const RED = '#e0705a', COOL = '#6fa8e8', GREY = 'rgba(243, 238, 223, 0.55)', LOOP = 'rgba(127, 208, 138, 0.38)', LOOP_PAST = 'rgba(127, 208, 138, 0.18)';
const grouped = (x, d = 0) => fix(Math.abs(x) < 0.5 * 10 ** -d ? 0 : x, d).replace(/^([−-]?)(\d+)/, (m, s, n) => s + n.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
const signed = (x, d = 0) => (x > 0.5 * 10 ** -d ? '+' : '') + grouped(x, d);

// ---------- scene 1: the model engine ----------
const ROOM = 20;                 // ℃: the air
const WATERS = { hot: { name: '뜨거운 물', t: 80 }, room: { name: '실온의 물', t: 20 }, ice: { name: '얼음물', t: 0 } };
const FAST = 60;                 // the water cools (or warms) 60 times faster on the screen than in the room (a hot mug: about 1 min 15 s)
const TAU_WATER = 1800;          // s (real): how fast the mug comes to the air's temperature (a rough value)
// ice water: 250 g of water (C = 1,045 J/K) with 50 g of ice (334 J/g): it stays at 0 ℃ until the ice has melted —
// heat comes in at C ÷ τ × (20 − 0) ≈ 11.6 W, so about 24 min (real), 24 s on the screen
const C_MUG = 1045, ICE_J = 50 * 334;
// the wheel (a rough model, rad/s²): the engine's turning effort grows with the temperature difference and is there only
// while it turns (no cycle at rest); friction, a steady part and a part growing with the speed. About 8.5 ℃ is needed to
// keep it turning (a hot mug stops it at about 27 ℃, 64 s on the screen); 60 ℃ turns it about 2.5 times a second.
const PUSH = 0.143, RUB = 0.714, DRAG = 0.5, OMEGA0 = 1.0, FLICK_MAX = 12;

// ---------- scene 2: cycles ----------
const K_B = 1.38e-23, N_MOL = 6.02e23, NK = N_MOL * K_B;   // 1 mol: N k = 8.31 J/K, and kPa × L = J
const CV = 1.5 * NK, G1 = 2 / 3;                            // monatomic: C_V = 3/2 N k, γ − 1 = 2/3
const V_MIN = 6, V_MAX = 50, V_START = 10, V_FAR = 30;     // L
const T_TOP = 1000;                                         // K: an adiabatic squeeze stops here (a stretch reaches 60.8 K at the least)
const SPEED = 3;                                            // L/s: the piston follows the hand slowly
const TAU_EQ = 0.7;                                         // s (screen): the gas coming to a reservoir's temperature
const CYCLES = { hand: '직접 해 보기', back: '뜨거운 채로 되돌리기', stirling: '스털링 엔진', carnot: '카르노 기관' };

const isModel = (v) => v.scene === 'model';
const isCycle = (v) => v.scene === 'cycle';
const cycleOf = (v) => (CYCLES[v.cycle] ? v.cycle : 'hand');
const hotT = (v) => v.hot;
const coldT = (v, adv) => (adv ? v.cold : 300);
const waterOf = (v, adv) => (v.water === 'ice' && !adv ? WATERS.hot : WATERS[v.water] || WATERS.hot);

export default {
  premise: (v, adv) => {
    if (isModel(v)) return `공기의 온도는 ${ROOM} ℃로 일정합니다. 물이 식는 것은 실제보다 ${FAST}배 빠르게 보이며, 바퀴의 빠르기는 대략의 모형입니다. 속 보기는 단면을 크게 그린 것입니다`;
    return '과정을 하나씩 보는 사고 실험입니다. 이상 기체 1 mol(단원자 분자)이며, 피스톤의 무게와 마찰은 무시합니다. 열원의 온도는 일정하고, 열은 실린더 바닥으로만 드나듭니다(단열 받침 위나 옮기는 동안에는 드나들지 않음). 열원 위에서 피스톤을 천천히 움직이면 기체의 온도가 열원과 같게 유지됩니다. 공 하나는 분자 6.02 × 10²¹ 개이며, 크고 느리게 그렸습니다';
  },
  clock: (t, v) => {
    if (!isModel(v)) return `${t.toFixed(1)} s`;
    const s = Math.floor(t * FAST); return `${Math.floor(s / 60)}분 ${String(s % 60).padStart(2, '0')}초`;
  },
  fixedViews: ['front', 'left', 'right', 'top'],
  // this cycle's books and the last closed cycle's: Q₁ = W + Q₂ + ΔU (ΔU = 0 once closed)
  charts: {
    cycle: { names: ['Q₁', 'W', 'Q₂', 'ΔU'], colors: [RED, GOLD, COOL, '#c9a0dc'], groups: ['이번 순환 (kJ)', '지난 순환 (kJ)'], signed: true, range: 2000, read: (e) => grouped(e / 1000, 1) },
  },
  camera: { target: [0, 1.4, 0], r: 8, theta: 0, phi: 1.25, rMax: 40 },
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'model', options: [{ id: 'model', label: '열기관 모형' }, { id: 'cycle', label: '순환 과정' }] },
      { id: 'water', label: '컵에 담은 물', kind: 'choice', value: 'hot', when: isModel, options: [{ id: 'hot', label: `뜨거운 물 (${WATERS.hot.t} ℃)` }, { id: 'room', label: `실온의 물 (${WATERS.room.t} ℃)` }, { id: 'ice', label: `얼음물 (${WATERS.ice.t} ℃)`, advanced: true }] },
      { id: 'cycle', label: '순환', kind: 'choice', value: 'hand', when: isCycle, options: Object.entries(CYCLES).map(([id, label]) => ({ id, label })) },
      { id: 'hot', label: '고열원의 온도 T₁', kind: 'slider', min: 400, max: 800, step: 100, value: 600, unit: ' K', when: isCycle },
      { id: 'cold', label: '저열원의 온도 T₂', kind: 'slider', min: 250, max: 350, step: 50, value: 300, unit: ' K', advanced: true, when: isCycle },
    ],
    graph: [
      { id: 'gWater', label: '물의 온도–시간', kind: 'graph', picture: 'water', when: isModel },
      { id: 'gPV', label: '압력–부피', kind: 'graph', picture: 'pv', tall: true, when: isCycle },
      { id: 'gBars', label: '에너지 막대', kind: 'graph', bars: 'cycle', tall: true, when: isCycle },
      { id: 'gEff', label: '열효율–고열원 온도', kind: 'graph', picture: 'eff', tall: true, advanced: true, when: isCycle },
      { id: 'gFormula', label: '식', kind: 'graph', picture: 'formula', tall: true, advanced: true, when: isCycle },
    ],
    time: [
      { id: 'reset', label: '처음으로', kind: 'action' },
    ],
    layers: [
      { id: 'inside', label: '속 보기', kind: 'toggle', value: true, when: isModel },
      { id: 'modelArrows', label: '일과 열 화살표', kind: 'toggle', value: true, when: isModel },
      { id: 'cycleArrows', label: '일과 열 화살표', kind: 'toggle', value: true, when: isCycle },
      { id: 'hue', label: '공의 색으로 온도 보기', kind: 'toggle', value: true, when: isCycle },
      { id: 'flash', label: '부딪혀 빨라지거나 느려질 때 표시', kind: 'toggle', value: true, when: isCycle },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      { id: 'modelThink', label: '생각해 볼 것', kind: 'note', when: isModel,
        text: '① 바퀴가 계속 도는 데 필요한 에너지는 어디에서 왔을까요?<br>② 열은 어디에서 어디로 이동했을까요? 실온의 물에 올리면 어떻게 될까요?<br>③ 속 보기: 디스플레이서가 공기를 아래판(물 쪽)과 윗판(공기 쪽)으로 번갈아 보내, 공기가 데워져 팽창하고 식어 수축하기를 되풀이합니다. 순환 과정 장면의 스털링 엔진과 비슷합니다.' },
      { id: 'handTry', label: '해 볼 것', kind: 'note', when: (v) => isCycle(v) && cycleOf(v) === 'hand',
        text: '① 고열원 위에서 피스톤을 끌어 올려 보세요. 기체가 받은 열과 한 일을 비교해 보세요.<br>② 그대로 피스톤을 눌러 처음 부피로 되돌려 보세요. 알짜 일은 얼마일까요?<br>③ 이번에는 끌어 올린 뒤 실린더를 저열원으로 옮겨 식히고, 피스톤을 눌러 되돌린 뒤 고열원으로 옮겨 보세요. 누르는 데 드는 일과 알짜 일은 어떻게 달라질까요?<br>④ 단열 받침을 써서 카르노 기관의 순환을 직접 만들어 보세요.' },
      { id: 'cycleLog', label: '순환 기록 표', kind: 'table', rows: 8, wide: true, when: isCycle,
        text: '순환이 처음 상태로 돌아와 닫힐 때마다 한 줄씩 적힙니다(같은 설정으로 되풀이한 자동 순환은 처음 한 번만). Q₁은 기체가 고열원에서 받은 열, Q₂는 기체가 저열원으로 내보낸 열, W는 기체가 한 알짜 일입니다.',
        columns: [{ label: '순환' }, { label: 'T₁', unit: 'K' }, { label: 'Q₁', unit: 'J', result: true }, { label: 'Q₂', unit: 'J', result: true }, { label: 'W', unit: 'J', result: true },
          { label: '열효율<br>W ÷ Q₁', unit: '%', result: true }, { label: '1 − T₂/T₁', unit: '%', result: true }] },
      { id: 'stepLog', label: '과정 기록 표', kind: 'table', rows: 8, wide: true, when: isCycle,
        text: '피스톤이 멈추거나, 실린더를 옮기거나, 기체의 온도가 열원과 같아질 때마다 한 줄씩 적힙니다(같은 설정으로 되풀이한 자동 순환은 처음 한 번만). 받은 열은 열원이 기체에 준 열(기체가 내보내면 −), 한 일은 기체가 피스톤을 밀어 한 일(기체가 일을 받으면 −)입니다.',
        columns: [{ label: '과정' }, { label: '부피', unit: 'L' }, { label: '온도', unit: 'K', result: true }, { label: '받은<br>열 Q', unit: 'J', result: true }, { label: '한<br>일 W', unit: 'J', result: true }] },
      { id: 'cycleThink', label: '생각해 볼 것', kind: 'note', when: isCycle,
        text: '이 장면은 과정을 하나씩 떼어 보는 사고 실험이며, 실제 열기관은 실린더를 옮기지 않습니다. 실제 기관은 어디에서 열을 받고 어디로 내보낼까요?<br>① 스털링 엔진: 디스플레이서가 기체를 뜨거운 쪽과 차가운 쪽으로 번갈아 옮깁니다(열기관 모형 장면의 속 보기).<br>② 가솔린 엔진: 연료가 실린더 안에서 타며 열을 내고, 뜨거운 배기가스를 내보낸 뒤 새 공기를 들여 다시 시작합니다.<br>③ 화력 발전소: 연료를 태워 물을 끓일 때 열을 받고, 냉각수로 열을 내보냅니다.<br>저열원은 보통 주변 환경(공기, 강물, 바닷물)입니다.<br>카르노 기관은 최대 효율로 작동하는 이상적인 열기관입니다. 현재 자동차 엔진의 열효율은 최대 40 % 정도입니다.' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('열기관과 열효율', 60, 96);
    // (the subscripts drawn small and low, as on the other boards: Georgia has no ₁ ₂)
    const write = (parts, y) => { let x = 120; parts.forEach((t, i) => { g.font = i % 2 ? 'italic 31px Georgia, serif' : 'italic 54px Georgia, serif'; g.fillText(t, x, i % 2 ? y + 13 : y); x += g.measureText(t).width; }); };
    write(['W = Q', '1', ' − Q', '2'], 220); write(['e = W / Q', '1', ' = 1 − Q', '2', ' / Q', '1'], 320);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;   // (the whole bench is needed)
    let moved = true;
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, squat, across, upward, labelOf, name, beside, pin, overPremise, layOut, along, hitOf, wideLook, screenBox, cameraMoved } = S;
    const steel = mat(0x9aa0a8, { roughness: 0.5, metalness: 0.4 }), dark = mat(0x2c2a28);
    const glass = new T.MeshStandardMaterial({ color: 0xd6e8ef, transparent: true, opacity: 0.2, roughness: 0.15, depthWrite: false });
    const openCyl = (r, h, n = 40) => new T.CylinderGeometry(r, r, h, n, 1, true);
    const UPV = new T.Vector3(0, 1, 0), XV = new T.Vector3(1, 0, 0);
    const invisible = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
    const fixedView = (...dirs) => ctx.view.kind === 'fixed' && dirs.includes(ctx.view.dir);
    const tmp = new T.Matrix4(), hue = new T.Color();
    let playingNow = false; ctx.on('play', (on) => { playingNow = on; });
    // a rod from a to b
    const rodBetween = (o, a, b) => { const d = b.clone().sub(a), n = d.length(); o.position.copy(a).addScaledVector(d, 0.5); o.scale.set(1, Math.max(1e-3, n), 1); o.quaternion.setFromUnitVectors(UPV, d.divideScalar(n || 1)); };

    // ================= scene 1: the model engine =================
    const model = (() => {
      const g = new T.Group(); world.add(g);
      const CUP_X = 0, CUP_H = 1.0, CUP_R = 0.45, PARK_X = -1.7;
      // the mug: white, a handle at the back, the water's surface tinted by its temperature
      const ceramic = mat(0xf4f1ea, { roughness: 0.6 });
      const mug = new T.Group(); g.add(mug); mug.position.x = CUP_X;
      add(mug, openCyl(CUP_R, CUP_H, 40), ceramic, 0, CUP_H / 2, 0);
      add(mug, new T.CylinderGeometry(CUP_R - 0.04, CUP_R - 0.04, CUP_H - 0.06, 40, 1, true), mat(0xe9e4da, { side: T.BackSide }), 0, CUP_H / 2 + 0.03, 0, false);
      add(mug, cyl(CUP_R, CUP_R, 0.06, 40), ceramic, 0, 0.03, 0);
      const rim = new T.RingGeometry(CUP_R - 0.04, CUP_R, 40); rim.rotateX(-Math.PI / 2); add(mug, rim, ceramic, 0, CUP_H, 0, false);
      const handle = add(mug, new T.TorusGeometry(0.24, 0.05, 10, 24, Math.PI), ceramic, 0, CUP_H / 2, -CUP_R - 0.02); handle.rotation.set(0, Math.PI / 2, -Math.PI / 2);
      const waterM = new T.MeshStandardMaterial({ color: 0x7fb6e0, roughness: 0.3, transparent: true, opacity: 0.85 });
      add(mug, cyl(CUP_R - 0.045, CUP_R - 0.045, 0.02, 40), waterM, 0, CUP_H - 0.13, 0, false);
      const ice = new T.Group(); mug.add(ice);
      for (const [x, z, a] of [[0.12, 0.05, 0.3], [-0.1, 0.12, 1.1], [0.02, -0.14, 2.0]]) { const c = add(ice, box(0.13, 0.1, 0.13), new T.MeshStandardMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.8, roughness: 0.2 }), x, CUP_H - 0.12, z, false); c.rotation.y = a; }
      // the thermometer: a probe in the water, its reading on a box behind the mug
      const thermo = screenBox(g, 0.8, 0.5, CUP_X + 1.25, 0.55, -1.0);
      add(g, cyl(0.035, 0.045, 0.24, 10), dark, CUP_X + 1.25, 0.12, -1.0);
      const wire = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(CUP_X + 1.25, 0.3, -0.95), new T.Vector3(CUP_X + 0.9, 0.05, -0.6), new T.Vector3(CUP_X + 0.3, CUP_H + 0.02, -0.3), new T.Vector3(CUP_X + 0.25, CUP_H - 0.5, -0.25)]), new T.LineBasicMaterial({ color: 0x2c2a28 }));
      g.add(wire);

      // the engine (its origin: the middle of the bottom plate's underside). Plates of aluminium 13 cm across, 2 cm apart,
      // a clear wall; the displacer (foam) between them; the power cylinder on the top plate; the crankshaft on two posts,
      // its axis front to back, the flywheel at the front.
      const engine = new T.Group(); g.add(engine);
      const alu = mat(0xb9bec4, { roughness: 0.45, metalness: 0.5 }), brass = mat(0xc9a45a, { roughness: 0.4, metalness: 0.5 });
      const PR = 0.65, GAP = 0.2, PT = 0.03, TOP_Y = PT + GAP;     // plate radius, gap, plate thickness; the top plate's underside
      const SHAFT_Y = TOP_Y + PT + 0.78, WHEEL_Z = 0.5, WR = 0.42;
      add(engine, cyl(PR, PR, PT, 48), alu, 0, PT / 2, 0);
      add(engine, cyl(PR, PR, PT, 48), alu, 0, TOP_Y + PT / 2, 0);
      add(engine, openCyl(PR - 0.03, GAP, 48), new T.MeshStandardMaterial({ color: 0xe4f3f6, transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false }), 0, PT + GAP / 2, 0, false, false);
      const displacer = add(engine, cyl(PR - 0.08, PR - 0.08, 0.08, 40), mat(0xe8e2d0), 0, PT + GAP / 2, 0, false);
      const D_STROKE = 0.04;   // the displacer goes up and down this much from the middle (the gap less its thickness, halved)
      const PC_Z = 0.27, PC_R = 0.09, PC_H = 0.24;
      add(engine, openCyl(PC_R, PC_H, 24), brass, 0, TOP_Y + PT + PC_H / 2, PC_Z);
      const powerPiston = add(engine, cyl(PC_R - 0.01, PC_R - 0.01, 0.05, 20), dark, 0, 0, PC_Z, false);
      const P_STROKE = 0.06;
      for (const z of [-0.3, 0.4]) add(engine, box(0.05, SHAFT_Y - TOP_Y - PT + 0.04, 0.05), alu, 0.16, (TOP_Y + PT + SHAFT_Y + 0.04) / 2, z);
      for (const z of [-0.3, 0.4]) add(engine, box(0.05, SHAFT_Y - TOP_Y - PT + 0.04, 0.05), alu, -0.16, (TOP_Y + PT + SHAFT_Y + 0.04) / 2, z);
      for (const z of [-0.3, 0.4]) add(engine, box(0.37, 0.05, 0.05), alu, 0, SHAFT_Y, z);
      const shaft = add(engine, cyl(0.015, 0.015, WHEEL_Z + 0.35, 10), steel, 0, SHAFT_Y, (WHEEL_Z - 0.35) / 2, false); shaft.rotation.x = Math.PI / 2;
      const rodGeo = cyl(0.008, 0.008, 1, 8);
      const dRod = add(engine, rodGeo, steel, 0, 0, 0, false), pRod = add(engine, rodGeo, steel, 0, 0, PC_Z, false);
      const dCrank = add(engine, box(0.02, 0.02, 0.02), steel, 0, 0, 0, false), pCrank = add(engine, box(0.025, 0.025, 0.025), steel, 0, 0, PC_Z, false);
      // the flywheel (turns about the axis front to back; θ increases clockwise seen from the front)
      const wheel = new T.Group(); engine.add(wheel); wheel.position.set(0, SHAFT_Y, WHEEL_Z);
      add(wheel, new T.TorusGeometry(WR, 0.035, 10, 48), brass, 0, 0, 0);
      for (let k = 0; k < 4; k++) { const sp = add(wheel, box(0.03, WR * 2, 0.02), brass, 0, 0, 0, false); sp.rotation.z = k * Math.PI / 4; }
      add(wheel, cyl(0.05, 0.05, 0.06, 16), brass, 0, 0, 0).rotation.x = Math.PI / 2;
      add(wheel, new T.SphereGeometry(0.04, 12, 8), mat(0xc0392b), 0, WR - 0.02, 0.03, false);
      const wheelGrab = add(wheel, cyl(WR + 0.1, WR + 0.1, 0.2, 24), invisible, 0, 0, 0, false, false); wheelGrab.rotation.x = Math.PI / 2;
      const bodyGrab = add(engine, cyl(PR + 0.05, PR + 0.05, TOP_Y + PT + 0.2, 24), invisible, 0, (TOP_Y + PT) / 2, 0, false, false);

      // the arrows (the user's choice, 2026-12-10): heat in at the bottom plate and out at the top plate about the same,
      // their length growing with the temperature difference; the work turning the wheel very thin
      const PER_C = 0.012;
      const inArrow = kit.arrow(0xf08a5a, 0.04), outArrow = kit.arrow(0xf08a5a, 0.04), workArrow = kit.arrow(0xe3c26b, 0.008);
      g.add(inArrow, outArrow, workArrow);

      // the cut-away, drawn large on a disc that faces the camera, with a line to the engine
      // (beside the mug on a wide screen; above it on a tall one, where the width is short)
      const LW = 1.5, LH = 1.15, LENS = new T.Vector3();
      const lensAt = () => (tall() ? LENS.set(0.3, 4.0, 0) : LENS.set(CUP_X + 2.35, 1.75, 0.4));
      const lens = new T.Group(); g.add(lens);
      const face = new T.Group(); lens.add(face);
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 392;
      const lensTex = new T.CanvasTexture(cv); lensTex.colorSpace = T.SRGBColorSpace;
      add(face, kit.roundedBox(LW + 0.1, LH + 0.1, 0.04, 0.05), dark, 0, 0, -0.03, false);
      add(face, new T.PlaneGeometry(LW, LH), new T.MeshBasicMaterial({ map: lensTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0, 0.05, false);   // (clear of the frame's bevel)
      const pointer = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: 0x2c2a28 })); g.add(pointer);

      const L = { list: labelOf(true, 0), engine: labelOf(false, 0.12), wheel: labelOf(false, 0.1), cup: labelOf(false, 0), lens: labelOf(false, 0.08), inn: labelOf(false, 0), out: labelOf(false, 0), work: labelOf(false, 0) };
      L.list.keep = true;

      // the state: where the engine is, the water's temperature (℃), the wheel's angle and speed (rad, rad/s)
      let byHand = false, onCup = false, engX = PARK_X, carrying = false, water = WATERS.hot.t, theta = 0, omega = 0, holdWheel = null, iceLeft = 0;
      const pts = [];   // the water's temperature: [real s, ℃, turning]
      let clockS = 0;   // (real seconds of the water)
      const wNow = () => waterOf(ctx.values, ctx.advanced);
      const diff = () => (onCup ? water - ROOM : 0);   // the bottom plate at the water's temperature, the top at the air's
      function toStart() {
        water = wNow().t; theta = 0; omega = 0; clockS = 0; holdWheel = null; carrying = false; onCup = false; engX = PARK_X;
        iceLeft = ctx.values.water === 'ice' && ctx.advanced ? ICE_J : 0;
        pts.length = 0; pts.push([0, water, false]);
        ctx.seek(0); moved = true;
      }
      // the wheel: turning effort (only while it turns) less friction
      function stepWheel(dt) {
        const n = 10, h = dt / n;
        for (let i = 0; i < n; i++) {
          const push = PUSH * diff() * Math.min(1, Math.abs(omega) / OMEGA0);
          let acc = push - DRAG * omega;
          if (Math.abs(omega) > 1e-6) acc -= RUB * Math.sign(omega);
          const next = omega + acc * h;
          omega = Math.abs(omega) > 1e-6 && Math.sign(next) !== Math.sign(omega) ? 0 : next;   // (friction stops it; it does not turn it back)
          if (Math.abs(omega) < 0.05 && Math.abs(push) < RUB) omega = 0;
          theta += omega * h;
        }
      }
      function advance(dt) {
        const dReal = dt * FAST;
        if (iceLeft > 0) { iceLeft -= C_MUG / TAU_WATER * (ROOM - water) * dReal; if (iceLeft < 0) iceLeft = 0; }   // (the heat coming in melts ice)
        else water = ROOM + (water - ROOM) * Math.exp(-dReal / TAU_WATER);
        clockS += dReal;
        if (!holdWheel) stepWheel(dt);
        const last = pts[pts.length - 1], turning = Math.abs(omega) > 0.3;
        if (clockS - last[0] > 5 || turning !== last[2]) { pts.push([clockS, water, turning]); if (pts.length > 2000) pts.splice(1, 1); }
        // nothing left to happen: the water at the air's temperature and the wheel still
        if (Math.abs(water - ROOM) < 0.5 && !iceLeft && omega === 0 && !holdWheel) ctx.setPlaying(false);
        moved = true;
      }
      // the graph: the water's temperature against real minutes, gold where the wheel turns
      ctx.pictures.water = {
        key: () => `${pts.length}:${Math.round(water * 10)}:${ctx.values.water}`,
        paint(gr, w, h, size) {
          const most = Math.max(10, clockS / 60 * 1.05, ...pts.map((p) => p[0] / 60)), xMax = niceUp(most);
          const a = axes(gr, w, h, size, { x0: 0, x1: xMax, y0: 0, y1: 100, xTicks: ticks(0, xMax, 4), yTicks: [0, 20, 40, 60, 80, 100], xName: '시간 (분, 실제)', yName: '물의 온도 (℃)' });
          line(gr, [[0, ROOM], [xMax, ROOM]], a.px, a.py, 'rgba(111, 168, 232, 0.8)', 1.2, [size * 0.3, size * 0.3]);
          gr.fillStyle = COOL; gr.textAlign = 'left'; gr.fillText(`공기 ${ROOM} ℃`, a.left + size * 0.4, a.py(ROOM) - size * 0.4);
          const all = [...pts, [clockS, water, Math.abs(omega) > 0.3]].map(([s, c, on]) => [s / 60, c, on]);
          for (let k = 1; k < all.length; k++) line(gr, [all[k - 1], all[k]], a.px, a.py, all[k - 1][2] ? GOLD : 'rgba(243, 238, 223, 0.6)', all[k - 1][2] ? 2.6 : 1.4);
          gr.fillStyle = GOLD; gr.textAlign = 'left'; gr.fillText('굵은 금색: 바퀴가 도는 동안', a.left + size * 0.4, a.top + size * 0.2);
        },
      };

      // the cut-away: the gap between the plates, the displacer, the air (warm under the displacer's way down by the hot
      // plate, cool by the top plate), the power piston above. Drawn on the canvas each frame it changes.
      let drawn = '';
      function paintLens() {
        const yd = Math.cos(theta), yp = Math.sin(theta), d = diff(), key = `${yd.toFixed(3)}:${yp.toFixed(3)}:${Math.round(d)}`;
        if (key === drawn) return; drawn = key;
        const c = cv.getContext('2d'), W = cv.width, H = cv.height;
        c.fillStyle = '#1b2233'; c.fillRect(0, 0, W, H);
        const left = 40, right = 472, topY = 196, botY = 336, plate = 14, dh = 46, travel = (botY - topY - dh) / 2 - 4;
        // the air's colour: about the room's temperature a pale blue-grey; warmed toward orange, cooled toward blue
        const mixC = (k) => { const a = [0.66, 0.74, 0.8], b = k > 0 ? [0.94, 0.5, 0.3] : [0.3, 0.5, 0.88], f = Math.min(1, Math.abs(k)); return a.map((x, i) => x + (b[i] - x) * f); };
        const warm = mixC(d / 60), cool = mixC(0);
        const css = (rgb, a = 1) => `rgba(${rgb.map((x) => Math.round(x * 255)).join(',')},${a})`;
        // the air: under the displacer it takes the bottom plate's warmth, over it the top plate's
        const dTop = (topY + botY) / 2 - dh / 2 - yd * travel;
        c.fillStyle = css(cool, 0.8); c.fillRect(left, topY, right - left, dTop - topY);
        c.fillStyle = css(warm, 0.8); c.fillRect(left, dTop + dh, right - left, botY - dTop - dh);
        // the plates (the bottom one tinted by the water)
        c.fillStyle = css(mixC(d / 60)); c.fillRect(left - 16, botY, right - left + 32, plate);
        c.fillStyle = '#b9bec4'; c.fillRect(left - 16, topY - plate, right - left + 32, plate);
        // the displacer and its rod
        c.fillStyle = '#e8e2d0'; c.fillRect(left + 18, dTop, right - left - 36, dh);
        c.fillStyle = '#9aa0a8'; c.fillRect(W / 2 - 4, 20, 8, dTop - 20);
        // the power cylinder over a hole in the top plate, its piston
        const pcx = 330, pcw = 56, pcTop = 40, pistonY = 104 - yp * 30;
        c.strokeStyle = '#c9a45a'; c.lineWidth = 5;
        c.beginPath(); c.moveTo(pcx - pcw / 2, topY - plate); c.lineTo(pcx - pcw / 2, pcTop); c.moveTo(pcx + pcw / 2, topY - plate); c.lineTo(pcx + pcw / 2, pcTop); c.stroke();
        c.fillStyle = css(cool, 0.35); c.fillRect(pcx - pcw / 2 + 3, pistonY + 14, pcw - 6, topY - plate - pistonY - 14);
        c.fillStyle = '#1b2233'; c.fillRect(pcx - pcw / 2 + 6, topY - plate, pcw - 12, plate);
        c.fillStyle = '#2c2a28'; c.fillRect(pcx - pcw / 2 + 3, pistonY, pcw - 6, 14);
        c.fillStyle = '#9aa0a8'; c.fillRect(pcx - 3, 10, 6, pistonY - 10);
        // names
        c.font = '600 27px "Noto Serif KR", serif'; c.textAlign = 'left'; c.fillStyle = '#e8e4d8';
        c.fillText('윗판 (공기에 닿음)', left - 10, topY - plate - 12);
        c.fillText('아래판 (물에 닿음)', left - 10, botY + plate + 32);
        c.fillStyle = '#1b2233'; c.fillText('디스플레이서', left + 30, dTop + dh / 2 + 9); c.fillStyle = '#e8e4d8';
        c.fillText('동력 피스톤', pcx + pcw / 2 + 10, pistonY + 14);
        c.textAlign = 'left'; c.fillStyle = '#1b2233';   // (the air's name in the larger part of it; its colour tells how warm it is)
        if (botY - dTop - dh > dTop - topY) c.fillText('공기', right - 90, botY - 12); else c.fillText('공기', right - 90, topY + 32);
        lensTex.needsUpdate = true;
      }

      function draw() {
        const v = ctx.values, d = diff(), wt = wNow();
        engine.position.set(engX, carrying ? CUP_H + 0.15 : onCup ? CUP_H : 0, 0);
        wheel.rotation.z = -theta;
        // the crank pins: the power piston's at θ, the displacer's 90° ahead (θ + 90°); heights from the shaft
        const crankPin = (a, phase) => new T.Vector3(a * Math.cos(phase), SHAFT_Y + a * Math.sin(phase), 0);   // (not pin: that is the frame's, for the list of values)
        const pd = crankPin(D_STROKE, -(theta + Math.PI / 2) + Math.PI), pp = crankPin(P_STROKE, -theta + Math.PI);
        const yd = Math.cos(theta) * D_STROKE, yp = Math.sin(theta) * P_STROKE;
        displacer.position.y = PT + GAP / 2 + yd;
        powerPiston.position.y = TOP_Y + PT + PC_H / 2 + yp;
        dCrank.position.set(pd.x, pd.y, 0); pCrank.position.set(pp.x, pp.y, PC_Z);
        rodBetween(dRod, new T.Vector3(0, displacer.position.y + 0.04, 0), new T.Vector3(pd.x, pd.y, 0));
        rodBetween(pRod, new T.Vector3(0, powerPiston.position.y + 0.025, PC_Z), new T.Vector3(pp.x, pp.y, PC_Z));
        { const k = Math.max(-1, Math.min(1, (water - ROOM) / 60)), f = Math.abs(k), to = k > 0 ? [0.93, 0.62, 0.42] : [0.55, 0.72, 0.95]; waterM.color.setRGB(...[0.62, 0.78, 0.9].map((x, i) => x + (to[i] - x) * f)); } ice.visible = iceLeft > 0; ice.scale.setScalar(Math.cbrt(iceLeft / ICE_J));
        thermo.userData.write('온도계 (물)', `${fix(water, 1)} ℃`);
        // the arrows (on the cup only): heat into the engine at the hot side, out at the other; down for ice water
        const on = !!v.modelArrows && onCup && Math.abs(d) > 1, len = Math.abs(d) * PER_C, ex = engine.position.x, ey = engine.position.y;
        const warmBelow = d > 0;
        inArrow.visible = outArrow.visible = on;
        workArrow.visible = on && Math.abs(omega) > 0.3;
        if (on) {
          // bottom: water → bottom plate (up) or bottom plate → water (down); top: top plate → air (up) or air → top plate (down)
          const bx = ex - 0.25, by = ey - 0.05, tx = ex + 0.45, ty = ey + TOP_Y + PT + 0.02;
          inArrow.aim(UPV.clone().multiplyScalar(warmBelow ? 1 : -1)); inArrow.setLength(len);
          inArrow.position.set(bx, warmBelow ? by - len : by, 0.2);
          outArrow.aim(UPV.clone().multiplyScalar(warmBelow ? 1 : -1)); outArrow.setLength(len);
          outArrow.position.set(tx, warmBelow ? ty : ty + len, 0.2);
          if (workArrow.visible) { workArrow.aim(new T.Vector3(Math.sign(omega), 0, 0)); workArrow.setLength(len / 4); /* (the work: a small part of the heat — in proportion, shorter than the heat's arrows) */ workArrow.position.set(ex - 0.15 * Math.sign(omega), ey + SHAFT_Y + WR + 0.08, WHEEL_Z); }
        }
        name(L.inn, on, new T.Vector3(ex - 0.3, ey - 0.05 + (warmBelow ? -len / 2 : len / 2), 0.2), warmBelow ? '물 → 기관으로 들어가는 열' : '기관 → 물로 나가는 열');
        if (on) beside(L.inn, -1);
        name(L.out, on, new T.Vector3(ex + 0.5, ey + TOP_Y + PT + len / 2, 0.2), warmBelow ? '기관 → 공기로 나가는 열 (대부분)' : '공기 → 기관으로 들어가는 열');
        if (on) beside(L.out, 1);
        name(L.work, workArrow.visible, new T.Vector3(ex, ey + SHAFT_Y + WR + 0.12, WHEEL_Z), '바퀴를 돌리는 일 (아주 작음)');
        // the cut-away
        const show = !!v.inside; lens.visible = pointer.visible = show;
        if (show) {
          lensAt(); lens.position.copy(LENS); face.quaternion.copy(view.camera.quaternion);
          const p = pointer.geometry.attributes.position; if (tall()) p.setXYZ(0, LENS.x - 0.3, LENS.y - LH / 2 - 0.05, LENS.z); else p.setXYZ(0, LENS.x - LW / 2 - 0.05, LENS.y - 0.2, LENS.z); p.setXYZ(1, ex + PR - 0.05, ey + PT + GAP / 2, 0); p.needsUpdate = true;
          paintLens();
        }
        name(L.lens, show, lensAt().clone().add(new T.Vector3(0, LH / 2 + 0.06, 0)), '<b>속 보기</b> (단면을 크게 그림)');
        // names
        const turning = Math.abs(omega) > 0.3;
        // (the hints only in the views that take the drag: the engine slides across, the wheel turns in a plane facing front)
        name(L.engine, true, new T.Vector3(ex, ey + SHAFT_Y + WR + 0.35, 0), onCup || carrying || fixedView('left', 'right') ? '열기관 모형' : '열기관 모형 (끌어서 컵 위에 올리기)');
        const spinHint = !turning && !fixedView('left', 'right', 'top');
        name(L.wheel, spinHint, new T.Vector3(ex - WR - 0.1, ey + SHAFT_Y, WHEEL_Z), '바퀴 (끌어 돌려 출발)');
        if (spinHint) beside(L.wheel, -1);
        name(L.cup, true, new T.Vector3(CUP_X - CUP_R - 0.05, 0.4, 0), `${wt.name}`); beside(L.cup, -1);
        const speed = Math.abs(omega) / TAU, state = speed > 1.5 ? '빠르게 돎' : speed > 0.05 ? '느리게 돎' : '멈춤';
        // (a low wide screen, 667×375: the list kept to three lines, so it fits under the title above the menu button)
        const low = squat();
        const lines = low ? [`물의 온도 <b>${fix(water, 1)} ℃</b>, 공기의 온도 ${ROOM} ℃`, onCup ? `온도 차이 <b>${fix(Math.abs(water - ROOM), 1)} ℃</b>, 바퀴: <b>${state}</b>${speed > 0.05 && omega < 0 ? ' (거꾸로)' : ''}` : '열기관 모형이 컵 위에 있지 않습니다',
          iceLeft > 0 ? '얼음이 녹는 동안 물은 0 ℃' : ''].filter(Boolean) : [`물의 온도 <b>${fix(water, 1)} ℃</b>, 공기의 온도 ${ROOM} ℃`,
          onCup ? `물과 공기의 온도 차이 <b>${fix(Math.abs(water - ROOM), 1)} ℃</b>` : '열기관 모형이 컵 위에 있지 않습니다',
          `바퀴: <b>${state}</b>${speed > 0.05 && omega < 0 ? ' (거꾸로)' : ''}`,
          iceLeft > 0 ? '얼음이 녹는 동안 물은 0 ℃' : '',
          onCup && Math.abs(d) > 1 ? (d > 0 ? '물에서 들어온 열의 대부분은 그대로 공기로 나갑니다' : '공기에서 들어온 열의 대부분은 그대로 물로 나갑니다') : ''].filter(Boolean);
        name(L.list, !!v.numbers, new T.Vector3(0, 0, 1.0), lines.join('<br>'));
        L.list.wantShift = undefined;
        if (v.numbers) { if (tall()) overPremise(L.list, 8, new T.Vector3(0, 1, 0)); else pin(L.list, 16, 10, new T.Vector3(0, 1, 0)); }
      }
      return {
        g, labels: Object.values(L), toStart, advance, draw,
        moving: () => playingNow || !!holdWheel,
        // (nothing to play: the water at the air's temperature with no ice, and the wheel still)
        canGo: () => Math.abs(water - ROOM) >= 0.5 || iceLeft > 0 || omega !== 0,
        // (the play button: the engine set on the mug if it is not, and the wheel given a turn the way the heat drives it)
        play() { if (byHand) return; if (!onCup) { onCup = true; engX = CUP_X; } if (omega === 0 && Math.abs(diff()) > 1) omega = Math.sign(diff()) * 6; },
        handles: () => [wheelGrab, bodyGrab],
        grip(found) { return found.object === wheelGrab ? { kind: 'wheel' } : { kind: 'body' }; },
        drag(grip, ray) {
          if (grip.kind === 'body') {
            const s = along(ray, new T.Vector3(0, CUP_H, 0), XV); if (s === null) return;
            if (grip.off === undefined) { grip.off = (along(grip.ray0, new T.Vector3(0, CUP_H, 0), XV) ?? s) - engX; carrying = true; onCup = false; }
            engX = Math.min(CUP_X + 1.0, Math.max(PARK_X - 0.4, s - grip.off)); moved = true; return;
          }
          // the wheel: the angle of the pointer about the shaft, in the wheel's plane
          if (Math.abs(ray.direction.z) < 0.3) return;   // (seen edge-on, from a side or from above: the turn cannot be read)
          const plane = new T.Plane(new T.Vector3(0, 0, 1), -(WHEEL_Z)), hit = new T.Vector3();
          if (!ray.intersectPlane(plane, hit)) return;
          const c = new T.Vector3(engine.position.x, engine.position.y + SHAFT_Y, WHEEL_Z), a = -Math.atan2(hit.y - c.y, hit.x - c.x);
          const now = performance.now();
          if (!holdWheel) { holdWheel = { a, t: now, rate: 0 }; omega = 0; return; }
          let da = a - holdWheel.a; da -= TAU * Math.round(da / TAU);
          const dt = Math.max(1e-3, (now - holdWheel.t) / 1000);
          theta += da; holdWheel.rate = holdWheel.rate * 0.5 + (da / dt) * 0.5; holdWheel.a = a; holdWheel.t = now; moved = true;
        },
        drop(grip) {
          if (grip.kind === 'body') {
            carrying = false;
            if (grip.off === undefined) return;   // (pressed and let go without moving: nothing)
            // (set on the mug by hand: the time goes if anything is to happen, and the wheel waits for the hand — the play
            // button alone gives it a turn)
            if (Math.abs(engX - CUP_X) < 0.7) { engX = CUP_X; onCup = true; if (model.canGo()) { byHand = true; ctx.setPlaying(true); byHand = false; } } else { engX = PARK_X; onCup = false; }
            moved = true; return;
          }
          if (holdWheel) { omega = Math.max(-FLICK_MAX, Math.min(FLICK_MAX, holdWheel.rate)); if ((performance.now() - holdWheel.t) > 150) omega = 0; holdWheel = null; if (omega !== 0) { byHand = true; ctx.setPlaying(true); byHand = false; } }   // (turned by hand: the engine stays where it is, on the mug or off it)
          moved = true;
        },
        frame() {
          if (tall()) { const r = Math.max(6, 2.3 / across(), 2.8 / upward()); view.look({ target: [-0.3, 2.3 - 0.22 * r * upward(), 0], r, theta: 0, phi: 1.33 }); return; }
          wideLook(1.4, Math.max(6, 3.5 / across(), 1.9 / upward()), 1.3);
        },
        state: () => ({ water, omega, theta, onCup, clockS, diff: diff() }),
      };
    })();

    // ================= scene 2: cycles =================
    const cyc = (() => {
      const g = new T.Group(); world.add(g);
      const R = Math.sqrt(1000 / Math.PI) / 10, Y0 = 0.42, PER_L = 0.1, CYL_H = V_MAX * PER_L + 0.25;   // 1,000 cm²: 1 L is 1 cm
      // three places side by side on the bench (the user's choice, 2026-12-10: a thought experiment, the big reservoirs
      // standing still and the cylinder moved between them): the hot reservoir (a heating plate held at T₁), a thick
      // insulating pad, the cold reservoir (a cooling plate held at T₂, its coolant in and out at the back)
      const XS = 3.95, SW = 3.9, SH = Y0 - 0.1;
      const SPOTS = { hot: -XS, pad: 0, cold: XS };
      const stations = ['hot', 'pad', 'cold'].map((kind) => {
        const p = new T.Group(); g.add(p); p.position.x = SPOTS[kind];
        let topM = null;
        if (kind === 'pad') {
          add(p, box(SW, SH, SW), mat(0xe9e2cf, { roughness: 1 }), 0, SH / 2, 0);
          add(p, box(SW - 0.3, 0.012, SW - 0.3), mat(0xded5bd, { roughness: 1 }), 0, SH + 0.006, 0, false);
        } else {
          add(p, box(SW, SH - 0.06, SW), mat(0x3a3f47), 0, (SH - 0.06) / 2, 0);
          topM = new T.MeshStandardMaterial({ color: kind === 'hot' ? 0xb4513c : 0x4f7fb8, roughness: 0.7, emissive: 0x000000 });
          add(p, box(SW - 0.1, 0.06, SW - 0.1), topM, 0, SH - 0.03, 0, false);
          if (kind === 'hot') {
            const knob = add(p, cyl(0.12, 0.12, 0.08, 16), dark, 1.45, 0.13, SW / 2 + 0.04); knob.rotation.x = Math.PI / 2;
            add(p, new T.SphereGeometry(0.05, 10, 8), new T.MeshBasicMaterial({ color: 0xff5a3c }), 1.1, 0.13, SW / 2 + 0.01, false);
            add(p, cyl(0.03, 0.03, 0.9, 8), dark, -1.2, 0.04, -SW / 2 - 0.45, false).rotation.x = Math.PI / 2;
          } else {
            for (const x of [-0.7, 0.7]) add(p, cyl(0.07, 0.07, 1.0, 12), mat(0x8fb6d8), x, 0.12, -SW / 2 - 0.5, false).rotation.x = Math.PI / 2;
          }
        }
        return { kind, x: SPOTS[kind], topM, label: labelOf(false, 0.1) };
      });
      const resAt = (x) => (x === SPOTS.hot ? 'hot' : x === SPOTS.cold ? 'cold' : null);
      const spotOf = (r) => SPOTS[r || 'pad'];
      // the cylinder, moved as one: a metal floor (the heat goes in and out through it only), the glass, the scale
      const cy = new T.Group(); g.add(cy);
      add(cy, cyl(R + 0.1, R + 0.1, 0.1, 48), steel, 0, Y0 - 0.05, 0);
      add(cy, openCyl(R + 0.03, CYL_H), glass, 0, Y0 + CYL_H / 2, 0, false, false);
      const scaleTex = kit.canvasTexture(64, 1024, (c, w, h) => {
        c.clearRect(0, 0, w, h); c.strokeStyle = '#2c2a28'; c.fillStyle = '#2c2a28'; c.font = '600 22px Georgia, serif'; c.textAlign = 'left';
        for (let k = 0; k <= 50; k++) { const yy = h - 8 - k / 50 * (h - 16); c.lineWidth = k % 5 === 0 ? 3 : 1.5; c.beginPath(); c.moveTo(0, yy); c.lineTo(k % 10 === 0 ? 30 : k % 5 === 0 ? 22 : 12, yy); c.stroke(); if (k % 10 === 0) c.fillText(String(k), 34, yy + 8); }
      });
      add(cy, new T.PlaneGeometry(0.2, V_MAX * PER_L * 1024 / (1024 - 16)), new T.MeshBasicMaterial({ map: scaleTex, transparent: true, depthWrite: false }), -0.5, Y0 + V_MAX * PER_L / 2, R + 0.045, false, false);
      // the start's volume: a gold ring round the glass
      const startRing = add(cy, new T.TorusGeometry(R + 0.04, 0.018, 6, 64), mat(0xe3c26b), 0, 0, 0, false); startRing.rotation.x = Math.PI / 2;
      // the piston, its rod and handle (the handle greyed while it is locked)
      const piston = new T.Group(); cy.add(piston);
      add(piston, cyl(R - 0.01, R - 0.01, 0.18, 48), mat(0x5d6168), 0, 0.09, 0);
      add(piston, cyl(R, R, 0.04, 48), mat(0x2c2a28), 0, 0.03, 0, false);
      add(piston, cyl(0.07, 0.07, 1.1, 12), steel, 0, 0.18 + 0.55, 0);
      const handleM = new T.MeshStandardMaterial({ color: 0x2c2a28, roughness: 1 });
      add(piston, box(1.2, 0.12, 0.12), handleM, 0, 1.3, 0);
      const pistonGrab = add(piston, cyl(0.7, 0.7, 1.5, 12), invisible, 0, 0.75, 0, false, false);
      // the cylinder is taken by its floor and the glass below the piston (its height set every frame)
      const cylGrab = add(cy, box(2 * R + 0.3, 1, 2 * R + 0.3), invisible, 0, 0.5, 0, false, false);

      // the balls (copied from M-09): 100 balls of 6.02 × 10²¹ molecules; flashes where they come off faster or slower
      const NB = 100, BALL = 0.075, RC = 0.04, V300 = 3.0;
      const ballMesh = new T.InstancedMesh(new T.SphereGeometry(BALL, 10, 8), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), NB);
      ballMesh.frustumCulled = false; cy.add(ballMesh);
      const bx = new Float64Array(NB), by = new Float64Array(NB), bz = new Float64Array(NB), vx = new Float64Array(NB), vy = new Float64Array(NB), vz = new Float64Array(NB);
      const FL = 40, flashMesh = new T.InstancedMesh(new T.SphereGeometry(0.07, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }), FL);
      flashMesh.frustumCulled = false; cy.add(flashMesh);
      const flashes = Array.from({ length: FL }, () => ({ x: 0, y: 0, z: 0, age: 9, gain: true })); let flashNext = 0;
      const flashAt = (x, y, z, gain) => { if (!ctx.values.flash) return; const f = flashes[flashNext]; flashNext = (flashNext + 1) % FL; f.x = x; f.y = y; f.z = z; f.age = 0; f.gain = gain; };
      const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random());
      const L = { list: labelOf(true, 0), piston: labelOf(false, 0.15), cylinder: labelOf(false, 0.1), q1: labelOf(false, 0), q2: labelOf(false, 0), w: labelOf(false, 0) }; L.list.keep = true;
      // the arrows: this cycle's heat with each reservoir (standing at the plate's outer front corner, up into the gas or
      // down into the plate) and its net work (above the piston, up when the gas did work); one length for a kilojoule
      const PER_KJ = 0.15;
      const q1Arrow = kit.arrow(0xe0705a, 0.05), q2Arrow = kit.arrow(0x6fa8e8, 0.05), wArrow = kit.arrow(0xe3c26b, 0.05);
      g.add(q1Arrow, q2Arrow, wArrow);
      const span = (arrow, a, b) => { const d = b.clone().sub(a), n = d.length(); arrow.visible = n > 0.04; if (!arrow.visible) return; arrow.position.copy(a); arrow.aim(d.divideScalar(n)); arrow.setLength(n); };
      const allLabels = [...Object.values(L), ...stations.map((st) => st.label)];

      // ---- the state ----
      // V (L), temp (K); what the cylinder stands on (res: 'hot', 'cold', or null on the pad or moving); cx: where it is;
      // aim: where the hand put the piston.
      // The cycle's books: heat taken from and given back to each reservoir, work done by the gas expanding and on it squeezed.
      const tRes = (r) => (r === 'hot' ? hotT(ctx.values) : coldT(ctx.values, ctx.advanced));
      let V = V_START, temp = 600, res = 'hot', aim = V_START, dragging = false, note = '', heatSign = 0, vFrame = V_START, cx = SPOTS.hot;
      let start = { V: V_START, T: 600 };
      let books, path, past = [], closed = null, run = null, cycles = 0;
      // the process table: the step going on (what kind, where it started, the heat into the gas and the work by it);
      // the settings whose auto cycle is in the cycle table already (a cycle gone round again is not written twice)
      // (each table keeps its own: wiping one with its button lets the same setting be written there again)
      let step = null, lastStep = null; const logged = { cycleLog: new Set(), stepLog: new Set() };
      // (advanced) the points of the efficiency graph: the cycles in the cycle table that did work (wiped with it)
      const effPts = []; let effN = 0;   // (effN: how many were ever put, for the graph to see a change when the list is full)
      // (the process table wiped in the middle of an auto cycle: this cycle's rest is not written, the next one is, whole)
      let skipCycle = -1;
      for (const id of Object.keys(logged)) {
        const t = ctx.tables[id], wipe = t.clear;
        t.clear = () => { logged[id].clear(); if (id === 'cycleLog') { effPts.length = 0; effN += 1; } if (id === 'stepLog' && (path.length > 1 || step)) skipCycle = cycles; wipe(); };
      }
      const setting = () => `${kind()}:${hotT(ctx.values)}:${coldT(ctx.values, ctx.advanced)}`;
      const quiet = (id) => kind() !== 'hand' && logged[id].has(setting());
      const P = () => NK * temp / V;
      const kind = () => cycleOf(ctx.values);
      const equal = () => res !== null && temp === tRes(res);
      const settling = () => res !== null && temp !== tRes(res);
      const freshBooks = () => ({ hotIn: 0, hotOut: 0, coldIn: 0, coldOut: 0, wOut: 0, wIn: 0, travel: 0 });
      function heat(q, r) { if (step) step.q += q; if (r === 'hot') { if (q > 0) books.hotIn += q; else books.hotOut -= q; } else if (q > 0) books.coldIn += q; else books.coldOut -= q; }
      function work(w) { if (step) step.w += w; if (w > 0) books.wOut += w; else books.wIn -= w; }
      const Q1 = () => books.hotIn - books.hotOut, Q2 = () => books.coldOut - books.coldIn, Wnet = () => books.wOut - books.wIn;
      const tag = () => (res === 'hot' ? 'h' : res === 'cold' ? 'c' : 'n');
      function track(force) { const last = path[path.length - 1]; if (force || Math.abs(V - last[0]) > 0.05 || Math.abs(P() - last[1]) > 0.5 || last[2] !== tag()) path.push([V, P(), tag()]); }

      // the auto cycles: the steps, and where they start (Carnot: volumes fitted to the cylinder for T₁ ÷ T₂)
      function plan() {
        const T1 = hotT(ctx.values), T2 = coldT(ctx.values, ctx.advanced);
        if (kind() === 'carnot') {
          // r: the adiabats' volume ratio (V_C ÷ V_B = V_D ÷ V_A = (T₁/T₂)^(3/2)); A from 6 to 10 L, C at most 48 L
          const r = (T1 / T2) ** 1.5, round1 = (x) => Math.round(x * 10) / 10;
          const va = Math.min(V_START, Math.max(V_MIN, round1(48 / r / 1.7))), vbb = round1(Math.min(48 / r, 2.5 * va));
          return { start: va, steps: [
            { move: vbb, say: 'A → B 등온 팽창: 고열원에서 열을 흡수하고,<br>외부에 일을 합니다' },
            { put: null, say: 'B → C 단열 팽창: 실린더를 단열 받침으로 옮깁니다' },
            { move: vbb * r, say: 'B → C 단열 팽창: 기체가 한 일만큼<br>내부 에너지가 감소합니다' },
            { put: 'cold', say: 'C → D 등온 압축: 실린더를 저열원으로 옮깁니다' },
            { move: va * r, say: 'C → D 등온 압축: 저열원으로 열을 방출하고,<br>외부에서 일을 받습니다' },
            { put: null, say: 'D → A 단열 압축: 실린더를 단열 받침으로 옮깁니다' },
            { move: va, say: 'D → A 단열 압축: 기체가 받은 일만큼<br>내부 에너지가 증가합니다' },
            { put: 'hot', say: '실린더를 고열원으로 옮기면 처음 상태 A입니다' }] };
        }
        if (kind() === 'stirling') return { start: V_START, steps: [
          { move: V_FAR, say: 'a → b 등온 팽창: 고열원에서 열을 흡수하고,<br>외부에 일을 합니다' },
          { put: 'cold', say: 'b → c 등적 과정: 저열원에 옮겨 부피가 일정한 채<br>열을 방출하여 온도가 내려갑니다' },
          { move: V_START, say: 'c → d 등온 압축: 저열원으로 열을 방출하고,<br>외부에서 일을 받습니다' },
          { put: 'hot', say: 'd → a 등적 과정: 고열원에 옮겨 부피가 일정한 채<br>열을 흡수하여 온도가 올라갑니다' }] };
        if (kind() === 'back') return { start: V_START, steps: [
          { move: V_FAR, say: '고열원 위에서 팽창: 고열원에서 열을 흡수하고,<br>외부에 일을 합니다' },
          { move: V_START, say: '고열원 위에서 압축: 외부에서 일을 받고,<br>고열원으로 열을 돌려줍니다' }] };
        return { start: V_START, steps: [] };
      }
      function toStart() {
        const p = plan();
        V = p.start; temp = hotT(ctx.values); res = 'hot'; aim = V; dragging = false; note = ''; heatSign = 0; vFrame = V;
        start = { V, T: temp };
        cx = SPOTS.hot;
        books = freshBooks(); path = [[V, P(), 'h']]; past = []; closed = null; run = null; cycles = 0; step = null; lastStep = null; skipCycle = -1;   // (an unfinished step is not written)
        for (let i = 0; i < NB; i++) { const a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * (R - 0.08); bx[i] = rr * Math.cos(a); bz[i] = rr * Math.sin(a); by[i] = Math.random() * V * PER_L; const s = V300 * Math.sqrt(temp / 300) / Math.sqrt(3); vx[i] = s * gauss(); vy[i] = s * gauss(); vz[i] = s * gauss(); }
        ctx.seek(0); moved = true;
      }
      // a cycle is closed when the piston rests at the start's volume with the cylinder on the hot reservoir at its temperature,
      // after the piston has gone somewhere (the user's rule from M-09: a touch of under 0.05 L is not a run)
      function tryClose() {
        if (res !== 'hot' || !equal() || V !== start.V || aim !== V || dragging || (books.travel < 0.05 && books.hotIn + books.hotOut + books.coldIn + books.coldOut < 1)) return false;   // (moved, or heat went in and out: the cylinder taken to the cold plate and back)
        track(true);
        closed = { path: path.slice(), books: { ...books }, Q1: Q1(), Q2: Q2(), W: Wnet(), T1: hotT(ctx.values), T2: coldT(ctx.values, ctx.advanced) };
        cycles += 1; past = [closed.path]; path = [[V, P(), 'h']]; books = freshBooks();
        if (!quiet('cycleLog')) {
          const c = closed, name = `${CYCLES[kind()]}<br><small>T₂ = ${c.T2} K</small>`;
          ctx.tables.cycleLog?.add([name, String(c.T1), grouped(c.Q1), grouped(c.Q2), signed(c.W), c.W > 0.5 ? fix(c.W / c.Q1 * 100, 1) : '—', fix((1 - c.T2 / c.T1) * 100, 1)]);
          effPts.push({ T1: c.T1, T2: c.T2, e: c.W > 0.5 ? c.W / c.Q1 : null, k: kind() }); effN += 1;
          if (effPts.length > 8) effPts.shift();   // (the table keeps 8 rows)
        }
        if (kind() !== 'hand') { logged.cycleLog.add(setting()); if (cycles - 1 !== skipCycle) logged.stepLog.add(setting()); }   // (cycles: counted already)
        skipCycle = -1;
        return true;
      }
      // the cylinder put on a reservoir or taken off it (by hand or by an auto step)
      function contact(r) { res = r; note = ''; if (settling()) aim = V; }

      // (playing) the gas coming to a reservoir's temperature (the piston locked); else the piston towards its aim:
      // isothermal on a reservoir, adiabatic without one. An auto step moves the cylinder and the aim. The auto cycles go
      // round until paused (the user's choice, 2026-12-10): a closed cycle is shown 1.5 s, then the next one begins.
      // a step: 'v' the gas coming to a reservoir's temperature; 't+', 't-' isothermal; 'a+', 'a-' adiabatic (+ growing)
      const stepKind = () => (settling() ? 'v' : Math.abs(aim - V) > 1e-9 ? (res ? 't' : 'a') + (aim > V ? '+' : '-') : null);
      function endStep() {
        const s = step; step = null;
        if (!s || (Math.abs(V - s.V) < 0.05 && Math.abs(temp - s.T) < 0.05)) return;
        lastStep = { ...s, V2: V, T2: temp };   // (for the formula card, written or not)
        if (quiet('stepLog') || (kind() !== 'hand' && cycles === skipCycle)) return;
        const where = s.res === 'hot' ? '고열원' : '저열원';
        const name = s.kind === 'v' ? `등적 과정<br><small>${where}</small>` : s.kind[0] === 't' ? `등온 ${s.kind[1] === '+' ? '팽창' : '압축'}<br><small>${where}</small>` : `단열 ${s.kind[1] === '+' ? '팽창' : '압축'}`;
        ctx.tables.stepLog?.add([name, `${fix(s.V, 1)} → ${fix(V, 1)}`, `${fix(s.T, 1)} → ${fix(temp, 1)}`, signed(s.q), signed(s.w)]);
      }
      function advance(dt) {
        heatSign = 0;
        if (run && !run.done) autoStep(dt);
        // (a step ends where what happens changes: another reservoir, the other way, the piston at rest)
        const sk = stepKind() ?? (dragging && step && step.kind !== 'v' ? step.kind : null);   // (the piston caught up with a hand still holding it: the same step)
        if (step && (step.kind !== sk || step.res !== res)) endStep();
        if (!step && sk) step = { kind: sk, res, V, T: temp, q: 0, w: 0 };
        if (settling()) {
          const Tr = tRes(res); let t1 = Tr + (temp - Tr) * Math.exp(-dt / TAU_EQ);
          if (Math.abs(t1 - Tr) < 0.3) t1 = Tr;   // (the last bit at once, its heat counted)
          const q = CV * (t1 - temp); heat(q, res); heatSign = Math.sign(q); temp = t1; aim = V;
        } else if (Math.abs(aim - V) > 1e-9) {
          const d = aim - V, move = Math.sign(d) * Math.min(Math.abs(d), SPEED * dt), n = 20;
          for (let i = 0; i < n; i++) {
            const v0 = V, v1 = Math.abs(aim - V) <= Math.abs(move / n) + 1e-12 ? aim : V + move / n;
            if (res) { const w = NK * temp * Math.log(v1 / v0); work(w); heat(w, res); heatSign = Math.sign(w); }
            else {
              const t1 = temp * (v0 / v1) ** G1;
              if (t1 > T_TOP) { aim = V; note = `기체의 온도가 ${comma(T_TOP)} K에 이르러<br>더 누르지 않습니다`; break; }
              work(-CV * (t1 - temp)); temp = t1;
            }
            books.travel += Math.abs(v1 - v0); V = v1;
            if (V === aim) break;
          }
        }
        track(false);
        const idle = !settling() && Math.abs(aim - V) < 1e-9 && !dragging && !(run && !run.done);
        if (idle) {
          V = aim; endStep();
          const shut = tryClose();
          if (shut && kind() !== 'hand') run = newRun(true);
          else { if (run) run.done = true; ctx.setPlaying(false); }
        }
        moved = true;
      }
      // the auto cycles: one step at a time; the cylinder slides to a place (off the reservoir as soon as it moves)
      function autoStep(dt) {
        const s = run.steps[run.k]; if (!s) { run.done = true; return; }
        if ('hold' in s) { s.left = (s.left === undefined ? s.hold : s.left) - dt; if (s.left <= 0) run.k += 1; return; }
        if ('move' in s) {
          if (!run.began) { run.began = true; aim = Math.min(V_MAX, Math.max(V_MIN, s.move)); }
          if (Math.abs(V - aim) < 1e-9 && !settling()) { V = aim; run.k += 1; run.began = false; }
          return;
        }
        const to = spotOf(s.put);
        if (Math.abs(cx - to) > 1e-6) {
          if (res !== null) contact(null);
          const d = to - cx; cx += Math.sign(d) * Math.min(Math.abs(d), 6 * dt);
          if (Math.abs(to - cx) < 1e-6) { cx = to; if (s.put) contact(s.put); }
          return;
        }
        if (res !== s.put) contact(s.put);
        if (!settling()) { run.k += 1; run.began = false; }
      }
      // (a cycle after one just closed waits 1.5 s, the closed cycle's books on the screen)
      const newRun = (wait) => ({ steps: (wait ? [{ hold: 1.5, say: '' }] : []).concat(plan().steps), k: 0, began: false, done: false });
      function startRun() {
        if (kind() === 'hand') return;
        if (!run || run.done) run = newRun(false);
      }

      // every frame: the balls fly; they come off the floor faster while heat comes in through it and slower while heat goes
      // out, off the piston moving in faster and off one moving out slower; all speeds are then scaled to the temperature
      function tick(dt) {
        if (dt <= 0) return;
        const top = V * PER_L, u = (V - vFrame) * PER_L / dt, Rb = R - 0.02; vFrame = V;
        const floorGain = playingNow && res && heatSign ? (heatSign > 0 ? 1.25 : 0.8) : 1;
        let most = 0; for (let i = 0; i < NB; i++) most = Math.max(most, Math.abs(vx[i]) + Math.abs(vy[i]) + Math.abs(vz[i]));
        const steps = Math.min(16, Math.max(1, Math.ceil(most * dt / RC))), sh = dt / steps, d2 = (2 * RC) ** 2;
        for (let s = 0; s < steps; s++) {
          for (let i = 0; i < NB; i++) {
            bx[i] += vx[i] * sh; by[i] += vy[i] * sh; bz[i] += vz[i] * sh;
            const r2 = bx[i] * bx[i] + bz[i] * bz[i];
            if (r2 > Rb * Rb) { const r = Math.sqrt(r2), nx = bx[i] / r, nz = bz[i] / r, out = vx[i] * nx + vz[i] * nz; if (out > 0) { vx[i] -= 2 * out * nx; vz[i] -= 2 * out * nz; } bx[i] = nx * Rb; bz[i] = nz * Rb; }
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
        const want = V300 * V300 * temp / 300;
        if (sum > 0) { const f = Math.sqrt(want / (sum / NB)); for (let i = 0; i < NB; i++) { vx[i] *= f; vy[i] *= f; vz[i] *= f; } }
        for (const f of flashes) f.age += dt;
      }

      // the pressure–volume graph: the isotherms of T₁ and T₂ dashed; this cycle's path, red where the hot reservoir was
      // under the cylinder, blue the cold one, grey none; under it, the work the gas did expanding (gold) and the work done
      // on it squeezed (blue hatching); the cycle closed last green with W
      ctx.pictures.pv = {
        key: () => `${kind()}:${path.length}:${V.toFixed(2)}:${temp.toFixed(1)}:${cycles}:${ctx.values.hot}:${ctx.values.cold}:${ctx.advanced}`,
        paint(gr, w, h, size) {
          const T1 = hotT(ctx.values), T2 = coldT(ctx.values, ctx.advanced), now = path.concat([[V, P(), tag()]]);
          // (the pressure axis stays put through a cycle: 0–700 kPa, the Carnot engine's 0–1,000 kPa; higher only if needed)
          const fixedTop = kind() === 'carnot' ? 1200 : 700,   // (Carnot at 800/250 K starts at 1,108 kPa)
            most = Math.max(...now.map((p) => p[1]), ...past.flat().map((p) => p[1])) * 1.05;
          const pMax = most > fixedTop ? niceUp(most) : fixedTop;
          const a = axes(gr, w, h, size, { x0: 0, x1: V_MAX, y0: 0, y1: pMax, xTicks: [0, 10, 20, 30, 40, 50], yTicks: ticks(0, pMax, 4), xName: '부피 V (L)', yName: '압력 P (kPa)', fy: comma, read: { x: 1, y: (p) => `${grouped(p, 1)} kPa` } });
          // (the names at 42 L: T₁'s above its curve, T₂'s below its own, so they keep apart)
          const iso = (t, color, text, above) => {
            const pts = []; for (let x = 4; x <= V_MAX + 1e-9; x += 0.25) { const y = NK * t / x; if (y <= pMax) pts.push([x, y]); }
            if (pts.length < 2) return;
            line(gr, pts, a.px, a.py, color, 1.2, [size * 0.3, size * 0.3]);
            gr.fillStyle = color; gr.textAlign = 'center'; gr.fillText(text, a.px(42), a.py(NK * t / 42) + (above ? -size * 0.45 : size * 1.05));
          };
          iso(T1, 'rgba(224, 112, 90, 0.95)', `T₁ = ${T1} K`, true); iso(T2, 'rgba(111, 168, 232, 0.95)', `T₂ = ${T2} K`, false);
          // the cycle closed last: its inside green with W (fainter while the next one is going round)
          const shut = closed && path.length <= 1;
          if (closed) {
            const c = closed.path; gr.beginPath(); c.forEach(([x, y], k) => (k ? gr.lineTo(a.px(x), a.py(y)) : gr.moveTo(a.px(x), a.py(y)))); gr.closePath();
            gr.fillStyle = shut ? LOOP : LOOP_PAST; gr.fill();
          }
          for (const p of past) line(gr, p, a.px, a.py, 'rgba(243, 238, 223, 0.3)', 1.4);
          // under the path: expanding (gold fill), squeezed (blue hatching)
          const under = (sign) => { gr.beginPath(); for (let k = 1; k < now.length; k++) { const [x0, y0] = now[k - 1], [x1, y1] = now[k]; if (Math.sign(x1 - x0) !== sign || Math.abs(x1 - x0) < 1e-9) continue; gr.moveTo(a.px(x0), a.py(0)); gr.lineTo(a.px(x0), a.py(y0)); gr.lineTo(a.px(x1), a.py(y1)); gr.lineTo(a.px(x1), a.py(0)); gr.closePath(); } };
          under(1); gr.fillStyle = 'rgba(227, 194, 107, 0.32)'; gr.fill();
          gr.save(); under(-1); gr.clip(); gr.strokeStyle = 'rgba(111, 168, 232, 0.8)'; gr.lineWidth = 1.2; gr.beginPath();
          for (let x = a.left - h; x < a.right; x += size * 0.55) { gr.moveTo(x, a.bottom); gr.lineTo(x + (a.bottom - a.top), a.top); } gr.stroke(); gr.restore();
          const colorOf = (t) => (t === 'h' ? RED : t === 'c' ? COOL : GREY);
          const drawn = shut ? closed.path : now;   // (just closed: the closed path in its colours)
          for (let k = 1; k < drawn.length; k++) line(gr, [drawn[k - 1], drawn[k]], a.px, a.py, colorOf(drawn[k][2]), 2.4, null, true);   // (true: a press reads the upright stretches too)
          // a head halfway along each stretch (one reservoir, one way), pointing the way the state went
          const heads = (all) => {
            // (a point repeated where the cylinder left one place and reached another is dropped: no way to point)
            const pts = all.filter((p, k) => k === 0 || Math.abs(p[0] - all[k - 1][0]) > 1e-6 || Math.abs(p[1] - all[k - 1][1]) > 1e-6);
            const dir = (k) => (Math.abs(pts[k][0] - pts[k - 1][0]) < 1e-6 ? Math.sign(pts[k][1] - pts[k - 1][1]) * 2 : Math.sign(pts[k][0] - pts[k - 1][0]));
            const one = (i, j) => {   // the points i to j
              const xy = pts.slice(i, j + 1).map(([x, y]) => [a.px(x), a.py(y)]);
              let total = 0; for (let k = 1; k < xy.length; k++) total += Math.hypot(xy[k][0] - xy[k - 1][0], xy[k][1] - xy[k - 1][1]);
              if (total < size * 1.1) return;
              let went = 0;
              for (let k = 1; k < xy.length; k++) {
                const d = Math.hypot(xy[k][0] - xy[k - 1][0], xy[k][1] - xy[k - 1][1]);
                if (went + d >= total / 2 && d > 0) {
                  const f = (total / 2 - went) / d, ux = (xy[k][0] - xy[k - 1][0]) / d, uy = (xy[k][1] - xy[k - 1][1]) / d, x = xy[k - 1][0] + ux * d * f, y = xy[k - 1][1] + uy * d * f, r = size * 0.5;
                  gr.fillStyle = colorOf(pts[j][2]); gr.beginPath(); gr.moveTo(x + ux * r, y + uy * r); gr.lineTo(x - ux * r - uy * r * 0.6, y - uy * r + ux * r * 0.6); gr.lineTo(x - ux * r + uy * r * 0.6, y - uy * r - ux * r * 0.6); gr.closePath(); gr.fill();
                  return;
                }
                went += d;
              }
            };
            let i0 = 0;
            for (let k = 2; k <= pts.length; k++) if (k === pts.length || pts[k][2] !== pts[i0 + 1][2] || dir(k) !== dir(i0 + 1)) { one(i0, k - 1); i0 = k - 1; }
          };
          heads(drawn);
          // which colour is which
          gr.textAlign = 'left';
          [[RED, '고열원 위'], [COOL, '저열원 위'], [GREY, '단열 받침 위']].forEach(([c, text], k) => {
            const y = a.top + size * (0.9 + 1.25 * k), x = a.right - gr.measureText('단열 받침 위').width - size * 1.6;
            gr.strokeStyle = c; gr.lineWidth = 2.4; gr.beginPath(); gr.moveTo(x, y - size * 0.3); gr.lineTo(x + size * 1.1, y - size * 0.3); gr.stroke();
            gr.fillStyle = c; gr.fillText(text, x + size * 1.4, y);
          });
          dot(gr, a.px(start.V), a.py(NK * start.T / start.V), size * 0.28, INK);
          gr.strokeStyle = GOLD; gr.lineWidth = 2; gr.beginPath(); gr.arc(a.px(V), a.py(P()), size * 0.4, 0, TAU); gr.stroke(); readDot(gr, a.px(V), a.py(P()));
          // the closed loop's W, under the colours' names (no cycle comes up there: high pressure at a large volume)
          if (closed) { gr.fillStyle = shut ? INK : 'rgba(243, 238, 223, 0.7)'; gr.textAlign = 'right'; gr.fillText(`W ≈ ${signed(closed.W)} J`, a.right, a.top + size * 4.6); }
        },
      };

      // (advanced) the efficiency against the hot reservoir's temperature: the Carnot curve 1 − T₂/T₁ for this T₂ (other
      // T₂ of the points dashed and faint) and a point for each cycle in the cycle table that did work (hollow if its T₂
      // is not this one). No cycle comes above its curve.
      const EFF_COLOR = { carnot: GOLD, stirling: '#d99be0', hand: '#8fd0a0' };
      ctx.pictures.eff = {
        key: () => `${effN}:${hotT(ctx.values)}:${coldT(ctx.values, ctx.advanced)}`,
        paint(gr, w, h, size) {
          const T2 = coldT(ctx.values, ctx.advanced), pts = effPts.filter((p) => p.e !== null);   // (a row that did no work: no point)
          const a = axes(gr, w, h, size, { x0: 300, x1: 900, y0: 0, y1: 80, xTicks: [300, 500, 700, 900], yTicks: [0, 20, 40, 60, 80], xName: '고열원의 온도 T₁ (K)', yName: '열효율 e (%)' });
          const curve = (t2, color, width, dash) => { const pts = []; for (let t = Math.max(300, t2); t <= 900; t += 10) pts.push([t, (1 - t2 / t) * 100]); line(gr, pts, a.px, a.py, color, width, dash); };
          for (const t2 of new Set(pts.map((p) => p.T2))) if (t2 !== T2) curve(t2, 'rgba(243, 238, 223, 0.3)', 1.2, [size * 0.3, size * 0.3]);
          curve(T2, 'rgba(243, 238, 223, 0.85)', 1.6);
          for (const p of pts) {
            const x = a.px(p.T1), y = a.py(p.e * 100), c = EFF_COLOR[p.k] || INK;
            if (p.T2 === T2) dot(gr, x, y, size * 0.3, c);
            else { gr.strokeStyle = c; gr.lineWidth = 1.4; gr.beginPath(); gr.arc(x, y, size * 0.28, 0, TAU); gr.stroke(); readDot(gr, x, y, undefined, c); }
          }
          // the names, top left (the curves rise to the right)
          const rows = [[`1 − T₂/T₁ (T₂ = ${T2} K)`, 'rgba(243, 238, 223, 0.85)', 'line']].concat(['carnot', 'stirling', 'hand'].filter((k) => pts.some((p) => p.k === k)).map((k) => [CYCLES[k], EFF_COLOR[k], 'dot']));
          gr.textAlign = 'left';
          rows.forEach(([text, color, mark], k) => {
            const y = a.top + size * (1.5 + 1.25 * k), x = a.left + size * 0.9;   // (below the top tick)
            if (mark === 'line') line(gr, [[x - size * 0.4, y - size * 0.3], [x + size * 0.4, y - size * 0.3]], (v) => v, (v) => v, color, 1.6); else dot(gr, x, y - size * 0.3, size * 0.28, color, false);
            gr.fillStyle = color; gr.fillText(text, x + size * 0.8, y);
          });
          if (!pts.length) { gr.fillStyle = 'rgba(243, 238, 223, 0.6)'; gr.textAlign = 'center'; gr.fillText('순환이 닫히면 점이 찍힙니다', (a.left + a.right) / 2, a.py(10)); }
        },
      };

      // (advanced) the formulas: the last closed cycle's W and e, the Carnot engine's e, and the last step's Q and W, with
      // the numbers put in. As M-09's card: INK the law, GOLD the numbers; made smaller if a line is too wide.
      ctx.pictures.formula = {
        key: () => `${cycles}:${hotT(ctx.values)}:${coldT(ctx.values, ctx.advanced)}:${lastStep ? `${lastStep.kind}${lastStep.V2}${lastStep.T2}${lastStep.q}` : ''}`,
        paint(gr, w, h, size) {
          const T1 = hotT(ctx.values), T2 = coldT(ctx.values, ctx.advanced), nk = fix(NK, 2), FAINT = 'rgba(243, 238, 223, 0.6)';
          const rows = [];
          if (closed) {
            const c = closed;
            rows.push([`지난 순환(${cycles}번째, ${CYCLES[kind()]})`, FAINT], ['W = Q₁ − Q₂', INK], [`= ${grouped(c.Q1)} J − ${grouped(c.Q2)} J ≈ ${signed(c.W)} J`, GOLD]);
            if (c.W > 0.5) rows.push(['열효율 e = W ÷ Q₁', INK], [`= ${grouped(c.W)} J ÷ ${grouped(c.Q1)} J ≈ ${fix(c.W / c.Q1, 3)}`, GOLD]);
            else rows.push(['W ≤ 0: 열기관으로 작동하지 않음', INK]);
          } else rows.push(['순환이 닫히면', FAINT], ['W = Q₁ − Q₂, 열효율 e = W ÷ Q₁', INK]);
          rows.push(['', 0], ['카르노 기관의 열효율 e = 1 − T₂ ÷ T₁', INK], [`= 1 − ${T2} K ÷ ${T1} K ≈ ${fix(1 - T2 / T1, 3)}`, GOLD], ['', 0]);
          const s = lastStep;
          if (s) {
            const dT = s.T2 - s.T, where = s.res === 'hot' ? '고열원 위' : '저열원 위';
            if (s.kind === 'v') rows.push([`방금 끝난 과정: 등적 과정(${where})`, FAINT], ['W = 0, Q = ΔU = (3/2) N k ΔT', INK], [`= (3/2) × ${nk} J/K × (${signed(dT, 1)} K) ≈ ${signed(s.q)} J`, GOLD]);
            else if (s.kind[0] === 't') rows.push([`방금 끝난 과정: 등온 ${s.kind[1] === '+' ? '팽창' : '압축'}(${where})`, FAINT], ['ΔU = 0, Q = W = N k T ln (V₂ ÷ V₁)', INK],
              [`= ${nk} J/K × ${fix(s.T, 0)} K × ln (${fix(s.V2, 1)} ÷ ${fix(s.V, 1)}) ≈ ${signed(s.w)} J`, GOLD]);
            else rows.push([`방금 끝난 과정: 단열 ${s.kind[1] === '+' ? '팽창' : '압축'}`, FAINT], ['Q = 0, W = −ΔU = −(3/2) N k ΔT', INK], [`= −(3/2) × ${nk} J/K × (${signed(dT, 1)} K) ≈ ${signed(s.w)} J`, GOLD]);
          } else rows.push(['과정이 끝나면 그 과정의 식이 나옵니다', FAINT]);
          const lineH = size * 1.55, needH = rows.length * lineH + size;
          const widest = Math.max(...rows.map(([t]) => gr.measureText(t).width));
          const f = Math.min(1, (w - size * 0.4) / widest, h / needH);
          gr.save(); gr.scale(f, f); gr.textAlign = 'left';
          let y = size * 0.9;
          for (const [t, color] of rows) { if (!t) { y += lineH * 0.45; continue; } gr.fillStyle = color; gr.fillText(t, size * 0.2, y); y += lineH; }
          gr.restore();
        },
      };

      function draw() {
        const v = ctx.values, k = kind(), h = V * PER_L, T1 = hotT(v), T2 = coldT(v, ctx.advanced), hand = k === 'hand';
        cy.position.x = cx; piston.position.y = Y0 + h;
        cylGrab.scale.y = Y0 + h - 0.02; cylGrab.position.y = cylGrab.scale.y / 2;
        startRing.position.y = Y0 + start.V * PER_L;
        handleM.color.setHex(settling() || !hand ? 0x8a8780 : 0x2c2a28);
        for (const st of stations) {
          if (st.topM) st.topM.emissive.setHex(res === st.kind && playingNow && heatSign ? (st.kind === 'hot' ? 0x6a1a08 : 0x0a2a60) : 0x000000);
          name(st.label, true, new T.Vector3(st.x, 0.16, SW / 2), st.kind === 'hot' ? `고열원 ${T1} K` : st.kind === 'cold' ? `저열원 ${T2} K` : '단열 받침');
        }
        name(L.cylinder, hand && !fixedView('left', 'right'), new T.Vector3(cx, Y0 + 0.3, R + 0.1), '실린더 (아래쪽을 끌어서 옮기기)');
        hue.setRGB(...(v.hue ? heatRGB((temp - 100) / 800) : [0.95, 0.95, 0.95]));
        for (let i = 0; i < NB; i++) { tmp.makeTranslation(bx[i], Y0 + by[i], bz[i]); ballMesh.setMatrixAt(i, tmp); ballMesh.setColorAt(i, hue); }
        ballMesh.instanceMatrix.needsUpdate = true; if (ballMesh.instanceColor) ballMesh.instanceColor.needsUpdate = true;
        flashes.forEach((f, j) => { if (f.age < 0.22 && v.flash) { tmp.makeTranslation(f.x, Y0 + f.y, f.z); flashMesh.setMatrixAt(j, tmp); flashMesh.setColorAt(j, hue.set(f.gain ? 0xffa850 : 0x7fb4ff)); } else { tmp.makeScale(0, 0, 0); flashMesh.setMatrixAt(j, tmp); } });
        flashMesh.instanceMatrix.needsUpdate = true; if (flashMesh.instanceColor) flashMesh.instanceColor.needsUpdate = true;
        name(L.piston, true, new T.Vector3(cx, Y0 + h + 1.45, 0), !hand || fixedView('top') ? '피스톤' : settling() ? '피스톤 (온도가 같아질 때까지 잠김)' : '피스톤 (끌어서 부피 정하기)');
        // what is happening now
        const moving = Math.abs(aim - V) > 1e-9, grow = aim > V;
        const doing = run && !run.done && run.steps[run.k] ? run.steps[run.k].say
          : settling() ? `등적 과정: ${res === 'hot' ? '고열원' : '저열원'} 위에서<br>기체의 온도가 ${tRes(res)} K로 ${tRes(res) > temp ? '올라갑니다' : '내려갑니다'} (피스톤 잠김)`
            : moving ? (res ? `등온 ${grow ? '팽창' : '압축'} (${res === 'hot' ? '고열원' : '저열원'} 위)` : `단열 ${grow ? '팽창' : '압축'} (단열 받침 위)`) : '';
        // the books of this cycle, or (just closed, the piston not moved since) of the cycle just closed; the last one's W and e
        const shut = closed && path.length <= 1, b = shut ? closed.books : books;
        const q1 = b.hotIn - b.hotOut, q2 = b.coldOut - b.coldIn, wNet = b.wOut - b.wIn;
        // (a low wide screen has room across, not down: the breakdowns and the result on one line each)
        const br = squat() ? ' ' : '<br>　';
        const hotLine = `고열원에서 받은 열 Q₁ = <b>${signed(q1)} J</b>` + (b.hotOut > 0.5 ? `${br}(받은 열 ${grouped(b.hotIn)} J − 돌려준 열 ${grouped(b.hotOut)} J)` : '');
        const coldLine = `저열원으로 내보낸 열 Q₂ = <b>${signed(q2)} J</b>` + (b.coldIn > 0.5 ? `${br}(내보낸 열 ${grouped(b.coldOut)} J − 받은 열 ${grouped(b.coldIn)} J)` : '');
        let result = '';
        if (shut) {
          result = closed.W > 0.5 ? `<b>한 순환 끝</b>: 열효율 e = W ÷ Q₁ ≈ <b>${fix(closed.W / closed.Q1 * 100, 1)} %</b>${br}(비교: 1 − T₂/T₁ ≈ ${fix((1 - closed.T2 / closed.T1) * 100, 1)} %)`
            : `<b>한 순환 끝</b>: 알짜 일이 0 이하라${squat() ? ' ' : '<br>'}열기관으로 작동하지 않았습니다`;
        }
        const last = !shut && closed ? `지난 순환(${cycles}번째): W ≈ ${signed(closed.W)} J, ` + (closed.W > 0.5 ? `e ≈ <b>${fix(closed.W / closed.Q1 * 100, 1)} %</b>` : '열기관으로 작동하지 않음') : '';
        const lines = [`<b>${CYCLES[k]}</b>`, doing,
          `기체: V = <b>${fix(V, 1)} L</b>, P = <b>${grouped(P(), 1)} kPa</b>, T = <b>${grouped(temp, 1)} K</b>`, last,
          shut ? `방금 닫힌 순환(${cycles}번째)에서` : '이번 순환에서 (아직 닫히지 않음)', hotLine, coldLine,
          // (the lowest wide screens, 640×360: the work's two parts left out — the list reached the menu button and the premise;
          // the energy bars and the graph's areas show them)
          squat() && (window.innerHeight || 400) < 370 ? '' : `팽창하며 한 일 ${grouped(b.wOut)} J, 압축하며 받은 일 ${grouped(b.wIn)} J`, `알짜 일 W = <b>${signed(wNet)} J</b>`,
          result, note];
        name(L.list, !!v.numbers, new T.Vector3(0, 0, 1.4), lines.filter(Boolean).join('<br>'));
        L.list.wantShift = undefined;
        if (v.numbers) { if (tall()) overPremise(L.list, 8, new T.Vector3(0, 2, 0)); else pin(L.list, 16, 10, new T.Vector3(0, 2, 0)); }

        // the arrows: the same books as the list (this cycle, or the one just closed)
        const on = !!v.cycleArrows, CORNER = 1.55, ZA = 1.45, len = (e) => Math.abs(e) / 1000 * PER_KJ;
        const stand = (arrow, label, x, e, intoGas, side) => {
          const show = on && Math.abs(e) >= 1, lo = new T.Vector3(x, SH, ZA), hi = new T.Vector3(x, SH + len(e), ZA);
          if (show) { if (intoGas) span(arrow, lo, hi); else span(arrow, hi, lo); } else arrow.visible = false;
          name(label, arrow.visible, new T.Vector3(x, SH + len(e) / 2, ZA), label === L.q1 ? 'Q₁' : 'Q₂');
          if (arrow.visible) beside(label, side);
        };
        stand(q1Arrow, L.q1, SPOTS.hot - CORNER, q1, q1 > 0, -1);
        stand(q2Arrow, L.q2, SPOTS.cold + CORNER, q2, q2 < 0, 1);
        const face = Y0 + h + 0.18, wa = new T.Vector3(cx + 1.2, face, 0.3), wb = new T.Vector3(cx + 1.2, face + len(wNet), 0.3);
        if (on && Math.abs(wNet) >= 1) { if (wNet > 0) span(wArrow, wa, wb); else span(wArrow, wb, wa); } else wArrow.visible = false;
        name(L.w, wArrow.visible, new T.Vector3(cx + 1.2, face + len(wNet) / 2, 0.3), 'W');
        if (wArrow.visible) beside(L.w, 1);

        // the energy bars: this cycle (Q₁ = W + Q₂ + ΔU) and the last closed one (ΔU = 0)
        const now4 = [Q1(), Wnet(), Q2(), Q1() - Q2() - Wnet()], last4 = closed ? [closed.Q1, closed.W, closed.Q2, closed.Q1 - closed.Q2 - closed.W] : null;
        const barKey = JSON.stringify([now4.map((e) => Math.round(e)), last4 && last4.map((e) => Math.round(e))]);
        if (barKey !== barsWere) { barsWere = barKey; ctx.charts.cycle.set(0, now4); ctx.charts.cycle.set(1, last4); }
      }
      let barsWere = '';
      return {
        g, labels: allLabels, toStart, advance, draw, tick, startRun,
        moving: () => true,
        handles: () => [pistonGrab, cylGrab],
        grip(found) {
          if (kind() !== 'hand') return null;
          if (found.object === pistonGrab) return settling() ? null : { kind: 'piston' };
          return found.object === cylGrab ? { kind: 'cylinder' } : null;
        },
        drag(grip, ray) {
          if (grip.kind === 'piston') {
            if (settling()) return;
            const s = along(ray, new T.Vector3(0, 0, 0), UPV); if (s === null) return;
            if (grip.off === undefined) { grip.off = (along(grip.ray0, new T.Vector3(0, 0, 0), UPV) ?? s) - (Y0 + V * PER_L); dragging = true; }
            let want = Math.round((s - grip.off - Y0) / PER_L * 10) / 10;
            if (Math.abs(want - start.V) < 0.3) want = start.V;   // (the start's volume holds the piston a little, so a cycle can be closed by hand)
            aim = Math.min(V_MAX, Math.max(V_MIN, want)); note = ''; ctx.setPlaying(true); moved = true; return;
          }
          // the cylinder along the bench (off its reservoir as soon as it moves)
          const s = along(ray, new T.Vector3(0, Y0, 0), XV); if (s === null) return;
          if (grip.off === undefined) { grip.off = (along(grip.ray0, new T.Vector3(0, Y0, 0), XV) ?? s) - cx; grip.from = cx; }
          const x = Math.min(XS, Math.max(-XS, s - grip.off));
          if (Math.abs(x - grip.from) > 0.02 && res !== null) { contact(null); track(true); }
          if (res === null) cx = x;
          moved = true;
        },
        drop(grip) {
          if (grip.kind === 'piston') { dragging = false; moved = true; return; }
          if (grip.off === undefined) return;   // (pressed and let go without moving: nothing)
          // put down at the nearest of the three places (never between them)
          const to = [SPOTS.hot, SPOTS.pad, SPOTS.cold].reduce((b, x) => (Math.abs(x - cx) < Math.abs(b - cx) ? x : b));
          cx = to; const r = resAt(to);
          if (r !== res) { contact(r); track(true); }
          if (settling()) ctx.setPlaying(true);
          moved = true;
        },
        frame() {
          if (tall()) { const r = Math.max(12, 6.0 / across(), 4.1 / upward()); view.look({ target: [0, 3.4 - 0.28 * r * upward(), 0], r, theta: 0, phi: 1.35 }); return; }
          wideLook(2.5, Math.max(12, 6.1 / across(), 6.4 / upward()), 1.33);
        },
        canGo: () => kind() !== 'hand' || settling() || dragging || Math.abs(aim - V) > 1e-9,
        state: () => ({ V, T: temp, P: P(), res, cx, books: { ...books }, Q1: Q1(), Q2: Q2(), W: Wnet(), closed, cycles, run: run && { k: run.k, done: run.done }, start }),
      };
    })();

    // ---------- which scene is on ----------
    const all = [model, cyc];
    const active = () => (isCycle(ctx.values) ? cyc : model);
    function showOnly() {
      const on = active();
      for (const one of all) { one.g.visible = one === on; if (one !== on) for (const o of one.labels) o.l.show(false); }
      ctx.key([]);
      on.frame(); moved = true;
    }
    let tallWas = tall();
    view.onUpdate(() => { if (tall() === tallWas) return false; tallWas = tall(); active().frame(); moved = true; return true; });
    view.onUpdate(() => layOut(active().labels));
    // (by hand: the play button is put out while nothing is waiting to happen)
    let playable = true;
    const checkPlayable = () => { const on = active().canGo(); if (on !== playable) { playable = on; ctx.setPlayable(on); } };
    view.onUpdate(() => { checkPlayable(); return false; });

    // dragging (no variable is set by a drag here, so there is no lock to follow)
    let grab = null;
    view.setTool({
      pick(r) { const on = active(); const found = hitOf(r, on.handles()); return found ? on.grip(found) : null; },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) { grab = grip; grip.ray0 = r.clone(); return true; },   // (where it was pressed: the hold is measured from there, so a quick drag is not cut short)
      move(r) { if (grab) active().drag(grab, r); },
      end() { const held = grab; grab = null; if (held) active().drop(held); moved = true; },
    });

    // (the frame turns off the toggles of a scene put away: set again as the student last left them when it comes back)
    const shownNow = (id) => { const v = ctx.values; return { inside: isModel(v), modelArrows: isModel(v), hue: isCycle(v), flash: isCycle(v), cycleArrows: isCycle(v) }[id]; };
    const pref = { inside: true, modelArrows: true, hue: true, flash: true, cycleArrows: true };
    function showAgain() { for (const id of Object.keys(pref)) if (shownNow(id) && !!ctx.values[id] !== pref[id]) ctx.set(id, pref[id]); }
    const halt = () => ctx.setPlaying(false);
    const was = { ...ctx.values };
    ctx.on('change', (id) => {
      moved = true;
      if (ctx.values[id] === was[id]) return;
      was[id] = ctx.values[id];
      if (id in pref && shownNow(id)) pref[id] = !!ctx.values[id];
      if (id === 'scene') { halt(); showOnly(); active().toStart(); showAgain(); checkPlayable(); return; }
      if (id === 'water' || id === 'cycle' || id === 'hot' || id === 'cold') { halt(); active().toStart(); }
      checkPlayable();
    });
    ctx.on('tick', (t, dt) => { if (dt) active().advance(dt); });
    ctx.on('play', (on) => {
      if (!on) return;
      if (active() === model) model.play();
      else cyc.startRun();
    });
    ctx.on('action', (id) => { if (id === 'reset') { ctx.setPlaying(false); active().toStart(); } });
    ctx.on('view', () => { moved = true; });
    let advWas = ctx.advanced;
    ctx.on('mode', () => {
      moved = true; if (ctx.advanced === advWas) { Object.assign(was, ctx.values); return; }
      advWas = ctx.advanced;
      if (!ctx.advanced && ctx.values.water === 'ice') ctx.set('water', 'hot');   // (ice water is the advanced mode's)
      Object.assign(was, ctx.values); halt(); active().toStart(); showAgain();
    });

    for (const one of all) one.toStart();
    ctx.seek(0);
    let framed = false, lastNow = performance.now();
    return {
      state: () => ({ model: model.state(), cyc: cyc.state() }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
        if (!framed) { framed = true; showOnly(); }
        const on = active();
        if (on === cyc) cyc.tick(dt);
        if (cameraMoved()) moved = true;   // (the lists put at a place on the screen follow a glide to a fixed view)
        if (!moved && !(on.moving && on.moving())) return false;
        moved = false;
        on.draw(); layOut(on.labels);
        return true;
      },
    };
  },
};
