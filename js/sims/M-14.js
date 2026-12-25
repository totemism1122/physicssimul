// M-14 The Doppler effect (3D). Two scenes (the user's choice, 2026-12-13):
//
// Scene 1, a moving source (the textbook's figure III-14): a small speaker on a cart runs along a straight track on the
// bench, between two microphones on stands, A ahead and B behind. The cart is pulled back by a ring on an elastic cord and
// let go: it sets off at a speed set by how far the ring was pulled, keeps it, and stops at the bumper by A.
//
// Scene 2, a moving observer (figure III-15, and the general formula): the speaker S and a microphone O each on a cart; either
// may be pulled and let go, towards the other or away. Both pulled, both set off together (as P-04's carts).
//
// The speaker always sounds. Its crests are drawn as the circles where the spheres they spread in cut the level plane
// through the speaker and the microphones, each with a dot where it set off. A microphone's frequency is measured from
// the times crests reach it, worked out from the formula (time set off + distance / v), not found frame by frame: two
// crests that set off while the source moved differently (one before it was let go, one after), or that reached a moving
// microphone while it moved differently, are not paired (the Fable review, 2026-12-13: such a pair gives a value no
// formula has, read as "the frequency changes little by little"). A crest sets off just as the carts are let go.
//
// Lengths are life-size (one unit of the scene is 10 cm); time runs 1,000 times slower, so the speed of sound, 340 m/s,
// is 0.34 m/s on the screen, and the clock counts real milliseconds (one second of the screen).

import { createStage, GOLD, INK, TAU, fix, comma, axes, line, dot, readDot } from '../frame/stage.js';

const U = 10;
const SLOW = 1000;                 // shown 1,000 times slower
const SOUND = 340, CS = SOUND / SLOW;   // the speed of sound (m/s), and in the scene (m per second of the screen)
const HALF = 0.8;                  // the track runs from −0.8 m to 0.8 m
const CART = 0.06;                 // half a cart's length (m)
const STOP = HALF - CART - 0.02;   // where a cart's middle stops, at the bumper
const GAP = 0.15;                  // scene 2: the carts' middles stop this far apart
const H = 0.145;                   // the height of the speaker's mouth and of the microphones (m): the plane the crests are drawn in
const MIC = 0.93;                  // scene 1: the microphones A (ahead, +x) and B (behind, −x)
const CX = 0;                      // scene 1: the microphone C beside the track (the user's choice, 2026-12-14), at x = 0, d from the track
const DC = [0.1, 0.35];            // how far C may be from the track (m): clear of the track, on the bench
const RMAX = 1.9, FADE = 1.2;      // the crests are drawn out to 1.9 m, fading from 1.2 m
const PULL = 0.009;                // the ring pulled 9 mm for each 0.1v (at 2v, 18 cm: still clear of the bumper)
const isSrc = (v) => v.scene === 'source', isObs = (v) => v.scene === 'observer';
const it = (text) => `<i style="font-family: Georgia, serif">${text}</i>`;
const COL = { front: 0x2b3f73, vel: 0x1f9d6b, shock: 0x9c3b2e };
const MIC_COL = ['#ff8a7a', '#7fb0ff', GOLD, '#8fd68a'];   // the microphones A, B, O, C (as in the graphs)
const HEX = (c) => `#${c.toString(16).padStart(6, '0')}`;
const ratio = (x) => `${fix(x, 1)}${it('v')}`;   // 0.5v
// the prediction's answer is shown once a run in scene 1 has ended (set by create)
let answered = false;

