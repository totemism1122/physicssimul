// M-12 Simple harmonic motion (3D). Three scenes (the user's choice, 2026-12-11):
//
// Scene 1, a spring and a body (textbook figures III-1, III-2, III-6, III-7): a glider on an air track (no friction)
// tied to a fixed block by a spring, or a weight hung from a stand. Pulled along its line and let go, it moves to and
// fro about the point where the net force is 0: x = x₀ cos ωt with ω = √(k/m), so a = −(k/m)x and T = 2π√(m/k).
// Hung up, the middle of the swing is where the spring's pull balances the weight (k x₀ = m g); the period is the same.
// A weight on a hook is not pushed by the spring, so it is pulled no farther than the spring was stretched at rest (P-05).
//
// Scene 2, the shadow of a uniform circular motion (figures III-3 to III-5): a disc stands up behind the track; a red
// body on it goes round at a period set by a dial; light from straight above throws its shadow on a shelf under the
// disc. The shadow's displacement is the body's x part, r cos θ, and its velocity and acceleration the x parts of the
// body's. Under the shelf the glider of scene 1 swings: with r = A and the same period the two move as one.
//
// Scene 3 (advanced), damping and resonance: the track of scene 1; the spring's far end is worked to and fro by a motor
// (1 cm), and a magnet under the glider over an aluminium strip holds it back with a force −bv. m x'' = −k(x − u) − b x'.
//
// Lengths are life-size: one unit of the scene is 10 cm. g = 9.8 m/s². x is + to the right (upright: + upward).

import { createStage, GOLD, INK, fix, axes, line, dot } from '../frame/stage.js';

const G = 9.8, U = 10;
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const isSpring = (v) => v.scene !== 'shadow' && v.scene !== 'damp';
const isShadow = (v) => v.scene === 'shadow', isDamp = (v) => v.scene === 'damp';
const upright = (v) => isSpring(v) && v.way === 'upright';
// 질량을 모르는 추 가, 나: sealed weights; their masses are found from the period (or, hung up, from the stretch)
const UNKNOWN = { p: 0.25, q: 0.36 }, UNKNOWN_NAME = { p: '가', q: '나' };
const hidden = (v) => isSpring(v) && (v.unknown === 'p' || v.unknown === 'q');
const massOf = (v) => (hidden(v) ? UNKNOWN[v.unknown] : v.mass);
// the upright spring is pulled no farther than it was stretched at rest, x₀ = mg/k: at the top it is just as long as by
// itself (the user's choice, 2026-12-12; at most 49 cm)
const reach = (v) => massOf(v) * G / v.stiff;
const ampMax = (v) => (upright(v) ? reach(v) : isDamp(v) ? 0.2 : 0.15);
const PER_V = 1, PER_A = 0.05, PER_F = 0.25;   // the arrows: 1 m/s is 10 cm; 1 m/s² is 0.5 cm; 1 N is 2.5 cm
const DRIVE = 0.01;                            // the motor works the spring's end 1 cm each way (m)
const COL = { d: 0x2b3550, v: 0x1f9d6b, a: 0xe0912f, spring: 0x3f6fd0, weight: 0x9a3fc2, net: 0xc8392f };
const HEX = (c) => `#${c.toString(16).padStart(6, '0')}`;
const it = (text) => `<i style="font-family: Georgia, serif">${text}</i>`;
const sgn = (x, d) => (Number(x.toFixed(d)) > 0 ? '+' : '') + fix(x, d);
const metres = (x) => `${fix(x, 3)} m`;
const joules = (e) => `${fix(e, 4)} J`;
// the ends of a graph's axes: 1, 2 or 5 times a power of ten; ticks at the halves, or for 5 at 2 and 4 (from −2 or 0 steps)
const niceEnd = (x) => { const e = 10 ** Math.floor(Math.log10(x)), q = x / e; return (q <= 1 ? 1 : q <= 2 ? 2 : q <= 5 ? 5 : 10) * e; };
function ticksOf(hi, from = -2) {
  const five = Math.abs(hi / 10 ** Math.floor(Math.log10(hi) + 1e-9) - 5) < 1e-6, step = five ? hi * 0.4 : hi / 2, d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  return { list: [-2, -1, 0, 1, 2].filter((k) => k >= from).map((k) => k * step), f: (x) => fix(x, d) };
}

