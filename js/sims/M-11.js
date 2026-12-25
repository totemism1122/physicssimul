// M-11 The second law of thermodynamics (3D). Three scenes (the user's choice, 2026-12-10):
//
// Scene 1, the box with a partition (the plan's constraint; the textbook's question 4 on page 87, the ink of page 82):
// a sealed glass box, its walls let no heat through, a partition in the middle dragged up and down only. Inside, hard
// balls that bounce off each other and the walls without losing energy (one collision is reversible, figure II-31).
//   two gases — A (dark purple) on the left, B (white) on the right, the same mass and temperature: they mix;
//   one side empty — the gas spreads into the whole box;
//   gases at different temperatures — the partition is a thin metal plate that lets heat through: a ball that hits it
//   leaves at the plate's temperature (a thermal wall; the plate's energy changes by as much), so heat goes from the hot
//   gas to the cold one through the plate; pulled out, the gases mix.
// The balls move only while playing. "거꾸로 보기" plays the recording (from when the partition was first opened, or the
// play button first pressed for the metal plate) backwards, as a film: nothing in the model runs backwards.
//
// Scene 2, moving balls (the textbook's activity on page 83, the Ehrenfest urn): numbered balls in two baskets, a
// twenty-sided die (or, for other numbers of balls, a display showing a number at random) picks one, which goes to the
// other basket.
//
// Scene 3, the sum of dice (page 84, figures II-33 and II-34): a sealed box of dice with a display of their sum (the
// macroscopic state); the dice inside (the microscopic state) shown or hidden.

import { createStage, TAU, GOLD, INK, fix, comma, niceUp, heatRGB, axes, line, dot, ticks, fifths } from '../frame/stage.js';

const SCENES = { box: '칸막이 상자', urn: '공 옮기기', dice: '주사위 합' };
const FILLS = { two: '두 기체', vacuum: '한쪽은 진공', hot: '온도가 다른 기체' };
const isBox = (v) => v.scene === 'box';
const isUrn = (v) => v.scene === 'urn';
const isDice = (v) => v.scene === 'dice';
const fillOf = (v) => (FILLS[v.fill] ? v.fill : 'two');
const perSide = (v) => Number(fillOf(v) === 'hot' ? v.countHot : v.count) || 100;
const ballsOf = (v) => Number(v.balls) || 20;
const diceOf = (v) => Number(v.dice) || 2;

// ---------- scene 1: the gas (lengths of the scene; the balls' mass 1; kT in units of speed², θ) ----------
const HX = 2, HZ = 1, Y0 = 0.2, H = 2, TW = 0.05;      // the box inside: x ±2, z ±1, y from Y0 to Y0 + H; the partition's thickness
const T_ROOM = 300, T_HOT = 600, T_COLD = 150;          // K
const SIG = 1.4;                                        // each part of the velocity at 300 K: a ball crosses the box in about 2 s
const TH_ROOM = SIG * SIG;                              // θ = kT/m at 300 K
const K_OF = (th) => T_ROOM * th / TH_ROOM;             // θ → K
const PLATE_C = 35 * 1.5;                               // the metal plate's heat capacity: 35 balls' worth (Fable: a few balls' worth swings wildly)
const MAXN = 1000;
const REC_DT = 1 / 30;                                  // s of the model between frames of the recording
const REC_MAX = 720;                                    // frames kept (thinned to every other one beyond)
const MATE = { A: 0x5b3d82, B: 0xf4f1ea, gas: 0xd9d4c8 };
// big numbers, in logs (₁₀₀C₅₀ ≈ 10²⁹, (1/6)¹⁰⁰⁰⁰ ≈ 10⁻⁷⁷⁸²): ln n!, ln ₙCᵣ, and how they are written
const LNF = new Float64Array(MAXN + 1); for (let n = 1; n <= MAXN; n++) LNF[n] = LNF[n - 1] + Math.log(n);
const lnC = (n, r) => (r < 0 || r > n ? -Infinity : LNF[n] - LNF[r] - LNF[n - r]);
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', SUB = '₀₁₂₃₄₅₆₇₈₉';
const sup = (n) => String(n).replace('-', '⁻').replace(/\d/g, (d) => SUP[d]);
const sub = (n) => String(n).replace(/\d/g, (d) => SUB[d]);
const C = (n, r) => `${sub(n)}C${sub(r)}`;
// a number given by its natural log: whole below a billion, else "약 1.01 × 10²⁹" (or 10⁻⁷⁷⁸² for a small one)
function big(ln) {
  if (ln < Math.log(1e9) && ln > Math.log(1e-3)) return ln >= 0 ? comma(Math.round(Math.exp(ln))) : fix(Math.exp(ln), 3);
  const e = ln / Math.LN10; let k = Math.floor(e), m = 10 ** (e - k);
  if (m >= 9.995) { m = 1; k++; }
  return `약 ${fix(m, 2)} × 10${sup(k)}`;
}
// a chance 1/x given by ln x: "1/256" while x is under a billion, else "약 6.22 × 10⁻⁶¹"
const chance = (lnx) => (lnx < Math.log(1e9) ? `1/${comma(Math.round(Math.exp(lnx)))}` : big(-lnx));
const signed = (x) => `${x >= 0 ? '+' : '−'}${fix(Math.abs(x), 1)}`;
const LINE_A = '#b796e6', RED = '#e0705a', COOL = '#6fa8e8';

