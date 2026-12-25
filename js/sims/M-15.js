// M-15 The interference of sound waves and noise control (3D). Three scenes (the user's choices, 2026-12-14):
//
// Scene 1, two speakers (the textbook's activity and figure III-21): S1 and S2, fed by one signal generator, face the
// front of the bench; a microphone on a stand is carried freely in the level plane through the speakers' cones. The
// crests (solid) and troughs (dashed) spread as half circles in that plane, S1 blue and S2 orange, 1,000 times slower.
// Where two of the same kind meet: a red dot (constructive); a crest and a trough: a hollow ring (destructive).
//
// Scene 2, noise-cancelling headphones (figure III-22 and the problem on p. 127): noise comes in from the left to a
// plaster bust wearing a headphone cup cut in half, drawn large (one unit of the scene is 2 cm). The cup is much smaller than
// the wavelength, so the air inside it is squeezed and stretched all together (the Fable review, 2026-12-14): the air's
// density is shown as the depth of a colour on the cut face, and with the noise cancelled only the inside goes still.
//
// Scene 3 (advanced), beats: two tuning forks on resonance boxes, 440 Hz; a weight on B's prong lowers it to 430 Hz. At
// the real speed: what matters is what is heard (the user, 2026-12-14); the screen follows the sound.
//
// The amplitude of a speaker's sound falls as 1/r (one speaker's amplitude 1 m away is 1), so the loudest places are not
// exactly where the path difference is an even number of half wavelengths (the Fable review): the microphone's list shows
// the amplitudes of S1 alone, S2 alone and both.

import { createStage, GOLD, INK, BLUE, TAU, fix, comma, line, readAxes, readDot } from '../frame/stage.js';

const SLOW = 1000, SOUND = 340, CS = SOUND / SLOW;   // shown 1,000 times slower (scenes 1 and 2): the clock counts real ms
const isTwo = (v) => v.scene === 'two', isAnc = (v) => v.scene === 'anc', isBeat = (v) => v.scene === 'beat';
const it = (text) => `<i style="font-family: Georgia, serif">${text}</i>`;
const ORANGE = '#f0a25a', RED = '#ff8a7a';

// ---- scene 1 (lengths in m; one unit of the scene is 20 cm) ----
const U1 = 5;
const SZ = -0.6;                   // the speakers' fronts
const H1 = 0.2;                    // the height of their cones and of the microphone: the plane the crests are drawn in
const XMAX = 1.9, ZMAX = 0.74;     // where the microphone may go (on the bench, in front of the speakers)
const RMAX = 2.4, FADE = 1.8;      // the crests drawn out to 2.4 m, fading from 1.8 m
const MEET = 1.9;                  // meeting points marked where both crests have come less than this
const COL = { s1: 0x2f62b8, s2: 0xd2772a, add: 0xc8392f, cut: 0x2f62b8, path: 0xb8902e };

// ---- scene 2 (one unit of the scene is 2 cm) ----
const U2 = 50;
const CUP = { x0: -0.75, x1: 1.45, y: 10.9, r: 2.2 };   // the inside of the cup, in units of the scene
const XE = 1.3 / U2;                                   // the ear ③ (m)
const BUST = { scale: 0.2, at: [4.3, 5.72, -0.8], turn: -0.25 };   // the scan (mm, z up): on the bench, the right ear at the cup
const LIFT = CUP.y - 2.0, RISE = 5.5;                  // the noise source on a stand, the control box on a riser
const SRC_X = -7;                                       // the noise source (units of the scene)
const NOISE = { one: [{ f: 400, a: 1, p: 0 }], two: [{ f: 300, a: 1, p: 0 }, { f: 900, a: 1, p: 1.1 }] };

// ---- scene 3 (one unit of the scene is 5 cm) ----
const FA = 440;
const FORK_X = 4.5;

// (a slider's own writing knows nothing of the mode: kept here by create)
let advNow = false;
let answered = false;   // scene 1's prediction: both sounds have been heard in the middle, in front of the speakers
const phaseText = (x) => {
  const name = x === 0 ? '같은 위상' : x === 180 ? '반대 위상' : `주기의 ${x / 15}/24 늦춤`;
  return advNow ? `${name} (${x}°)` : name;
};