export default {
  premise: (v, adv) => (isShadow(v)
    ? '빛은 위에서 연직 아래로 평행하게 비추고, 원판은 일정한 빠르기로 돕니다. 트랙의 마찰, 공기 저항, 용수철의 질량은 무시합니다. 속도 화살표는 1 m/s에 10 cm, 가속도 화살표는 1 m/s²에 0.5 cm입니다'
    : isDamp(v)
    ? '자석이 받는 저항력은 속도에 비례(−bv)하고, 트랙의 마찰과 용수철의 질량은 무시합니다. 모터는 용수철의 끝을 1 cm씩 앞뒤로 움직입니다. 속도 화살표는 1 m/s에 10 cm, 가속도 화살표는 1 m/s²에 0.5 cm입니다'
    : `${upright(v) ? '추는 고리에 걸려 있어 용수철이 밀 수 없습니다. 공기 저항과 용수철의 질량은 무시합니다. 중력 가속도는 9.8 m/s², ' : '트랙의 마찰, 공기 저항, 용수철의 질량은 무시합니다. '}속도 화살표는 1 m/s에 10 cm, 가속도 화살표는 1 m/s²에 0.5 cm, 힘 화살표는 1 N에 2.5 cm입니다${adv && upright(v) ? '. 에너지–변위 그래프의 위치 에너지는 진동의 중심을 기준으로 한 탄성력과 중력의 위치 에너지의 합(½kx²)입니다' : ''}`),
  fixedViews: ['front', 'top'],
  camera: { target: [0, 1.2, 0], r: 12, theta: 0, phi: 1.25, rMax: 40 },
  traces: {
    x: { window: 8, range: 0.05, read: metres }, v: { window: 8, range: 0.2, read: (u) => `${fix(u, 2)} m/s` }, a: { window: 8, range: 1, read: (u) => `${fix(u, 2)} m/s²` },
    sx: { window: 8, range: 0.05, read: metres }, sv: { window: 8, range: 0.2, read: (u) => `${fix(u, 2)} m/s` }, sa: { window: 8, range: 1, read: (u) => `${fix(u, 2)} m/s²` },
    u: { window: 8, range: 0.05, read: metres },
    em: { window: 8, range: 0.005, read: joules }, heat: { window: 8, range: 0.005, read: joules }, work: { window: 8, range: 0.005, read: joules },
  },
  charts: {
    energy: { names: ['위치(탄성력)', '운동', '합'], colors: ['#5fb37a', '#e07a6a', GOLD], groups: ['J'], signed: false, range: 0.05, read: (e) => e.toFixed(3) },
  },
  stepTime: 0.05,
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'spring',
        options: [{ id: 'spring', label: '용수철 진자' }, { id: 'shadow', label: '원운동의 그림자' }, { id: 'damp', label: '감쇠와 공명', advanced: true }] },
      { id: 'way', label: '용수철의 방향', kind: 'choice', value: 'level', when: isSpring, options: [{ id: 'level', label: '수평' }, { id: 'upright', label: '연직' }] },
      { id: 'mass', label: '질량', kind: 'slider', min: 0.1, max: 0.5, step: 0.1, value: 0.2, unit: ' kg', digits: 1, when: (v) => !hidden(v) },
      { id: 'stiff', label: '용수철 상수', kind: 'slider', min: 10, max: 40, step: 5, value: 10, unit: ' N/m' },
      { id: 'amp', label: (v) => (isDamp(v) ? '당긴 길이' : '진폭'), kind: 'slider', min: 0.01, max: (v) => ampMax(v), step: 0.01, value: 0.1, unit: ' m', digits: (v) => (Math.abs(v.amp * 100 - Math.round(v.amp * 100)) > 1e-6 ? 3 : 2) },
      { id: 'period', label: '원판의 주기', kind: 'slider', min: 0.3, max: 3, step: 0.01, value: 1.5, unit: ' s', digits: 2, when: isShadow },
      { id: 'match', label: '원판의 주기를 용수철 진자에 맞추기', kind: 'action', when: isShadow },
      { id: 'radius', label: '원운동의 반지름', kind: 'slider', min: 0.01, max: 0.15, step: 0.01, value: 0.1, unit: ' m', digits: (v) => (Math.abs(v.radius * 100 - Math.round(v.radius * 100)) > 1e-6 ? 3 : 2), advanced: true, when: isShadow },
      { id: 'phase', label: '처음 회전각', kind: 'slider', min: 0, max: 345, step: 15, value: 0, unit: '°', digits: 0, advanced: true, when: isShadow },
      { id: 'drag', label: '저항의 세기 b', kind: 'slider', min: 0.2, max: 10, step: 0.05, value: 0.5, unit: ' kg/s', digits: 2, when: isDamp },
      { id: 'motor', label: '모터 켜기', kind: 'toggle', when: isDamp },
      { id: 'drive', label: '모터의 진동수', kind: 'slider', min: 0.1, max: 3.5, step: 0.01, value: 1, unit: ' Hz', digits: 2, when: (v) => isDamp(v) && v.motor },
    ],
    graph: [
      { id: 'xva', label: '변위·속도·가속도–시간', kind: 'graph', x: '시간', when: isSpring,
        plots: [{ y: '변위', trace: 'x' }, { y: '속도', trace: 'v' }, { y: '가속도', trace: 'a' }] },
      { id: 'ax', label: '가속도–변위', kind: 'graph', picture: 'ax', when: isSpring },
      { id: 'bars', label: '에너지 막대', kind: 'graph', bars: 'energy', when: (v) => isSpring(v) && !upright(v) },
      { id: 'xva2', label: '변위·속도·가속도–시간', kind: 'graph', x: '시간', when: isShadow,
        plots: [{ y: '변위', lines: [{ trace: 'sx', color: GOLD, name: '그림자' }, { trace: 'x', color: '#9aa7c7', name: '추' }] },
          { y: '속도', lines: [{ trace: 'sv', color: GOLD, name: '그림자' }, { trace: 'v', color: '#9aa7c7', name: '추' }] },
          { y: '가속도', lines: [{ trace: 'sa', color: GOLD, name: '그림자' }, { trace: 'a', color: '#9aa7c7', name: '추' }] }] },
      { id: 'xu', label: '변위–시간', kind: 'graph', x: '시간', when: isDamp,
        plots: [{ y: '변위', lines: [{ trace: 'x', color: GOLD, name: '추' }, { trace: 'u', color: '#9aa7c7', name: '용수철 끝', quiet: true }] }] },
      { id: 'et', label: '에너지–시간', kind: 'graph', x: '시간', when: isDamp,
        plots: [{ y: '에너지', lines: [{ trace: 'em', color: GOLD, name: '역학적 에너지' }, { trace: 'heat', color: '#e07a6a', name: '열로 바뀐 에너지' }, { trace: 'work', color: '#9aa7c7', name: '모터가 한 일', quiet: true }] }] },
      { id: 'res', label: '진폭–모터의 진동수', kind: 'graph', picture: 'res', when: isDamp },
      { id: 'ex', label: '에너지–변위', kind: 'graph', picture: 'ex', advanced: true, when: isSpring },
      { id: 'formula', label: '식', kind: 'graph', picture: 'formula', tall: true, advanced: true, when: (v) => !isDamp(v) },
    ],
    time: [
      { id: 'reset', label: '처음으로', kind: 'action' },
      { id: 'slow', label: '느리게', kind: 'toggle' },
      { id: 'step', label: '한 단계씩', kind: 'action' },
      { id: 'skip', label: '진폭이 자리 잡을 때까지 건너뛰기', kind: 'action', when: (v) => isDamp(v) && v.motor },
    ],
    layers: [
      { id: 'disp', label: '변위', kind: 'toggle', when: (v) => !isDamp(v) },
      { id: 'angle', label: '회전각', kind: 'toggle', when: isShadow },
      { id: 'velocity', label: '속도 화살표', kind: 'toggle' },
      { id: 'accel', label: '가속도 화살표', kind: 'toggle' },
      { id: 'force', label: '힘 화살표', kind: 'toggle', when: isSpring },
      { id: 'paper', label: '기록지', kind: 'toggle', when: upright },
      { id: 'strobe', label: '같은 시간 간격의 위치', kind: 'toggle', when: isSpring },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      { id: 'unknown', label: '질량을 모르는 추', kind: 'choice', value: 'none', when: isSpring,
        options: [{ id: 'none', label: '쓰지 않음' }, { id: 'p', label: '추 가' }, { id: 'q', label: '추 나' }] },
      { id: 'answer', label: '정답 보기', kind: 'action', when: hidden },
      { id: 'log', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isSpring, text: '추가 한 번 진동할 때마다 잰 주기를 적습니다. 같은 설정은 한 줄만 남습니다.',
        columns: [{ label: '방향' }, { label: '질량', unit: 'kg' }, { label: '용수철 상수', unit: 'N/m' }, { label: '진폭', unit: 'm' }, { label: '잰 주기', unit: 's' },
          { label: `2π√(${it('m')}/${it('k')})`, unit: 's', result: true }, { label: '최대 속력', unit: 'm/s', result: true }, { label: '최대 가속도', unit: 'm/s²', result: true }] },
      { id: 'think3', label: '생각해 볼 것', kind: 'note', when: isDamp,
        text: '① 저항의 세기 b를 키우면 진폭이 줄어드는 빠르기와 진동의 주기는 어떻게 달라지나요? 더 이상 진동하지 않게 되는 때는 언제인가요?<br>② 모터의 진동수를 바꾸며 자리 잡은 진폭을 재어 보세요. 진폭이 가장 큰 진동수는 고유 진동수와 비교해 어떤가요?<br>③ 그네를 높이 밀어 올리려면 언제 밀어야 할까요?<br>④ 자동차의 완충 장치는 왜 진동이 빨리 멈추도록 만들까요? 다리나 건물은 공명을 어떻게 피할까요?' },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: isShadow,
        text: '① 그림자와 추가 함께 움직이게 하려면 원판의 주기를 어떻게 정해야 하나요?<br>② 물체가 원판의 어디에 있을 때 그림자의 속력이 가장 큰가요? 그림자의 가속도가 가장 큰 곳은 어디인가요?<br>③ 회전각이 θ일 때 그림자의 변위를 원운동의 반지름 r와 θ로 나타내 보세요.<br>④ 그림자의 가속도와 변위는 어떤 관계인가요? 용수철 진자의 가속도와 비교해 보세요.' },
      { id: 'think', label: '생각해 볼 것', kind: 'note', when: isSpring,
        text: '① 평형점을 지날 때 알짜힘, 가속도, 속력은 각각 어떤가요? 양 끝에서는 어떤가요?<br>② 가속도–변위 그래프의 기울기는 무엇을 나타낼까요? 질량이나 용수철 상수를 바꾸면 기울기는 어떻게 달라지나요?<br>③ 진폭만 바꾸면 주기는 어떻게 되나요? 질량을 4배로 하면 어떤가요? 용수철 상수를 4배로 하면 어떤가요?<br>④ 같은 추와 용수철을 수평으로 놓을 때와 연직으로 걸 때, 주기와 진동의 중심을 비교해 보세요.<br>⑤ 질량을 모르는 추의 주기를 재어 질량을 구해 보세요. 연직으로 걸었을 때 용수철이 늘어난 길이로도 구할 수 있을까요?<br>⑥ 무중력 상태인 우주 정거장에서는 저울로 몸무게를 잴 수 없습니다. 용수철 진자로는 질량을 잴 수 있을까요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('단진동', 60, 96);
    g.font = 'italic 54px Georgia, serif'; g.fillText('a = −', 80, 230); g.fillText('x', 330, 230); g.fillText('T = 2π', 520, 230);
    g.font = 'italic 40px Georgia, serif'; g.fillText('k', 262, 205); g.fillText('m', 252, 262); g.fillText('m', 742, 205); g.fillText('k', 750, 262);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(248, 220); g.lineTo(300, 220); g.moveTo(738, 220); g.lineTo(790, 220); g.stroke();
    g.beginPath(); g.moveTo(690, 222); g.lineTo(704, 214); g.lineTo(718, 268); g.lineTo(730, 180); g.lineTo(800, 180); g.stroke();
    g.lineWidth = 5; g.beginPath();
    for (let k = 0; k <= 120; k++) { const x = 100 + k * 6.5, y = 330 - 40 * Math.cos(k / 120 * TAU * 2); if (k) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl, canvasTexture, roundedBox, Helix } = kit;
    if (world.userData.things) world.userData.things.visible = false;
    let moved = true;
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, across, upward, labelOf, name, pin, overPremise, layOut, along, hitOf, wideLook, cameraMoved } = S;
    const M = {
      track: mat(0xc9cedb, { roughness: 0.45, metalness: 0.2 }), dark: mat(0x3a4057), steel: mat(0x9aa1b1, { roughness: 0.45, metalness: 0.45 }),
      glider: mat(0x5f7da8, { roughness: 0.55 }), brass: mat(0xc9a24a, { roughness: 0.5, metalness: 0.3 }), brassDark: mat(0xad8843, { roughness: 0.55, metalness: 0.3 }),
      red: mat(0xd9584a), block: mat(0x4b5163), disc: mat(0xe9e4d6, { roughness: 0.7 }), rim: mat(0x6b7286), shelf: mat(0xfbf8f0, { roughness: 0.8 }),
      lamp: mat(0x2f3446), glowLamp: new T.MeshBasicMaterial({ color: 0xfff2c4 }), alu: mat(0xd6dbe4, { roughness: 0.3, metalness: 0.6 }), magnet: mat(0xb03a3a),
      beam: new T.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.16, depthWrite: false }),
      shadow: new T.MeshBasicMaterial({ color: 0x23262e, transparent: true, opacity: 0.8, depthWrite: false }),
      mark: new T.MeshBasicMaterial({ color: 0x1d2440, transparent: true, opacity: 0.75, depthWrite: false }),
      grip: new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
    };
    const RIGHT = new T.Vector3(1, 0, 0), UPV = new T.Vector3(0, 1, 0), DOWNV = new T.Vector3(0, -1, 0);
    const fixedView = (...dirs) => ctx.view.kind === 'fixed' && dirs.includes(ctx.view.dir);
    let playingNow = false; ctx.on('play', (on) => { playingNow = on; });

    // ==================== the track (scenes 1 to 3) ====================
    // The glider's middle is at x = 0 when the spring is as long as it is by itself (REST_L, 30 cm). Track from −4.3 to 3.4.
    const TY = 0.9, GL = 0.6, REST_L = 3, WALL = -GL - REST_L, BUMP = 2.75;   // the top of the track; the glider's half length; the spring's end
    const level = new T.Group(); world.add(level);
    add(level, box(7.7, 0.26, 0.5), M.track, -0.45, TY - 0.13, 0);
    for (const x of [-3.6, 2.7]) { add(level, box(0.18, TY - 0.26, 0.18), M.dark, x, (TY - 0.26) / 2, 0); add(level, box(0.9, 0.06, 0.7), M.dark, x, 0.03, 0); }
    add(level, box(0.2, 0.5, 0.6), M.dark, BUMP + 0.1, TY + 0.25, 0);                         // the stop at the right end
    add(level, box(0.06, 0.34, 0.4), mat(0x2f3446, { roughness: 0.9 }), BUMP - 0.03, TY + 0.25, 0);   // its soft face
    // the rule on the front of the track: 0 where the glider's middle is at rest, −20 to +20 cm
    const RULE = { from: -2.3, to: 2.3, y: TY - 0.13, high: 0.24 };
    add(level, new T.PlaneGeometry(RULE.to - RULE.from, RULE.high), mat(0xffffff, { map: canvasTexture(1024, 64, (g, w, h) => {
      g.fillStyle = '#f2d675'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#4a3f1c';
      g.font = '700 30px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'bottom';
      const px = w / (RULE.to - RULE.from) / 10, at = (c) => (-RULE.from) * 10 * px + c * px;
      for (let c = -22; c <= 22; c++) {
        const long = c % 10 === 0 ? 0.5 : c % 5 === 0 ? 0.32 : 0.18;
        g.lineWidth = c % 10 === 0 ? 4 : 2; g.beginPath(); g.moveTo(at(c), 0); g.lineTo(at(c), h * long); g.stroke();
        if (c % 10 === 0) g.fillText(c < 0 ? `−${-c}` : String(c), at(c), h - 2);
      }
    }) }), 0, RULE.y, 0.252, false);
    // the fixed block at the left end (scenes 1 and 2), and the motor that works the spring's end (scene 3)
    const block = add(level, box(0.5, 1.5, 0.9), M.block, WALL - 0.25, 0.75, 0);
    const driver = new T.Group(); level.add(driver);
    add(driver, box(0.9, 1.0, 1.1), M.block, WALL - 0.95, 0.5, -0.1);
    const wheel = add(driver, cyl(0.32, 0.32, 0.1, 28).rotateX(Math.PI / 2), M.steel, WALL - 0.95, TY + 0.25, 0.5);
    const crankPin = add(driver, cyl(0.05, 0.05, 0.12, 10).rotateX(Math.PI / 2), M.red, 0, 0, 0.58);
    const rod = add(driver, box(1, 0.06, 0.06), M.steel, 0, TY + 0.25, 0.58);
    const slider = add(driver, box(0.14, 0.4, 0.5), M.dark, WALL, TY + 0.25, 0);
    // the glider: 0.1 kg by itself, a brass disc of 0.1 kg on its peg for each 0.1 kg more
    const glider = new T.Group(); level.add(glider);
    add(glider, roundedBox(2 * GL, 0.34, 0.66, 0.05), M.glider, 0, TY + 0.2, 0);
    const peg = add(glider, cyl(0.03, 0.03, 0.5, 8), M.steel, 0, TY + 0.6, 0);
    const sealed = mat(0xffffff, { map: canvasTexture(128, 128, (g, w, h) => {
      g.fillStyle = '#5a6072'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2d675'; g.font = '700 84px Georgia, serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', w / 2, h / 2 + 4);
    }) });
    const canG = add(glider, box(0.6, 0.42, 0.5), sealed, 0, TY + 0.58, 0);   // (질량을 모르는 추)
    const discs = Array.from({ length: 4 }, (_, i) => add(glider, cyl(0.24, 0.24, 0.085, 26), i % 2 ? M.brassDark : M.brass, 0, TY + 0.42 + i * 0.095, 0));
    add(glider, box(0.025, 0.36, 0.025), M.red, 0, TY - 0.05, 0.36, false);   // a pointer down to the rule
    const magnet = add(glider, box(0.5, 0.12, 0.2), M.magnet, 0, TY - 0.02, -0.38);   // (scene 3)
    const strip = add(level, box(5.6, 0.2, 0.04), M.alu, 0, TY - 0.13, -0.27);      // (scene 3) the aluminium strip
    const gliderGrip = add(glider, box(1.6, 1.4, 1.2), M.grip, 0, TY + 0.4, 0, false, false);
    // the spring: a coil one unit long, stretched by its scale; its wire is thicker for a stiffer spring
    const coil = new T.Mesh(new T.BufferGeometry(), M.steel); coil.castShadow = true;
    const coilV = new T.Mesh(new T.BufferGeometry(), M.steel); coilV.castShadow = true;
    let wireFor = 0;
    function wire(k) {   // 10 N/m: 1.4 mm; 40 N/m: 2.6 mm (radius)
      if (wireFor === k) return; wireFor = k;
      const r = 0.014 + (k - 10) / 30 * 0.012;
      for (const [one, turns, radius] of [[coil, 22, 0.13], [coilV, 16, 0.14]]) { one.geometry.dispose(); one.geometry = new T.TubeGeometry(new Helix(radius, turns, 1), turns * 18, r, 6, false); }
    }
    level.add(coil); coil.rotation.z = -Math.PI / 2; coil.position.set(WALL, TY + 0.2, 0);

    // ==================== the stand (scene 1, upright) ====================
    // The spring hangs from the arm at TOPV; by itself it ends 20 cm below, at REST_V. The rule beside it is fixed: its 0 is
    // where the spring ends by itself, and it reads down to 100 cm (0.5 kg on 10 N/m goes down 98 cm).
    const TOPV = 13.6, REST_V = TOPV - 2;
    const stand = new T.Group(); world.add(stand);
    add(stand, box(3.4, 0.14, 2.2), M.dark, -1.2, 0.07, -0.3);
    add(stand, cyl(0.07, 0.07, TOPV + 0.6, 14).translate(0, (TOPV + 0.6) / 2, 0), M.steel, -2.4, 0, -0.6);
    add(stand, cyl(0.045, 0.045, 2.7, 12).rotateZ(Math.PI / 2), M.steel, -1.1, TOPV + 0.1, -0.6);
    add(stand, box(0.3, 0.34, 0.3), M.dark, -2.4, TOPV + 0.1, -0.6);
    add(stand, cyl(0.045, 0.045, 0.6, 10).rotateX(Math.PI / 2), M.steel, 0, TOPV + 0.1, -0.3);
    stand.add(coilV); coilV.rotation.x = Math.PI; coilV.position.set(0, TOPV, 0);
    const RV = { x: 1.0, top: REST_V + 0.5, long: 10.9, wide: 0.5 };
    add(stand, box(0.06, TOPV + 0.1 - RV.top, 0.05), M.steel, RV.x, (TOPV + 0.1 + RV.top) / 2, -0.03);
    add(stand, new T.PlaneGeometry(RV.wide, RV.long), mat(0xffffff, { map: canvasTexture(128, 2800, (g, w, h) => {
      g.fillStyle = '#f2d675'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#4a3f1c';
      g.font = '700 44px Helvetica, Arial, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle';
      const px = h / RV.long / 10, at = (c) => (RV.top - REST_V) * 10 * px + c * px;
      for (let c = -5; at(c) < h - 4; c++) {
        const long = c % 10 === 0 ? 0.42 : c % 5 === 0 ? 0.3 : 0.17;
        g.lineWidth = c % 10 === 0 ? 5 : 2.5; g.beginPath(); g.moveTo(0, at(c)); g.lineTo(w * long, at(c)); g.stroke();
        if (c % 10 === 0 && c >= 0) g.fillText(String(c), w - 8, at(c));
      }
    }) }), RV.x, RV.top - RV.long / 2, 0, false);
    const bob = new T.Group(); stand.add(bob);   // its top is the end of the spring
    add(bob, new T.TorusGeometry(0.1, 0.025, 8, 20), M.steel, 0, -0.08, 0);
    add(bob, cyl(0.025, 0.025, 0.36, 8), M.steel, 0, -0.32, 0);
    add(bob, box(0.75, 0.02, 0.02), M.red, 0.45, 0, 0, false);   // a pointer to the rule, at the spring's end (the rule's 0 is there by itself)
    const slabs = Array.from({ length: 5 }, (_, i) => add(bob, cyl(0.32, 0.32, 0.13, 26), i % 2 ? M.brassDark : M.brass, 0, -0.56 - i * 0.14, 0));
    const canB = add(bob, box(0.6, 0.6, 0.6), sealed, 0, -0.8, 0);   // (질량을 모르는 추)
    const penV = add(bob, box(0.02, 0.02, 0.2), M.dark, 0, -0.8, -0.38, false);   // the pen on the weight, against the paper
    const bobGrip = add(bob, cyl(0.75, 0.75, 1.6, 14), M.grip, 0, -0.75, 0, false, false);
    // the recording paper behind the weight (figure III-6): it runs to the left at 10 cm/s; the pen writes at its right end.
    // Its height is the swing's (with 5 cm to spare each way); a fresh canvas for each height, so its scale stays true.
    const PAPER = { x0: -3.4, x1: 0, z: -0.5, ppu: 110, speed: 1 };
    const paper = new T.Group(); stand.add(paper);
    const paperSheet = add(paper, new T.PlaneGeometry(1, 1), mat(0xffffff, { map: canvasTexture(8, 8, () => {}) }), (PAPER.x0 + PAPER.x1) / 2, 0, PAPER.z, false, false);
    const rollers = [PAPER.x0 - 0.06, PAPER.x1 + 0.06].map((x) => add(paper, cyl(0.07, 0.07, 1, 16), M.dark, x, 0, PAPER.z, false));
    let paperH = 0, paperPen = null;
    function paperFit(H) {   // H: the paper's height in units
      if (Math.abs(H - paperH) < 1e-6) return;
      paperH = H; paperSheet.material.map.dispose();
      paperSheet.material.map = canvasTexture(Math.round((PAPER.x1 - PAPER.x0) * PAPER.ppu), Math.round(H * PAPER.ppu), () => {});
      paperSheet.material.needsUpdate = true; paperPen = paperSheet.material.map.image.getContext('2d');
      paperSheet.scale.set(PAPER.x1 - PAPER.x0, H, 1); rollers.forEach((r) => { r.scale.y = H + 0.2; });
    }
    const middleV = new T.Mesh(box(1.6, 0.025, 0.025), M.mark); middleV.renderOrder = 9; stand.add(middleV);   // the middle of the swing
    // ±A: where the swing turns (scene 1, 변위); the positions at equal times (같은 시간 간격의 위치)
    const ends = [0, 1].map(() => { const one = new T.Mesh(box(1, 1, 1), M.mark); one.renderOrder = 9; world.add(one); return one; });
    const strobe = Array.from({ length: 48 }, () => { const one = new T.Mesh(new T.SphereGeometry(0.04, 10, 8), M.mark); one.renderOrder = 9; world.add(one); one.visible = false; return one; });

    // ==================== the disc and the light (scene 2) ====================
    const DY = 5.6, DZ = -1.3, DR = 1.8, SHELF = 3.4;
    const shade = new T.Group(); world.add(shade);
    add(shade, box(0.24, DY, 0.24), M.dark, 0, DY / 2, DZ - 0.45);
    add(shade, box(1.6, 0.12, 1.0), M.dark, 0, 0.06, DZ - 0.45);
    add(shade, box(0.8, 0.8, 0.5), M.block, 0, DY, DZ - 0.5);   // the motor behind the disc
    const disc = new T.Group(); disc.position.set(0, DY, DZ); shade.add(disc);
    add(disc, cyl(DR, DR, 0.12, 64).rotateX(Math.PI / 2), M.disc, 0, 0, 0, false);
    add(disc, new T.TorusGeometry(DR, 0.04, 8, 80), M.rim, 0, 0, 0.06, false);
    add(disc, cyl(0.1, 0.1, 0.1, 16).rotateX(Math.PI / 2), M.dark, 0, 0, 0.1, false);
    add(disc, box(1.6, 0.05, 0.01), M.mark, 0.85, 0, 0.065, false);   // the groove the body sits in
    const body = add(disc, cyl(0.11, 0.11, 0.18, 18).rotateX(Math.PI / 2), M.red, 1, 0, 0.14, false);
    const bodyGrip = add(disc, new T.SphereGeometry(0.4, 12, 8), M.grip, 1, 0, 0.14, false, false);   // (advanced: dragged along its groove)
    // the lamps over the disc, and the faint beams straight down to the shelf
    for (let k = -3; k <= 3; k++) {
      add(shade, cyl(0.16, 0.16, 0.36, 18), M.lamp, k * 0.7, 8.7, DZ, false);
      add(shade, cyl(0.12, 0.12, 0.02, 18), M.glowLamp, k * 0.7, 8.51, DZ, false, false);
      add(shade, box(0.24, 8.5 - SHELF, 0.24), M.beam, k * 0.7, (8.5 + SHELF) / 2, DZ, false, false);
    }
    add(shade, box(5.2, 0.12, 0.3), M.dark, 0, 8.95, DZ, false);
    for (const x of [-2.7, 2.7]) add(shade, box(0.14, 8.95, 0.14), M.dark, x, 8.95 / 2, DZ - 0.3);
    add(shade, box(4.6, 0.06, 1.0), M.shelf, 0, SHELF, DZ, false, false);   // the shelf the shadow falls on
    for (const x of [-2.3, 2.3]) add(shade, box(0.12, SHELF, 0.12), M.dark, x, SHELF / 2, DZ + 0.35);
    const shadowSpot = new T.Mesh(new T.CircleGeometry(0.13, 24).rotateX(-Math.PI / 2), M.shadow); shadowSpot.position.y = SHELF + 0.035; shade.add(shadowSpot);
    const middleS = new T.Mesh(box(0.025, 0.02, 0.9), M.mark); middleS.position.set(0, SHELF + 0.04, DZ); shade.add(middleS);
    // 회전각: a fan on the disc's face from the line to the right (θ = 0) round to the body; 64 slices, moved each drawing
    const FAN = 64, fanPos = new Float32Array((FAN + 2) * 3), fanGeo = new T.BufferGeometry();
    fanGeo.setAttribute('position', new T.BufferAttribute(fanPos, 3));
    fanGeo.setIndex(Array.from({ length: FAN }, (_, i) => [0, i + 1, i + 2]).flat());
    const fan = new T.Mesh(fanGeo, new T.MeshBasicMaterial({ color: 0xd9a93a, transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide }));
    fan.position.set(0, DY, DZ + 0.075); fan.renderOrder = 8; fan.frustumCulled = false; shade.add(fan);
    const zeroLine = new T.Mesh(box(DR, 0.03, 0.01), M.mark); zeroLine.position.set(DR / 2, DY, DZ + 0.072); zeroLine.renderOrder = 9; shade.add(zeroLine);
    // the dotted lines (figure III-5): from the body straight down to its shadow, and on from the shadow down to the track in
    // the glider's plane, where it meets the glider's peg when the two keep together. Short red bars, drawn over everything.
    const dashMat = new T.MeshBasicMaterial({ color: 0xd9584a, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false });
    function dashes(n) {
      const bars = Array.from({ length: n }, () => { const one = new T.Mesh(box(0.035, 0.12, 0.035), dashMat); one.renderOrder = 10; one.frustumCulled = false; shade.add(one); return one; });
      return (x, y0, y1, z) => bars.forEach((one, k) => {   // from y0 down to y1
        const top = y0 - k * 0.21; one.visible = top - 0.06 > y1;
        if (one.visible) one.position.set(x, top - 0.06, z);
      });
    }
    const drop = dashes(20), down = dashes(14);
    // the motor's control box with a dial on the bench, on the right
    const CTRL = { x: 4.6, z: 0.2 };
    add(shade, box(1.3, 0.7, 0.9), M.block, CTRL.x, 0.35, CTRL.z);
    const dial = add(shade, cyl(0.3, 0.3, 0.16, 28), M.steel, CTRL.x, 0.78, CTRL.z);
    add(dial, box(0.05, 0.03, 0.26), M.red, 0, 0.09, 0.13, false);
    const dialGrip = add(shade, cyl(0.6, 0.6, 0.6, 14), M.grip, CTRL.x, 0.75, CTRL.z, false, false);

    // ==================== names, the list of values, arrows ====================
    const L = { list: labelOf(true, 0), glider: labelOf(false, 0.15), dial: labelOf(false, 0.1), mid: labelOf(false, 0), th: labelOf(false, 0), pA: labelOf(false, 0), mA: labelOf(false, 0), tip: labelOf(false, 0.1) };
    L.list.keep = true;
    const arrows = { d: kit.arrow(COL.d, 0.04), v: kit.arrow(COL.v, 0.045), a: kit.arrow(COL.a, 0.045), spring: kit.arrow(COL.spring, 0.045), weight: kit.arrow(COL.weight, 0.045), net: kit.arrow(COL.net, 0.045),
      sv: kit.arrow(COL.v, 0.04), sa: kit.arrow(COL.a, 0.04), sd: kit.arrow(COL.d, 0.035), bv: kit.arrow(COL.v, 0.04), ba: kit.arrow(COL.a, 0.04) };
    for (const one of Object.values(arrows)) { world.add(one); one.visible = false; }
    function put(one, on, at, dir, length) {   // an arrow from `at` along ±dir, `length` long (a signed length turns it round)
      one.visible = on && Math.abs(length) > 0.02;
      if (!one.visible) return;
      one.position.copy(at); one.aim(length >= 0 ? dir : dir.clone().negate()); one.setLength(Math.abs(length));
    }

    // ==================== the motion ====================
    // osc: the body's displacement x (m) from the middle of its swing and velocity v (m/s), the time t since let go.
    // ready: held where pulled to (x = pulled); run: going. Scenes 1 and 2 follow x = pulled · cos ωt; scene 3 is stepped
    // (Runge–Kutta, 0.5 ms) as the motor and the magnet need.
    const osc = { state: 'ready', t: 0, x: 0.1, v: 0, side: 1, ups: [], grid: -1 };
    const TICK = 0.01, STEP = 0.0005;
    const V = () => ctx.values;
    const omega = () => Math.sqrt(V().stiff / massOf(V()));
    const pulled = () => osc.side * V().amp;
    // the motor's turn osc.ph (rad) is added up as it goes, so a new frequency carries on from where the crank is
    const driveAt = (t) => (isDamp(V()) && V().motor ? DRIVE * Math.cos(osc.ph + TAU * V().drive * (t - osc.t)) : 0);
    const accelOf = (x, v, t) => (isDamp(V()) ? (-V().stiff * (x - driveAt(t)) - V().drag * v) / massOf(V()) : -(omega() ** 2) * x);
    // basic: the body on the disc starts where the glider is let go, and its radius is the glider's amplitude;
    // advanced: its own radius and starting angle θ₀
    const discAngle = (t) => (ctx.advanced ? V().phase * RAD : pulled() < 0 ? Math.PI : 0) + TAU * t / V().period;
    const discR = () => (ctx.advanced ? V().radius : V().amp);
    const cmPlaces = (x) => (Math.abs(x * 100 - Math.round(x * 100)) > 1e-6 ? 3 : 2);   // (a length that is not whole cm: three places)
    // scene 3: the energy of the glider and spring (the spring's stretch from its end), and the heat in the strip so far
    const mechE = (x, v, t) => massOf(V()) * v * v / 2 + V().stiff * (x - driveAt(t)) ** 2 / 2;
    // scene 3, the motor on: the amplitude once it has settled. Wait settleTime() after the last change, then take each turn
    // of the motor (half of highest − lowest); three turns in a row within 1 %: settled — a point on the amplitude–frequency
    // graph. The points stay while the mass, the spring and b stay.
    const res = { key: '', pts: [], since: 0, n: -1, hi: -Infinity, lo: Infinity, seq: [], amp: null };
    // the amplitude the motor keeps (the formula), and how long to wait: the free swing left from at most 20 cm dies to
    // 1 % of it (at least 5 × 2m/b)
    function steadyAmp(f) {
      const m = massOf(V()), k = V().stiff, b = V().drag, w0 = Math.sqrt(k / m), wd = TAU * f;
      return (k * DRIVE / m) / Math.sqrt((w0 * w0 - wd * wd) ** 2 + (b * wd / m) ** 2);
    }
    const inMilli = () => { const v = V(), A = Math.max(v.amp, isDamp(v) && v.motor ? steadyAmp(v.drive) : 0); return v.stiff * A * A / 2 < 0.01; };
    const settleTime = () => 2 * massOf(V()) / V().drag * Math.max(5, Math.log(0.2 / (0.01 * steadyAmp(V().drive))));
    function resAgain() {
      const key = `${massOf(V())}:${V().stiff}:${V().drag}`;
      if (res.key !== key) { res.key = key; res.pts = []; }
      Object.assign(res, { since: osc.t, n: -1, hi: -Infinity, lo: Infinity, seq: [], amp: null });
    }
    function resWatch(t, x) {
      if (res.amp !== null) return;
      const P = 1 / V().drive, n = Math.floor((t - res.since) / P + 1e-9);
      if (n !== res.n) {
        if (res.n >= 0 && res.n * P >= settleTime()) {
          const A = (res.hi - res.lo) / 2;
          res.seq.push(A); if (res.seq.length > 3) res.seq.shift();
          if (res.seq.length === 3 && Math.max(...res.seq) - Math.min(...res.seq) <= 0.01 * A) {
            res.amp = A; const f = V().drive;
            res.pts = res.pts.filter((one) => Math.abs(one[0] - f) > 0.005); res.pts.push([f, A]);
          }
        }
        res.n = n; res.hi = -Infinity; res.lo = Infinity;
      }
      res.hi = Math.max(res.hi, x); res.lo = Math.min(res.lo, x);
    }

    // the acceleration–displacement graph keeps the lines of up to four earlier settings, faint: [k/m, A]
    const axPast = []; let ranWith = null, revealed = false, logKey = '';
    function toStart() {
      if (ranWith) { const [r, A] = ranWith, last = axPast[axPast.length - 1]; if (!last || last[0] !== r || last[1] !== A) { axPast.push(ranWith); if (axPast.length > 4) axPast.shift(); } ranWith = null; }
      Object.assign(osc, { state: 'ready', t: 0, x: pulled(), v: 0, ups: [], grid: -1, heat: 0, ph: 0 });
      osc.E0 = mechE(osc.x, 0, 0); resAgain();
      for (const trace of Object.values(ctx.traces)) trace.clear();
      ctx.seek(0); moved = true;
    }
    function launch() {
      toStart(); osc.state = 'run'; record();
      if (isSpring(V())) ranWith = [V().stiff / massOf(V()), V().amp];
    }
    function restart() {   // scene 2, a new period for the disc: both set off again together (and go on if playing)
      if (osc.state === 'run' && playingNow) launch(); else toStart();
    }
    function at(t) {   // scenes 1 and 2: where the body is at t
      const w = omega(), x0 = pulled();
      return { x: x0 * Math.cos(w * t), v: -x0 * w * Math.sin(w * t) };
    }
    function record() {   // the graphs, every TICK s (scene 3, stepped: where it is now, at most 0.5 ms off)
      while ((osc.grid + 1) * TICK <= osc.t + 1e-9) {
        const t = ++osc.grid * TICK, { x, v } = isDamp(V()) ? osc : at(t), a = accelOf(x, v, t);
        ctx.traces.x.add(t, x); ctx.traces.v.add(t, v); ctx.traces.a.add(t, a);
        if (isShadow(V())) { const th = discAngle(t), r = discR(), w = TAU / V().period; ctx.traces.sx.add(t, r * Math.cos(th)); ctx.traces.sv.add(t, -r * w * Math.sin(th)); ctx.traces.sa.add(t, -r * w * w * Math.cos(th)); }
        if (isDamp(V())) {
          const e = mechE(x, v, t);
          ctx.traces.u.add(t, driveAt(t)); ctx.traces.em.add(t, e); ctx.traces.heat.add(t, osc.heat); if (V().motor) ctx.traces.work.add(t, e + osc.heat - osc.E0);
          if (V().motor) resWatch(t, x);
        }
      }
    }
    function advance(dt) {
      if (osc.state !== 'run') return;
      const was = osc.x;
      if (isDamp(V())) {
        for (let n = Math.max(1, Math.round(dt / STEP)), h = dt / n, k = 0; k < n; k++) {
          const t = osc.t, x = osc.x, v = osc.v;
          const k1x = v, k1v = accelOf(x, v, t);
          const k2x = v + h / 2 * k1v, k2v = accelOf(x + h / 2 * k1x, v + h / 2 * k1v, t + h / 2);
          const k3x = v + h / 2 * k2v, k3v = accelOf(x + h / 2 * k2x, v + h / 2 * k2v, t + h / 2);
          const k4x = v + h * k3v, k4v = accelOf(x + h * k3x, v + h * k3v, t + h);
          osc.x += h / 6 * (k1x + 2 * k2x + 2 * k3x + k4x); osc.v += h / 6 * (k1v + 2 * k2v + 2 * k3v + k4v); osc.t += h; osc.ph += TAU * V().drive * h;
          osc.heat += V().drag * (v * v + osc.v * osc.v) / 2 * h;   // the strip's heat: b v² over the step
          if (Math.abs(osc.x) > 0.2) {   // the soft stop at the end of the track
            osc.x = 0.2 * Math.sign(osc.x); osc.v = 0; osc.state = 'bumped'; stopSoon = true;
            say('진폭이 20 cm를 넘어 멈췄습니다', gliderAt().add(new T.Vector3(0, 1.6, 0))); tipTime = 3; break;
          }
          record();
        }
      } else {
        osc.t += dt; Object.assign(osc, at(osc.t)); record();
      }
      // the period as measured: the times it goes up through the middle (between two steps, in proportion)
      if (was < 0 && osc.x >= 0 && osc.v > 0) { osc.ups.push(osc.t - dt * osc.x / (osc.x - was)); if (osc.ups.length > 3) osc.ups.shift(); if (osc.ups.length >= 2) jot(); }
      ctx.seek(osc.t); moved = true;
    }
    let stopSoon = false;
    function skip() {   // scene 3: on to where the amplitude has settled, worked out at once (at most 2 minutes more)
      if (!isDamp(V()) || !V().motor || osc.state === 'bumped') return;
      if (osc.state !== 'run') launch();
      for (let k = 0; k < 2400 && res.amp === null && osc.state === 'run'; k++) advance(0.05);
    }
    function jot() {   // a line of the record table, once a swing is timed (the same setting: the line is written again)
      const v = V(); if (!isSpring(v)) return;
      const hid = hidden(v) && !revealed, m = massOf(v), w = omega(), A = v.amp;
      const row = [upright(v) ? '연직' : '수평', hidden(v) ? `추 ${UNKNOWN_NAME[v.unknown]}${hid ? '' : ` ${m.toFixed(2)}`}` : m.toFixed(1), String(v.stiff), fix(A, Math.abs(A * 100 - Math.round(A * 100)) > 1e-6 ? 3 : 2),
        measured().toFixed(3), hid ? '?' : (TAU / w).toFixed(3), hid ? '?' : (A * w).toFixed(2), hid ? '?' : (A * w * w).toFixed(2)];   // (hidden: these would give k/m away)
      const key = `${row[0]}:${row[1]}:${row[2]}:${row[3]}`;
      ctx.tables.log.add(row, key === logKey); logKey = key;
    }
    const measured = () => (osc.ups.length >= 2 ? osc.ups[osc.ups.length - 1] - osc.ups[osc.ups.length - 2] : null);

    // ==================== handling ====================
    // The glider (or the weight) is dragged along its line, 1 cm at a time, and let go: it sets off at once. A press on it
    // that does not move it puts on one more disc (0.1 → … → 0.5 → 0.1 kg). The dial is dragged sideways: the disc's period.
    let grab = null, setting = false, tipTime = 0;
    const set = (id, value) => { setting = true; ctx.set(id, value); setting = false; };
    function say(text, where) { L.tip.l.show(true); L.tip.at.copy(where); L.tip.base = where.clone(); L.tip.l.write(text); tipTime = 1.2; moved = true; }
    const gliderAt = () => new T.Vector3(osc.x * U, TY + 0.2, 0);
    const bobTop = () => REST_V - (massOf(V()) * G / V().stiff - osc.x) * U;   // the spring's end (x is + upward from the middle)
    view.setTool({
      pick(r) {
        const v = V(), list = upright(v) ? [bobGrip] : isShadow(v) ? [gliderGrip, dialGrip, ...(ctx.advanced ? [bodyGrip] : [])] : [gliderGrip];
        const found = hitOf(r, list);
        if (!found) return null;
        return found.object === dialGrip ? { kind: 'dial' } : found.object === bodyGrip ? { kind: 'radius' } : { kind: 'body' };
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) {
        const v = V();
        if (grip.kind === 'dial') { grab = { ...grip, ray0: r.clone(), value: v.period, moved: false }; return true; }
        if (grip.kind === 'radius') { if (osc.state !== 'ready') { ctx.setPlaying(false); toStart(); } grab = { ...grip, moved: false }; return true; }
        const running = osc.state === 'run';
        if (running || osc.state === 'bumped') {   // a body that is moving is caught where it is
          ctx.setPlaying(false);
          const x = Math.round(osc.x * 100) / 100, a = Math.min(ampMax(v), Math.max(0.01, Math.abs(x)));
          if (!ctx.locked.has('amp')) { osc.side = x < 0 ? -1 : 1; set('amp', a); }   // (locked: back where it was let go)
          toStart();
        }
        const up = upright(v), line0 = up ? new T.Vector3(0, 0, 0) : new T.Vector3(0, TY + 0.2, 0), dir = up ? UPV : RIGHT;
        const s0 = along(r, line0, dir);
        grab = { ...grip, line0, dir, s0, x0: osc.x, moved: false, caught: running, ray0: r.direction.clone() };
        return true;
      },
      move(r) {
        if (!grab) return;
        const v = V();
        if (grab.kind === 'dial') {   // sideways along the bench: 10 cm for 1 s
          const s = along(r, new T.Vector3(CTRL.x, 0.8, CTRL.z), RIGHT), s0 = along(grab.ray0, new T.Vector3(CTRL.x, 0.8, CTRL.z), RIGHT);
          if (s === null || s0 === null) return;
          if (ctx.locked.has('period')) { say('잠금', new T.Vector3(CTRL.x, 1.5, CTRL.z)); return; }
          let to = Math.round(Math.max(0.3, Math.min(3, grab.value + (s - s0) / 10)) * 100) / 100;
          const own = TAU / omega(); if (Math.abs(to - own) < 0.0051) to = own;   // (near the spring's own period: exactly it)
          if (to !== v.period) { set('period', to); restart(); }
          grab.moved = true; moved = true; return;
        }
        if (grab.kind === 'radius') {   // along the groove, 1 cm at a time
          const th = discAngle(0), s = along(r, new T.Vector3(0, DY, DZ + 0.14), new T.Vector3(Math.cos(th), Math.sin(th), 0));
          if (s === null) return;
          if (ctx.locked.has('radius')) { say('잠금', new T.Vector3(0, DY + 2.2, DZ)); return; }
          const to = Math.max(0.01, Math.min(0.15, Math.round(s / U * 100) / 100));
          if (to !== v.radius) { set('radius', to); toStart(); }
          grab.moved = true; moved = true; return;
        }
        if (!grab.moved && r.direction.angleTo(grab.ray0) < 0.004) return;   // (a press, the hand not quite still: not a pull)
        const s = along(r, grab.line0, grab.dir);
        if (grab.s0 === null) { grab.blocked = true; return; }   // (the line runs along the sight: not dragged, and not a press either)
        if (s === null) return;
        if (ctx.locked.has('amp')) { grab.blocked = true; say('잠금', upright(v) ? new T.Vector3(-1.2, bobTop(), 0) : gliderAt().add(new T.Vector3(0, 1.4, 0))); return; }
        let x = grab.x0 + (s - grab.s0) / U, lim = ampMax(v);
        x = Math.max(-lim, Math.min(lim, Math.round(x * 100) / 100));
        if (Math.abs(x) < 0.01) x = (x < 0 || (x === 0 && grab.x0 < 0) ? -1 : 1) * 0.01;
        if (x !== osc.x) { osc.side = x < 0 ? -1 : 1; set('amp', Math.abs(x)); toStart(); }
        grab.moved = true; moved = true;
      },
      end() {
        const held = grab; grab = null; moved = true;
        if (!held || held.kind === 'dial' || held.kind === 'radius') return;
        if (held.blocked && !held.moved) return;             // (locked, or along the sight: nothing happens)
        if (held.moved) { ctx.setPlaying(true); return; }   // let go: it sets off at once
        if (held.caught) return;                            // (a moving body caught: it stays in the hand)
        if (!ctx.locked.has('mass') && !hidden(V())) { set('mass', V().mass >= 0.45 ? 0.1 : Math.round((V().mass + 0.1) * 10) / 10); afterChange('mass'); }
      },
    });

    // ==================== drawing ====================
    function draw() {
      const v = V(), sc = isShadow(v), dm = isDamp(v), up = upright(v);
      level.visible = !up; stand.visible = up; shade.visible = sc;
      block.visible = !dm; driver.visible = dm; magnet.visible = strip.visible = dm;
      wire(v.stiff);
      const hid = hidden(v), m = massOf(v), n = hid ? 0 : Math.round(v.mass * 10);
      const held = osc.state === 'ready', accOn = !!v.accel && !held, forceOn = !!v.force && !held;   // (held by the hand before it is let go: its acceleration and forces are not shown)
      const show = (one, on, where, text) => name(one, on, where, text);
      const hint = osc.state === 'ready' && !playingNow && !fixedView('top') ? ' (끌어서 당겼다 놓기)' : '';
      const who = hid ? `추 ${UNKNOWN_NAME[v.unknown]} (${revealed ? `${m.toFixed(2)} kg` : '? kg'})` : `${v.mass.toFixed(1)} kg`;
      const spring = isSpring(v), dispOn = !dm && !!v.disp, strobeOn = spring && !!v.strobe;
      // the positions at equal times: every 0.05 s over the last period (from the graph's record)
      const tr = ctx.traces.x, T0 = TAU / omega(), marks = [];
      if (strobeOn) for (let k = tr.t.length - 1; k >= 0 && tr.t[k] > osc.t - T0 + 1e-6; k--) if (Math.round(tr.t[k] * 100) % 5 === 0) marks.push(tr.v[k]);
      strobe.forEach((one, i) => { one.visible = i < marks.length; });
      // ---- the track ----
      if (!up) {
        const anchor = WALL + driveAt(osc.t) * U, gx = osc.x * U;
        glider.position.x = gx;
        discs.forEach((d, i) => { d.visible = i < n - 1; });
        coil.position.x = anchor; coil.scale.y = gx - GL - anchor;
        if (dm) {   // the crank: a pin on the wheel, a rod to the slider at the spring's end
          const th = v.motor ? osc.ph : Math.PI / 2, cx = WALL - 0.95, pr = DRIVE * U;   // (the pin goes round 1 cm from the middle: the end moves as the formula)
          wheel.rotation.z = th; crankPin.position.set(cx + pr * Math.cos(th), TY + 0.25 + pr * Math.sin(th), 0.58);
          slider.position.x = anchor; rod.position.set((crankPin.position.x + anchor) / 2, crankPin.position.y, 0.58); rod.scale.x = Math.max(0.1, anchor - crankPin.position.x);
          magnet.position.y = TY - 0.02 - 0.12 / (1 + v.drag);   // (closer to the strip for a stronger hold: a picture only)
        }
        discs.forEach((d) => { if (hid) d.visible = false; }); peg.visible = !hid; canG.visible = hid;
        const top = new T.Vector3(gx, TY + 1.15, 0), lo = new T.Vector3(gx, TY + 0.2, 0.5);
        put(arrows.d, dispOn, new T.Vector3(0, TY + 0.03, 0.42), RIGHT, gx);
        ends.forEach((one, i) => { one.visible = dispOn; one.scale.set(0.03, 0.34, 0.03); one.position.set((i ? 1 : -1) * v.amp * U, TY + 0.17, 0.42); });
        show(L.pA, dispOn, new T.Vector3(v.amp * U, TY - 1.05, 0.3), '+<i>A</i>'); show(L.mA, dispOn, new T.Vector3(-v.amp * U, TY - 1.05, 0.3), '−<i>A</i>');
        show(L.mid, dispOn, new T.Vector3(0, TY - 1.05, 0.3), '평형점');
        marks.forEach((x, i) => strobe[i].position.set(x * U, TY + 0.03, 0.46));
        const vel = osc.v, acc = accelOf(osc.x, osc.v, osc.t);
        put(arrows.v, !!v.velocity, top, RIGHT, PER_V * vel);
        put(arrows.a, accOn, top.clone().add(new T.Vector3(0, 0.35, 0)), RIGHT, PER_A * acc);
        put(arrows.spring, forceOn && spring, lo, RIGHT, PER_F * (-v.stiff * osc.x));
        arrows.weight.visible = arrows.net.visible = false;
        show(L.glider, true, new T.Vector3(gx - (sc ? 1.3 : 0), TY + (sc ? 0.6 : 1.0), 0), `${who}${hint}`);   // (scene 2: aside, off the dotted line)
        if (spring) {
          const e = v.stiff * osc.x ** 2 / 2, k = m * osc.v ** 2 / 2, mj = inMilli(), s = mj ? 1000 : 1, chart = ctx.charts.energy;
          chart.groups[0] = mj ? 'mJ' : 'J'; chart.read = mj ? (u) => u.toFixed(2) : (u) => u.toFixed(3);
          chart.set(0, [e * s, k * s, (e + k) * s]);
        }
        if (dm) { const mj = inMilli(); for (const id of ['em', 'heat', 'work']) ctx.traces[id].read = mj ? (u) => `${fix(u * 1000, 2)} mJ` : joules; }
      } else {
        // ---- the stand ----
        const x0 = m * G / v.stiff, end = REST_V - (x0 - osc.x) * U, yc = REST_V - x0 * U;   // the spring's end (x is + upward); the middle
        coilV.scale.y = TOPV - end; bob.position.y = end;
        slabs.forEach((s, i) => { s.visible = i < n; }); canB.visible = hid;
        middleV.position.set(0.5, yc, 0.2);
        const off = hid ? -0.8 : -0.56 - (n - 1) * 0.07, mid = end + off;   // the middle of the weight
        const side = new T.Vector3(-0.75, mid, 0), front = new T.Vector3(0, mid, 0.5);
        put(arrows.d, dispOn, new T.Vector3(0.5, yc, 0.25), UPV, osc.x * U);
        ends.forEach((one, i) => { one.visible = dispOn; one.scale.set(0.5, 0.03, 0.03); one.position.set(0.5, yc + (i ? 1 : -1) * v.amp * U, 0.2); });
        show(L.pA, dispOn, new T.Vector3(1.9, yc + v.amp * U, 0.2), '+<i>A</i>'); show(L.mA, dispOn, new T.Vector3(1.9, yc - v.amp * U, 0.2), '−<i>A</i>');
        marks.forEach((x, i) => strobe[i].position.set(0.5, yc + x * U, 0.25));
        // the recording paper
        const paperOn = !!v.paper; paper.visible = penV.visible = paperOn;
        if (paperOn) {
          const H = 2 * v.amp * U + 1, ppu = PAPER.ppu; paperFit(H); paper.position.y = yc + off; penV.position.y = off;
          const g = paperPen, W = g.canvas.width, Hp = g.canvas.height, py = (x) => (H / 2 - x * U) * ppu, pxOf = (t) => W - (osc.t - t) * PAPER.speed * ppu;
          g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, W, Hp);
          g.strokeStyle = 'rgba(80, 110, 160, 0.35)'; g.lineWidth = 1.5;
          for (let s0 = Math.ceil(osc.t - (PAPER.x1 - PAPER.x0) / PAPER.speed); s0 <= osc.t; s0++) { g.beginPath(); g.moveTo(pxOf(s0), 0); g.lineTo(pxOf(s0), Hp); g.stroke(); }   // a line each second
          for (const y of [0, v.amp, -v.amp]) { g.setLineDash(y ? [6, 6] : []); g.beginPath(); g.moveTo(0, py(y)); g.lineTo(W, py(y)); g.stroke(); }
          g.setLineDash([]);
          g.strokeStyle = '#1d2440'; g.lineWidth = 3; g.beginPath();
          let first = true;
          for (let k = 0; k < tr.t.length; k++) { const x = pxOf(tr.t[k]); if (x < -4) continue; if (first) { g.moveTo(x, py(tr.v[k])); first = false; } else g.lineTo(x, py(tr.v[k])); }
          if (!first) { g.lineTo(W, py(osc.x)); g.stroke(); }
          paperSheet.material.map.needsUpdate = true;
        }
        put(arrows.v, !!v.velocity, side, UPV, PER_V * osc.v);
        put(arrows.a, accOn, side.clone().add(new T.Vector3(-0.35, 0, 0)), UPV, PER_A * accelOf(osc.x, osc.v, osc.t));
        const pull = v.stiff * (x0 - osc.x);   // the spring's pull up: k (x₀ − x), x up
        put(arrows.spring, forceOn, front.clone().add(new T.Vector3(0.12, 0, 0)), UPV, PER_F * pull);
        put(arrows.weight, forceOn, front.clone().add(new T.Vector3(-0.12, 0, 0)), DOWNV, PER_F * m * G);
        put(arrows.net, forceOn, new T.Vector3(0.75, mid, 0), UPV, PER_F * -v.stiff * osc.x);   // their sum: k x toward the middle
        show(L.glider, true, new T.Vector3(0, (hid ? end - 1.1 : end - 0.63 - (n - 1) * 0.14) - 0.6, 0.3), `${who}${hint}`);   // (under the weight: the paper is on its left)
        show(L.mid, true, new T.Vector3(1.9, yc, 0.2), '진동의 중심');
      }
      if (dm) { L.mid.l.show(false); L.pA.l.show(false); L.mA.l.show(false); arrows.d.visible = false; ends.forEach((one) => { one.visible = false; }); }
      // the key to the arrows' colours
      const keys = [];
      if (dispOn) keys.push({ color: HEX(COL.d), edge: '#e8e2d0', name: '변위' });
      if (v.velocity) keys.push({ color: HEX(COL.v), name: '속도' });
      if (accOn) keys.push({ color: HEX(COL.a), name: '가속도' });
      if (spring && forceOn) keys.push(...(up ? [{ color: HEX(COL.spring), name: '탄성력' }, { color: HEX(COL.weight), name: '중력' }, { color: HEX(COL.net), name: '알짜힘' }] : [{ color: HEX(COL.spring), name: '탄성력(알짜힘)' }]));
      ctx.key(keys);
      // ---- the disc ----
      if (sc) {
        const th = discAngle(osc.state === 'ready' ? 0 : osc.t), r = discR() * U, w = TAU / v.period;
        disc.rotation.z = th; body.position.x = bodyGrip.position.x = r;
        const bx = r * Math.cos(th), by = DY + r * Math.sin(th), sx = bx;
        shadowSpot.position.set(sx, SHELF + 0.035, DZ);
        const at0 = new T.Vector3(bx, by, DZ + 0.25), vel = new T.Vector3(-Math.sin(th), Math.cos(th), 0), toward = new T.Vector3(-Math.cos(th), -Math.sin(th), 0);
        const speed = discR() * w, cent = discR() * w * w;
        drop(bx, by - 0.15, SHELF + 0.05, DZ + 0.2); down(sx, SHELF - 0.05, TY + 0.05, 0);
        put(arrows.sd, dispOn, new T.Vector3(0, SHELF + 0.06, DZ + 0.4), RIGHT, sx);
        const turn = ((th % TAU) + TAU) % TAU, fr = Math.max(0.4, 0.6 * r), angleOn = !!v.angle;
        fan.visible = zeroLine.visible = angleOn;
        if (angleOn) {
          for (let i = 0; i <= FAN; i++) { const q = turn * i / FAN; fanPos.set([fr * Math.cos(q), fr * Math.sin(q), 0], (i + 1) * 3); }
          fanGeo.attributes.position.needsUpdate = true;
        }
        const mid = turn / 2, lr = fr + 0.3;
        show(L.th, angleOn && turn > 0.15, new T.Vector3(lr * Math.cos(mid), DY + lr * Math.sin(mid), DZ + 0.2), `<i>θ</i>`);
        put(arrows.bv, !!v.velocity && !held, at0, vel, PER_V * speed);
        put(arrows.ba, accOn, at0, toward, PER_A * cent);
        const sAt = new T.Vector3(sx, SHELF + 0.3, DZ + 0.1);
        put(arrows.sv, !!v.velocity && !held, sAt, RIGHT, PER_V * (-discR() * w * Math.sin(th)));
        put(arrows.sa, accOn, sAt.clone().add(new T.Vector3(0, 0.3, 0)), RIGHT, PER_A * (-discR() * w * w * Math.cos(th)));
        show(L.dial, true, new T.Vector3(CTRL.x, 1.25, CTRL.z), `원판의 주기 ${v.period.toFixed(2)} s${!playingNow && !fixedView('top') ? ' (옆으로 끌어서)' : ''}`);
        dial.rotation.y = -(v.period - 0.3) / 2.7 * Math.PI * 1.5;   // (its mark turns with the period)
      } else { for (const k of ['bv', 'ba', 'sv', 'sa', 'sd']) arrows[k].visible = false; L.dial.l.show(false); L.th.l.show(false); }
      // ---- the list of values ----
      L.list.l.show(!!v.numbers);
      if (v.numbers) {
        const w = omega(), acc = accelOf(osc.x, osc.v, osc.t), got = measured();
        const out = [`${hid ? `추 ${UNKNOWN_NAME[v.unknown]}: 질량 ${revealed ? `${m.toFixed(2)} kg` : '?'}` : `질량 ${v.mass.toFixed(1)} kg`} · 용수철 상수 ${v.stiff} N/m`,
          `변위 ${it('x')} ${sgn(osc.x, 3)} m · 속도 ${it('v')} ${sgn(osc.v, 2)} m/s`];
        if (!held) out.push(`가속도 ${it('a')} ${sgn(acc, 2)} m/s²`);
        if (!dm) out.push(`주기: 2π√(${it('m')}/${it('k')}) = ${hid && !revealed ? '?' : `${T0.toFixed(3)} s`}${got ? ` · 잰 값 ${got.toFixed(3)} s` : ''}`);
        if (sc) {
          const th = discAngle(osc.state === 'ready' ? 0 : osc.t), deg = (((th % TAU) + TAU) % TAU) / RAD;
          out.push(`원운동: 반지름 ${it('r')} ${fix(discR(), cmPlaces(discR()))} m · 주기 ${v.period.toFixed(3)} s · 각속도 ${it('ω')} ${(TAU / v.period).toFixed(2)} rad/s`);
          out.push(`회전각 ${it('θ')} ${deg.toFixed(0)}° · 그림자의 변위 ${sgn(discR() * Math.cos(th), 3)} m`);
        }
        if (dm) {
          const bc = 2 * Math.sqrt(m * v.stiff), f0 = w / TAU;
          out.push(`고유 진동수 ${f0.toFixed(3)} Hz · 임계 감쇠 ${it('b')} = ${bc.toFixed(2)} kg/s`);
          const under = v.drag < bc - 1e-9, wd2 = w * w - (v.drag / (2 * m)) ** 2;
          if (!v.motor) {
            out.push(`${under ? '감쇠 진동' : v.drag > bc + 1e-9 ? '과감쇠' : '임계 감쇠'}${under && got ? ` · 잰 주기 ${got.toFixed(3)} s` : ''}`);
            if (under) out.push(`주기 2π/√(${it('ω')}₀² − (${it('b')}/2${it('m')})²) = ${(TAU / Math.sqrt(wd2)).toFixed(3)} s`);
          }
          else {
            const wr2 = w * w - v.drag ** 2 / (2 * m * m), left = settleTime() - (osc.t - res.since);
            out.push(`모터의 진동수 ${v.drive.toFixed(2)} Hz · 진폭이 가장 큰 진동수 ${wr2 > 0 ? `${(Math.sqrt(wr2) / TAU).toFixed(3)} Hz` : '없음'}`);
            if (osc.state === 'run') out.push(res.amp !== null ? `자리 잡은 진폭 ${(res.amp * 100).toFixed(2)} cm` : left > 0 ? `진폭이 자리 잡는 중 (약 ${Math.ceil(left)} s 더)` : '진폭이 자리 잡는 중');
          }
          if (osc.state === 'bumped') out.push('<b>진폭이 20 cm를 넘어 멈췄습니다</b>');
        }
        L.list.l.write(out.join('<br>'));
        const depth = new T.Vector3(0, up ? 6 : sc ? 4 : 1, 0);
        if (tall()) overPremise(L.list, 8, depth); else pin(L.list, 16, 10, depth);
      }
    }

    // ==================== the acceleration–displacement graph ====================
    // the line of the setting now (gold, once it has run), those of earlier settings faint, and where the body is now
    ctx.pictures.ax = {
      key: () => `${axPast.length}:${axPast.map((one) => one.join(',')).join(';')}:${!!ranWith}:${V().stiff}:${massOf(V())}:${V().amp}:${osc.x.toFixed(4)}:${osc.state}:${hidden(V()) && !revealed}`,
      paint(gr, w, h, size) {
        const v = V(), r = v.stiff / massOf(v), A = v.amp, all = [...axPast, [r, A]];
        const xr = niceEnd(Math.max(...all.map((one) => one[1])) * 1.02), ar = niceEnd(Math.max(...all.map(([q, a]) => q * a)) * 1.02);
        const X = ticksOf(xr), Y = ticksOf(ar);
        const a = axes(gr, w, h, size, { x0: -xr, x1: xr, y0: -ar, y1: ar, xTicks: X.list, yTicks: Y.list, fx: X.f, fy: Y.f, xName: '변위 x (m)', yName: '가속도 a (m/s²)', read: { x: 3, y: 2 } });
        gr.strokeStyle = 'rgba(243, 238, 223, 0.3)'; gr.setLineDash([size * 0.2, size * 0.3]); gr.beginPath(); gr.moveTo(a.px(0), a.top); gr.lineTo(a.px(0), a.bottom); gr.stroke(); gr.setLineDash([]);
        for (const [q, s] of axPast) line(gr, [[-s, q * s], [s, -q * s]], a.px, a.py, 'rgba(243, 238, 223, 0.35)', 1.6);
        if (ranWith) line(gr, [[-A, r * A], [A, -r * A]], a.px, a.py, GOLD, 2.2);
        if (osc.state !== 'ready') dot(gr, a.px(osc.x), a.py(-r * osc.x), size * 0.3, INK);   // (held: no acceleration yet)
        gr.fillStyle = GOLD; gr.textAlign = 'right';
        gr.fillText(`가속도 ÷ 변위 = −k/m${hidden(v) && !revealed ? '' : ` = −${fix(r, 1)} /s²`}`, a.right, size * 0.75);
      },
    };

    // ==================== the energy–displacement graph (advanced, scene 1) ====================
    // ½kx² (from the middle of the swing), the energy all along (½kA²), and now: the dot on the curve, the gap above it kinetic
    const EK = ['#5fb37a', '#e07a6a', GOLD];
    ctx.pictures.ex = {
      key: () => `${V().stiff}:${V().amp}:${osc.x.toFixed(4)}`,
      paint(gr, w, h, size) {
        const v = V(), mj = inMilli(), k = v.stiff * (mj ? 1000 : 1), A = v.amp, E = k * A * A / 2, xr = niceEnd(A * 0.999), er = niceEnd(E * 1.7), X = ticksOf(xr), Y = ticksOf(er, 1);
        const a = axes(gr, w, h, size, { x0: -xr, x1: xr, y0: 0, y1: er, xTicks: X.list, yTicks: Y.list, fx: X.f, fy: Y.f, xName: '변위 x (m)', yName: `에너지 (${mj ? 'mJ' : 'J'})`, read: { x: 3, y: mj ? 2 : 3 } });
        const curve = []; for (let i = 0; i <= 80; i++) { const x = -A + 2 * A * i / 80; curve.push([x, k * x * x / 2]); }
        line(gr, curve, a.px, a.py, EK[0], 2);
        line(gr, [[-A, E], [A, E]], a.px, a.py, EK[2], 2.2);
        const x = osc.x, u = k * x * x / 2;
        line(gr, [[x, u], [x, E]], a.px, a.py, EK[1], 3);
        dot(gr, a.px(x), a.py(u), size * 0.3, INK);
        gr.textAlign = 'right';
        ['위치 에너지 ½kx²', '운동 에너지', '역학적 에너지 ½kA²'].forEach((t, i) => { gr.fillStyle = EK[i]; gr.fillText(t, a.right, size * (0.8 + i * 1.1)); });
      },
    };

    // ==================== the amplitude–frequency graph (scene 3) ====================
    // the settled amplitudes measured (gold dots), the amplitude worked out (faint), the natural frequency f₀ (dashed)
    ctx.pictures.res = {
      key: () => `${res.key}:${res.pts.map((one) => one.join(',')).join(';')}:${V().motor ? V().drive : '-'}:${massOf(V())}:${V().stiff}:${V().drag}`,
      paint(gr, w, h, size) {
        const v = V(), f0 = Math.sqrt(v.stiff / massOf(v)) / TAU, FAINT = 'rgba(243, 238, 223, 0.45)';
        const curve = []; for (let f = 0.1; f <= 3.5 + 1e-9; f += 0.01) curve.push([f, 100 * steadyAmp(f)]);   // (cm)
        const pts = res.pts.map(([f, A]) => [f, 100 * A]), peak = Math.max(...curve.map((one) => one[1]), ...pts.map((one) => one[1]));
        const yr = Math.min(20, niceEnd(peak * 1.6)), Y = ticksOf(yr, 1);   // (the peak at most 2/3 up: clear of the writing)
        const a = axes(gr, w, h, size, { x0: 0, x1: 3.5, y0: 0, y1: yr, xTicks: [1, 2, 3], yTicks: Y.list, fx: (x) => fix(x, 0), fy: Y.f, xName: '모터의 진동수 (Hz)', yName: '진폭 (cm)', read: { x: 2, y: 2 } });
        gr.save(); gr.beginPath(); gr.rect(a.left, a.top, a.right - a.left, a.bottom - a.top); gr.clip();
        line(gr, curve, a.px, a.py, FAINT, 1.6);
        gr.restore();
        gr.strokeStyle = 'rgba(243, 238, 223, 0.55)'; gr.setLineDash([size * 0.2, size * 0.3]); gr.beginPath(); gr.moveTo(a.px(f0), a.top); gr.lineTo(a.px(f0), a.bottom); gr.stroke(); gr.setLineDash([]);
        if (v.motor) { gr.strokeStyle = 'rgba(232, 200, 120, 0.5)'; gr.lineWidth = 1; gr.beginPath(); gr.moveTo(a.px(v.drive), a.top); gr.lineTo(a.px(v.drive), a.bottom); gr.stroke(); }
        for (const [f, A] of pts) dot(gr, a.px(f), a.py(Math.min(A, yr)), size * 0.3, GOLD, A);   // (A: what a press reads, also where the dot is held at the top)
        gr.textAlign = 'right'; gr.fillStyle = INK; gr.fillText(`고유 진동수 f₀ = ${f0.toFixed(3)} Hz`, a.right, size * 0.8);
        gr.fillStyle = FAINT; gr.fillText('흐린 선: 식으로 계산한 진폭', a.right, size * 1.9);
        if (!res.pts.length) { gr.textAlign = 'center'; gr.fillStyle = 'rgba(243, 238, 223, 0.6)'; gr.fillText('모터를 켜고 진폭이 자리 잡으면 점이 찍힙니다', (a.left + a.right) / 2, a.py(yr * 0.8)); }
      },
    };

    // ==================== the formulas (advanced, scenes 1 and 2) ====================
    // INK the law, GOLD the numbers (as M-09, M-10); made smaller if a line is too wide
    ctx.pictures.formula = {
      key: () => `${JSON.stringify(V())}:${osc.t.toFixed(3)}:${osc.state}:${revealed}`,
      paint(gr, w, h, size) {
        const v = V(), t = osc.t, FAINT = 'rgba(243, 238, 223, 0.6)', rows = [];
        if (isShadow(v)) {
          const P = v.period, ws = TAU / P, th0 = discAngle(0), th = discAngle(t), r = discR();
          rows.push(['원판 위의 물체', FAINT], ['ω = 2π/T', INK], [`= 2π ÷ ${fix(P, 3)} s ≈ ${fix(ws, 2)} rad/s`, GOLD], ['', 0],
            [`t = ${fix(t, 2)} s일 때`, FAINT], [`θ = ωt + θ₀`, INK], [`= ${fix(ws * t, 2)} rad + ${fix(th0, 2)} rad`, GOLD],
            ['x = r cos θ', INK], [`= ${fix(r, cmPlaces(r))} m × cos(${fix(th, 2)} rad) ≈ ${sgn(r * Math.cos(th), 3)} m`, GOLD],
            ['v = −rω sin θ', INK], [`≈ ${sgn(-r * ws * Math.sin(th), 2)} m/s`, GOLD],
            ['a = −rω² cos θ = −ω²x', INK], [`≈ ${sgn(-r * ws * ws * Math.cos(th), 2)} m/s²`, GOLD]);
        } else {
          const m = massOf(v), k = v.stiff, wv = omega(), A0 = pulled(), hid = hidden(v) && !revealed, acc = accelOf(osc.x, osc.v, t);
          const dA = cmPlaces(v.amp);
          rows.push(['ω = √(k/m)', INK], [hid ? '= ? (질량을 모름)' : `= √(${k} N/m ÷ ${fix(m, 2)} kg) ≈ ${fix(wv, 2)} rad/s`, hid ? FAINT : GOLD],
            ['T = 2π/ω = 2π√(m/k)', INK], [hid ? '= ?' : `≈ ${fix(TAU / wv, 3)} s`, hid ? FAINT : GOLD], ['', 0],
            [`t = ${fix(t, 2)} s일 때 (놓은 변위 A = ${sgn(A0, dA)} m)`, FAINT],
            ['x = A cos ωt', INK], [hid ? `≈ ${sgn(osc.x, 3)} m` : `= (${sgn(A0, dA)} m) × cos(${fix(wv * t, 2)} rad) ≈ ${sgn(osc.x, 3)} m`, GOLD],
            ['v = −Aω sin ωt', INK], [`≈ ${sgn(osc.v, 2)} m/s`, GOLD],
            ['a = −Aω² cos ωt = −ω²x', INK], [`≈ ${sgn(acc, 2)} m/s²`, GOLD]);
        }
        const lineH = size * 1.55, needH = rows.length * lineH + size;
        const widest = Math.max(...rows.map(([text]) => gr.measureText(text).width));
        const f = Math.min(1, (w - size * 0.4) / widest, h / needH);
        gr.save(); gr.scale(f, f); gr.textAlign = 'left';
        let y = size * 0.9;
        for (const [text, color] of rows) { if (!text) { y += lineH * 0.45; continue; } gr.fillStyle = color; gr.fillText(text, size * 0.2, y); y += lineH; }
        gr.restore();
      },
    };

    // ==================== framing ====================
    function frame() {
      const v = V();
      if (upright(v)) {
        if (tall()) { const r = Math.max(19, 3.2 / across(), 8.4 / upward()); view.look({ target: [0, 7.2, 0], r, theta: 0.15, phi: 1.45 }); return; }
        wideLook(7.2, Math.max(19, 7.6 / upward()), 1.45); return;
      }
      if (isShadow(v)) {
        if (tall()) { const r = 1.1 * Math.max(14, 3.2 / across(), 5.2 / upward()); view.look({ target: [0, 3.6, 0], r, theta: 0, phi: 1.4 }); return; }   // (lower: the list under the track)
        wideLook(4.6, Math.max(14, 5.4 / across(), 5.2 / upward()), 1.38); return;
      }
      if (tall()) { const dm = isDamp(v), r = Math.max(10, (dm ? 5.2 : 4.6) / across()); view.look({ target: [dm ? -1.1 : -0.6, 0.9 - 0.15 * r * upward(), 0], r, theta: 0, phi: 1.2 }); return; }   // (scene 3: the motor on the left clear of the menu button)
      wideLook(1.1, Math.max(9, 5.2 / across(), 2 / upward()), 1.2);
    }
    let tallWas = tall();
    view.onUpdate(() => { if (tall() === tallWas) return false; tallWas = tall(); frame(); moved = true; return true; });
    view.onUpdate(() => layOut(Object.values(L)));

    // ==================== the frame's events ====================
    function afterChange(id) {
      const v = V();
      if (['mass', 'stiff', 'way', 'unknown'].includes(id) && v.amp > ampMax(v) + 1e-9) {   // the upright weight would come off its hook at the top
        set('amp', ampMax(v));
        if (upright(v) && !grab) say('최고점이 원래 길이를 넘지 않게 진폭을 줄였습니다', new T.Vector3(1.5, REST_V + 1.4, 0));
      }
      ctx.setPlaying(false); toStart();
    }
    const was = { ...ctx.values };
    ctx.on('change', (id) => {
      moved = true;
      if (ctx.values[id] === was[id]) return;
      was[id] = ctx.values[id];
      if (setting) return;
      if (id === 'scene' || id === 'way') { ctx.setPlaying(false); osc.side = upright(V()) ? -1 : 1;   // (hung up: pulled down, as in the textbook)
        if (V().amp > ampMax(V())) set('amp', ampMax(V())); toStart(); axPast.length = 0; frame(); return; }
      if (id === 'unknown') { revealed = false; afterChange(id); return; }
      if (id === 'radius' || id === 'phase') { restart(); return; }
      if (['mass', 'stiff', 'amp', 'drag', 'motor', 'drive', 'period'].includes(id)) {
        if (id === 'period') { restart(); return; }
        if (isDamp(V()) && ['drag', 'motor', 'drive'].includes(id)) {
          if (osc.state !== 'run') { toStart(); return; }
          if (id === 'motor') { osc.ph = Math.PI / 2; osc.ups = []; }   // (switched on: the end sets off from the middle; the period timed again)
          resAgain(); return;
        }   // (scene 3: the run goes on with the new setting)
        afterChange(id);
      }
    });
    ctx.on('tick', (t, dt) => { if (dt) advance(dt); });
    ctx.on('play', (on) => { if (on && osc.state !== 'run') launch(); });
    ctx.on('action', (id) => {
      if (id === 'reset') { ctx.setPlaying(false); toStart(); }
      if (id === 'skip') { skip(); moved = true; }
      if (id === 'match') { if (ctx.locked.has('period')) say('잠금', new T.Vector3(CTRL.x, 1.5, CTRL.z)); else { set('period', TAU / omega()); restart(); } }
      if (id === 'step') {   // (the frame has moved the clock already: one step from held, or the clock kept with a stopped body)
        if (osc.state === 'ready') { launch(); advance(0.05); } else if (osc.state === 'bumped') ctx.seek(osc.t);
      }
      if (id === 'answer' && hidden(V())) {
        revealed = true; moved = true;
        const v = V(), where = upright(v) ? new T.Vector3(-1.2, bobTop() - 1.5, 0) : gliderAt().add(new T.Vector3(0, 2.2, 0));
        say(`추 ${UNKNOWN_NAME[v.unknown]}의 질량은 ${massOf(v).toFixed(2)} kg입니다`, where); tipTime = 3;
      }
    });
    ctx.on('view', () => { moved = true; });
    let advWas = ctx.advanced;
    ctx.on('mode', () => {
      moved = true;
      if (ctx.classUse && V().unknown !== 'none') { set('unknown', 'none'); revealed = false; Object.assign(was, ctx.values); afterChange('unknown'); }   // (수업: no sealed weight)
      if (ctx.advanced !== advWas) {   // basic ↔ advanced in scene 2: the disc's radius and start become the glider's, or its own
        advWas = ctx.advanced;
        if (ctx.advanced && isShadow(V())) { set('radius', V().amp); set('phase', pulled() < 0 ? 180 : 0); }
        Object.assign(was, ctx.values);
        if (isShadow(V())) { restart(); return; }
      }
      Object.assign(was, ctx.values); if (osc.state !== 'run') toStart();
    });

    toStart();
    let framed = false, lastNow = performance.now();
    return {
      state: () => ({ ...osc, measured: measured() }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
        if (!framed) { framed = true; frame(); }
        if (stopSoon) { stopSoon = false; ctx.setPlaying(false); }
        if (tipTime > 0) { tipTime -= dt; if (tipTime <= 0) { L.tip.l.show(false); moved = true; } }
        if (cameraMoved()) moved = true;
        if (!moved) return false;
        moved = false; draw(); layOut(Object.values(L));
        return true;
      },
    };
  },
};
