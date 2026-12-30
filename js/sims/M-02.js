// M-02 Projectile motion and the conservation of mechanical energy (3D).
//
// Thrown level (the textbook's "analysing a ball thrown level"): a launcher held level on a stand shoots a yellow ball
// to the right; at the same moment a clamp beside its mouth lets a red ball drop from the same height. Behind them a
// black board ruled every 10 cm, below them a long tray of sand that catches both balls (they sink in and stay).
// Pulling the launcher's knob back sets the speed (5 cm for every 1 m/s), letting it go shoots; moving the launcher up or
// down the stand sets the height. Both balls feel gravity only, so both fall alike: x = v₀t across, y = −½gt² down, and
// the two reach the sand together however fast the yellow one was thrown.
// Thrown at an angle (the textbook's pages 20 to 23): a launcher clamped to the bench's left end turns about the point
// where the ball leaves it, as high as a ball lying on the sand, so the ball comes down at the height it was thrown from
// (H = v₀² sin²θ / 2g, R = v₀² sin 2θ / g); a ring may be set up as a target. Advanced: four bodies with air
// resistance (stepped by Runge–Kutta), the energy against the place across, the rules.
// Lengths are life-size: one unit of the scene is 10 cm. g = 9.8 m/s². Without air resistance the motion is worked out
// by the rule, not stepped.

const G = 9.8, U = 10;                       // gravity (m/s²); units of the scene in a metre
const BALL = 0.15, SAND = 0.2;               // the ball's radius (1.5 cm); the top of the sand above the bench
const MASS = 0.1;                            // the ball (kg): a steel ball 3 cm across
const PULL = 0.5;                            // the knob is pulled back this far (units) for each m/s
const MARK = 0.05, SAMPLE = 0.005;           // a faint mark of each ball every MARK s; the graphs are sampled every SAMPLE s
const PER_V = 1, PER_F = 1;                  // the arrows: 1 m/s is 10 cm; 1 N is 10 cm
const TRAILS = 5;                            // how many paths are kept
const RAD = Math.PI / 180;
const RED = '#e58373', BLUE = '#7fa6e6', GOLD = '#e3c26b', GREY = '#9aa7c7', DIM = '#6b7080';
const minus = (s) => s.replace('-', '−');
// x to d places, a half always rounded away from nought whatever the error of the sum (0.9005 J is 0.901 however it was reached), and no "−0.000"
const fix = (x, d) => { const k = 10 ** d, r = Math.sign(x) * Math.round(Math.abs(x) * k + 1e-6) / k; return minus((r === 0 ? 0 : r).toFixed(d)); };
const it = (text) => `<i style="font-family: Georgia, serif">${text}</i>`;
const sub = (a, b) => `${it(a)}<sub>${b}</sub>`;
const byRun = (q, lineName = true) => [2, 1, 0].map((k) => ({ trace: `${q}${k}`, color: [GOLD, GREY, DIM][k], name: lineName ? ['이번', '앞', '그 앞'][k] : undefined }));
const metres = (v) => `${fix(v, 3)} m`, speeds = (v) => `${fix(v, 2)} m/s`, joules = (v) => `${fix(v, 3)} ${ENERGY.unit}`;
const onLevel = (v) => v.scene === 'level', onAngled = (v) => v.scene === 'angled';
// The prediction (thrown level). answered: its answer is marked (결과), once the two balls, let go after a guess, have
// reached the sand.
let answered = false;
// (advanced, thrown at an angle) what is thrown: the basic steel ball with no air resistance, or one of four bodies with it.
// m (kg); r (units): the radius that meets the wire and the sand; cd: the drag coefficient (air resistance ½ ρ C_d A v², ρ = 1.2 kg/m³)
const BODIES = {
  ideal: { name: '쇠공', m: 0.1, r: 0.15, cd: 0 },
  steel: { name: '쇠공', m: 0.1, r: 0.15, cd: 0.5, size: '0.10 kg, 지름 3.0 cm' },
  golf: { name: '골프공', m: 0.046, r: 0.215, cd: 0.5, size: '46 g, 지름 4.3 cm' },
  pingpong: { name: '탁구공', m: 0.0027, r: 0.2, cd: 0.5, size: '2.7 g, 지름 4.0 cm', light: true },
  shuttle: { name: '셔틀콕', m: 0.0051, r: 0.33, cd: 0.6, size: '5.1 g, 지름 6.6 cm', light: true },
};
const RHO = 1.2;
const bodyOf = (v, advanced) => BODIES[advanced && onAngled(v) && BODIES[v.body] ? v.body : 'ideal'];
const ENERGY = { unit: 'J', k: 1 };   // how energies are written: light bodies in mJ (set by the scene)

