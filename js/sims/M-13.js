// M-13 Elastic waves and their uses (3D). Three scenes (the user's choice, 2026-12-12):
//
// Scene 1, transverse and longitudinal waves (the textbook's activity on page 100, figures III-8 and III-9): a long spring
// lies on the bench (no friction). Its left end is held by a wooden grip that is shaken by hand, sideways (a transverse
// wave) or to and fro along the spring (a longitudinal wave); or shaken twice, or steadily, at a set frequency and
// amplitude. A ribbon is tied to the spring's middle. The right end throws nothing back. A thick spring carries a wave at
// 0.8 m/s, a thin one at 1.6 m/s; the spring is taken to be as good as zero long by itself, so the two kinds of wave go
// equally fast.
//
// Scene 2, reflection and transmission (figures III-11 and III-12, the activity on page 103): the thick spring fixed at
// its end, or on a light ring that slides on a smooth rod (a free end), or the thick and the thin spring tied together
// (the thin one's far end throws nothing back). A pulse sent from the grip comes back upside down from a fixed end and
// from a slower spring, the same way up from a free end and from a faster one; what goes on is always the same way up.
//
// Scene 3, ultrasonic testing (pages 104 and 105, the unit's opening question): a probe on a steel block sends a short
// pulse straight down; the echoes from a hidden crack and from the bottom come back to it, and the screen shows them
// against time. Depth = speed × time ÷ 2. The pulse is drawn 50,000 times slower than it goes.
//
// Both springs are worked out as one string under one tension: μ ∂²y/∂t² = F ∂²y/∂x², each spring's points v·DT apart, so
// a wave moves on exactly one point a step (no spreading, no ripples); the knot between two springs moves under the pulls
// of both. A grip that is let go goes back to the middle. Lengths are life-size: one unit of the scene is 10 cm.

import { createStage, GOLD, fix, axes, line, dot } from '../frame/stage.js';

const U = 10, TAU = Math.PI * 2;
const DT = 1 / 200;                    // one step of the wave (s)
const LONG = 1.6;                      // the spring's length (m)
const HX = -8, XE = HX + LONG * U;     // where the grip holds the spring, and its far end (scene units)
const SPEED = { thick: 0.8, thin: 1.6 };
const NAME = { thick: '굵은 용수철', thin: '가는 용수철' };
const COIL = { thick: { r: 0.35, wire: 0.03, pitch: 0.029, color: 0x9aa3b4 }, thin: { r: 0.22, wire: 0.016, pitch: 0.018, color: 0xc28a4c } };
const PULSE = 0.3;                     // one shake of scene 2: sin² over 0.3 s
const RIBBON = 0.8;                    // the ribbon: in the spring's middle (m from the grip)
const STEEL = 5900, BLOCK_W = 0.5, BLOCK_H = 0.25, BEAM = 0.02, CRACK_W = 0.05, SLOW = 5e4, SCAN = 100e-6;
const isWave = (v) => v.scene === 'wave', isBound = (v) => v.scene === 'bound', isEcho = (v) => v.scene === 'echo';
const sideways = (v) => !isWave(v) || v.way === 'side';
const COL = { v: 0x1f9d6b, go: 0x3f6fd0, fa: 0xc8392f, fb: 0x9a3fc2 };   // the medium's velocity, the wave's travel, the two forces at a boundary
const F0 = 0.64, MU = { thick: 1.0, thin: 0.25 }, PER_N = 2;   // scene 2: the springs' tension (N) and mass per length (kg/m), v = √(F/μ); force arrows, 1 N to 20 cm
const HEX = (c) => `#${c.toString(16).padStart(6, '0')}`;
const it = (text) => `<i style="font-family: Georgia, serif">${text}</i>`;
const sgn = (x, d) => (Number(x.toFixed(d)) > 0 ? '+' : '') + fix(x, d);
// the springs of each arrangement: [kind, length (m)]; the spring shaken comes first. Tied springs: the one shaken is
// the longer, so what comes back and what goes on can both be seen before the echo reaches the grip
function springsOf(v) {
  if (isWave(v)) return [[v.coil, LONG]];
  if (v.end === 'up') return [['thick', 0.6], ['thin', 1.0]];
  if (v.end === 'down') return [['thin', 1.0], ['thick', 0.6]];
  return [['thick', LONG]];
}
const joined = (v) => isBound(v) && (v.end === 'up' || v.end === 'down');
const RIGHT_LEN = { up: 1.0, down: 0.6 };
const mu2Of = (end) => (end === 'down' ? MU.thick : MU.thin);   // (the far spring's own, the basic mode's)
// (심화) the least μ₂: the pulse passed on (0.3 s long) must be clear of the far end when it is measured
const mu2Min = (v) => Math.max(0.05, Math.ceil(v.tension * (0.34 / (RIGHT_LEN[v.end] || 1)) ** 2 / 0.05 - 1e-9) * 0.05);
// [kind, length, speed]: the springs' speeds from the tension and their mass per length; the far spring looks thick
// when it is heavier than halfway (between the thick and the thin one)
function speedsOf(v) {
  const F = isBound(v) ? v.tension : F0;
  return springsOf(v).map(([kind, len], k) => {
    if (k === 1) return [v.mu2 >= 0.5 ? 'thick' : 'thin', len, Math.sqrt(F / v.mu2)];
    return [kind, len, Math.sqrt(F / MU[kind])];
  });
}
const endOf = (v) => (isBound(v) && v.end === 'fixed' ? 'fixed' : isBound(v) && v.end === 'free' ? 'free' : 'open');
// the most the grip may be shaken: sideways, its speed 2πfA at most the wave's (the spring's slope at most 1);
// to and fro, 0.6 of it (the turns would otherwise run into each other)
const ampMax = (v) => (v.way === 'push' ? Math.min(5, Math.floor(100 * 0.6 * SPEED[v.coil] / (TAU * v.freq))) : Math.min(15, Math.floor(100 * SPEED[v.coil] / (TAU * v.freq))));
const pulseMax = (v) => Math.min(12, Math.floor(100 * 1.2 * speedsOf(v)[0][2] * PULSE / Math.PI));   // (sin²: its steepest speed is πA/τ)