export default {
  premise: (v) => (isTwo(v)
    ? `소리의 속력은 ${SOUND} m/s이고, 1,000배 느리게 보입니다. 파면은 스피커의 콘 높이에서 수평으로 자른 모습입니다(실선: 마루, 공기가 가장 빽빽한 곳 · 점선: 골, 가장 성긴 곳). 진폭은 스피커에서의 거리에 반비례합니다(스피커 하나에서 1 m인 곳을 1로 함). 벽과 실험대에서 반사하는 소리는 무시합니다`
    : isAnc(v)
      ? `소리의 속력은 ${SOUND} m/s이고, 1,000배 느리게 보입니다. 길이는 실제 크기입니다. 공기의 빽빽함을 색의 진하기로 나타냅니다(진할수록 빽빽함). 귀덮개 안은 파장보다 훨씬 좁아, 그 안의 공기는 어디서나 함께 빽빽해지고 성겨진다고 봅니다. 귀덮개가 막아 주는 소리는 무시합니다`
      : '실제 빠르기로 보입니다. 두 소리굽쇠의 소리는 크기가 같고, 울리는 동안 줄어들지 않는다고 봅니다. 반사하는 소리는 무시합니다'),
  fixedViews: ['front', 'top'],
  camera: { target: [0, 0.8, 0.5], r: 24, theta: 0, phi: 0.85, rMax: 40 },
  clock: (t, v) => (isBeat(v) ? `${t.toFixed(2)} s` : `${t.toFixed(2)} ms`),
  traces: {
    p1: { window: 6, range: 1, read: (u) => fix(u, 2) }, p2: { window: 6, range: 1, read: (u) => fix(u, 2) }, ps: { window: 6, range: 1, read: (u) => fix(u, 2) },
    pn: { window: 8, range: 1, read: (u) => fix(u, 2) }, pa: { window: 8, range: 1, read: (u) => fix(u, 2) }, pe: { window: 8, range: 1, read: (u) => fix(u, 2) },
  },
  stepTime: 0.05,
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'two',
        options: [{ id: 'two', label: '두 스피커의 간섭' }, { id: 'anc', label: '소음 제거' }, { id: 'beat', label: '맥놀이', advanced: true }] },
      { id: 'freq', label: '진동수 <i>f</i>', kind: 'slider', min: 600, max: 1200, step: 50, value: 850, unit: ' Hz', when: isTwo },
      { id: 'gap', label: '두 스피커 사이 <i>d</i>', kind: 'slider', min: 0.4, max: 1.2, step: 0.05, value: 0.8, unit: ' m', digits: 2, when: isTwo },
      { id: 's2', label: '스피커 S<sub>2</sub> 켜기', kind: 'toggle', value: true, when: isTwo },
      { id: 'wire', label: 'S<sub>2</sub>의 선', kind: 'choice', value: 'same', advanced: true, when: isTwo,
        options: [{ id: 'same', label: '그대로 (같은 위상)' }, { id: 'swap', label: '바꿔 꽂기 (반대 위상)' }] },
      { id: 'noise', label: '소음', kind: 'choice', value: 'one', when: isAnc,
        options: [{ id: 'one', label: '한 진동수' }, { id: 'two', label: '두 진동수 (300 Hz + 900 Hz)' }] },
      { id: 'nfreq', label: '소음의 진동수', kind: 'slider', min: 200, max: 1000, step: 50, value: 400, unit: ' Hz', advanced: true, when: (v) => isAnc(v) && v.noise === 'one' },
      { id: 'anc', label: '소음 제거', kind: 'choice', value: 'off', when: isAnc,
        options: [{ id: 'off', label: '끔' }, { id: 'auto', label: '켬' }, { id: 'hand', label: '손으로 맞추기' }] },
      { id: 'pick', label: '제거할 진동수', kind: 'choice', value: 'both', when: (v) => isAnc(v) && v.noise === 'two' && v.anc !== 'off',
        options: [{ id: '300', label: '300 Hz' }, { id: '900', label: '900 Hz' }, { id: 'both', label: '둘 다' }] },
      { id: 'phase', label: '소음 제거 신호의 위상', kind: 'slider', min: 0, max: 345, step: 15, value: 0, show: phaseText, when: (v) => isAnc(v) && v.anc === 'hand' },
      { id: 'gain', label: '소음 제거 신호의 진폭 (소음 = 1)', kind: 'slider', min: 0, max: 2, step: 0.1, value: 1, digits: 1, when: (v) => isAnc(v) && v.anc === 'hand' },
      { id: 'tau', label: '처리 시간 <i>τ</i>', kind: 'slider', min: 0, max: 0.15, step: 0.01, value: 0, unit: ' ms', digits: 2, advanced: true, when: (v) => isAnc(v) && v.anc === 'auto' },
      { id: 'fB', label: '소리굽쇠 B의 진동수', kind: 'slider', min: 430, max: 440, step: 1, value: 440, unit: ' Hz', when: isBeat },
    ],
    graph: [
      { id: 'mic', label: '마이크의 음파–시간', kind: 'graph', x: '시간', xUnit: 'ms', when: isTwo,
        plots: [{ y: '음파', lines: [{ trace: 'p1', color: BLUE, name: 'S₁에서' }, { trace: 'p2', color: ORANGE, name: 'S₂에서' }] }, { y: '합', trace: 'ps' }] },
      { id: 'ear', label: '소음 제거 신호–시간', kind: 'graph', x: '시간', xUnit: 'ms', when: isAnc,
        plots: [{ y: '① 소음 (귀에 닿을 때)', trace: 'pn' }, { y: '② 소음 제거 신호', trace: 'pa' }, { y: '③ 귀에 닿는 소리', trace: 'pe' }] },
      { id: 'line1', label: '진폭–위치', kind: 'graph', picture: 'line1', tall: true, advanced: true, when: isTwo },
      { id: 'left2', label: '남은 소음–진동수', kind: 'graph', picture: 'left2', tall: true, advanced: true, when: (v) => isAnc(v) && v.anc === 'auto' },
      { id: 'beat', label: '마이크의 음파–시간', kind: 'graph', picture: 'beat', tall: true, when: isBeat },
    ],
    time: [
      { id: 'reset', label: '처음으로', kind: 'action' },
      { id: 'slow', label: '느리게', kind: 'toggle', when: (v) => !isBeat(v) },
      { id: 'step', label: '한 단계씩', kind: 'action', when: (v) => !isBeat(v) },
    ],
    layers: [
      { id: 'fronts', label: '파면', kind: 'toggle', value: true, when: isTwo },
      { id: 'meets', label: '파면이 만나는 점', kind: 'toggle', value: true, when: isTwo },
      { id: 'paths', label: '경로', kind: 'toggle', value: true, when: isTwo },
      { id: 'lines', label: '보강·상쇄 선', kind: 'toggle', when: isTwo },
      { id: 'map', label: '진폭 지도', kind: 'toggle', when: isTwo },
      { id: 'density', label: '공기의 빽빽함', kind: 'toggle', value: true, when: isAnc },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
      { id: 'listen', label: '소리 듣기', kind: 'toggle', when: (v) => !isBeat(v) },   // (scene 3: striking a fork is listening)
    ],
    inquiry: [
      // (a heading does not wrap: the question kept short; once both sounds have reached the middle, the answer says so)
      { id: 'guess', label: '예측: 한가운데 앞의 소리', kind: 'choice', value: '', when: isTwo,
        options: [{ id: 'big', get label() { return answered ? '스피커 하나일 때보다 크다 (결과)' : '스피커 하나일 때보다 크다'; } },
          { id: 'small', label: '스피커 하나일 때보다 작다' }, { id: 'same', label: '스피커 하나일 때와 같다' }] },
      { id: 'rec', label: '지금 값 기록', kind: 'action', when: isTwo },
      { id: 'log1', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isTwo,
        text: '마이크를 놓고 소리가 닿은 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 진폭은 스피커 하나에서 1 m인 곳의 진폭을 1로 한 값입니다.',
        columns: [{ label: '진동수 <i>f</i>', unit: 'Hz' }, { label: '스피커 사이 <i>d</i>', unit: 'm' }, { label: '경로차', unit: 'm' }, { label: '경로차 ÷ 반파장' },
          { label: '진폭', result: true }, { label: 'S<sub>2</sub> 연결', advanced: true }] },
      { id: 'think1', label: '생각해 볼 것', kind: 'note', when: isTwo,
        text: '① S<sub>2</sub>를 눌러 끄고 마이크를 옆으로 옮겨 보세요. 두 스피커를 모두 켰을 때는 소리의 크기가 어떻게 다르게 바뀌나요?<br>② 소리가 가장 작은 곳 두세 군데와 두 스피커의 한가운데 앞에서 경로차 ÷ 반파장은 각각 얼마인가요? 소리가 가장 작은 곳에서도 진폭이 0이 아닌 까닭은 무엇일까요?<br>③ 진동수를 높이면(파장이 짧아지면) 소리가 작은 곳 사이의 간격은 어떻게 되나요? 두 스피커 사이를 넓히면요? "보강·상쇄 선"을 켜고 견주어 보세요.' },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: isAnc,
        text: '① "손으로 맞추기"에서 소음 제거 신호의 위상을 소음과 같게 맞추면 귀에 닿는 소리는 어떻게 되나요? 그래프의 ①, ②, ③을 견주어 보세요.<br>② 위상은 반대인데 진폭이 소음과 다르면 소음이 모두 사라지나요? 귀에 남은 소음이 0 %가 되는 것은 어떤 때인가요?<br>③ 두 진동수가 섞인 소음에서 300 Hz만 골라 지우면 귀에는 어떤 소리가 남나요? "소리 듣기"를 켜고 들어 보세요.' },
      { id: 'think1Adv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isTwo,
        text: 'S<sub>2</sub>의 선을 바꿔 꽂으면(반대 위상) 두 스피커의 한가운데 앞에서 소리는 어떻게 되나요? 진폭–위치 그래프에서 소리가 큰 곳과 작은 곳의 자리가 어떻게 바뀌는지 보고, 장면 2의 소음 제거와 견주어 보세요.' },
      { id: 'think2Adv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isAnc,
        text: '소음 제거를 켜고 처리 시간 <i>τ</i>를 늘리면 어느 진동수의 소음이 더 잘 지워지나요? 남은 소음–진동수 그래프를 보고, <i>τ</i> 동안 소음의 위상이 얼마나 바뀌는지로 그 까닭을 생각해 보세요.' },
      { id: 'think3', label: '생각해 볼 것', kind: 'note', when: isBeat,
        text: '1초 눈금 사이에서 소리가 커졌다 작아지는 횟수를 세어 두 진동수의 차 |<i>f</i><sub>A</sub> − <i>f</i><sub>B</sub>|와 견주어 보세요. 이때 들리는 소리의 높이는 어느 진동수에 가까운가요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('음파의 간섭', 60, 96);
    // (the subscripts drawn small by hand: the fonts have no ₁ ₂ of their own size)
    let x = 90;
    for (const [text, sub] of [['| S', 0], ['1', 1], ['P − S', 0], ['2', 1], ['P | = (λ/2)·2m', 0]]) {
      g.font = sub ? '28px Georgia, serif' : 'italic 44px Georgia, serif'; g.fillText(text, x, sub ? 222 : 210); x += g.measureText(text).width + (sub ? 2 : 0);
    }
    g.font = 'italic 44px Georgia, serif'; g.fillText('= (λ/2)(2m + 1)', 330, 300);
    g.font = '40px Georgia, serif'; g.fillText('보강', 720, 210); g.fillText('상쇄', 720, 300);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;   // (the whole bench is needed)
    let moved = true;
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, pin, overPremise, layOut, along, hitOf, cameraMoved, screenBox } = S;
    const vals = () => ctx.values;
    const low = window.matchMedia('(max-height: 500px)');
    advNow = ctx.advanced;
    const M = {
      speaker: mat(0x3a3f47), cone: mat(0x1d2026), rim: mat(0x6b7080), s1: mat(COL.s1), s2: mat(COL.s2),
      steel: mat(0x9aa1b1, { roughness: 0.45, metalness: 0.45 }), mic: mat(0x2f3446), grille: mat(0x7d8494, { roughness: 0.5, metalness: 0.4 }),
      gen: mat(0x5b6b8c), cable: mat(0x2a2d33), plaster: mat(0xf1ede4), stand: mat(0x3a3d44), riser: mat(0xb08a5e),
      shell: mat(0x41464f, { side: T.DoubleSide }), foam: mat(0x666c76, { side: T.DoubleSide }), cushion: mat(0x24272d), band: mat(0x41464f),
      wood: mat(0xb98a55), woodDark: mat(0x6e4a28), brass: mat(0xc9a04a, { roughness: 0.4, metalness: 0.5 }), knob: mat(0x2f3446),
      grip: new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
    };
    const RIGHT = new T.Vector3(1, 0, 0), UP = new T.Vector3(0, 1, 0);
    let playingNow = false;
    const run = { t: 0 };
    const L = {
      list: labelOf(true, 0), tip: labelOf(false, 0.1),
      s1: labelOf(false, 0.1), s2: labelOf(false, 0.1), mic: labelOf(false, 0.1), r1: labelOf(false, 0.02), r2: labelOf(false, 0.02),
      src: labelOf(false, 0.1), cup: labelOf(false, 0.1), m1: labelOf(false, 0.05), m2: labelOf(false, 0.05), m3: labelOf(false, 0.05), box: labelOf(false, 0.1),
      fa: labelOf(false, 0.1), fb: labelOf(false, 0.1), wt: labelOf(false, 0.05), mic3: labelOf(false, 0.1),
    };
    L.list.keep = true;
    let tipTime = 0;
    function say(text, where, seconds = 1.2) { name(L.tip, true, where, text); tipTime = seconds; moved = true; }
    let setting = false;
    const set = (id, value) => { setting = true; ctx.set(id, value); setting = false; };

    // ==================================================================================================================
    // Scene 1: two speakers
    // ==================================================================================================================
    const g1 = new T.Group(); world.add(g1);
    const W = (x) => x * U1;   // m → the scene
    const mic = { x: 0, z: SZ + 1.2 };
    // a speaker: a box whose front is at z = SZ, its cone at the height H1, a coloured band on top (as its crests)
    function makeSpeaker(material) {
      const g = new T.Group(); g1.add(g);
      add(g, box(0.9, 1.5, 0.8), M.speaker, 0, 0.75, W(SZ) - 0.4);
      add(g, cyl(0.34, 0.34, 0.04, 28).rotateX(Math.PI / 2), M.rim, 0, W(H1), W(SZ) + 0.01);
      const cone = add(g, cyl(0.3, 0.12, 0.08, 28).rotateX(-Math.PI / 2), M.cone, 0, W(H1), W(SZ) + 0.02);
      add(g, cyl(0.12, 0.12, 0.04, 16).rotateX(Math.PI / 2), M.rim, 0, 0.42, W(SZ) + 0.01);   // (a small tweeter below)
      add(g, box(0.92, 0.08, 0.82), material, 0, 1.52, W(SZ) - 0.4);
      const grip = add(g, box(1.3, 1.9, 1.3), M.grip, 0, 0.9, W(SZ) - 0.4, false, false);
      return { g, grip, cone };
    }
    const spk = [makeSpeaker(M.s1), makeSpeaker(M.s2)];
    // the signal generator, at the back on the left, with a cable to each speaker
    const gen = screenBox(g1, 1.4, 0.6, -7.2, 0.6, -3.35);
    add(g1, box(1.8, 1.2, 1.0), M.gen, -7.2, 0.6, -3.95);
    const cables = [0, 1].map(() => [add(g1, box(1, 0.06, 0.06), M.cable, 0, 0.04, -3.9), add(g1, box(0.06, 0.06, 1), M.cable, 0, 0.04, -3.85)]);
    function placeCables(c) {
      [-1, 1].forEach((side, i) => {
        const x = side * c * U1, from = -6.3, [run1, run2] = cables[i];
        run1.scale.x = Math.abs(x - from); run1.position.set((x + from) / 2, 0.04, -3.92 + i * 0.1);
        run2.scale.z = 0.12; run2.position.set(x, 0.04, -3.86 + i * 0.05);
      });
    }
    // the microphone on its stand (its head at the height H1)
    const micG = new T.Group(); g1.add(micG);
    add(micG, cyl(0.32, 0.36, 0.06, 24), M.mic, 0, 0.03, 0);
    add(micG, cyl(0.03, 0.03, W(H1) - 0.2, 10), M.steel, 0, (W(H1) - 0.2) / 2, 0);
    add(micG, cyl(0.06, 0.08, 0.26, 14), M.mic, 0, W(H1) - 0.15, 0);
    add(micG, new T.SphereGeometry(0.12, 18, 12), M.grille, 0, W(H1), 0);
    const micGrip = add(micG, box(1.0, 1.6, 1.0), M.grip, 0, 0.7, 0, false, false);
    // beside it, how loud: the amplitude there from S1 alone, S2 alone and both (blue, orange, gold), 0.7 of the scene (14 cm)
    // to an amplitude of 1 (the proposal; the user's choice, 2026-12-14). Shown with the values.
    const AMP_H = 0.7;
    add(micG, box(1.0, 0.04, 0.36), M.mic, 0.9, 0.02, 0);
    const ampBars = [BLUE, ORANGE, GOLD].map((c, i) => add(micG, box(0.24, 1, 0.24), new T.MeshBasicMaterial({ color: c }), 0.6 + i * 0.3, 0.5, 0, false, false));

    // ---- waves: what each speaker sends ----
    const period = () => SLOW / vals().freq;            // seconds of the screen between crests
    const lambda = () => SOUND / vals().freq;
    const phaseOf = (i) => (i === 1 && ctx.advanced && vals().wire === 'swap' ? Math.PI : 0);
    const onOf = (i) => i === 0 || vals().s2;
    const spkX = (i) => (i ? 1 : -1) * vals().gap / 2;
    // the pressure (in units of one speaker's amplitude 1 m away) from speaker i at (x, z) at time t; 0 before it arrives
    function pOf(i, x, z, t) {
      if (!onOf(i)) return 0;
      const r = Math.hypot(x - spkX(i), z - SZ), late = t - r / CS;
      if (late < 0) return 0;
      return Math.cos(TAU * late / period() + phaseOf(i)) / Math.max(r, 0.05);
    }
    // the amplitudes at (x, z) once both have come: [S1 alone, S2 alone, both]
    function ampsAt(x, z) {
      const k = TAU / lambda(), out = [], re = [0, 0], im = [0, 0];
      for (const i of [0, 1]) {
        const r = Math.hypot(x - spkX(i), z - SZ), a = onOf(i) ? 1 / Math.max(r, 0.05) : 0, q = -k * r + phaseOf(i);
        re[i] = a * Math.cos(q); im[i] = a * Math.sin(q); out.push(a);
      }
      out.push(Math.hypot(re[0] + re[1], im[0] + im[1]));
      return out;
    }

    // ---- flat strips in the plane of the crests: rings, the lines, all made of separate short pieces ----
    function makeStrips(parent, most, y, order) {
      const pos = new Float32Array(most * 12), col = new Float32Array(most * 16), idx = new Uint32Array(most * 6);
      for (let q = 0; q < most; q++) { const b = q * 4; idx.set([b, b + 1, b + 2, b + 1, b + 3, b + 2], q * 6); }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 4)); geo.setIndex(new T.BufferAttribute(idx, 1));
      const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }));
      mesh.frustumCulled = false; mesh.renderOrder = order; mesh.position.y = y; parent.add(mesh);
      let n = 0;
      return {
        mesh,
        begin() { n = 0; },
        piece(x0, z0, x1, z1, w, c, a) {
          if (n >= most) return;
          const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz) || 1, nx = -dz / len * w / 2, nz = dx / len * w / 2;
          pos.set([x0 + nx, 0, z0 + nz, x0 - nx, 0, z0 - nz, x1 + nx, 0, z1 + nz, x1 - nx, 0, z1 - nz], n * 12);
          for (let j = 0; j < 4; j++) col.set([c.r, c.g, c.b, a], n * 16 + j * 4);
          n++;
        },
        end() { geo.setDrawRange(0, n * 6); geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; },
      };
    }
    const plane1 = new T.Group(); g1.add(plane1);
    const rings = makeStrips(plane1, 9000, W(H1) + 0.01, 5);
    const curves = makeStrips(plane1, 3000, W(H1) + 0.015, 6);
    const inBench = (x, z) => Math.abs(x) <= 1.97 && z <= 0.79;
    const C1 = new T.Color(COL.s1), C2 = new T.Color(COL.s2), CA = new T.Color(COL.add), CC = new T.Color(COL.cut);
    const alphaOf = (r) => (r < FADE ? 0.9 : Math.max(0, 0.9 * (RMAX - r) / (RMAX - FADE)));
    // the crests and troughs speaker i has sent by time t: [{ r, crest }]; event j set off at j·P/2
    function frontsOf(i, t) {
      const out = []; if (!onOf(i)) return out;
      const half = period() / 2, flip = phaseOf(i) ? 1 : 0;
      for (let j = Math.floor(t / half); j >= 0; j--) {
        const r = CS * (t - j * half); if (r > RMAX) break;
        if (r > 0.004) out.push({ r, crest: (j + flip) % 2 === 0 });
      }
      return out;
    }
    function drawRings(list, i) {
      const cx = spkX(i), c = i ? C2 : C1, DASH = 0.07;   // (a dash of 7 cm)
      for (const f of list) {
        const n = Math.max(16, Math.min(96, Math.ceil(f.r * 60))), a = alphaOf(f.r), step = Math.PI / n;
        for (let s = 0; s < n; s++) {
          if (!f.crest && Math.floor((s + 0.5) * step * f.r / DASH) % 2) continue;
          const q0 = s * step, q1 = q0 + step;
          const x0 = cx + f.r * Math.cos(q0), z0 = SZ + f.r * Math.sin(q0), x1 = cx + f.r * Math.cos(q1), z1 = SZ + f.r * Math.sin(q1);
          if (!inBench(x0, z0) || !inBench(x1, z1)) continue;
          rings.piece(W(x0), W(z0), W(x1), W(z1), 0.06, c, a);
        }
      }
    }
    // where the fronts of the two speakers meet: red dots (the same kind), hollow rings (a crest and a trough)
    const MOSTDOT = 400;
    const flat = (geo) => geo.rotateX(-Math.PI / 2);
    const addDots = new T.InstancedMesh(flat(new T.CircleGeometry(0.13, 16)), new T.MeshBasicMaterial({ color: COL.add, depthWrite: false, transparent: true }), MOSTDOT);
    const cutDots = new T.InstancedMesh(flat(new T.RingGeometry(0.08, 0.15, 18)), new T.MeshBasicMaterial({ color: COL.cut, depthWrite: false, transparent: true }), MOSTDOT);
    for (const d of [addDots, cutDots]) { d.frustumCulled = false; d.count = 0; d.renderOrder = 8; d.position.y = W(H1) + 0.02; plane1.add(d); }
    const m4 = new T.Matrix4();
    function drawMeets(a, b) {
      let na = 0, nc = 0;
      const c = vals().gap / 2;
      for (const p of a) for (const q of b) {
        if (p.r > MEET || q.r > MEET || p.r + q.r < 2 * c || Math.abs(p.r - q.r) > 2 * c) continue;
        const x = (p.r * p.r - q.r * q.r) / (4 * c), zz = p.r * p.r - (x + c) ** 2;
        if (zz < 0) continue;
        const z = SZ + Math.sqrt(zz); if (!inBench(x, z)) continue;
        m4.makeTranslation(W(x), 0, W(z));
        if (p.crest === q.crest) { if (na < MOSTDOT) addDots.setMatrixAt(na++, m4); } else if (nc < MOSTDOT) cutDots.setMatrixAt(nc++, m4);
      }
      addDots.count = na; cutDots.count = nc; addDots.instanceMatrix.needsUpdate = true; cutDots.instanceMatrix.needsUpdate = true;
    }
    // the lines where the path difference is a whole number of half wavelengths (below d): red for an even number, blue
    // dashed for an odd one. With S2 wired the other way round, the two swap.
    function drawCurves() {
      curves.begin();
      const v = vals(), c = v.gap / 2, half = lambda() / 2, flip = phaseOf(1) ? 1 : 0;
      if (v.lines && onOf(1)) for (let m = -Math.floor(2 * c / half - 1e-9); m * half < 2 * c - 1e-9; m++) {
        const a = Math.abs(m) * half / 2, b = Math.sqrt(c * c - a * a), even = (Math.abs(m) + flip) % 2 === 0, col = even ? CA : CC;
        let prev = null, run2 = 0;
        for (let s = 0; s <= 160; s++) {
          const zz = s / 160 * 1.45, u = Math.asinh(zz / b), x = (m > 0 ? 1 : m < 0 ? -1 : 0) * a * Math.cosh(u), z = SZ + zz;
          const now = [x, z];
          if (prev && inBench(x, z) && inBench(prev[0], prev[1])) {
            run2 += Math.hypot(x - prev[0], z - prev[1]);
            if (even || Math.floor(run2 / 0.06) % 2 === 0) curves.piece(W(prev[0]), W(prev[1]), W(x), W(z), 0.05, col, 0.85);
          }
          prev = now;
        }
      }
      curves.end();
    }
    // the amplitude map: a picture in the plane, dark where quiet, light where loud (both once both sounds have come)
    const MAPW = 200, MAPH = 70;
    const mapCv = document.createElement('canvas'); mapCv.width = MAPW; mapCv.height = MAPH;
    const mapTex = new T.CanvasTexture(mapCv); mapTex.colorSpace = T.SRGBColorSpace;
    const mapMesh = add(plane1, new T.PlaneGeometry(W(4), W(0.8 - SZ)).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ map: mapTex, transparent: true, depthWrite: false }), 0, W(H1) - 0.01, W((0.8 + SZ) / 2), false, false);
    mapMesh.renderOrder = 4;
    let mapKey = '';
    function paintMap() {
      const v = vals(), key = `${v.freq}:${v.gap}:${v.s2}:${phaseOf(1)}`;
      if (key === mapKey) return; mapKey = key;
      const g = mapCv.getContext('2d'), img = g.createImageData(MAPW, MAPH);
      for (let j = 0; j < MAPH; j++) for (let i = 0; i < MAPW; i++) {
        const x = -2 + (i + 0.5) / MAPW * 4, z = SZ + (j + 0.5) / MAPH * (0.8 - SZ), q = Math.min(1, ampsAt(x, z)[2] / 2), o = (j * MAPW + i) * 4;
        img.data[o] = 36 + (245 - 36) * q; img.data[o + 1] = 48 + (205 - 48) * q; img.data[o + 2] = 90 + (110 - 90) * q; img.data[o + 3] = 150;
      }
      g.putImageData(img, 0, 0); mapTex.needsUpdate = true;
    }
    // (advanced) the amplitude along the line through the microphone, parallel to the row of the speakers
    ctx.pictures.line1 = {
      key: () => { const v = vals(); return `${v.freq}:${v.gap}:${v.s2}:${phaseOf(1)}:${mic.x.toFixed(3)}:${mic.z.toFixed(3)}`; },
      paint(gr, w, h, size) {
        const left = size * 2.2, right = w - size * 1.0, top = size * 3.0, bottom = h - size * 3.0, X0 = -2, X1 = 2, N = 400, pts = [[], [], []];
        for (let i = 0; i <= N; i++) { const x = X0 + (X1 - X0) * i / N, a = ampsAt(x, mic.z); pts.forEach((one, k) => one.push([x, a[k]])); }
        const most = Math.max(...pts[2].map((q) => q[1])), Y = Math.max(1, Math.ceil(most * 2) / 2), dy = Y > 3 ? 1 : 0.5;
        const px = (x) => left + (x - X0) / (X1 - X0) * (right - left), py = (y) => bottom - y / Y * (bottom - top);
        readAxes(gr, { left, right, top, bottom, x0: X0, x1: X1, y0: 0, y1: Y, px, py, xName: '(m)', xTicks: [X0, X1], read: { y: (a) => fix(a, 2) } });   // (read by pressing: the amplitude as the list of values writes it)
        gr.strokeStyle = 'rgba(243, 238, 223, 0.25)'; gr.lineWidth = 1; gr.fillStyle = INK;
        gr.textAlign = 'right';
        for (let y = 0; y <= Y + 1e-9; y += dy) { gr.beginPath(); gr.moveTo(left, py(y)); gr.lineTo(right, py(y)); gr.stroke(); gr.fillText(y ? fix(y, 1) : '0', left - size * 0.3, py(y) + size * 0.3); }
        gr.textAlign = 'center';
        for (let x = X0; x <= X1; x += 1) gr.fillText(`${fix(x, 0)}`, px(x), bottom + size * 1.3);
        gr.textAlign = 'right'; gr.fillText('스피커 줄 방향의 위치 x (m)', right, bottom + size * 2.6);
        const c = vals().gap / 2;   // where the speakers stand along the line
        gr.fillStyle = BLUE; gr.textAlign = 'center'; gr.fillText('S₁', px(-c), bottom - size * 0.3);
        if (onOf(1)) { gr.fillStyle = ORANGE; gr.fillText('S₂', px(c), bottom - size * 0.3); }
        line(gr, pts[0], px, py, BLUE, 1);
        if (onOf(1)) { line(gr, pts[1], px, py, ORANGE, 1); line(gr, pts[2], px, py, GOLD, 2); }
        gr.strokeStyle = INK; gr.setLineDash([4, 4]); gr.beginPath(); gr.moveTo(px(mic.x), top); gr.lineTo(px(mic.x), bottom); gr.stroke(); gr.setLineDash([]);
        gr.fillStyle = INK; gr.textAlign = 'left';
        gr.fillText('마이크를 지나는 가로선 위의 진폭', 0, size * 0.6);
        let at = 0;   // (the key: each name after the one before)
        for (const [text, color] of [['S₁만', BLUE], ...(onOf(1) ? [['S₂만', ORANGE], ['합', GOLD]] : []), ['점선: 마이크', INK]]) {
          gr.fillStyle = color; gr.fillText(text, at, size * 1.7); at += gr.measureText(text).width + size * 0.8;
        }
      },
    };
    // the paths from the speakers to the microphone
    const pathMat = new T.MeshBasicMaterial({ color: COL.path, depthTest: false, transparent: true });
    const paths = [0, 1].map(() => { const o = add(plane1, box(1, 0.04, 0.04), pathMat, 0, W(H1) + 0.03, 0, false, false); o.renderOrder = 10; return o; });
    function lay(o, x0, z0, x1, z1) {
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
      o.visible = len > 0.02; if (!o.visible) return;
      o.position.x = (x0 + x1) / 2; o.position.z = (z0 + z1) / 2; o.scale.set(len, 1, 1); o.rotation.set(0, -Math.atan2(dz, dx), 0);
    }

    // ---- the run: time 0 is when the generator is switched on; a change of f, d, wiring or S2 starts it again ----
    const arrived = (i) => run.t >= Math.hypot(mic.x - spkX(i), mic.z - SZ) / CS;
    function restart() {
      run.t = 0; ctx.seek(0);
      for (const id of ['p1', 'p2', 'ps']) ctx.traces[id].clear();
      moved = true;
    }
    function record1(t) {
      const a = pOf(0, mic.x, mic.z, t), b = pOf(1, mic.x, mic.z, t);
      ctx.traces.p1.add(t, a); ctx.traces.p2.add(t, onOf(1) ? b : NaN); ctx.traces.ps.add(t, a + b);
    }
    function draw1(v) {
      const c = v.gap / 2;
      spk[0].g.position.x = W(-c); spk[1].g.position.x = W(c); placeCables(c);
      spk[1].cone.material = v.s2 ? M.cone : M.rim;
      micG.position.set(W(mic.x), 0, W(mic.z));
      { const amps = ampsAt(mic.x, mic.z), shown = [arrived(0), onOf(1) && arrived(1), onOf(1) && arrived(0) && arrived(1)];
        ampBars.forEach((b, i) => { const h = AMP_H * amps[i]; b.visible = !!v.numbers && shown[i] && h > 0.005; b.scale.y = Math.max(h, 0.005); b.position.y = 0.04 + b.scale.y / 2; }); }
      gen.userData.write('신호 발생기', `${comma(v.freq)} Hz`);
      const t = run.t, f1 = frontsOf(0, t), f2 = frontsOf(1, t);
      rings.begin(); if (v.fronts) { drawRings(f1, 0); drawRings(f2, 1); } rings.end();
      if (v.meets && onOf(1)) drawMeets(f1, f2); else { addDots.count = 0; cutDots.count = 0; }
      drawCurves();
      mapMesh.visible = !!v.map; if (v.map) paintMap();
      const both = arrived(0) && (!onOf(1) || arrived(1));
      if (!answered && v.guess && onOf(1) && !phaseOf(1) && Math.abs(mic.x) < 0.005 && both) { answered = true; set('guess', v.guess); }   // (the answer shown, once a guess is made)
      paths.forEach((o, i) => { if (v.paths && onOf(i)) lay(o, W(spkX(i)), W(SZ), W(mic.x), W(mic.z)); else o.visible = false; });
      const hint = (text) => (!playingNow ? ` (${text})` : '');
      name(L.s1, true, new T.Vector3(W(-c), 1.7, W(SZ) - 0.4), `S<sub>1</sub>${hint('끌어 옮기기')}`);
      name(L.s2, true, new T.Vector3(W(c), 1.7, W(SZ) - 0.4), `S<sub>2</sub>${v.s2 ? '' : ' 꺼짐'}${hint('누르면 켜고 끔')}`);
      name(L.mic, true, new T.Vector3(W(mic.x), W(H1) + 0.5, W(mic.z)), `마이크${hint('끌어 옮기기')}`);
      const r1 = Math.hypot(mic.x + c, mic.z - SZ), r2 = Math.hypot(mic.x - c, mic.z - SZ);
      name(L.r1, v.paths, new T.Vector3(W((-c + mic.x) / 2) - 0.25, W(H1), W((SZ + mic.z) / 2)), `${it('r')}<sub>1</sub>`);
      name(L.r2, v.paths && onOf(1), new T.Vector3(W((c + mic.x) / 2) + 0.25, W(H1), W((SZ + mic.z) / 2)), `${it('r')}<sub>2</sub>`);
      // ---- the list of values ----
      if (!v.numbers) return;
      const lam = lambda(), narrow = tall() || low.matches, out = [], amps = ampsAt(mic.x, mic.z), dash = '—';
      out.push(narrow ? `${it('f')} ${comma(v.freq)} Hz · ${it('λ')} = ${it('v')}/${it('f')} = ${fix(lam, 3)} m · ${it('d')} ${fix(v.gap, 2)} m`
        : `소리의 속력 ${it('v')} ${SOUND} m/s · 진동수 ${it('f')} ${comma(v.freq)} Hz · 파장 ${it('λ')} = ${it('v')}/${it('f')} = ${fix(lam, 3)} m · 두 스피커 사이 ${it('d')} ${fix(v.gap, 2)} m`);
      if (onOf(1)) {
        const dr = Math.abs(r1 - r2);
        // (lengths to the millimetre, so that the division can be done from the numbers shown)
        out.push(`${it('r')}<sub>1</sub> ${fix(r1, 3)} m · ${it('r')}<sub>2</sub> ${fix(r2, 3)} m · 경로차 |${it('r')}<sub>1</sub> − ${it('r')}<sub>2</sub>| ${fix(dr, 3)} m`);
        out.push(`경로차 ÷ 반파장 = ${fix(dr, 3)} ÷ ${fix(lam / 2, 3)} = ${fix(dr / (lam / 2), 2)}${narrow ? '<br>' : ' '}(반올림하기 전의 값으로 계산)`);
      } else out.push(`${it('r')}<sub>1</sub> ${fix(r1, 3)} m`);
      const a1 = arrived(0) ? fix(amps[0], 2) : dash, a2 = onOf(1) ? (arrived(1) ? fix(amps[1], 2) : dash) : '',
        a3 = both ? fix(amps[2], 2) : dash;
      const tint = (c, text) => `<span style="color:${c}">${text}</span>`;
      out.push(onOf(1) ? `진폭: ${tint(BLUE, 'S<sub>1</sub>만')} ${a1} · ${tint(ORANGE, 'S<sub>2</sub>만')} ${a2} · ${tint(GOLD, '합')} ${a3}` : `진폭: ${tint(BLUE, 'S<sub>1</sub>만')} ${a1}`);
      L.list.l.write(out.join('<br>'));
    }

    // ==================================================================================================================
    // Scene 2: noise-cancelling headphones (one unit of the scene is 2 cm)
    // ==================================================================================================================
    const g2 = new T.Group(); world.add(g2);
    // the noise source on the left, facing the ear
    add(g2, box(2.0, 3.4, 2.4), M.speaker, SRC_X, 1.7 + LIFT, 0);
    add(g2, cyl(0.9, 0.9, 0.04, 28).rotateZ(Math.PI / 2), M.rim, SRC_X + 1.02, 2.0 + LIFT, 0);
    add(g2, cyl(0.8, 0.3, 0.1, 28).rotateZ(-Math.PI / 2), M.cone, SRC_X + 1.06, 2.0 + LIFT, 0);
    add(g2, cyl(0.14, 0.14, LIFT, 12), M.stand, SRC_X, LIFT / 2, 0);   // its stand
    add(g2, cyl(1.1, 1.2, 0.12, 28), M.stand, SRC_X, 0.06, 0);
    add(g2, box(1.6, 0.12, 1.8), M.stand, SRC_X, LIFT - 0.06, 0);
    // the bust: a plaster cast of Agrippa (the art room's) wearing the headphones. From a scan, "Marcus Vipsanius Agrippa"
    // by OpenScan (CC BY 4.0), cut down to about 12,000 triangles by tools/make-bust.mjs; fetched the first time scene 2
    // is shown (103 KB: not for a student who only uses scene 1).
    const bust = new T.Group(); g2.add(bust);
    let bustAsked = false;
    const loadBust = () => { if (bustAsked) return; bustAsked = true; fetch(new URL('../../assets/models/agrippa.bin', import.meta.url)).then((r) => r.arrayBuffer()).then((data) => {
      const head = new DataView(data), nV = head.getUint32(4, true), nT = head.getUint32(8, true), box6 = [0, 1, 2, 3, 4, 5].map((i) => head.getFloat32(12 + i * 4, true));
      const q = new Uint16Array(data, 36, nV * 3), pos = new Float32Array(nV * 3);
      for (let i = 0; i < nV * 3; i++) { const a = i % 3; pos[i] = box6[a] + q[i] / 65535 * (box6[a + 3] - box6[a]); }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setIndex(new T.BufferAttribute(new Uint16Array(data, 36 + nV * 6, nT * 3), 1));
      geo.computeVertexNormals();
      const mesh = new T.Mesh(geo, M.plaster); mesh.castShadow = true;   // (receiving shadows makes the coarse faces blotchy)
      bust.add(mesh); moved = true;
    }).catch(() => { bustAsked = false; }); };
    bust.rotation.x = -Math.PI / 2; bust.scale.setScalar(BUST.scale); bust.position.set(...BUST.at); bust.rotation.z = BUST.turn;
    // the cup, cut in half (the far half kept): its shell, the back wall, the cushion on the head, the band over the top
    const cupG = new T.Group(); g2.add(cupG);
    const depth = CUP.x1 - CUP.x0 + 0.25, cx = (CUP.x0 - 0.25 + CUP.x1) / 2;
    add(cupG, new T.CylinderGeometry(CUP.r + 0.22, CUP.r + 0.22, depth, 40, 1, true, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), M.shell, cx, CUP.y, 0);
    add(cupG, new T.CylinderGeometry(CUP.r, CUP.r, depth - 0.25, 40, 1, true, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), M.foam, cx + 0.12, CUP.y, 0);
    add(cupG, new T.CircleGeometry(CUP.r + 0.22, 40, -Math.PI / 2, Math.PI).rotateY(Math.PI / 2), M.shell, CUP.x0 - 0.25, CUP.y, 0);
    add(cupG, new T.CircleGeometry(CUP.r, 40, -Math.PI / 2, Math.PI).rotateY(Math.PI / 2), M.foam, CUP.x0 - 0.02, CUP.y, 0);
    add(cupG, new T.TorusGeometry(CUP.r - 0.05, 0.32, 12, 40, Math.PI).rotateZ(-Math.PI / 2).rotateY(Math.PI / 2), M.cushion, CUP.x1 - 0.2, CUP.y, 0);
    // the band over the crown (in the plane of the ears, following the head's outline) to a whole cup on the other ear
    const RX = 8.0, rcx = RX + (CUP.x1 - cx);   // (the head's other side; the band's points measured on the scan)
    const bandCurve = new T.CatmullRomCurve3([[cx, CUP.y + CUP.r + 0.2], [0.35, 14.5], [1.05, 15.35], [2.15, 15.85], [3.15, 16.15], [4.5, 16.35],
      [5.85, 16.15], [6.85, 15.85], [7.95, 15.35], [8.7, 14.5], [rcx, CUP.y + CUP.r + 0.2]].map(([x, y]) => new T.Vector3(x, y, -0.3)));
    add(cupG, new T.TubeGeometry(bandCurve, 48, 0.28, 10), M.band, 0, 0, 0);
    add(cupG, new T.CylinderGeometry(CUP.r + 0.22, CUP.r + 0.22, depth, 40).rotateZ(Math.PI / 2), M.shell, rcx, CUP.y, 0);
    add(cupG, new T.TorusGeometry(CUP.r - 0.05, 0.32, 12, 40).rotateY(Math.PI / 2), M.cushion, RX + 0.2, CUP.y, 0);
    // ① the outer microphone, ② the speaker inside, facing the ear
    add(cupG, cyl(0.22, 0.22, 0.3, 16).rotateZ(Math.PI / 2), M.mic, CUP.x0 - 0.42, CUP.y + 1.3, -0.5);
    add(cupG, cyl(0.2, 0.2, 0.04, 16).rotateZ(Math.PI / 2), M.grille, CUP.x0 - 0.58, CUP.y + 1.3, -0.5);
    add(cupG, cyl(0.9, 0.35, 0.25, 28).rotateZ(-Math.PI / 2), M.cone, CUP.x0 + 0.12, CUP.y, -0.05);
    add(cupG, cyl(0.98, 0.98, 0.06, 28).rotateZ(Math.PI / 2), M.rim, CUP.x0 + 0.02, CUP.y, -0.05);
    const cupGrip = add(cupG, box(depth + 0.6, 2 * CUP.r + 0.8, 2.6), M.grip, cx, CUP.y, -0.6, false, false);
    // the control box (손으로 맞추기): a phase knob and an amplitude knob, with a cable to the cup
    const ctrl = new T.Group(); g2.add(ctrl); ctrl.position.set(-4.2, RISE, 2.6);
    add(ctrl, box(4.2, RISE, 1.9), M.riser, 0, -RISE / 2, 0);   // the riser it sits on
    add(ctrl, kit.roundedBox(4.6, 1.0, 2.2, 0.15), M.gen, 0, 0.5, 0);
    function dial(text0, text1) {   // a dial face drawn on the box's top, and a knob with a pointer
      const tex = kit.canvasTexture(256, 256, (g, w, h) => {
        g.fillStyle = '#e9e4d6'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.48, 0, TAU); g.fill();
        g.strokeStyle = '#2f3446'; g.lineWidth = 4;
        for (let k = 0; k < 24; k++) { const q = k / 24 * TAU, r0 = k % 6 ? 0.4 : 0.36; g.beginPath(); g.moveTo(w / 2 + Math.sin(q) * w * r0, h / 2 - Math.cos(q) * h * r0); g.lineTo(w / 2 + Math.sin(q) * w * 0.46, h / 2 - Math.cos(q) * h * 0.46); g.stroke(); }
        g.fillStyle = '#2f3446'; g.font = '600 26px "Noto Serif KR", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        if (text0) g.fillText(text0, w / 2, h * 0.2);
        if (text1) g.fillText(text1, w / 2, h * 0.8);
      });
      const g = new T.Group(); ctrl.add(g);
      add(g, new T.CircleGeometry(0.95, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: tex }), 0, 1.01, 0, false, false);
      const knob = new T.Group(); g.add(knob); knob.position.y = 1.0;
      add(knob, cyl(0.5, 0.55, 0.4, 28), M.knob, 0, 0.2, 0);
      add(knob, box(0.08, 0.06, 0.45), new T.MeshBasicMaterial({ color: 0xe3c26b }), 0, 0.42, -0.22, false, false);
      const grip = add(g, box(1.4, 1.2, 1.4), M.grip, 0, 1.2, 0, false, false);
      return { g, knob, grip };
    }
    const knobP = dial('같은 위상', '반대 위상'), knobA = dial('', '');
    knobP.g.position.x = -1.1; knobA.g.position.x = 1.1;
    const ctrlCable = add(g2, new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-2.0, 0.4 + RISE, 2.6), new T.Vector3(-0.6, 0.2 + RISE, 1.5), new T.Vector3(CUP.x0 - 0.3, CUP.y - 1.6, -0.6)), 20, 0.08, 6), M.cable, 0, 0, 0);

    // ---- the signals (pressure in units of the noise's amplitude) ----
    const noiseOf = (v) => (v.noise === 'two' ? NOISE.two : [{ ...NOISE.one[0], f: ctx.advanced ? v.nfreq : 400 }]);
    const cancels = (v, part) => v.anc !== 'off' && (v.noise !== 'two' || v.pick === 'both' || Number(v.pick) === part.f);
    // the cancelling signal's amplitude and phase (radians, 0 = in step with the noise at the ear) for one part of the noise
    function antiOf(v, part) {
      if (!cancels(v, part)) return { g: 0, q: 0 };
      if (v.anc === 'hand') return { g: v.gain, q: -v.phase / 180 * Math.PI };   // (the dial's "late": behind in phase, as τ)
      const tau = ctx.advanced ? v.tau / 1000 : 0;   // (late by τ: it is the noise of τ ago, turned over)
      return { g: 1, q: Math.PI - TAU * part.f * tau };
    }
    const wt = (part, t, x) => TAU * part.f * (t / SLOW - x / SOUND) + part.p;   // (t: seconds of the screen = real ms)
    const noiseAt = (v, x, t) => noiseOf(v).reduce((s, p) => s + p.a * Math.cos(wt(p, t, x)), 0);
    const antiAt = (v, t) => noiseOf(v).reduce((s, p) => { const a = antiOf(v, p); return s + p.a * a.g * Math.cos(wt(p, t, XE) + a.q); }, 0);
    // what is left at the ear of each part, as a fraction of the noise: |1 + g e^{iq}|
    const leftOf = (v, part) => { const a = antiOf(v, part); return Math.hypot(1 + a.g * Math.cos(a.q), a.g * Math.sin(a.q)); };

    // ---- the air's density on the cut face: a picture drawn every frame ----
    const DX0 = SRC_X + 1.1, DX1 = CUP.x1, DY0 = CUP.y - 4.35, DY1 = CUP.y + 3.5, DW = 140, DH = 120;
    const dCv = document.createElement('canvas'); dCv.width = DW; dCv.height = DH;
    const dTex = new T.CanvasTexture(dCv); dTex.colorSpace = T.SRGBColorSpace; dTex.magFilter = T.LinearFilter;
    const dMesh = add(g2, new T.PlaneGeometry(DX1 - DX0, DY1 - DY0), new T.MeshBasicMaterial({ map: dTex, transparent: true, depthWrite: false }), (DX0 + DX1) / 2, (DY0 + DY1) / 2, 0.03, false, false);
    dMesh.renderOrder = 5;
    const dImg = dCv.getContext('2d').createImageData(DW, DH);
    function paintDensity(v, t) {
      const most = noiseOf(v).reduce((s, p) => s + p.a, 0), inside = (noiseAt(v, XE, t) + antiAt(v, t)) / most;
      const shade = (q, o) => {   // q from −1 (thinnest) to 1 (densest)
        const k = (Math.max(-1, Math.min(1, q)) + 1) / 2;
        dImg.data[o] = 236 + (28 - 236) * k; dImg.data[o + 1] = 240 + (48 - 240) * k; dImg.data[o + 2] = 248 + (112 - 248) * k; dImg.data[o + 3] = 165;
      };
      const col = [];
      for (let i = 0; i < DW; i++) col.push(noiseAt(v, (DX0 + (i + 0.5) / DW * (DX1 - DX0)) / U2, t) / most);
      for (let j = 0; j < DH; j++) {
        const y = DY1 - (j + 0.5) / DH * (DY1 - DY0), dy = Math.abs(y - CUP.y);
        for (let i = 0; i < DW; i++) {
          const x = DX0 + (i + 0.5) / DW * (DX1 - DX0), o = (j * DW + i) * 4;
          const inCup = x > CUP.x0 && dy < CUP.r, wall = x > CUP.x0 - 0.3 && dy < CUP.r + 0.3 && !inCup;
          if (wall) { dImg.data[o + 3] = 0; continue; }
          shade(inCup ? inside : col[i], o);
          if (!inCup) dImg.data[o + 3] *= Math.min(1, (y - DY0) / 0.6, (DY1 - y) / 1.2, (x - DX0) / 0.4);   // (the outer edges soft)
        }
      }
      dCv.getContext('2d').putImageData(dImg, 0, 0); dTex.needsUpdate = true;
    }
    // (advanced) what is left of a noise of each frequency, when the cancelling signal comes τ late: 2|sin πfτ| of it
    ctx.pictures.left2 = {
      key: () => { const v = vals(); return `${v.tau}:${v.noise}:${v.nfreq}:${v.pick}:${v.anc}:${ctx.advanced}`; },
      paint(gr, w, h, size) {
        const v = vals(), tau = (ctx.advanced ? v.tau : 0) / 1000, left = size * 3.4, right = w - size * 1.2, top = size * 3.2, bottom = h - size * 3.0, F = 1000;
        const px = (f) => left + f / F * (right - left), py = (y) => bottom - y / 100 * (bottom - top);
        readAxes(gr, { left, right, top, bottom, x0: 0, x1: F, y0: 0, y1: 100, px, py, xName: '(Hz)', xTicks: [0, F], fx: comma, read: { y: (y) => `${fix(y, 0)} %` } });   // (read by pressing: as the dots' names are written)
        gr.strokeStyle = 'rgba(243, 238, 223, 0.25)'; gr.lineWidth = 1; gr.fillStyle = INK; gr.textAlign = 'right';
        for (const y of [0, 50, 100]) { gr.beginPath(); gr.moveTo(left, py(y)); gr.lineTo(right, py(y)); gr.stroke(); gr.fillText(`${y} %`, left - size * 0.3, py(y) + size * 0.3); }
        gr.textAlign = 'center';
        for (let f = 0; f <= F; f += 200) gr.fillText(comma(f), px(f), bottom + size * 1.3);
        gr.textAlign = 'right'; gr.fillText('소음의 진동수 (Hz)', right, bottom + size * 2.6);
        const pts = [];
        for (let i = 0; i <= 300; i++) { const f = F * i / 300; pts.push([f, 200 * Math.abs(Math.sin(Math.PI * f * tau))]); }
        line(gr, pts, px, py, GOLD, 2);
        for (const part of noiseOf(v)) {
          const y = leftOf(v, part) * 100;
          gr.fillStyle = RED; gr.beginPath(); gr.arc(px(part.f), py(y), size * 0.32, 0, TAU); gr.fill(); readDot(gr, px(part.f), py(y), undefined, RED);
          const text = `${comma(part.f)} Hz · ${fix(y, 0)} %`, half = gr.measureText(text).width / 2;   // (kept inside; under the dot near the top)
          gr.textAlign = 'center'; gr.fillText(text, Math.max(left + half, Math.min(w - half - 2, px(part.f))), y > 80 ? py(y) + size * 1.3 : py(y) - size * 0.6);
        }
        gr.fillStyle = INK; gr.textAlign = 'left';
        gr.fillText(`처리 시간 τ = ${fix(v.tau, 2)} ms`, 0, size * 0.6); gr.fillText('소음만일 때를 100 %로', 0, size * 1.7);
      },
    };
    function record2(t) {
      // (① is the noise the outer microphone hears, drawn as it is when it reaches the ear — the user's choice, 2026-12-14:
      // so that ② is its mirror image, as in the textbook's figure)
      const v = vals(), n = noiseAt(v, XE, t), a = antiAt(v, t);
      ctx.traces.pn.add(t, n); ctx.traces.pa.add(t, a); ctx.traces.pe.add(t, n + a);
    }
    function draw2(v) {
      const hand = v.anc === 'hand';
      ctrl.visible = hand; ctrlCable.visible = hand;
      knobP.knob.rotation.y = -v.phase / 180 * Math.PI; knobA.knob.rotation.y = -(v.gain / 2) * (Math.PI * 1.5) + Math.PI * 0.75;
      dMesh.visible = !!v.density; if (v.density) paintDensity(v, run.t);
      const parts = noiseOf(v), hint = (text) => (!playingNow ? ` (${text})` : '');
      name(L.src, true, new T.Vector3(SRC_X, 4.0 + LIFT, 0), `소음 (${parts.map((p) => `${comma(p.f)} Hz`).join(' + ')})`);
      name(L.cup, true, new T.Vector3(3.2, 17.3, -0.3), `헤드폰 · 소음 제거 ${v.anc === 'off' ? '끔' : '켬'}${hint('누르면 켜고 끔')}`);
      name(L.m1, true, new T.Vector3(CUP.x0 - 0.6, CUP.y + 2.9, 0), '① 바깥 마이크');
      name(L.m2, true, new T.Vector3(CUP.x0 + 0.2, CUP.y - 2.9, 0), '② 소음 제거 스피커');
      name(L.m3, true, new T.Vector3(2.0, CUP.y - 1.7, 1.5), '③ 귀');
      name(L.box, hand, new T.Vector3(-4.2, 2.4 + RISE, 2.6), '위상 · 진폭 손잡이 (끌어 돌리기)');
      if (!v.numbers) return;
      const out = [], narrow = tall() || low.matches;
      const ancText = v.anc === 'off' ? '끔' : v.anc === 'auto' ? '켬 (같은 진폭, 반대 위상)' : '손으로 맞추기';
      out.push(`소음 ${parts.map((p) => `${comma(p.f)} Hz`).join(' + ')} · 소음 제거 ${ancText}`);
      if (v.anc === 'hand') out.push(`소음 제거 신호: ${phaseText(v.phase)} · 진폭 ${fix(v.gain, 1)}`);
      if (ctx.advanced && v.anc === 'auto' && v.tau > 0) {
        const lagOf = (p) => `${fix(360 * p.f * v.tau / 1000, 0)}°`;
        const late = parts.filter((p) => cancels(v, p));   // (only the parts being cancelled)
        out.push(`처리 시간 ${it('τ')} ${fix(v.tau, 2)} ms → ` + (late.length === 1 ? `위상이 ${lagOf(late[0])} 늦음` : `위상이 늦음: ${late.map((p) => `${comma(p.f)} Hz ${lagOf(p)}`).join(', ')}`));
      }
      const pct = (p) => `${comma(leftOf(v, p) * 100)} %`;
      const basis = narrow ? ' (진폭)' : ' (소음의 진폭에 대한 비)';
      out.push(parts.length === 1 ? `귀에 남은 소음 ${pct(parts[0])}${basis}` : `귀에 남은 소음: 300 Hz ${pct(parts[0])} · 900 Hz ${pct(parts[1])}${basis}`);
      L.list.l.write(out.join('<br>'));
    }

    // ==================================================================================================================
    // Scene 3 (advanced): beats (one unit of the scene is 5 cm)
    // ==================================================================================================================
    const g3 = new T.Group(); world.add(g3);
    const prongTop = 5.9, prongLow = 2.9, WLO = 3.4, WHI = 5.5;   // the weight slides from WLO (no change) to WHI (−10 Hz)
    function makeFork(x) {
      const g = new T.Group(); g3.add(g); g.position.x = x;
      add(g, box(2.0, 1.6, 4.4), M.wood, 0, 0.8, -1.0);
      add(g, box(1.6, 1.2, 0.06), M.woodDark, 0, 0.8, 1.21);   // (the open end, towards the microphone)
      add(g, cyl(0.2, 0.25, 0.3, 14), M.steel, 0, 1.75, -1.6);
      add(g, cyl(0.1, 0.1, 1.0, 12), M.steel, 0, 2.3, -1.6);
      add(g, new T.TorusGeometry(0.3, 0.09, 8, 16, Math.PI).rotateZ(Math.PI), M.steel, 0, prongLow, -1.6);
      [-0.3, 0.3].forEach((px) => add(g, box(0.17, prongTop - prongLow, 0.2), M.steel, px, (prongTop + prongLow) / 2, -1.6));
      const blur = new T.MeshBasicMaterial({ color: 0xb8c0d0, transparent: true, opacity: 0.35, depthWrite: false });
      const shake = [-0.3, 0.3].map((px) => add(g, box(0.34, prongTop - prongLow - 0.2, 0.22), blur, px, (prongTop + prongLow) / 2 + 0.1, -1.6, false, false));
      const grip = add(g, box(1.8, 4.6, 1.4), M.grip, 0, 3.9, -1.6, false, false);
      return { g, shake, grip };
    }
    const forkA = makeFork(-FORK_X), forkB = makeFork(FORK_X);
    const weight = add(forkB.g, box(0.36, 0.36, 0.34), M.brass, 0.3, WLO, -1.6);
    add(weight, cyl(0.07, 0.07, 0.2, 10).rotateZ(Math.PI / 2), M.steel, 0.25, 0, 0);
    const weightGrip = add(forkB.g, box(1.0, 1.0, 1.0), M.grip, 0.3, WLO, -1.6, false, false);
    // the microphone between them in front, and a meter of how loud the sound reaching it is
    const mic3 = new T.Group(); g3.add(mic3); mic3.position.set(0, 0, 2.4);
    add(mic3, cyl(0.6, 0.66, 0.1, 24), M.mic, 0, 0.05, 0);
    add(mic3, cyl(0.05, 0.05, 1.7, 10), M.steel, 0, 0.9, 0);
    add(mic3, cyl(0.12, 0.15, 0.5, 14), M.mic, 0, 1.75, 0);
    add(mic3, new T.SphereGeometry(0.24, 18, 12), M.grille, 0, 2.05, 0);
    const halo = add(mic3, new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({ color: 0xe3c26b, transparent: true, opacity: 0, depthWrite: false }), 0, 2.05, 0, false, false);
    const meter = new T.Group(); g3.add(meter); meter.position.set(1.6, 0, 2.4);
    add(meter, box(0.7, 2.6, 0.4), M.gen, 0, 1.3, 0);
    add(meter, box(0.42, 2.2, 0.05), mat(0x1c2026), 0, 1.35, 0.21);
    const bar = add(meter, box(0.34, 1, 0.06), new T.MeshBasicMaterial({ color: 0xe3c26b }), 0, 0.3, 0.23, false, false);
    const beat = { on: [false, false], since: [0, 0], till: [0, 0] };   // (a fork rings from since till till)
    const fOf = (i) => (i ? vals().fB : FA);
    // ---- the time of scene 3 runs on the sound's clock (the user's choice, 2026-12-14: what is heard matters most) ----
    // The two forks are two sine oscillators running all the time (silent unless the fork rings and time runs), so their
    // phases are known on the audio clock: A from when it started, B piece by piece as the weight moves (a change of
    // frequency keeps the phase). The screen's time τ is tied to the audio clock a at each start of play, a = a0 + (τ − t0),
    // with a0 the audio time being heard then (the output's delay taken off); while playing, the clock shown follows the
    // audio clock. So the picture's waves are the very waves being heard. Without sound (no audio): a = τ.
    const clock3 = { anchors: [{ t: 0, a: 0 }], live: false, sA: 0, segB: [{ a: 0, f: FA, ph: 0 }] };
    const audioNow = () => (sound.ac && sound.ac.state === 'running' ? sound.ac.currentTime : null);
    const lag = () => (sound.ac ? (sound.ac.outputLatency || sound.ac.baseLatency || 0) : 0);
    function aOf(tau) { const an = clock3.anchors; let k = an.length - 1; while (k > 0 && an[k].t > tau) k--; return an[k].a + (tau - an[k].t); }
    function anchor() {   // (at a start of play, or when the sound first runs)
      const now = audioNow(), late = lag(); clock3.live = now !== null;   // (the output's delay as it was then, kept with the tie)
      clock3.anchors.push({ t: run.t, a: clock3.live ? now - late : aOf(run.t), lag: late });
      while (clock3.anchors.length > 2 && clock3.anchors[1].t < run.t - 3) clock3.anchors.shift();
    }
    const phaseA = (a) => TAU * FA * (a - clock3.sA);
    function phaseB(a) { const sg = clock3.segB; let k = sg.length - 1; while (k > 0 && sg[k].a > a) k--; return sg[k].ph + TAU * sg[k].f * (a - sg[k].a); }
    function setFB(f) {   // B's frequency changes from now on (on the audio clock a little ahead, so that its moment is known)
      const now = audioNow(), at = now !== null ? now + 0.01 : aOf(run.t);
      if (sound.forks.length) sound.forks[1].osc.frequency.setValueAtTime(f, Math.max(at, sound.ac.currentTime));
      clock3.segB.push({ a: at, f, ph: phaseB(at) });
      while (clock3.segB.length > 2 && clock3.segB[1].a < at - 4) clock3.segB.shift();
    }
    // the amplitude of fork i at time τ (1 while it rings), and the size of what both make at the microphone (the envelope)
    const ringAt = (i, tau) => (tau >= beat.since[i] && tau < beat.till[i] ? 1 : 0);
    function envelope(tau) {
      const a = ringAt(0, tau), b = ringAt(1, tau), at = aOf(tau), q = phaseA(at) - phaseB(at);
      return Math.sqrt(Math.max(0, a * a + b * b + 2 * a * b * Math.cos(q)));
    }
    const waveOf = (i, tau) => ringAt(i, tau) * Math.sin(i ? phaseB(aOf(tau)) : phaseA(aOf(tau)));
    function strike(i) {
      wake();
      const on = !beat.on[i];
      if (on && !playingNow) ctx.setPlaying(true);   // (striking a fork is listening: time runs)
      else if (!clock3.live && audioNow() !== null) anchor();
      const at = clock3.live ? run.t + lag() : run.t;   // (heard after the output's delay)
      if (on) { beat.on[i] = true; beat.since[i] = at; beat.till[i] = Infinity; } else { beat.on[i] = false; beat.till[i] = at; }
      moved = true;
    }
    const weightY = () => WLO + (FA - vals().fB) / 10 * (WHI - WLO);
    function draw3(v) {
      weight.position.y = weightY(); weightGrip.position.y = weight.position.y;
      [forkA, forkB].forEach((f, i) => f.shake.forEach((o) => { o.visible = beat.on[i] && playingNow; }));
      const e = envelope(run.t);
      bar.scale.y = Math.max(0.01, e / 2 * 2.1); bar.position.y = 0.25 + bar.scale.y / 2;
      halo.material.opacity = playingNow ? 0.28 * e / 2 : 0; halo.scale.setScalar(0.5 + 0.5 * e / 2);
      const hint = (text) => ` (${text})`;
      name(L.fa, true, new T.Vector3(-FORK_X, 6.5, -1.6), `A ${FA} Hz${hint(beat.on[0] ? '누르면 멈춤' : '누르면 울림')}`);
      name(L.fb, true, new T.Vector3(FORK_X, 6.5, -1.6), `B ${v.fB} Hz${hint(beat.on[1] ? '누르면 멈춤' : '누르면 울림')}`);
      name(L.wt, true, new T.Vector3(FORK_X + 0.9, weight.position.y, -1.6), '추 (끌어 옮기기)');
      name(L.mic3, true, new T.Vector3(0, 2.6, 2.4), '마이크');
      if (!v.numbers) return;
      const out = [];
      out.push(`소리굽쇠 A ${it('f')}<sub>A</sub> ${FA} Hz · B ${it('f')}<sub>B</sub> ${v.fB} Hz`);
      out.push(`두 진동수의 차 |${it('f')}<sub>A</sub> − ${it('f')}<sub>B</sub>| = ${FA - v.fB} Hz`);
      out.push(`두 진동수의 평균 (${it('f')}<sub>A</sub> + ${it('f')}<sub>B</sub>)/2 = ${fix((FA + v.fB) / 2, 1)} Hz`);
      L.list.l.write(out.join('<br>'));
    }
    // the wave reaching the microphone: the last 2 s, with a 1-second scale to count by, and the last 0.05 s while paused
    ctx.pictures.beat = {
      key: () => `${run.t.toFixed(3)}:${vals().fB}:${beat.on}:${beat.since}:${beat.till}:${playingNow}`,
      paint(gr, w, h, size) {
        const t = run.t, SPAN = 2, left = size * 1.2, right = w - size * 0.6;
        const topH = (h - size * 2) * 0.55, mid1 = size * 1.4 + topH / 2, amp1 = topH * 0.19;
        const px = (tau) => left + (tau - (t - SPAN)) / SPAN * (right - left);
        // (read by pressing: the time only, from the start on — the height has no scale)
        if (t > 0) { const from = Math.max(0, t - SPAN); readAxes(gr, { left: px(from), right, top: mid1 - amp1 * 2.1, bottom: mid1 + amp1 * 2.1, x0: from, x1: t, y0: -2.1, y1: 2.1, px, xName: '(s)', read: { x: (s) => `${fix(s, 2)} s` } }); }
        gr.strokeStyle = 'rgba(243, 238, 223, 0.25)'; gr.lineWidth = 1; gr.beginPath(); gr.moveTo(left, mid1); gr.lineTo(right, mid1); gr.stroke();
        gr.fillStyle = INK; gr.textAlign = 'center';
        for (let s = Math.ceil(t - SPAN); s <= t; s++) {   // (a mark at each whole second, moving with the wave: to count by)
          if (s < 0) continue;
          const x = px(s); gr.strokeStyle = 'rgba(243, 238, 223, 0.35)'; gr.beginPath(); gr.moveTo(x, mid1 - amp1 * 2.1); gr.lineTo(x, mid1 + amp1 * 2.1); gr.stroke();
          gr.fillText(`${s} s`, x, mid1 + amp1 * 2.1 + size * 0.7);
        }
        const N = 400, up = [], down = [];
        for (let i = 0; i <= N; i++) { const tau = t - SPAN + SPAN * i / N, e = tau < 0 ? 0 : envelope(tau); up.push([tau, e]); down.push([tau, -e]); }
        gr.fillStyle = 'rgba(227, 194, 107, 0.35)'; gr.beginPath();
        up.forEach(([x, y], k) => (k ? gr.lineTo(px(x), mid1 - y * amp1) : gr.moveTo(px(x), mid1 - y * amp1)));
        for (let k = down.length - 1; k >= 0; k--) gr.lineTo(px(down[k][0]), mid1 - down[k][1] * amp1);
        gr.closePath(); gr.fill();
        line(gr, up, px, (y) => mid1 - y * amp1, GOLD, 1.6); line(gr, down, px, (y) => mid1 - y * amp1, GOLD, 1.6);
        gr.fillStyle = INK; gr.textAlign = 'left'; gr.fillText(`최근 ${SPAN}초`, 0, size * 0.6);
        gr.textAlign = 'right'; gr.fillText('지금', right, size * 0.6);
        // the last 0.05 s
        const top2 = size * 1.4 + topH + size * 1.6, mid2 = top2 + (h - top2 - size * 0.8) / 2, amp2 = (h - top2 - size * 0.8) * 0.2, Z = 0.05;
        gr.textAlign = 'left'; gr.fillStyle = INK;
        if (playingNow) { gr.fillText(`띠 안은 1초에 약 ${FA}번 진동`, 0, mid2 - size * 0.6); gr.fillText('일시정지하면 마지막 0.05초의 파형', 0, mid2 + size * 0.7); return; }
        gr.fillText('마지막 0.05초', left, top2 - size * 0.4);
        const qx = (tau) => left + (tau - (t - Z)) / Z * (right - left), pts = [[], [], []];
        for (let i = 0; i <= 600; i++) { const tau = t - Z + Z * i / 600, a = tau < 0 ? 0 : waveOf(0, tau), b = tau < 0 ? 0 : waveOf(1, tau); pts[0].push([tau, a]); pts[1].push([tau, b]); pts[2].push([tau, a + b]); }
        line(gr, pts[0], qx, (y) => mid2 - y * amp2, BLUE, 1); line(gr, pts[1], qx, (y) => mid2 - y * amp2, ORANGE, 1); line(gr, pts[2], qx, (y) => mid2 - y * amp2, GOLD, 1.8);
        gr.textAlign = 'right'; gr.fillStyle = BLUE; gr.fillText('A', right - size * 3, top2 - size * 0.4); gr.fillStyle = ORANGE; gr.fillText('B', right - size * 1.8, top2 - size * 0.4); gr.fillStyle = GOLD; gr.fillText('합', right, top2 - size * 0.4);
      },
    };

    // ==================================================================================================================
    // handling
    // ==================================================================================================================
    const flatPlane = new T.Plane(new T.Vector3(0, 1, 0), -W(H1)), hitPt = new T.Vector3();
    let grab = null, ancWas = 'auto';
    view.setTool({
      pick(r) {
        const v = vals();
        if (isTwo(v)) {
          const found = hitOf(r, [micGrip, spk[0].grip, spk[1].grip]); if (!found) return null;
          return found.object === micGrip ? { kind: 'mic' } : { kind: 'spk', i: found.object === spk[0].grip ? 0 : 1 };
        }
        if (isAnc(v)) {
          const list = [cupGrip]; if (v.anc === 'hand') list.push(knobP.grip, knobA.grip);
          const found = hitOf(r, list); if (!found) return null;
          return found.object === cupGrip ? { kind: 'cup' } : { kind: 'knob', id: found.object === knobP.grip ? 'phase' : 'gain' };
        }
        // (the weight first: it lies inside fork B's grip, whose front is nearer the camera)
        if (hitOf(r, [weightGrip])) return { kind: 'weight' };
        const found = hitOf(r, [forkA.grip, forkB.grip]); if (!found) return null;
        return { kind: 'fork', i: found.object === forkA.grip ? 0 : 1 };
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) {
        const ray0 = r.direction.clone();
        if (grip.kind === 'mic') {
          if (!r.intersectPlane(flatPlane, hitPt)) { grab = { blocked: true }; return true; }
          grab = { kind: 'mic', dx: W(mic.x) - hitPt.x, dz: W(mic.z) - hitPt.z }; return true;
        }
        if (grip.kind === 'spk') {
          const s0 = along(r, new T.Vector3(0, W(H1), W(SZ)), RIGHT);
          grab = { kind: 'spk', i: grip.i, s0, gap0: vals().gap, ray0, side: grip.i ? 1 : -1, locked: ctx.locked.has('gap') }; return true;
        }
        if (grip.kind === 'knob') {
          if (ctx.locked.has(grip.id)) { grab = { blocked: true }; say('잠금', new T.Vector3(-4.2, 2.4 + RISE, 2.6)); return true; }
          const s0 = along(r, new T.Vector3(0, 1.4 + RISE, 2.6), RIGHT);
          grab = { kind: 'knob', id: grip.id, s0, v0: vals()[grip.id], blocked: s0 === null }; return true;
        }
        if (grip.kind === 'weight') {
          if (ctx.locked.has('fB')) { grab = { blocked: true }; say('잠금', new T.Vector3(FORK_X, 6.5, -1.6)); return true; }
          const s0 = along(r, new T.Vector3(FORK_X + 0.3, 0, -1.6), UP);
          if (s0 === null) say('이 시점에서는 추를 옮길 수 없습니다', new T.Vector3(FORK_X, 6.5, -1.6), 1.8);
          grab = { kind: 'weight', s0, y0: weightY(), blocked: s0 === null }; return true;
        }
        grab = { kind: grip.kind, i: grip.i, ray0 };   // (the cup or a fork: a press)
        return true;
      },
      move(r) {
        if (!grab || grab.blocked) return;
        if (grab.ray0 && r.direction.angleTo(grab.ray0) > 0.008) grab.dragged = true;   // (moved: not a press. About 9 px)
        if (grab.kind === 'mic') {
          if (!r.intersectPlane(flatPlane, hitPt)) return;
          const x = Math.max(-XMAX, Math.min(XMAX, Math.round((hitPt.x + grab.dx) / U1 * 100) / 100));
          const z = Math.max(SZ + 0.1, Math.min(ZMAX, Math.round((hitPt.z + grab.dz) / U1 * 100) / 100));
          if (x !== mic.x || z !== mic.z) { mic.x = x; mic.z = z; moved = true; }
          return;
        }
        if (grab.kind === 'spk') {
          if (!grab.dragged || grab.s0 === null) return;
          if (grab.locked) { say('잠금', new T.Vector3(spk[grab.i].g.position.x, 2.2, W(SZ))); return; }
          const s = along(r, new T.Vector3(0, W(H1), W(SZ)), RIGHT); if (s === null) return;
          const gap = Math.max(0.4, Math.min(1.2, Math.round((grab.gap0 + 2 * grab.side * (s - grab.s0) / U1) * 20) / 20));
          if (gap !== vals().gap) { set('gap', gap); restart(); }
          say(`${it('d')} ${fix(gap, 2)} m`, new T.Vector3(spk[grab.i].g.position.x, 2.4, W(SZ)), 1.2);
          return;
        }
        if (grab.kind === 'knob') {
          const s = along(r, new T.Vector3(0, 1.4 + RISE, 2.6), RIGHT); if (s === null) return;
          const steps = Math.round((s - grab.s0) / 0.35);
          const value = grab.id === 'phase' ? ((grab.v0 + 15 * steps) % 360 + 360) % 360 : Math.max(0, Math.min(2, Math.round((grab.v0 + 0.1 * steps) * 10) / 10));
          if (value !== vals()[grab.id]) set(grab.id, value);
          say(grab.id === 'phase' ? phaseText(value) : `진폭 ${fix(value, 1)}`, new T.Vector3(-4.2, 2.6 + RISE, 2.6), 1.2);
          moved = true; return;
        }
        if (grab.kind === 'weight') {
          const s = along(r, new T.Vector3(FORK_X + 0.3, 0, -1.6), UP); if (s === null) return;
          const y = Math.max(WLO, Math.min(WHI, grab.y0 + s - grab.s0)), f = FA - Math.round((y - WLO) / (WHI - WLO) * 10);
          if (f !== vals().fB) set('fB', f);
          say(`B ${f} Hz`, new T.Vector3(FORK_X, 6.6, -1.6), 1.2);
          moved = true;
        }
      },
      end() {
        const held = grab; grab = null; moved = true;
        if (!held || held.blocked || held.dragged) return;
        if (held.kind === 'spk' && held.i === 1) { set('s2', !vals().s2); restart(); }
        if (held.kind === 'cup') {
          if (ctx.locked.has('anc')) { say('잠금', new T.Vector3(3.2, 16.5, -0.3)); return; }
          if (vals().anc === 'off') set('anc', ancWas); else { ancWas = vals().anc; set('anc', 'off'); }   // (back to the way it was on)
        }
        if (held.kind === 'fork') strike(held.i);
      },
    });

    // a row of the record table: what the microphone has now, once the sound of each speaker on has reached it
    function logRow() {
      const v = vals(), two = onOf(1);
      if (!(arrived(0) && (!two || arrived(1)))) { say('소리가 마이크에 닿은 뒤에 기록합니다', new T.Vector3(W(mic.x), W(H1) + 1.1, W(mic.z)), 1.8); return; }
      const c = v.gap / 2, dr = Math.abs(Math.hypot(mic.x + c, mic.z - SZ) - Math.hypot(mic.x - c, mic.z - SZ)), amps = ampsAt(mic.x, mic.z);
      ctx.tables.log1.add([comma(v.freq), fix(v.gap, 2), two ? fix(dr, 3) : '—', two ? fix(dr / (lambda() / 2), 2) : '—',
        two ? fix(amps[2], 2) : `${fix(amps[0], 2)} (S<sub>1</sub>만)`, two ? (phaseOf(1) ? '반대 위상' : '같은 위상') : '—']);
    }

    // ==================================================================================================================
    // sound (the user's choice, 2026-12-14: off at first). As in M-14: a sine at the real frequency, brought to the loudness
    // of 1,000 Hz (ISO 226, 60 phon) so that pitch alone does not change how loud it is. Scene 1: what the microphone has —
    // its loudness goes with the amplitude there, of the sounds that have reached it. Only while time runs.
    // ==================================================================================================================
    // Scene 3: the two forks, each a sine of its own (A at 440 Hz, B at f_B) added into one sound, heard while it rings.
    const sound = { ac: null, voices: [], forks: [] };
    function wake() {
      if (!sound.ac) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        const ac = sound.ac = new AC();
        const tone = (f, at) => {
          const osc = ac.createOscillator(), gain = ac.createGain();
          osc.type = 'sine'; osc.frequency.value = f; gain.gain.value = 0; osc.connect(gain); gain.connect(ac.destination); osc.start(at);
          return { osc, gain, f: 0, level: 0 };
        };
        for (let i = 0; i < 2; i++) sound.voices.push(tone(440, 0));
        const at = ac.currentTime + 0.05;   // (both forks' phases are 0 then)
        sound.forks = [tone(FA, at), tone(vals().fB, at)];
        clock3.sA = at; clock3.segB = [{ a: at, f: vals().fB, ph: 0 }];
      }
      if (sound.ac.state !== 'running') sound.ac.resume().catch(() => {});   // (suspended, or iOS's "interrupted" after the phone slept)
    }
    // the sound pressure level (dB) a tone needs to sound as loud as 1,000 Hz at 60 dB (ISO 226:2003, 60 phon)
    const PHON = [[125, 75.6], [160, 72.5], [200, 69.9], [250, 67.5], [315, 65.4], [400, 63.5], [500, 62.1], [630, 60.8], [800, 59.9],
      [1000, 60.0], [1250, 62.2], [1600, 63.2], [2000, 60.0], [2500, 57.3], [3150, 56.4], [4000, 57.6]];
    function equalLoud(f) {   // the gain that brings a tone of frequency f to the loudness of 1,000 Hz (kept within −12 dB ~ +8 dB)
      let L = PHON[PHON.length - 1][1];
      if (f <= PHON[0][0]) L = PHON[0][1];
      else for (let i = 1; i < PHON.length; i++) if (f <= PHON[i][0]) {
        const [f0, l0] = PHON[i - 1], [f1, l1] = PHON[i], w = Math.log(f / f0) / Math.log(f1 / f0); L = l0 + (l1 - l0) * w; break;
      }
      return 10 ** (Math.min(8, Math.max(-12, L - 60)) / 20);
    }
    const LOUD = 0.05, EAR = 1.6, FORK = 1.6;   // the gain of an amplitude of 1 at 1,000 Hz (one speaker 1 m away); the most a voice gets is 0.3
    function voice(i, f, a) {   // voice i plays frequency f with amplitude a (0: silent)
      const one = sound.voices[i]; if (!one) return;
      const now = sound.ac.currentTime, level = f && a > 0 ? Math.min(0.3, LOUD * equalLoud(f) * a) : 0;
      if (f && f !== one.f) { one.osc.frequency.setTargetAtTime(f, now, 0.004); one.f = f; }
      if (Math.abs(level - one.level) > 1e-4) { one.gain.gain.setTargetAtTime(level, now, 0.03); one.level = level; }
    }
    function listen() {
      if (!sound.ac) return;
      const v = vals();
      const out = [[0, 0], [0, 0]];   // each voice: [frequency, amplitude]
      if (playingNow && isTwo(v) && v.listen) {
        const amps = ampsAt(mic.x, mic.z), in1 = arrived(0), in2 = onOf(1) && arrived(1);
        out[0] = [v.freq, in1 && in2 ? amps[2] : in1 ? amps[0] : in2 ? amps[1] : 0];
      }
      // scene 2: what reaches the ear (③), each part of the noise with what is left of it; the noise alone about as loud
      // as one speaker 0.6 m away in scene 1
      if (playingNow && isAnc(v) && v.listen) noiseOf(v).forEach((p, i) => { out[i] = [p.f, EAR * p.a * leftOf(v, p)]; });
      voice(0, ...out[0]); voice(1, ...out[1]);
      sound.forks.forEach((one, i) => {
        const level = isBeat(v) && playingNow && beat.on[i] ? LOUD * equalLoud(fOf(i)) * FORK : 0;
        if (Math.abs(level - one.level) > 1e-4) { one.gain.gain.setTargetAtTime(level, sound.ac.currentTime, 0.006); one.level = level; }
      });
    }

    // silent while the page is out of sight (no frames then to turn it down); closed when the simulation is left (the frame
    // has no word for that: the address changes). As in M-14.
    const hush = () => {
      if (!document.hidden || !sound.ac) return;
      for (const one of [...sound.voices, ...sound.forks]) { one.gain.gain.cancelScheduledValues(0); one.gain.gain.setValueAtTime(0, sound.ac.currentTime); one.level = 0; }
    };
    const leave = () => {
      if (/\/M-15(\?|$)/.test(location.hash)) return;   // (still here: another mode)
      if (sound.ac) sound.ac.close(); sound.ac = null; sound.voices = []; sound.forks = [];
      document.removeEventListener('visibilitychange', hush); window.removeEventListener('hashchange', leave);
    };
    document.addEventListener('visibilitychange', hush); window.addEventListener('hashchange', leave);

    // ==================================================================================================================
    // framing, the frame's events
    // ==================================================================================================================
    function frame() {
      const v = vals();
      if (isTwo(v)) view.look(tall() ? { target: [0, 0.8, -0.2], r: 25, theta: -Math.PI / 2, phi: 0.5 } : { target: [0, 0.8, 0.4], r: Math.max(24, 13 / S.across()), theta: 0, phi: 0.85 });
      else if (isAnc(v)) view.look(tall() ? { target: [-2.2, CUP.y - 0.6, 0], r: 34, theta: -0.25, phi: 1.38 } : { target: [-2.0, CUP.y - 0.7, 0], r: Math.max(22, 12 / S.across()), theta: -0.35, phi: 1.38 });
      else view.look(tall() ? { target: [0, 2.8, 0], r: 30, theta: 0, phi: 1.15 } : { target: [0, 2.8, 0.5], r: Math.max(18, 8.5 / S.across()), theta: 0, phi: 1.15 });
    }
    function showScene() {
      const v = vals();
      g1.visible = isTwo(v); g2.visible = isAnc(v); g3.visible = isBeat(v);
      if (isAnc(v)) loadBust();
      for (const one of Object.values(L)) if (one !== L.list) one.l.show(false);
    }
    let tallWas = tall();
    view.onUpdate(() => { if (tall() === tallWas) return false; tallWas = tall(); frame(); moved = true; return true; });
    view.onUpdate(() => layOut(Object.values(L)));

    function toStart() {
      ctx.setPlaying(false);
      beat.on = [false, false]; beat.since = [0, 0]; beat.till = [0, 0];
      clock3.anchors = [{ t: 0, a: audioNow() ?? 0, lag: lag() }]; clock3.live = false;
      for (const id of ['pn', 'pa', 'pe']) ctx.traces[id].clear();
      restart();
    }
    // (the frame turns off a toggle while it is out of sight: each scene's toggles come back as the user last left them)
    const keep = { s2: [isTwo, true], fronts: [isTwo, true], meets: [isTwo, true], paths: [isTwo, true], lines: [isTwo, false], map: [isTwo, false], density: [isAnc, true], listen: [(v) => !isBeat(v), false] };
    function restore() { for (const [id, [here, value]] of Object.entries(keep)) if (here(vals()) && ctx.values[id] !== value) { set(id, value); was[id] = value; } }
    const was = { ...ctx.values };
    ctx.on('change', (id) => {
      moved = true;
      if (ctx.values[id] === was[id]) return;
      was[id] = ctx.values[id];
      if (id === 'scene') { restore(); toStart(); showScene(); frame(); return; }
      if (id in keep && keep[id][0](vals())) keep[id][1] = ctx.values[id];
      if (id === 'listen' && ctx.values[id]) wake();
      if (id === 'fB') setFB(ctx.values.fB);
      if (setting) return;
      if (['freq', 'gap', 's2', 'wire'].includes(id)) restart();
    });
    ctx.on('tick', (t, dt) => {
      run.t = t; moved = true;
      if (!dt) return;
      const v = vals();
      if (isBeat(v)) {   // (the clock follows the sound's)
        const now = audioNow();
        if (clock3.live && now === null) clock3.live = false;   // (the sound stopped, as when a phone's audio is taken: tied again when it runs)
        if (!clock3.live && now !== null) anchor();
        const an = clock3.anchors[clock3.anchors.length - 1];
        if (playingNow && clock3.live) { run.t = Math.max(an.t, an.t + (now - an.lag - an.a)); ctx.seek(run.t); }
        return;
      }
      if (isTwo(v)) record1(t); else if (isAnc(v)) record2(t);
    });
    ctx.on('play', (on) => { playingNow = on; moved = true; if (on && sound.ac) wake(); if (on && isBeat(vals())) anchor(); });
    ctx.on('action', (id) => { moved = true; if (id === 'reset') toStart(); if (id === 'rec') logRow(); });
    ctx.on('view', () => { moved = true; });
    ctx.on('mode', () => {
      moved = true; if (ctx.advanced === advNow) return;   // (수업·탐구, or opening: nothing starts again)
      advNow = ctx.advanced; mapKey = '';
      if (isTwo(vals()) && vals().wire === 'swap') restart();   // (S2's wire counts only in the advanced mode: the waves sent out change)
    });

    function draw() {
      const v = vals();
      L.list.l.show(!!v.numbers);
      if (isTwo(v)) draw1(v); else if (isAnc(v)) draw2(v); else draw3(v);
      if (v.numbers) {
        const lift = new T.Vector3(0, 0.5, 0);
        if (tall()) overPremise(L.list, 8, lift); else pin(L.list, 16, 10, lift);
      }
    }

    answered = false;
    showScene(); toStart();
    let framed = false, lastNow = performance.now();
    return {
      state: () => ({ t: run.t, mic: { ...mic }, amps: ampsAt(mic.x, mic.z), beat: { ...beat }, audio: sound.ac ? sound.ac.state : 'none', voices: sound.voices.map((o) => [o.f, +o.level.toFixed(4)]), forks: sound.forks.map((o) => [o.osc.frequency.value, +o.level.toFixed(4)]), audioT: sound.ac ? sound.ac.currentTime : null, clock3: { ...clock3 } }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
        if (!framed) { framed = true; frame(); }
        if (tipTime > 0) { tipTime -= dt; if (tipTime <= 0) { L.tip.l.show(false); moved = true; } }
        if (cameraMoved()) moved = true;
        listen();
        if (!moved) return false;
        moved = false; draw(); layOut(Object.values(L));
        return true;
      },
    };
  },
};