export default {
  premise: () => `소리의 속력은 ${SOUND} m/s이고, 1,000배 느리게 보입니다. 음파의 파면은 공 모양으로 퍼지며, 음원과 마이크를 지나는 수평면에서 자른 모습(마루: 공기가 가장 빽빽한 곳)을 그립니다. 실험대와 벽에서 반사하는 소리는 무시합니다`,
  fixedViews: ['top'],
  camera: { target: [0, 0.6, 0.3], r: 21, theta: 0, phi: 0.75, rMax: 40 },
  clock: (t) => `${t.toFixed(2)} ms`,
  traces: {
    fa: { window: 60, range: 2000, read: (u) => `${comma(u)} Hz` },
    fb: { window: 60, range: 2000, read: (u) => `${comma(u)} Hz` },
    fo: { window: 60, range: 2000, read: (u) => `${comma(u)} Hz` },
    fc: { window: 60, range: 2000, read: (u) => `${comma(u)} Hz` },
  },
  stepTime: 0.05,
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'source',
        options: [{ id: 'source', label: '음원이 움직일 때' }, { id: 'observer', label: '관측자가 움직일 때' }] },
      { id: 'freq', label: '음원의 진동수 <i>f</i>', kind: 'slider', min: 1000, max: 2000, step: 100, value: 1700, unit: ' Hz' },
      { id: 'vs', label: '음원의 속력 <i>v</i><sub>S</sub>', kind: 'slider', min: 0, max: (v, adv) => (adv ? 2 : 0.9), step: 0.1, value: 0.5, unit: 'v', digits: 1, when: isSrc },
      { id: 'dc', label: '레일에서 마이크 C까지', kind: 'slider', min: DC[0], max: DC[1], step: 0.01, value: 0.2, unit: ' m', digits: 2, when: isSrc },
      { id: 'svs', label: '음원 S의 속도 (O 쪽 +)', kind: 'slider', min: -0.5, max: 0.5, step: 0.1, value: 0, unit: 'v', digits: 1, when: isObs },
      { id: 'vo', label: '관측자 O의 속도 (S 쪽 +)', kind: 'slider', min: -0.5, max: 0.5, step: 0.1, value: 0.5, unit: 'v', digits: 1, when: isObs },
    ],
    graph: [
      { id: 'fab', label: '측정한 진동수–시간', kind: 'graph', x: '시간', xUnit: 'ms', when: isSrc,
        plots: [{ y: '진동수 (Hz)', floor: true, lines: [{ trace: 'fa', color: '#ff8a7a', name: 'A' }, { trace: 'fb', color: '#7fb0ff', name: 'B' }, { trace: 'fc', color: '#8fd68a', name: 'C' }] }] },
      { id: 'fo', label: '측정한 진동수–시간', kind: 'graph', x: '시간', xUnit: 'ms', when: isObs,
        plots: [{ y: '진동수 (Hz)', floor: true, trace: 'fo' }] },
      { id: 'wave', label: '마이크에 닿는 소리의 파형', kind: 'graph', picture: 'wave', tall: true, advanced: true },
      { id: 'ratio', label: '진동수 비–속력 비', kind: 'graph', picture: 'ratio', tall: true, advanced: true, when: isObs },
    ],
    time: [
      { id: 'reset', label: '처음으로', kind: 'action' },
      { id: 'slow', label: '느리게', kind: 'toggle' },
      { id: 'step', label: '한 단계씩', kind: 'action' },
    ],
    layers: [
      { id: 'fronts', label: '파면', kind: 'toggle', value: true },
      { id: 'origins', label: '파면이 출발한 자리', kind: 'toggle', value: true },
      { id: 'lambda', label: '파장', kind: 'toggle' },
      { id: 'spheres', label: '공 모양 파면', kind: 'toggle', advanced: true },
      { id: 'cone', label: '충격파면', kind: 'toggle', value: true, advanced: true, when: isSrc },
      { id: 'phi', label: 'C로 오는 소리의 방향', kind: 'toggle', value: true, advanced: true, when: isSrc },
      { id: 'velocity', label: '속도 화살표', kind: 'toggle', value: true },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
      { id: 'listen', label: '소리 듣기', kind: 'choice', value: 'off', again: true, when: isSrc,
        options: [{ id: 'off', label: '끔' }, { id: 'a', label: '마이크 A' }, { id: 'b', label: '마이크 B' }, { id: 'c', label: '마이크 C' }, { id: 's', label: '음원 S' }] },
      { id: 'listenO', label: '소리 듣기', kind: 'choice', value: 'off', again: true, when: isObs,
        options: [{ id: 'off', label: '끔' }, { id: 'o', label: '관측자 O' }, { id: 's', label: '음원 S' }] },
    ],
    inquiry: [
      // (a heading does not wrap: the question kept short; once a run is over, the right answer says so on its button)
      { id: 'guess', label: '예측: 다가올 때 A의 진동수', kind: 'choice', value: '', when: isSrc,
        options: [{ id: 'rise', label: '점점 커진다' }, { id: 'high', get label() { return answered ? '높은 채로 일정하다 (결과)' : '높은 채로 일정하다'; } }, { id: 'same', label: '처음과 같다' }] },
      { id: 'log', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isSrc,
        text: '수레를 놓을 때마다, 수레가 멈춘 뒤의 소리까지 마이크에 닿으면 한 줄씩 적습니다. 진동수는 수레가 움직이는 동안 낸 소리를 잰 값이고, 파장은 식으로 구한 값입니다.',
        columns: [{ label: '음원의 진동수', unit: 'Hz' }, { label: '음원의 속력 <i>v</i><sub>S</sub>', unit: 'v' }, { label: '앞쪽 파장', unit: 'cm' }, { label: '뒤쪽 파장', unit: 'cm' },
          { label: 'A의 진동수', unit: 'Hz', result: true }, { label: 'B의 진동수', unit: 'Hz', result: true }] },
      { id: 'think', label: '생각해 볼 것', kind: 'note', when: isSrc,
        text: '① 수레가 다가오는 동안 A가 잰 진동수는 점점 커졌나요, 일정했나요? 가까워질수록 소리가 커지는 것(세기)과 소리의 높이(진동수)는 같은 것일까요?<br>② 음원 S가 내는 소리의 진동수는 움직이는 동안 달라지나요? "소리 듣기"에서 음원 S와 마이크 A, B를 견주어 보세요.<br>③ 수레가 출발한 뒤에도 잠깐 동안 A의 진동수가 처음과 같은 까닭은 무엇일까요? 파면이 출발한 자리를 보고 생각해 보세요.<br>④ 기록 표에서 앞쪽 파장 × A의 진동수와 뒤쪽 파장 × B의 진동수를 구해 보세요. 무엇과 같나요?<br>⑤ 진동수 1,000 Hz인 사이렌을 울리며 34 m/s로 다가오는 구급차의 소리는 몇 Hz로 들릴까요? 지나간 뒤 같은 빠르기로 멀어질 때는요? (소리의 속력 340 m/s)<br>⑥ 마이크 C의 진동수는 A, B와 어떻게 다르게 바뀌나요? C가 잰 진동수가 처음과 같을 때, 그 소리는 수레가 어디에 있을 때 낸 것일까요? 길가에서 듣는 구급차 소리와 견주어 보세요.' },
      { id: 'thinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isSrc,
        text: '① 음원 S가 소리보다 빠르면, 수레가 움직이며 낸 소리는 마이크 A에 언제, 어떤 순서로 닿나요? A의 진동수가 "—"인 동안의 파형을 보세요. (소리 듣기는 이 동안 소리를 내지 않습니다.)<br>② 음원의 속력을 바꾸며 충격파면의 각 θ를 보세요. sin θ = v/v<sub>S</sub>는 vt와 v<sub>S</sub>t로 된 삼각형에서 어떻게 나오나요?<br>③ 마이크 C가 잰 진동수가 음원의 진동수 f와 같은 것은 φ가 몇 도일 때 낸 소리인가요?<br>④ 박쥐가 40,000 Hz의 초음파를 내며 17 m/s로 고정된 벽을 향해 날아갑니다. 벽에서 반사되어 박쥐에게 돌아온 초음파의 진동수는 몇 Hz일까요? 벽이 받는 진동수부터 구해 보세요. (소리의 속력 340 m/s)' },
      { id: 'logO', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isObs,
        text: '수레를 놓을 때마다, 수레가 멈춘 뒤의 소리까지 O에 닿으면 한 줄씩 적습니다. 속도는 S와 O가 서로 가까워지는 쪽이 +입니다. O의 진동수는 수레가 움직이는 동안 잰 값이고, 파장은 식으로 구한 값입니다.',
        columns: [{ label: '음원의 진동수', unit: 'Hz' }, { label: 'S의 속도', unit: 'v' }, { label: 'O의 속도', unit: 'v' }, { label: 'O 쪽 파장', unit: 'cm' },
          { label: 'O에 대한 음파의 속력', unit: 'm/s' }, { label: 'O의 진동수', unit: 'Hz', result: true }] },
      { id: 'thinkO', label: '생각해 볼 것', kind: 'note', when: isObs,
        text: '① 관측자 O만 움직일 때 O 주위의 파장은 달라지나요? "파장"을 켜고 음원 S만 움직일 때와 견주어 보세요. 파장이 그대로인데 O의 진동수가 달라지는 까닭은 무엇일까요?<br>② 기록 표에서 (O에 대한 음파의 속력) ÷ (O 쪽 파장)을 구해 O의 진동수와 견주어 보세요.<br>③ S를 O 쪽으로 0.1v, O를 S에서 멀어지는 쪽으로 0.1v로 함께 놓으면 O가 잰 진동수는 어떻게 되나요? 출발한 뒤 잠깐 동안 다른 값이 나오는 까닭은 무엇일까요?<br>④ 병원의 도플러 초음파 검사 장치는 혈액에서 반사되어 돌아온 초음파의 진동수로 혈액의 속력을 잽니다. 장치 쪽으로 흘러오는 혈액에서 돌아온 초음파의 진동수는 높아질까요, 낮아질까요?<br>⑤ 정지한 스피커가 1,000 Hz의 소리를 냅니다. 34 m/s로 스피커에서 멀어지는 자동차 안에서 듣는 소리는 몇 Hz일까요? 같은 빠르기로 다가갈 때는요? (소리의 속력 340 m/s)' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('도플러 효과', 60, 96);
    g.font = 'italic 52px Georgia, serif';
    g.fillText('f', 120, 250); g.fillText('=', 200, 250); g.fillText('f', 610, 250);
    g.fillText('v ± v', 290, 205); g.fillText('v ∓ v', 290, 300);
    g.font = 'italic 32px Georgia, serif'; g.fillText('O', 140, 262); g.fillText('O', 440, 217); g.fillText('S', 440, 312); g.fillText('S', 630, 262);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(280, 230); g.lineTo(475, 230); g.stroke();
    g.lineWidth = 3;   // the crests of a moving source
    for (let k = 0; k < 5; k++) { const r = 20 + k * 26; g.beginPath(); g.arc(860 - k * 12, 230, r, 0, Math.PI * 2); g.stroke(); }
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;   // (the whole bench is needed)
    let moved = true;
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, pin, overPremise, layOut, along, hitOf, cameraMoved } = S;
    const vals = () => ctx.values;
    const low = window.matchMedia('(max-height: 500px)');
    const M = {
      track: mat(0x585e6e, { roughness: 0.6 }), rail: mat(0x9aa1b1, { roughness: 0.45, metalness: 0.45 }), bumper: mat(0x3a4057),
      body: mat(0xd9a93a), bodyO: mat(0x6f9ac9), wheel: mat(0x2f3446), speaker: mat(0x3a3f47), cone: mat(0x1d2026),
      steel: mat(0x9aa1b1, { roughness: 0.45, metalness: 0.45 }), mic: mat(0x2f3446), grille: mat(0x7d8494, { roughness: 0.5, metalness: 0.4 }),
      cord: mat(0x8a3a2a), ring: mat(0xc8392f),
      grip: new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
    };
    const RIGHT = new T.Vector3(1, 0, 0), LEFT = new T.Vector3(-1, 0, 0);
    let playingNow = false;

    // ==================== the track and the microphones ====================
    const rig = new T.Group(); world.add(rig);
    add(rig, box(2 * HALF * U, 0.06, 1.0), M.track, 0, 0.03, 0);
    for (const z of [-0.3, 0.3]) add(rig, box(2 * HALF * U, 0.03, 0.06), M.rail, 0, 0.075, z);
    for (const s of [-1, 1]) add(rig, box(0.15, 0.45, 1.0), M.bumper, s * (HALF * U - 0.075), 0.225, 0);
    function microphone(parent, onStand) {   // a microphone whose head is at the height H (its group stands on the bench)
      const g = new T.Group(); parent.add(g);
      const top = H * U;
      if (onStand) { add(g, cyl(0.38, 0.42, 0.08, 24), M.mic, 0, 0.04, 0); add(g, cyl(0.035, 0.035, top - 0.12, 10), M.steel, 0, (top - 0.12) / 2, 0); }
      add(g, cyl(0.07, 0.09, 0.3, 14), M.mic, 0, top - 0.2, 0);
      add(g, new T.SphereGeometry(0.15, 18, 12), M.grille, 0, top, 0);
      return g;
    }
    const micA = microphone(rig, true), micB = microphone(rig, true), micC = microphone(rig, true);
    micA.position.x = MIC * U; micB.position.x = -MIC * U; micC.position.x = CX * U;
    const gripC = add(micC, box(0.9, 1.8, 0.9), M.grip, 0, 0.9, 0, false, false);
    const FORWARD = new T.Vector3(0, 0, 1);

    // ==================== the carts ====================
    // A cart: a body on four wheels, with the speaker (S) or a microphone on a short pole (O), and at each end a ring on an
    // elastic cord to pull it back by (scene 1: the speaker only goes towards A, so it has the ring at its back alone).
    function makeCart(role) {
      const g = new T.Group(); rig.add(g);
      add(g, box(2 * CART * U, 0.3, 0.8), role === 'S' ? M.body : M.bodyO, 0, 0.27, 0);
      for (const x of [-0.4, 0.4]) for (const z of [-0.3, 0.3]) add(g, cyl(0.11, 0.11, 0.08, 14).rotateX(Math.PI / 2), M.wheel, x, 0.12, z * 1.25);
      if (role === 'S') {
        const top = H * U - 0.03;
        add(g, cyl(0.32, 0.36, top - 0.42, 22), M.speaker, 0, (top + 0.42) / 2, 0);
        add(g, cyl(0.25, 0.25, 0.03, 22), M.cone, 0, top + 0.01, 0);
      } else {
        const m = microphone(g, false); add(g, cyl(0.035, 0.035, H * U - 0.55, 10), M.steel, 0, (H * U - 0.55) / 2 + 0.42, 0); m.position.y = 0;
      }
      const grip = add(g, box(2 * CART * U + 0.2, 1.8, 1.2), M.grip, 0, 0.8, 0, false, false);
      const ends = {};
      for (const side of [-1, 1]) {   // side −1: the ring at the cart's left end (pulled to the left, it sets off to the right)
        const ring = new T.Group(); g.add(ring);
        add(ring, new T.TorusGeometry(0.16, 0.035, 8, 20).rotateY(Math.PI / 2), M.ring, 0, 0, 0);
        const hit = add(ring, box(0.9, 1.0, 1.0), M.grip, 0, 0, 0, false, false);
        const cord = add(g, cyl(0.02, 0.02, 1, 6).rotateZ(Math.PI / 2), M.cord, 0, 0.3, 0);
        ring.position.y = 0.3;
        ends[side] = { ring, hit, cord };
      }
      return { role, g, grip, ends, x0: 0, set: 0, pull: 0, pullSide: 0 };
    }
    const cartS = makeCart('S'), cartO = makeCart('O');
    const cartsOf = (v) => (isSrc(v) ? [cartS] : [cartS, cartO]);
    const HOME = { source: { S: -0.5 }, observer: { S: -0.25, O: 0.25 } };   // (scene 2: 0.47 m to run away, 0.35 m towards the other: at 0.5v several crests either way)
    // a cart's set velocity (m/s of the scene, + to the right) from the menu: scene 1 towards A; scene 2 S towards O (+),
    // O towards S (+, so to the left)
    function velocityOf(cart, v = vals()) {
      if (isSrc(v)) return v.vs * CS;
      return cart.role === 'S' ? v.svs * CS : -v.vo * CS;
    }

    // ==================== the run ====================
    // The carts' motion is worked out once, when they are let go: for each, its stretches [{ t, x, u }] (from time t, at x,
    // with velocity u), ended by the bumpers or by the carts meeting. Before time 0 each stands at its place.
    // run.launched: let go at time 0 (else the carts stand still while time runs).
    const run = { t: 0, launched: false, segs: [[], []], cache: [new Map(), new Map(), new Map(), new Map()], end: Infinity, rec: [0, 0, 0, 0], last: [-1, -1, -1, -1], held: [null, null, null, null], logged: false, win: [], skip: [0, 0, 0, 0] };
    let fresh = true, stopSoon = false;
    answered = false;
    const period = () => SLOW / vals().freq;   // the time between crests, in seconds of the screen
    function plan() {
      const v = vals(), carts = cartsOf(v);
      run.win = []; run.skip = [0, 0, 0, 0];
      const segs = carts.map((c) => [{ t: 0, x: c.x0, u: run.launched ? velocityOf(c, v) : 0 }]);
      for (let n = 0; n < 6; n++) {
        const cur = segs.map((s) => s[s.length - 1]), tNow = Math.max(...cur.map((s) => s.t));
        const at = (s, t) => s.x + s.u * (t - s.t);
        let tn = Infinity, who = [];
        const consider = (t, list) => { if (t < tn - 1e-12) { tn = t; who = list; } else if (Math.abs(t - tn) <= 1e-12) who = [...new Set([...who, ...list])]; };
        cur.forEach((s, i) => { if (s.u) consider(s.t + ((s.u > 0 ? STOP : -STOP) - s.x) / s.u, [i]); });
        if (cur.length === 2) {
          const [a, b] = cur, rate = b.u - a.u, gap = at(b, tNow) - at(a, tNow);
          if (rate < -1e-12) consider(tNow + Math.max(0, gap - GAP) / -rate, [0, 1]);
        }
        if (!Number.isFinite(tn)) break;
        for (const i of who) if (cur[i].u) segs[i].push({ t: tn, x: at(cur[i], tn), u: 0 });
      }
      run.segs = segs;
      const last = Math.max(0, ...segs.map((s) => s[s.length - 1].t));
      run.end = run.launched ? last + 2.2 / CS + 2 * period() : Infinity;   // (after the last change has reached the microphones)
    }
    const segAt = (i, t) => { const s = run.segs[i] || []; let k = 0; while (k + 1 < s.length && s[k + 1].t <= t) k++; return k; };
    function xAt(i, t) {
      const s = run.segs[i]; if (!s || !s.length) return 0;
      if (t < 0) return s[0].x;
      const one = s[segAt(i, t)]; return one.x + one.u * (t - one.t);
    }
    // the cart's state at time t: −1 standing before it was let go, then the number of its stretch
    const stateAt = (i, t) => (t < 0 ? (run.segs[i]?.[0]?.u ? -1 : 0) : segAt(i, t));   // (a cart left standing: the same before and after)
    const speedAt = (i, t) => (t < 0 || !run.segs[i] ? 0 : run.segs[i][segAt(i, t)].u);

    // ---- crests and microphones ----
    // crest k sets off at k × period from where the speaker is then. The microphones: 0 A, 1 B, 3 C (scene 1), 2 O (scene 2).
    const emitT = (k) => k * period();
    const emitX = (k) => xAt(0, emitT(k));
    // What a microphone times: the crests, or for C every eighth of a period (marks of the same phase set off every P/8):
    // C's frequency changes all the time as the cart goes by, and two crests a period apart would give the mean over a
    // stretch in which φ changes much (at 1.5v the cart moves 0.3 m in a period). Mark k sets off at k·P/SUB.
    const SUB = [1, 1, 1, 8];
    const markP = (m) => period() / SUB[m], markT = (m, k) => k * markP(m);
    function arrival(m, k) {   // when mark k reaches microphone m (cached: the motion is fixed till the next start)
      const c = run.cache[m]; if (c.has(k)) return c.get(k);
      const t0 = markT(m, k), x0 = xAt(0, t0);
      let t;
      if (m < 2) t = t0 + Math.abs((m === 0 ? MIC : -MIC) - x0) / CS;
      else if (m === 3) t = t0 + Math.hypot(CX - x0, vals().dc) / CS;   // (C beside the track: the crest's sphere reaches it slantwise)
      else {   // the microphone O moves (slower than sound): |xO(t) − x0| − v(t − t0) only falls, so halve till found
        let lo = t0, hi = t0 + 0.1;
        const f = (tt) => Math.abs(xAt(1, tt) - x0) - CS * (tt - t0);
        while (f(hi) > 0) hi = t0 + (hi - t0) * 2;
        for (let n = 0; n < 50; n++) { const mid = (lo + hi) / 2; if (f(mid) > 0) lo = mid; else hi = mid; }
        t = hi;
      }
      c.set(k, t); return t;
    }
    const obsState = (m, t) => (m === 2 ? stateAt(1, t) : 0);
    // the frequency microphone m measures from crests k − 1 and k, or null where they are not a fair pair
    function pairFreq(m, k) {
      const a = arrival(m, k - 1), b = arrival(m, k);
      if (!(b > a + 1e-9)) return null;   // (reached at once or the later first: a source as fast as sound or faster)
      if (stateAt(0, markT(m, k - 1)) !== stateAt(0, markT(m, k))) return null;
      if (obsState(m, a) !== obsState(m, b)) return null;
      return SLOW / ((b - a) * SUB[m]);
    }
    // the latest fair pair to have reached microphone m by time t: { f, k } or null
    // A source faster than sound (advanced): the crests it sets off while moving reach a microphone ahead of it (A; C while
    // cos φ > v/vS) in the reverse order, mixed with others, from the moment the shock front gets there (the first of them)
    // till the last of the reversed ones. No frequency is read then ("—"): [from, till], or null if it does not happen.
    function windowOf(m) {
      if (run.win[m] !== undefined) return run.win[m];
      let w = null;
      const s = run.segs[0];
      if (run.launched && m !== 2 && s && s[0].u) {
        const P = markP(m), tStop = s.length > 1 ? s[1].t : 60, kLast = Math.min(40000, Math.floor((tStop - 1e-9) / P));
        let lo = Infinity, hi = -Infinity;
        for (let k = 0; k <= kLast; k++) {
          const a = arrival(m, k); lo = Math.min(lo, a);
          if (k && a <= arrival(m, k - 1) + 1e-9) hi = Math.max(hi, a, arrival(m, k - 1));
        }
        if (hi > -Infinity) w = [lo, hi];
      }
      return (run.win[m] = w);
    }
    const inWindow = (m, t) => { const w = windowOf(m); return !!w && t >= w[0] && t < w[1]; };
    function reading(m, t) {
      if (inWindow(m, t)) return null;
      const P = markP(m); let k = Math.floor(t / P) + 1;
      while (arrival(m, k) > t) k--;
      const w = windowOf(m);
      for (let n = 0; n < 400 * SUB[m]; n++, k--) {
        if (w && t >= w[0] && arrival(m, k) <= w[1]) return null;   // (not back past a reversed stretch: "—" till a fair pair after it)
        const f = pairFreq(m, k); if (f !== null) return { f, k };
      }
      return null;
    }
    function wayToC(t) {
      const got = reading(3, t); if (!got) return null;
      const te = markT(3, got.k - 0.5), u = speedAt(0, te); if (!(u > 0)) return null;   // (halfway between the two marks timed)
      const xe = xAt(0, te), dc = vals().dc, cos = (CX - xe) / Math.hypot(CX - xe, dc), q = u / CS;
      return { xe, deg: Math.acos(cos) / Math.PI * 180, f: 1 - q * cos > 1e-9 ? vals().freq / (1 - q * cos) : null };
    }
    const micsOf = (v) => (isSrc(v) ? [0, 1, 3] : [2]);
    const TRACE = ['fa', 'fb', 'fo', 'fc'];
    // a pair made while the carts kept the speeds they were let go with (not before, nor once one has stopped at a bumper or
    // at the other): what the microphone's board and the record table keep, so a row agrees with the speeds it lists
    const duringRun = (m, k) => run.launched && stateAt(0, markT(m, k)) === 0 && (m !== 2 || stateAt(1, arrival(m, k)) === 0)
      && (speedAt(0, markT(m, k)) !== 0 || (m === 2 && speedAt(1, arrival(m, k)) !== 0));
    function record(t) {   // the measured frequencies, put into the graph as the crests arrive (a step for each pair; a break between)
      for (const m of micsOf(vals())) {
        const tr = ctx.traces[TRACE[m]], w = windowOf(m);
        const step = (limit) => {
          for (let k = run.rec[m] + 1; arrival(m, k) <= limit; k++) {
            const f = pairFreq(m, k);
            const a = Math.max(0, arrival(m, k - 1)), b = arrival(m, k);
            if (f === null) tr.add(b, NaN);
            else { if (a > run.last[m] + 1e-9) tr.add(a, f); tr.add(b, f); if (duringRun(m, k)) run.held[m] = f; }
            run.last[m] = b;
            run.rec[m] = k;
          }
        };
        if (!w) { step(t); continue; }
        // (the reversed stretch: a break in the graph, then on from the crests that reach it afterwards)
        step(Math.min(t, w[0] - 1e-9));
        if (t < w[0]) continue;
        if (!run.skip[m]) { tr.add(w[0], NaN); run.skip[m] = 1; }
        if (t < w[1]) continue;
        if (run.skip[m] === 1) { let k = Math.floor(w[1] / markP(m)) + 1; while (arrival(m, k) > w[1]) k--; run.rec[m] = k; run.last[m] = w[1]; run.skip[m] = 2; }
        step(t);
      }
    }

    function toStart() {
      ctx.setPlaying(false);
      run.launched = false; run.t = 0; run.cache.forEach((c) => c.clear()); run.held = [null, null, null, null]; run.logged = false;
      plan();
      for (const m of [0, 1, 2, 3]) ctx.traces[TRACE[m]].clear();
      firstPairs();
      ctx.seek(0); fresh = true; stopSoon = false; moved = true;
    }
    function launch() {
      run.launched = cartsOf(vals()).some((c) => velocityOf(c) !== 0);
      run.cache.forEach((c) => c.clear()); plan(); fresh = false;
      // (pulled against a bumper or the other cart: nothing moves, so no run)
      if (run.launched && !run.segs.some((s) => s[0].u && !(s.length > 1 && s[1].t <= 1e-9))) { run.launched = false; run.cache.forEach((c) => c.clear()); plan(); }
      for (const m of [0, 1, 2, 3]) ctx.traces[TRACE[m]].clear();   // (a step taken from the start: nothing recorded twice)
      firstPairs();
    }
    // the graphs start from the crests that reach the microphones after time 0
    function firstPairs() { for (const m of [0, 1, 2, 3]) { let k = 1; while (arrival(m, k) > 0) k--; run.rec[m] = k; run.last[m] = -1; } }
    // a run over (the sound of the stopped cart has reached the microphones): a row of the record table, the prediction's answer
    function finish() {
      if (run.logged) return;
      run.logged = true;
      const v = vals(), lam = SOUND / v.freq, held = (m) => (run.held[m] ? comma(run.held[m]) : '—');
      if (isSrc(v) && v.vs > 0) {
        answered = true;
        ctx.tables.log?.add([comma(v.freq), fix(v.vs, 1), v.vs < 1 ? fix((1 - v.vs) * lam * 100, 1) : '—', fix((1 + v.vs) * lam * 100, 1), held(0), held(1)]);
      }
      if (isObs(v) && (v.svs !== 0 || v.vo !== 0)) {   // (the crests towards O are squeezed by S coming nearer; O's speed does not touch them)
        ctx.tables.logO?.add([comma(v.freq), fix(v.svs, 1), fix(v.vo, 1), fix((1 - v.svs) * lam * 100, 1), comma((1 + v.vo) * SOUND), held(2)]);
      }
    }
    function advance(t) {
      run.t = t; record(t);
      if (run.launched && t >= run.end) { stopSoon = true; finish(); }
      moved = true;
    }

    // ==================== the crests: rings in the level plane, and the dots they set off from ====================
    const SEG = 128, MOST = 48, WIDTH = 0.05;
    const fronts = new T.Group(); world.add(fronts); fronts.position.y = H * U + 0.01;
    const ringPos = new Float32Array(MOST * (SEG + 1) * 2 * 3), ringCol = new Float32Array(MOST * (SEG + 1) * 2 * 4);
    const ringIdx = [];
    for (let r = 0; r < MOST; r++) for (let s = 0; s < SEG; s++) { const b = (r * (SEG + 1) + s) * 2; ringIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    const ringGeo = new T.BufferGeometry();
    ringGeo.setAttribute('position', new T.BufferAttribute(ringPos, 3)); ringGeo.setAttribute('color', new T.BufferAttribute(ringCol, 4)); ringGeo.setIndex(ringIdx);
    const ringMesh = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }));
    ringMesh.frustumCulled = false; ringMesh.renderOrder = 5; fronts.add(ringMesh);
    const dots = new T.InstancedMesh(new T.CylinderGeometry(0.07, 0.07, 0.02, 12), new T.MeshBasicMaterial({ color: COL.front }), MOST);
    dots.frustumCulled = false; dots.count = 0; fronts.add(dots);
    const fc = new T.Color(COL.front), m4 = new T.Matrix4();
    const alphaOf = (r) => (r < FADE ? 0.85 : Math.max(0, 0.85 * (RMAX - r) / (RMAX - FADE)));
    // the crests alive at time t: [{ k, x (where it set off), r (its radius) }], m
    function alive(t) {
      const P = period(), out = [];
      for (let k = Math.floor(t / P); out.length < MOST; k--) {
        const r = CS * (t - emitT(k)); if (r > RMAX) break;
        out.push({ k, x: emitX(k), r });
      }
      return out;
    }
    function drawFronts(list, v) {
      let n = 0;
      if (v.fronts) for (const c of list) {
        if (c.r * U < WIDTH) continue;
        const a = alphaOf(c.r), r0 = c.r * U - WIDTH / 2, r1 = c.r * U + WIDTH / 2, cx = c.x * U;
        for (let s = 0; s <= SEG; s++) {
          const q = s / SEG * Math.PI * 2, cs = Math.cos(q), sn = Math.sin(q), b = (n * (SEG + 1) + s) * 2;
          ringPos.set([cx + r0 * cs, 0, r0 * sn, cx + r1 * cs, 0, r1 * sn], b * 3);
          ringCol.set([fc.r, fc.g, fc.b, a, fc.r, fc.g, fc.b, a], b * 4);
        }
        n++;
      }
      ringGeo.setDrawRange(0, n * SEG * 6); ringGeo.attributes.position.needsUpdate = true; ringGeo.attributes.color.needsUpdate = true;
      let d = 0;
      if (v.origins) for (const c of list) { m4.makeTranslation(c.x * U, 0, 0); dots.setMatrixAt(d++, m4); }
      dots.count = d; dots.instanceMatrix.needsUpdate = true;
      // (advanced) the crests as the spheres they are, above the plane drawn
      let n2 = 0;
      if (ctx.advanced && v.spheres) for (const c of list) {
        if (c.r * U < WIDTH) continue;
        m4.makeScale(c.r * U, c.r * U, c.r * U).setPosition(c.x * U, 0, 0); balls.setMatrixAt(n2++, m4);
      }
      balls.count = n2; balls.instanceMatrix.needsUpdate = true;
    }
    const balls = new T.InstancedMesh(new T.SphereGeometry(1, 40, 14, 0, TAU, 0, Math.PI / 2),
      new T.MeshBasicMaterial({ color: COL.front, transparent: true, opacity: 0.07, depthWrite: false, side: T.DoubleSide }), MOST);
    balls.frustumCulled = false; balls.count = 0; balls.renderOrder = 4; fronts.add(balls);

    // ---- the shock front (advanced, a source faster than sound): the cone the crests set off while moving all touch ----
    // Its tip moves on at vS from where the cart was let go (past the cart once it has stopped), sin θ = v/vS. Drawn from the
    // sphere of the last crest set off while moving to that of the first (or the oldest still drawn), and only above the bench.
    const NS = 24, NA = 48;
    const conePos = new Float32Array((NS + 1) * (NA + 1) * 3), coneIdx = [];
    for (let i = 0; i < NS; i++) for (let j = 0; j < NA; j++) { const b = i * (NA + 1) + j; coneIdx.push(b, b + 1, b + NA + 1, b + 1, b + NA + 2, b + NA + 1); }
    const coneGeo = new T.BufferGeometry(); coneGeo.setAttribute('position', new T.BufferAttribute(conePos, 3)); coneGeo.setIndex(coneIdx);
    const coneMesh = new T.Mesh(coneGeo, new T.MeshBasicMaterial({ color: COL.shock, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide }));
    coneMesh.frustumCulled = false; coneMesh.renderOrder = 6; coneMesh.visible = false; fronts.add(coneMesh);
    const shockMat = new T.MeshBasicMaterial({ color: COL.shock }), triMat = new T.MeshBasicMaterial({ color: 0xe3c26b, depthTest: false, transparent: true });
    const bar = (mat, thick) => { const o = add(fronts, box(1, thick, thick), mat, 0, 0, 0, false, false); o.visible = false; o.renderOrder = 11; return o; };
    function lay(o, a, b) {   // a thin bar from a to b (scene units, in the plane of the crests)
      const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
      o.visible = len > 0.02; if (!o.visible) return;
      o.position.set((a.x + b.x) / 2, 0.02, (a.z + b.z) / 2); o.scale.set(len, 1, 1); o.rotation.set(0, -Math.atan2(dz, dx), 0);
    }
    const shockLines = [bar(shockMat, 0.07), bar(shockMat, 0.07)], tri = [bar(triMat, 0.04), bar(triMat, 0.04), bar(triMat, 0.04)], phiBar = bar(triMat, 0.04);
    // the shock front now: { xa (its tip), q (vS/v), s1, s2 (along its side, m), sinT, cosT } or null
    function shockAt(t) {
      const s = run.segs[0]; if (!run.launched || !s || t <= 0) return null;
      const q = s[0].u / CS; if (q <= 1) return null;
      const tStop = s.length > 1 ? s[1].t : Infinity, teA = Math.min(t, tStop), teB = Math.max(0, t - RMAX / CS);
      if (teA <= teB) return null;
      const sinT = 1 / q, cosT = Math.sqrt(1 - sinT * sinT), u = s[0].u;
      return { xa: s[0].x + u * t, q, sinT, cosT, s1: u * (t - teA) * cosT, s2: u * (t - teB) * cosT, moving: t < tStop };
    }
    function drawShock(sh, on) {
      coneMesh.visible = !!(on && sh); shockLines.forEach((o) => { o.visible = false; });
      if (!coneMesh.visible) return;
      for (let i = 0; i <= NS; i++) {
        const sl = sh.s1 + (sh.s2 - sh.s1) * i / NS, ax = sl * sh.cosT, rho = sl * sh.sinT;
        const beta = rho > H ? Math.asin(H / rho) : Math.PI / 2;   // (above the bench: y ≥ −H in the plane's frame)
        for (let j = 0; j <= NA; j++) {
          const psi = -beta + (Math.PI + 2 * beta) * j / NA, b = (i * (NA + 1) + j) * 3;
          conePos[b] = (sh.xa - ax) * U; conePos[b + 1] = rho * Math.sin(psi) * U; conePos[b + 2] = rho * Math.cos(psi) * U;
        }
      }
      coneGeo.attributes.position.needsUpdate = true;
      for (const [o, side] of [[shockLines[0], 1], [shockLines[1], -1]]) {
        lay(o, new T.Vector3((sh.xa - sh.s1 * sh.cosT) * U, 0, side * sh.s1 * sh.sinT * U), new T.Vector3((sh.xa - sh.s2 * sh.cosT) * U, 0, side * sh.s2 * sh.sinT * U));
      }
    }

    // ---- the wavelength at a microphone: between the two crests either side of it, on the line of the track ----
    const span = new T.Group(); world.add(span);
    const spanMat = new T.MeshBasicMaterial({ color: 0xe3c26b, depthTest: false, transparent: true });
    function makeSpan() {
      const g = new T.Group(); span.add(g);
      const bar = add(g, box(1, 0.04, 0.04), spanMat, 0, 0, 0, false, false), e0 = add(g, box(0.04, 0.04, 0.4), spanMat, 0, 0, 0, false, false), e1 = add(g, box(0.04, 0.04, 0.4), spanMat, 0, 0, 0, false, false);
      [bar, e0, e1].forEach((o) => { o.renderOrder = 10; });
      return { g, bar, e0, e1 };
    }
    const spans = [makeSpan(), makeSpan(), makeSpan()];
    // the two crests either side of x, coming that way (dir +1: travelling to the right): their fronts on the line, or null
    function waveAt(list, x, dir) {
      const fr = list.map((c) => ({ k: c.k, at: c.x + dir * c.r })).sort((a, b) => a.k - b.k);
      for (let i = 0; i + 1 < fr.length; i++) {
        const older = fr[i], newer = fr[i + 1];   // (the older is farther along)
        if (dir * (older.at - x) >= 0 && dir * (newer.at - x) < 0) {
          if (stateAt(0, emitT(older.k)) !== stateAt(0, emitT(newer.k))) return null;
          return { a: Math.min(older.at, newer.at), b: Math.max(older.at, newer.at) };
        }
      }
      return null;
    }

    // ==================== names, the list of values ====================
    const L = { list: labelOf(true, 0), s: labelOf(false, 0.1), o: labelOf(false, 0.1), a: labelOf(false, 0.05), b: labelOf(false, 0.05), c: labelOf(false, 0.05),
      la: labelOf(false, 0.05), lb: labelOf(false, 0.05), lo: labelOf(false, 0.05), ring: labelOf(false, 0.1), tip: labelOf(false, 0.1),
      vt: labelOf(false, 0.05), vst: labelOf(false, 0.05), th: labelOf(false, 0.05), phi: labelOf(false, 0.05) };
    L.list.keep = true;
    let tipTime = 0;
    function say(text, where, seconds = 1.2) { name(L.tip, true, where, text); tipTime = seconds; moved = true; }

    // ==================== handling ====================
    // A cart is carried along the track (its place, 1 cm at a time; time back to the start). A ring is pulled away from
    // its cart: 1.5 cm for each 0.1v; let go, the cart sets off the other way (with the other, if that was left pulled).
    let setting = false;
    const set = (id, value) => { setting = true; ctx.set(id, value); setting = false; };
    const speedId = (cart) => (isSrc(vals()) ? 'vs' : cart.role === 'S' ? 'svs' : 'vo');
    const most = (cart) => (isSrc(vals()) ? (ctx.advanced ? 2 : 0.9) : 0.5);
    function ringSides(cart) { return isSrc(vals()) ? [-1] : [-1, 1]; }
    // the menu's value for a cart pulled on one side by d (m): the side it sets off to is −side
    function pulledValue(cart, side, d) {
      const n = Math.min(Math.round(most(cart) * 10), Math.max(0, Math.round(d / PULL)));
      const u = -side * n / 10;   // (in v, + to the right)
      if (isSrc(vals())) return Math.max(0, u);
      return cart.role === 'S' ? u : -u;   // (S: towards O is +; O: towards S, to the left, is +)
    }
    let grab = null;
    view.setTool({
      pick(r) {
        if (playingNow) return null;
        const list = [];
        for (const c of cartsOf(vals())) { list.push(c.grip); for (const s of ringSides(c)) list.push(c.ends[s].hit); }
        if (isSrc(vals())) list.push(gripC);
        const found = hitOf(r, list); if (!found) return null;
        if (found.object === gripC) return { kind: 'mic' };
        for (const c of cartsOf(vals())) {
          if (found.object === c.grip) return { kind: 'cart', cart: c };
          for (const s of ringSides(c)) if (found.object === c.ends[s].hit) return { kind: 'ring', cart: c, side: s };
        }
        return null;
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) {
        if (grip.kind === 'mic') {   // C: carried straight away from the track (or towards it)
          const line0 = new T.Vector3(CX * U, H * U, 0), s0 = along(r, line0, FORWARD);
          if (s0 === null || ctx.locked.has('dc')) { grab = { blocked: true }; if (s0 !== null) say('잠금', micC.position.clone().setY(2)); return true; }
          grab = { kind: 'mic', s0, line0, d0: vals().dc };
          if (!fresh) toStart();
          return true;
        }
        const line0 = new T.Vector3(0, H * U, 0), s0 = along(r, line0, RIGHT);
        if (s0 === null) { grab = { blocked: true }; return true; }
        if (grip.kind === 'ring' && ctx.locked.has(speedId(grip.cart))) { grab = { blocked: true }; say('잠금', grip.cart.g.position.clone().setY(2)); return true; }
        grab = { ...grip, s0, x0: grip.cart.x0, line0, pull0: grip.kind === 'ring' && grip.cart.pullSide === grip.side ? grip.cart.pull : 0 };
        if (!fresh) toStart();
        return true;
      },
      move(r) {
        if (!grab || grab.blocked) return;
        if (grab.kind === 'mic') {
          const s = along(r, grab.line0, FORWARD); if (s === null) return;
          const d = Math.max(DC[0], Math.min(DC[1], Math.round((grab.d0 + (s - grab.s0) / U) * 100) / 100));
          if (d !== vals().dc) { set('dc', d); toStart(); }
          return;
        }
        const s = along(r, grab.line0, RIGHT); if (s === null) return;
        const dx = (s - grab.s0) / U, v = vals(), c = grab.cart;
        if (grab.kind === 'cart') {
          let lo = isSrc(v) ? -(HALF - 0.015 - CART - 0.025 - most(c) * 10 * PULL) : -STOP, hi = isSrc(v) ? 0.6 : STOP;   // (scene 1: room for the ring pulled)
          if (isObs(v)) { if (c.role === 'S') hi = cartO.x0 - GAP; else lo = cartS.x0 + GAP; }
          const x = Math.max(lo, Math.min(hi, Math.round((grab.x0 + dx) * 100) / 100));
          if (x !== c.x0) { c.x0 = x; toStart(); }
          return;
        }
        const value = pulledValue(c, grab.side, grab.pull0 + (grab.side < 0 ? -dx : dx));
        c.pull = Math.abs(value) * 10 * PULL; c.pullSide = value === 0 ? 0 : grab.side;
        if (value !== vals()[speedId(c)]) { set(speedId(c), value); toStart(); }
        say(isSrc(v) ? `${fix(value, 1)}v` : `${fix(Math.abs(value), 1)}v ${value === 0 ? '' : (c.role === 'S') === (value > 0) ? (c.role === 'S' ? '→ O' : '→ S') : '멀어짐'}`, c.g.position.clone().setY(2.2), 1.5);
        moved = true;
      },
      end() {
        const held = grab; grab = null; moved = true;
        if (held && held.kind === 'ring' && !held.blocked && cartsOf(vals()).some((c) => velocityOf(c) !== 0)) { tipTime = 0.4; launch(); ctx.setPlaying(true); }
      },
    });

    // ==================== arrows ====================
    const arrows = [kit.arrow(COL.vel, 0.05), kit.arrow(COL.vel, 0.05)];
    arrows.forEach((a) => { a.visible = false; rig.add(a); });
    function put(one, on, from, length) {
      one.visible = on && Math.abs(length) > 0.05;
      if (!one.visible) return;
      one.position.copy(from); one.aim(length >= 0 ? RIGHT : LEFT); one.setLength(Math.abs(length));
    }

    // ==================== drawing ====================
    function placeCart(c, i, t, v) {
      const x = xAt(i, t);
      c.g.position.set(x * U, 0, 0);
      for (const side of [-1, 1]) {
        const e = c.ends[side], show = ringSides(c).includes(side) && (!run.launched || t <= 0);
        e.ring.visible = show; e.cord.visible = show;
        if (!show) continue;
        const pulled = fresh && c.pullSide === side ? c.pull : 0, edge = side * CART * U, at = edge + side * (0.25 + pulled * U);
        e.ring.position.x = at;
        const len = Math.abs(at - edge) - 0.15; e.cord.scale.x = Math.max(0.01, len); e.cord.position.x = edge + side * len / 2;
      }
    }
    function draw() {
      const v = vals(), t = run.t, src = isSrc(v);
      micA.visible = src; micB.visible = src; micC.visible = src; micC.position.z = v.dc * U; cartO.g.visible = !src;
      const carts = cartsOf(v);
      carts.forEach((c, i) => placeCart(c, i, t, v));
      const list = alive(t);
      drawFronts(list, v);
      // ---- velocities: 1v to 30 cm ----
      carts.forEach((c, i) => {
        const u = fresh ? velocityOf(c) : speedAt(i, t);
        put(arrows[i], v.velocity, new T.Vector3(c.g.position.x + Math.sign(u) * (CART * U + 0.1), 0.95, 0.75), u / CS * 3);
      });
      if (src) arrows[1].visible = false;
      ctx.key(v.velocity ? [{ color: HEX(COL.vel), name: '속도' }] : []);
      // ---- names and readings ----
      const hint = (text) => (!playingNow ? ` (${text})` : '');
      const xs = carts[0].g.position.x;
      name(L.s, true, new T.Vector3(xs, H * U + 0.9, 0), `음원 S${hint('끌어 옮기기')}`);
      const ringCart = src ? cartS : cartO, ringSide = src ? -1 : 1;
      name(L.ring, !playingNow && fresh && ringCart.ends[ringSide].ring.visible, ringCart.g.position.clone().add(new T.Vector3(ringCart.ends[ringSide].ring.position.x, 0.6, -0.9)), '고리를 당겼다 놓기');
      const read = (m) => { const r = reading(m, t); return r ? `${comma(r.f)} Hz` : '—'; };
      name(L.a, src, new T.Vector3(MIC * U, H * U + 0.7, 0), src ? `A ${read(0)}` : '');
      name(L.b, src, new T.Vector3(-MIC * U, H * U + 0.7, 0), src ? `B ${read(1)}` : '');
      name(L.c, src, new T.Vector3(CX * U, H * U + 0.7, v.dc * U), src ? `C${fresh ? hint('끌어 옮기기') : ''} ${read(3)}` : '');
      name(L.o, !src, new T.Vector3(cartO.g.position.x, H * U + 0.9, 0), src ? '' : `관측자 O${hint('끌어 옮기기')} ${read(2)}`);
      // ---- wavelengths ----
      const spot = (sp, lab, x, dir, on, z) => {
        const w = on ? waveAt(list, x, dir) : null;
        sp.g.visible = !!w; if (!w) { lab.l.show(false); return; }
        const len = (w.b - w.a) * U; sp.g.position.set((w.a + w.b) / 2 * U, H * U + 0.02, z);
        sp.bar.scale.x = Math.max(0.01, len); sp.e0.position.x = -len / 2; sp.e1.position.x = len / 2;
        name(lab, true, new T.Vector3((w.a + w.b) / 2 * U, H * U + 0.05, z - 0.5), `파장 ${fix(w.b - w.a, 2)} m`);
      };
      spot(spans[0], L.la, MIC - 0.15, 1, src && v.lambda && v.vs < 1, -0.9);
      // ---- (advanced) the shock front, its triangle while the cart runs, and the way the sound reaching C came ----
      const adv = ctx.advanced, sh = adv && src ? shockAt(t) : null;
      drawShock(sh, adv && src && v.cone);
      const triOn = !!(sh && v.cone && sh.moving);
      tri.forEach((o) => { o.visible = false; });
      if (triOn) {
        const x0 = run.segs[0][0].x, D = sh.xa - x0, O0 = new T.Vector3(x0 * U, 0, 0), A0 = new T.Vector3(sh.xa * U, 0, 0);
        const Tp = new T.Vector3((sh.xa - D * sh.cosT * sh.cosT) * U, 0, D * sh.cosT * sh.sinT * U);
        lay(tri[0], O0, A0); lay(tri[1], O0, Tp); lay(tri[2], A0, Tp);
        name(L.vst, true, new T.Vector3((x0 + sh.xa) / 2 * U, H * U, -0.5), `${it('v')}<sub>S</sub>${it('t')}`);
        name(L.vt, true, new T.Vector3((O0.x + Tp.x) / 2 - 0.3, H * U, Tp.z / 2), `${it('v')}${it('t')}`);
        name(L.th, true, new T.Vector3(A0.x - 0.6, H * U, 0.35), `${it('θ')} ${fix(Math.asin(sh.sinT) / Math.PI * 180, 0)}°`);
      } else { L.vst.l.show(false); L.vt.l.show(false); L.th.l.show(false); }
      const cWay = adv && src && v.phi ? wayToC(t) : null;
      phiBar.visible = false;
      if (cWay) {
        lay(phiBar, new T.Vector3(cWay.xe * U, 0, 0), new T.Vector3(CX * U, 0, v.dc * U));
        name(L.phi, true, new T.Vector3(cWay.xe * U, H * U, -0.45), `${it('φ')} ${fix(cWay.deg, 0)}°`);
      } else L.phi.l.show(false);
      spot(spans[1], L.lb, -MIC + 0.15, -1, src && v.lambda, -0.9);
      spot(spans[2], L.lo, cartO.g.position.x / U, 1, !src && v.lambda, -0.9);
      // ---- the list of values ----
      L.list.l.show(!!v.numbers);
      if (v.numbers) {
        const f = v.freq, lam = SOUND / f, out = [], narrow = tall() || low.matches;   // (a phone held sideways: short lines too)
        const held = (m) => (run.held[m] ? `${comma(run.held[m])} Hz` : null);
        if (narrow) out.push(`${it('v')} ${SOUND} m/s · ${it('f')} ${comma(f)} Hz · ${it('λ')} = ${it('v')}/${it('f')} = ${fix(lam, 2)} m`);
        else out.push(`소리의 속력 ${it('v')} ${SOUND} m/s · 음원의 진동수 ${it('f')} ${comma(f)} Hz · 파장 ${it('λ')} = ${it('v')}/${it('f')} = ${fix(lam, 2)} m`);
        const kept = (m) => (held(m) && !narrow ? ` (움직이는 동안 ${held(m)})` : '');
        const cLine = (short) => {   // C: what it measures; advanced, the formula with φ as well (while the sound reaching it came from the moving cart)
          const way = ctx.advanced ? wayToC(t) : null;
          if (!way) return short ? `C: 잰 값 ${read(3)}` : `C의 진동수(레일에서 ${fix(v.dc, 2)} m) 잰 값 ${read(3)}`;
          const fc = way.f ? `${comma(way.f)} Hz` : '—';
          return short ? `C: 식 ${fc} (${it('φ')} ${fix(way.deg, 0)}°) · 잰 값 ${read(3)}`
            : `C의 진동수(식) ${it('v')}/(${it('v')} − ${it('v')}<sub>S</sub> cos ${it('φ')})·${it('f')} = ${fc} (${it('φ')} = ${fix(way.deg, 0)}°) · 잰 값 ${read(3)}`;
        };
        if (src) {
          const u = v.vs, fa = u < 1 ? `${comma(f / (1 - u))} Hz` : '—', fb = `${comma(f / (1 + u))} Hz`;
          out.push(`음원의 속력 ${it('v')}<sub>S</sub> ${ratio(u)} (${comma(u * SOUND)} m/s)`);
          if (ctx.advanced && u > 1) out.push(narrow ? `충격파면: sin ${it('θ')} = ${it('v')}/${it('v')}<sub>S</sub> → ${it('θ')} ${fix(Math.asin(1 / u) / Math.PI * 180, 0)}°`
            : `충격파면의 각: sin ${it('θ')} = ${it('v')}/${it('v')}<sub>S</sub> = ${fix(1 / u, 2)} → ${it('θ')} = ${fix(Math.asin(1 / u) / Math.PI * 180, 0)}°`);
          if (narrow) {
            out.push(`A: 식 ${fa} · 잰 값 ${read(0)}`, `B: 식 ${fb} · 잰 값 ${read(1)}`, cLine(true));
            if (held(0) || held(1)) out.push(`움직이는 동안: A ${held(0) || '—'} · B ${held(1) || '—'}`);
          } else {
            out.push(`A의 진동수(식) ${it('v')}/(${it('v')} − ${it('v')}<sub>S</sub>)·${it('f')} = ${fa} · 잰 값 ${read(0)}${kept(0)}`);
            out.push(`B의 진동수(식) ${it('v')}/(${it('v')} + ${it('v')}<sub>S</sub>)·${it('f')} = ${fb} · 잰 값 ${read(1)}${kept(1)}`);
            out.push(cLine(false));
          }
        } else {
          const us = v.svs, uo = v.vo, fo = `${comma(f * (1 + uo) / (1 - us))} Hz`;
          out.push(narrow ? `S ${ratio(us)} · O ${ratio(uo)} (가까워지는 쪽 +)` : `음원 S의 속도 ${ratio(us)} · 관측자 O의 속도 ${ratio(uo)} (서로 가까워지는 쪽 +)`);
          out.push(`O에 대한 음파의 속력 ${it('v')} + ${it('v')}<sub>O</sub> = ${comma((1 + uo) * SOUND)} m/s`);
          if (narrow) { out.push(`O: 식 ${fo} · 잰 값 ${read(2)}`); if (held(2)) out.push(`움직이는 동안: ${held(2)}`); }
          else out.push(`O의 진동수(식) (${it('v')} + ${it('v')}<sub>O</sub>)/(${it('v')} − ${it('v')}<sub>S</sub>)·${it('f')} = ${fo} · 잰 값 ${read(2)}${kept(2)}`);
          // (the run over before two crests sent out on the move had reached O on the move: no measured value to set against the formula)
          if (run.logged && !held(2)) out.push(narrow ? '달린 거리가 짧아, 움직이는 동안의<br>진동수를 재기 전에 멈췄습니다' : '달린 거리가 짧아, 움직이는 동안의 진동수를 재기 전에 멈췄습니다');
        }
        L.list.l.write(out.join('<br>'));
        const depth = new T.Vector3(0, 0.5, 0);
        if (tall()) overPremise(L.list, 8, depth); else pin(L.list, 16, 10, depth);
      }
    }

    // ==================== (advanced) the wave reaching each microphone ====================
    // The pressure at the microphone over the last 3 ms: the crests reaching it at time τ set off at the times te with
    // te + (distance from where the speaker then was)/v = τ (one such te below the speed of sound; ahead of a source faster
    // than sound, several, and the waves add). Each the same height: how loud it is (the distance) is not drawn.
    const SPAN = 3;   // seconds of the screen (ms of the real time)
    function micAt(m, tau) { return m === 0 ? [MIC, 0] : m === 1 ? [-MIC, 0] : m === 3 ? [CX, vals().dc] : [xAt(1, tau), 0]; }
    function pressure(m, tau) {
      const P = period(), [mx, mz] = micAt(m, tau), h = (te) => te + Math.hypot(mx - xAt(0, te), mz) / CS - tau;
      const step = P / 6, far = tau - 2.6 / CS;
      let sum = 0, hi = tau, hHi = h(hi);
      for (let lo = tau - step; lo >= far; lo -= step) {
        const hLo = h(lo);
        if ((hLo <= 0) !== (hHi <= 0)) {
          let a = lo, b = hi;
          for (let i = 0; i < 24; i++) { const mid = (a + b) / 2; if ((h(mid) <= 0) === (hLo <= 0)) a = mid; else b = mid; }
          sum += Math.cos(TAU * (a + b) / 2 / P);
        }
        hi = lo; hHi = hLo;
      }
      return sum;
    }
    ctx.pictures.wave = {
      key: () => `${run.t.toFixed(3)}:${vals().freq}:${vals().scene}:${vals().dc}:${run.launched}:${fresh}:${cartS.x0}:${cartO.x0}`,
      paint(gr, w, h, size) {
        const v = vals(), rows = isSrc(v) ? [[0, 'A'], [1, 'B'], [3, 'C']] : [[2, 'O']], t = run.t, N = 420;
        const top = size * 0.4, bottom = h - size * 1.6, each = (bottom - top) / rows.length, left = size * 1.6, right = w - 4;
        rows.forEach(([m, name], n) => {
          const mid = top + each * (n + 0.5), amp = each * 0.2;
          gr.strokeStyle = 'rgba(243, 238, 223, 0.25)'; gr.lineWidth = 1; gr.beginPath(); gr.moveTo(left, mid); gr.lineTo(right, mid); gr.stroke();
          gr.fillStyle = MIC_COL[m]; gr.textAlign = 'left'; gr.fillText(name, 0, mid);
          const pts = [];
          for (let i = 0; i <= N; i++) { const tau = t - SPAN + SPAN * i / N; pts.push([tau, Math.max(-2.2, Math.min(2.2, pressure(m, tau)))]); }
          line(gr, pts, (x) => left + (x - (t - SPAN)) / SPAN * (right - left), (y) => mid - y * amp, MIC_COL[m], 1.6);
        });
        gr.fillStyle = INK; gr.textAlign = 'right'; gr.fillText('지금', right, h - size * 0.7);
        gr.textAlign = 'left'; gr.fillText(`← ${SPAN} ms 전 · 진폭은 같게 그림`, left, h - size * 0.7);
      },
    };

    // ==================== (advanced, scene 2) the frequency ratio against the speed ratio ====================
    // the source coming nearer v/(v − vS) and the observer coming nearer (v + vO)/v, with the record table's rows where just
    // one of the two moved, and where the setting now is (a ring, if just one moves)
    const RCOL = ['#ff8a7a', '#8fd68a'];
    const num = (text) => Number(String(text).replace(/,/g, '').replace('−', '-'));
    ctx.pictures.ratio = {
      key: () => { const rows = ctx.tables.logO?.rows || []; return `${vals().svs}:${vals().vo}:${rows.length}:${rows.length ? rows[rows.length - 1].join() : ''}`; },
      paint(gr, w, h, size) {
        const v = vals();
        const a = axes(gr, w, h, size, { x0: -0.6, x1: 0.6, y0: 0, y1: 2.5, xTicks: [-0.5, 0, 0.5], yTicks: [0, 0.5, 1, 1.5, 2, 2.5], fx: (x) => fix(x, 1), fy: (y) => fix(y, 1),
          xName: '속도 ÷ 소리의 속력 (다가가는 쪽 +)', yName: '진동수 ÷ 음원의 진동수', read: { x: (u) => fix(u, 2) } });
        const src = [], obs = [];
        for (let i = 0; i <= 120; i++) { const u = -0.6 + 1.2 * i / 120; src.push([u, 1 / (1 - u)]); obs.push([u, 1 + u]); }
        gr.save(); gr.beginPath(); gr.rect(a.left, a.top, a.right - a.left, a.bottom - a.top); gr.clip();
        line(gr, src, a.px, a.py, RCOL[0], 2); line(gr, obs, a.px, a.py, RCOL[1], 2);
        for (const row of ctx.tables.logO?.rows || []) {
          const f0 = num(row[0]), us = num(row[1]), uo = num(row[2]), fo = num(row[5]);
          if (!Number.isFinite(fo) || (us !== 0) === (uo !== 0)) continue;
          dot(gr, a.px(us || uo), a.py(fo / f0), size * 0.32, RCOL[us ? 0 : 1]);
        }
        if ((v.svs !== 0) !== (v.vo !== 0)) {
          const u = v.svs || v.vo, y = v.svs ? 1 / (1 - u) : 1 + u;
          gr.strokeStyle = INK; gr.lineWidth = 1.5; gr.beginPath(); gr.arc(a.px(u), a.py(y), size * 0.55, 0, TAU); gr.stroke(); readDot(gr, a.px(u), a.py(y), undefined, INK);
        }
        gr.restore();
        // (the names written with their subscripts: pieces [text, lowered?], the lowered ones smaller)
        const write = (pieces, x, y, color) => {
          gr.fillStyle = color; gr.textAlign = 'left'; const font = gr.font;
          for (const [text, low] of pieces) {
            gr.font = low ? font.replace(/[\d.]+px/, (q) => `${parseFloat(q) * 0.72}px`) : font;
            gr.fillText(text, x, low ? y + size * 0.25 : y); x += gr.measureText(text).width;
          }
          gr.font = font;
        };
        // (in the empty upper left of the plot)
        write([['음원이 다가갈 때 v/(v − v', 0], ['S', 1], [')', 0]], a.left + size * 0.5, a.top + size * 0.9, RCOL[0]);
        write([['관측자가 다가갈 때 (v + v', 0], ['O', 1], [')/v', 0]], a.left + size * 0.5, a.top + size * 2.1, RCOL[1]);
      },
    };

    // ==================== framing ====================
    function frame() {
      view.look(tall() ? { target: [0, 0.6, 0], r: 34, theta: -Math.PI / 2, phi: 0.6 } : { target: [0, 0.6, 0.5], r: Math.max(21, 12 / S.across()), theta: 0, phi: 0.75 });
    }
    let tallWas = tall();
    view.onUpdate(() => { if (tall() === tallWas) return false; tallWas = tall(); frame(); moved = true; return true; });
    view.onUpdate(() => layOut(Object.values(L)));

    // ==================== the frame's events ====================
    function home() { const h = HOME[vals().scene]; cartS.x0 = h.S; if (h.O !== undefined) cartO.x0 = h.O; for (const c of [cartS, cartO]) { c.pull = 0; c.pullSide = 0; } }
    // the rings drawn pulled as far as the menu's speeds say
    function pullsFromMenu() {
      for (const c of cartsOf(vals())) {
        const u = velocityOf(c) / CS;   // (v, + to the right)
        c.pull = Math.abs(u) * 10 * PULL; c.pullSide = u > 0 ? -1 : u < 0 ? 1 : 0;
      }
    }
    const was = { ...ctx.values };
    ctx.on('change', (id) => {
      moved = true;
      if (ctx.values[id] === was[id]) return;
      was[id] = ctx.values[id];
      if (setting) return;
      if (id === 'scene') { advOn(); home(); pullsFromMenu(); toStart(); frame(); return; }
      if (['freq', 'vs', 'svs', 'vo', 'dc'].includes(id)) { pullsFromMenu(); toStart(); }
    });
    ctx.on('tick', (t, dt) => { if (dt) advance(t); });
    ctx.on('play', (on) => {
      playingNow = on; moved = true; if (!on) return;
      if (sound.ac) wake();
      if (fresh) launch();
    });
    ctx.on('action', (id) => {
      moved = true;
      if (id === 'reset') toStart();
      if (id === 'step' && fresh) { launch(); advance(0.05); }
    });
    ctx.on('view', () => { moved = true; });
    // (the frame turns off a toggle while it is out of sight: the shock front and C's angle come back on with the advanced scene 1)
    const keep = { cone: true, phi: true };   // (as the user last left them)
    ctx.on('change', (id) => { if (id in keep && !setting && ctx.advanced && isSrc(vals())) keep[id] = ctx.values[id]; });
    function advOn() { if (ctx.advanced && isSrc(vals())) { set('cone', keep.cone); set('phi', keep.phi); } }
    let advWas = ctx.advanced;
    ctx.on('mode', () => {
      moved = true; if (ctx.advanced === advWas) return; advWas = ctx.advanced;
      if (!ctx.advanced && vals().vs > 0.9) set('vs', 0.9);
      advOn();
      pullsFromMenu(); toStart();
    });

    // ==================== sound: what the chosen microphone measures (or the speaker itself) ====================
    // At the real frequency (the user's choice, 2026-12-14: a quarter as high went below what a phone's speaker gives well, so
    // the higher tone sounded louder too, as if loudness and pitch were one). Two things set its loudness:
    //  · the ear: a tone of each frequency is brought to the loudness of 1,000 Hz (ISO 226, 60 phon), so pitch alone does not
    //    change it;
    //  · the distance: the amplitude goes as 1/r, r how far the latest crest to reach the microphone had come, so a cart drawing
    //    near grows louder little by little while its frequency stays the same. The speaker itself (S) is heard from close by.
    // Off at first; a phone wants a touch before it plays, which choosing a microphone is. Silent while time stands still and
    // before two crests have reached the microphone.
    const sound = { ac: null, osc: null, gain: null, on: false, level: 0 };
    function wake() {
      if (!sound.ac) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        const ac = sound.ac = new AC(), osc = sound.osc = ac.createOscillator(), gain = sound.gain = ac.createGain();
        osc.type = 'sine'; gain.gain.value = 0; osc.connect(gain); gain.connect(ac.destination); osc.start();
      }
      if (sound.ac.state !== 'running') sound.ac.resume().catch(() => {});   // (suspended, or iOS's "interrupted" after the phone slept)
    }
    // the sound pressure level (dB) a tone needs to sound as loud as 1,000 Hz at 60 dB (ISO 226:2003, 60 phon)
    const PHON = [[125, 75.6], [160, 72.5], [200, 69.9], [250, 67.5], [315, 65.4], [400, 63.5], [500, 62.1], [630, 60.8], [800, 59.9],
      [1000, 60.0], [1250, 62.2], [1600, 63.2], [2000, 60.0], [2500, 57.3], [3150, 56.4], [4000, 57.6], [5000, 60.9], [6300, 66.4],
      [8000, 71.7], [10000, 73.2], [12500, 68.6]];
    function equalLoud(f) {   // the gain that brings a tone of frequency f to the loudness of 1,000 Hz (kept within −12 dB ~ +8 dB)
      let L = PHON[PHON.length - 1][1];
      if (f <= PHON[0][0]) L = PHON[0][1];
      else for (let i = 1; i < PHON.length; i++) if (f <= PHON[i][0]) {
        const [f0, l0] = PHON[i - 1], [f1, l1] = PHON[i], w = Math.log(f / f0) / Math.log(f1 / f0); L = l0 + (l1 - l0) * w; break;
      }
      return 10 ** (Math.min(8, Math.max(-12, L - 60)) / 20);   // (a tone the ear hears well wants less)
    }
    const LOUD = 0.1, NEAR = 0.4, CLOSEST = 0.15;   // the gain at 1,000 Hz from 0.4 m; nearer than 0.15 m counts as 0.15 m
    function tone(f, r) {
      if (!sound.ac) return;
      const now = sound.ac.currentTime, level = f ? Math.min(0.3, LOUD * equalLoud(f) * NEAR / Math.max(CLOSEST, r)) : 0;
      if (f) sound.osc.frequency.setTargetAtTime(f, now, 0.004);
      if (Math.abs(level - sound.level) > 1e-4) { sound.gain.gain.setTargetAtTime(level, now, sound.on && f ? 0.03 : 0.015); sound.level = level; }
      sound.on = !!f;
    }
    // what to play now: { f, r } (r the distance the sound has come, m), or null for silence
    function heard() {
      const v = vals(), pick = isSrc(v) ? v.listen : v.listenO;
      if (!playingNow || !pick || pick === 'off') return null;
      if (pick === 's') return { f: v.freq, r: NEAR };
      const m = { a: 0, b: 1, o: 2, c: 3 }[pick], got = reading(m, run.t); if (!got) return null;
      let k = Math.floor(run.t / markP(m)) + 1;   // the latest mark to have reached the microphone
      while (arrival(m, k) > run.t) k--;
      const at = arrival(m, k), mx = m === 2 ? xAt(1, at) : m === 0 ? MIC : m === 1 ? -MIC : CX;
      return { f: got.f, r: Math.hypot(mx - xAt(0, markT(m, k)), m === 3 ? vals().dc : 0) };
    }
    // the shock front reaching the microphone listened to: a short low thud (the real one is a sharp double crack)
    function boom() {
      if (!sound.ac) return;
      const ac = sound.ac, n = Math.floor(ac.sampleRate * 0.3), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 10);
      const src = ac.createBufferSource(), low = ac.createBiquadFilter(), g = ac.createGain();
      low.type = 'lowpass'; low.frequency.value = 500; g.gain.value = 0.6;
      src.buffer = buf; src.connect(low); low.connect(g); g.connect(ac.destination); src.start();
    }
    let boomT = -1;
    function boomSoon() {
      const v = vals(), pick = isSrc(v) ? v.listen : v.listenO, m = { a: 0, b: 1, o: 2, c: 3 }[pick];
      if (playingNow && m !== undefined) { const w = windowOf(m); if (w && boomT < w[0] && run.t >= w[0]) boom(); }
      boomT = run.t;
    }
    const hush = () => { if (document.hidden) tone(0); };
    const leave = () => {   // (made before the frame told of a simulation closed, its leave(): the address changes)
      if (/\/M-14(\?|$)/.test(location.hash)) return;   // (still here: another mode)
      if (sound.ac) sound.ac.close(); sound.ac = null;
      document.removeEventListener('visibilitychange', hush); window.removeEventListener('hashchange', leave);
    };
    document.addEventListener('visibilitychange', hush); window.addEventListener('hashchange', leave);
    ctx.on('change', (id) => { if ((id === 'listen' || id === 'listenO') && ctx.values[id] !== 'off') wake(); });

    home(); pullsFromMenu(); toStart();
    let framed = false, lastNow = performance.now();
    return {
      state: () => ({ t: run.t, launched: run.launched, segs: run.segs, fresh, read: [0, 1, 2, 3].map((m) => reading(m, run.t)), held: run.held, sound: sound.ac && { state: sound.ac.state, on: sound.on, f: sound.osc.frequency.value, level: sound.level } }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
        if (!framed) { framed = true; ctx.setView('top'); frame(); }
        if (stopSoon) { stopSoon = false; ctx.setPlaying(false); }
        const h = heard(); tone(h ? h.f : 0, h ? h.r : NEAR); boomSoon();
        if (tipTime > 0) { tipTime -= dt; if (tipTime <= 0) { L.tip.l.show(false); moved = true; } }
        if (cameraMoved()) moved = true;
        if (!moved) return false;
        moved = false; draw(); layOut(Object.values(L));
        return true;
      },
    };
  },
};