export default {
  premise: (v, advanced) => {
    const b = bodyOf(v, advanced);
    if (b.cd) return `${b.name}(${b.size})에 공기 저항력 ½ρ<i>C</i><sub>d</sub><i>A</i><i>v</i>²(ρ = 1.2 kg/m³, <i>C</i><sub>d</sub> = ${b.cd})이 작용합니다. 부력과 회전은 무시합니다. 위치 에너지의 기준은 공을 던진 높이입니다${v.target ? '. 고리의 테에 닿으면 탄성 충돌로 튕긴다고 봅니다' : ''}. 중력 가속도는 9.8 m/s², 속도 화살표는 1 m/s에 10 cm, 힘 화살표는 무게가 10 cm(1 N에 ${Math.round(10 / (b.m * G))} cm)입니다`;
    return `공기 저항과 공의 회전은 무시하고 공의 가운데의 운동을 봅니다. 위치 에너지의 기준은 ${onLevel(v) ? '모래 면' : '공을 던진 높이'}입니다${onAngled(v) && v.target ? '. 공이 고리의 테에 닿으면 탄성 충돌로 튕긴다고 봅니다' : ''}. 중력 가속도는 9.8 m/s², 속도 화살표는 1 m/s에 10 cm, 힘 화살표는 1 N에 10 cm입니다`;
  },
  fixedViews: ['front', 'top'],
  camera: { target: [0.6, 4.2, 0], r: 25, theta: 0.12, phi: 1.42, rMax: 44 },
  // this run and the two before it: across (x), up (y, from where the ball left), and the red ball's (marks only)
  traces: {
    ...Object.fromEntries([0, 1, 2].flatMap((k) => [[`hx${k}`, { window: 0.45, range: 0.5, read: metres }], [`hy${k}`, { window: 0.45, range: 0.5, read: metres }],
      [`hvx${k}`, { window: 0.45, range: 1, read: speeds }], [`hvy${k}`, { window: 0.45, range: 1, read: speeds }]])),
    hyR: { window: 0.45, range: 0.5, read: metres }, hvyR: { window: 0.45, range: 1, read: speeds },
    // (thrown at an angle) the same, kept apart; the energies of this run; the reach at each angle tried (against the angle, °)
    ...Object.fromEntries([0, 1, 2].flatMap((k) => [[`ax${k}`, { window: 1, range: 0.5, read: metres }], [`ay${k}`, { window: 1, range: 0.5, read: metres }],
      [`avx${k}`, { window: 1, range: 1, read: speeds }], [`avy${k}`, { window: 1, range: 1, read: speeds }]])),
    eP: { window: 1, range: 0.5, read: joules }, eK: { window: 1, range: 0.5, read: joules }, eE: { window: 1, range: 0.5, read: joules }, eA: { window: 1, range: 0.5, read: joules },
    // (advanced) the energies against how far across the ball is (m)
    xP: { window: 100, range: 0.5, read: joules }, xK: { window: 100, range: 0.5, read: joules }, xE: { window: 100, range: 0.5, read: joules }, xA: { window: 100, range: 0.5, read: joules },
    reach: { window: 100, range: 0.5, read: metres }, reachLaw: { window: 100, range: 0.5, read: metres },
  },
  charts: { energy: { names: ['위치 에너지', '운동 에너지', '합'], colors: [BLUE, RED, GOLD, GREY], groups: ['J'], signed: false, range: 1, read: (e) => fix(e, 3) } },
  stepTime: MARK,
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'level', options: [{ id: 'level', label: '수평으로 던지기' }, { id: 'angled', label: '비스듬히 던지기' }] },
      { id: 'speed', label: '처음 속력', kind: 'slider', min: 1, max: 4, step: 0.1, value: 3, unit: ' m/s', digits: 1 },
      { id: 'height', label: '던지는 높이', kind: 'slider', min: 0.2, max: 0.8, step: 0.01, value: 0.5, unit: ' m', digits: 2, when: onLevel },
      { id: 'angle', label: '던지는 각도', kind: 'slider', min: 5, max: 90, step: 1, value: 45, unit: '°', when: onAngled },
      { id: 'target', label: '과녁 놓기', kind: 'toggle', when: onAngled },
      { id: 'body', label: '던지는 물체', kind: 'choice', value: 'ideal', advanced: true, when: onAngled,
        options: [{ id: 'ideal', label: '쇠공 (공기 저항 무시)' }, ...['steel', 'golf', 'pingpong', 'shuttle'].map((id) => ({ id, label: BODIES[id].name, advanced: true }))] },
    ],
    graph: [
      { id: 'place', label: '위치–시간', kind: 'graph', x: '시간', when: onLevel,
        plots: [{ y: '수평 위치 x', floor: true, lines: byRun('hx') }, { y: '연직 위치 y', lines: [...byRun('hy', false), { trace: 'hyR', color: RED, name: '빨간 공', dots: true }] }] },
      { id: 'speedTime', label: '속도–시간', kind: 'graph', x: '시간', when: onLevel,
        plots: [{ y: '수평 속도 vₓ', floor: true, lines: byRun('hvx') }, { y: '연직 속도 v_y', lines: [...byRun('hvy', false), { trace: 'hvyR', color: RED, name: '빨간 공', dots: true }] }] },
      { id: 'place2', label: '위치–시간', kind: 'graph', x: '시간', when: onAngled, plots: [{ y: '수평 위치 x', floor: true, lines: byRun('ax') }, { y: '연직 위치 y', lines: byRun('ay', false) }] },
      { id: 'speed2', label: '속도–시간', kind: 'graph', x: '시간', when: onAngled, plots: [{ y: '수평 속도 vₓ', floor: true, lines: byRun('avx') }, { y: '연직 속도 v_y', lines: byRun('avy', false) }] },
      { id: 'energy', label: '에너지 막대', kind: 'graph', bars: 'energy' },
      { id: 'energyTime', label: '에너지–시간', kind: 'graph', x: '시간', when: onAngled, plots: [{ y: '에너지', floor: true, lines: [{ trace: 'eP', color: BLUE, name: '위치' }, { trace: 'eK', color: RED, name: '운동' }, { trace: 'eE', color: GOLD, name: '합' }, { trace: 'eA', color: GREY, name: '공기로', quiet: true }] }] },
      { id: 'energyPlace', label: '에너지–수평 위치', kind: 'graph', x: '수평 위치', xUnit: 'm', span: [0, 2], advanced: true, when: onAngled,
        plots: [{ y: '에너지', floor: true, lines: [{ trace: 'xP', color: BLUE, name: '위치' }, { trace: 'xK', color: RED, name: '운동' }, { trace: 'xE', color: GOLD, name: '합' }, { trace: 'xA', color: GREY, name: '공기로', quiet: true }] }] },
      { id: 'reachAngle', label: '도달 거리–각도', kind: 'graph', x: '던지는 각도', xUnit: '°', span: [0, 90], marks: [[45, '45°'], [90, '90°']], when: onAngled,
        plots: [{ y: '수평 도달 거리', floor: true, lines: [{ trace: 'reachLaw', color: GREY, name: '식', quiet: true }, { trace: 'reach', color: GOLD, name: '잰 값', dots: true }] }] },
    ],
    time: [
      { id: 'reset', label: '처음으로', kind: 'action' },
      { id: 'slow', label: '느리게', kind: 'toggle' },
      { id: 'step', label: '한 단계씩', kind: 'action' },
    ],
    layers: [
      { id: 'marks', label: '같은 시간 간격의 위치', kind: 'toggle' },
      { id: 'path', label: '궤적', kind: 'toggle' },
      { id: 'velocity', label: '속도 화살표', kind: 'toggle' },
      { id: 'parts', label: '속도 성분', kind: 'toggle' },
      { id: 'axes', label: '수평·연직 방향의 운동', kind: 'toggle' },
      { id: 'force', label: '힘 화살표', kind: 'toggle' },
      { id: 'aim', label: '조준선', kind: 'toggle' },
      { id: 'peak', label: '최고점과 도달 거리', kind: 'toggle', when: onAngled },
      { id: 'numbers', label: '값', kind: 'toggle' },
    ],
    inquiry: [
      { id: 'guess', label: '예측: 모래에 먼저 닿는 공은', kind: 'choice', value: '', when: onLevel,
        options: [{ id: 'red', label: '가만히 놓은 빨간 공' }, { id: 'yellow', label: '수평으로 던진 노란 공' }, { id: 'both', get label() { return answered ? '함께 닿는다 (결과)' : '함께 닿는다'; } }] },
      { id: 'table', label: '기록 표', kind: 'table', rows: 8, wide: true, when: onLevel, text: '공이 모래에 닿을 때마다 한 줄씩 적힙니다.',
        columns: [{ label: '높이', unit: 'm' }, { label: '처음<br>속력', unit: 'm/s' }, { label: '노란 공이<br>닿은 시간', unit: 's', result: true }, { label: '빨간 공이<br>닿은 시간', unit: 's', result: true },
          { label: '수평<br>도달 거리', unit: 'm', result: true }, { label: '닿을 때의<br>속력', unit: 'm/s', result: true }] },
      { id: 'table2', label: '기록 표', kind: 'table', rows: 8, wide: true, when: onAngled, text: '공이 모래에 닿을 때마다 한 줄씩 적힙니다.',
        columns: [{ label: '던지는<br>각도', unit: '°' }, { label: '처음<br>속력', unit: 'm/s' }, { label: '최고점<br>높이', unit: 'm', result: true }, { label: '최고점까지<br>시간', unit: 's', result: true },
          { label: '걸린<br>시간', unit: 's', result: true }, { label: '수평<br>도달 거리', unit: 'm', result: true }, { label: '과녁', result: true }, { label: '물체', advanced: true }] },
      { id: 'tenth', label: '0.1초 간격 기록 표', kind: 'table', rows: 11, wide: true, when: onAngled, text: '한 번 쏠 때 0.1초마다(그리고 모래에 닿는 순간) 그 순간의 값이 적힙니다. 위치는 던진 점에서 잽니다.',
        columns: [{ label: '시간', unit: 's', result: true }, { label: '수평<br>위치', unit: 'm', result: true }, { label: '연직<br>위치', unit: 'm', result: true }, { label: '수평<br>속도', unit: 'm/s', result: true }, { label: '연직<br>속도', unit: 'm/s', result: true },
          { label: '운동<br>에너지', unit: 'J', result: true }, { label: '위치<br>에너지', unit: 'J', result: true }, { label: '역학적<br>에너지', unit: 'J', result: true }] },
      { id: 'sweep', label: '15°부터 75°까지 쏘기', kind: 'action', when: onAngled },
      { id: 'levelThink', label: '생각해 볼 것', kind: 'note', when: onLevel,
        text: '① "같은 시간 간격의 위치"를 켜고 재생하면 같은 순간에 찍힌 빨간 공과 노란 공의 높이는 서로 어떤가요?<br>② "처음 속력"을 1.0, 2.0, 3.0 m/s로 바꿔 가며 재생하면 기록 표에서 닿은 시간과 수평 도달 거리 가운데 달라지는 것은 어느 것인가요?<br>③ "속도–시간" 그래프에서 노란 공의 수평 속도와 연직 속도는 시간에 따라 각각 어떻게 변하나요?' },
      { id: 'angledThink', label: '생각해 볼 것', kind: 'note', when: onAngled,
        text: '① "15°부터 75°까지 쏘기"를 누르면 "도달 거리–각도" 그래프에서 수평 도달 거리가 가장 큰 각도는 몇 도인가요?<br>② 기록 표에서 30°와 60°, 15°와 75°로 쏜 공의 수평 도달 거리는 서로 어떤가요?<br>③ 공을 쏜 뒤 "0.1초 간격 기록 표"에서 운동 에너지와 위치 에너지가 변하는 동안 역학적 에너지는 어떻게 되나요?' },
      { id: 'angledThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: onAngled,
        text: '① "던지는 물체"를 "셔틀콕"으로 바꿔 쏘면 "에너지–시간" 그래프에서 합의 선은 공기 저항이 없을 때처럼 수평인가요?<br>② "쇠공 (공기 저항 무시)"와 "탁구공"을 같은 속력과 각도로 쏘면 기록 표의 수평 도달 거리는 어느 쪽이 더 짧은가요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('포물선 운동', 60, 96);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(90, 160); g.lineTo(90, 360); g.lineTo(470, 360); g.stroke();
    g.setLineDash([12, 10]); g.beginPath();
    for (let k = 0; k <= 20; k++) { const x = 90 + k * 17, y = 170 + 0.45 * (k * 17) ** 2 / 40; if (k) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke(); g.setLineDash([]);
    g.font = 'italic 50px Georgia, serif'; g.fillText('x = v', 560, 230); g.fillText('y = −½gt²', 560, 320);
    const v = g.measureText('x = v').width;   // (the subscript drawn small and low, as on the other boards: Georgia has no ₀)
    g.font = 'italic 30px Georgia, serif'; g.fillText('0', 560 + v, 243);
    const zero = g.measureText('0').width;
    g.font = 'italic 50px Georgia, serif'; g.fillText('t', 560 + v + zero + 2, 230);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    const M = {
      steel: mat(0x9aa1b1, { roughness: 0.5, metalness: 0.4 }), dark: mat(0x3a4057), base: mat(0x4b5163), barrel: mat(0x5d7fb8, { roughness: 0.55 }),
      rim: mat(0xb58a5a), sand: mat(0xe3cf9f, { roughness: 1 }), knob: mat(0xe2b48f), yellow: mat(0xf0c541, { roughness: 0.45, metalness: 0.2 }),
      red: mat(0xd9584a, { roughness: 0.45, metalness: 0.2 }), jaw: mat(0x6c7486),
    };
    const UP = new T.Vector3(0, 1, 0);
    const tall = () => window.matchMedia('(max-aspect-ratio: 4/5)').matches;
    if (world.userData.things) world.userData.things.visible = false;   // (the whole bench is needed)
    const tipSpot = new T.Vector3(), tip = view.label(tipSpot);
    let moved = true, grab = null, stopSoon = false, framed = false;
    answered = false;
    function say(text, at) { tip.write(text); tipSpot.copy(at); tip.show(true); moved = true; }
    const S1 = new T.Group(); world.add(S1);   // (everything of the level throw)
    const speed = () => Math.round(ctx.values.speed * 10) / 10, height = () => Math.round(ctx.values.height * 100) / 100;

    // ---------- shared pieces: the tray of sand, the ruled board, the marks and the paths ----------
    function sandTray(group, from, to) {   // a long low tray along the bench, its sand SAND above the bench
      const long = to - from, mid = (from + to) / 2;
      add(group, box(long, SAND, 1.8), M.sand, mid, SAND / 2, 0);
      for (const z of [-0.93, 0.93]) add(group, box(long + 0.12, SAND + 0.06, 0.06), M.rim, mid, (SAND + 0.06) / 2, z);
      for (const x of [from - 0.03, to + 0.03]) add(group, box(0.06, SAND + 0.06, 1.92), M.rim, x, (SAND + 0.06) / 2, 0);
    }
    function ruledBoard(group, from, to, z, lineX, base = 0) {   // black, ruled every 10 cm (vertical lines through lineX + whole units, level lines from base above the sand), from the sand up 90 cm
      const w = to - from, h = 9, px = 64;
      const tex = kit.canvasTexture(Math.round(w * px), h * px, (g, cw, ch) => {
        g.fillStyle = '#15171c'; g.fillRect(0, 0, cw, ch);
        g.strokeStyle = 'rgba(240,240,240,0.75)'; g.lineWidth = 2;
        for (let x = Math.ceil(from - lineX); lineX + x <= to; x++) { const at = (lineX + x - from) * px; g.beginPath(); g.moveTo(at, 0); g.lineTo(at, ch); g.stroke(); }
        for (let y = 0; y + base <= h; y++) { const at = ch - (y + base) * px; g.beginPath(); g.moveTo(0, at); g.lineTo(cw, at); g.stroke(); }
      });
      const face = add(group, new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, roughness: 0.95 }), (from + to) / 2, SAND + h / 2, z, false);
      add(group, box(w + 0.16, h + 0.16, 0.08), M.dark, (from + to) / 2, SAND + h / 2, z - 0.06);
      for (const x of [from + 0.6, to - 0.6]) add(group, box(0.5, 0.1, 1.0), M.base, x, 0.05, z - 0.1);
      return face;
    }
    const marksOf = (material, n = 40) => { const m = new T.InstancedMesh(new T.SphereGeometry(BALL, 16, 12), material, n); m.count = 0; m.frustumCulled = false; return m; };
    const markYellow = new T.MeshBasicMaterial({ color: 0xf0c541, transparent: true, opacity: 0.38, depthWrite: false });
    const markRed = new T.MeshBasicMaterial({ color: 0xd9584a, transparent: true, opacity: 0.38, depthWrite: false });
    // the paths: thin pieces between samples, the newest gold and the older ones fainter
    const PIECES = 120;
    const trailsOf = () => { const m = new T.InstancedMesh(cyl(0.018, 0.018, 1, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }), TRAILS * PIECES); m.count = 0; m.frustumCulled = false; m.renderOrder = 8; return m; };
    const trails = trailsOf();
    const piece = new T.Object3D(), way = new T.Vector3(), tint = new T.Color();
    function drawTrails(paths, mesh = trails) {   // paths: lists of points, the newest first
      let n = 0;
      paths.forEach((pts, k) => {
        tint.set(k === 0 ? 0xe3c26b : 0x9aa7c7); if (k) tint.multiplyScalar(1 - 0.12 * k);
        const step = Math.max(1, Math.ceil(pts.length / PIECES));
        for (let i = step; i < pts.length; i += step) {
          const a = pts[i - step], b = pts[Math.min(pts.length - 1, i)], long = a.distanceTo(b);
          if (long < 1e-5) continue;
          piece.position.copy(a).add(b).multiplyScalar(0.5); piece.quaternion.setFromUnitVectors(UP, way.copy(b).sub(a).divideScalar(long)); piece.scale.set(1, long, 1);
          piece.updateMatrix(); mesh.setMatrixAt(n, piece.matrix); mesh.setColorAt(n, tint); n++;
        }
      });
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    // dashed lines
    const DASH = 0.12, GAP = 0.08, DASHES = 900;
    const dashes = new T.InstancedMesh(cyl(0.012, 0.012, 1, 6), new T.MeshBasicMaterial({ color: 0xd3d8e2, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false }), DASHES);   // (light: they are drawn over the black board)
    dashes.renderOrder = 9; dashes.frustumCulled = false; world.add(dashes);
    function dashLines(pts) {   // pts: pairs of points, each pair one dashed line
      let n = 0;
      for (let k = 0; k + 1 < pts.length; k += 2) {
        const a = pts[k], b = pts[k + 1], long = a.distanceTo(b);
        if (long < 1e-4) continue;
        way.copy(b).sub(a).divideScalar(long);
        for (let s = 0; s < long && n < DASHES; s += DASH + GAP) {
          const l = Math.min(DASH, long - s);
          piece.position.copy(a).addScaledVector(way, s + l / 2); piece.quaternion.setFromUnitVectors(UP, way); piece.scale.set(1, l, 1);
          piece.updateMatrix(); dashes.setMatrixAt(n++, piece.matrix);
        }
      }
      dashes.count = n; dashes.instanceMatrix.needsUpdate = true; dashes.visible = n > 0;
    }
    const arrowOf = (color, thick) => { const a = kit.arrow(color, thick); a.userData.least = thick * 6 * 1.5; return a; };   // (the head is 6 thicknesses long)
    function setArrow(a, from, vec, on = true) {   // an arrow from a point along a vector (its length is that of the vector)
      const n = vec.length();
      a.visible = on && n > 1e-3;
      if (!a.visible) return;
      // shorter than one and a half heads, the whole arrow is made smaller, so that its length still matches the vector
      const least = a.userData.least || 0;
      if (n < least) { a.setLength(least); a.scale.setScalar(n / least); } else { a.setLength(n); a.scale.setScalar(1); }
      a.position.copy(from); a.aim(way.copy(vec).divideScalar(n));
    }
    const labelSet = (ids) => Object.fromEntries(ids.map(([id, lines, shift]) => { const at = new T.Vector3(); return [id, { at, l: view.label(at, lines, shift) }]; }));

    // ====================================== thrown level ======================================
    const X0 = -6.5, ZR = 0.55;                    // where the yellow ball leaves the mouth; the red ball's place in front of it
    sandTray(S1, -7.6, 9.8);
    ruledBoard(S1, -7.5, 9.5, -1.35, X0);
    // the stand: a foot and a post behind the launcher, a clamp that slides up and down it, an arm to the launcher
    const POST = { x: -8.0, z: -0.75 };
    const standParts = new T.Group();
    add(standParts, box(1.4, 0.12, 1.0), M.base, POST.x, 0.06, POST.z - 0.1);
    add(standParts, cyl(0.07, 0.07, 10.2, 16), M.steel, POST.x, 5.1, POST.z);
    S1.add(kit.mergeStatic(standParts));
    const rig = new T.Group(); S1.add(rig);        // the launcher and the clamp, moved up and down together (origin: the ball's middle at the mouth)
    const clamp = add(rig, box(0.42, 0.42, 0.42), M.dark, POST.x - X0, 0, POST.z); clamp.userData.grip = { kind: 'height' };
    add(rig, box(0.12, 0.12, -POST.z), M.steel, POST.x - X0, 0, POST.z / 2);
    const barrel = add(rig, cyl(0.26, 0.26, 1.9, 24), M.barrel, -0.15 - 0.95, 0, 0); barrel.rotation.z = Math.PI / 2; barrel.userData.grip = { kind: 'height' };
    add(rig, new T.TorusGeometry(0.26, 0.04, 8, 24), M.steel, -0.15, 0, 0).rotation.y = Math.PI / 2;   // (the mouth's rim)
    const rod = add(rig, cyl(0.04, 0.04, 1, 10), M.steel, 0, 0, 0); rod.rotation.z = Math.PI / 2;
    const knob = add(rig, new T.SphereGeometry(0.22, 20, 14), M.knob, 0, 0, 0); knob.userData.grip = { kind: 'speed' };
    // the clamp that holds the red ball: an arm out of the mouth's side and two jaws that open as the yellow ball goes
    add(rig, box(0.1, 0.1, ZR - 0.2), M.jaw, -0.55, 0.22, 0.2 + (ZR - 0.2) / 2);
    add(rig, box(0.85, 0.07, 0.1), M.jaw, -0.2, 0.22, ZR);
    const jaws = [-1, 1].map((side) => add(rig, box(0.05, 0.3, 0.12), M.jaw, side * 0.2, 0.06, ZR));
    const yellow = add(S1, new T.SphereGeometry(BALL, 24, 18), M.yellow, 0, 0, 0), red = add(S1, new T.SphereGeometry(BALL, 24, 18), M.red, 0, 0, 0);
    const marksY = marksOf(markYellow), marksR = marksOf(markRed); S1.add(marksY, marksR, trails);
    // (advanced, with the aiming line) where the ball would be without gravity, every MARK s: faint, hollow-looking
    const ghostInk = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false, wireframe: true });
    const ghosts = marksOf(ghostInk); S1.add(ghosts);
    // the arrows: velocity, its two parts, gravity on each ball
    const AR = { v: arrowOf(0x2f6fd6, 0.035), vx: arrowOf(0x2f6fd6, 0.03), vy: arrowOf(0x2f6fd6, 0.03), g: arrowOf(0x2e9d5b, 0.035), gR: arrowOf(0x2e9d5b, 0.035) };
    for (const a of Object.values(AR)) S1.add(a);
    // the shadows of the motion on the two axes (the textbook's figure: a ball along x, one along y)
    const shadowInk = new T.MeshBasicMaterial({ color: 0x5b6b8c, transparent: true, opacity: 0.7, depthWrite: false });
    const shadowX = add(S1, new T.SphereGeometry(0.09, 14, 10), shadowInk, 0, 0, 0, false), shadowY = add(S1, new T.SphereGeometry(0.09, 14, 10), shadowInk, 0, 0, 0, false);
    const L1 = labelSet([['speed', false, 0.3], ['height', false, -0.05], ['state', false, 0.35], ['v', false, 0.05], ['vx', false, 0.05], ['vy', false, -0.05], ['g', false, -0.05], ['gR', false, -0.05], ['list', true, -0.01], ['rule', true, 0]]);

    // ---------- the run ----------
    // run.state: 'ready' (the knob pulled back, the balls held), 'run' (in the air, perhaps paused), 'done' (in the sand).
    // While in the air: x = x0 + v0 t, y = y0 − ½ g t² for the yellow ball; the red ball falls alike from beside the mouth.
    const run = { state: 'ready', t: 0, v0: 3, h: 0.5, land: 0, marks: 0, next: 0 };
    let runs = [], paths = [];   // runs: the samples of this run and the two before it, for the graphs; paths: the paths drawn
    const mouthY = (h) => SAND + BALL + h * U;   // the ball's middle at the mouth (units)
    const landTime = (h) => Math.sqrt(2 * h / G);
    function at(t) {   // where the yellow ball is, and its velocity (m/s), t s after it left
      const s = Math.min(t, run.land);
      return { x: X0 + run.v0 * s * U, y: mouthY(run.h) - G * s * s / 2 * U, vx: run.v0, vy: -G * s };
    }
    function toReady() {
      if (run.state === 'run') { runs.shift(); paths.shift(); refill(); for (const q of ['hyR', 'hvyR']) ctx.traces[q].clear(); }   // (a shot taken back before it landed is not kept)
      Object.assign(run, { state: 'ready', t: 0, v0: speed(), h: height(), land: landTime(height()), marks: 0, next: 0 });
      marksY.count = marksR.count = 0; ctx.seek(0); moved = true;
    }
    function fire(play = true) {
      if (run.state !== 'ready') toReady();
      Object.assign(run, { state: 'run', t: 0, v0: speed(), h: height(), land: landTime(height()), marks: 0, next: 0, ended: false, guessed: Boolean(ctx.values.guess) });   // (guessed: a guess had been made when the balls were let go)
      ctx.seek(0);
      runs.unshift({ t: [], x: [], y: [], vx: [], vy: [] }); runs = runs.slice(0, 3);
      paths.unshift([]); paths = paths.slice(0, TRAILS);
      for (const q of ['hyR', 'hvyR']) ctx.traces[q].clear();
      refill(); sample(); mark();
      if (play) ctx.setPlaying(true);
      moved = true;
    }
    function refill() {   // the graphs: this run in gold, the two before it fainter
      ['x', 'y', 'vx', 'vy'].forEach((q) => [0, 1, 2].forEach((k) => {
        const trace = ctx.traces[`h${q}${k}`]; trace.clear();
        const one = runs[k];
        if (one) one.t.forEach((t, i) => trace.add(t, one[q][i]));
      }));
    }
    function sample() {   // the record at every SAMPLE s, and at the moment the balls land
      const one = runs[0];
      while (!run.ended) {
        const t = Math.min(run.next * SAMPLE, run.land);   // (the last sample: the landing itself)
        if (t > run.t + 1e-9) break;
        const p = at(t), vals = { x: (p.x - X0) / U, y: (p.y - mouthY(run.h)) / U, vx: p.vx, vy: p.vy };
        one.t.push(t); for (const q of ['x', 'y', 'vx', 'vy']) { one[q].push(vals[q]); ctx.traces[`h${q}0`].add(t, vals[q]); }
        paths[0].push(new T.Vector3(p.x, p.y, 0));
        if (t >= run.land) run.ended = true; else run.next++;
      }
    }
    function mark() {   // where each ball was every MARK s
      while (run.marks * MARK <= Math.min(run.t, run.land) + 1e-9 && run.marks < 40) {
        const t = run.marks * MARK, p = at(t);
        piece.quaternion.identity(); piece.scale.set(1, 1, 1);
        piece.position.set(p.x, p.y, 0); piece.updateMatrix(); marksY.setMatrixAt(run.marks, piece.matrix);
        piece.position.set(X0, p.y, ZR); piece.updateMatrix(); marksR.setMatrixAt(run.marks, piece.matrix);
        ctx.traces.hyR.add(t, (p.y - mouthY(run.h)) / U); ctx.traces.hvyR.add(t, p.vy);
        run.marks++;
      }
      marksY.count = marksR.count = run.marks; marksY.instanceMatrix.needsUpdate = marksR.instanceMatrix.needsUpdate = true;
    }
    function advance(dt) {
      if (run.state !== 'run') { ctx.seek(run.t); return; }
      run.t = Math.min(run.t + dt, run.land);
      sample(); mark();
      if (run.t >= run.land - 1e-12) {
        run.state = 'done'; record(); stopSoon = true;
        if (run.guessed && ctx.values.guess && !answered) { answered = true; ctx.set('guess', ctx.values.guess); }   // (the answer of the prediction: its option is written anew)
      }
      ctx.seek(run.t);   // (the clock above shows the time of the shot, also after one step at a time)
      moved = true;
    }
    const landing = () => { const p = at(run.land); return { R: run.v0 * run.land, v: Math.hypot(p.vx, p.vy) }; };
    function record() {
      const end = landing(), row = [run.h.toFixed(2), run.v0.toFixed(1), fix(run.land, 3), fix(run.land, 3), fix(end.R, 3), fix(end.v, 2)];
      const table = ctx.tables.table;
      if (table.rows.some((r) => r.join() === row.join())) return;
      table.add(row);
    }
    function energies(p) {   // (J) by the height of the ball above the sand
      const rise = (p.y - SAND - BALL) / U, kinetic = MASS * (p.vx * p.vx + p.vy * p.vy) / 2, potential = MASS * G * rise;
      return { kinetic, potential, sum: kinetic + potential };
    }

    // ---------- drawing ----------
    function draw() {
      const v = ctx.values, state = run.state, ready = state === 'ready', flying = state === 'run', h = ready ? height() : run.h, v0 = ready ? speed() : run.v0;
      const y0 = mouthY(h);
      rig.position.set(X0, y0, 0);
      const pulled = ready ? PULL * v0 : 0;   // (once shot, the knob has gone home)
      rod.scale.y = 0.35 + pulled; rod.position.x = -0.15 - 1.9 - (0.35 + pulled) / 2;
      knob.position.x = -0.15 - 1.9 - 0.35 - pulled - 0.2;
      jaws.forEach((jaw, k) => { jaw.position.x = (k ? 1 : -1) * (ready ? 0.2 : 0.34); });
      const p = ready ? { x: X0, y: y0, vx: 0, vy: 0 } : at(run.t);
      const sunk = state === 'done' ? BALL * 0.55 : 0;   // (in the sand)
      yellow.position.set(p.x, p.y - sunk, 0); red.position.set(X0, p.y - sunk, ZR);
      marksY.visible = marksR.visible = Boolean(v.marks);
      trails.visible = Boolean(v.path); if (v.path) drawTrails(paths);
      // the arrows, in the air only (held or in the sand, other forces act too)
      const c = yellow.position, vel = new T.Vector3(p.vx, p.vy, 0).multiplyScalar(PER_V);
      setArrow(AR.v, c, vel, flying && (v.velocity || v.parts));
      AR.v.material.opacity = v.parts ? 0.3 : 1;
      setArrow(AR.vx, c, new T.Vector3(p.vx * PER_V, 0, 0), flying && v.parts);
      setArrow(AR.vy, c, new T.Vector3(0, p.vy * PER_V, 0), flying && v.parts);
      setArrow(AR.g, c, new T.Vector3(0, -MASS * G * PER_F, 0), flying && v.force);
      setArrow(AR.gR, red.position, new T.Vector3(0, -MASS * G * PER_F, 0), flying && v.force);
      const lines = [];
      if (flying && v.parts) lines.push(c.clone().add(new T.Vector3(p.vx * PER_V, 0, 0)), c.clone().add(vel), c.clone().add(new T.Vector3(0, p.vy * PER_V, 0)), c.clone().add(vel));
      // the two axes through where the ball left, and the shadows of the ball on them
      shadowX.visible = shadowY.visible = Boolean(v.axes) && !ready;
      if (v.axes) {
        lines.push(new T.Vector3(X0, y0, 0), new T.Vector3(9.6, y0, 0), new T.Vector3(X0, y0, 0), new T.Vector3(X0, SAND + BALL, 0));
        shadowX.position.set(p.x, y0, 0); shadowY.position.set(X0, p.y - sunk, 0);
      }
      if (v.aim && !v.axes) lines.push(new T.Vector3(X0, y0, 0), new T.Vector3(9.6, y0, 0));   // (the launcher points level: its line is the x axis)
      // (advanced) without gravity the ball would go on along the aiming line, x0 + v0 t: it is below that by ½gt² — as far as the red ball has fallen
      const without = Boolean(v.aim) && ctx.advanced && !ready;
      ghosts.visible = without; ghosts.count = 0;
      if (without) {
        const times = []; for (let k = 1; k * MARK <= Math.min(run.t, run.land) + 1e-9; k++) times.push(k * MARK);
        if (flying && run.t > 1e-9 && (!times.length || run.t - times[times.length - 1] > 1e-6)) times.push(run.t);   // (and now, while in the air)
        piece.quaternion.identity(); piece.scale.set(1, 1, 1);
        for (const t of times) {
          const q = at(t), gx = X0 + run.v0 * t * U;
          piece.position.set(gx, y0, 0); piece.updateMatrix(); ghosts.setMatrixAt(ghosts.count++, piece.matrix);
          lines.push(new T.Vector3(gx, y0 - BALL, 0), new T.Vector3(q.x, q.y + BALL, 0));
        }
        ghosts.instanceMatrix.needsUpdate = true;
      }
      dashLines(lines);
      // the names of the arrows
      const name = (id, arrow, where, text) => { const one = L1[id]; one.l.show(arrow.visible); if (!arrow.visible) return; one.at.copy(where); one.l.write(text); };
      const tipOf = (a, vec, out = 0.25) => a.clone().add(vec).add(vec.clone().normalize().multiplyScalar(out));
      name('v', AR.v, tipOf(c, vel), '속도');
      name('vx', AR.vx, tipOf(c, new T.Vector3(p.vx, 0, 0)), sub('v', 'x'));
      name('vy', AR.vy, tipOf(c, new T.Vector3(0, p.vy || -1e-6, 0)), sub('v', 'y'));
      name('g', AR.g, tipOf(c, new T.Vector3(0, -1, 0).multiplyScalar(MASS * G * PER_F)), '중력 (= 알짜힘)');
      name('gR', AR.gR, tipOf(red.position, new T.Vector3(0, -1, 0).multiplyScalar(MASS * G * PER_F)), '중력');
      // what is set, always beside the launcher
      L1.speed.at.set(knob.position.x + X0, y0 + 0.3, 0); L1.speed.l.write(`<b>${v0.toFixed(1)} m/s</b>`); L1.speed.l.show(true);
      L1.height.at.set(POST.x - 0.2, y0 - 0.55, POST.z); L1.height.l.write(`높이 <b>${h.toFixed(2)} m</b>`); L1.height.l.show(true);
      L1.state.at.set(Math.min(p.x, 6.5), SAND + 1.0, 0); L1.state.l.write('두 공이 함께 닿음'); L1.state.l.show(state === 'done');
      // the energy bars and the values (held: as it will start; in the sand: as it was the moment it landed)
      const e = energies(ready ? { x: X0, y: y0, vx: v0, vy: 0 } : p);
      ctx.charts.energy.names = ['위치 에너지', '운동 에너지', '합']; ctx.charts.energy.groups = ['J'];
      ctx.charts.energy.set(0, [Math.max(0, e.potential), e.kinetic, e.sum]);
      L1.list.l.show(Boolean(v.numbers));
      if (v.numbers) {
        const out = tall() ? [] : [`처음 속력 ${v0.toFixed(1)} m/s · 던지는 높이 ${h.toFixed(2)} m`];   // (upright: the labels by the launcher say it)
        if (ready) out.push(`처음 속도: 수평 ${v0.toFixed(2)} m/s · 연직 0.00 m/s`);
        else {
          const t = Math.min(run.t, run.land);
          out.push(`시간 ${fix(t, 3)} s`, `수평 위치 ${it('x')} ${fix((p.x - X0) / U, 3)} m · 연직 위치 ${it('y')} ${fix((p.y - y0) / U, 3)} m`,
            `${sub('v', 'x')} ${fix(p.vx, 2)} m/s · ${sub('v', 'y')} ${fix(p.vy, 2)} m/s · 속력 ${fix(Math.hypot(p.vx, p.vy), 2)} m/s`);
          if (v.force && flying) out.push('공에 작용하는 힘: 중력뿐');
        }
        out.push(`${ready ? '던지는 순간의 에너지' : '에너지'}: 위치 ${fix(e.potential, 3)} J + 운동 ${fix(e.kinetic, 3)} J${tall() ? '<br>' : ' '}= 합 ${fix(e.sum, 3)} J`);
        if (ctx.advanced && v.aim && !ready) { const t = Math.min(run.t, run.land); out.push(`중력이 없다면 있을 곳보다 ½${it('gt')}² = ${fix(G * t * t / 2, 3)} m 아래 ${tall() ? '<br>' : ' '}(빨간 공이 떨어진 거리와 같음)`); }
        if (state === 'done') { const end = landing(); out.push(`<b>두 공이 함께 모래에 닿음 (${fix(run.land, 3)} s)</b>`, `수평 도달 거리 ${fix(end.R, 3)} m · 닿을 때의 속력 ${fix(end.v, 2)} m/s`); }
        L1.list.l.write(out.join('<br>'));
        if (tall()) L1.list.at.set(0.5, -0.3, 3.6); else L1.list.at.set(3.2, 9.0, -1.2);
      }
      // (advanced, with the values) the rules, above the board
      const rules = ctx.advanced && Boolean(v.numbers);
      L1.rule.l.show(rules);
      if (rules) {
        const t = landTime(h), out = [`걸린 시간(${it('t')}) = √(2 × 높이(${it('h')}) ÷ 중력 가속도(${it('g')}))`, `= √(2 × ${h.toFixed(2)} m ÷ 9.8 m/s²) = ${fix(t, 3)} s`,
          `수평 도달 거리(${it('R')}) = 처음 속력(${sub('v', '0')}) × 걸린 시간(${it('t')})`, `= ${v0.toFixed(1)} m/s × ${fix(t, 3)} s = ${fix(v0 * t, 3)} m`, '(반올림하기 전의 시간으로 계산)'];   // (3.0 × 0.319 is 0.957, but 3.0 × 0.3194 is 0.958)
        if (state === 'done') { const q = at(run.land); out.push(`닿을 때 속도의 방향: 수평면 아래로 ${(Math.atan2(-q.vy, q.vx) / RAD).toFixed(1)}°${tall() ? '<br>' : ' '}(tan ${it('θ')} = ${fix(-q.vy, 2)} ÷ ${fix(q.vx, 2)})`); }
        L1.rule.l.write(out.join('<br>'));
        if (tall()) L1.rule.at.set(1.2, 11.2, -1.35); else L1.rule.at.set(5.6, 9.45, -1.35);
      }
    }

    // ---------- handling ----------
    const ray = new T.Raycaster(), hit = new T.Vector3(), upright = new T.Plane(new T.Vector3(0, 0, 1), 0);
    const tool1 = {
      pick(r) {
        ray.ray.copy(r); world.updateMatrixWorld(true);
        const found = ray.intersectObjects([knob, barrel, clamp], false)[0];
        return found ? found.object.userData.grip : null;
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) {
        ctx.setPlaying(false);
        if (run.state !== 'ready') toReady();
        if (!r.intersectPlane(upright, hit)) return false;
        grab = { kind: grip.kind, from: hit.clone(), v: speed(), h: height() };
        return true;
      },
      move(r) {
        if (!grab || !r.intersectPlane(upright, hit)) return;
        if (grab.kind === 'speed') {   // back (to the left) is faster: 5 cm for each m/s
          const where = knob.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.6, 0));
          if (ctx.locked.has('speed')) { say('잠금', where); return; }
          const to = Math.max(1, Math.min(4, Math.round((grab.v + (grab.from.x - hit.x) / PULL) * 10) / 10));
          if (to !== speed()) ctx.set('speed', to);
          say(`처음 속력 ${speed().toFixed(1)} m/s`, where);
          return;
        }
        const where = clamp.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.7, 0));
        if (ctx.locked.has('height')) { say('잠금', where); return; }
        const to = Math.max(0.2, Math.min(0.8, Math.round((grab.h + (hit.y - grab.from.y) / U) * 100) / 100));
        if (to !== height()) ctx.set('height', to);
        say(`던지는 높이 ${height().toFixed(2)} m`, where);
      },
      end() {
        const shoot = grab && grab.kind === 'speed';
        grab = null; tip.show(false); moved = true;
        if (shoot) fire();   // (letting the knob go shoots)
      },
    };
    const level = {
      group: S1, labels: L1, tool: tool1, draw, toReady,
      ids: ['speed', 'height'],
      play(on) { if (!on) return; if (run.state === 'done') toReady(); if (run.state === 'ready') fire(); else ctx.seek(run.t); },   // (going on after a pause)
      tick: advance,
      action(id) {
        if (id === 'reset') toReady();
        if (id === 'step' && run.state === 'ready') { fire(false); advance(MARK); }   // (one step from held: shot, and the first step taken)
        if (id === 'step' && run.state === 'done' && !stopSoon) toReady();   // (not the step that has just landed it)
      },
    };

    // ====================================== thrown at an angle ======================================
    // The launcher is clamped to the left end of the bench and turns about the point O where the ball leaves it (its body
    // hangs out beyond the bench's end), and O is as high as the middle of a ball lying on the sand: so the ball comes
    // down at the height it was thrown from, as in the textbook (R = v₀² sin 2θ / g). A ring may be set up as a target.
    const S2 = new T.Group(); world.add(S2); S2.visible = false;
    const OX = -10.3, OY = SAND + BALL, FLOOR = -8.5 + BALL;   // O; the ball's middle lying on the floor, should it go over an end of the bench
    const SAND2 = [-10.12, 9.8];                               // the tray's sand, from the launcher's mouth to the bench's right end
    sandTray(S2, ...SAND2);
    ruledBoard(S2, -9.9, 9.8, -1.35, OX, OY - SAND);
    const angle = () => Math.round(ctx.values.angle);
    const body = () => bodyOf(ctx.values, ctx.advanced), drag = () => body().cd > 0;
    function setUnits() {   // light bodies have their energies written in mJ (a ping-pong ball thrown at 4 m/s has 0.022 J)
      const light = onAngled(ctx.values) && Boolean(body().light);
      const was = ENERGY.unit;
      ENERGY.unit = light ? 'mJ' : 'J'; ENERGY.k = light ? 1000 : 1;
      ctx.charts.energy.groups = [ENERGY.unit];
      const tenth = ctx.spec.menus.inquiry.find((item) => item.id === 'tenth');
      for (const k of [5, 6, 7]) tenth.columns[k].unit = ENERGY.unit;
      return was !== ENERGY.unit;
    }
    // the mount on the bench's end, the axle at O, a quarter protractor behind the launcher
    const mountParts = new T.Group();
    add(mountParts, box(0.3, 1.0, 0.5), M.dark, -10.15, -0.25, -0.75);
    add(mountParts, cyl(0.07, 0.07, 0.75, 12), M.steel, OX, OY, -0.45).rotation.x = Math.PI / 2;
    add(mountParts, box(0.3, 0.12, 0.12), M.steel, (OX - 10.15) / 2, OY, -0.75);
    S2.add(kit.mergeStatic(mountParts));
    const dial = kit.canvasTexture(512, 512, (g, w, h) => {   // centred at its lower left corner: 0° to the right, 90° up
      const r = w - 20;
      g.fillStyle = 'rgba(247,244,236,0.92)'; g.beginPath(); g.moveTo(0, h); g.arc(0, h, r, -Math.PI / 2, 0); g.closePath(); g.fill();
      g.strokeStyle = '#2b2f3a'; g.fillStyle = '#2b2f3a'; g.font = '600 34px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let d = 0; d <= 90; d += 5) {
        const a = d * RAD, long = d % 15 === 0 ? 60 : 32;
        g.lineWidth = d % 15 === 0 ? 4 : 2;
        g.beginPath(); g.moveTo(Math.cos(a) * r, h - Math.sin(a) * r); g.lineTo(Math.cos(a) * (r - long), h - Math.sin(a) * (r - long)); g.stroke();
        if (d % 30 === 0) g.fillText(`${d}°`, Math.cos(a) * (r - 100), h - Math.sin(a) * (r - 100));
      }
    });
    const DIAL = 1.4;
    add(S2, new T.PlaneGeometry(DIAL, DIAL), new T.MeshBasicMaterial({ map: dial, transparent: true, depthWrite: false }), OX + DIAL / 2, OY + DIAL / 2, -0.36, false);
    const rig2 = new T.Group(); S2.add(rig2); rig2.position.set(OX, OY, 0);   // turned about O; its −x runs back along the launcher
    const barrel2 = add(rig2, cyl(0.26, 0.26, 1.9, 24), M.barrel, -0.15 - 0.95, 0, 0); barrel2.rotation.z = Math.PI / 2; barrel2.userData.grip = { kind: 'angle' };
    add(rig2, new T.TorusGeometry(0.26, 0.04, 8, 24), M.steel, -0.15, 0, 0).rotation.y = Math.PI / 2;
    const rod2 = add(rig2, cyl(0.04, 0.04, 1, 10), M.steel, 0, 0, 0); rod2.rotation.z = Math.PI / 2;
    const knob2 = add(rig2, new T.SphereGeometry(0.22, 20, 14), M.knob, 0, 0, 0); knob2.userData.grip = { kind: 'speed' };
    const ball2 = add(S2, new T.SphereGeometry(BALL, 24, 18), M.yellow, 0, 0, 0);
    // (advanced) the other bodies; a shuttlecock sits in a little cup on the launcher's mouth and flies cork first
    const golf = add(S2, new T.SphereGeometry(BODIES.golf.r, 24, 18), mat(0xf4f3ee), 0, 0, 0), pingpong = add(S2, new T.SphereGeometry(BODIES.pingpong.r, 24, 18), mat(0xf29a4a), 0, 0, 0);
    const shuttle = new T.Group(); S2.add(shuttle);
    add(shuttle, new T.SphereGeometry(0.12, 18, 12), mat(0xf4f1e6), 0, 0, 0);
    const skirt = add(shuttle, new T.CylinderGeometry(BODIES.shuttle.r, 0.1, 0.55, 20, 1, true), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.85, side: T.DoubleSide }), -0.12 - 0.275, 0, 0);
    skirt.rotation.z = Math.PI / 2;
    const BODY_MESH = { ideal: ball2, steel: ball2, golf, pingpong, shuttle };
    const cup = add(rig2, cyl(0.3, 0.2, 0.12, 20, 1, true), M.steel, 0.02, 0, 0); cup.rotation.z = -Math.PI / 2; cup.visible = false;
    // the target: a thin ring 12 cm across, standing across the flight, held from behind on an arm and a post
    const RING = 0.6, WIRE = 0.025, pass = () => RING - WIRE - body().r, touch = () => WIRE + body().r;   // the ball goes through if its middle is within pass() of the ring's
    const ringG = new T.Group(); S2.add(ringG); ringG.visible = false;
    const hoop = add(ringG, new T.TorusGeometry(RING, WIRE, 10, 48), mat(0xd9584a), 0, 0, 0); hoop.rotation.y = Math.PI / 2;
    // (seen from the front the ring is almost edge on: a faint disc in it shows where it is)
    const pane = add(ringG, new T.CircleGeometry(RING - WIRE, 40), new T.MeshBasicMaterial({ color: 0xd9584a, transparent: true, opacity: 0.18, side: T.DoubleSide, depthWrite: false }), 0, 0, 0, false); pane.rotation.y = Math.PI / 2;
    const ringArm = add(ringG, box(0.05, 0.05, 0.42), M.steel, 0, 0, -RING - 0.21);
    const ringPost = add(ringG, cyl(0.04, 0.04, 1, 10), M.steel, 0, 0, -RING - 0.42);
    const ringFoot = add(ringG, cyl(0.25, 0.25, 0.06, 20), M.base, 0, 0, -RING - 0.42);
    for (const m of [hoop, pane, ringArm, ringPost, ringFoot]) m.userData.grip = { kind: 'ring' };
    const ring = { x: 1.0, y: 0.3 };   // its middle, from O (m)
    const marks2 = marksOf(markYellow), trails2 = trailsOf(), ghosts2 = marksOf(ghostInk); S2.add(marks2, trails2, ghosts2);
    const AR2 = { v: arrowOf(0x2f6fd6, 0.035), vx: arrowOf(0x2f6fd6, 0.03), vy: arrowOf(0x2f6fd6, 0.03), g: arrowOf(0x2e9d5b, 0.035), air: arrowOf(0xe0912f, 0.035), net: arrowOf(0x8a4fc4, 0.04) };
    for (const a of Object.values(AR2)) S2.add(a);
    const shadowX2 = add(S2, new T.SphereGeometry(0.09, 14, 10), shadowInk, 0, 0, 0, false), shadowY2 = add(S2, new T.SphereGeometry(0.09, 14, 10), shadowInk, 0, 0, 0, false);
    const L2 = labelSet([['speed', false, 0.3], ['angle', false, 0], ['state', false, 0.35], ['ring', false, -0.1], ['peak', false, 0.1], ['reach', false, -0.05],
      ['v', false, 0.05], ['vx', false, 0.05], ['vy', false, -0.05], ['g', false, -0.05], ['air', false, 0.05], ['net', false, 0.05], ['list', true, -0.01], ['rule', true, 0], ['ideal', false, 0.1]]);

    // ---------- the flight ----------
    // Worked out by the rule, stretch by stretch: one stretch from O; if it meets the ring's wire, it bounces off (an
    // elastic collision with the fixed wire: the part of the velocity along the line between their middles turns round)
    // and a new stretch starts there. A stretch is { t0, x0, y0, vx, vy } (s, units, m/s).
    const shot = { state: 'ready', t: 0, v0: 3, th: 45, segs: [], path: null, contactT: null, land: 0, top: null, crossing: null, bounced: false, lx: 0, onFloor: false, marks: 0, next: 0, ended: false, tenth: 0 };
    let runs2 = [], paths2 = [];
    const reached = new Map();   // angle → reach (m), at the speed in use
    let reachKey = null;
    function segAt(seg, t) { const s = t - seg.t0; return { x: seg.x0 + seg.vx * s * U, y: seg.y0 + (seg.vy * s - G * s * s / 2) * U, vx: seg.vx, vy: seg.vy - G * s }; }
    function at2(t) {
      if (!shot.segs.length) return { x: OX, y: OY, vx: 0, vy: 0 };   // (nothing shot yet)
      const tt = Math.min(Math.max(0, t), shot.land);
      if (shot.path) {   // (with air resistance: between the stepped samples)
        const P = shot.path;
        let lo = 0, hi = P.length - 1;
        while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (P[mid].t <= tt) lo = mid; else hi = mid; }
        const a = P[lo], b = P[hi], q = b.t > a.t ? Math.min(1, Math.max(0, (tt - a.t) / (b.t - a.t))) : 0;
        return { x: OX + (a.x + (b.x - a.x) * q) * U, y: OY + (a.y + (b.y - a.y) * q) * U, vx: a.vx + (b.vx - a.vx) * q, vy: a.vy + (b.vy - a.vy) * q };
      }
      let seg = shot.segs[0];
      for (const one of shot.segs) if (one.t0 <= tt + 1e-12) seg = one;
      return segAt(seg, tt);
    }
    function downTo(seg, level) {   // the time (s, from the stretch's start) at which it comes down to the height level (units)
      const a = G / 2, b = -seg.vy, c = (level - seg.y0) / U;   // ½g s² − vy s + (level − y0) = 0, the later root
      const disc = b * b - 4 * a * c;
      return disc < 0 ? 0 : (-b + Math.sqrt(disc)) / (2 * a);
    }
    function contact(seg, from, until) {   // the first time in (from, until] that the ball touches the ring's wire, and where
      if (!ctx.values.target) return null;
      const cx = OX + ring.x * U, cs = [OY + ring.y * U + RING, OY + ring.y * U - RING];
      const gap = (t) => { const p = segAt(seg, t); return Math.min(...cs.map((cy) => Math.hypot(p.x - cx, p.y - cy))) - touch(); };
      let a = from, ga = gap(a);
      for (let t = from + 0.0005; t <= until + 1e-9; t += 0.0005) {
        const gt = gap(t);
        if (ga > 0 && gt <= 0) {
          let lo = a, hi = t;
          for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (gap(mid) > 0) lo = mid; else hi = mid; }
          const p = segAt(seg, hi), cy = cs.reduce((best, y) => (Math.abs(p.y - y) < Math.abs(p.y - best) ? y : best));
          return { t: hi, p, n: new T.Vector2(p.x - cx, p.y - cy).normalize() };
        }
        a = t; ga = gt;
      }
      return null;
    }
    // (advanced) with air resistance: stepped (fourth-order Runge–Kutta, 0.5 ms), in metres from O; the moments when the
    // ball meets the wire, is highest, crosses the ring's plane and comes down are found between two steps
    function planDrag() {
      const b = body(), k = 0.5 * RHO * b.cd * Math.PI * (b.r / U) ** 2 / b.m, th = shot.th * RAD, v0 = shot.v0, H = 0.0005;
      const rate = (q) => { const sp = Math.hypot(q.vx, q.vy); return { x: q.vx, y: q.vy, vx: -k * sp * q.vx, vy: -G - k * sp * q.vy }; };
      const on = (q, d, h) => ({ t: q.t + h, x: q.x + d.x * h, y: q.y + d.y * h, vx: q.vx + d.vx * h, vy: q.vy + d.vy * h });
      const rk = (q, h) => {
        const k1 = rate(q), k2 = rate(on(q, k1, h / 2)), k3 = rate(on(q, k2, h / 2)), k4 = rate(on(q, k3, h));
        const mean = (c) => (k1[c] + 2 * k2[c] + 2 * k3[c] + k4[c]) / 6;
        return { t: q.t + h, x: q.x + mean('x') * h, y: q.y + mean('y') * h, vx: q.vx + mean('vx') * h, vy: q.vy + mean('vy') * h };
      };
      const tubes = [ring.y + RING / U, ring.y - RING / U], reach = touch() / U, aimed = Boolean(ctx.values.target);
      const gap = (q) => (aimed ? Math.min(...tubes.map((cy) => Math.hypot(q.x - ring.x, q.y - cy))) - reach : 1);
      const xMin = -0.03, xMax = (SAND2[1] - OX) / U, floorY = (FLOOR - OY) / U;
      let q = { t: 0, x: 0, y: 0, vx: v0 * Math.cos(th), vy: v0 * Math.sin(th) }, bounces = 0;
      const path = [q];
      Object.assign(shot, { bounced: false, contactT: null, top: null, crossing: null, onFloor: false });
      for (let i = 0; i < 40000; i++) {
        const n = rk(q, H);
        if (aimed && bounces < 4 && gap(q) > 0 && gap(n) <= 0) {   // the wire: found by halving the step, then the bounce
          let lo = 0, hi = H;
          for (let j = 0; j < 40; j++) { const mid = (lo + hi) / 2; if (gap(rk(q, mid)) > 0) lo = mid; else hi = mid; }
          const c = rk(q, hi), cy = tubes.reduce((best, y) => (Math.abs(c.y - y) < Math.abs(c.y - best) ? y : best));
          const len = Math.hypot(c.x - ring.x, c.y - cy), nx = (c.x - ring.x) / len, ny = (c.y - cy) / len, dot = c.vx * nx + c.vy * ny;
          if (dot < 0) { c.vx -= 2 * dot * nx; c.vy -= 2 * dot * ny; if (!shot.bounced) shot.contactT = c.t; shot.bounced = true; bounces++; }
          path.push(c); q = c; continue;
        }
        if (!shot.top && !shot.bounced && q.vy > 0 && n.vy <= 0) { const w = q.vy / (q.vy - n.vy); shot.top = { t: q.t + w * H, H: q.y + w * (n.y - q.y) }; }
        if (aimed && !shot.crossing && !shot.bounced && q.x < ring.x && n.x >= ring.x) { const w = (ring.x - q.x) / (n.x - q.x); shot.crossing = { t: q.t + w * H, dy: q.y + w * (n.y - q.y) - ring.y }; }
        const off = n.x < xMin || n.x > xMax, level = off ? floorY : 0;
        if (n.vy < 0 && n.y <= level) {
          const w = (q.y - level) / (q.y - n.y), e = on(q, { x: (n.x - q.x) / H, y: (n.y - q.y) / H, vx: (n.vx - q.vx) / H, vy: (n.vy - q.vy) / H }, w * H);
          e.y = level; path.push(e); shot.onFloor = off;
          break;
        }
        path.push(n); q = n;
      }
      shot.path = path; shot.land = path[path.length - 1].t; shot.lx = OX + path[path.length - 1].x * U;
      shot.segs = [{ t0: 0, x0: OX, y0: OY, vx: v0 * Math.cos(th), vy: v0 * Math.sin(th) }];   // (the start, for the values)
    }
    function plan() {   // the whole flight, worked out as the ball leaves
      if (drag()) { planDrag(); return; }
      shot.path = null;
      const th = shot.th * RAD, v0 = shot.v0;
      shot.segs = [{ t0: 0, x0: OX, y0: OY, vx: v0 * Math.cos(th), vy: v0 * Math.sin(th) }];
      shot.bounced = false; shot.onFloor = false;
      let land = 0;
      for (let k = 0; k < 4; k++) {
        const seg = shot.segs[shot.segs.length - 1];
        let level = OY, s = downTo(seg, level);
        const xEnd = segAt(seg, seg.t0 + s).x;
        if (xEnd < OX - 0.3 || xEnd > SAND2[1]) { level = FLOOR; s = downTo(seg, level); shot.onFloor = true; } else shot.onFloor = false;
        land = seg.t0 + s;
        const hitAt = contact(seg, seg.t0 + (k ? 0.002 : 0), land);
        if (!hitAt) break;
        // bounce: v' = v − 2 (v·n) n
        const p = hitAt.p, dot = p.vx * hitAt.n.x + p.vy * hitAt.n.y;
        if (dot >= 0) break;   // (moving away already)
        shot.segs.push({ t0: hitAt.t, x0: p.x, y0: p.y, vx: p.vx - 2 * dot * hitAt.n.x, vy: p.vy - 2 * dot * hitAt.n.y });
        shot.bounced = true;
      }
      shot.land = land;
      const first = shot.segs[0], tTop = first.vy / G;   // the top: in the first stretch, unless the wire was met before it
      shot.top = first.vy > 0 && (shot.segs.length === 1 || tTop <= shot.segs[1].t0) ? { t: tTop, H: first.vy * first.vy / (2 * G) } : null;
      // through the ring: where the first stretch crosses its plane, if the wire was not met before that
      shot.crossing = null;
      if (ctx.values.target && first.vx > 1e-9) {
        const tc = ring.x / first.vx;
        if (tc <= land && (shot.segs.length === 1 || tc < shot.segs[1].t0)) shot.crossing = { t: tc, dy: (segAt(first, tc).y - OY) / U - ring.y };
      }
      shot.lx = at2(land).x;
      shot.contactT = shot.bounced ? shot.segs[1].t0 : null;
    }
    function verdict() {   // what happened at the target (once the ball has gone past it, or landed)
      if (!ctx.values.target) return '—';
      if (shot.bounced && shot.contactT <= shot.t + 1e-9) return '테에 맞아 튕김';
      if (!shot.crossing) return shot.state === 'done' ? '과녁에 못 미침' : '';
      if (shot.crossing.t > shot.t + 1e-9) return '';
      const cm = Math.round(Math.abs(shot.crossing.dy) * 100);
      if (Math.abs(shot.crossing.dy) * U <= 0.15) return '한가운데로 통과';
      if (Math.abs(shot.crossing.dy) * U < pass()) return '통과';
      return `빗나감 (${cm} cm ${shot.crossing.dy > 0 ? '위' : '아래'})`;
    }
    const clearShot = () => { for (const q of ['eP', 'eK', 'eE', 'eA', 'xP', 'xK', 'xE', 'xA']) ctx.traces[q].clear(); ctx.tables.tenth.clear(); };
    const reachKeyNow = () => `${speed()}/${body().name}/${drag()}`;
    function toReady2() {
      if (shot.state === 'run') { runs2.shift(); paths2.shift(); refill2(); clearShot(); }   // (a shot taken back before it landed is not kept)
      Object.assign(shot, { state: 'ready', t: 0, v0: speed(), th: angle(), marks: 0, next: 0, ended: false, tenth: 0 });
      marks2.count = 0; ctx.seek(0); moved = true;
      if (setUnits()) clearShot();   // (the values written in the other unit)
      // (the reach at each angle belongs to one speed and one body: another one starts it afresh, as the rule's curve does)
      if (reachKey !== null && reachKey !== reachKeyNow()) { reached.clear(); ctx.traces.reach.clear(); reachKey = null; }
      lawCurve();
    }
    function fire2(play = true) {
      if (shot.state !== 'ready') toReady2();
      Object.assign(shot, { state: 'run', t: 0, v0: speed(), th: angle(), marks: 0, next: 0, ended: false, tenth: 0 });
      plan();
      ctx.seek(0);
      runs2.unshift({ t: [], x: [], y: [], vx: [], vy: [] }); runs2 = runs2.slice(0, 3);
      paths2.unshift([]); paths2 = paths2.slice(0, TRAILS);
      setUnits(); clearShot();
      refill2(); sample2(); mark2();
      if (play) ctx.setPlaying(true);
      moved = true;
    }
    function refill2() {
      ['x', 'y', 'vx', 'vy'].forEach((q) => [0, 1, 2].forEach((k) => {
        const trace = ctx.traces[`a${q}${k}`]; trace.clear();
        const one = runs2[k];
        if (one) one.t.forEach((t, i) => trace.add(t, one[q][i]));
      }));
    }
    // (in ENERGY's unit) the kinetic and potential energies, their sum, and (with air resistance) what has gone to the air
    const energies2 = (p, v0 = shot.v0) => {
      const m = body().m, k = ENERGY.k, kinetic = m * (p.vx * p.vx + p.vy * p.vy) / 2 * k, potential = m * G * (p.y - OY) / U * k, sum = kinetic + potential;
      return { kinetic, potential, sum, air: drag() ? Math.max(0, m * v0 * v0 / 2 * k - sum) : 0 };
    };
    function sample2() {   // the graphs every SAMPLE s and at the landing; the table every 0.1 s and at the landing
      const one = runs2[0];
      while (!shot.ended) {
        const t = Math.min(shot.next * SAMPLE, shot.land);
        if (t > shot.t + 1e-9) break;
        const p = at2(t), vals = { x: (p.x - OX) / U, y: (p.y - OY) / U, vx: p.vx, vy: p.vy }, e = energies2(p);
        one.t.push(t); for (const q of ['x', 'y', 'vx', 'vy']) { one[q].push(vals[q]); ctx.traces[`a${q}0`].add(t, vals[q]); }
        ctx.traces.eP.add(t, e.potential); ctx.traces.eK.add(t, e.kinetic); ctx.traces.eE.add(t, e.sum);
        if (drag()) ctx.traces.eA.add(t, e.air);
        ctx.traces.xP.add(vals.x, e.potential); ctx.traces.xK.add(vals.x, e.kinetic); ctx.traces.xE.add(vals.x, e.sum); if (drag()) ctx.traces.xA.add(vals.x, e.air);
        paths2[0].push(new T.Vector3(p.x, p.y, 0));
        if (t >= shot.land) shot.ended = true; else shot.next++;
      }
      while (shot.tenth >= 0) {
        const t = Math.min(shot.tenth * 0.1, shot.land);
        if (t > shot.t + 1e-9) break;
        const p = at2(t), e = energies2(p), k3 = fix(e.kinetic, 3), p3 = fix(e.potential, 3);
        ctx.tables.tenth.add([fix(t, 3), fix((p.x - OX) / U, 3), fix((p.y - OY) / U, 3), fix(p.vx, 2), fix(p.vy, 2), k3, p3, fix(e.sum, 3)]   /* (the sum itself, not the sum of the two as written: 0.6125 J would be written 0.612 or 0.613 by turns) */);
        shot.tenth = t >= shot.land - 1e-12 ? -1 : shot.tenth + 1;
      }
    }
    function mark2() {
      while (shot.marks * MARK <= Math.min(shot.t, shot.land) + 1e-9 && shot.marks < 40) {
        const p = at2(shot.marks * MARK);
        piece.quaternion.identity(); piece.scale.set(1, 1, 1); piece.position.set(p.x, p.y, 0); piece.updateMatrix(); marks2.setMatrixAt(shot.marks, piece.matrix);
        shot.marks++;
      }
      marks2.count = shot.marks; marks2.instanceMatrix.needsUpdate = true;
    }
    function advance2(dt) {
      if (shot.state !== 'run') { ctx.seek(shot.t); return; }
      shot.t = Math.min(shot.t + dt, shot.land);
      sample2(); mark2();
      if (shot.t >= shot.land - 1e-12) { shot.state = 'done'; record2(); stopSoon = true; }
      ctx.seek(shot.t);
      moved = true;
    }
    function record2() {
      const R = (shot.lx - OX) / U, row = [String(shot.th), shot.v0.toFixed(1), shot.top ? fix(shot.top.H, 3) : '—', shot.top ? fix(shot.top.t, 3) : '—', fix(shot.land, 3), shot.bounced || shot.onFloor ? '—' : fix(R, 3), verdict(), drag() || !ctx.advanced ? body().name : '쇠공 (저항 무시)'];
      const table = ctx.tables.table2;
      if (!table.rows.some((r) => r.join() === row.join())) table.add(row);
      if (shot.bounced || shot.onFloor) return;
      // the reach at this angle (at one speed and with one body: a new speed or body starts the record afresh)
      const key = reachKeyNow();
      if (reachKey !== key) { reached.clear(); reachKey = key; }
      reached.set(shot.th, R);
      const trace = ctx.traces.reach; trace.clear();
      [...reached.keys()].sort((a, b) => a - b).forEach((a) => trace.add(a, reached.get(a)));
    }
    function lawCurve() {   // (advanced) R = v₀² sin 2θ / g at the speed set, on the graph of the reach against the angle
      const trace = ctx.traces.reachLaw; trace.clear();
      if (!ctx.advanced) return;
      const v0 = shot.state === 'ready' ? speed() : shot.v0;
      for (let a = 0; a <= 90; a++) trace.add(a, v0 * v0 * Math.sin(2 * a * RAD) / G);
    }
    // (inquiry) the five angles of the textbook's figure, one after the other at the speed in use
    let sweep = null, selfPause = false;   // (selfPause: the scene itself pausing or shooting, not the user)
    function startSweep() {
      if (ctx.locked.has('angle')) { say('던지는 각도가 잠겨 있습니다', new T.Vector3(OX + 0.4, OY + 2.4, 0)); tip.show(true); setTimeout(() => { tip.show(false); moved = true; }, 1600); return; }
      selfPause = true; ctx.setPlaying(false); selfPause = false;
      if (!ctx.values.path) ctx.set('path', true);
      sweep = { list: [15, 30, 45, 60, 75], k: 0, wait: 0 };
      nextSweep();
    }
    function nextSweep() {
      const a = sweep.list[sweep.k];
      selfPause = true; sweep.own = true; ctx.set('angle', a); sweep.own = false;
      fire2(); selfPause = false;
    }

    // ---------- drawing ----------
    function draw2() {
      const v = ctx.values, state = shot.state, ready = state === 'ready', flying = state === 'run', v0 = ready ? speed() : shot.v0, th = (ready ? angle() : shot.th) * RAD;
      const dir = new T.Vector3(Math.cos(th), Math.sin(th), 0);
      rig2.rotation.z = th;
      const pulled = ready ? PULL * v0 : 0;
      rod2.scale.y = 0.35 + pulled; rod2.position.x = -0.15 - 1.9 - (0.35 + pulled) / 2;
      knob2.position.x = -0.15 - 1.9 - 0.35 - pulled - 0.2;
      const p = ready ? { x: OX, y: OY, vx: 0, vy: 0 } : at2(shot.t);
      const home = state === 'done' && shot.th >= 80 && Math.abs(shot.lx - OX) < 0.3;   // (thrown straight up: back into the launcher's mouth)
      const b = body(), id = Object.keys(BODY_MESH).find((key) => BODIES[key] === b), proj = BODY_MESH[id], airy = drag();
      for (const mesh of new Set(Object.values(BODY_MESH))) mesh.visible = mesh === proj;
      cup.visible = id === 'shuttle';
      const sunk = state === 'done' && !home && !shot.onFloor ? b.r * 0.55 : 0;
      proj.position.set(p.x, p.y - sunk, 0);
      if (proj === shuttle) shuttle.rotation.z = ready || (Math.abs(p.vx) + Math.abs(p.vy) < 1e-6) ? th : Math.atan2(p.vy, p.vx);   // (cork first, along its flight)
      ringG.visible = Boolean(v.target);
      if (v.target) {
        const cx = OX + ring.x * U, cy = OY + ring.y * U;
        hoop.position.set(cx, cy, 0); pane.position.set(cx, cy, 0); ringArm.position.set(cx, cy, -RING - 0.21);
        ringPost.position.set(cx, cy / 2, -RING - 0.42); ringPost.scale.y = cy; ringFoot.position.set(cx, 0.03, -RING - 0.42);
      }
      marks2.visible = Boolean(v.marks);
      trails2.visible = Boolean(v.path); if (v.path) drawTrails(paths2, trails2);
      const c = proj.position, vel = new T.Vector3(p.vx, p.vy, 0).multiplyScalar(PER_V);
      setArrow(AR2.v, c, vel, flying && (v.velocity || v.parts));
      AR2.v.material.opacity = v.parts ? 0.3 : 1;
      setArrow(AR2.vx, c, new T.Vector3(p.vx * PER_V, 0, 0), flying && v.parts);
      setArrow(AR2.vy, c, new T.Vector3(0, p.vy * PER_V, 0), flying && v.parts);
      // the forces (in the air only): gravity; with air resistance also the air's push against the motion, and the two together.
      // With air resistance the arrows are scaled so that the weight is 10 cm (a ping-pong ball's weight is 0.026 N)
      const perF = airy ? 1 / (b.m * G) : PER_F, kAir = 0.5 * RHO * b.cd * Math.PI * (b.r / U) ** 2, sp = Math.hypot(p.vx, p.vy);
      const fG = new T.Vector3(0, -b.m * G, 0), fAir = new T.Vector3(-kAir * sp * p.vx, -kAir * sp * p.vy, 0);
      setArrow(AR2.g, c, fG.clone().multiplyScalar(perF), flying && v.force);
      setArrow(AR2.air, c, fAir.clone().multiplyScalar(perF), flying && v.force && airy);
      setArrow(AR2.net, c, fG.clone().add(fAir).multiplyScalar(perF), flying && v.force && airy);
      const lines = [];
      if (flying && v.parts) lines.push(c.clone().add(new T.Vector3(p.vx * PER_V, 0, 0)), c.clone().add(vel), c.clone().add(new T.Vector3(0, p.vy * PER_V, 0)), c.clone().add(vel));
      shadowX2.visible = shadowY2.visible = Boolean(v.axes) && !ready;
      if (v.axes) {
        lines.push(new T.Vector3(OX, OY, 0), new T.Vector3(9.7, OY, 0), new T.Vector3(OX, OY, 0), new T.Vector3(OX, OY + 9, 0));
        shadowX2.position.set(p.x, OY, 0); shadowY2.position.set(OX, p.y - sunk, 0);
      }
      if (v.aim) lines.push(new T.Vector3(OX, OY, 0), new T.Vector3(OX, OY, 0).addScaledVector(dir, Math.min(9 / Math.max(1e-3, Math.sin(th)), (9.7 - OX) / Math.max(1e-3, Math.cos(th)))));   // (to the board's top or the bench's end)
      // (advanced, no air resistance) without gravity the ball would go on along the aiming line: it is below that by ½gt²
      const without = Boolean(v.aim) && ctx.advanced && !airy && !ready;
      ghosts2.visible = without; ghosts2.count = 0;
      if (without) {
        const times = []; for (let k = 1; k * MARK <= Math.min(shot.t, shot.contactT ?? shot.land) + 1e-9; k++) times.push(k * MARK);
        piece.quaternion.identity(); piece.scale.set(1, 1, 1);
        for (const t of times) {
          const q = at2(t), gx = OX + shot.v0 * Math.cos(th) * t * U, gy = OY + shot.v0 * Math.sin(th) * t * U;
          piece.position.set(gx, gy, 0); piece.updateMatrix(); ghosts2.setMatrixAt(ghosts2.count++, piece.matrix);
          lines.push(new T.Vector3(gx, gy - BALL, 0), new T.Vector3(q.x, q.y + BALL, 0));
        }
        ghosts2.instanceMatrix.needsUpdate = true;
      }
      // (advanced, with air resistance) the path it would take without it, dashed
      L2.ideal.l.show(airy && !ready);
      if (airy && !ready) {
        const vx = shot.v0 * Math.cos(th), vy = shot.v0 * Math.sin(th), end = 2 * vy / G;
        L2.ideal.at.set(OX + vx * (vy / G) * U, OY + vy * vy / (2 * G) * U + 0.15, 0); L2.ideal.l.write('공기 저항이 없을 때');
        let last = new T.Vector3(OX, OY, 0);
        for (let t = 0.02; t < end + 0.02; t += 0.02) { const s2 = Math.min(t, end), next = new T.Vector3(OX + vx * s2 * U, OY + (vy * s2 - G * s2 * s2 / 2) * U, 0); lines.push(last, next); last = next; }
      }
      // (the top and the reach) once the ball has been there
      const peakOn = Boolean(v.peak) && !ready;
      const topSeen = peakOn && shot.top && shot.t >= shot.top.t - 1e-9, reachSeen = peakOn && state === 'done' && !shot.bounced && !shot.onFloor;
      if (topSeen) { const q = at2(shot.top.t); lines.push(new T.Vector3(q.x, OY, 0), new T.Vector3(q.x, q.y, 0)); L2.peak.at.set(q.x, q.y + 0.25, 0); L2.peak.l.write(`최고점 높이 <b>${fix(shot.top.H, 3)} m</b>`); }
      L2.peak.l.show(Boolean(topSeen));
      if (reachSeen) { lines.push(new T.Vector3(OX, OY - 0.05, 0.5), new T.Vector3(shot.lx, OY - 0.05, 0.5)); L2.reach.at.set((OX + shot.lx) / 2, OY - 0.1, 0.9); L2.reach.l.write(`수평 도달 거리 <b>${fix((shot.lx - OX) / U, 3)} m</b>`); }
      L2.reach.l.show(Boolean(reachSeen));
      dashLines(lines);
      const name = (id, arrow, where, text) => { const one = L2[id]; one.l.show(arrow.visible); if (!arrow.visible) return; one.at.copy(where); one.l.write(text); };
      const tipOf = (a, vec, out = 0.25) => a.clone().add(vec).add(vec.clone().normalize().multiplyScalar(out));
      name('v', AR2.v, tipOf(c, vel), '속도');
      name('vx', AR2.vx, tipOf(c, new T.Vector3(p.vx || 1e-6, 0, 0)), sub('v', 'x'));
      name('vy', AR2.vy, tipOf(c, new T.Vector3(0, p.vy || -1e-6, 0)), sub('v', 'y'));
      name('g', AR2.g, tipOf(c, fG.clone().multiplyScalar(perF)), airy ? '중력' : '중력 (= 알짜힘)');
      name('air', AR2.air, tipOf(c, fAir.clone().multiplyScalar(perF)), '공기 저항력');
      name('net', AR2.net, tipOf(c, fG.clone().add(fAir).multiplyScalar(perF)), '알짜힘 (중력 + 공기 저항력)');
      // always: the speed by the knob, the angle by the protractor; the ring's place; what became of the shot
      L2.speed.at.copy(knob2.getWorldPosition(new T.Vector3())).add(new T.Vector3(0, 0.35, 0)); L2.speed.l.write(`<b>${v0.toFixed(1)} m/s</b>`); L2.speed.l.show(true);
      L2.angle.at.set(OX + 1.75 * Math.cos(th / 2), OY + 1.75 * Math.sin(th / 2), 0); L2.angle.l.write(`<b>${Math.round(th / RAD)}°</b>`); L2.angle.l.show(true);
      L2.ring.at.set(OX + ring.x * U, OY + ring.y * U - RING - 0.1, 0); L2.ring.l.write(verdict() || `과녁 (${fix(ring.x, 2)} m, ${fix(ring.y, 2)} m)`); L2.ring.l.show(Boolean(v.target));
      L2.state.at.set(Math.min(Math.max(shot.lx, OX + 1.2), 8), OY + 0.45, 0); L2.state.l.write(home ? '발사대 입구로 되돌아옴' : shot.onFloor ? '실험대 밖으로 떨어짐' : '모래에 닿음');
      L2.state.l.show(state === 'done');
      const e = energies2(ready ? { x: OX, y: OY, vx: v0 * Math.cos(th), vy: v0 * Math.sin(th) } : p, v0), EU = ENERGY.unit;
      ctx.charts.energy.names = airy ? ['위치 에너지', '운동 에너지', '합', '공기로'] : ['위치 에너지', '운동 에너지', '합'];
      ctx.charts.energy.set(0, airy ? [Math.max(0, e.potential), e.kinetic, e.sum, e.air] : [Math.max(0, e.potential), e.kinetic, e.sum]);
      L2.list.l.show(Boolean(v.numbers));
      let values = [];
      if (v.numbers) {
        const brief = ctx.advanced && !ready;   // (advanced, in the air: the rules follow, so the start is left to the labels by the launcher)
        const out = tall() || brief ? [] : [`처음 속력 ${v0.toFixed(1)} m/s · 던지는 각도 ${Math.round(th / RAD)}°`];
        if (!brief) out.push(`처음 속도: 수평 ${sub('v', '0')} cos ${it('θ')} = ${fix(v0 * Math.cos(th), 2)} m/s${tall() ? '<br>' : ' · '}연직 ${sub('v', '0')} sin ${it('θ')} = ${fix(v0 * Math.sin(th), 2)} m/s`);
        if (!ready) {
          out.push(`시간 ${fix(Math.min(shot.t, shot.land), 3)} s`, `수평 위치 ${it('x')} ${fix((p.x - OX) / U, 3)} m · 연직 위치 ${it('y')} ${fix((p.y - OY) / U, 3)} m`,
            `${sub('v', 'x')} ${fix(p.vx, 2)} m/s · ${sub('v', 'y')} ${fix(p.vy, 2)} m/s · 속력 ${fix(Math.hypot(p.vx, p.vy), 2)} m/s`);
          if (v.force && flying) out.push(airy ? `작용하는 힘: 중력 ${fix(b.m * G, 3)} N, 공기 저항력 ${fix(kAir * sp * sp, 3)} N${tall() ? '<br>' : ' '}(무게의 ${fix(kAir * sp * sp / (b.m * G), 2)}배)` : '공에 작용하는 힘: 중력뿐');
        }
        const br = tall() ? '<br>' : ' ';   // (upright: long lines in two)
        out.push(`${ready ? '던지는 순간의 에너지' : '에너지'}: 위치 ${fix(e.potential, 3)} ${EU} + 운동 ${fix(e.kinetic, 3)} ${EU}${br}= 합 ${fix(e.sum, 3)} ${EU}`);
        if (airy && !ready) out.push(`공기로 옮겨 간 에너지 ${fix(e.air, 3)} ${EU} (처음 ${fix(e.sum + e.air, 3)} ${EU})`);
        if (ctx.advanced && v.aim && !airy && !ready) { const t = Math.min(shot.t, shot.contactT ?? shot.land); out.push(`중력이 없다면 있을 곳보다 ½${it('gt')}² = ${fix(G * t * t / 2, 3)} m 아래`); }
        if (!ready && shot.top && shot.t >= shot.top.t - 1e-9) out.push(`최고점: 높이 ${fix(shot.top.H, 3)} m (${fix(shot.top.t, 3)} s)${tall() ? '<br>' : ' · '}속력 ${fix(Math.abs(at2(shot.top.t).vx), 2)} m/s (수평)`);
        if (state === 'done' && !shot.bounced && !shot.onFloor) out.push(`<b>모래에 닿음 (${fix(shot.land, 3)} s)</b> · 수평 도달 거리 ${fix((shot.lx - OX) / U, 3)} m`);
        if (state === 'done' && (shot.bounced || shot.onFloor)) out.push(`<b>${shot.onFloor ? '실험대 밖으로 떨어짐' : '모래에 닿음'} (${fix(shot.land, 3)} s)</b>`);
        const said = verdict(); if (v.target && said && said !== '—' && !tall()) out.push(`과녁: ${said}`);   // (upright: the label under the ring says it)
        values = out;
        if (tall()) L2.list.at.set(-1.8, -0.5, 3.6); else L2.list.at.set(2.6, 9.0, -1.2);
      }
      // (advanced, with the values) the rules: upright, above the scene, apart; across, under the values, in one block
      const rules = ctx.advanced && Boolean(v.numbers);
      L2.rule.l.show(rules && tall());
      if (rules) {
        const deg = Math.round(th / RAD), sn = Math.sin(th), H = v0 * v0 * sn * sn / (2 * G), R = v0 * v0 * Math.sin(2 * th) / G;
        const br = tall() ? '<br>' : ' ';
        const out = [...(airy ? ['공기 저항이 없다면:'] : []), `최고점 높이(${it('H')}) = 처음 속력²(${sub('v', '0')}²) × sin²${it('θ')}${br}÷ (2 × 중력 가속도(${it('g')}))`, `= ${v0.toFixed(1)}² × sin²${deg}° ÷ (2 × 9.8) = ${fix(H, 3)} m`,
          `수평 도달 거리(${it('R')}) = 처음 속력²(${sub('v', '0')}²) × sin 2${it('θ')}${br}÷ 중력 가속도(${it('g')})`, `= ${v0.toFixed(1)}² × sin ${2 * deg}° ÷ 9.8 = ${fix(R, 3)} m`];
        if (!tall() && airy && state === 'done' && !shot.bounced && !shot.onFloor) out.push(`공기 저항이 있을 때:${br}최고점 높이 ${shot.top ? fix(shot.top.H, 3) : '—'} m · 수평 도달 거리 ${fix((shot.lx - OX) / U, 3)} m`);
        if (tall()) { L2.rule.l.write(out.join('<br>')); L2.rule.at.set(0.6, 9.5, -1.35); }   // (upright: the values below say what was measured)
        else values.push(...out);
      }
      if (v.numbers) L2.list.l.write(values.join('<br>'));
    }

    // ---------- handling ----------
    const tool2 = {
      pick(r) {
        ray.ray.copy(r); world.updateMatrixWorld(true);
        const found = ray.intersectObjects([knob2, barrel2, ...(ctx.values.target ? [hoop, pane, ringArm, ringPost, ringFoot] : [])], false)[0];
        return found ? found.object.userData.grip : null;
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) {
        ctx.setPlaying(false); sweep = null;
        if (shot.state !== 'ready') toReady2();
        if (!r.intersectPlane(upright, hit)) return false;
        grab = { kind: grip.kind, from: hit.clone(), v: speed(), ring: { ...ring }, turn: Math.atan2(OY - hit.y, OX - hit.x) / RAD - angle() };   // (turn: how far from the launcher's line it was held)
        return true;
      },
      move(r) {
        if (!grab || !r.intersectPlane(upright, hit)) return;
        if (grab.kind === 'speed') {   // pulled back along the launcher: 5 cm for each m/s
          const where = knob2.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.6, 0));
          if (ctx.locked.has('speed')) { say('잠금', where); return; }
          const th = angle() * RAD, back = -((hit.x - grab.from.x) * Math.cos(th) + (hit.y - grab.from.y) * Math.sin(th));
          const to = Math.max(1, Math.min(4, Math.round((grab.v + back / PULL) * 10) / 10));
          if (to !== speed()) ctx.set('speed', to);
          say(`처음 속력 ${speed().toFixed(1)} m/s`, where);
          return;
        }
        if (grab.kind === 'angle') {   // the launcher turns about O: it points away from where it is held
          const where = new T.Vector3(OX + 0.4, OY + 2.4, 0);
          if (ctx.locked.has('angle')) { say('잠금', where); return; }
          const to = Math.max(5, Math.min(90, Math.round(Math.atan2(OY - hit.y, OX - hit.x) / RAD - grab.turn)));
          if (Number.isFinite(to) && to !== angle()) ctx.set('angle', to);
          say(`던지는 각도 ${angle()}°`, where);
          return;
        }
        // the ring: anywhere in the plane of the flight, its middle 30 cm to 1.9 m from O and 10 to 80 cm above it (1 cm steps)
        ring.x = Math.max(0.3, Math.min(1.9, Math.round((grab.ring.x + (hit.x - grab.from.x) / U) * 100) / 100));
        ring.y = Math.max(0.1, Math.min(0.8, Math.round((grab.ring.y + (hit.y - grab.from.y) / U) * 100) / 100));
        say(`과녁 (${fix(ring.x, 2)} m, ${fix(ring.y, 2)} m)`, new T.Vector3(OX + ring.x * U, OY + ring.y * U + RING + 0.8, 0));
        moved = true;
      },
      end() {
        const shoot = grab && grab.kind === 'speed';
        grab = null; tip.show(false); moved = true;
        if (shoot) fire2();
      },
    };
    const angled = {
      group: S2, labels: L2, tool: tool2, draw: draw2, toReady: toReady2,
      ids: ['speed', 'angle', 'target', 'body'],
      play(on) { if (!on) return; if (shot.state === 'done') toReady2(); if (shot.state === 'ready') fire2(); else ctx.seek(shot.t); },
      tick: advance2,
      action(id) {
        if (id === 'reset') { sweep = null; toReady2(); }
        if (id === 'step' && shot.state === 'ready') { fire2(false); advance2(MARK); }
        if (id === 'step' && shot.state === 'done' && !stopSoon) toReady2();
        if (id === 'sweep') startSweep();
      },
    };

    // ====================================== both scenes ======================================
    const SCENES = { level, angled };
    const now = () => SCENES[ctx.values.scene];
    const LOOK = { level: [{ target: [0.6, 4.2, 0], r: 25, theta: 0.12, phi: 1.42 }, { target: [-0.4, 3.2, 0], r: 54, theta: 0.12, phi: 1.42 }],
      angled: [{ target: [-1.8, 2.7, 0], r: 27, theta: -0.28, phi: 1.42 }, { target: [-2.6, 0.6, 0], r: 58, theta: -0.2, phi: 1.42 }] };
    view.setTool({ pick: (r) => now().tool.pick(r), cursor: (g) => now().tool.cursor(g), start: (g, r) => now().tool.start(g, r), move: (r) => now().tool.move(r), end: () => now().tool.end() });
    const last = { speed: ctx.values.speed, height: ctx.values.height, angle: ctx.values.angle, target: ctx.values.target, body: ctx.values.body };
    let lastScene = ctx.values.scene, wantTarget = false;   // (wantTarget: the ring was up when the scene was last left)
    ctx.on('change', (id, value) => {
      moved = true;
      if (id === 'scene') {
        if (value === lastScene) return;   // (the same scene pressed again)
        lastScene = value; sweep = null;
        ctx.setPlaying(false); tip.show(false);
        for (const one of Object.values(SCENES)) { one.group.visible = one === now(); for (const { l } of Object.values(one.labels)) l.show(false); }
        level.toReady(); angled.toReady();
        if (value === 'angled' && wantTarget) setTimeout(() => ctx.set('target', true), 0);   // (after the frame has put the switch away)
        view.look(LOOK[value][tall() ? 1 : 0]);
        return;
      }
      if (id === 'target' && onAngled(ctx.values)) wantTarget = Boolean(value);   // (not when the frame puts it away on leaving)
      if (!(id in last) || last[id] === ctx.values[id]) return;   // (the same value again changes nothing)
      last[id] = ctx.values[id];
      if (id === 'speed' || now().ids.includes(id)) {
        if (!(sweep && sweep.own)) sweep = null;
        ctx.setPlaying(false); now().toReady();
      }
    });
    ctx.on('play', (on) => { if (!selfPause) sweep = null; now().play(on); });   // (the user's own play or pause ends the five angles)
    ctx.on('tick', (t, dt) => { if (dt) now().tick(dt); });
    ctx.on('action', (id) => now().action(id));
    ctx.on('view', () => { moved = true; });
    ctx.on('mode', () => { moved = true; if (shot.state === 'ready') setUnits(); lawCurve(); });

    toReady(); toReady2();
    return {
      state1: () => ({ ...run, at: at(run.t), end: landing() }),
      state2: () => ({ ...shot, at: at2(shot.t), ring: { ...ring }, verdict: verdict(), reached: [...reached.entries()] }),
      update(dt) {
        if (!framed) { framed = true; if (tall()) view.look(LOOK[ctx.values.scene][1]); }
        if (stopSoon) {
          stopSoon = false;
          if (sweep && shot.state === 'done') { sweep.k++; sweep.wait = sweep.k < sweep.list.length ? 0.5 : 0; if (!sweep.wait) sweep = null; }
          selfPause = true; ctx.setPlaying(false); selfPause = false;
        }
        if (sweep && sweep.wait > 0) { sweep.wait -= dt; if (sweep.wait <= 0) nextSweep(); }
        if (!moved) return false;
        moved = false; now().draw();
        return true;
      },
    };
  },
};