export default {
  premise: (v) => {
    if (isBox(v)) {
      const base = '입자는 실제 분자보다 훨씬 크고 적으며, 느리게 그렸습니다. 입자끼리, 그리고 상자 벽과는 탄성 충돌하며 중력은 무시합니다. 상자는 밀폐되어 있고 벽은 열을 통하지 않습니다';
      return fillOf(v) === 'hot' ? `${base}. 칸막이는 열이 통하는 얇은 금속판입니다. 판의 원자는 그리지 않았고, 입자가 판에 부딪히면 판과 에너지를 주고받는 것으로 계산했습니다` : base;
    }
    if (isUrn(v)) return ballsOf(v) === 20 ? '주사위의 각 면이 나올 확률은 같습니다' : '번호 표시창의 각 번호가 나올 확률은 같습니다';
    return diceOf(v) >= 1000 ? '주사위의 각 면이 나올 확률은 같습니다. 주사위가 많아 상자 속은 일부만 그렸습니다' : '주사위의 각 면이 나올 확률은 같습니다';
  },
  fixedViews: ['front', 'left', 'right', 'top'],
  camera: { target: [0, 1.3, 0], r: 8, theta: 0, phi: 1.25, rMax: 30 },
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'box', options: Object.entries(SCENES).map(([id, label]) => ({ id, label })) },
      { id: 'fill', label: '상자 속', kind: 'choice', value: 'two', when: isBox, options: Object.entries(FILLS).map(([id, label]) => ({ id, label })) },
      { id: 'count', label: '한쪽 입자 수', kind: 'choice', value: '100', when: (v) => isBox(v) && fillOf(v) !== 'hot',
        options: [['1'], ['2', true], ['4'], ['10'], ['50'], ['100'], ['200'], ['500', true]].map(([id, advanced]) => ({ id, label: `${id}개`, advanced })) },
      { id: 'countHot', label: '한쪽 입자 수', kind: 'choice', value: '100', when: (v) => isBox(v) && fillOf(v) === 'hot',
        options: ['50', '100', '200'].map((id) => ({ id, label: `${id}개` })) },
      { id: 'balls', label: '공의 수', kind: 'choice', value: '20', when: isUrn,
        options: [['4'], ['10'], ['20'], ['50', true], ['100', true]].map(([id, advanced]) => ({ id, label: `${id}개`, advanced })) },
      { id: 'urnRate', label: '던지는 빠르기', kind: 'choice', value: '1', when: isUrn, options: ['1', '5', '20'].map((id) => ({ id, label: `1초에 ${id}번` })) },
      { id: 'dice', label: '주사위 수', kind: 'choice', value: '2', when: isDice, options: ['2', '100', '1000', '10000'].map((id) => ({ id, label: `${comma(Number(id))}개` })) },
      { id: 'diceRate', label: '던지는 빠르기', kind: 'choice', value: '1', when: isDice, options: ['1', '10', '100'].map((id) => ({ id, label: `1초에 ${id}번` })) },
    ],
    graph: [
      { id: 'gLeft', label: '왼쪽의 입자 수–시간', kind: 'graph', picture: 'left', when: (v) => isBox(v) && fillOf(v) !== 'hot' },
      { id: 'gTemp', label: '온도–시간', kind: 'graph', picture: 'temp', when: (v) => isBox(v) && fillOf(v) === 'hot' },
      { id: 'gMicro', label: '미시 상태 수', kind: 'graph', picture: 'micro', advanced: true, when: (v) => isBox(v) && fillOf(v) !== 'hot' },
      { id: 'gEntropy', label: '엔트로피–시간', kind: 'graph', picture: 'entropy', advanced: true, when: (v) => isBox(v) && fillOf(v) !== 'hot' },
      { id: 'gRight', label: '오른쪽 바구니의 공 수', kind: 'graph', picture: 'right', when: isUrn },
      { id: 'gUrnMicro', label: '미시 상태 수', kind: 'graph', picture: 'urnMicro', advanced: true, when: isUrn },
      { id: 'gSum', label: '숫자 합이 나온 비율', kind: 'graph', picture: 'sums', when: isDice },
      { id: 'gPairs', label: '경우의 수 표', kind: 'graph', picture: 'pairs', tall: true, when: (v) => isDice(v) && diceOf(v) === 2 },
    ],
    time: [
      { id: 'reset', label: '처음으로', kind: 'action' },
      { id: 'slow', label: '느리게', kind: 'toggle', when: isBox },
      { id: 'reverse', label: '거꾸로 보기', kind: 'action', when: isBox },
    ],
    layers: [
      { id: 'hue', label: '속력을 색으로', kind: 'toggle', when: isBox },
      { id: 'follow', label: '한 입자 따라가기', kind: 'toggle', when: isBox },
      { id: 'inside', label: '상자 속 보기', kind: 'toggle', value: true, when: isDice },
      { id: 'theory', label: '경우의 수로 구한 비율', kind: 'toggle', when: isDice },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      { id: 'boxThink', label: '생각해 볼 것', kind: 'note', when: isBox,
        text: '① "한쪽은 진공"에서 입자 4개와 100개로 해 보세요. 칸막이를 빼고 기다리면 기체가 다시 한쪽에 모일까요?<br>② 거꾸로 보기에서 무엇이 어색한가요? 입자끼리의 충돌 하나만 보면 어떤가요?<br>③ 온도가 다른 기체: 충돌 하나하나는 어느 쪽으로도 에너지를 넘길 수 있습니다. 전체로는 열이 어느 쪽에서 어느 쪽으로 이동했나요? 입자가 적을 때와 많을 때 그래프의 흔들림은 어떻게 다른가요?<br>④ 칸막이를 빼기 전과 뺀 뒤, 어느 상태의 엔트로피가 더 클까요?<br>⑤ 두 기체는 물과 잉크의 모형입니다. 물에 떨어뜨린 잉크가 퍼지는 까닭을 설명해 보세요.<br>⑥ 깨진 컵이 스스로 붙지 않는 것, 마찰로 잃은 역학적 에너지가 돌아오지 않는 것, 진자가 언젠가 멈추는 것도 같은 까닭으로 설명할 수 있을까요?' },
      { id: 'boxDeep', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isBox,
        text: '① 입자가 어느 쪽에 있는지만 셀 때, 칸막이를 열기 전의 미시 상태 수 W와 엔트로피 S는 얼마인가요? 연 뒤에는 어떻게 되나요?<br>② 입자가 10개일 때와 100개일 때, 엔트로피–시간 그래프가 가장 큰 값 근처에서 흔들리는 정도를 가장 큰 값과 견주어 비교해 보세요.<br>③ 온도가 다른 기체: 왼쪽 기체의 엔트로피는 줄어드는데 전체 엔트로피가 느는 까닭은 무엇일까요?' },
      { id: 'urnThink', label: '생각해 볼 것', kind: 'note', when: isUrn,
        text: '① 공 하나를 옮기는 것은 가역 과정과 비가역 과정 중 어느 것일까요?<br>② 여러 번 옮긴 뒤 공의 개수는 어떻게 나누어져 있나요? 계속하면 처음 상태(모두 왼쪽)로 다시 돌아갈 수 있을까요? 공이 4개일 때와 20개일 때를 비교해 보세요.<br>③ 왼쪽 바구니의 공이 10²³개라면, 공이 담긴 모습이 변해 가는 과정은 가역 과정일까요, 비가역 과정일까요?<br>④ 모두 왼쪽인 상태와 반반인 상태 중 어느 쪽의 엔트로피가 클까요?<br>⑤ 공을 에너지 덩어리라고 생각하면, 열이 고온에서 저온으로만 이동하는 것을 어떻게 설명할 수 있을까요?' },
      { id: 'urnDeep', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isUrn,
        text: '① 흰 점(실제로 머문 비율)은 많이 던질수록 어디에 다가가나요?<br>② 공이 100개일 때, 반반인 상태의 미시 상태 수는 모두 왼쪽인 상태(1가지)의 몇 배인가요?' },
      { id: 'diceThink', label: '생각해 볼 것', kind: 'note', when: isDice,
        text: '① 주사위 2개: 각 숫자 합이 나오는 경우의 수는 몇 가지인지 세어 보세요(경우의 수 표).<br>② 두 주사위의 합으로 어떤 숫자가 나올 확률이 가장 높을까요?<br>③ 상자 속 보기를 끄면 표시 장치의 합만 보입니다. 합이 7일 때 상자 속 주사위가 어떤 조합인지 알 수 있나요?<br>④ 합이 5인 경우와 2인 경우 중 엔트로피가 큰 쪽은 어느 것일까요?<br>⑤ 주사위가 많을수록 숫자 합은 어디에 몰리나요? 10,000개의 합이 10,000이 될 수 있을까요?' },
      { id: 'diceDeep', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isDice,
        text: '① 주사위 100개의 합이 350 근처가 되는 조합의 수와, 모두 1이 나와 합이 100이 되는 조합의 수(1가지)를 비교해 보세요.<br>② 주사위 10,000개를 1초에 100번 던진다면, 모두 1이 나오기를 기다리는 데 대략 얼마나 걸릴까요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('열역학 제2법칙', 60, 96);
    g.font = '38px Georgia, serif';
    g.fillText('고립된 계의 엔트로피는 감소하지 않는다', 120, 210);
    g.fillText('엔트로피: 미시 상태의 수를 나타내는 척도', 120, 300);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;
    let moved = true;
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, squat, across, upward, labelOf, name, beside, pin, overPremise, layOut, along, hitOf, wideLook, screenBox, cameraMoved } = S;
    const dark = mat(0x2c2a28);
    const glassM = new T.MeshStandardMaterial({ color: 0xd6e8ef, transparent: true, opacity: 0.16, roughness: 0.1, depthWrite: false });
    const invisible = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
    const UPV = new T.Vector3(0, 1, 0);
    const fixedView = (...dirs) => ctx.view.kind === 'fixed' && dirs.includes(ctx.view.dir);
    const tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpC = new T.Color();
    // Φ(z), the share of a normal distribution below z (Abramowitz–Stegun 7.1.26, good to 1e-7)
    const phi = (z) => { const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x), e = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x); return z >= 0 ? 1 - e / 2 : e / 2; };
    const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * Math.random()); };
    let playingNow = false; ctx.on('play', (on) => { playingNow = on; });
    // a little moving picture (a die rolling, a ball flying) goes on with the screen's time, played or not
    const ease = (s) => (s < 0 ? 0 : s > 1 ? 1 : s * s * (3 - 2 * s));

    // ================= scene 1: the box with a partition =================
    const gas = (() => {
      const g = new T.Group(); world.add(g);
      // the stand, the inside's floor and back (a soft blue-grey, so that both the dark and the white balls show)
      add(g, kit.roundedBox(2 * HX + 0.5, Y0, 2 * HZ + 0.5, 0.04), dark, 0, Y0 / 2, 0);
      const backM = mat(0x8a99ae);
      add(g, box(2 * HX, 0.01, 2 * HZ), backM, 0, Y0 + 0.005, 0, false, false);   // (no shadows on it: hundreds of balls made it dark)
      add(g, box(2 * HX, H, 0.01), backM, 0, Y0 + H / 2, -HZ - 0.005, false);
      // the glass: front, two ends, the lid in two halves with a slot for the partition
      const pane = (w, h, d, x, y, z) => add(g, box(w, h, d), glassM, x, y, z, false, false);
      pane(2 * HX, H, 0.02, 0, Y0 + H / 2, HZ + 0.01);
      pane(0.02, H, 2 * HZ, -HX - 0.01, Y0 + H / 2, 0); pane(0.02, H, 2 * HZ, HX + 0.01, Y0 + H / 2, 0);
      const SLOT = TW + 0.04, half = HX - SLOT / 2;
      pane(half, 0.03, 2 * HZ, -(SLOT / 2 + half / 2), Y0 + H + 0.015, 0); pane(half, 0.03, 2 * HZ, SLOT / 2 + half / 2, Y0 + H + 0.015, 0);
      // the edges of the box (dark bars)
      const bar = (w, h, d, x, y, z) => add(g, box(w, h, d), dark, x, y, z);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bar(0.04, H + 0.04, 0.04, sx * (HX + 0.02), Y0 + H / 2, sz * (HZ + 0.02));
      for (const sz of [-1, 1]) bar(2 * HX + 0.08, 0.04, 0.04, 0, Y0 + H + 0.02, sz * (HZ + 0.02));
      for (const sx of [-1, 1]) bar(0.04, 0.04, 2 * HZ + 0.08, sx * (HX + 0.02), Y0 + H + 0.02, 0);
      for (const sx of [-1, 1]) bar(0.04, 0.04, 2 * HZ + 0.08, sx * SLOT / 2 + sx * 0.02, Y0 + H + 0.02, 0);
      // the partition: a plate the height of the box, a handle on top; slid up through the slot
      const plateWhite = mat(0xf2efe6), plateMetal = mat(0xb87d4b, { roughness: 0.45, metalness: 0.55 });
      const part = new T.Group(); g.add(part);
      const plate = add(part, box(TW, H, 2 * HZ - 0.02), plateWhite, 0, H / 2, 0);
      add(part, box(0.06, 0.12, 0.06), dark, 0, H + 0.06, -0.5); add(part, box(0.06, 0.12, 0.06), dark, 0, H + 0.06, 0.5);
      const grip = add(part, cyl(0.05, 0.05, 1.16, 16), mat(0x3a3f47), 0, H + 0.14, 0); grip.rotation.x = Math.PI / 2;
      const partGrab = add(part, box(0.5, H + 0.5, 2 * HZ), invisible, 0, H / 2 + 0.2, 0, false, false);

      // the balls (drawn as one instanced mesh)
      const balls = new T.InstancedMesh(new T.SphereGeometry(1, 16, 12), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }), MAXN);
      balls.count = 0; balls.frustumCulled = false; balls.castShadow = true; g.add(balls);
      // one ball followed: a gold ring that faces the camera, and its path
      const ringTex = kit.canvasTexture(128, 128, (c, w) => { c.strokeStyle = '#ffd77a'; c.lineWidth = 12; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 10, 0, TAU); c.stroke(); });
      const ring = new T.Sprite(new T.SpriteMaterial({ map: ringTex, depthTest: false, transparent: true })); ring.renderOrder = 9; g.add(ring);
      const TRAIL = 240, ringPos = new Float32Array(TRAIL * 3), trailPos = new Float32Array(TRAIL * 3);
      const trailGeo = new T.BufferGeometry(); trailGeo.setAttribute('position', new T.BufferAttribute(trailPos, 3));
      const trail = new T.Line(trailGeo, new T.LineBasicMaterial({ color: 0xe3a93b, transparent: true, opacity: 0.9 })); trail.frustumCulled = false; g.add(trail);
      let trailN = 0, trailAt = 0;

      const L = { list: labelOf(true, 0), part: labelOf(false, 0.08), left: labelOf(false, 0.1), right: labelOf(false, 0.1) };
      L.list.keep = true;

      // the state
      const px = new Float32Array(MAXN), py = new Float32Array(MAXN), pz = new Float32Array(MAXN);
      const vx = new Float32Array(MAXN), vy = new Float32Array(MAXN), vz = new Float32Array(MAXN);
      const kind = new Uint8Array(MAXN);   // 0: started on the left (gas A), 1: on the right (gas B)
      let N = 0, R = 0.065, fill = 'two', lift = 0, opened = false, openedAt = 0, plateE = 0, e0 = 1, clockT = 0;
      let rec = [], recEvery = REC_DT, recNext = 0, recOn = false, back = null;   // the recording; back: the film played backwards
      let hist = [], histNext = 0, sample = 0;
      let together = 0, apart = true;    // how often everything has gone back to where it started (after the partition was opened)
      const smooth = [0, 0, 0];          // the two gases' and the plate's temperatures, averaged over a short time (K)
      const vNow = () => ctx.values;
      const gate = () => Y0 + lift;      // the partition's lower edge: a ball whose middle is above it is stopped

      function place(i, x0, x1) {
        for (let tries = 0; tries < 400; tries++) {
          const x = x0 + Math.random() * (x1 - x0), y = Y0 + R + Math.random() * (H - 2 * R), z = -HZ + R + Math.random() * (2 * HZ - 2 * R);
          let ok = true;
          for (let j = 0; j < i && ok; j++) { const dx = px[j] - x, dy = py[j] - y, dz = pz[j] - z; if (dx * dx + dy * dy + dz * dz < 4.4 * R * R) ok = false; }
          if (ok || tries === 399) { px[i] = x; py[i] = y; pz[i] = z; return; }
        }
      }
      function toStart() {
        const v = vNow(); fill = fillOf(v); const n = perSide(v);
        N = fill === 'vacuum' ? n : 2 * n;
        R = N <= 20 ? 0.1 : N <= 400 ? 0.065 : 0.045;
        const L0 = -HX + R, L1 = -TW / 2 - R, R0 = TW / 2 + R, R1 = HX - R;
        for (let i = 0; i < N; i++) {
          const left = fill === 'vacuum' || i < n; kind[i] = left ? 0 : 1;
          place(i, left ? L0 : R0, left ? L1 : R1);
          const s = fill === 'hot' ? Math.sqrt(TH_ROOM * (left ? T_HOT : T_COLD) / T_ROOM) : SIG;
          vx[i] = s * gauss(); vy[i] = s * gauss(); vz[i] = s * gauss();
        }
        // each gas set to exactly its temperature (the speeds drawn at random, then all scaled by one factor): so the gases at
        // different temperatures settle at 375 K, not at what a few hundred random speeds happen to add up to
        for (const k of [0, 1]) {
          let sum = 0, c = 0; for (let i = 0; i < N; i++) if (kind[i] === k) { sum += vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]; c++; }
          if (!c || !sum) continue;
          const want = 3 * c * TH_ROOM * (fill === 'hot' ? (k ? T_COLD : T_HOT) : T_ROOM) / T_ROOM, f = Math.sqrt(want / sum);
          for (let i = 0; i < N; i++) if (kind[i] === k) { vx[i] *= f; vy[i] *= f; vz[i] *= f; }
        }
        if (n === 1 && fill === 'two') {
          // one ball of each: sent straight at each other along the box, a little off centre, low (a partition lifted a little lets them by);
          // mirror images of each other, they meet in the middle once it is open, however long they bounced before (figure II-31)
          px[0] = -1.4; py[0] = Y0 + 0.3 + 0.06; pz[0] = 0; vx[0] = 2.4; vy[0] = vz[0] = 0;
          px[1] = 1.4; py[1] = Y0 + 0.3 - 0.06; pz[1] = 0; vx[1] = -2.4; vy[1] = vz[1] = 0;
        }
        plateE = PLATE_C * TH_ROOM * ((T_HOT + T_COLD) / 2) / T_ROOM;
        e0 = energy();
        lift = 0; opened = false; openedAt = 0; clockT = 0; back = null;
        rec = []; recEvery = REC_DT; recNext = 0; recOn = false;
        hist = []; histNext = 0; together = 0; apart = true; trailN = trailAt = 0; note = '';
        const t = temps(); smooth[0] = t[0]; smooth[1] = t[1]; smooth[2] = K_OF(plateTheta());
        sampleNow();
        plate.material = fill === 'hot' ? plateMetal : plateWhite;
        ctx.seek(0); moved = true;
      }
      function energy() { let e = 0; for (let i = 0; i < N; i++) e += 0.5 * (vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]); return e + (fill === 'hot' ? plateE : 0); }
      // the mean temperature of the balls that started on each side (K)
      function temps() {
        const s = [0, 0], c = [0, 0];
        for (let i = 0; i < N; i++) { s[kind[i]] += vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]; c[kind[i]]++; }
        return [c[0] ? K_OF(s[0] / c[0] / 3) : 0, c[1] ? K_OF(s[1] / c[1] / 3) : 0];
      }
      function counts() {
        const c = { aL: 0, bL: 0, aR: 0, bR: 0 };
        for (let i = 0; i < N; i++) { const l = px[i] < 0; if (kind[i]) { if (l) c.bL++; else c.bR++; } else if (l) c.aL++; else c.aR++; }
        return c;
      }
      const plateTheta = () => plateE / PLATE_C;
      // the number of microstates of a macrostate (how many on the left): which of the balls are there. Two gases: A's
      // ways times B's; one side empty: the gas's. Before the partition is opened, every ball on its own side: W = 1
      const perGas = () => (fill === 'vacuum' ? N : N / 2);
      const lnW = (aL, bL) => (fill === 'vacuum' ? lnC(N, aL) : lnC(N / 2, aL) + lnC(N / 2, N / 2 - bL));

      // ---------- the motion ----------
      const head = new Int32Array(64 * 64 * 64), next = new Int32Array(MAXN), prevX = new Float32Array(MAXN);
      function collide(h) {
        const cell = 2 * R, nx = Math.ceil(2 * HX / cell), ny = Math.ceil(H / cell), nz = Math.ceil(2 * HZ / cell);
        const cOf = (x, y, z) => [Math.min(nx - 1, Math.max(0, Math.floor((x + HX) / cell))), Math.min(ny - 1, Math.max(0, Math.floor((y - Y0) / cell))), Math.min(nz - 1, Math.max(0, Math.floor((z + HZ) / cell)))];
        head.fill(-1, 0, nx * ny * nz);
        for (let i = 0; i < N; i++) { const [a, b, c] = cOf(px[i], py[i], pz[i]), k = (a * ny + b) * nz + c; next[i] = head[k]; head[k] = i; }
        const d2 = 4 * R * R;
        for (let i = 0; i < N; i++) {
          const [a, b, c] = cOf(px[i], py[i], pz[i]);
          for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) for (let dc = -1; dc <= 1; dc++) {
            const A = a + da, B = b + db, C = c + dc;
            if (A < 0 || B < 0 || C < 0 || A >= nx || B >= ny || C >= nz) continue;
            for (let j = head[(A * ny + B) * nz + C]; j >= 0; j = next[j]) {
              if (j <= i) continue;
              const dx = px[j] - px[i], dy = py[j] - py[i], dz = pz[j] - pz[i], r2 = dx * dx + dy * dy + dz * dz;
              if (r2 >= d2 || r2 < 1e-12) continue;
              // (not through the partition: two balls on either side of it do not touch)
              if ((px[i] < 0) !== (px[j] < 0) && Math.max(py[i], py[j]) > gate()) continue;
              const ex = vx[j] - vx[i], ey = vy[j] - vy[i], ez = vz[j] - vz[i], closing = dx * ex + dy * ey + dz * ez;
              if (closing < 0) {
                // approaching: both taken back to the moment they touched (found overlapping, a step late), the parts of
                // their velocities along the line between them exchanged there (equal masses, no energy lost), and both
                // brought forward again by as long — so the angle of the collision is the true one, not the overlap's
                const e2 = ex * ex + ey * ey + ez * ez, s = Math.min(h, (closing + Math.sqrt(closing * closing - e2 * (r2 - d2))) / e2);
                px[i] -= vx[i] * s; py[i] -= vy[i] * s; pz[i] -= vz[i] * s; px[j] -= vx[j] * s; py[j] -= vy[j] * s; pz[j] -= vz[j] * s;
                const cx = px[j] - px[i], cy = py[j] - py[i], cz = pz[j] - pz[i], c = Math.hypot(cx, cy, cz) || 1, ux = cx / c, uy = cy / c, uz = cz / c;
                const dv = ex * ux + ey * uy + ez * uz;
                if (dv < 0) { vx[i] += dv * ux; vy[i] += dv * uy; vz[i] += dv * uz; vx[j] -= dv * ux; vy[j] -= dv * uy; vz[j] -= dv * uz; }
                px[i] += vx[i] * s; py[i] += vy[i] * s; pz[i] += vz[i] * s; px[j] += vx[j] * s; py[j] += vy[j] * s; pz[j] += vz[j] * s;
              }
              const fx = px[j] - px[i], fy = py[j] - py[i], fz = pz[j] - pz[i], f = Math.hypot(fx, fy, fz);
              if (f < 2 * R && f > 1e-9) {   // (still overlapping, e.g. three at once: set apart without changing a speed)
                const push = (2 * R - f) / 2 / f;
                px[i] -= fx * push; py[i] -= fy * push; pz[i] -= fz * push; px[j] += fx * push; py[j] += fy * push; pz[j] += fz * push;
              }
            }
          }
        }
      }
      // a ball leaving the metal plate at the plate's temperature: across, as from a wall (∝ v e^(−v²/2θ)); along, as in the gas
      function thermal(i, side) {
        const s = Math.sqrt(plateTheta()), before = vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i];
        for (let k = 0; k < 8; k++) {
          const ax = s * Math.sqrt(-2 * Math.log(1 - Math.random())), ay = s * gauss(), az = s * gauss();
          const gain = 0.5 * (ax * ax + ay * ay + az * az - before);
          if (plateE - gain > 0) { vx[i] = side * ax; vy[i] = ay; vz[i] = az; plateE -= gain; return; }
        }
        vx[i] = side * Math.abs(vx[i]);   // (the plate has not enough: bounced as it came — never happens with 35 balls' worth)
      }
      function walls() {
        const top = gate(), half = TW / 2 + R, metal = fill === 'hot';
        for (let i = 0; i < N; i++) {
          if (px[i] < -HX + R) { px[i] = -HX + R; vx[i] = Math.abs(vx[i]); }
          if (px[i] > HX - R) { px[i] = HX - R; vx[i] = -Math.abs(vx[i]); }
          if (py[i] < Y0 + R) { py[i] = Y0 + R; vy[i] = Math.abs(vy[i]); }
          if (py[i] > Y0 + H - R) { py[i] = Y0 + H - R; vy[i] = -Math.abs(vy[i]); }
          if (pz[i] < -HZ + R) { pz[i] = -HZ + R; vz[i] = Math.abs(vz[i]); }
          if (pz[i] > HZ - R) { pz[i] = HZ - R; vz[i] = -Math.abs(vz[i]); }
          if (py[i] > top && Math.abs(px[i]) < half) {
            const side = prevX[i] < 0 || (prevX[i] === 0 && Math.random() < 0.5) ? -1 : 1;
            px[i] = side * half;
            if (vx[i] * side < 0) { if (metal) thermal(i, side); else vx[i] = -vx[i]; }
          }
        }
      }
      function step(dt) {
        let most = 0.5;
        for (let i = 0; i < N; i++) most = Math.max(most, Math.abs(vx[i]), Math.abs(vy[i]), Math.abs(vz[i]));
        const n = Math.min(40, Math.max(1, Math.ceil(dt * most / (0.4 * R)))), h = dt / n;
        for (let s = 0; s < n; s++) {
          for (let i = 0; i < N; i++) { prevX[i] = px[i]; px[i] += vx[i] * h; py[i] += vy[i] * h; pz[i] += vz[i] * h; }
          collide(h);
          walls();
        }
      }
      // the partition moved (by hand): lowered, it sets a ball in its way to the side its middle is on (no speed given)
      function setLift(to) {
        to = Math.min(H, Math.max(0, to));
        if (to < lift) {
          const half = TW / 2 + R;
          for (let i = 0; i < N; i++) if (py[i] > Y0 + to && Math.abs(px[i]) < half) px[i] = (px[i] < 0 || (px[i] === 0 && Math.random() < 0.5) ? -1 : 1) * (half + 1e-4);
        }
        lift = to;
        if (lift > 0.02 && !opened) { opened = true; openedAt = clockT; startRecording(); }
        moved = true;
      }
      function startRecording() { if (recOn) return; recOn = true; rec = []; recEvery = REC_DT; recNext = clockT; record(); }
      function record() {
        // (positions, and for the colours and temperatures of the film each ball's speed squared and the averaged temperatures)
        const f = new Float32Array(N * 3), v2 = new Float32Array(N);
        for (let i = 0; i < N; i++) { f[i * 3] = px[i]; f[i * 3 + 1] = py[i]; f[i * 3 + 2] = pz[i]; v2[i] = vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]; }
        rec.push({ t: clockT, lift, f, v2, sm: smooth.slice() });
        if (rec.length > REC_MAX) { rec = rec.filter((_, k) => k % 2 === 0 || k === rec.length - 1); recEvery *= 2; }
        recNext = clockT + recEvery;
      }
      function sampleNow() {
        const c = counts();
        hist.push(fill === 'hot' ? [clockT, smooth[0], smooth[1]] : fill === 'vacuum' ? [clockT, c.aL] : [clockT, c.aL, c.bL]);
        if (hist.length > 3000) hist = hist.filter((_, k) => k % 2 === 0);
        histNext = clockT + 0.1; sample++;
      }
      function advance(dt) {
        if (back) return;
        clockT += dt;
        if (fill === 'hot' && !recOn) startRecording();
        step(dt);
        const tp = temps(), k = 1 - Math.exp(-dt / 0.4);
        smooth[0] += (tp[0] - smooth[0]) * k; smooth[1] += (tp[1] - smooth[1]) * k; smooth[2] += (K_OF(plateTheta()) - smooth[2]) * k;
        if (recOn && clockT >= recNext) record();
        if (clockT >= histNext) sampleNow();
        // everything back where it started (gas A all on the left and B all on the right; or the gas all on the left)
        if (opened && fill !== 'hot') {
          const c = counts(), now = c.aR === 0 && c.bL === 0;
          if (now && !apart) together++;
          apart = now;
        }
        // the followed ball's path
        if (vNow().follow) { ringPos.set([px[0], py[0], pz[0]], (trailAt % TRAIL) * 3); trailAt++; trailN = Math.min(TRAIL, trailN + 1); }
        moved = true;
      }

      // ---------- the film played backwards ----------
      function reverse() {
        if (back) return;
        if (rec.length < 2) { note = fill === 'hot' ? '재생한 뒤에 거꾸로 볼 수 있습니다' : '칸막이를 연 뒤에 거꾸로 볼 수 있습니다'; moved = true; return; }
        ctx.setPlaying(false);
        record();   // (the last moment too)
        const dur = rec[rec.length - 1].t - rec[0].t;
        back = { k: rec.length - 1, at: rec[rec.length - 1].t, rate: Math.max(1, dur / 12),
          saved: { px: px.slice(0, N), py: py.slice(0, N), pz: pz.slice(0, N), lift, clockT } };
        moved = true;
      }
      function endReverse() {
        if (!back) return;
        const s = back.saved; px.set(s.px); py.set(s.py); pz.set(s.pz); lift = s.lift; clockT = s.clockT; back = null;
        ctx.seek(clockT); moved = true;
      }
      function tickBack(dt) {
        if (!back) return false;
        back.at -= dt * back.rate * (vNow().slow ? 0.25 : 1);
        while (back.k > 0 && rec[back.k - 1].t >= back.at) back.k--;
        if (back.at <= rec[0].t) { back.k = 0; back.at = rec[0].t; }
        const f = rec[back.k].f; for (let i = 0; i < N; i++) { px[i] = f[i * 3]; py[i] = f[i * 3 + 1]; pz[i] = f[i * 3 + 2]; }
        lift = rec[back.k].lift; ctx.seek(Math.max(0, back.at));
        if (back.k === 0) { back.done = (back.done || 0) + dt; if (back.done > 1.2) endReverse(); }
        return true;
      }
      let note = '';

      // ---------- graphs ----------
      // the moment the partition was opened (dashed), and while the film runs backwards, the moment shown (gold)
      function marks(gr, a, size, top) {
        if (opened) {
          line(gr, [[openedAt, 0], [openedAt, top]], a.px, a.py, 'rgba(243, 238, 223, 0.6)', 1.2, [size * 0.2, size * 0.2]);
          gr.fillStyle = INK; gr.textAlign = 'left'; gr.fillText('칸막이를 엶', a.px(openedAt) + size * 0.2, a.py(0) - size * 0.35);   // (low: the curves start high and come down)
        }
        if (back) line(gr, [[back.at, 0], [back.at, top]], a.px, a.py, GOLD, 2);
      }
      ctx.pictures.left = {
        key: () => `${sample}:${fill}:${N}:${back ? back.k : -1}`,
        paint(gr, w, h, size) {
          const most = Math.max(10, clockT), xMax = niceUp(most), top = fill === 'vacuum' ? N : N / 2;
          const a = axes(gr, w, h, size, { x0: 0, x1: xMax, y0: 0, y1: top, xTicks: ticks(0, xMax, fifths(xMax)), yTicks: top >= 4 ? [0, top / 2, top] : [0, top], xName: '시간 (s)', yName: fill === 'vacuum' ? '왼쪽의 입자 수 (개)' : '왼쪽에 있는 A(보라)의 수 (개)' });
          line(gr, [[0, top / 2], [xMax, top / 2]], a.px, a.py, 'rgba(243, 238, 223, 0.45)', 1.2, [size * 0.3, size * 0.3]);
          marks(gr, a, size, top);
          // (two gases: A's count only — B's on the left is nearly its mirror, and two lines crowd a small graph)
          line(gr, hist.map((p) => [p[0], p[1]]), a.px, a.py, fill === 'vacuum' ? GOLD : LINE_A, 2);
        },
      };
      // the microstates of each macrostate: a bar for each number n on the left, ₙC as a share of the largest; now, gold
      ctx.pictures.micro = {
        key: () => { const c = counts(); return `${fill}:${N}:${c.aL}`; },
        paint(gr, w, h, size) {
          const n = perGas(), mid = Math.floor(n / 2), top = lnC(n, mid), now = counts().aL;
          const a = axes(gr, w, h, size, { x0: -0.5, x1: n + 0.5, y0: 0, y1: 1.15, xTicks: n <= 4 ? Array.from({ length: n + 1 }, (_, k) => k) : [0, mid, n], yTicks: [0, 1],
            xName: fill === 'vacuum' ? '왼쪽의 입자 수 n' : '왼쪽에 있는 A의 수 n', yName: '미시 상태 수' });
          const bw = Math.max(1, (a.px(1) - a.px(0)) * 0.8);
          for (let k = 0; k <= n; k++) {
            const y = Math.exp(lnC(n, k) - top); if (y < 1e-4 && k !== now) continue;
            gr.fillStyle = k === now ? GOLD : 'rgba(111, 168, 232, 0.85)';
            const x = a.px(k) - bw / 2, yy = a.py(Math.max(y, 0.004)); gr.fillRect(x, yy, k === now ? Math.max(bw, 2) : bw, a.py(0) - yy);
          }
          gr.textAlign = 'right'; gr.fillStyle = INK; gr.fillText(fill === 'vacuum' ? `막대: ${sub(n)}Cₙ (가장 큰 것 = 1)` : `막대: A의 경우의 수 ${sub(n)}Cₙ`, w - size * 0.3, size * 0.75);   // (two gases: A's alone, not the W of the list)
          gr.fillStyle = GOLD; gr.fillText(`금색: 지금 (n = ${now})`, w - size * 0.3, size * 1.95);
        },
      };
      // S/k = ln W against time, from the counts already kept for the other graph; dashed: the largest it can be
      ctx.pictures.entropy = {
        key: () => `${sample}:${fill}:${N}:${back ? back.k : -1}`,
        paint(gr, w, h, size) {
          const n = perGas(), most = fill === 'vacuum' ? lnC(n, Math.floor(n / 2)) : 2 * lnC(n, Math.floor(n / 2));
          const room = 1 - 2.7 * size / (h - 4.4 * size);   // (the dashed line kept under the two lines of writing at the top)
          const xMax = niceUp(Math.max(10, clockT)), top = niceUp(Math.max(1, room > 0.3 ? most / room : most * 2));
          const a = axes(gr, w, h, size, { x0: 0, x1: xMax, y0: 0, y1: top, xTicks: ticks(0, xMax, fifths(xMax)), yTicks: ticks(0, top, fifths(top)), xName: '시간 (s)', yName: 'S/k' });
          line(gr, [[0, most], [xMax, most]], a.px, a.py, 'rgba(243, 238, 223, 0.6)', 1.2, [size * 0.3, size * 0.3]);
          marks(gr, a, size, top);
          line(gr, hist.map((p) => [p[0], fill === 'vacuum' ? lnC(N, p[1]) : lnC(n, p[1]) + lnC(n, n - p[2])]), a.px, a.py, GOLD, 2);
          gr.textAlign = 'right'; gr.fillStyle = INK;
          gr.fillText(`점선: 가장 큰 값 ${fix(most, 1)}`, w - size * 0.3, a.py(top) + size * 0.9);
          const tip = 'W가 10배가 될 때마다 S는 2.3k씩 늚';   // (left out where it would run over the numbers of the axis)
          if (gr.measureText(tip).width < w - size * 0.3 - a.left - size * 0.3) gr.fillText(tip, w - size * 0.3, a.py(top) + size * 2.0);
        },
      };
      ctx.pictures.temp = {
        key: () => `${sample}:${fill}:${N}:${back ? back.k : -1}`,
        paint(gr, w, h, size) {
          const xMax = niceUp(Math.max(10, clockT));
          const a = axes(gr, w, h, size, { x0: 0, x1: xMax, y0: 0, y1: 800, xTicks: ticks(0, xMax, fifths(xMax)), yTicks: [0, 200, 400, 600, 800], xName: '시간 (s)', yName: '온도 (K)' });
          marks(gr, a, size, 800);
          line(gr, hist.map((p) => [p[0], p[1]]), a.px, a.py, RED, 2);
          line(gr, hist.map((p) => [p[0], p[2]]), a.px, a.py, COOL, 2, [size * 0.5, size * 0.25]);
          // (the names in the top right corner, above 600 K, where no line goes but at the very start; once the gases mix, by where they started)
          gr.textAlign = 'right'; gr.fillStyle = RED; gr.fillText(opened ? '처음 왼쪽 (실선)' : '왼쪽 기체 (실선)', a.px(xMax) - size * 0.2, a.py(800) + size * 0.9);
          gr.fillStyle = COOL; gr.fillText(opened ? '처음 오른쪽 (점선)' : '오른쪽 기체 (점선)', a.px(xMax) - size * 0.2, a.py(800) + size * 2.0);
        },
      };

      // ---------- drawing ----------
      function draw() {
        const v = vNow(), hue = !!v.hue, fv2 = back ? rec[back.k].v2 : null;
        part.position.y = Y0 + lift;
        balls.count = N;
        for (let i = 0; i < N; i++) {
          tmpM.makeScale(R, R, R).setPosition(px[i], py[i], pz[i]); balls.setMatrixAt(i, tmpM);
          if (hue) { const sp = (back ? fv2[i] : vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]) / 3; tmpC.setRGB(...heatRGB(K_OF(sp) / 1000)); }
          else tmpC.setHex(fill === 'hot' ? MATE.gas : kind[i] ? MATE.B : MATE.A);
          balls.setColorAt(i, tmpC);
        }
        balls.instanceMatrix.needsUpdate = true; if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
        // the followed ball
        const fol = !!v.follow && N > 0; ring.visible = fol; trail.visible = fol && !back;   // (the path is of the film forwards: not shown backwards)
        if (fol) {
          ring.position.set(px[0], py[0], pz[0]); ring.scale.setScalar(R * 3.2);
          // (the ring buffer unrolled into the line: oldest first)
          const n = trailN, start = n < TRAIL ? 0 : trailAt % TRAIL;
          for (let k = 0; k < n; k++) { const j = ((start + k) % TRAIL) * 3; trailPos[k * 3] = ringPos[j]; trailPos[k * 3 + 1] = ringPos[j + 1]; trailPos[k * 3 + 2] = ringPos[j + 2]; }
          trailGeo.attributes.position.needsUpdate = true; trailGeo.setDrawRange(0, n);
        }
        // names
        const metal = fill === 'hot';
        const hint = fixedView('top') ? '' : lift < 0.02 ? ' (끌어 올려 열기)' : '';
        name(L.part, true, new T.Vector3(0, Y0 + lift + H + 0.25, 0), (metal ? '열이 통하는 금속판 칸막이' : '칸막이') + hint);
        const tp = back ? rec[back.k].sm : smooth;   // (backwards: the film's)
        if (fill === 'two') {
          name(L.left, true, new T.Vector3(-HX + 0.3, Y0 + H + 0.12, 0), '기체 A (보라)'); name(L.right, true, new T.Vector3(HX - 0.3, Y0 + H + 0.12, 0), '기체 B (흰색)');
        } else if (fill === 'vacuum') {
          name(L.left, true, new T.Vector3(-HX + 0.3, Y0 + H + 0.12, 0), '기체'); name(L.right, !opened, new T.Vector3(HX - 0.3, Y0 + H + 0.12, 0), '진공');
        } else {
          name(L.left, !opened, new T.Vector3(-HX + 0.3, Y0 + H + 0.12, 0), `왼쪽 기체 ${comma(tp[0])} K`); name(L.right, !opened, new T.Vector3(HX - 0.3, Y0 + H + 0.12, 0), `오른쪽 기체 ${comma(tp[1])} K`);
        }
        // the list of values
        const c = counts(), lines = [];
        if (back) {
          const r = back.rate * (v.slow ? 0.25 : 1);   // (as fast as the film is shown, "느리게" too)
          lines.push(`<b>◀ 녹화한 영상을 거꾸로 돌린 것입니다</b>${r > 1.01 ? ` (${fix(r, 1)}배 빠르게)` : r < 0.99 ? ` (${fix(1 / r, 1)}배 느리게)` : ''}`, '(실제로 일어난 일이 아님)');
        }
        if (fill === 'two') {
          lines.push(`왼쪽: A <b>${c.aL}</b>개, B <b>${c.bL}</b>개`, `오른쪽: A <b>${c.aR}</b>개, B <b>${c.bR}</b>개`);
          if (opened) lines.push(`A가 모두 왼쪽, B가 모두 오른쪽으로 돌아온 횟수: <b>${together}</b>번`);
        } else if (fill === 'vacuum') {
          lines.push(`왼쪽 <b>${c.aL}</b>개, 오른쪽 <b>${c.aR}</b>개`);
          if (opened) lines.push(`모두 왼쪽에 다시 모인 횟수: <b>${together}</b>번`);
        } else {
          lines.push(opened ? '처음 왼쪽·오른쪽에 있던 입자의 평균 온도' : '왼쪽 기체와 오른쪽 기체의 온도', `<b>${comma(tp[0])} K</b>, <b>${comma(tp[1])} K</b>`);
          lines.push(`전체 에너지(금속판 포함): 처음의 <b>${fix(energy() / e0 * 100, 1)} %</b>`);
        }
        if (fill !== 'hot' && N > 0) lines.push(`전체 에너지: 처음의 <b>${fix(energy() / e0 * 100, 1)} %</b>`);
        if (ctx.advanced && fill !== 'hot' && N > 0) {
          const w = lnW(c.aL, c.bL);
          const ws = [`미시 상태 수 W = <b>${big(w)}</b>`, `엔트로피 S = k ln W = <b>${fix(w, 1)}</b> k`];
          lines.push(...(tall() ? ws : [ws.join(', ')]),   // (one line on a low screen, which has little room; two on a narrow one)
            `${fill === 'vacuum' ? '모두 왼쪽에 있을' : '모두 처음 쪽에 있을'} 확률 (1/2)${sup(N)}: <b>${chance(N * Math.LN2)}</b>`);
        }
        if (ctx.advanced && fill === 'hot' && !opened) {
          // ΔS = (3/2)Nk ln(T/T₀) for each gas (its volume unchanged); the plate's, C ln(T/T₀) with its heat capacity C = 52.5k
          const n = N / 2, dl = 1.5 * n * Math.log(tp[0] / T_HOT), dr = 1.5 * n * Math.log(tp[1] / T_COLD), dp = PLATE_C * Math.log(tp[2] / ((T_HOT + T_COLD) / 2));
          lines.push('엔트로피 변화 ΔS = (3/2)Nk ln(T/T₀)', `왼쪽 기체 <b>${signed(dl)}</b> k, 오른쪽 기체 <b>${signed(dr)}</b> k`,
            `금속판 <b>${signed(dp)}</b> k, 모두 합하면 <b>${signed(dl + dr + dp)}</b> k`);
        }
        // (once open, the gases mix and each one's volume doubles: the formula no longer gives the change — said, not just gone)
        if (ctx.advanced && fill === 'hot' && opened) lines.push('칸막이를 열면 기체가 섞여 엔트로피 변화를', 'ΔS = (3/2)Nk ln(T/T₀)로는 구할 수 없습니다');
        if (note) lines.push(note);
        name(L.list, !!v.numbers, new T.Vector3(0, 0, 1.2), lines.join('<br>'));
        L.list.wantShift = undefined;
        if (v.numbers) { if (tall()) overPremise(L.list, 8, new T.Vector3(0, 1, 0)); else pin(L.list, 16, 10, new T.Vector3(0, 1, 0)); }
      }
      return {
        g, labels: Object.values(L), toStart, advance, draw, reverse, tickBack, endReverse,
        moving: () => playingNow || !!back,
        played() { note = ''; endReverse(); },
        newTrail() { trailN = trailAt = 0; moved = true; },   // (following turned on again: a new path, not a line from where it stopped)
        handles: () => [partGrab],
        grip: () => ({ kind: 'part' }),
        drag(grip, ray) {
          if (back) endReverse();
          const s = along(ray, new T.Vector3(0, Y0, 0), UPV); if (s === null) return;
          if (grip.off === undefined) grip.off = (along(grip.ray0, new T.Vector3(0, Y0, 0), UPV) ?? s) - lift;
          const shut = !opened; setLift(s - grip.off); note = '';
          if (shut && opened) ctx.setPlaying(true);   // (only as it is first opened: stopped and closing it again, it stays stopped)
        },
        drop() { moved = true; },
        frame() {
          if (tall()) { const r = Math.max(6, 2.45 / across(), 2.4 / upward()); view.look({ target: [0, 1.3 - 0.2 * r * upward(), 0], r, theta: 0, phi: 1.3 }); return; }
          wideLook(1.25, Math.max(squat() ? 5.5 : 6.8, 2.75 / across(), 1.45 / upward()), 1.28);   // (a phone held sideways: nearer, its band is narrow)
        },
        state: () => ({ N, R, fill, lift, opened, clockT, together, temps: temps(), smooth: [...smooth], plateK: K_OF(plateTheta()), energy: energy() / e0, rec: rec.length, recEvery, back: back && { k: back.k, rate: back.rate }, counts: counts(), two: N > 2 ? null : [0, 1].map((i) => [px[i], py[i], pz[i], vx[i], vy[i], vz[i]].map((u) => +u.toFixed(3))) }),
      };
    })();

    // ================= scene 2: moving balls between two baskets =================
    const urn = (() => {
      const g = new T.Group(); world.add(g);
      const BX = 1.6, RB0 = 0.62, RB1 = 0.82, HB = 1.15;   // the baskets: at x ±BX, radius at the bottom and the top, height
      const wire = mat(0xb9bec4, { roughness: 0.45, metalness: 0.5 });
      for (const sx of [-1, 1]) {
        const b = new T.Group(); g.add(b); b.position.x = sx * BX;
        add(b, cyl(RB0, RB0, 0.03, 40), mat(0xc9cdd2, { roughness: 0.6, metalness: 0.3 }), 0, 0.015, 0);
        for (let k = 0; k < 36; k++) {
          const a = k / 36 * TAU, x0 = RB0 * Math.cos(a), z0 = RB0 * Math.sin(a), x1 = RB1 * Math.cos(a), z1 = RB1 * Math.sin(a);
          const rod = add(b, cyl(0.008, 0.008, 1, 6), wire, 0, 0, 0, false);
          const p = new T.Vector3(x0, 0, z0), q = new T.Vector3(x1, HB, z1), d = q.clone().sub(p);
          rod.position.copy(p).addScaledVector(d, 0.5); rod.scale.y = d.length(); rod.quaternion.setFromUnitVectors(UPV, d.normalize());
        }
        for (const [r, y] of [[RB1, HB], [(RB0 + RB1) / 2, HB / 2], [RB0, 0.03]]) { const t = add(b, new T.TorusGeometry(r, 0.016, 8, 48), wire, 0, y, 0); t.rotation.x = Math.PI / 2; }
      }
      // the twenty-sided die (20 balls): each face numbered, opposite faces adding to 21
      const DIE_AT = new T.Vector3(0, 0.3, 1.0);
      const dieGeo = new T.IcosahedronGeometry(0.28, 0).toNonIndexed();
      const faces = [];
      {
        const pos = dieGeo.attributes.position, uv = new Float32Array(pos.count * 2);
        for (let f = 0; f < 20; f++) {
          const a = new T.Vector3().fromBufferAttribute(pos, f * 3), b = new T.Vector3().fromBufferAttribute(pos, f * 3 + 1), c = new T.Vector3().fromBufferAttribute(pos, f * 3 + 2);
          const mid = a.clone().add(b).add(c).divideScalar(3), nrm = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
          faces.push({ mid, nrm, v: [a, b, c], num: 0 });
        }
        let next = 1;
        for (const f of faces) {
          if (f.num) continue;
          const opp = faces.find((o) => !o.num && o !== f && o.nrm.dot(f.nrm) < -0.99);
          f.num = next; if (opp) opp.num = 21 - next; next++;
        }
        faces.forEach((f, k) => {
          const col = k % 5, row = Math.floor(k / 5), cx = (col + 0.5) / 5, cy = 1 - (row + 0.5) / 4;
          const e1 = f.v[0].clone().sub(f.mid).normalize(), e2 = f.nrm.clone().cross(e1), s = 0.085 / f.v[0].distanceTo(f.mid);
          f.v.forEach((p, j) => { const d = p.clone().sub(f.mid); uv[(k * 3 + j) * 2] = cx + d.dot(e2) * s * -1; uv[(k * 3 + j) * 2 + 1] = cy + d.dot(e1) * s * 1.25; });
          f.cell = [cx, cy];
        });
        dieGeo.setAttribute('uv', new T.BufferAttribute(uv, 2));
      }
      const dieTex = kit.canvasTexture(640, 512, (c, w, h) => {
        c.fillStyle = '#2f5fa8'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 46px Georgia, serif';
        for (const f of faces) { const x = f.cell[0] * w, y = (1 - f.cell[1]) * h; c.fillText(String(f.num), x, y + 4); if (f.num === 6 || f.num === 9) c.fillRect(x - 12, y + 26, 24, 4); }
      });
      const die = new T.Mesh(dieGeo, new T.MeshStandardMaterial({ map: dieTex, roughness: 0.35, metalness: 0.1, flatShading: true }));
      die.castShadow = true; g.add(die);
      const tray = add(g, cyl(0.5, 0.55, 0.06, 32), mat(0x3a3f47), DIE_AT.x, 0.03, DIE_AT.z);
      const dieGrab = add(g, new T.SphereGeometry(0.5, 12, 8), invisible, DIE_AT.x, DIE_AT.y, DIE_AT.z, false, false);
      const faceUp = (num, yaw) => { const f = faces.find((o) => o.num === num); return new T.Quaternion().setFromAxisAngle(UPV, yaw).multiply(new T.Quaternion().setFromUnitVectors(f.nrm, UPV)); };
      // the number display (any other number of balls)
      const disp = screenBox(g, 0.9, 0.55, 0, 0.45, 1.0);
      const dispGrab = add(disp, box(1.1, 0.75, 0.3), invisible, 0, 0, 0, false, false);

      // the balls: coloured, a number on a little card that faces the camera
      const ballGeo = new T.SphereGeometry(1, 20, 14), BALL_COLORS = [0xc0392b, 0xe67e22, 0xd4ac0d, 0x27ae60, 0x2e86c1, 0x7d3c98, 0x17a589, 0xa04000, 0x5d6d7e, 0x884ea0];
      const numTex = new Map();
      const texOf = (n) => {
        if (!numTex.has(n)) numTex.set(n, kit.canvasTexture(64, 64, (c, w) => {
          c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${n >= 100 ? 26 : 34}px Georgia, serif`;
          c.lineWidth = 6; c.strokeStyle = 'rgba(20, 20, 20, 0.85)'; c.strokeText(String(n), w / 2, w / 2 + 2); c.fillStyle = '#ffffff'; c.fillText(String(n), w / 2, w / 2 + 2);
        }));
        return numTex.get(n);
      };
      const ballObjs = [];
      for (let k = 0; k < 100; k++) {
        const m = new T.Mesh(ballGeo, mat(BALL_COLORS[k % BALL_COLORS.length], { roughness: 0.4 })); m.castShadow = true; g.add(m);
        const s = new T.Sprite(new T.SpriteMaterial({ map: texOf(k + 1), transparent: true })); m.add(s); s.scale.setScalar(1.5);   // (hidden behind the balls in front: set on the near side in draw)
        ballObjs.push(m);
      }
      const L = { list: labelOf(true, 0), die: labelOf(false, 0.08), left: labelOf(false, 0.1), right: labelOf(false, 0.1) };
      L.list.keep = true;

      // the state
      let N = 20, br = 0.11, sides = [[], []], where = [], at = [], throws = 0, home = 0, rate = 1, last = 0, visits = new Float64Array(101);   // visits: throws that ended with n balls on the right
      let job = null, single = false, clockT = 0, nextAt = 0, picked = 0, shown = '';
      let hist = [[0, 0]];
      let slots = [];
      const vNow = () => ctx.values;
      function makeSlots() {
        slots = [];
        const room = RB0 - br - 0.02, step = 2.08 * br;
        for (let layer = 0; slots.length < 110; layer++) {
          const y = br + 0.03 + layer * 1.75 * br, off = layer % 2 ? step / 2 : 0, ring = [];
          for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
            const x = i * step + off + (j % 2 ? step / 2 : 0), z = j * step * 0.87 + off * 0.5;
            if (Math.hypot(x, z) <= room + layer * 0.02) ring.push([x, z]);
          }
          ring.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
          for (const [x, z] of ring) slots.push(new T.Vector3(x, y, z));
        }
      }
      const slotOf = (side, k) => slots[k].clone().add(new T.Vector3((side ? 1 : -1) * BX, 0, 0));
      function toStart() {
        const v = vNow(); N = ballsOf(v); rate = Number(v.urnRate) || 1;
        br = N <= 10 ? 0.13 : N <= 20 ? 0.11 : N <= 50 ? 0.085 : 0.065;
        makeSlots();
        sides = [[], []]; where = []; at = [];
        for (let k = 0; k < N; k++) { sides[0].push(k); where[k] = 0; at[k] = slotOf(0, k); }
        throws = 0; home = 0; job = null; single = false; clockT = 0; nextAt = 0; last = 0; hist = [[0, 0]]; visits = new Float64Array(N + 1);
        die.position.copy(DIE_AT); die.quaternion.copy(faceUp(20, 0.3)); picked = 0; shown = '';
        ctx.seek(0); moved = true;
      }
      // the speed changed: the throws so far kept (a throw on its way finished at once)
      function setRate() {
        rate = Number(vNow().urnRate) || 1;
        if (job) { die.position.copy(DIE_AT); die.quaternion.copy(job.q1); shown = String(job.num); land(job.k); job = null; if (single) { single = false; ctx.setPlaying(false); } }
        nextAt = clockT; moved = true;
      }
      // one throw: a number at random, and that ball to the other basket (back to the first, if it was moved before)
      function pick() { picked = 1 + Math.floor(Math.random() * N); return picked; }
      function land(k) {
        const from = where[k], to = 1 - from;
        sides[from].splice(sides[from].indexOf(k), 1); sides[to].push(k); where[k] = to;
        throws++; last = k;
        if (sides[1].length === 0) home++;
        visits[sides[1].length]++;
        hist.push([throws, sides[1].length]); if (hist.length > 4000) hist = hist.filter((_, j) => j % 2 === 0 || j === hist.length - 1);
      }
      function startThrow() {
        const num = pick(), k = num - 1;
        if (rate >= 20) { land(k); if (N === 20) die.quaternion.copy(faceUp(num, Math.random() * TAU)); return; }
        const roll = rate === 1 ? 0.45 : 0, fly = rate === 1 ? 0.45 : 0.14;
        job = { k, num, t: 0, roll, fly, spin: new T.Vector3(gauss(), gauss(), gauss()).normalize(), q0: die.quaternion.clone(), q1: faceUp(num, Math.random() * TAU), from: at[k].clone() };
        if (!roll && N === 20) die.quaternion.copy(job.q1);
      }
      function advance(dt) {
        clockT += dt;
        if (rate >= 20) { while (nextAt <= clockT) { startThrow(); nextAt += 1 / rate; if (single) break; } if (single) { single = false; nextAt = clockT; ctx.setPlaying(false); } }   // (one press, one throw, however long the frame)
        else if (!job && clockT >= nextAt) { startThrow(); nextAt = clockT + 1 / rate; }
        moved = true;
      }
      // the little pictures: the die rolling, the ball flying, the others settling (the screen's time, played or not)
      function animate(dt) {
        let busy = false;
        if (job) {
          busy = true; job.t += dt;
          if (job.t < job.roll) {
            const s = job.t / job.roll;
            die.position.set(DIE_AT.x + Math.sin(s * 9) * 0.06, DIE_AT.y + Math.abs(Math.sin(s * Math.PI * 2)) * 0.25, DIE_AT.z);
            die.quaternion.multiply(tmpQ.setFromAxisAngle(job.spin, dt * 18 * (1 - s)));
            if (N !== 20) shown = String(1 + Math.floor(Math.random() * N));
          } else {
            if (!job.settled) { job.settled = true; die.position.copy(DIE_AT); die.quaternion.copy(job.q1); shown = String(job.num); const from = where[job.k]; job.to = slotOf(1 - from, sides[1 - from].length); }
            const s = (job.t - job.roll) / job.fly, e = ease(s), p = job.from.clone().lerp(job.to, e);
            p.y += Math.sin(Math.min(1, s) * Math.PI) * (0.9 + HB * 0.4);
            at[job.k].copy(p);
            if (s >= 1) { land(job.k); job = null; if (single) { single = false; ctx.setPlaying(false); } }
          }
          moved = true;
        }
        if (!job || job.t >= job.roll) shown = picked ? String(picked) : shown;
        // the balls not in flight go to their places
        for (const side of [0, 1]) sides[side].forEach((k, j) => {
          if (job && job.k === k && job.t >= job.roll) return;
          const goal = slotOf(side, j); if (at[k].distanceToSquared(goal) > 1e-6) { at[k].lerp(goal, Math.min(1, dt * 10)); busy = true; moved = true; }
        });
        return busy;
      }
      // the share of the microstates in each macrostate (ₙC / 2ᴺ, bars), and the share of the throws that ended there (dots)
      ctx.pictures.urnMicro = {
        key: () => `${throws}:${N}`,
        paint(gr, w, h, size) {
          const p = Array.from({ length: N + 1 }, (_, n) => Math.exp(lnC(N, n) - N * Math.LN2)), seen = Array.from(visits.subarray(0, N + 1), (c) => (throws ? c / throws : 0));
          const top = Math.ceil(Math.max(...p, ...seen) * 1.3 / 0.05) * 0.05, now = sides[1].length;   // (in steps of 0.05: niceUp would leave half of it empty)
          const a = axes(gr, w, h, size, { x0: -0.5, x1: N + 0.5, y0: 0, y1: top, xTicks: N <= 10 ? Array.from({ length: N + 1 }, (_, k) => k) : [0, N / 2, N], yTicks: [0, top],
            fy: (y) => fix(y, 2), xName: '오른쪽 바구니의 공 수 n', yName: '비율', read: { x: '(개)' } });
          const bw = Math.max(1, (a.px(1) - a.px(0)) * 0.8);
          for (let n = 0; n <= N; n++) { gr.fillStyle = n === now ? GOLD : 'rgba(111, 168, 232, 0.85)'; const y = a.py(p[n]); gr.fillRect(a.px(n) - bw / 2, y, n === now ? Math.max(bw, 2) : bw, a.py(0) - y); }
          for (let n = 0; n <= N; n++) if (seen[n]) dot(gr, a.px(n), a.py(seen[n]), Math.max(1.5, Math.min(size * 0.25, bw * 0.45)), '#f3eedf');
          gr.textAlign = 'right'; gr.fillStyle = INK; gr.fillText(`막대: ${sub(N)}Cₙ ÷ 2${sup(N)}`, w - size * 0.3, size * 0.75);
          gr.fillText('흰 점: 실제로 머문 비율', w - size * 0.3, size * 1.95);
        },
      };
      ctx.pictures.right = {
        key: () => `${throws}:${N}`,
        paint(gr, w, h, size) {
          const xMax = niceUp(Math.max(20, throws));
          const a = axes(gr, w, h, size, { x0: 0, x1: xMax, y0: 0, y1: N, xTicks: ticks(0, xMax, fifths(xMax)), yTicks: [0, N / 2, N], xName: '던진 횟수 (번)', yName: '오른쪽 바구니의 공 수 (개)' });
          line(gr, [[0, N / 2], [xMax, N / 2]], a.px, a.py, 'rgba(243, 238, 223, 0.45)', 1.2, [size * 0.3, size * 0.3]);
          line(gr, hist.map(([x, y]) => [x, y]), a.px, a.py, GOLD, 1.8);
          if (throws) dot(gr, a.px(throws), a.py(sides[1].length), size * 0.3, GOLD);
        },
      };
      function draw() {
        const v = vNow();
        // (each number on the side of its ball that faces the camera, so the balls in front hide those behind)
        const eye = view.camera.position;
        ballObjs.forEach((m, k) => { m.visible = k < N; if (k < N) { m.position.copy(at[k]); m.scale.setScalar(br); m.children[0].position.copy(eye).sub(at[k]).normalize().multiplyScalar(1.02); } });
        const d20 = N === 20; die.visible = tray.visible = d20; dieGrab.visible = d20; disp.visible = !d20;
        if (!d20) disp.userData.write('번호', shown || '—');
        const hint = playingNow ? '' : ' (눌러서 한 번 던지기)';
        name(L.die, true, d20 ? DIE_AT.clone().add(new T.Vector3(0, 0.4, 0)) : new T.Vector3(0, 0.95, 1.0), (d20 ? `정20면체 주사위${picked && !(job && job.t < job.roll) ? `: <b>${picked}</b>` : ''}` : '번호 표시창') + hint);
        name(L.left, true, new T.Vector3(-BX, HB + 0.25, 0), `왼쪽 바구니 ${sides[0].length}개`);
        name(L.right, true, new T.Vector3(BX, HB + 0.25, 0), `오른쪽 바구니 ${sides[1].length}개`);
        const lines = [`던진 횟수 <b>${comma(throws)}</b>번${throws && last >= 0 ? `, 방금 옮긴 공 <b>${last + 1}</b>번` : ''}`,
          `왼쪽 <b>${sides[0].length}</b>개, 오른쪽 <b>${sides[1].length}</b>개`,
          `모두 왼쪽으로 돌아온 횟수: <b>${home}</b>번`];
        if (ctx.advanced) {
          const r = sides[1].length;
          lines.push(`지금 상태의 미시 상태 수: ${C(N, r)} = <b>${big(lnC(N, r))}</b>가지`, `모두 왼쪽: <b>1</b>가지, 반반: ${C(N, N / 2)} = <b>${big(lnC(N, N / 2))}</b>가지`);
        }
        name(L.list, !!v.numbers, new T.Vector3(0, 0, 1.4), lines.join('<br>'));
        L.list.wantShift = undefined;
        if (v.numbers) { if (tall()) overPremise(L.list, 8, new T.Vector3(0, 1, 0)); else pin(L.list, 16, 10, new T.Vector3(0, 1, 0)); }
      }
      return {
        g, labels: Object.values(L), toStart, advance, draw, animate, setRate,
        moving: () => playingNow || !!job,
        played() {},
        handles: () => [dieGrab, dispGrab],
        grip: () => ({ kind: 'die' }),
        drag() {},
        drop() { if (!playingNow && !job) { single = true; nextAt = clockT; ctx.setPlaying(true); } },
        frame() {
          if (tall()) { const r = Math.max(6, 2.6 / across(), 2.2 / upward()); view.look({ target: [0, 0.9 - 0.2 * r * upward(), 0.3], r, theta: 0, phi: 1.2 }); return; }
          wideLook(0.6, Math.max(squat() ? 4.8 : 6.5, 2.8 / across(), 1.35 / upward()), 1.15);
        },
        state: () => ({ N, throws, left: sides[0].length, right: sides[1].length, home, picked, job: !!job }),
      };
    })();

    // ================= scene 3: the sum of dice in a sealed box =================
    const dice = (() => {
      const g = new T.Group(); world.add(g);
      const BW = 2.6, BH = 1.2, BD = 1.7, WALL = 0.05;   // the box (outside)
      const boxG = new T.Group(); g.add(boxG);
      const blue = new T.MeshStandardMaterial({ color: 0x4f86c0, roughness: 0.6, transparent: true, opacity: 1 });
      add(boxG, box(BW, WALL, BD), mat(0x3d6a9a), 0, WALL / 2, 0);
      add(boxG, box(BW - 0.1, 0.005, BD - 0.1), mat(0xdfe6ee), 0, WALL + 0.003, 0, false);
      for (const [w, h, d, x, y, z] of [[BW, BH, WALL, 0, BH / 2, BD / 2 - WALL / 2], [BW, BH, WALL, 0, BH / 2, -BD / 2 + WALL / 2], [WALL, BH, BD, BW / 2 - WALL / 2, BH / 2, 0], [WALL, BH, BD, -BW / 2 + WALL / 2, BH / 2, 0], [BW, WALL, BD, 0, BH - WALL / 2, 0]]) add(boxG, box(w, h, d), blue, x, y, z, false, false);
      const boxGrab = add(boxG, box(BW, BH, BD), invisible, 0, BH / 2, 0, false, false);
      const disp = screenBox(g, 1.1, 0.55, 0, BH + 0.4, 0.2);
      add(g, box(0.06, 0.12, 0.06), dark, -0.35, BH + 0.06, 0.2); add(g, box(0.06, 0.12, 0.06), dark, 0.35, BH + 0.06, 0.2);
      // the dice: pips drawn on six faces (+x 3, −x 4, +y 1, −y 6, +z 2, −z 5: opposite faces add to 7)
      const FACE_VAL = [3, 4, 1, 6, 2, 5], NORMALS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((a) => new T.Vector3(...a));
      const PIPS = { 1: [[0.5, 0.5]], 2: [[0.27, 0.27], [0.73, 0.73]], 3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]], 4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]],
        5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]], 6: [[0.27, 0.22], [0.73, 0.22], [0.27, 0.5], [0.73, 0.5], [0.27, 0.78], [0.73, 0.78]] };
      const faceMats = (bg, pip, letter) => FACE_VAL.map((n) => new T.MeshStandardMaterial({ roughness: 0.5, map: kit.canvasTexture(128, 128, (c, w) => {
        c.fillStyle = bg; c.fillRect(0, 0, w, w); c.fillStyle = pip;
        for (const [x, y] of PIPS[n]) { c.beginPath(); c.arc(x * w, y * w, w * 0.085, 0, TAU); c.fill(); }
        if (letter) { c.font = '700 26px Georgia, serif'; c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillStyle = pip; c.globalAlpha = 0.55; c.fillText(letter, w - 8, w - 8); c.globalAlpha = 1; }
      }) }));
      const dieBox = new T.BoxGeometry(1, 1, 1);
      const pair = [new T.Mesh(dieBox, faceMats('#f6f3ea', '#1d1d1d', 'A')), new T.Mesh(dieBox, faceMats('#2f3a4a', '#f6f3ea', 'B'))];
      for (const m of pair) { m.castShadow = true; g.add(m); }
      const MANY = 300, crowd = new T.InstancedMesh(dieBox, faceMats('#f6f3ea', '#1d1d1d', ''), MANY); crowd.castShadow = true; crowd.frustumCulled = false; g.add(crowd);
      const upQ = FACE_VAL.map((_, k) => new T.Quaternion().setFromUnitVectors(NORMALS[k], UPV));
      const qFor = (val, yaw) => new T.Quaternion().setFromAxisAngle(UPV, yaw).multiply(upQ[FACE_VAL.indexOf(val)]);

      const L = { list: labelOf(true, 0), box: labelOf(false, 0.1), disp: labelOf(false, 0.05), a: labelOf(false, 0.06), b: labelOf(false, 0.06) };
      L.list.keep = true;

      // the state
      let N = 2, rate = 1, drawn = 0, ds = 0.3, rolls = 0, sum = 0, clockT = 0, nextAt = 0, job = null, single = false, ways = null;
      // ln of the number of ways for a sum: counted, or for 1,000 dice or more, from the normal curve (6ᴺ times its density)
      const lnWays = (s) => (ways ? Math.log(ways[s - N]) : N * Math.log(6) - (s - 3.5 * N) ** 2 / (2 * 35 * N / 12) - Math.log(Math.sqrt(TAU * 35 * N / 12)));
      let vals = [], spots = [], yaws = [], counts = new Float64Array(11), seen = new Set(), order = [], lastPair = null, shake = 0;
      const vNow = () => ctx.values;
      function layout() {
        // the dice on the floor: on a loose grid (a little jitter), as many as are drawn
        spots = []; const W = BW - 0.3, D = BD - 0.3;
        if (N === 2) { spots = [new T.Vector3(-0.45, 0, 0.05), new T.Vector3(0.45, 0, -0.05)]; return; }
        const cols = Math.ceil(Math.sqrt(drawn * W / D)), rows = Math.ceil(drawn / cols);
        for (let k = 0; k < drawn; k++) { const c = k % cols, r = Math.floor(k / cols); spots.push(new T.Vector3(-W / 2 + (c + 0.5) * W / cols + (Math.random() - 0.5) * ds * 0.3, 0, -D / 2 + (r + 0.5) * D / rows + (Math.random() - 0.5) * ds * 0.3)); }
      }
      function toStart() {
        const v = vNow(); N = diceOf(v); rate = Number(v.diceRate) || 1;
        drawn = N === 2 ? 2 : Math.min(N, N <= 100 ? 100 : MANY); ds = N === 2 ? 0.32 : N <= 100 ? 0.15 : 0.085;
        layout();
        vals = Array.from({ length: drawn }, () => 1 + Math.floor(Math.random() * 6)); yaws = vals.map(() => (Math.random() - 0.5) * 0.6);
        rolls = 0; sum = 0; clockT = 0; nextAt = 0; job = null; single = false; shake = 0;
        counts = new Float64Array(5 * N + 1); seen = new Set(); order = Array.from({ length: 11 }, () => []); lastPair = null;
        // the numbers of ways for each sum, counted (up to 100 dice: under 6¹⁰⁰ ≈ 6.5 × 10⁷⁷, within a double)
        ways = null;
        if (N <= 100) { ways = new Float64Array(5 * N + 1); ways[0] = 1; for (let d = 1; d < N + 1; d++) { const nx = new Float64Array(5 * N + 1); for (let k = 0; k <= 5 * (d - 1); k++) if (ways[k]) for (let f = 0; f < 6; f++) nx[k + f] += ways[k]; ways = nx; } }
        ctx.seek(0); moved = true;
      }
      // one roll: every die afresh (those not drawn too), the sum on the display
      // (decided as they start rolling, and counted, shown and put on the graphs once they come to rest)
      function roll() {
        let s = 0;
        for (let k = 0; k < drawn; k++) { vals[k] = 1 + Math.floor(Math.random() * 6); yaws[k] = (Math.random() - 0.5) * 0.6; s += vals[k]; }
        for (let k = drawn; k < N; k++) s += 1 + Math.floor(Math.random() * 6);
        return s;
      }
      function rest(s) {
        sum = s; rolls++; counts[s - N]++;
        if (N === 2) { const key = `${vals[0]},${vals[1]}`; lastPair = key; if (!seen.has(key)) { seen.add(key); order[s - 2].push([vals[0], vals[1]]); } }
      }
      function startRoll() {
        if (rate > 1) { rest(roll()); shake = rate === 10 ? 0.06 : 0; return; }
        job = { t: 0, dur: 0.7, spin: vals.map(() => new T.Vector3(gauss(), gauss(), gauss()).normalize()) };
        job.sum = roll();
      }
      // the speed changed: the throws so far kept (a roll on its way finished at once)
      function setRate() {
        rate = Number(vNow().diceRate) || 1;
        if (job) { rest(job.sum); job = null; if (single) { single = false; ctx.setPlaying(false); } }
        nextAt = clockT; moved = true;
      }
      function advance(dt) {
        clockT += dt;
        if (rate >= 10) { while (nextAt <= clockT) { startRoll(); nextAt += 1 / rate; if (single) break; } if (single) { single = false; nextAt = clockT; ctx.setPlaying(false); } }   // (one press, one throw, however long the frame)
        else if (!job && clockT >= nextAt) { startRoll(); nextAt = clockT + 1 / rate; }
        moved = true;
      }
      function animate(dt) {
        if (shake > 0) { shake = Math.max(0, shake - dt); moved = true; }
        if (!job) return false;
        job.t += dt; moved = true;
        if (job.t >= job.dur) { rest(job.sum); job = null; if (single) { single = false; ctx.setPlaying(false); } }
        return true;
      }
      ctx.pictures.sums = {
        key: () => `${rolls}:${N}:${vNow().theory ? 1 : 0}`,
        paint(gr, w, h, size) {
          const lo = N, hi = 6 * N, xt = N === 2 ? [2, 4, 6, 8, 10, 12] : N <= 100 ? [N, 2 * N, 3 * N, 4 * N, 5 * N, 6 * N] : [2 * N, 3.5 * N, 5 * N];   // (long numbers: three ticks, kept off the ends)
          const a = axes(gr, w, h, size, { x0: N === 2 ? 1.5 : lo, x1: N === 2 ? 12.5 : hi, y0: 0, y1: 1.1, xTicks: xt, yTicks: [], fx: (x) => comma(x), xName: '숫자 합', yName: '상대적 비율', read: { x: false } });   // (a press reads nothing: the heights have no numbers)
          if (!rolls) return;
          if (N === 2) {
            const most = Math.max(...counts);
            for (let s = 2; s <= 12; s++) { const c = counts[s - 2]; if (!c) continue; gr.fillStyle = 'rgba(111, 168, 232, 0.85)'; const x0 = a.px(s - 0.4), x1 = a.px(s + 0.4); gr.fillRect(x0, a.py(c / most), x1 - x0, a.py(0) - a.py(c / most)); }
            // (the ratio from the numbers of ways: 1, 2, …, 6, …, 2, 1 out of 36, the largest as 1)
            if (vNow().theory) { const pts = []; for (let s = 2; s <= 12; s++) pts.push([s, (6 - Math.abs(s - 7)) / 6]); line(gr, pts, a.px, a.py, GOLD, 2); for (const [x, y] of pts) dot(gr, a.px(x), a.py(y), size * 0.22, GOLD); }
            told(gr, w, size);
            return;
          }
          // (many sums to a pixel: the same whole number g of sums to each bar — a share of a pixel's sums would make the bars
          // a saw, some holding 2 sums and some 3)
          const all = 5 * N + 1, g = Math.max(1, Math.ceil(all / Math.max(1, Math.floor(a.right - a.left)))), nb = Math.ceil(all / g), bins = new Float64Array(nb);
          for (let k = 0; k < all; k++) if (counts[k]) bins[Math.floor(k / g)] += counts[k];
          const most = Math.max(...bins), xOf = (b) => a.px(N + b * g - 0.5);
          gr.fillStyle = 'rgba(111, 168, 232, 0.9)';
          for (let b = 0; b < nb; b++) if (bins[b]) { const y = a.py(bins[b] / most), x0 = xOf(b); gr.fillRect(x0, y, Math.max(1.2, xOf(b + 1) - x0), a.py(0) - y); }
          // (the ratio from the numbers of ways, gathered by the same bars: counted up to 100 dice; for more, the normal curve
          // the numbers of ways come to — a bell around 3.5 per die, its width √(35N/12))
          if (vNow().theory) {
            const mu = 3.5 * N, sd = Math.sqrt(35 * N / 12), th = new Float64Array(nb);
            for (let b = 0; b < nb; b++) {
              if (ways) for (let k = b * g; k < Math.min(all, (b + 1) * g); k++) th[b] += ways[k];
              else th[b] = phi((N + (b + 1) * g - 0.5 - mu) / sd) - phi((N + b * g - 0.5 - mu) / sd);
            }
            const top = Math.max(...th), pts = []; for (let b = 0; b < nb; b++) if (th[b] > top * 1e-4) pts.push([(xOf(b) + xOf(b + 1)) / 2, th[b] / top]);
            gr.strokeStyle = GOLD; gr.lineWidth = 2; gr.beginPath(); pts.forEach(([x, y], k) => (k ? gr.lineTo : gr.moveTo).call(gr, x, a.py(y))); gr.stroke();
          }
          told(gr, w, size);
        },
      };
      // how many throws, and what the gold line is (top right)
      function told(gr, w, size) {
        gr.fillStyle = INK; gr.textAlign = 'right'; gr.fillText(`${comma(rolls)}번 던짐`, w - size * 0.3, size * 0.75);
        if (vNow().theory) { gr.fillStyle = GOLD; gr.fillText('금색: 경우의 수로 구한 비율', w - size * 0.3, size * 1.95); }
      }
      // the table of the textbook's activity: each pair (A, B) that has come up, stacked over its sum, the last one in gold
      ctx.pictures.pairs = {
        key: () => `${rolls}:${seen.size}:${lastPair}`,
        paint(gr, w, h, size) {
          const left = size * 0.3, right = w - size * 0.3, top = size * 2.2, bottom = h - size * 1.8, colW = (right - left) / 11;
          const cell = Math.min(colW * 0.46, (bottom - top) / 6.6 * 0.95), gap = cell * 0.08;
          gr.fillStyle = INK; gr.textAlign = 'left'; gr.fillText('나온 주사위 쌍 (A, B) — 합마다', 0, size * 0.75);
          gr.strokeStyle = 'rgba(243, 238, 223, 0.25)'; gr.lineWidth = 1;
          for (let k = 0; k <= 11; k++) { gr.beginPath(); gr.moveTo(left + k * colW, top); gr.lineTo(left + k * colW, bottom); gr.stroke(); }
          gr.beginPath(); gr.moveTo(left, bottom); gr.lineTo(right, bottom); gr.stroke();
          const face = (x, y, n, bg, pip) => {
            gr.fillStyle = bg; gr.fillRect(x, y, cell, cell); gr.fillStyle = pip;
            for (const [px, py] of PIPS[n]) { gr.beginPath(); gr.arc(x + px * cell, y + py * cell, cell * 0.1, 0, TAU); gr.fill(); }
          };
          for (let s = 2; s <= 12; s++) {
            const cx = left + (s - 2 + 0.5) * colW;
            gr.fillStyle = INK; gr.textAlign = 'center'; gr.fillText(String(s), cx, bottom + size * 0.9);
            order[s - 2].forEach(([a, b], j) => {
              const y = bottom - (j + 1) * (cell + gap * 3), x = cx - cell - gap / 2;
              face(x, y, a, '#f6f3ea', '#1d1d1d'); face(x + cell + gap, y, b, '#2f3a4a', '#f6f3ea');
              if (lastPair === `${a},${b}`) { gr.strokeStyle = GOLD; gr.lineWidth = 2; gr.strokeRect(x - 2, y - 2, 2 * cell + gap + 4, cell + 4); }
            });
          }
        },
      };
      function draw() {
        const v = vNow(), inside = !!v.inside;
        blue.opacity = inside ? 0.22 : 1; blue.depthWrite = !inside; blue.needsUpdate = true;
        boxG.position.x = shake > 0 ? Math.sin(clockT * 90) * 0.04 : job ? Math.sin(job.t * 40) * 0.05 * (1 - job.t / job.dur) : 0;
        const rolling = !!job, s = rolling ? job.t / job.dur : 1;
        const pose = (k, out) => {
          const base = spots[k], y = WALL + ds / 2 + (rolling ? Math.abs(Math.sin(s * Math.PI * 2.2 + k)) * 0.35 * (1 - s) : 0);
          out.position.set(base.x + boxG.position.x, y, base.z);
          if (rolling && s < 0.85) out.quaternion.setFromAxisAngle(job.spin[k], job.t * 14 + k);
          else out.quaternion.copy(qFor(vals[k], yaws[k]));
        };
        pair.forEach((m, k) => { m.visible = N === 2 && inside; if (m.visible) { pose(k, m); m.scale.setScalar(ds); } });
        crowd.visible = N > 2 && inside;
        if (crowd.visible) {
          crowd.count = drawn; const o = new T.Object3D();
          for (let k = 0; k < drawn; k++) { pose(k, o); o.scale.setScalar(ds); o.updateMatrix(); crowd.setMatrixAt(k, o.matrix); }
          crowd.instanceMatrix.needsUpdate = true;
        }
        disp.userData.write('숫자 합', job ? '…' : rolls ? comma(sum) : '—');
        const hint = playingNow ? '' : ' (눌러서 한 번 던지기)';
        name(L.box, true, new T.Vector3(-BW / 2, BH * 0.55, BD / 2), `밀폐된 상자${hint}`); beside(L.box, -1);
        name(L.disp, true, new T.Vector3(0, BH + 0.75, 0.2), '표시 장치');
        const showAB = N === 2 && inside && !rolling;
        name(L.a, showAB, new T.Vector3(spots[0]?.x || 0, WALL + ds + 0.08, spots[0]?.z || 0), 'A'); name(L.b, showAB, new T.Vector3(spots[1]?.x || 0, WALL + ds + 0.08, spots[1]?.z || 0), 'B');
        const lines = [`주사위 <b>${comma(N)}</b>개, 던진 횟수 <b>${comma(rolls)}</b>번`];
        if (rolling) lines.push('표시 장치의 숫자 합: (구르는 중)');
        else if (rolls) {
          lines.push(`표시 장치의 숫자 합: <b>${comma(sum)}</b>`);
          if (N === 2) {
            if (inside) lines.push(`상자 속: A <b>${vals[0]}</b>, B <b>${vals[1]}</b>`);
            lines.push(`이 합을 만드는 경우의 수: <b>${6 - Math.abs(sum - 7)}</b>가지`);
          }
        }
        if (ctx.advanced && rolls && !rolling && N > 2) lines.push(`이 합이 나오는 조합의 수: <b>${big(lnWays(sum))}</b>가지`);
        if (ctx.advanced) lines.push(`모두 1이 나올 확률 (1/6)${sup(N)}: <b>${chance(N * Math.log(6))}</b>`);
        if (N > drawn && inside) lines.push(`(그림은 ${drawn}개만)`);
        name(L.list, !!v.numbers, new T.Vector3(0, 0, 1.4), lines.join('<br>'));
        L.list.wantShift = undefined;
        if (v.numbers) { if (tall()) overPremise(L.list, 8, new T.Vector3(0, 1, 0)); else pin(L.list, 16, 10, new T.Vector3(0, 1, 0)); }
      }
      return {
        g, labels: Object.values(L), toStart, advance, draw, animate, setRate,
        moving: () => playingNow || !!job || shake > 0,
        played() {},
        handles: () => [boxGrab],
        grip: () => ({ kind: 'box' }),
        drag() {},
        drop() { if (!playingNow && !job) { single = true; nextAt = clockT; ctx.setPlaying(true); } },
        frame() {
          if (tall()) { const r = Math.max(5, 1.75 / across(), 1.9 / upward()); view.look({ target: [0, 1.0 - 0.2 * r * upward(), 0], r, theta: 0, phi: 1.15 }); return; }
          wideLook(0.8, Math.max(squat() ? 4.2 : 6.5, 2.2 / across(), 1.3 / upward()), 1.12);
        },
        state: () => ({ N, rolls, sum, vals: vals.slice(0, 4), seen: seen.size, counts: N === 2 ? [...counts] : null }),
      };
    })();

    // ---------- which scene is on ----------
    const all = [gas, urn, dice];
    const active = () => (isUrn(ctx.values) ? urn : isDice(ctx.values) ? dice : gas);
    function showOnly() {
      const on = active();
      for (const one of all) { one.g.visible = one === on; if (one !== on) for (const o of one.labels) o.l.show(false); }
      ctx.key([]);
      on.frame(); moved = true;
    }
    let tallWas = tall();
    view.onUpdate(() => { if (tall() === tallWas) return false; tallWas = tall(); active().frame(); moved = true; return true; });
    view.onUpdate(() => layOut(active().labels));

    let grab = null;
    view.setTool({
      pick(r) { const on = active(); const found = hitOf(r, on.handles()); return found ? on.grip(found) : null; },
      cursor: (grip) => (grip ? (grip.kind === 'part' ? 'grab' : 'pointer') : ''),
      start(grip, r) { grab = grip; grip.ray0 = r.clone(); return true; },
      move(r) { if (grab) active().drag(grab, r); },
      end() { const held = grab; grab = null; if (held) active().drop(held); moved = true; },
    });

    // (the frame turns off the toggles of a scene put away: set again as the student last left them when it comes back)
    const shownNow = (id) => ({ inside: isDice(ctx.values), theory: isDice(ctx.values), hue: isBox(ctx.values), follow: isBox(ctx.values) }[id]);
    const pref = { inside: true, theory: false, hue: false, follow: false };
    function showAgain() { for (const id of Object.keys(pref)) if (shownNow(id) && !!ctx.values[id] !== pref[id]) ctx.set(id, pref[id]); }
    const halt = () => ctx.setPlaying(false);
    const was = { ...ctx.values };
    ctx.on('change', (id) => {
      moved = true;
      if (ctx.values[id] === was[id]) return;
      const before = was[id]; was[id] = ctx.values[id];
      if (id in pref && shownNow(id)) pref[id] = !!ctx.values[id];
      if (id === 'follow') gas.newTrail();
      if (id === 'scene') { halt(); gas.endReverse(); showOnly(); active().toStart(); showAgain(); return; }
      // (the speeds as colours: on for the gases at different temperatures, where the colours tell hot from cold)
      // (only going into or out of it: a choice the student made for the other two kept)
      if (id === 'fill' && (before === 'hot' || ctx.values.fill === 'hot')) ctx.set('hue', fillOf(ctx.values) === 'hot');
      if (id === 'urnRate' || id === 'diceRate') { active().setRate?.(); return; }
      if (['fill', 'count', 'countHot', 'balls', 'dice'].includes(id)) { halt(); gas.endReverse(); active().toStart(); }
    });
    ctx.on('tick', (t, dt) => { if (dt) active().advance(dt); });
    ctx.on('play', (on) => { if (on) active().played(); });
    ctx.on('action', (id) => {
      if (id === 'reset') { halt(); gas.endReverse(); active().toStart(); }
      if (id === 'reverse' && active() === gas) gas.reverse();
    });
    ctx.on('view', () => { moved = true; });
    let advWas = ctx.advanced;
    ctx.on('mode', () => {
      moved = true; if (ctx.advanced === advWas) { Object.assign(was, ctx.values); return; }
      advWas = ctx.advanced; Object.assign(was, ctx.values); halt(); gas.endReverse(); active().toStart(); showAgain();
    });

    for (const one of all) one.toStart();
    ctx.seek(0);
    let framed = false, lastNow = performance.now();
    return {
      state: () => ({ gas: gas.state(), urn: urn.state(), dice: dice.state() }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
        if (!framed) { framed = true; showOnly(); }
        const on = active();
        if (on === gas && gas.tickBack(dt)) moved = true;
        if (on.animate && on.animate(dt)) moved = true;
        if (cameraMoved()) moved = true;
        if (!moved && !on.moving()) return false;
        moved = false;
        on.draw(); layOut(on.labels);
        return true;
      },
    };
  },
};