export default {
  premise: (v) => (isEcho(v)
    ? '강철 속에서 초음파(종파)의 속력은 5,900 m/s이고, 초음파는 탐촉자 바로 아래로 퍼지지 않고 나아간다고 봅니다. 초음파는 5만 배 느리게 보이며, 여러 번 되풀이되는 메아리는 그리지 않습니다'
    : isWave(v)
    ? '용수철은 마찰이 없는 실험대 위에 놓여 있고, 원래 길이가 매우 짧아 횡파와 종파의 속력이 같다고 봅니다. 변위가 작아 장력이 변하지 않고, 오른쪽 끝에서는 반사하지 않는다고 봅니다'
    : `용수철은 마찰이 없는 실험대 위에 놓여 있고, 장력은 ${fix(v.tension, 2)} N이며 변위가 작아 변하지 않는다고 봅니다.${v.end === 'free' ? ' 막대는 매끄럽고 막대에 끼운 고리의 질량은 무시합니다.' : v.end === 'fixed' ? '' : ' 두 용수철의 장력은 같고, 이어진 용수철의 오른쪽 끝에서는 반사하지 않는다고 봅니다.'}${v.end === 'free' ? '' : ' 힘 화살표는 1 N에 20 cm입니다'}`),
  fixedViews: ['top', 'front'],
  camera: { target: [0, 0.3, 0.6], r: 17, theta: 0, phi: 0.8, rMax: 32 },
  clock: (t, v) => (isEcho(v) ? `${(t / SLOW * 1e6).toFixed(1)} μs` : `${t.toFixed(2)} s`),
  traces: {
    p: { window: 8, range: 0.05, read: (u) => `${fix(u * 100, 1)} cm` },
  },
  stepTime: 0.05,
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'wave',
        options: [{ id: 'wave', label: '횡파와 종파' }, { id: 'bound', label: '반사와 투과' }, { id: 'echo', label: '초음파 비파괴 검사' }] },
      { id: 'way', label: '흔드는 방향', kind: 'choice', value: 'side', when: isWave, options: [{ id: 'side', label: '옆으로 (횡파)' }, { id: 'push', label: '앞뒤로 (종파)' }] },
      { id: 'coil', label: '용수철', kind: 'choice', value: 'thick', when: isWave, options: [{ id: 'thick', label: '굵은 용수철' }, { id: 'thin', label: '가는 용수철' }] },
      { id: 'freq', label: '진동수', kind: 'slider', min: (v) => (v.coil === 'thin' ? 1.25 : 1), max: 3, step: 0.25, value: 1, unit: ' Hz', digits: 2, when: isWave },
      { id: 'amp', label: '진폭', kind: 'slider', min: 1, max: ampMax, step: 1, value: 10, unit: ' cm', when: isWave },
      { id: 'end', label: '끝과 연결', kind: 'choice', value: 'fixed', when: isBound,
        options: [{ id: 'fixed', label: '고정단' }, { id: 'free', label: '자유단' }, { id: 'up', label: '굵은 → 가는 용수철' }, { id: 'down', label: '가는 → 굵은 용수철' }] },
      { id: 'pamp', label: '흔드는 폭', kind: 'slider', min: 2, max: pulseMax, step: 1, value: 8, unit: ' cm', when: isBound },
      { id: 'tension', label: '장력 F', kind: 'slider', min: 0.32, max: 1.28, step: 0.04, value: F0, unit: ' N', digits: 2, advanced: true, when: isBound },
      { id: 'mu2', label: '오른쪽 용수철의 선밀도 μ₂', kind: 'slider', min: mu2Min, max: 2, step: 0.05, value: MU.thin, unit: ' kg/m', digits: 2, advanced: true, when: joined },
    ],
    graph: [
      { id: 'pt', label: '리본의 변위–시간', kind: 'graph', x: '시간', when: (v) => isWave(v) && v.way === 'side', plots: [{ y: '변위 (뒤쪽 +)', trace: 'p' }] },
      { id: 'pt2', label: '리본의 변위–시간', kind: 'graph', x: '시간', when: (v) => isWave(v) && v.way === 'push', plots: [{ y: '변위 (오른쪽 +)', trace: 'p' }] },
      { id: 'snap', label: '변위–위치', kind: 'graph', picture: 'snap', when: (v) => isBound(v) || (isWave(v) && v.way === 'side') },
      { id: 'snap2', label: '변위–위치', kind: 'graph', picture: 'snap', advanced: true, when: (v) => isWave(v) && v.way === 'push' },
      { id: 'scan', label: '받은 신호–시간', kind: 'graph', picture: 'scan', when: isEcho },
      { id: 'rt', label: '반사율·투과율–속력의 비', kind: 'graph', picture: 'rt', advanced: true, when: joined },
    ],
    time: [
      { id: 'reset', label: '처음으로', kind: 'action' },
      { id: 'slow', label: '느리게', kind: 'toggle' },
      { id: 'step', label: '한 단계씩', kind: 'action' },
      { id: 'twice', label: '2번 흔들기', kind: 'action', when: isWave },
      { id: 'steady', label: '계속 흔들기', kind: 'toggle', when: isWave },
      { id: 'once', label: '한 번 흔들기', kind: 'action', when: isBound },
      { id: 'send', label: '초음파 보내기', kind: 'action', when: isEcho },
    ],
    layers: [
      { id: 'velocity', label: '속도 화살표', kind: 'toggle', when: isWave },
      { id: 'points', label: '여러 점의 속도', kind: 'toggle', when: isWave },
      { id: 'marks', label: '마루·골, 밀·소와 파장', kind: 'toggle', when: isWave },
      { id: 'names', label: '입사파·반사파·투과파', kind: 'toggle', value: true, when: isBound },
      { id: 'split', label: '변위–위치에 입사파·반사파 따로', kind: 'toggle', advanced: true, when: isBound },
      { id: 'force', label: '경계에서 주고받는 힘', kind: 'toggle', when: (v) => isBound(v) && v.end !== 'free' },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      { id: 'log', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isWave,
        text: '"2번 흔들기"를 할 때마다 한 줄씩 적습니다. 걸린 시간은 손이 흔들기 시작한 때부터 파동이 오른쪽 끝에 닿은 때까지, 파장은 멈춘 순간의 모습에서, 주기는 리본이 한 번 진동하는 데 걸린 시간으로 잽니다.',
        columns: [{ label: '종류' }, { label: '길이', unit: 'm' }, { label: '걸린 시간', unit: 's' }, { label: '속력', unit: 'm/s', result: true }, { label: '파장', unit: 'm' }, { label: '주기', unit: 's' }, { label: '파장 ÷ 주기', unit: 'm/s', result: true }] },
      { id: 'think', label: '생각해 볼 것', kind: 'note', when: isWave,
        text: '① 리본은 파동을 따라 오른쪽으로 옮겨 가나요? 리본이 진동하는 방향과 파동이 나아가는 방향을 횡파와 종파에서 비교해 보세요.<br>② 리본의 주기와 손잡이를 흔드는 주기를 비교해 보세요.<br>③ 기록 표에서 속력과 파장 ÷ 주기를 비교해 보세요. 파동의 속력, 파장, 진동수는 어떤 관계인가요?<br>④ 같은 용수철에서 진동수를 2배로 하면 파장과 속력은 어떻게 달라지나요? 용수철을 바꾸면 어떤가요?<br>⑤ 굵은 용수철을 2 Hz로 계속 흔들면 파장은 몇 m일까요? 리본이 진동하기 시작한 뒤 5초 동안 리본은 몇 번 진동할까요?' },
      { id: 'boundThink', label: '생각해 볼 것', kind: 'note', when: isBound,
        text: '① 고정단과 자유단에서 반사파는 입사파와 같은 쪽인가요, 반대쪽인가요?<br>② 굵은 → 가는 용수철과 가는 → 굵은 용수철에서 반사파와 투과파는 입사파와 같은 쪽인가요?<br>③ 고정단에서 기둥이 받는 힘과 용수철이 받는 힘을 비교해 보세요. 반사파가 뒤집히는 것과 어떤 관계가 있을까요?' },
      { id: 'boundThink2', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isBound,
        text: '① 굵은 → 가는 용수철에서 투과파의 진폭은 입사파보다 큽니다. 에너지 보존과 어긋나지 않을까요? 잰 R + T를 확인해 보세요.<br>② μ₂를 아주 크게 하거나 아주 작게 하면 반사파는 고정단과 자유단 중 어느 쪽의 반사파를 닮아 가나요?<br>③ 장력만 바꾸면 반사 비율 r은 달라지나요? 식으로 그 까닭을 설명해 보세요.' },
      { id: 'echoLog', label: '기록 표', kind: 'table', rows: 10, when: isEcho,
        text: '초음파를 보낼 때마다 한 줄씩 적습니다. 위치는 강철 덩어리의 왼쪽 끝에서 탐촉자 가운데까지, 메아리 시간은 초음파를 보낸 때부터 메아리가 돌아온 때까지입니다.',
        columns: [{ label: '탐촉자 위치', unit: 'cm' }, { label: '메아리 시간', unit: 'μs' }, { label: '반사한 곳까지 거리', unit: 'cm', result: true }] },
      { id: 'echoThink', label: '생각해 볼 것', kind: 'note', when: isEcho,
        text: '① 거리 = 음속 × 시간 차 ÷ 2에서 2로 나누는 까닭은 무엇일까요?<br>② 균열이 없는 곳에서 돌아온 메아리로 강철 덩어리의 두께를 구해 보세요.<br>③ 탐촉자를 옮겨 가며 기록 표를 채우고, 균열이 어디에 얼마나 깊이 있는지 찾아보세요. 찾은 뒤 "정답 보기"로 확인해 보세요.<br>④ 탐촉자의 일부만 균열 위에 있으면 메아리는 어떻게 되나요?' },
      { id: 'crack', label: '균열 새로 놓기', kind: 'action', when: isEcho },
      { id: 'answer', label: '정답 보기', kind: 'action', when: isEcho },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('탄성파', 60, 96);
    g.font = 'italic 52px Georgia, serif'; g.fillText('v =', 520, 96); g.fillText('= fλ', 720, 96);
    g.font = 'italic 40px Georgia, serif'; g.fillText('λ', 650, 72); g.fillText('T', 648, 124);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(630, 86); g.lineTo(690, 86); g.stroke();
    g.lineWidth = 5; g.beginPath();
    for (let k = 0; k <= 120; k++) { const x = 80 + k * 7, y = 230 - 45 * Math.sin(k / 120 * TAU * 2); if (k) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
    g.lineWidth = 4;
    for (let k = 0; k < 44; k++) { const x = 80 + k * 19 + 8 * Math.sin(k / 44 * TAU * 2); g.beginPath(); g.moveTo(x, 300); g.lineTo(x, 360); g.stroke(); }
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl, canvasTexture } = kit;
    if (world.userData.things) world.userData.things.visible = false;   // (the whole bench is needed)
    let moved = true;
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, pin, overPremise, layOut, along, hitOf, cameraMoved } = S;
    const V = () => ctx.values;
    const M = {
      wood: mat(0xc39a66, { roughness: 0.7 }), cap: mat(0xd9a93a), dark: mat(0x3a4057), steel: mat(0x9aa1b1, { roughness: 0.45, metalness: 0.45 }),
      red: mat(0xd23b3b), block: mat(0xb7bcc6, { roughness: 0.35, metalness: 0.55 }), probe: mat(0x2f3446), knot: mat(0x5a4632),
      grip: new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
      groove: new T.MeshBasicMaterial({ color: 0x1d2440, transparent: true, opacity: 0.35, depthWrite: false }),
    };
    const RIGHT = new T.Vector3(1, 0, 0), BACK = new T.Vector3(0, 0, -1);
    let playingNow = false;

    // ==================== the springs (scenes 1 and 2) ====================
    // Each spring is drawn as its turns: a ring for each, where the spring is and square to it (one mesh of many copies).
    const rig = new T.Group(); world.add(rig);
    const coils = {};
    for (const kind of ['thick', 'thin']) {
      const c = COIL[kind], most = Math.ceil(LONG / c.pitch) + 2;
      const mesh = new T.InstancedMesh(new T.TorusGeometry(c.r, c.wire, 6, 26).rotateY(Math.PI / 2), mat(c.color, { roughness: 0.4, metalness: 0.5 }), most);
      mesh.castShadow = true; mesh.frustumCulled = false; mesh.count = 0; rig.add(mesh);
      coils[kind] = mesh;
    }
    const ribbon = new T.Group(); rig.add(ribbon);
    const ribbonGrip = add(ribbon, box(0.9, 1.2, 1.2), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }), 0, 0, 0, false, false);
    add(ribbon, box(0.06, 0.05, 0.3), M.red, 0, 0, 0); add(ribbon, box(0.06, 0.04, 0.22), M.red, 0, -0.05, 0.12).rotation.x = 0.6; add(ribbon, box(0.06, 0.04, 0.22), M.red, 0, -0.05, -0.12).rotation.x = -0.6;
    const knot = add(rig, new T.SphereGeometry(0.1, 14, 10), M.knot, 0, 0, 0);
    const knotGrip = add(knot, box(1.2, 1.4, 1.6), M.grip, 0, 0, 0, false, false);   // (scene 2: pressed, the next end)
    // the grip: a wooden peg with a gold cap, and a faint groove on the bench along the line it may be moved on
    const peg = new T.Group(); rig.add(peg);
    add(peg, cyl(0.16, 0.16, 1.0, 20), M.wood, 0, 0.5, 0); add(peg, cyl(0.19, 0.19, 0.12, 20), M.cap, 0, 1.06, 0);
    const pegGrip = add(peg, box(1.4, 1.8, 1.4), M.grip, 0, 0.6, 0, false, false);
    const grooveSide = add(rig, box(0.07, 0.004, 3.3), M.groove, HX, 0.003, 0, false, false);
    const grooveLong = add(rig, box(1.3, 0.004, 0.07), M.groove, HX, 0.003, 0, false, false);
    // the far ends: one that throws nothing back (a dark box the spring goes into), a fixed post, a smooth rod with a ring
    const openEnd = new T.Group(); rig.add(openEnd);
    add(openEnd, box(0.9, 1.0, 3.8), M.dark, 0.45, 0.5, 0);
    const fixedEnd = new T.Group(); rig.add(fixedEnd); fixedEnd.position.x = XE;
    add(fixedEnd, box(0.8, 0.1, 0.8), M.dark, 0.25, 0.05, 0); add(fixedEnd, cyl(0.09, 0.09, 1.3, 14), M.steel, 0.12, 0.65, 0);
    const freeEnd = new T.Group(); rig.add(freeEnd); freeEnd.position.x = XE + 0.08;
    add(freeEnd, cyl(0.035, 0.035, 4.2, 12).rotateX(Math.PI / 2), M.steel, 0, COIL.thick.r, 0);
    for (const z of [-2.1, 2.1]) add(freeEnd, box(0.16, COIL.thick.r + 0.12, 0.16), M.dark, 0, (COIL.thick.r + 0.12) / 2, z);
    const freeRing = add(freeEnd, new T.TorusGeometry(0.075, 0.022, 8, 18), M.steel, 0, COIL.thick.r, 0);
    const endGrip = add(rig, box(1.6, 1.8, 4.4), M.grip, XE + 0.4, 0.9, 0, false, false);
    // the tape measure in front of the spring (scene 1): 0 at the grip, to 160 cm
    const tape = add(rig, new T.PlaneGeometry(LONG * U, 0.5).rotateX(-Math.PI / 2), mat(0xffffff, { map: canvasTexture(2048, 64, (g, w, h) => {
      g.fillStyle = '#f2d675'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#4a3f1c';
      g.font = '700 26px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'bottom';
      for (let c = 0; c <= 160; c++) {
        const x = c / 160 * (w - 4) + 2, long = c % 10 === 0 ? 0.5 : c % 5 === 0 ? 0.32 : 0.18;
        g.lineWidth = c % 10 === 0 ? 3 : 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h * long); g.stroke();
        if (c % 10 === 0 && c > 0 && c < 160) g.fillText(String(c), x, h - 2);
      }
    }) }), 0, 0.004, 2.3, false, true);

    // ==================== the medium ====================
    // y: displacement (m) of each point — sideways (+ to the back of the bench) or along the spring (+ to the right);
    // yp: one step before. parts: the springs from the grip, each { kind, a, b (m), i0 (its first point), dx }.
    // J: the knot's point (two springs). The tension is 1 and μ = 1/v², so only the speeds matter.
    const med = { parts: [], N: 0, J: -1, y: null, yp: null, yn: null, draw: null, t: 0, acc: 0, kJ: 0 };
    function build() {
      const v = V(); let at = 0, i = 0;
      med.parts = speedsOf(v).map(([kind, len, sp]) => {
        const dx = sp * DT, n = Math.round(len / dx), part = { kind, a: at, b: at + n * dx, i0: i, dx, n, v: sp };
        at = part.b; i += n; return part;
      });
      med.N = i; med.J = med.parts.length > 1 ? med.parts[0].n : -1;
      for (const k of ['y', 'yp', 'yn', 'draw']) med[k] = new Float64Array(med.N + 1);
      if (med.J > 0) {   // the knot's share of the two springs' mass, (μ₁Δx₁ + μ₂Δx₂)/2
        const [p, q] = med.parts, m = (p.dx / p.v ** 2 + q.dx / q.v ** 2) / 2;
        med.kJ = DT * DT / m; med.dxL = p.dx; med.dxR = q.dx;
      }
      med.t = 0; med.acc = 0; med.end = endOf(v);
      med.inc = new Float64Array(med.parts[0].n + 1); med.incp = new Float64Array(med.parts[0].n + 1);
    }
    // where a point of the spring (m from the grip) is now: its displacement and the spring's slope there
    function sample(x) {
      const parts = med.parts, p = parts.find((one) => x <= one.b + 1e-9) || parts[parts.length - 1];
      const f = Math.min(p.n - 1e-9, Math.max(0, (x - p.a) / p.dx)), k = Math.floor(f), w = f - k, Y = med.draw, i = p.i0 + k;
      return { d: Y[i] + (Y[i + 1] - Y[i]) * w, slope: (Y[i + 1] - Y[i]) / p.dx, part: p };
    }

    // ==================== the grip ====================
    // mode: rest (going back to the middle), drag (following the pointer), twice / steady (shaken at the set frequency, its
    // turn ph added up as it goes, so a new frequency carries on from where it is), once (one pulse, scene 2).
    // When following, it moves like a stiff spring towards where it is wanted, never faster than the spring allows.
    // (심화, two springs: the far spring's look follows μ₂, so they are called by where they are)
    const partName = (k) => (ctx.advanced && med.J > 0 ? (k ? '오른쪽 용수철' : '왼쪽 용수철') : NAME[med.parts[k].kind]);
    const hand = { y: 0, v: 0, goal: 0, mode: 'rest', ph: 0, amp: 0, t0: 0, first: 0, pamp: 0 };   // (pamp: the pulse's height, m, as sent)
    const speedIn = () => med.parts[0]?.v || SPEED.thick;
    const handLimit = () => (sideways(V()) ? 1 : 0.6) * speedIn();
    const handRange = () => (sideways(V()) ? 0.15 : 0.05);
    function handStep() {   // the grip's place one step on
      const v = V(), t = med.t + DT;
      if (hand.mode === 'twice' || hand.mode === 'steady') {
        const A = v.amp / 100, ramp = 0.2 * DT;   // (a new amplitude is taken up gently)
        hand.amp += Math.max(-ramp, Math.min(ramp, A - hand.amp));
        hand.ph += TAU * v.freq * DT;
        if (hand.mode === 'twice' && hand.ph >= 2 * TAU - 1e-9) { hand.mode = 'rest'; hand.y = 0; hand.v = 0; return; }
        hand.y = hand.amp * Math.sin(hand.ph); hand.v = hand.amp * TAU * v.freq * Math.cos(hand.ph); return;
      }
      if (hand.mode === 'once') {
        const s = t - hand.t0;
        if (s >= PULSE) { hand.mode = 'rest'; hand.y = 0; hand.v = 0; return; }
        const A = hand.pamp; hand.y = A * Math.sin(Math.PI * s / PULSE) ** 2; hand.v = A * Math.PI / PULSE * Math.sin(TAU * s / PULSE); return;
      }
      const goal = hand.mode === 'drag' ? hand.goal : 0, W = 25, lim = handLimit();
      hand.v += (W * W * (goal - hand.y) - 2 * W * hand.v) * DT;
      hand.v = Math.max(-lim, Math.min(lim, hand.v)); hand.y += hand.v * DT;
      if (hand.mode === 'rest' && Math.abs(hand.y) < 1e-6 && Math.abs(hand.v) < 1e-5) { hand.y = 0; hand.v = 0; }
    }

    // ==================== stepping ====================
    function step() {
      const { y, yp, yn, N, J } = med;
      for (let i = 1; i < N; i++) yn[i] = y[i + 1] + y[i - 1] - yp[i];
      if (J > 0) yn[J] = 2 * y[J] - yp[J] + med.kJ * ((y[J + 1] - y[J]) / med.dxR + (y[J - 1] - y[J]) / med.dxL);
      handStep(); yn[0] = hand.y;
      // (the wave from the grip alone, as on a spring with no boundary: with one point a step, it is the grip's motion
      // carried one point on each step — the part of the spring's shape that is not reflected)
      const inc = med.incp; inc.set(med.inc.subarray(0, inc.length - 1), 1); inc[0] = hand.y; med.incp = med.inc; med.inc = inc;
      yn[N] = med.end === 'fixed' ? 0 : med.end === 'free' ? 2 * y[N - 1] - yp[N] : y[N - 1];
      med.yp = y; med.y = yn; med.yn = yp; med.t += DT;
    }
    let fresh = true, stopSoon = false, tipTime = 0, revealed = false;
    let ribbonAt = RIBBON;
    const ribbonY = (Y = med.y) => { const p = med.parts[0]; return Y[p.i0 + Math.round((ribbonAt - p.a) / p.dx)]; };
    // A run shaken twice is measured the way the textbook's activity does (scene 1): the time from when the grip starts
    // to when the wave reaches the far end (each when it first moves 5 % of the amplitude), the period between two
    // highest points of the ribbon, and the wavelength from the spring's shape when the run stops.
    const meas = { on: false, th: 0, start: null, arrive: null, rib: [], peaks: [] };
    function measure() {
      if (!meas.on) return;
      const tPrev = med.t - DT, cross = (a, b) => tPrev + DT * (meas.th - Math.abs(a)) / (Math.abs(b) - Math.abs(a));
      if (meas.start === null && Math.abs(med.y[0]) >= meas.th) meas.start = cross(med.yp[0], med.y[0]);
      if (meas.arrive === null && Math.abs(med.y[med.N]) >= meas.th) meas.arrive = cross(med.yp[med.N], med.y[med.N]);
      const r3 = meas.rib; r3.push(ribbonY()); if (r3.length > 3) r3.shift();
      if (r3.length === 3 && r3[1] > r3[0] && r3[1] >= r3[2] && r3[1] > meas.th) {   // a highest point: the parabola through three steps
        const d = r3[0] - 2 * r3[1] + r3[2]; meas.peaks.push(tPrev + (d ? 0.5 * DT * (r3[0] - r3[2]) / d : 0));
      }
    }
    // the wavelength in the spring's shape: between two neighbouring crests (compressions), or, where only one is on the
    // spring, twice from a crest to the next trough (rarefaction)
    function wavelength(Y = med.y) {
      const p = med.parts[0], side = sideways(V()), n = p.n, f = [];
      for (let i = 0; i < n; i++) f.push(side ? Y[i] : -(Y[i + 1] - Y[i]) / p.dx);   // (to and fro: how much the turns are squeezed)
      const big = Math.max(...f.map(Math.abs)) * 0.5, hi = [], lo = [];
      for (let i = 1; i < f.length - 1; i++) {
        const dd = f[i - 1] - 2 * f[i] + f[i + 1], x = (i + (dd ? 0.5 * (f[i - 1] - f[i + 1]) / dd : 0)) * p.dx;
        // (a true crest has its neighbours nearly as high: one at the cut end of a run shaken twice does not)
        const smooth = Math.min(f[i - 1] / f[i], f[i + 1] / f[i]) > 0.9;
        if (smooth && f[i] > big && f[i] >= f[i - 1] && f[i] > f[i + 1]) hi.push(x);
        if (smooth && f[i] < -big && f[i] <= f[i - 1] && f[i] < f[i + 1]) lo.push(x);
      }
      return { hi, lo };
    }
    // (to and fro, rarefactions first: a run shaken twice begins and ends with a compression cut short at the train's ends)
    function spacing({ hi, lo }, push = !sideways(V())) {
      if (push && lo.length > 1) return lo[1] - lo[0];
      if (push && hi.length && lo.length) { const x = lo[0], h = hi.reduce((m, one) => (Math.abs(one - x) < Math.abs(m - x) ? one : m)); return 2 * Math.abs(h - x); }
      if (hi.length > 1) return hi[1] - hi[0];
      if (lo.length > 1) return lo[1] - lo[0];
      if (hi.length && lo.length) return 2 * Math.abs(hi[0] - lo[0]);
      return null;
    }
    function logRun() {
      const v = V(), time = meas.arrive !== null && meas.start !== null ? meas.arrive - meas.start : null, lam = spacing(wavelength());
      const T0 = meas.peaks.length > 1 ? meas.peaks[1] - meas.peaks[0] : null, dash = '—';
      ctx.tables.log?.add([sideways(v) ? '횡파' : '종파', fix(LONG, 2), time ? fix(time, 2) : dash, time ? fix(LONG / time, 2) : dash,
        lam ? fix(lam, 2) : dash, T0 ? fix(T0, 2) : dash, lam && T0 ? fix(lam / T0, 2) : dash]);
      meas.on = false; lastRun = { time };
    }
    let lastRun = null;
    // (scene 2, 심화) the pulse sent by the button, measured: its energy once it has left the grip, then, once it is
    // clear of the boundary on both sides, the reflected and passed-on parts' biggest displacement and energy.
    // Energy: ½ m (velocity)² at each point and ½ F (stretch)²/Δx for each piece (here F = 1 and μ = 1/v²; the ratios
    // do not depend on that).
    const bm = { Ein: null, res: null };
    function energyOf(i0, i1) {
      const { y, yp, parts, J } = med; let E = 0;
      for (let i = i0; i <= i1; i++) {
        const p = parts.find((one) => i <= one.i0 + one.n) || parts[parts.length - 1];
        const m = i === J ? DT * DT / med.kJ : p.dx / p.v ** 2, u = (y[i] - yp[i]) / DT;
        E += (i === i0 || i === i1 ? 0.5 : 1) * 0.5 * m * u * u;   // (a point at the edge of the range: half of it)
        if (i < i1) { const q = parts.find((one) => i < one.i0 + one.n) || p, d = (y[i + 1] + yp[i + 1] - y[i] - yp[i]) / 2; E += 0.5 * d * d / q.dx; }
      }
      return E;
    }
    const peakOf = (i0, i1) => { let best = 0; for (let i = i0; i <= i1; i++) if (Math.abs(med.y[i]) > Math.abs(best)) best = med.y[i]; return best; };
    function measureBound() {
      if (!pulseRun) return;
      const p0 = med.parts[0], edge = med.J > 0 ? med.J : med.N, A = hand.pamp;
      if (bm.Ein === null && med.t >= PULSE + 0.02 - 1e-9) bm.Ein = energyOf(0, edge);
      if (bm.Ein !== null && !bm.res && med.t >= p0.b / p0.v + PULSE + 0.02 - 1e-9) {
        bm.res = { r: peakOf(0, edge) / A, R: energyOf(0, edge) / bm.Ein };
        if (med.J > 0) Object.assign(bm.res, { t: peakOf(med.J, med.N) / A, T: energyOf(med.J, med.N) / bm.Ein });
      }
    }
    function record() {   // the ribbon's displacement, every 0.01 s
      measure();
      if (Math.round(med.t / DT) % 2) return;
      ctx.traces.p.add(med.t, ribbonY());
    }
    function advance(dt) {
      const v = V();
      if (isEcho(v)) {
        if (!echo.on) { echo.idle = true; ctx.seek(echo.t * SLOW); return; }   // (finished: the clock stays; a step after this sends it again)
        echo.t = Math.min(SCAN, echo.t + dt / SLOW);
        if (echo.t >= SCAN) { echo.on = false; stopSoon = true; logEcho(); }
        ctx.seek(echo.t * SLOW); moved = true; return;
      }
      // (acc: the clock's time less the computation's, from −DT to 0 after stepping: the computation is never behind the
      // clock, and the spring is drawn at the clock's time, between its last two steps)
      med.acc += dt;
      while (med.acc > 1e-9) {
        med.acc -= DT; step(); if (isWave(v)) record(); else measureBound();
        // shaken twice: it stops once both shakes are done and the front has reached the far end; one pulse: before what comes back
        // reaches the grip again
        if (hand.first && med.t - hand.t0 >= hand.first - 1e-9) {
          // (scene 2 started by the play button: the same pulse again from the start, until paused)
          if (loop && isBound(v)) { shake('once'); loop = true; } else { hand.first = 0; stopSoon = true; if (meas.on) logRun(); }
          med.acc = 0; break;
        }
      }
      blend(); ctx.seek(med.t + med.acc); moved = true;
    }
    function blend() {   // the spring as drawn: between the last two steps, as far as the time left over goes
      const f = Math.max(0, Math.min(1, 1 + med.acc / DT)), { y, yp, draw } = med;
      for (let i = 0; i < draw.length; i++) draw[i] = yp[i] + (y[i] - yp[i]) * f;
    }

    // ==================== scene 3: the probe on the steel block ====================
    const ut = new T.Group(); world.add(ut);
    const BW = BLOCK_W * U, BH = BLOCK_H * U, BD = 1.6;
    add(ut, box(BW, BH, BD), M.block, 0, BH / 2, 0);
    // the picture of the pulse on the block's front face (drawn over it, a canvas redrawn while it runs)
    const faceCv = document.createElement('canvas'); faceCv.width = 1024; faceCv.height = 512;
    const faceTex = new T.CanvasTexture(faceCv); faceTex.colorSpace = T.SRGBColorSpace;
    add(ut, new T.PlaneGeometry(BW, BH), new T.MeshBasicMaterial({ map: faceTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, BH / 2, BD / 2 + 0.005, false, false);
    // a ruler along the top near the front: 0 at the block's left end, to 50 cm
    add(ut, new T.PlaneGeometry(BW, 0.32).rotateX(-Math.PI / 2), mat(0xffffff, { map: canvasTexture(1024, 64, (g, w, h) => {
      g.fillStyle = '#f2d675'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#4a3f1c';
      g.font = '700 22px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
      const n = Math.round(BLOCK_W * 100);
      for (let c = 0; c <= n; c++) {
        const x = c / n * (w - 4) + 2, long = c % 10 === 0 ? 0.45 : c % 5 === 0 ? 0.3 : 0.16;
        g.lineWidth = c % 10 === 0 ? 3 : 1.5; g.beginPath(); g.moveTo(x, h); g.lineTo(x, h * (1 - long)); g.stroke();
        if (c % 10 === 0 && c > 0 && c < n) g.fillText(String(c), x, 2);
      }
    }) }), 0, BH + 0.004, BD / 2 - 0.2, false, true);
    const probe = new T.Group(); ut.add(probe);
    add(probe, cyl(0.16, 0.16, 0.45, 24), M.probe, 0, BH + 0.225, 0); add(probe, cyl(0.06, 0.06, 0.5, 10), M.dark, 0, BH + 0.65, 0);
    const probeGrip = add(probe, box(1.0, 1.4, 1.4), M.grip, 0, BH + 0.5, 0, false, false);
    // the tester: a box with a screen that draws what the probe receives against time
    // (beside the block on a wide screen; on an upright one, standing behind it)
    const DEV = { x: 5.0, y: 1.0, z: -2.0 }, dev = new T.Group(); ut.add(dev);
    const STAND = 1.6, stand = add(dev, box(1.6, STAND, 0.7), M.dark, 0, -STAND / 2, 0);
    const placeDevice = () => { stand.visible = tall(); return tall() ? dev.position.set(0.3, STAND, -2.6) : dev.position.set(DEV.x, 0, DEV.z); };
    add(dev, kit.roundedBox(3.0, 2.0, 1.0, 0.06), M.dark, 0, DEV.y, 0);
    const devCv = document.createElement('canvas'); devCv.width = 600; devCv.height = 360;
    const devTex = new T.CanvasTexture(devCv); devTex.colorSpace = T.SRGBColorSpace;
    add(dev, new T.PlaneGeometry(2.7, 1.62), new T.MeshBasicMaterial({ map: devTex }), 0, DEV.y + 0.06, 0.56, false, false);
    const cable = new T.Mesh(new T.BufferGeometry(), M.dark); ut.add(cable);
    let cableAt = null;
    function lay() {   // the probe's cable, laid again when the probe moves
      const at = `${echo.px}:${dev.position.x}`; if (cableAt === at) return; cableAt = at;
      const x = echo.px * U, d = dev.position, pts = tall()
        ? [new T.Vector3(x, BH + 0.9, 0), new T.Vector3(x + 0.2, BH + 1.5, -0.6), new T.Vector3(d.x + 1.7, d.y + 1.2, d.z + 0.3), new T.Vector3(d.x + 1.5, d.y + 0.6, d.z)]
        : [new T.Vector3(x, BH + 0.9, 0), new T.Vector3(x + 0.3, BH + 1.4, -0.4), new T.Vector3(d.x - 1.9, 1.2, d.z + 0.2), new T.Vector3(d.x - 1.5, 0.6, d.z)];
      cable.geometry.dispose(); cable.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, 0.03, 6, false);
    }
    // echo: the time since the pulse left (s, real), whether it is running; px: the probe's middle (m from the block's
    // middle); the crack: its depth and middle (m)
    const echo = { t: 0, on: false, px: -0.17, depth: 0.12, cx: 0.08 };
    function newCrack() {
      echo.depth = Math.round((0.04 + Math.random() * 0.16) * 1000) / 1000;   // 4 to 20 cm, to the millimetre
      echo.cx = Math.round((-0.12 + Math.random() * 0.31) * 1000) / 1000;    // (the probe starts at the left, off it)
      revealed = false;
    }
    const shadeOf = () => { const lo = Math.max(echo.px - BEAM / 2, echo.cx - CRACK_W / 2), hi = Math.min(echo.px + BEAM / 2, echo.cx + CRACK_W / 2); return Math.max(0, hi - lo) / BEAM; };
    // what the probe receives: its own pulse as it leaves, the crack's echo (the part of the beam the crack stands in),
    // the bottom's (the rest). Envelopes only, 0.4 μs wide.
    function echoes() {
      const f = shadeOf(), list = [[0, 1]];
      if (f > 0.001) list.push([2 * echo.depth / STEEL, 0.9 * f]);
      if (f < 0.999) list.push([2 * BLOCK_H / STEEL, 0.8 * (1 - f)]);
      return list;
    }
    const fromLeft = () => Math.round((echo.px + BLOCK_W / 2) * 1000) / 10;   // the probe's middle, cm from the left end
    function logEcho() {
      const back = echoes().slice(1).map(([t0]) => t0);
      ctx.tables.echoLog?.add([fix(fromLeft(), 1), back.map((t0) => fix(t0 * 1e6, 1)).join(' / '), back.map((t0) => fix(STEEL * t0 / 2 * 100, 1)).join(' / ')]);
    }
    const signal = (t, list) => list.reduce((s, [t0, a]) => s + a * Math.exp(-(((t - t0) / 0.4e-6) ** 2)), 0);
    function paintFace() {
      const g = faceCv.getContext('2d'), W = faceCv.width, H = faceCv.height, sx = W / BLOCK_W, sy = H / BLOCK_H;
      g.clearRect(0, 0, W, H);
      const X = (x) => (x + BLOCK_W / 2) * sx;
      if (revealed) { g.fillStyle = '#1b1d22'; g.fillRect(X(echo.cx - CRACK_W / 2), echo.depth * sy - 5, CRACK_W * sx, 10); }
      if (echo.t <= 0 && !echo.on) { faceTex.needsUpdate = true; return; }
      const zf = STEEL * echo.t, band = 0.01, x0 = Math.round(X(echo.px - BEAM / 2)), x1 = Math.round(X(echo.px + BEAM / 2));
      g.fillStyle = 'rgba(255, 236, 170, 0.28)'; g.fillRect(x0, 0, x1 - x0, H);   // (the beam's path)
      const bar = (c, top) => { const a = Math.max(0, top), b = Math.min(BLOCK_H, top + band); if (b > a) g.fillRect(c, a * sy, 1, (b - a) * sy); };
      g.fillStyle = '#ffcf3a';
      for (let c = x0; c < x1; c++) {
        const x = c / sx - BLOCK_W / 2, inCrack = Math.abs(x - echo.cx) <= CRACK_W / 2, stop = inCrack ? echo.depth : BLOCK_H;
        if (zf - band < stop) bar(c, Math.min(zf, stop) - band);           // going down
        if (zf > stop && zf < 2 * stop + band) bar(c, 2 * stop - zf);       // coming back up
      }
      faceTex.needsUpdate = true;
    }
    // the received signal against time, 0 to 100 μs (the tester's screen and the graph panel)
    function paintScan(g, w, h, size, onDevice) {
      const list = echoes(), now = echo.t;
      const a = axes(g, w, h, size, { x0: 0, x1: SCAN * 1e6, y0: 0, y1: 1.2, xTicks: [0, 20, 40, 60, 80, 100], yTicks: [], fx: (x) => fix(x, 0), xName: '시간 (μs)', yName: onDevice ? '' : '받은 신호' });
      if (now <= 0) return a;
      const pts = []; for (let k = 0; k <= 400; k++) { const t = k / 400 * SCAN; if (t > now) break; pts.push([t * 1e6, signal(t, list)]); }
      line(g, pts, a.px, a.py, '#8fe39a', 2);
      g.strokeStyle = 'rgba(232, 200, 120, 0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(a.px(now * 1e6), a.top); g.lineTo(a.px(now * 1e6), a.bottom); g.stroke();
      return a;
    }
    let devKey = '';
    function paintDevice() {
      const key = `${echo.t.toFixed(9)}:${echo.px}:${echo.depth}:${echo.cx}`; if (key === devKey) return; devKey = key;
      const g = devCv.getContext('2d'), w = devCv.width, h = devCv.height;
      g.fillStyle = '#16201a'; g.fillRect(0, 0, w, h);
      g.font = '22px "Noto Serif KR", serif'; paintScan(g, w, h, 22, true);
      devTex.needsUpdate = true;
    }

    // ==================== names, the list of values ====================
    const L = { list: labelOf(true, 0), grip: labelOf(false, 0.1), end: labelOf(false, 0.1), a: labelOf(false, 0), b: labelOf(false, 0), ribbon: labelOf(false, 0.1),
      hi: labelOf(false, 0.05), lo: labelOf(false, 0.05), lam: labelOf(false, 0.05), inc: labelOf(false, 0.05), ref: labelOf(false, 0.05), tra: labelOf(false, 0.05), fa: labelOf(false, 0.05), fb: labelOf(false, 0.05),
      probe: labelOf(false, 0.1), dev: labelOf(false, 0.1), tip: labelOf(false, 0.1) };
    L.list.keep = true;
    function say(text, where, seconds = 1.2) { name(L.tip, true, where, text); tipTime = seconds; moved = true; }

    // ==================== starting, shaking ====================
    let setting = false;
    const set = (id, value) => { setting = true; ctx.set(id, value); setting = false; };
    let auto = false;   // (the last shaking was done by the menu, at the set frequency)
    let loop = false;   // (scene 2: the pulse is sent again and again, till paused)
    let pulseRun = false;   // (scene 2: the spring holds one pulse sent by the button, so its parts can be named)
    let cleanF = false;   // (scene 1, 심화: shaken steadily from the start at one frequency and amplitude, so the wave's formula holds)
    function toStart(pause = true) {
      if (pause) ctx.setPlaying(false);
      build(); auto = false; loop = false; pulseRun = false; meas.on = false; bm.Ein = null; bm.res = null; cleanF = false; lastRun = null; Object.assign(hand, { y: 0, v: 0, goal: 0, mode: 'rest', ph: 0, amp: 0, t0: 0, first: 0 });
      if (V().steady) set('steady', false);
      Object.assign(echo, { t: 0, on: false, idle: false });
      ctx.traces.p.clear(); ctx.seek(0); fresh = true; stopSoon = false; moved = true;
    }
    function shake(kind) {   // from the start: twice, steadily, once; or send the ultrasound
      const v = V(); toStart(false); fresh = false;
      if (isEcho(v)) { echo.on = true; return; }
      if (kind === 'steady') { set('steady', true); cleanF = true; }
      auto = isWave(v); pulseRun = kind === 'once';
      hand.mode = kind; hand.t0 = 0; hand.amp = isWave(v) ? v.amp / 100 : 0; hand.pamp = v.pamp / 100;
      // where it stops by itself: twice — see below; once — just before the first echo is back
      const first = med.parts[0];
      // (twice: a little after the front reaches the far end, after the ribbon has been highest twice, and after both shakes)
      const sp = first.v;
      hand.first = kind === 'twice' ? Math.max(LONG / sp, ribbonAt / sp + 1.25 / v.freq, 2 / v.freq - 0.03) + 0.05 : kind === 'once' ? 2 * first.b / sp - 0.02 : 0;
      if (kind === 'twice') Object.assign(meas, { on: true, th: 0.05 * v.amp / 100, start: null, arrive: null, rib: [], peaks: [] });
    }
    const launch = () => shake(isWave(V()) ? 'steady' : isBound(V()) ? 'once' : 'send');
    const ENDS = ['fixed', 'free', 'up', 'down'];
    function nextEnd(where) {   // scene 2: the end pressed — the next arrangement, in the menu's order
      if (ctx.locked.has('end')) { say('잠금', where); return; }
      ctx.set('end', ENDS[(ENDS.indexOf(V().end) + 1) % ENDS.length]);
    }

    // ==================== handling ====================
    // The grip is carried along its line (sideways or along the spring); time runs while it is held. Let go, it goes back
    // to the middle. The probe is carried along the top of the block, 5 mm at a time.
    let grab = null;
    view.setTool({
      pick(r) {
        const v = V(), list = isEcho(v) ? [probeGrip] : isBound(v) ? [pegGrip, endGrip, ...(med.J > 0 ? [knotGrip] : [])] : [pegGrip, ribbonGrip];
        const found = hitOf(r, list); if (!found) return null;
        return { kind: found.object === probeGrip ? 'probe' : found.object === pegGrip ? 'grip' : found.object === ribbonGrip ? 'ribbon' : 'end', point: found.point.clone() };
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) {
        if (grip.kind === 'probe') { grab = { kind: 'probe', s0: along(r, new T.Vector3(0, BH + 0.5, 0), RIGHT), x0: echo.px, ray0: r.direction.clone() }; return true; }
        if (grip.kind === 'end') { grab = { kind: 'end', at: grip.point, ray0: r.direction.clone() }; return true; }   // (a press: the end is changed when let go)
        if (grip.kind === 'ribbon') { const s0 = along(r, new T.Vector3(HX, 0.5, 0), RIGHT); grab = { kind: 'ribbon', s0, x0: ribbonAt, blocked: s0 === null }; return true; }
        // (the grip's amplitude locked: it is not moved by hand either)
        const lockId = isWave(V()) ? 'amp' : 'pamp';
        if (ctx.locked.has(lockId)) { grab = { kind: 'grip', blocked: true }; say('잠금', new T.Vector3(HX, 1.6, 0)); return true; }
        const v = V(), dir = sideways(v) ? BACK : RIGHT, line0 = new T.Vector3(HX, COIL.thick.r, 0), s0 = along(r, line0, dir);
        if (s0 === null) { grab = { kind: 'grip', blocked: true }; return true; }   // (its line runs along the sight: not moved)
        if (V().steady) set('steady', false);
        if (hand.mode !== 'drag' && hand.mode !== 'rest') hand.mode = 'rest';   // (shaking by itself: the hand takes over)
        hand.first = 0; auto = false; loop = false; pulseRun = false;
        grab = { kind: 'grip', line0, dir, s0, y0: hand.y }; meas.on = false;
        hand.mode = 'drag'; hand.goal = hand.y; fresh = false; ctx.setPlaying(true);
        return true;
      },
      move(r) {
        if (grab && grab.ray0 && r.direction.angleTo(grab.ray0) > 0.004) grab.dragged = true;   // (moved: not a press)
        if (!grab || grab.blocked || grab.kind === 'end') return;
        if (grab.kind === 'ribbon') {   // along the spring, 1 cm at a time, 10 cm from either end at least
          const s = along(r, new T.Vector3(HX, 0.5, 0), RIGHT); if (s === null) return;
          const x = Math.max(0.1, Math.min(1.5, Math.round((grab.x0 + (s - grab.s0) / U) * 100) / 100));
          if (x !== ribbonAt) { ribbonAt = x; ctx.traces.p.clear(); meas.rib = []; meas.peaks = []; }
          moved = true; return;
        }
        if (grab.kind === 'probe') {
          const s = along(r, new T.Vector3(0, BH + 0.5, 0), RIGHT); if (s === null || grab.s0 === null) return;
          const lim = BLOCK_W / 2 - BEAM / 2, x = Math.max(-lim, Math.min(lim, Math.round((grab.x0 + (s - grab.s0) / U) * 200) / 200));
          if (x !== echo.px) { echo.px = x; toStart(); }
          moved = true; return;
        }
        const s = along(r, grab.line0, grab.dir); if (s === null) return;
        const lim = handRange(); hand.goal = Math.max(-lim, Math.min(lim, grab.y0 + (s - grab.s0) / U));
        moved = true;
      },
      end() {
        const held = grab; grab = null; moved = true;
        if (held && held.kind === 'grip' && !held.blocked && hand.mode === 'drag') hand.mode = 'rest';
        if (held && held.kind === 'end' && !held.dragged) nextEnd(held.at.clone().setY(1.6));
        if (held && held.kind === 'probe' && !held.dragged) { shake('send'); ctx.setPlaying(true); }   // (pressed without moving: the pulse is sent)
      },
    });

    // ==================== arrows and marks (scene 1) ====================
    // Velocities: 1 m/s to 10 cm (one unit of the scene), the medium's and the wave's alike, so the ribbon's swing can be
    // set against the wave's travel.
    const arrows = { rv: kit.arrow(COL.v, 0.04), go: kit.arrow(COL.go, 0.05), fa: kit.arrow(COL.fa, 0.045), fb: kit.arrow(COL.fb, 0.045) };
    const spots = []; for (let k = 1; k <= 15; k++) spots.push(kit.arrow(COL.v, 0.026));
    for (const one of [...Object.values(arrows), ...spots]) { one.visible = false; rig.add(one); }
    function put(one, on, from, dir, length) {   // an arrow from `from` along ±dir, `length` long (a signed length turns it round)
      one.visible = on && Math.abs(length) > 0.03;
      if (!one.visible) return;
      one.position.copy(from); one.aim(length >= 0 ? dir : dir.clone().negate()); one.setLength(Math.abs(length));
    }
    // the wavelength: a gold bar between two neighbouring crests (compressions), on the bench behind the spring
    const span = new T.Group(); rig.add(span); span.visible = false;
    const spanMat = new T.MeshBasicMaterial({ color: 0xe3c26b, depthTest: false, transparent: true });
    const spanBar = add(span, box(1, 0.035, 0.035), spanMat, 0, 0, 0, false, false), spanEnds = [add(span, box(0.035, 0.035, 0.4), spanMat, 0, 0, 0, false, false), add(span, box(0.035, 0.035, 0.4), spanMat, 0, 0, 0, false, false)];
    [spanBar, ...spanEnds].forEach((one) => { one.renderOrder = 10; });
    const speedOf = (i) => (med.y[i] - med.yp[i]) / DT;   // (a point's velocity, over the last step)
    function drawMarks(v, side) {
      const wave = isWave(v), p = med.parts[0], r = wave ? COIL[v.coil].r : 0, dir = side ? BACK : RIGHT, lift = (x) => at(x, side).setY(2 * r + 0.08);
      // ---- velocities ----
      put(arrows.rv, wave && v.velocity, lift(ribbonAt).setY(2 * r + 0.25), dir, speedOf(p.i0 + Math.round((ribbonAt - p.a) / p.dx)));
      spots.forEach((one, k) => { const x = (k + 1) / 10; put(one, wave && v.points, lift(x), dir, speedOf(p.i0 + Math.round((x - p.a) / p.dx))); });
      let head = -1; const th = 0.02 * Math.max(v.amp, 1) / 100;
      if (wave) for (let i = med.N; i >= 0; i--) if (Math.abs(med.draw[i]) > th) { head = i * p.dx; break; }
      const sp = wave ? SPEED[v.coil] : 0, from = Math.max(0, Math.min(head, LONG - 0.1) - sp / U);   // (its tip at the wave's front; past the end, near the end)
      put(arrows.go, wave && v.velocity && head > 0.05, new T.Vector3(HX + from * U, 2 * r + 0.9, side ? 0 : -0.9), RIGHT, sp);
      // ---- crest and trough (compression and rarefaction), and the wavelength ----
      const on = wave && v.marks, f = on ? wavelength(med.draw) : { hi: [], lo: [] };
      const near = (list, x) => list.reduce((b, one) => (b === null || Math.abs(one - x) < Math.abs(b - x) ? one : b), null);
      const xh = near(f.hi, LONG / 2), xl = xh === null ? near(f.lo, LONG / 2) : near(f.lo, xh);
      name(L.hi, on && xh !== null, xh === null ? new T.Vector3() : at(xh, side).add(new T.Vector3(0, 0.7, side ? -0.6 : -0.9)), side ? '마루' : '밀');
      name(L.lo, on && xl !== null, xl === null ? new T.Vector3() : at(xl, side).add(new T.Vector3(0, 0.7, side ? 0.6 : -0.9)), side ? '골' : '소');
      const pair = !side && f.lo.length > 1 ? f.lo : f.hi.length > 1 ? f.hi : f.lo.length > 1 ? f.lo : null;
      span.visible = on && !!pair;
      if (span.visible) {
        const k = pair.indexOf(pair === f.hi ? xh : xl), a0 = pair[Math.max(0, Math.min(pair.length - 2, k))], b0 = pair[Math.max(1, Math.min(pair.length - 1, k + 1))];
        const z = side ? -2.0 : -1.2, len = (b0 - a0) * U;
        span.position.set(HX + (a0 + b0) / 2 * U, 0.06, z); spanBar.scale.x = len; spanEnds[0].position.x = -len / 2; spanEnds[1].position.x = len / 2;
        name(L.lam, true, new T.Vector3(HX + (a0 + b0) / 2 * U, 0.1, z - 0.35), `파장 ${fix(b0 - a0, 2)} m`);
      } else L.lam.l.show(false);
      const keys = [];
      if (wave && (v.velocity || v.points)) keys.push({ color: HEX(COL.v), name: '매질의 속도' });
      if (wave && v.velocity) keys.push({ color: HEX(COL.go), name: '파동의 진행' });
      if (wave) ctx.key(keys);
    }

    // ==================== scene 2: the pulse's parts, the forces at the boundary ====================
    // The force across the boundary is the tension's sideways part: F × the spring's slope there (+ to the back).
    function boundaryForce() {
      const d = med.draw, N = med.N, J = med.J;
      const F = V().tension;
      if (med.end === 'fixed') return F * (d[N - 1] - d[N]) / med.parts[0].dx;   // the spring on the post
      if (J > 0) return F * (d[J + 1] - d[J]) / med.dxR;                       // the far spring on the near one
      return null;
    }
    function drawBoundary(v) {
      const bound = isBound(v), J = med.J, p0 = med.parts[0];
      // ---- incident, reflected, transmitted: where the middle of the pulse sent by the button is ----
      const on = bound && v.names && pulseRun, now = med.t + med.acc, tc = now - PULSE / 2;
      const L1 = p0.b, v1 = p0.v, xi = v1 * tc, second = med.parts[1];
      const xr = 2 * L1 - xi, xt = second ? L1 + second.v * (tc - L1 / v1) : -1;
      const tag = (one, show, x, text) => {
        if (!show) { one.l.show(false); return; }
        const d = sample(x).d; name(one, true, at(x, true).add(new T.Vector3(0, 0.6, d >= 0 ? -0.9 : 0.9)), text);
      };
      tag(L.inc, on && tc > 0 && xi < L1, xi, '입사파');
      tag(L.ref, on && xi > L1 + 0.15 && xr > 0.05, xr, '반사파');
      tag(L.tra, on && !!second && xt > L1 + 0.15 && xt < second.b - 0.05, xt, '투과파');
      // ---- the forces: what the boundary and the spring do to each other, equal and opposite ----
      const f = bound && v.force ? boundaryForce() : null, show = f !== null && Math.abs(f) * PER_N > 0.03;
      let a0, b0, aName, bName;
      if (med.end === 'fixed') {
        a0 = new T.Vector3(XE + 0.12, 1.35, 0); b0 = new T.Vector3(XE - 0.15, 2 * COIL.thick.r + 0.1, 0);
        aName = '기둥이 받는 힘'; bName = '용수철이 받는 힘';
      } else if (J > 0) {
        const k = at(p0.b, true); a0 = k.clone().setY(2 * COIL.thick.r + 0.15); b0 = k.clone().setY(2 * COIL.thick.r + 0.45);
        aName = `${partName(0)}이 받는 힘`; bName = `${partName(1)}이 받는 힘`;
      }
      put(arrows.fa, show, a0 || new T.Vector3(), BACK, (f || 0) * PER_N);
      put(arrows.fb, show, b0 || new T.Vector3(), BACK, -(f || 0) * PER_N);
      const tipOf = (from, len) => from.clone().add(new T.Vector3(0, 0.35, -len - Math.sign(len) * 0.5));
      if (show && !tall()) {   // (portrait: no room beside the arrows; the key names the colours)
        name(L.fa, true, tipOf(a0, f * PER_N), aName); name(L.fb, true, tipOf(b0, -f * PER_N), bName); }
      else { L.fa.l.show(false); L.fb.l.show(false); }
      if (bound) ctx.key(show ? [{ color: HEX(COL.fa), name: aName }, { color: HEX(COL.fb), name: bName }] : []);
    }

    // ==================== drawing ====================
    const m4 = new T.Matrix4(), q = new T.Quaternion(), pos = new T.Vector3(), one = new T.Vector3(1, 1, 1), tg = new T.Vector3();
    function drawSprings() {
      const side = sideways(V());
      coils.thick.count = coils.thin.count = 0;
      for (const p of med.parts) {
        const c = COIL[p.kind], mesh = coils[p.kind], n = Math.max(1, Math.round((p.b - p.a) / c.pitch));
        for (let i = 0; i <= n; i++) {
          const x = p.a + (p.b - p.a) * i / n, s = sample(x);
          if (side) { pos.set(HX + x * U, c.r, -s.d * U); tg.set(1, 0, -s.slope).normalize(); q.setFromUnitVectors(RIGHT, tg); }
          else { pos.set(HX + (x + s.d) * U, c.r, 0); q.identity(); }
          m4.compose(pos, q, one); mesh.setMatrixAt(mesh.count++, m4);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
    const at = (x, side) => { const s = sample(x), r = COIL[s.part.kind].r; return side ? new T.Vector3(HX + x * U, r, -s.d * U) : new T.Vector3(HX + (x + s.d) * U, r, 0); };
    function draw() {
      const v = V(), echoOn = isEcho(v), side = sideways(v), end = med.end;
      rig.visible = !echoOn; ut.visible = echoOn;
      const hint = (text) => (!playingNow && !fixedViewFront() ? ` (${text})` : '');
      if (!echoOn) {
        drawSprings();
        peg.position.set(HX + (side ? 0 : hand.y * U), 0, side ? -hand.y * U : 0);
        grooveSide.visible = side; grooveLong.visible = !side;
        openEnd.visible = end === 'open'; fixedEnd.visible = end === 'fixed'; freeEnd.visible = end === 'free';
        openEnd.position.x = XE + (side ? 0 : 0.1);
        if (end === 'free') freeRing.position.z = -med.draw[med.N] * U;
        tape.visible = isWave(v);
        ribbon.visible = isWave(v);
        if (isWave(v)) { const p = at(ribbonAt, side), r = COIL[v.coil].r; ribbon.position.set(p.x, 2 * r + 0.04, p.z); }
        knot.visible = med.J > 0;
        if (med.J > 0) knot.position.copy(at(med.parts[0].b, side));
        name(L.grip, true, new T.Vector3(HX, 1.3, side ? -hand.y * U : 0), `손잡이${hint('끌어서 흔들기')}`);
        name(L.end, true, new T.Vector3(XE + 0.3, end === 'fixed' ? 1.4 : 1.1, 0), (end === 'fixed' ? '고정단' : end === 'free' ? '자유단' : '반사 없는 끝') + (isBound(v) ? hint('누르면 바뀜') : ''));
        name(L.ribbon, isWave(v), new T.Vector3(HX + ribbonAt * U, 0.9, -0.6), `리본${hint('끌어서 옮기기')}`);
        drawMarks(v, side); drawBoundary(v);
        const two = med.parts.length > 1;
        med.parts.forEach((p, k) => name(k ? L.b : L.a, isBound(v) && (two || k === 0), new T.Vector3(HX + (p.a + p.b) / 2 * U, 0.2, 2.0), `${partName(k)} ${p.v.toFixed(2)} m/s`));
        if (!two) L.b.l.show(false);
        if (!isBound(v)) L.a.l.show(false);
        L.probe.l.show(false); L.dev.l.show(false);
      } else {
        probe.position.x = echo.px * U; placeDevice(); lay(); paintFace(); paintDevice();
        for (const k of ['grip', 'end', 'a', 'b', 'ribbon', 'hi', 'lo', 'lam', 'inc', 'ref', 'tra', 'fa', 'fb']) L[k].l.show(false);
        for (const one of [...Object.values(arrows), ...spots]) one.visible = false; span.visible = false; ctx.key([]);
        name(L.probe, true, new T.Vector3(echo.px * U, BH + 1.2, 0), `탐촉자${hint('옮기고 누르면 보냄')}`);
        name(L.dev, true, new T.Vector3(dev.position.x, dev.position.y + DEV.y + 1.3, dev.position.z), '검사 장치의 화면');
      }
      // ---- the list of values ----
      L.list.l.show(!!v.numbers);
      if (v.numbers) {
        const out = [];
        if (isWave(v)) {
          const s = SPEED[v.coil];
          out.push(`${NAME[v.coil]}: 파동의 속력 ${it('v')} ${s.toFixed(2)} m/s`);
          if (auto) out.push(`진동수 ${it('f')} ${v.freq.toFixed(2)} Hz · 주기 ${it('T')} ${(1 / v.freq).toFixed(2)} s`, `파장 ${it('λ')} = ${it('v')}/${it('f')} = ${(s / v.freq).toFixed(2)} m`);
          if (ctx.advanced && auto) {
            const A = v.amp, Tp = 1 / v.freq, lam = s / v.freq;
            const d2 = (x) => fix(x, Math.abs(x * 100 - Math.round(x * 100)) < 1e-6 ? 2 : 3);   // (two places when exact)
            if (cleanF && hand.mode === 'steady') out.push(`${it('y')} = ${A} sin 2π(${it('t')}/${d2(Tp)} − ${it('x')}/${d2(lam)}) (${it('y')}: cm${side ? '' : ', 오른쪽 +'}, ${it('t')}: s, ${it('x')}: m)`);
            out.push(`리본의 최대 속력 2π${it('fA')} ${fix(TAU * v.freq * A / 100, 2)} m/s · 파동의 속력 ${fix(s, 2)} m/s`);
          }
          out.push(`리본의 변위 ${sgn(ribbonY(med.draw) * 100, 1)} cm${side ? ' (뒤쪽 +)' : ' (오른쪽 +)'}`);
          const took = meas.on ? (meas.arrive !== null && meas.start !== null ? meas.arrive - meas.start : null) : lastRun?.time;
          if (took) out.push(`파동이 오른쪽 끝까지 가는 데 걸린 시간 ${took.toFixed(2)} s`);
        } else if (isBound(v)) {
          out.push(med.parts.map((p, k) => `${partName(k)} ${p.v.toFixed(2)} m/s`).join(' · '));
          if (!(ctx.advanced && med.J > 0)) out.push(`장력 ${fix(v.tension, 2)} N`);
          if (ctx.advanced) {
            const res = bm.res, f2 = (x) => fix(x, 2);
            if (med.J > 0) {
              const v1 = med.parts[0].v, v2 = med.parts[1].v, rr = (v2 - v1) / (v1 + v2), tt = 2 * v2 / (v1 + v2);
              out.push(`장력 ${fix(v.tension, 2)} N · μ₁ ${f2(MU[med.parts[0].kind])} · μ₂ ${f2(v.mu2)} kg/m (${it('v')} = √(${it('F')}/${it('μ')}))`,
                ...(tall()   // (upright: the values only, so the grip stays clear of the list)
                  ? [`식: ${it('r')} = ${sgn(rr, 2)}, ${it('t')} = ${f2(tt)}, ${it('R')} = ${f2(rr * rr)}, ${it('T')} = ${f2(v1 / v2 * tt * tt)}`]
                  : [`진폭의 비(식): 반사 ${it('r')} = (${it('v')}₂ − ${it('v')}₁)/(${it('v')}₁ + ${it('v')}₂) = ${sgn(rr, 2)}, 투과 ${it('t')} = 2${it('v')}₂/(${it('v')}₁ + ${it('v')}₂) = ${f2(tt)}`,
                    `에너지의 비(식): 반사율 ${it('R')} = ${it('r')}² = ${f2(rr * rr)}, 투과율 ${it('T')} = (${it('v')}₁/${it('v')}₂)${it('t')}² = ${f2(v1 / v2 * tt * tt)}`]));
              if (res) out.push(`잰 값: ${it('r')} = ${sgn(res.r, 2)}, ${it('t')} = ${f2(res.t)}, ${it('R')} = ${f2(res.R)}, ${it('T')} = ${f2(res.T)} (${it('R')} + ${it('T')} = ${f2(res.R + res.T)})`);
            } else {
              out.push(`식: 진폭의 비 ${it('r')} = ${med.end === 'fixed' ? '−1 (고정단)' : '+1 (자유단)'}, 반사율 ${it('R')} = 1`);
              if (res) out.push(`잰 값: ${it('r')} = ${sgn(res.r, 2)}, ${it('R')} = ${f2(res.R)}`);
            }
            if (!res) out.push('잰 값: "한 번 흔들기"로 보낸 펄스가 경계를 지나면 나옵니다');
          }
          // (the forces are shown by their arrows only: tension × slope runs past the tension where the pulse is steep)
        } else {
          out.push(`강철 속 초음파의 속력 ${(STEEL).toLocaleString('en-US')} m/s`, `탐촉자의 위치 ${fix(fromLeft(), 1)} cm (왼쪽 끝에서)`);
          const back = echoes().slice(1).filter(([t0]) => echo.t >= t0 + 0.5e-6).map(([t0]) => `${(t0 * 1e6).toFixed(1)} μs`);
          if (back.length) out.push(`메아리가 돌아온 시간: ${back.join(', ')}`);
        }
        L.list.l.write(out.join('<br>'));
        const depth = new T.Vector3(0, 0.5, 0);
        if (tall()) overPremise(L.list, 8, depth); else pin(L.list, 16, 10, depth);
      }
    }
    const fixedViewFront = () => ctx.view.kind === 'fixed' && ctx.view.dir === 'front' && !isEcho(V()) && sideways(V());

    // ==================== the displacement–position graph (scene 2) ====================
    ctx.pictures.snap = {
      key: () => `${med.t.toFixed(4)}:${med.acc.toFixed(4)}:${V().scene}:${V().way}:${V().end}:${V().pamp}:${ribbonAt}:${V().split}:${med.parts.map((p) => p.v).join(':')}`,
      paint(gr, w, h, size) {
        const push = isWave(V()) && !sideways(V()), yr = push ? 5 : 15;
        const a = axes(gr, w, h, size, { x0: 0, x1: LONG, y0: -yr, y1: yr, xTicks: [0, 0.4, 0.8, 1.2, 1.6], yTicks: push ? [-5, 0, 5] : [-10, 0, 10], fx: (x) => fix(x, 1), fy: (y) => fix(y, 0), xName: '위치 (m)', yName: push ? '변위 (cm, 오른쪽 +)' : '변위 (cm, 뒤쪽 +)', read: { x: 2, y: 1 } });
        const kept = (y, say) => (Math.abs(y) < yr * (1 - 1e-9) ? say(y) : '');   // (a press reads no value where the line is held at the edge)
        if (med.J > 0) {
          const xj = med.parts[0].b;
          gr.strokeStyle = 'rgba(243, 238, 223, 0.45)'; gr.setLineDash([size * 0.2, size * 0.3]); gr.beginPath(); gr.moveTo(a.px(xj), a.top); gr.lineTo(a.px(xj), a.bottom); gr.stroke(); gr.setLineDash([]);
          gr.fillStyle = 'rgba(243, 238, 223, 0.7)'; gr.textAlign = 'center';
          med.parts.forEach((p, k) => gr.fillText(partName(k), a.px((p.a + p.b) / 2), a.top + size * 0.4));
        }
        const pts = []; for (let k = 0; k <= 320; k++) { const x = k / 320 * LONG; pts.push([x, Math.max(-yr, Math.min(yr, sample(x).d * 100))]); }
        const split = isBound(V()) && V().split;
        line(gr, pts, a.px, a.py, split ? 'rgba(227, 194, 107, 0.4)' : GOLD, split ? 5 : 2, null, kept);   // (split: the spring's shape underneath, the parts over it)
        if (split) {   // (심화) the wave from the grip alone, what came back, what went on
          const p0 = med.parts[0], f = Math.max(0, Math.min(1, 1 + med.acc / DT)), clip = (u) => Math.max(-yr, Math.min(yr, u * 100));
          const incAt = (x) => { const k = Math.min(p0.n - 1e-9, x / p0.dx), i = Math.floor(k), w = k - i, a0 = med.incp[i] + (med.inc[i] - med.incp[i]) * f, a1 = med.incp[i + 1] + (med.inc[i + 1] - med.incp[i + 1]) * f; return a0 + (a1 - a0) * w; };
          const inc = [], ref = [], tra = [];
          for (let k = 0; k <= 320; k++) {
            const x = k / 320 * LONG;
            if (x <= p0.b) { const u = incAt(x); inc.push([x, clip(u)]); ref.push([x, clip(sample(x).d - u)]); } else if (med.J > 0) tra.push([x, clip(sample(x).d)]);
          }
          line(gr, inc, a.px, a.py, '#7fb0ff', 2, [size * 0.25, size * 0.2], kept);
          line(gr, ref, a.px, a.py, '#ff8a7a', 2, null, kept); if (tra.length) line(gr, tra, a.px, a.py, '#8fe39a', 2, null, kept);
          gr.textAlign = 'left'; gr.font = `${size * 0.8}px "Noto Serif KR", serif`; let lx = size * 0.2;
          for (const [c, t] of [[GOLD, '실제 모양'], ['#7fb0ff', '입사파'], ['#ff8a7a', '반사파'], ...(med.J > 0 ? [['#8fe39a', '투과파']] : [])]) {
            gr.fillStyle = c; gr.fillText(t, lx, h - size * 0.45); lx += gr.measureText(t).width + size * 0.8;   // (in the row of the axis' name)
          }
        }
        if (isWave(V())) dot(gr, a.px(ribbonAt), a.py(Math.max(-yr, Math.min(yr, sample(ribbonAt).d * 100))), size * 0.3, '#d23b3b', kept);   // (the ribbon)
      },
    };
    // (심화) the energy reflected and passed on against the springs' speeds' ratio, on a log scale: towards 0 the far spring
    // is like a fixed end, towards ∞ like a free one
    ctx.pictures.rt = {
      key: () => `${med.parts.map((p) => p.v).join(':')}`,
      paint(gr, w, h, size) {
        const lg = (x) => Math.log10(x), ticks = [0.1, 0.3, 1, 3, 10];
        const a = axes(gr, w, h, size, { x0: -1, x1: 1, y0: 0, y1: 1, xTicks: ticks.map(lg), yTicks: [0, 0.5, 1], fx: (x) => String(Math.round(10 ** x * 10) / 10), fy: (y) => fix(y, 1), xName: '속력의 비 v₂/v₁ (로그 눈금)', yName: '비율', read: { x: (x) => fix(10 ** x, 2) } });
        const Rof = (q) => ((q - 1) / (q + 1)) ** 2, R = [], Tt = [];
        for (let k = 0; k <= 200; k++) { const x = -1 + 2 * k / 200, q = 10 ** x; R.push([x, Rof(q)]); Tt.push([x, 1 - Rof(q)]); }
        line(gr, R, a.px, a.py, '#ff8a7a', 2); line(gr, Tt, a.px, a.py, '#8fe39a', 2);
        gr.font = `${size * 0.85}px "Noto Serif KR", serif`; gr.textAlign = 'left';
        gr.fillStyle = '#ff8a7a'; gr.fillText('반사율 R', a.px(0.45), a.py(Rof(10 ** 0.45)) - size * 0.4);
        gr.fillStyle = '#8fe39a'; gr.fillText('투과율 T', a.px(0.45), a.py(1 - Rof(10 ** 0.45)) + size * 1.1);
        if (med.J > 0) {
          const q = med.parts[1].v / med.parts[0].v, x = lg(q);
          dot(gr, a.px(x), a.py(Rof(q)), size * 0.3, '#ff8a7a'); dot(gr, a.px(x), a.py(1 - Rof(q)), size * 0.3, '#8fe39a');
        }
      },
    };
    ctx.pictures.scan = {
      key: () => `${echo.t.toFixed(9)}:${echo.px}:${echo.depth}:${echo.cx}`,
      paint(gr, w, h, size) { paintScan(gr, w, h, size, false); },
    };

    // ==================== framing ====================
    function frame() {
      const v = V();
      if (isEcho(v)) { view.look(tall() ? { target: [-0.4, 2.2, -1.0], r: 15.5, theta: 0, phi: 1.05 } : { target: [1.3, 1.2, -0.4], r: Math.max(11, 7.0 / S.across()), theta: 0, phi: 0.95 }); return; }
      // (wide: the grip at the left clear of the menu button; upright: looked at from behind the grip, along the spring)
      view.look(tall() ? { target: [-2.4, 0.3, 0], r: isBound(v) ? 35 : 31, theta: -Math.PI / 2, phi: 0.3 } : { target: [isBound(v) ? -0.2 : -0.8, 0.3, 0.4], r: Math.max(17, 10.6 / S.across()), theta: 0, phi: 0.8 });
    }
    function viewFor() { ctx.setView(isEcho(V()) ? 'front' : 'top'); }
    let tallWas = tall();
    view.onUpdate(() => { if (tall() === tallWas) return false; tallWas = tall(); frame(); moved = true; return true; });
    view.onUpdate(() => layOut(Object.values(L)));

    // ==================== the frame's events ====================
    const was = { ...ctx.values };
    ctx.on('change', (id) => {
      moved = true;
      if (ctx.values[id] === was[id]) return;
      was[id] = ctx.values[id];
      if (setting) return;
      const v = V();
      if (id === 'scene') { toStart(); viewFor(); frame(); if (isBound(v)) set('names', true); return; }   // (the frame puts hidden toggles off: the names are on in scene 2)   // (the fixed view's side first: setting it takes the free view back to where it is)
      if (id === 'tension' || id === 'mu2') {   // (심화: the springs' speeds change — from the start)
        if (joined(v) && v.mu2 < mu2Min(v)) set('mu2', mu2Min(v));
        if (v.pamp > pulseMax(V())) set('pamp', pulseMax(V()));
        toStart(); return;
      }
      if (id === 'freq' || id === 'amp') cleanF = false;
      if (['way', 'coil', 'end'].includes(id)) {
        if (id === 'end' && joined(v)) set('mu2', mu2Of(v.end));   // (the far spring as it is in the basic mode)
        if (id !== 'end' && v.freq < (v.coil === 'thin' ? 1.25 : 1)) set('freq', 1.25);
        if (v.amp > ampMax(v)) set('amp', ampMax(v));
        if (v.pamp > pulseMax(v)) set('pamp', pulseMax(v));
        toStart(); return;
      }
      if (id === 'freq' && v.amp > ampMax(v)) { set('amp', ampMax(v)); return; }   // (the run goes on: the amplitude is taken up gently)
      if (id === 'steady') {
        if (v.steady) { shake('steady'); ctx.setPlaying(true); }
        else if (hand.mode === 'steady') hand.mode = 'rest';
      }
    });
    ctx.on('tick', (t, dt) => { if (dt) advance(dt); });
    const still = () => med.y.every((y) => Math.abs(y) < 1e-4);
    // (from the start: the scene's own shake; scene 1, standing still: shaken on from where it is; scene 2, a pulse made by
    // hand still on the spring: it goes on)
    ctx.on('play', (on) => {
      playingNow = on; moved = true; if (!on) return;
      if (fresh || (isEcho(V()) && !echo.on) || (isBound(V()) && !loop && !hand.first && hand.mode === 'rest' && !grab && (pulseRun || still()))) { launch(); if (isBound(V())) loop = true; }
      else if (isWave(V()) && hand.mode === 'rest' && !grab) {
        Object.assign(hand, { mode: 'steady', ph: 0, amp: V().amp / 100, first: 0, y: 0, v: 0 }); auto = true; set('steady', true);
      }
    });
    ctx.on('action', (id) => {
      moved = true;
      if (id === 'reset') toStart();
      if (id === 'twice' || id === 'once' || id === 'send') { shake(id); ctx.setPlaying(true); }
      if (id === 'step') {   // (the frame has moved the clock already: from the start, the first step of the scene's shake)
        if (fresh || (isEcho(V()) && echo.idle)) { launch(); advance(0.05); }   // (scene 3, stepped when already finished: sent again)
      }
      if (id === 'crack') { newCrack(); toStart(); ctx.tables.echoLog?.clear(); }
      if (id === 'answer') { revealed = true; say(`균열: 왼쪽 끝에서 ${fix((echo.cx - CRACK_W / 2 + BLOCK_W / 2) * 100, 1)}~${fix((echo.cx + CRACK_W / 2 + BLOCK_W / 2) * 100, 1)} cm, 깊이 ${fix(echo.depth * 100, 1)} cm`, new T.Vector3(0, BH + 2.2, 0), 3); }
    });
    ctx.on('view', () => { moved = true; });
    let advWas = ctx.advanced;
    ctx.on('mode', () => {
      moved = true; if (ctx.advanced === advWas) return; advWas = ctx.advanced;
      if (!ctx.advanced) { set('tension', F0); set('mu2', mu2Of(V().end)); if (V().pamp > pulseMax(V())) set('pamp', pulseMax(V())); }   // (the basic mode's springs)
      toStart();
    });

    newCrack(); toStart();
    let framed = false, lastNow = performance.now();
    return {
      state: () => ({ t: med.t, hand: { ...hand }, echo: { ...echo }, N: med.N, parts: med.parts.map((p) => ({ ...p })), y: med.y, fresh, ribbonAt }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
        if (!framed) { framed = true; viewFor(); frame(); }
        if (stopSoon) { stopSoon = false; ctx.setPlaying(false); }
        if (tipTime > 0) { tipTime -= dt; if (tipTime <= 0) { L.tip.l.show(false); moved = true; } }
        if (cameraMoved()) moved = true;
        if (!moved) return false;
        moved = false; if (!isEcho(V())) blend(); draw(); layOut(Object.values(L));
        return true;
      },
    };
  },
};
