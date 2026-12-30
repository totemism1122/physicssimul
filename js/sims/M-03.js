// M-03 Uniform circular motion and the pendulum (3D).
//
// Uniform circular motion: a level air table (no friction) on the bench. In the middle a motor turns a hub at a set
// period; a string from the hub holds a puck, so the puck goes round at v = 2πr/T. The string pulls the puck towards the
// middle only: that pull is the net force (gravity and the table's push cancel), the centripetal force mv²/r. Let go of
// the string where the mark is and the puck goes on along the tangent, straight, until the soft rim stops it.
// Two pucks on two strings from the same hub ("inside and outside", the textbook's merry-go-round) share the period.
// The textbook's tube: a clear ring of tube lying on the table; a launcher pushes a steel ball into it, the outer wall
// pushes the ball towards the middle, and out of the far end the ball goes straight.
// The pendulum: a brass bob on a string from a clamp over the bench (the stand's post stands to the side, behind). Pull
// the bob aside along its arc and let go: θ'' = −(g/L) sin θ is stepped (Runge–Kutta), the string pulls with
// m(g cos θ + v²/L), and the net force (the string's pull and gravity) has a part along the way (it changes the speed)
// and a part towards the clamp (it turns the way, mv²/L): at the lowest point the net force points straight up.
// Lengths are life-size: one unit of the scene is 10 cm. g = 9.8 m/s².

const G = 9.8, U = 10;                       // gravity (m/s²); units of the scene in a metre
const Y0 = 0.45;                             // the top of the air table above the bench (units)
const BX = 7.5, BZ = 3.6, RIM = 0.15;        // the table's half length and half depth (units), its soft rim's width
const PUCK = 0.3, PUCK_H = 0.2, DISC = 0.08; // the puck's radius and height, each extra disc's height (units)
const BALL = 0.15, BALL_M = 0.1;             // the steel ball in the tube: radius (units, 3 cm across), mass (kg)
const TUBE = 2.0;                            // the ring the ball's middle goes round in the tube (units: 20 cm)
const PULL = 1;                              // the launcher's knob is pulled back this far (units) for each m/s
const PER_V = 1, PER_F = 0.2, PER_A = 0.05;   // the arrows: 1 m/s is 10 cm; 1 N is 2 cm; 1 m/s² is 0.5 cm
const MARK = 0.1;                            // a faint mark where the body was every MARK s
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const BLUE = 0x2f6fd6, GREEN = 0x2e9d5b, BROWN = 0x8a6d3b, INK = 0x39414f, ORANGE = 0xe0912f, RED = 0xd9584a, GOLD = '#e3c26b';
const minus = (s) => s.replace('-', '−');
const fix = (x, d) => { const k = 10 ** d, r = Math.sign(x) * Math.round(Math.abs(x) * k + 1e-6) / k; return minus((r === 0 ? 0 : r).toFixed(d)); };
const it = (text) => `<i style="font-family: Georgia, serif">${text}</i>`;
const onCircle = (v) => v.scene !== 'pendulum', onPend = (v) => v.scene === 'pendulum';
const onCone = (v) => onPend(v) && v.kind === 'cone', onSimple = (v) => onPend(v) && v.kind !== 'cone';   // (the conical pendulum: advanced only — the frame puts the choice back on leaving)
const onString = (v) => onCircle(v) && v.rig === 'string', onTube = (v) => onCircle(v) && v.rig === 'tube';
// the pendulum: the clamp (the axis) above the middle of the bench, the bob (kg; radius, units), the string's length (m)
const PIV = 11, BOB = 0.18, BOB_M = 0.2, WEIGHT_LONG = 0.784;   // (forces on the bob: its weight is 7.84 cm long — 1 N is 4 cm for the 0.20 kg bob)
const bobMass = (v, advanced) => (advanced && v.bobMass ? Number(v.bobMass) : BOB_M);
const STEP = 0.0005;                                     // the Runge–Kutta step (s)
const swings = (q, lineName = true) => [2, 1, 0].map((k) => ({ trace: `${q}${k}`, color: [GOLD, '#9aa7c7', '#6b7080'][k], name: lineName ? ['이번', '앞', '그 앞'][k] : undefined }));
const newtons = (f) => `${fix(f, 2)} N`;
let answered = false;   // the prediction's answer is shown once a puck let go after a guess has run straight on to the rim

export default {
  premise: (v, advanced) => (onPend(v)
    ? `줄의 질량과 늘어남, 공기 저항은 무시하고, 추(${bobMass(v, advanced).toFixed(2)} kg)는 가운데에 질량이 모인 점으로 봅니다${advanced && onCone(v) ? '. 놓을 때 수평한 원을 그리도록 알맞은 빠르기로 밀어 준다고 봅니다' : ''}. 중력 가속도는 9.8 m/s², 속도 화살표는 1 m/s에 10 cm, 힘 화살표는 1 N에 ${String(Number((WEIGHT_LONG * 10 / (bobMass(v, advanced) * G)).toFixed(1)))} cm입니다`
    : onTube(v)
    ? '판과 관의 마찰, 공기 저항은 무시하고, 공은 관 속을 미끄러진다고 봅니다(구름은 무시). 중력 가속도는 9.8 m/s², 속도 화살표는 1 m/s에 10 cm, 힘 화살표는 1 N에 2 cm, 가속도 화살표는 1 m/s²에 0.5 cm입니다'
    : '판과 퍽 사이의 마찰, 공기 저항, 줄의 질량은 무시합니다. 모터는 처음부터 정한 주기로 돈다고 봅니다. 중력 가속도는 9.8 m/s², 속도 화살표는 1 m/s에 10 cm, 힘 화살표는 1 N에 2 cm, 가속도 화살표는 1 m/s²에 0.5 cm입니다'),
  fixedViews: ['front', 'top'],
  camera: { target: [0, 0.4, 0.3], r: 10, theta: 0, phi: 0.92, rMax: 40 },
  // (each against what was tried: the speed, m/s; the radius, m)
  traces: { fv: { window: 100, range: 1, read: newtons }, fr: { window: 100, range: 1, read: newtons }, fvLaw: { window: 100, range: 1, read: newtons }, frLaw: { window: 100, range: 1, read: newtons },
    // (the pendulum) the forces of this swing; the angle and the speed of this swing and the two before it
    pPer: { window: 100, range: 1, read: (t) => `${fix(t, 3)} s` }, pPer0: { window: 100, range: 1, read: (t) => `${fix(t, 3)} s` },
    pT: { window: 8, range: 1, read: newtons }, pW: { window: 8, range: 1, read: newtons }, pTan: { window: 8, range: 0.5, read: newtons }, pRad: { window: 8, range: 0.5, read: newtons },
    ...Object.fromEntries([0, 1, 2].flatMap((k) => [[`pth${k}`, { window: 8, range: 10, read: (a) => `${fix(a, 1)}°` }], [`pv${k}`, { window: 8, range: 0.5, read: (u) => `${fix(u, 2)} m/s` }]])) },
  stepTime: 0.05,
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'circle', options: [{ id: 'circle', label: '등속 원운동' }, { id: 'pendulum', label: '진자 운동' }] },
      { id: 'rig', label: '기구 선택', kind: 'choice', value: 'string', when: onCircle, options: [{ id: 'string', label: '줄과 퍽' }, { id: 'tube', label: '원통형 관' }] },
      { id: 'length', label: '줄의 길이', kind: 'slider', min: 0.2, max: 1, step: 0.01, value: 0.5, unit: ' m', digits: 2, when: onPend },
      { id: 'kind', label: '진자의 종류', kind: 'choice', value: 'simple', advanced: true, when: onPend, options: [{ id: 'simple', label: '단진자' }, { id: 'cone', label: '원뿔 진자', advanced: true }] },
      { id: 'swing', label: (v) => (v.kind === 'cone' ? '줄과 연직선 사이의 각' : '놓는 각도'), kind: 'slider', min: 5, max: (v, advanced) => (!advanced ? 45 : v.kind === 'cone' ? 60 : 90), step: 1, value: 30, unit: '°', when: onPend },
      { id: 'bobMass', label: '추의 질량', kind: 'choice', value: '0.2', advanced: true, when: onPend, options: ['0.1', '0.2', '0.5'].map((id) => ({ id, label: `${id} kg` })) },
      { id: 'period', label: '주기 (모터)', kind: 'slider', min: 1, max: 4, step: 0.1, value: 1, unit: ' s', digits: 1, when: onString },
      { id: 'radius', label: '반지름', kind: 'slider', min: 0.1, max: 0.3, step: 0.01, value: 0.15, unit: ' m', digits: 2, when: onString },
      { id: 'radiusB', label: '반지름 (퍽 B)', kind: 'slider', min: 0.17, max: 0.3, step: 0.01, value: 0.3, unit: ' m', digits: 2, when: (v) => onString(v) && v.pair },
      { id: 'mass', label: '퍽의 질량', kind: 'slider', min: 0.1, max: 0.3, step: 0.1, value: 0.2, unit: ' kg', digits: 1, when: onString },
      { id: 'release', label: '줄 놓기', kind: 'action', when: (v) => onString(v) && !v.pair },
      { id: 'speed', label: '처음 속력', kind: 'slider', min: 0.5, max: 1.5, step: 0.1, value: 1, unit: ' m/s', digits: 1, when: onTube },
      { id: 'arc', label: '관의 길이', kind: 'slider', min: 90, max: 300, step: 5, value: 270, unit: '°', when: onTube },
      { id: 'dtheta', label: '속도 변화량의 Δθ', kind: 'choice', value: '30', when: (v) => onString(v) && v.dv,
        options: ['60', '30', '10', '5'].map((id) => ({ id, label: `${id}°` })) },
    ],
    graph: [
      { id: 'fv', label: '장력–속력', kind: 'graph', x: '속력', xUnit: 'm/s', span: [0, 2], marks: [[1, '1 m/s'], [2, '2 m/s']], when: onString,
        plots: [{ y: '줄의 장력', floor: true, lines: [{ trace: 'fvLaw', color: '#9aa7c7', name: '식', quiet: true }, { trace: 'fv', color: GOLD, name: '잰 값', dots: true }] }] },
      { id: 'fr', label: '장력–반지름 (속력이 같을 때)', kind: 'graph', x: '반지름', xUnit: 'm', span: [0, 0.3], marks: [[0.1, '0.1 m'], [0.2, '0.2 m'], [0.3, '0.3 m']], when: onString,
        plots: [{ y: '줄의 장력', floor: true, lines: [{ trace: 'frLaw', color: '#9aa7c7', name: '식', quiet: true }, { trace: 'fr', color: GOLD, name: '잰 값', dots: true }] }] },
      { id: 'pForce', label: '힘–시간', kind: 'graph', x: '시간', when: onSimple,
        plots: [{ y: '힘', floor: true, lines: [{ trace: 'pT', color: '#2f6fd6', name: '장력' }, { trace: 'pW', color: '#2e9d5b', name: '중력' }] },
          { y: '알짜힘의 성분', lines: [{ trace: 'pTan', color: '#8a4fc4', name: '접선' }, { trace: 'pRad', color: '#b69ad8', name: '중심 쪽' }] }] },
      { id: 'pAngle', label: '각도–시간', kind: 'graph', x: '시간', when: onSimple, plots: [{ y: '각도', lines: swings('pth') }] },
      { id: 'pPeriod', label: '주기–놓는 각도', kind: 'graph', x: '놓는 각도', xUnit: '°', span: [0, 90], marks: [[45, '45°'], [90, '90°']], advanced: true, when: onSimple,
        plots: [{ y: '주기', floor: true, lines: [{ trace: 'pPer0', color: '#9aa7c7', name: '작은 각의 식', quiet: true }, { trace: 'pPer', color: GOLD, name: '잰 값', dots: true }] }] },
      { id: 'pSpeed', label: '속력–시간', kind: 'graph', x: '시간', when: onSimple, plots: [{ y: '속력', floor: true, lines: swings('pv') }] },
    ],
    time: [
      { id: 'reset', label: '처음으로', kind: 'action' },
      { id: 'slow', label: '느리게', kind: 'toggle' },
      { id: 'step', label: '한 단계씩', kind: 'action' },
    ],
    layers: [
      { id: 'velocity', label: '속도 화살표', kind: 'toggle' },
      { id: 'force', label: '힘 화살표', kind: 'toggle' },
      { id: 'accel', label: '구심 가속도', kind: 'toggle', when: onCircle },
      { id: 'net', label: '알짜힘', kind: 'toggle', when: onPend },
      { id: 'five', label: '다섯 자리의 힘', kind: 'toggle', when: onSimple },
      { id: 'angle', label: '회전각', kind: 'toggle', when: onString },
      { id: 'dv', label: '속도 변화량', kind: 'toggle', when: onString },
      { id: 'pull', label: '줄이 기둥을 당기는 힘', kind: 'toggle', advanced: true, when: onString },
      { id: 'marks', label: '같은 시간 간격의 위치', kind: 'toggle' },
      { id: 'path', label: '궤적', kind: 'toggle' },
      { id: 'numbers', label: '값', kind: 'toggle' },
    ],
    inquiry: [
      { id: 'guess', label: '예측: 줄을 놓으면 퍽은', kind: 'choice', value: '', when: (v) => onString(v) && !v.pair,
        options: [{ id: 'tangent', get label() { return answered ? '접선 방향으로 곧게 간다 (결과)' : '접선 방향으로 곧게 간다'; } },
          { id: 'out', label: '중심 반대쪽으로 곧게 간다' }, { id: 'curve', label: '휘어지며 멀어진다' }] },
      { id: 'table', label: '기록 표', kind: 'table', rows: 8, wide: true, when: onString, text: '한 바퀴를 돌면 한 줄씩 적힙니다(같은 설정은 한 번만. 안쪽과 바깥쪽에서는 A, B 두 줄).',
        columns: [{ label: '질량', unit: 'kg' }, { label: '반지름', unit: 'm' }, { label: '주기', unit: 's' }, { label: '속력', unit: 'm/s', result: true },
          { label: '각속도', unit: 'rad/s', result: true }, { label: '구심<br>가속도', unit: 'm/s²', result: true }, { label: '줄의<br>장력', unit: 'N', result: true }] },
      { id: 'table2', label: '기록 표', kind: 'table', rows: 8, wide: true, when: onTube, text: '공이 관을 나오면 한 줄씩 적힙니다(같은 설정은 한 번만).',
        columns: [{ label: '처음<br>속력', unit: 'm/s' }, { label: '관의<br>길이', unit: '°' }, { label: '관 속에서<br>걸린 시간', unit: 's', result: true },
          { label: '벽이<br>미는 힘', unit: 'N', result: true }, { label: '구심<br>가속도', unit: 'm/s²', result: true }] },
      { id: 'table3', label: '기록 표', kind: 'table', rows: 8, wide: true, when: onSimple, text: '놓은 뒤 처음으로 최하점을 지나 반대쪽 최고점에 이를 때 한 줄씩 적힙니다.',
        columns: [{ label: '줄의<br>길이', unit: 'm' }, { label: '놓는<br>각도', unit: '°' }, { label: '최하점의<br>속력', unit: 'm/s', result: true },
          { label: '최하점의<br>장력', unit: 'N', result: true }, { label: '최하점의<br>알짜힘', unit: 'N', result: true }, { label: '최고점의<br>알짜힘', unit: 'N', result: true },
          { label: '추의<br>질량', unit: 'kg', advanced: true }, { label: '주기', unit: 's', result: true, advanced: true }] },
      { id: 'table4', label: '기록 표', kind: 'table', rows: 8, wide: true, advanced: true, when: onCone, text: '추가 한 바퀴를 돌면 한 줄씩 적힙니다(같은 설정은 한 번만).',
        columns: [{ label: '줄의<br>길이', unit: 'm' }, { label: '줄과 연직선<br>사이의 각', unit: '°' }, { label: '반지름', unit: 'm', result: true }, { label: '속력', unit: 'm/s', result: true },
          { label: '주기', unit: 's', result: true }, { label: '장력', unit: 'N', result: true }, { label: '알짜힘', unit: 'N', result: true }] },
      { id: 'pair', label: '안쪽과 바깥쪽', kind: 'toggle', when: onString },
      { id: 'think1', label: '생각해 볼 것', kind: 'note', when: onString,
        text: '① "속도 화살표"와 "힘 화살표"를 켜면 퍽이 도는 동안 속도와 줄의 장력은 각각 어느 쪽을 향하나요?<br>② 주기 (모터)를 2.0, 1.5, 1.2, 1.0 s로 줄이며 한 바퀴 넘게 돌리면 "장력–속력" 그래프에서 속력이 2배가 될 때 장력은 몇 배가 되나요?<br>③ "안쪽과 바깥쪽"과 "값"을 켜면 두 퍽의 주기, 속력, 구심 가속도 가운데 서로 같은 것은 어느 것인가요?' },
      { id: 'think1a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: onString,
        text: `① "속도 변화량"과 "값"을 켜고 "속도 변화량의 Δθ"를 60°에서 5°까지 줄이면 Δ${it('v')} ÷ Δ${it('t')}는 ${it('v')}²/${it('r')}의 몇 배에 가까워지나요?<br>② "힘 화살표"와 "줄이 기둥을 당기는 힘"을 켜면 바깥쪽을 향하는 힘은 퍽과 기둥 가운데 어느 물체에 작용하나요?` },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: onTube,
        text: '① "궤적"을 켜고 관의 길이를 180°, 270°로 바꾸며 재생하면 관을 나온 공의 길은 곧은가요, 휘어 있나요?<br>② 처음 속력을 1.5 m/s로 하고 "힘 화살표"를 켠 뒤 고정 시점의 "상단"에서 재생하면 관의 벽이 공을 미는 힘은 어느 쪽을 향하나요?<br>③ 처음 속력을 0.5, 1.0, 1.5 m/s로 바꾸며 기록하면 속력이 2배, 3배가 될 때 벽이 미는 힘은 몇 배가 되나요?' },
      { id: 'think3', label: '생각해 볼 것', kind: 'note', when: onSimple,
        text: '① "힘 화살표"를 켜고 추를 놓으면 "힘–시간" 그래프에서 중력과 장력 가운데 크기가 바뀌는 것은 어느 것인가요?<br>② 추가 흔들리는 동안 "다섯 자리의 힘"을 켜면 최고점 A, E와 최하점 C에서 알짜힘(보라색 화살표)은 각각 어느 쪽을 향하나요?<br>③ 놓는 각도를 15°, 30°, 45°로 바꾸며 기록하면 최하점의 장력은 어떻게 달라지나요?' },
      { id: 'think3a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: onSimple,
        text: '① 놓는 각도를 10°, 45°, 90°로 바꾸며 두 번씩 왕복시키면 "주기–놓는 각도" 그래프에서 잰 값은 어느 각도에서 "작은 각의 식" 선과 멀어지나요?<br>② 추의 질량을 0.1 kg, 0.5 kg으로 바꾸며 추를 놓으면 주기와 최하점의 장력 가운데 달라지는 것은 어느 것인가요?' },
      { id: 'think4a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: onCone,
        text: '① "힘 화살표"와 "알짜힘"을 켜고 추를 놓으면 추가 도는 동안 알짜힘은 어느 쪽을 향하나요?<br>② 줄의 길이를 0.50 m로 하고 줄과 연직선 사이의 각을 20°, 40°, 60°로 키우면 장력과 주기는 각각 어떻게 달라지나요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('원운동과 진자', 60, 96);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5;
    g.beginPath(); g.arc(250, 250, 110, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(250, 140); g.lineTo(250, 210); g.stroke();
    g.beginPath(); g.moveTo(250, 140); g.lineTo(150, 140); g.stroke();
    g.font = 'italic 50px Georgia, serif'; g.fillText('F = mv²/r', 520, 230); g.fillText('T = 2πr/v', 520, 320);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    const M = {
      rim: mat(0x4a5266), foot: mat(0x3a4057), steel: mat(0x9aa1b1, { roughness: 0.5, metalness: 0.4 }),
      dark: mat(0x3a4057), hub: mat(0x5d7fb8, { roughness: 0.55 }), puckA: mat(0x5f7da8, { roughness: 0.6 }), puckB: mat(0xc2674f, { roughness: 0.6 }),
      brass: mat(0xc9a24a, { roughness: 0.5, metalness: 0.3 }), knob: mat(0xe2b48f), string: mat(0xf4efe2), ball: mat(0xb9bcc2, { roughness: 0.35, metalness: 0.6 }),
      glass: mat(0xb8d8ea, { roughness: 0.15, transparent: true, opacity: 0.45, depthWrite: false }), barrel: mat(0x5d7fb8, { roughness: 0.55 }), box: mat(0x4b5163),
      mark: new T.MeshBasicMaterial({ color: 0xd9584a, transparent: true, opacity: 0.85, depthWrite: false }),
    };
    const UP = new T.Vector3(0, 1, 0);
    const tall = () => window.matchMedia('(max-aspect-ratio: 4/5)').matches;
    if (world.userData.things) world.userData.things.visible = false;   // (the whole bench is needed)
    const tipSpot = new T.Vector3(), tip = view.label(tipSpot);
    let moved = true, grab = null, stopSoon = false, framed = false, selfPause = false;
    function say(text, at) { tip.write(text); tipSpot.copy(at); tip.show(true); moved = true; }
    // a place on the table: angle φ from +x, going round anticlockwise seen from above (x = r cos φ, z = −r sin φ)
    const ringAt = (r, phi, y, out = new T.Vector3()) => out.set(r * Math.cos(phi), y, -r * Math.sin(phi));
    const along = (phi, out = new T.Vector3()) => out.set(-Math.sin(phi), 0, -Math.cos(phi));   // the way round at φ
    const way = new T.Vector3();
    const arrowOf = (color, thick) => { const a = kit.arrow(color, thick); a.userData.least = thick * 6 * 1.5; return a; };
    function setArrow(a, from, vec, on = true) {   // (shorter than one and a half heads, the whole arrow is made smaller, so its length still matches)
      const n = vec.length();
      a.visible = on && n > 1e-3;
      if (!a.visible) return;
      const least = a.userData.least || 0;
      if (n < least) { a.setLength(least); a.scale.setScalar(n / least); } else { a.setLength(n); a.scale.setScalar(1); }
      a.position.copy(from); a.aim(way.copy(vec).divideScalar(n));
    }
    const labelSet = (ids) => Object.fromEntries(ids.map(([id, lines, shift]) => { const at = new T.Vector3(); return [id, { at, l: view.label(at, lines, shift) }]; }));
    const name = (one, arrow, where, text) => { one.l.show(arrow.visible); if (!arrow.visible) return; one.at.copy(where); one.l.write(text); };
    const tipOf = (a, vec, out = 0.3) => a.clone().add(vec).add(vec.clone().normalize().multiplyScalar(out));

    // ---------- the air table, shared by both ----------
    const tableParts = new T.Group();
    const holes = kit.canvasTexture(512, 256, (g, w, h) => {
      g.fillStyle = '#e6e9ee'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(80,90,110,0.35)';
      for (let x = 8; x < w; x += 16) for (let y = 8; y < h; y += 16) { g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); }
    });
    add(tableParts, box(BX * 2, 0.3, BZ * 2), new T.MeshStandardMaterial({ map: holes, roughness: 0.8 }), 0, Y0 - 0.15, 0);
    for (const z of [-1, 1]) add(tableParts, box(BX * 2, 0.2, RIM), M.rim, 0, Y0 + 0.1, z * (BZ - RIM / 2));
    for (const x of [-1, 1]) add(tableParts, box(RIM, 0.2, BZ * 2 - RIM * 2), M.rim, x * (BX - RIM / 2), Y0 + 0.1, 0);
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) add(tableParts, cyl(0.18, 0.22, Y0 - 0.3, 14), M.foot, x * (BX - 0.6), (Y0 - 0.3) / 2, z * (BZ - 0.6));
    const airTable = kit.mergeStatic(tableParts); world.add(airTable);
    const LIMX = BX - RIM, LIMZ = BZ - RIM;   // the inside of the rim
    // ---------- shared marks: dashed lines, faint marks of where a body was, its path ----------
    const piece = new T.Object3D();
    const dashInk = new T.MeshBasicMaterial({ color: 0x7a8399, transparent: true, opacity: 0.85, depthWrite: false });
    function dashesOf(group) { const m = new T.InstancedMesh(cyl(0.014, 0.014, 1, 6), dashInk, 400); m.count = 0; m.frustumCulled = false; group.add(m); return m; }
    function dashLines(mesh, pts) {   // pts: pairs of points, each pair one dashed line
      let n = 0;
      for (let k = 0; k + 1 < pts.length; k += 2) {
        const a = pts[k], long = a.distanceTo(pts[k + 1]);
        if (long < 1e-4) continue;
        way.copy(pts[k + 1]).sub(a).divideScalar(long);
        for (let s = 0; s < long && n < 400; s += 0.2) {
          const l = Math.min(0.12, long - s);
          piece.position.copy(a).addScaledVector(way, s + l / 2); piece.quaternion.setFromUnitVectors(UP, way); piece.scale.set(1, l, 1);
          piece.updateMatrix(); mesh.setMatrixAt(n++, piece.matrix);
        }
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    }
    const markInk = new T.MeshBasicMaterial({ color: 0x5f7da8, transparent: true, opacity: 0.28, depthWrite: false });
    function marksOf(group, geo) { const m = new T.InstancedMesh(geo, markInk, 160); m.count = 0; m.frustumCulled = false; group.add(m); return m; }
    function setMarks(mesh, pts) {
      piece.quaternion.identity(); piece.scale.set(1, 1, 1);
      mesh.count = Math.min(160, pts.length);
      for (let k = 0; k < mesh.count; k++) { piece.position.copy(pts[k]); piece.updateMatrix(); mesh.setMatrixAt(k, piece.matrix); }
      mesh.instanceMatrix.needsUpdate = true;
    }
    // the path: a gold line of short pieces along lists of points (each list one line)
    const pathInk = new T.MeshBasicMaterial({ color: 0xe3c26b, transparent: true, opacity: 0.95, depthWrite: false });
    function pathOf(group) { const m = new T.InstancedMesh(cyl(0.02, 0.02, 1, 6), pathInk, 300); m.count = 0; m.frustumCulled = false; m.renderOrder = 8; group.add(m); return m; }
    function setPath(mesh, lists) {
      let n = 0;
      for (const pts of lists) for (let k = 1; k < pts.length && n < 300; k++) {
        const long = pts[k].distanceTo(pts[k - 1]); if (long < 1e-5) continue;
        piece.position.copy(pts[k]).add(pts[k - 1]).multiplyScalar(0.5); piece.quaternion.setFromUnitVectors(UP, way.copy(pts[k]).sub(pts[k - 1]).divideScalar(long)); piece.scale.set(1, long, 1);
        piece.updateMatrix(); mesh.setMatrixAt(n++, piece.matrix);
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    }
    const arcPoints = (r, from, to, y) => { const pts = [], n = Math.max(2, Math.ceil(Math.abs(to - from) / (4 * RAD))); for (let k = 0; k <= n; k++) pts.push(ringAt(r, from + (to - from) * k / n, y)); return pts; };
    // how far a body of radius size goes from a point in a direction before it meets the rim (units)
    const reachRim = (from, dir, size) => Math.min(...[['x', LIMX - size], ['z', LIMZ - size]].map(([c, L]) => (dir[c] > 1e-9 ? (L - from[c]) / dir[c] : dir[c] < -1e-9 ? (-L - from[c]) / dir[c] : Infinity)));

    // ====================================== the string and the puck ======================================
    const S1 = new T.Group(); world.add(S1);
    const SY = Y0 + PUCK_H / 2;   // the height of the string
    add(S1, cyl(0.36, 0.4, 0.06, 28), M.dark, 0, Y0 + 0.03, 0);
    const hub = new T.Group(); hub.position.set(0, Y0, 0); S1.add(hub);   // (turned by the motor)
    add(hub, cyl(0.18, 0.18, 0.34, 24), M.hub, 0, 0.23, 0);
    add(hub, box(0.05, 0.3, 0.4), M.knob, 0, 0.23, 0);   // (a light stripe, so the turning shows)
    add(hub, box(0.34, 0.14, 0.22), M.dark, 0, 0.47, 0);   // (the force sensor)
    // the motor's control, standing on the back rim (out of the pucks' way): a small panel with a dial on top (dragged sideways: the period)
    const CTRL = { x: 3.2, y: Y0 + 0.2, z: -(BZ - RIM / 2) };
    const ctrl = new T.Group(); ctrl.position.set(CTRL.x, CTRL.y, CTRL.z); S1.add(ctrl);
    add(ctrl, box(1.4, 0.5, 0.2), M.box, 0, 0.25, 0);
    add(ctrl, box(0.7, 0.22, 0.02), kit.glow(0xcfe9d2), -0.25, 0.27, 0.105, false, false);
    const dial = add(ctrl, cyl(0.16, 0.16, 0.12, 20), M.knob, 0.42, 0.56, 0); dial.userData.grip = { kind: 'period' };
    const dialGrip = add(ctrl, new T.SphereGeometry(0.32, 10, 8), new T.MeshBasicMaterial({ visible: false }), 0.42, 0.5, 0, false); dialGrip.userData.grip = { kind: 'period' };
    function puckOf(material, letter) {
      const g = new T.Group(); S1.add(g);
      const body = add(g, cyl(PUCK, PUCK, PUCK_H, 32), material, 0, PUCK_H / 2, 0); body.userData.grip = { kind: letter === 'B' ? 'rB' : 'r' };
      const discs = [0, 1].map((k) => { const d = add(g, cyl(PUCK * 0.86, PUCK * 0.86, DISC - 0.005, 28), M.brass, 0, PUCK_H + DISC * (k + 0.5), 0); d.userData.grip = body.userData.grip; return d; });
      const tag = add(g, new T.PlaneGeometry(0.34, 0.34), new T.MeshBasicMaterial({ map: kit.letterTexture(letter), transparent: true, depthWrite: false }), 0, PUCK_H + 0.006, 0, false);
      tag.rotation.x = -Math.PI / 2;
      const string = add(S1, cyl(0.012, 0.012, 1, 6), M.string, 0, SY, 0, false); string.rotation.z = Math.PI / 2;
      return { g, body, discs, tag, string };
    }
    const pA = puckOf(M.puckA, 'A'), pB = puckOf(M.puckB, 'B');
    const markRel = add(S1, new T.CircleGeometry(0.22, 3), M.mark, 0, Y0 + 0.004, 0, false); markRel.rotation.x = -Math.PI / 2; markRel.userData.grip = { kind: 'mark' };
    const AR = { vA: arrowOf(INK, 0.035), vB: arrowOf(INK, 0.035), tA: arrowOf(BLUE, 0.035), tB: arrowOf(BLUE, 0.035), gA: arrowOf(GREEN, 0.03), nA: arrowOf(BROWN, 0.03),
      aA: arrowOf(ORANGE, 0.03), aB: arrowOf(ORANGE, 0.03), v1: arrowOf(INK, 0.03), v2: arrowOf(INK, 0.03), m1: arrowOf(INK, 0.028), m2: arrowOf(INK, 0.028), dv: arrowOf(RED, 0.032),
      pullA: arrowOf(0x1f9d8f, 0.03), pullB: arrowOf(0x1f9d8f, 0.03) };
    for (const a of Object.values(AR)) S1.add(a);
    AR.v1.material.opacity = 0.55; AR.m1.material.opacity = AR.m2.material.opacity = 0.7;
    const dashes = dashesOf(S1), marks1 = marksOf(S1, new T.CylinderGeometry(PUCK, PUCK, 0.02, 24)), path1 = pathOf(S1);
    // the angle turned (the textbook's figure I-13): a faint sector from the x axis to where the puck is
    const sectorInk = new T.MeshBasicMaterial({ color: 0xe3c26b, transparent: true, opacity: 0.28, depthWrite: false, side: T.DoubleSide });
    const sector = add(S1, new T.CircleGeometry(1, 48, 0, 1), sectorInk, 0, Y0 + 0.006, 0, false); sector.rotation.x = -Math.PI / 2;
    let sectorKey = '';
    const L1 = labelSet([['period', false, 0.3], ['sensor', false, 0.25], ['massA', false, 0.2], ['massB', false, 0.2], ['mark', false, 0.15], ['letGo', false, -0.05], ['state', false, 0.4],
      ['vA', false, 0.05], ['vB', false, 0.05], ['tA', false, 0.05], ['tB', false, 0.05], ['gA', false, -0.05], ['nA', false, 0.05], ['aA', false, 0.05], ['aB', false, 0.05],
      ['angle', false, 0.05], ['pullA', false, -0.05], ['pullB', false, -0.05], ['v1', false, 0.05], ['dv', false, 0.05], ['list', true, -0.01], ['rule', true, -0.01]]);

    // ---------- the run: the motor turns at the set period; the puck is let go at the mark if asked ----------
    // run.phi: where the hub has turned to (from the x axis); since: the time from which the settings stand (the marks and
    // the turns are counted from then); free: the puck let go ({ from, dir, v, t, tAt: the time it was let go, stopped }); armed: to be let go at the mark
    const period = () => Math.round(ctx.values.period * 10) / 10, radius = () => Math.round(ctx.values.radius * 100) / 100;
    const radiusB = () => Math.round(ctx.values.radiusB * 100) / 100, mass = () => Math.round(ctx.values.mass * 10) / 10;
    const run = { phi: 0, t: 0, free: null, armed: false, since: 0, phiSince: 0, turns: 0 };
    // the "let go" button beside the mark: a label that can be pressed (the other labels let the pointer through)
    const letGo = L1.letGo.l.el;
    Object.assign(letGo.style, { pointerEvents: 'auto', cursor: 'pointer', borderColor: 'var(--gold)' });
    letGo.addEventListener('click', () => armRelease());
    const LOOK = [{ target: [0, 0.4, 0.3], r: 10 }, { target: [0, 0.4, 0.8], r: 13, theta: 0, phi: 0.75 }];   // (wide, upright)
    let markPhi = -Math.PI / 2;   // (in front: the puck let go there goes along the long side)
    function toStart() {
      if (run.free) view.look(ctx.values.pair ? { target: [0, 0.4, 0.4], r: tall() ? 18 : 12 } : LOOK[tall() ? 1 : 0]);
      Object.assign(run, { phi: 0, t: 0, free: null, armed: false, since: 0, phiSince: 0, turns: 0 });
      ctx.seek(0); moved = true;
    }
    // the two pucks 7 cm apart at least, also when set by the sliders and when B is put on: A pushes B out while there is
    // room, or else B pushes A in; a locked radius is not pushed (the other one then keeps clear of it). true: one was moved
    const close = () => radiusB() - radius() < 0.07 - 1e-9;
    function crowded() {
      if (!ctx.values.pair || !close()) return false;
      if (radius() <= 0.23 + 1e-9 && !ctx.locked.has('radiusB')) ctx.set('radiusB', Math.round((radius() + 0.07) * 100) / 100);
      else ctx.set('radius', Math.round((radiusB() - 0.07) * 100) / 100);
      return true;
    }
    function settle() {   // the settings changed: the marks and the turns start again from here (the motor goes on)
      if (crowded()) return;
      regraph();
      if (run.free) { toStart(); return; }
      Object.assign(run, { since: run.t, phiSince: run.phi, turns: 0 }); moved = true;
    }
    const speedOf = (r) => TAU * r / period();
    function advance(dt) {
      if (run.free && run.free.stopped) { ctx.seek(run.t); return; }
      const w = TAU / period();
      run.t += dt;
      if (!run.free) {
        const was = run.phi; run.phi += w * dt;
        if (run.armed && !ctx.values.pair) {   // the mark is passed during this step: let go there, and go straight for the rest of the step
          const ahead = ((markPhi - was) % TAU + TAU) % TAU;
          if (ahead <= w * dt) {
            const r = radius() * U;
            run.phi = was + ahead;
            run.free = { from: ringAt(r, markPhi, 0), dir: along(markPhi), v: speedOf(radius()), t: dt - ahead / w, tAt: run.t - (dt - ahead / w), stopped: false, at: run.phi, guessed: Boolean(ctx.values.guess) };
            run.armed = false;
            view.look({ target: [0, 0.4, 0.4], r: tall() ? 20 : 15 });
          }
        }
        while (run.phi - run.phiSince >= TAU * (run.turns + 1) - 1e-9) { run.turns++; record(); }   // (a whole turn at these settings)
      } else { run.free.t += dt; run.phi += w * dt; }   // (the motor goes on turning, the short end of string with it)
      if (run.free) {   // straight on until the soft rim
        const f = run.free, s = f.v * f.t * U;
        const limit = reachRim(f.from, f.dir, PUCK);
        if (s >= limit) { run.t -= f.t - limit / (f.v * U); f.t = limit / (f.v * U); f.stopped = true; stopSoon = true;
          if (f.guessed && ctx.values.guess && !answered) { answered = true; ctx.set('guess', ctx.values.guess); }   // (the answer shown, for a puck let go after a guess: the panel is drawn anew)
        }
      }
      ctx.seek(run.t); moved = true;
    }
    function armRelease() {   // the string is let go when the puck next passes the mark (the motor is started if it was not turning)
      if (run.free || ctx.values.pair) return;
      run.armed = true; ctx.setPlaying(true); moved = true;
    }
    function freeAt() { const f = run.free; return f.from.clone().addScaledVector(f.dir, f.v * f.t * U); }
    function placeAt(t, r) {   // where the puck (on radius r, units) was at the time t, at these settings
      const f = run.free, w = TAU / period();
      if (f && t >= f.tAt) return f.from.clone().addScaledVector(f.dir, f.v * (t - f.tAt) * U);
      return ringAt(r, (f ? f.at : run.phi) - w * ((f ? f.tAt : run.t) - t), 0);
    }

    // ---------- the record: the table and the two graphs, once a turn ----------
    // each graph shows the points tried with the same other settings (kept, so going back to them shows them again)
    const fv = { key: '', sets: new Map() }, fr = { key: '', sets: new Map() };
    function show(one, trace) {
      const tr = ctx.traces[trace]; tr.clear();
      [...(one.sets.get(one.key) || new Map()).values()].sort((p, q) => p[0] - q[0]).forEach(([px, py]) => tr.add(px, py));
    }
    function plot(one, trace, key, x, y) {
      one.key = key;
      if (!one.sets.has(key)) one.sets.set(key, new Map());
      one.sets.get(key).set(fix(x, 3), [x, y]);
      show(one, trace);
    }
    function lawCurves() {   // (advanced) the rule F = mv²/r through the points: against the speed (as far as the motor goes), against the radius (at this speed)
      const a = ctx.traces.fvLaw, b = ctx.traces.frLaw; a.clear(); b.clear();
      if (!ctx.advanced) return;
      const m = mass(), r = radius(), most = TAU * r / 1, v = speedOf(r);
      for (let k = 0; k <= 40; k++) { const u = most * k / 40; a.add(u, m * u * u / r); }
      for (let k = 0; k <= 40; k++) { const q = 0.1 + 0.2 * k / 40; b.add(q, m * v * v / q); }
    }
    function regraph() {   // the settings changed: each graph shows the set that goes with them
      const m = mass(), r = radius();
      lawCurves();
      fv.key = `${m}|${r}`; fr.key = `${m}|${fix(speedOf(r), 3)}`;
      show(fv, 'fv'); show(fr, 'fr');
    }
    function record() {
      const m = mass(), Tm = period(), table = ctx.tables.table;
      for (const r of ctx.values.pair ? [radius(), radiusB()] : [radius()]) {
        const v = speedOf(r), F = m * v * v / r;
        const row = [m.toFixed(1), r.toFixed(2), Tm.toFixed(1), fix(v, 2), fix(TAU / Tm, 2), fix(v * v / r, 2), fix(F, 2)];
        if (!table.rows.some((one) => one.join() === row.join())) table.add(row);
        if (r === radius()) { plot(fv, 'fv', `${m}|${r}`, v, F); plot(fr, 'fr', `${m}|${fix(v, 3)}`, r, F); }   // (the graphs: puck A)
      }
    }

    function draw1() {
      const v = ctx.values, r = radius() * U, rB = radiusB() * U, Tm = period(), m = mass(), pair = Boolean(v.pair);
      const speedA = speedOf(radius()), speedB = speedOf(radiusB()), fA = m * speedA * speedA / radius(), fB = m * speedB * speedB / radiusB();
      const accA = speedA * speedA / radius(), accB = speedB * speedB / radiusB();
      hub.rotation.y = run.phi;
      CTRL.x = tall() ? 1.9 : 3.2; ctrl.position.x = CTRL.x;   // (upright screens show less of the back rim)
      const free = Boolean(run.free);
      const a = free ? freeAt() : ringAt(r, run.phi, 0);
      pA.g.position.set(a.x, Y0 + 0.003, a.z); pA.g.rotation.y = run.phi;
      pB.g.visible = pB.string.visible = pair; pA.tag.visible = pair;
      const b = ringAt(rB, run.phi + Math.PI, 0); pB.g.position.set(b.x, Y0 + 0.003, b.z); pB.g.rotation.y = run.phi;
      const discs = Math.round((m - 0.1) * 10), top = Y0 + PUCK_H + DISC * discs;
      for (const p of [pA, pB]) { p.discs.forEach((d, k) => { d.visible = k < discs; }); p.tag.position.y = PUCK_H + DISC * discs + 0.006; }
      const stretch = (one, to, reach) => {   // the string from the hub towards a puck, reach units long
        way.set(to.x, 0, to.z).normalize();
        one.scale.set(1, reach, 1); one.position.set(way.x * (0.18 + reach / 2), SY, way.z * (0.18 + reach / 2));
        one.quaternion.setFromUnitVectors(UP, way);
      };
      // (let go: only a short end is left on the hub, turning with it)
      stretch(pA.string, free ? ringAt(1, run.phi, 0) : a, free ? 0.25 : Math.max(0.01, r - 0.18 - PUCK));
      if (pair) stretch(pB.string, b, Math.max(0.01, rB - 0.18 - PUCK));
      markRel.visible = !pair;
      ringAt(r, markPhi, Y0 + 0.004, markRel.position); markRel.rotation.z = -markPhi;
      const lines = [];
      if (free) { const from = new T.Vector3(run.free.from.x, Y0 + 0.01, run.free.from.z); lines.push(from, from.clone().addScaledVector(run.free.dir, reachRim(run.free.from, run.free.dir, PUCK))); }
      // the marks every MARK s (the last turn on the circle, and all of the way after it was let go) and the path
      marks1.visible = Boolean(v.marks);
      if (v.marks) {
        const pts = [], end = free ? run.free.tAt : run.t;
        for (let k = Math.ceil((run.since - 1e-9) / MARK); k * MARK <= run.t + 1e-9; k++) {
          const t = k * MARK;
          if (t < end - Tm - 1e-9) continue;
          for (const [rr, side] of pair ? [[r, 0], [rB, Math.PI]] : [[r, 0]]) {
            const p = side ? ringAt(rr, run.phi + side - TAU / Tm * (run.t - t), 0) : placeAt(t, rr);
            pts.push(p.setY(Y0 + 0.012));
          }
        }
        setMarks(marks1, pts);
      }
      path1.visible = Boolean(v.path);
      if (v.path) {
        const ring = arcPoints(r, 0, TAU, Y0 + 0.014);
        if (pair) setPath(path1, [ring, arcPoints(rB, 0, TAU, Y0 + 0.014)]);
        else if (free) setPath(path1, [ring, [run.free.from.clone().setY(Y0 + 0.014), a.clone().setY(Y0 + 0.014)]]);
        else setPath(path1, [ring]);
      }
      // the angle turned since the start (figure I-13): from the x axis, within this turn
      const showAngle = Boolean(v.angle) && !free;
      const turned = ((run.phi % TAU) + TAU) % TAU;
      sector.visible = showAngle && turned > 1e-3;
      if (showAngle) {
        const key = `${r}|${fix(turned, 3)}`;
        if (sector.visible && key !== sectorKey) { sectorKey = key; sector.geometry.dispose(); sector.geometry = new T.CircleGeometry(r, Math.max(6, Math.ceil(turned / (4 * RAD))), 0, turned); }
        lines.push(new T.Vector3(0, Y0 + 0.012, 0), new T.Vector3(r + 0.6, Y0 + 0.012, 0));   // (the x axis)
      }
      L1.angle.l.show(showAngle);
      if (showAngle) { ringAt(r * 0.55, turned / 2, Y0 + 0.02, L1.angle.at); L1.angle.l.write(`회전각 ${it('θ')} = ${fix(turned, 2)} rad (${Math.round(turned / RAD)}°)`); }   // (within this turn: the clock above goes on)
      // the arrows, from the middle of each puck (a little above the table so they show)
      const cA = new T.Vector3(a.x, Y0 + PUCK_H / 2, a.z), cB = new T.Vector3(b.x, Y0 + PUCK_H / 2, b.z);
      const moving = !(free && run.free.stopped);
      const velA = (free ? run.free.dir.clone() : along(run.phi)).multiplyScalar(speedA * PER_V), velB = along(run.phi + Math.PI).multiplyScalar(speedB * PER_V);
      setArrow(AR.vA, cA, velA, Boolean(v.velocity) && moving);
      setArrow(AR.vB, cB, velB, Boolean(v.velocity) && pair);
      const inA = new T.Vector3(-a.x, 0, -a.z).normalize(), inB = new T.Vector3(-b.x, 0, -b.z).normalize();
      // (the string pulls where it is tied, at the inner edge of the puck: drawn from there, so a short arrow is not hidden in the puck)
      const tieA = cA.clone().addScaledVector(inA, PUCK), tieB = cB.clone().addScaledVector(inB, PUCK);
      setArrow(AR.tA, tieA, inA.clone().multiplyScalar(fA * PER_F), Boolean(v.force) && !free);
      setArrow(AR.tB, tieB, inB.clone().multiplyScalar(fB * PER_F), Boolean(v.force) && pair);
      setArrow(AR.gA, cA, new T.Vector3(0, -m * G * PER_F, 0), Boolean(v.force) && !pair);
      setArrow(AR.nA, cA, new T.Vector3(0, m * G * PER_F, 0), Boolean(v.force) && !pair);
      // (advanced) the string pulls the post too, as hard, towards the puck: that force acts on the post (on the thrower's hand), not on the puck
      const pullOn = Boolean(v.pull) && ctx.advanced && !free;
      const postA = new T.Vector3(0, SY, 0).addScaledVector(inA, -0.18), postB = new T.Vector3(0, SY, 0).addScaledVector(inB, -0.18);
      setArrow(AR.pullA, postA, inA.clone().multiplyScalar(-fA * PER_F), pullOn);
      setArrow(AR.pullB, postB, inB.clone().multiplyScalar(-fB * PER_F), pullOn && pair);
      name(L1.pullA, AR.pullA, postA.clone().addScaledVector(inA, -fA * PER_F / 2).add(new T.Vector3(0, -0.15, 0.55)), '줄이 기둥을 당기는 힘 (기둥에 작용)');
      name(L1.pullB, AR.pullB, postB.clone().addScaledVector(inB, -fB * PER_F / 2).add(new T.Vector3(0, -0.15, -0.55)), '줄이 기둥을 당기는 힘');
      // the centripetal acceleration: from the middle of the puck, drawn on its top
      const hiA = new T.Vector3(a.x, top + 0.04, a.z), hiB = new T.Vector3(b.x, top + 0.04, b.z);
      setArrow(AR.aA, hiA, inA.clone().multiplyScalar(accA * PER_A), Boolean(v.accel) && !free);
      setArrow(AR.aB, hiB, inB.clone().multiplyScalar(accB * PER_A), Boolean(v.accel) && pair);
      // the change of velocity (figure I-14): v₁ at P (Δθ before), v₂ at Q (now); outside the circle, beyond the middle M of
      // the arc PQ, the two drawn from one point and Δv = v₂ − v₁ between their tips: it points to the middle of the circle (the dashed line)
      const showDv = Boolean(v.dv) && !free, dth = Number(v.dtheta || 30) * RAD;
      const P = ringAt(r, run.phi - dth, Y0 + PUCK_H / 2), Mid = ringAt(r + 1.1, run.phi - dth / 2, Y0 + PUCK_H / 2);
      const v1 = along(run.phi - dth).multiplyScalar(speedA * PER_V), v2 = along(run.phi).multiplyScalar(speedA * PER_V);
      setArrow(AR.v1, P, v1, showDv);
      setArrow(AR.v2, cA, v2, showDv && !v.velocity);
      const tail = Mid.clone().sub(v1.clone().add(v2).multiplyScalar(0.5));   // (so the middle of Δv is at M, and Δv lies along the radius through M)
      setArrow(AR.m1, tail, v1, showDv); setArrow(AR.m2, tail, v2, showDv);
      setArrow(AR.dv, tail.clone().add(v1), v2.clone().sub(v1), showDv);
      if (showDv) lines.push(Mid.clone(), new T.Vector3(0, Mid.y, 0));
      dashLines(dashes, lines);
      name(L1.vA, AR.vA, tipOf(cA, velA), showDv ? `속도 ${it('v')}<sub>2</sub>` : '속도');
      name(L1.vB, AR.vB, tipOf(cB, velB), '속도');
      name(L1.tA, AR.tA, tieA.clone().addScaledVector(inA, fA * PER_F / 2).addScaledVector(along(run.phi), -0.75), pair ? '줄의 장력' : '줄의 장력 (= 알짜힘 = 구심력)');
      name(L1.tB, AR.tB, tieB.clone().addScaledVector(inB, fB * PER_F / 2).addScaledVector(along(run.phi + Math.PI), -0.75), '줄의 장력');
      name(L1.gA, AR.gA, cA.clone().addScaledVector(inA, -0.75).add(new T.Vector3(0, -m * G * PER_F, 0)), '중력');
      name(L1.nA, AR.nA, cA.clone().addScaledVector(inA, -0.9).add(new T.Vector3(0, m * G * PER_F, 0)), '수직 항력');
      name(L1.aA, AR.aA, hiA.clone().addScaledVector(inA, accA * PER_A).add(new T.Vector3(0, 0.25, 0)), '구심 가속도');
      name(L1.aB, AR.aB, hiB.clone().addScaledVector(inB, accB * PER_A).add(new T.Vector3(0, 0.25, 0)), '구심 가속도');
      name(L1.v1, AR.v1, tipOf(P, v1), `${it('v')}<sub>1</sub>`);
      name(L1.dv, AR.dv, Mid.clone().addScaledVector(ringAt(1, run.phi - dth / 2, 0), 0.45).add(new T.Vector3(0, 0.3, 0)), `Δ${it('v')}`);
      if (showDv && !v.velocity) { L1.vA.l.show(true); L1.vA.at.copy(tipOf(cA, v2)); L1.vA.l.write(`${it('v')}<sub>2</sub>`); }
      // what is set, always shown
      if (tall()) L1.period.at.set(CTRL.x, CTRL.y - 0.6, CTRL.z + 0.9); else L1.period.at.set(CTRL.x, CTRL.y + 0.75, CTRL.z); L1.period.l.write(`주기 <b>${Tm.toFixed(1)} s</b>`); L1.period.l.show(true);
      L1.sensor.at.set(0, Y0 + 0.75, -0.2); L1.sensor.l.write(free ? '장력 <b>0.00 N</b>' : pair ? `장력 A <b>${fix(fA, 2)} N</b> · B <b>${fix(fB, 2)} N</b>` : `장력 <b>${fix(fA, 2)} N</b>`); L1.sensor.l.show(true);
      const quiet = v.force || v.accel || v.dv;   // (the mass over the puck would sit on the arrows' names)
      L1.massA.at.set(a.x, top + 0.1, a.z); L1.massA.l.write(`${m.toFixed(1)} kg`); L1.massA.l.show(!quiet && !free && (!v.numbers || pair));
      L1.massB.at.set(b.x, top + 0.1, b.z); L1.massB.l.write(`${m.toFixed(1)} kg`); L1.massB.l.show(pair && !quiet);
      L1.mark.at.copy(markRel.position); L1.mark.l.write('놓는 곳'); L1.mark.l.show(!pair && !free);
      ringAt(r + 0.3, markPhi, Y0, L1.letGo.at);   // (just outside the circle, under the mark)
      L1.letGo.l.write(run.armed ? '지날 때 놓음' : '<b>줄 놓기</b>'); L1.letGo.l.show(!pair && !free);
      L1.state.at.set(a.x, Y0 + 0.5, a.z); L1.state.l.write('테두리에 닿음'); L1.state.l.show(free && run.free.stopped);
      L1.list.l.show(Boolean(v.numbers));
      const rules = [];   // (advanced) the rules: under the values, or on upright screens above the scene
      if (v.numbers) {
        const out = [];
        if (pair) {
          out.push(`주기 ${it('T')} ${Tm.toFixed(1)} s (A, B 같음) · 각속도 ${it('ω')} ${fix(TAU / Tm, 2)} rad/s`,
            `A: 반지름 ${radius().toFixed(2)} m · 속력 ${fix(speedA, 2)} m/s · 구심 가속도 ${fix(accA, 2)} m/s²`,
            `B: 반지름 ${radiusB().toFixed(2)} m · 속력 ${fix(speedB, 2)} m/s · 구심 가속도 ${fix(accB, 2)} m/s²`);
        } else {
          if (tall()) out.push(`반지름 ${radius().toFixed(2)} m · 속력 ${fix(speedA, 3)} m/s · 각속도 ${fix(TAU / Tm, 2)} rad/s`);   // (upright: the mass and the period are by the puck and the dial)
          else out.push(`질량 ${m.toFixed(1)} kg · 반지름 ${radius().toFixed(2)} m · 주기 ${it('T')} ${Tm.toFixed(1)} s`,
            `속력 ${it('v')} = 2π${it('r')} ÷ ${it('T')} = ${fix(speedA, 3)} m/s · 각속도 ${it('ω')} ${fix(TAU / Tm, 2)} rad/s`);
          if (free) out.push(run.free.stopped ? '<b>줄을 놓음 — 테두리에 닿음</b>' : '<b>줄을 놓음</b> — 수평 방향의 힘 없음 (알짜힘 0): 등속 직선 운동');
          else {
            out.push(`구심 가속도 ${fix(accA, 2)} m/s² · 줄의 장력 ${fix(fA, 2)} N (= ${it('mv')}²/${it('r')})`, '중력과 수직 항력은 비김 · 운동 방향의 힘은 없음');
            if (showDv) out.push(`속도 변화량 Δ${it('v')} ${fix(2 * speedA * Math.sin(dth / 2), 2)} m/s (Δθ ${Math.round(dth / RAD)}°, Δ${it('t')} ${fix(Tm * dth / TAU, 3)} s) — 원의 중심 쪽`);
            if (showDv && ctx.advanced) { const rate = 2 * speedA * Math.sin(dth / 2) / (Tm * dth / TAU); (tall() ? rules : out).push(`Δ${it('v')} ÷ Δ${it('t')} = ${fix(rate, 3)} m/s² → ${it('v')}²/${it('r')} = ${fix(accA, 3)} m/s² (${fix(rate / accA, 3)}배)`); }
            if (ctx.advanced) rules.push(`구심력(${it('F')}) = 질량(${it('m')}) × 속력²(${it('v')}²) ÷ 반지름(${it('r')})`, `= ${m.toFixed(1)} kg × (${fix(speedA, 3)} m/s)² ÷ ${radius().toFixed(2)} m = ${fix(fA, 2)} N`,
              `구심 가속도(${it('a')}) = ${it('v')}² ÷ ${it('r')} = ${it('r')}${it('ω')}² = ${fix(accA, 2)} m/s²`, ...(tall() ? [] : [`주기(${it('T')}) = 2π × 반지름(${it('r')}) ÷ 속력(${it('v')}) = ${Tm.toFixed(1)} s`]), '(반올림하기 전의 속력으로 계산)');   // (upright: fewer lines above the scene)
          }
        }
        if (!tall() && rules.length) out.push('', ...rules);
        L1.list.l.write(out.join('<br>'));
        if (tall()) L1.list.at.set(0, 0.6, 3.9); else L1.list.at.set(-4.6, 0.6, -1.8);   // (the far left corner of the table, where nothing moves)
      }
      L1.rule.l.show(tall() && rules.length > 0);
      if (tall() && rules.length) { L1.rule.l.write(rules.join('<br>')); L1.rule.at.set(0, 2.45, -4.2); }
    }

    const ray = new T.Raycaster(), hit = new T.Vector3(), flat = new T.Plane(new T.Vector3(0, 1, 0), -SY);
    const tool1 = {
      pick(r) {
        ray.ray.copy(r); world.updateMatrixWorld(true);
        const list = [pA.body, ...pA.discs, dial, dialGrip, ...(ctx.values.pair ? [pB.body, ...pB.discs] : [markRel])];
        const found = ray.intersectObjects(list, false)[0];
        return found ? found.object.userData.grip : null;
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) {
        if (!r.intersectPlane(flat, hit)) return false;
        const rOf = grip.kind === 'rB' ? radiusB() : radius();
        grab = { kind: grip.kind, from: hit.clone(), period: period(), shifted: false, off: Math.hypot(hit.x, hit.z) / U - rOf };   // (off: how far from the puck's middle it was held)
        return true;
      },
      move(r) {
        if (!grab || !r.intersectPlane(flat, hit)) return;
        if (!grab.shifted) {   // (a press that does not move is a tap: on a puck it changes the mass)
          if (hit.distanceTo(grab.from) < 0.12) return;
          grab.shifted = true;
          const lockedId = { period: 'period', r: 'radius', rB: 'radiusB' }[grab.kind];
          if ((grab.kind !== 'mark' || run.free) && !(lockedId && ctx.locked.has(lockedId))) { ctx.setPlaying(false); if (run.free) toStart(); }
        }
        const out = Math.hypot(hit.x, hit.z) / U - (grab.off || 0);
        if (grab.kind === 'period') {   // the dial: dragged to the right is a shorter period (faster), 0.1 s for every 2 cm of the pointer
          const where = new T.Vector3(CTRL.x, CTRL.y + 1.3, CTRL.z);
          if (ctx.locked.has('period')) { say('잠금', where); return; }
          const to = Math.max(1, Math.min(4, Math.round((grab.period - (hit.x - grab.from.x) / 2) * 10) / 10));
          if (to !== period()) ctx.set('period', to);
          say(`주기 ${period().toFixed(1)} s`, where);
          return;
        }
        if (grab.kind === 'mark') {   // the mark, round the circle
          markPhi = Math.atan2(-hit.z, hit.x); moved = true;
          say('놓는 곳', markRel.position.clone().add(new T.Vector3(0, 0.8, 0)));
          return;
        }
        const id = grab.kind === 'rB' ? 'radiusB' : 'radius';
        const where = (id === 'radius' ? pA : pB).g.position.clone().add(new T.Vector3(0, 1.0, 0));
        if (ctx.locked.has(id)) { say('잠금', where); return; }
        let to = Math.round(out * 100) / 100;
        if (id === 'radius') to = Math.max(0.1, Math.min(ctx.values.pair ? radiusB() - 0.07 : 0.3, to));
        else to = Math.max(Math.max(0.17, radius() + 0.07), Math.min(0.3, to));
        if (to !== ctx.values[id]) ctx.set(id, Math.round(to * 100) / 100);
        say(`반지름 ${(id === 'radius' ? radius() : radiusB()).toFixed(2)} m`, where);
      },
      end() {
        const tap = grab && !grab.shifted && (grab.kind === 'r' || grab.kind === 'rB');
        grab = null; tip.show(false); moved = true;
        if (!tap) return;
        const where = pA.g.position.clone().add(new T.Vector3(0, 1.0, 0));
        if (ctx.locked.has('mass')) { say('잠금', where); setTimeout(() => tip.show(false), 1200); return; }
        ctx.set('mass', mass() >= 0.3 ? 0.1 : Math.round((mass() + 0.1) * 10) / 10);   // (0.1 → 0.2 → 0.3 → 0.1 kg)
      },
    };
    const string = {
      group: S1, labels: L1, tool: tool1, draw: draw1, toStart,
      play(on) { if (on && run.free && run.free.stopped) toStart(); },
      tick: advance,
      action(id) {
        if (id === 'reset') toStart();
        if (id === 'release') armRelease();
        if (id === 'step' && run.free && run.free.stopped && !stopSoon) toStart();
      },
    };

    // ====================================== the tube ======================================
    const S2 = new T.Group(); world.add(S2);
    const IN = -Math.PI / 2;                        // where the ball goes in: in front, going to the right
    const TY = Y0 + BALL;                           // the height of the ball's middle (and the tube's)
    let tubeMesh = null, tubeArc = 0;
    const capIn = add(S2, new T.TorusGeometry(0.21, 0.035, 8, 20), M.steel, 0, TY, 0), capOut = add(S2, new T.TorusGeometry(0.21, 0.035, 8, 20), M.steel, 0, TY, 0);
    capOut.userData.grip = { kind: 'arc' };
    const gripOut = add(S2, new T.SphereGeometry(0.3, 12, 8), new T.MeshBasicMaterial({ visible: false }), 0, TY, 0, false); gripOut.userData.grip = { kind: 'arc' };
    function buildTube(arc) {
      if (tubeMesh && tubeArc === arc) return;
      if (tubeMesh) { S2.remove(tubeMesh); tubeMesh.geometry.dispose(); }
      const geo = new T.TorusGeometry(TUBE + 0.02, 0.2, 12, Math.max(16, Math.round(arc / 3)), arc * RAD); geo.rotateX(-Math.PI / 2);
      tubeMesh = add(S2, geo, M.glass, 0, TY, 0, false, false); tubeMesh.rotation.y = IN; tubeMesh.renderOrder = 2; tubeArc = arc;
      for (const [cap, phi] of [[capIn, IN], [capOut, IN + arc * RAD]]) {   // (rings round the two ends, facing along the tube)
        ringAt(TUBE + 0.02, phi, TY, cap.position); cap.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), along(phi));
      }
      gripOut.position.copy(capOut.position);
    }
    const ball = add(S2, new T.SphereGeometry(BALL, 24, 18), M.ball, 0, TY, 0);
    // the launcher: a short barrel along the tangent behind the way in, its rod and knob; it draws back once it has pushed
    const launcher = new T.Group(); S2.add(launcher);
    const barrel = add(launcher, cyl(0.2, 0.2, 1.2, 20), M.barrel, -0.6, 0, 0); barrel.rotation.z = Math.PI / 2; barrel.userData.grip = { kind: 'speed' };
    const rod = add(launcher, cyl(0.035, 0.035, 1, 8), M.steel, 0, 0, 0); rod.rotation.z = Math.PI / 2;
    const knob = add(launcher, new T.SphereGeometry(0.2, 16, 12), M.knob, 0, 0, 0); knob.userData.grip = { kind: 'speed' };
    add(launcher, box(1.0, 0.1, 0.5), M.dark, -0.7, Y0 + 0.05 - TY, 0);   // (its foot on the table)
    const AR2 = { v: arrowOf(INK, 0.035), wall: arrowOf(BLUE, 0.035), acc: arrowOf(ORANGE, 0.03) };
    for (const a of Object.values(AR2)) S2.add(a);
    const dashes2 = dashesOf(S2), marks2 = marksOf(S2, new T.SphereGeometry(BALL, 14, 10)), path2 = pathOf(S2);
    const L2 = labelSet([['speed', false, 0.3], ['state', false, 0.4], ['v', false, 0.05], ['wall', false, 0.05], ['acc', false, 0.05], ['list', true, -0.01], ['rule', true, -0.01]]);

    // shot.state: 'ready' (the knob pulled, the ball at the way in), 'run', 'done' (stopped at the rim); in the tube for s ≤ r·arc, then straight
    const speed = () => Math.round(ctx.values.speed * 10) / 10, arcOf = () => Math.round(ctx.values.arc / 5) * 5;
    const shot = { state: 'ready', t: 0, v0: 1, arc: 270, stop: Infinity, back: 0 };
    function exitOf() { const phi = IN + shot.arc * RAD; return { phi, from: ringAt(TUBE, phi, TY), dir: along(phi) }; }
    function stopLength() {   // how far past the end of the tube the ball goes before the rim (units)
      const { from, dir } = exitOf();
      return reachRim(from, dir, BALL);
    }
    function at2(t) {   // where the ball is and which way it goes, t s after it was pushed
      const s = shot.v0 * t * U, inTube = TUBE * shot.arc * RAD;
      if (s <= inTube) { const phi = IN + s / TUBE; return { p: ringAt(TUBE, phi, TY), dir: along(phi), phi, inside: true }; }
      const e = exitOf(), d = Math.min(s - inTube, shot.stop);
      return { p: e.from.clone().addScaledVector(e.dir, d), dir: e.dir, inside: false };
    }
    function record2() {
      const inTube = TUBE / U * shot.arc * RAD / shot.v0, row = [shot.v0.toFixed(1), String(shot.arc), fix(inTube, 3), fix(BALL_M * shot.v0 * shot.v0 / (TUBE / U), 3), fix(shot.v0 * shot.v0 / (TUBE / U), 2)];
      const table = ctx.tables.table2;
      if (!table.rows.some((one) => one.join() === row.join())) table.add(row);
    }
    function toReady2() { Object.assign(shot, { state: 'ready', t: 0, v0: speed(), arc: arcOf(), back: 0, out: false }); shot.stop = stopLength(); ctx.seek(0); moved = true; }
    function fire2(play = true) {
      Object.assign(shot, { state: 'run', t: 0, v0: speed(), arc: arcOf(), back: 0, out: false }); shot.stop = stopLength();
      ctx.seek(0); if (play) ctx.setPlaying(true); moved = true;
    }
    function advance2(dt) {
      if (shot.state !== 'run') { ctx.seek(shot.t); return; }
      shot.t += dt; shot.back = Math.min(1, shot.back + dt / 0.25);
      const end = (TUBE * shot.arc * RAD + shot.stop) / (shot.v0 * U);
      if (!shot.out && shot.t >= TUBE * shot.arc * RAD / (shot.v0 * U)) { shot.out = true; record2(); }   // (out of the tube)
      if (shot.t >= end) { shot.t = end; shot.state = 'done'; stopSoon = true; }
      ctx.seek(shot.t); moved = true;
    }
    function draw2() {
      const v = ctx.values, ready = shot.state === 'ready', v0 = ready ? speed() : shot.v0;
      buildTube(ready ? arcOf() : shot.arc);
      if (ready) { shot.arc = arcOf(); shot.stop = stopLength(); }
      const q = ready ? { p: ringAt(TUBE, IN, TY), dir: along(IN), inside: true } : at2(shot.t);
      ball.position.copy(q.p);
      // the launcher: its mouth just behind the way in, drawn back 2.6 units after the push (so the ball coming out does not meet it)
      const mouth = ringAt(TUBE, IN, TY).addScaledVector(along(IN), -0.22 - 2.6 * shot.back);
      launcher.position.copy(mouth); launcher.visible = ready || shot.back < 1;   // (drawn back, then put away: the ball coming out of a tube longer than about 210° crosses its line)
      const pulled = ready ? PULL * v0 : 0;
      rod.scale.y = 0.3 + pulled; rod.position.x = -1.2 - (0.3 + pulled) / 2; knob.position.x = -1.2 - 0.3 - pulled - 0.2;
      const e = exitOf();
      if (!ready && !q.inside) { const from = new T.Vector3(e.from.x, Y0 + 0.01, e.from.z); dashLines(dashes2, [from, from.clone().addScaledVector(e.dir, shot.stop)]); }
      else dashes2.count = 0;
      // the marks every MARK s and the path so far
      marks2.visible = Boolean(v.marks) && !ready;
      if (marks2.visible) { const pts = []; for (let k = 0; k * MARK <= shot.t + 1e-9; k++) pts.push(at2(k * MARK).p); setMarks(marks2, pts); }
      path2.visible = Boolean(v.path) && !ready;
      if (path2.visible) {
        const pathY = Y0 + 0.01;
        const arcTo = q.inside ? q.phi : IN + shot.arc * RAD, lists = [arcPoints(TUBE, IN, arcTo, pathY)];
        if (!q.inside) lists.push([e.from.clone().setY(pathY), q.p.clone().setY(pathY)]);
        setPath(path2, lists);
      }
      const moving = shot.state === 'run', vel = q.dir.clone().multiplyScalar(v0 * PER_V), F = BALL_M * v0 * v0 / (TUBE / U);
      const inward = new T.Vector3(-q.p.x, 0, -q.p.z).normalize().multiplyScalar(F * PER_F);
      setArrow(AR2.v, q.p, vel, Boolean(v.velocity) && moving);
      setArrow(AR2.wall, q.p, inward, Boolean(v.force) && moving && q.inside);
      const accel = new T.Vector3(-q.p.x, 0, -q.p.z).normalize().multiplyScalar(v0 * v0 / (TUBE / U) * PER_A), hi = q.p.clone().add(new T.Vector3(0, BALL + 0.05, 0));
      setArrow(AR2.acc, hi, accel, Boolean(v.accel) && moving && q.inside);
      name(L2.acc, AR2.acc, hi.clone().add(accel).add(new T.Vector3(0, 0.3, 0)), '구심 가속도');
      name(L2.v, AR2.v, tipOf(q.p, vel, 0.5), '속도');
      name(L2.wall, AR2.wall, tipOf(q.p, inward, 1.3), '관의 벽이 미는 힘 (= 알짜힘 = 구심력)');
      L2.speed.at.copy(knob.getWorldPosition(new T.Vector3())).add(new T.Vector3(0, 0.3, 0)); L2.speed.l.write(`<b>${v0.toFixed(1)} m/s</b>`); L2.speed.l.show(ready);
      L2.state.at.copy(q.p); L2.state.l.write('테두리에 닿음'); L2.state.l.show(shot.state === 'done');
      L2.list.l.show(Boolean(v.numbers));
      const rules = [];
      if (v.numbers) {
        const out = [`처음 속력 ${v0.toFixed(1)} m/s · 관의 반지름 ${fix(TUBE / U, 2)} m · 공 ${BALL_M.toFixed(2)} kg`];
        if (ready || q.inside) out.push(`관 속: 벽이 미는 힘 ${fix(F, 3)} N (= ${it('mv')}²/${it('r')})${tall() ? '<br>' : ' · '}구심 가속도 ${fix(v0 * v0 / (TUBE / U), 2)} m/s²`);
        else out.push(shot.state === 'done' ? '<b>관을 나와 곧게 가다가 테두리에 닿음</b>' : `<b>관을 나옴</b> — 수평 방향의 힘 없음:${tall() ? '<br>' : ' '}나온 곳의 접선 방향으로 등속 직선 운동`);
        if (ctx.advanced) rules.push(`벽이 미는 힘(${it('F')}) = 질량(${it('m')}) × 속력²(${it('v')}²) ÷ 반지름(${it('r')})`, `= ${BALL_M.toFixed(2)} kg × (${v0.toFixed(1)} m/s)² ÷ ${fix(TUBE / U, 2)} m = ${fix(F, 3)} N`,
          `관 속에서 걸린 시간 = 관의 길이 ÷ 속력`, `= 2π${it('r')} × (${(ready ? arcOf() : shot.arc)}° ÷ 360°) ÷ ${it('v')} = ${fix(TUBE / U * (ready ? arcOf() : shot.arc) * RAD / v0, 3)} s`);
        if (!tall() && rules.length) out.push('', ...rules);
        L2.list.l.write(out.join('<br>'));
        if (tall()) L2.list.at.set(-1.2, 0.6, 3.9); else L2.list.at.set(4.9, 0.6, -1.6);
      }
      L2.rule.l.show(tall() && rules.length > 0);
      if (tall() && rules.length) { L2.rule.l.write(rules.join('<br>')); L2.rule.at.set(-1.2, 2.45, -4.2); }
    }
    const tool2 = {
      pick(r) {
        ray.ray.copy(r); world.updateMatrixWorld(true);
        const found = ray.intersectObjects([knob, barrel, capOut, gripOut], false)[0];
        return found ? found.object.userData.grip : null;
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) {
        if (!r.intersectPlane(new T.Plane(UP, -TY), hit)) return false;
        if (ctx.locked.has(grip.kind === 'speed' ? 'speed' : 'arc')) { grab = { kind: grip.kind, locked: true }; say('잠금', hit.clone().add(new T.Vector3(0, 0.8, 0))); return true; }   // (locked: nothing stops)
        ctx.setPlaying(false);
        if (shot.state !== 'ready') toReady2();
        grab = { kind: grip.kind, from: hit.clone(), v: speed() };
        return true;
      },
      move(r) {
        if (!grab || grab.locked || !r.intersectPlane(new T.Plane(UP, -TY), hit)) return;
        if (grab.kind === 'speed') {   // pulled back (to the left): 10 cm for each m/s
          const where = knob.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.8, 0));
          if (ctx.locked.has('speed')) { say('잠금', where); return; }
          const to = Math.max(0.5, Math.min(1.5, Math.round((grab.v + (grab.from.x - hit.x) / PULL) * 10) / 10));
          if (to !== speed()) ctx.set('speed', to);
          say(`처음 속력 ${speed().toFixed(1)} m/s`, where);
          return;
        }
        const where = capOut.position.clone().add(new T.Vector3(0, 0.8, 0));
        if (ctx.locked.has('arc')) { say('잠금', where); return; }
        let deg = (Math.atan2(-hit.z, hit.x) - IN) / RAD; deg = ((deg % 360) + 360) % 360;
        const to = Math.max(90, Math.min(300, Math.round(deg / 5) * 5));
        if (to !== arcOf()) ctx.set('arc', to);
        say(`관의 길이 ${arcOf()}°`, where);
      },
      end() {
        const shoot = grab && grab.kind === 'speed' && !grab.locked;
        grab = null; tip.show(false); moved = true;
        if (shoot) fire2();
      },
    };
    const tube = {
      group: S2, labels: L2, tool: tool2, draw: draw2, toStart: toReady2,
      play(on) { if (!on) return; if (shot.state === 'done') toReady2(); if (shot.state === 'ready') fire2(); },
      tick: advance2,
      action(id) {
        if (id === 'reset') toReady2();
        if (id === 'step' && shot.state === 'ready') { fire2(false); advance2(0.05); }   // (one step from held: pushed, and the first step taken)
        if (id === 'step' && shot.state === 'done' && !stopSoon) toReady2();
      },
    };

    // ====================================== the pendulum ======================================
    const S3 = new T.Group(); world.add(S3);
    const POST = { x: -4.5, z: -3.6 };                 // the stand's post: to the left, behind (out of the bob's way)
    const M3 = { post: mat(0x9aa1b1, { roughness: 0.5, metalness: 0.4 }), base: mat(0x4b5163), bob: mat(0xc9a24a, { roughness: 0.4, metalness: 0.45 }), ring: mat(0xe2b48f),
      dial: new T.MeshBasicMaterial({ color: 0xfdfbf3, transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide }) };
    const standParts = new T.Group();
    add(standParts, box(1.8, 0.14, 1.2), M3.base, POST.x, 0.07, POST.z);
    add(standParts, cyl(0.08, 0.08, PIV + 1.2, 16), M3.post, POST.x, (PIV + 1.2) / 2, POST.z);
    // the arm from the top of the post to the clamp (a little above the axis, so a bob swung far up passes under it)
    const ARM_Y = PIV + 0.35, armFrom = new T.Vector3(POST.x, ARM_Y, POST.z), armTo = new T.Vector3(0, ARM_Y, 0), armLong = armFrom.distanceTo(armTo);
    const armRod = add(standParts, cyl(0.06, 0.06, armLong, 12), M3.post, 0, 0, 0);
    armRod.position.copy(armFrom).add(armTo).multiplyScalar(0.5); armRod.quaternion.setFromUnitVectors(UP, armTo.clone().sub(armFrom).normalize());
    add(standParts, box(0.3, 0.35, 0.3), M3.base, 0, PIV + 0.2, 0);   // the clamp
    add(standParts, box(0.26, 0.26, 0.26), M3.base, POST.x, ARM_Y, POST.z);   // (where the arm meets the post)
    S3.add(kit.mergeStatic(standParts));
    // the protractor behind the string: a faint half disc under the axis, a mark every 5°, longer every 15°
    const dialTex = kit.canvasTexture(512, 256, (g, w, h) => {
      g.strokeStyle = 'rgba(40,46,60,0.85)'; g.fillStyle = 'rgba(40,46,60,0.85)'; g.lineWidth = 2; g.font = '22px Georgia, serif'; g.textAlign = 'center';
      for (let a = -90; a <= 90; a += 5) {
        const t = a * RAD, long = a % 15 === 0 ? 34 : 18, cx = w / 2, R = h - 6;
        g.beginPath(); g.moveTo(cx + Math.sin(t) * R, Math.cos(t) * R); g.lineTo(cx + Math.sin(t) * (R - long), Math.cos(t) * (R - long)); g.stroke();
        if (a % 30 === 0 && Math.abs(a) < 90) g.fillText(String(Math.abs(a)), cx + Math.sin(t) * (R - 56), Math.cos(t) * (R - 56) + 8);
      }
    });
    const dialFace = add(S3, new T.CircleGeometry(1.6, 48, Math.PI, Math.PI), new T.MeshBasicMaterial({ map: dialTex, transparent: true, depthWrite: false, side: T.DoubleSide }), 0, PIV, -0.12, false);
    // (the texture's top edge is the axis: map the half disc's uv so)
    { const uv = dialFace.geometry.attributes.uv, pos = dialFace.geometry.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, 0.5 + pos.getX(k) / 3.2, 1 + pos.getY(k) / 1.6); uv.needsUpdate = true; }
    const dialCard = add(S3, new T.CircleGeometry(1.6, 48, Math.PI, Math.PI), M3.dial, 0, PIV, -0.13, false);   // (a pale card behind the marks)
    const bob = add(S3, new T.SphereGeometry(BOB, 24, 18), M3.bob, 0, 0, 0); bob.userData.grip = { kind: 'bob' };
    const bobGrip = add(S3, new T.SphereGeometry(0.45, 10, 8), new T.MeshBasicMaterial({ visible: false }), 0, 0, 0, false); bobGrip.userData.grip = { kind: 'bob' };
    const cord = add(S3, cyl(0.012, 0.012, 1, 6), M.string, 0, 0, 0, false);
    // the string's other end: back along the arm and down the post to a ring that slides on it (higher: a longer pendulum)
    const cordArm = add(S3, cyl(0.012, 0.012, armLong, 6), M.string, 0, 0, 0, false);
    cordArm.position.copy(armFrom).add(armTo).multiplyScalar(0.5).add(new T.Vector3(0, -0.09, 0)); cordArm.quaternion.copy(armRod.quaternion);
    const cordPost = add(S3, cyl(0.012, 0.012, 1, 6), M.string, POST.x + 0.1, 0, POST.z, false);
    const RING0 = 2.5;                                 // the ring's height (units) for a 20 cm pendulum; 1 cm higher for every 1 cm longer
    const ring = add(S3, new T.TorusGeometry(0.16, 0.05, 10, 20), M3.ring, POST.x, RING0, POST.z); ring.rotation.x = Math.PI / 2; ring.userData.grip = { kind: 'length' };
    const ringGrip = add(S3, new T.SphereGeometry(0.4, 10, 8), new T.MeshBasicMaterial({ visible: false }), POST.x, RING0, POST.z, false); ringGrip.userData.grip = { kind: 'length' };
    // the arrows on the bob: gravity, the string's pull, the net force and its two parts; velocity
    const PURPLE = 0x8a4fc4;
    const A3 = { g: arrowOf(GREEN, 0.035), t: arrowOf(BLUE, 0.035), net: arrowOf(PURPLE, 0.04), v: arrowOf(INK, 0.035) };
    for (const a of Object.values(A3)) S3.add(a);
    // the five places of figure I-18 (A to E): a faint bob and the three forces at each
    const ghostInk = new T.MeshBasicMaterial({ color: 0xc9a24a, transparent: true, opacity: 0.35, depthWrite: false });
    const FIVE = 'ABCDE'.split('').map(() => {
      const one = { ball: add(S3, new T.SphereGeometry(BOB, 18, 12), ghostInk, 0, 0, 0, false), g: arrowOf(GREEN, 0.028), t: arrowOf(BLUE, 0.028), net: arrowOf(PURPLE, 0.034) };
      S3.add(one.g, one.t, one.net); return one;
    });
    const dashes3 = dashesOf(S3), marks3 = marksOf(S3, new T.SphereGeometry(BOB, 14, 10)), path3 = pathOf(S3);
    const L3 = labelSet([['hold', false, 0.35], ['length', false, 0.3], ['state', false, 0.4], ['g', false, -0.05], ['t', false, 0.05], ['net', false, -0.05],
      ['v', false, 0.05], ...'ABCDE'.split('').map((c) => [`five${c}`, false, 0.35]), ['list', true, -0.01]]);

    // ---------- the swing ----------
    // swing.state: 'hold' (the bob held at the angle set, by hand), 'swing' (perhaps paused); th, om: the angle (rad, + to
    // the right) and its rate; side: which way it is pulled; seen: what this swing has measured so far, for the table
    const lengthOf = () => Math.round(ctx.values.length * 100) / 100, swingOf = () => Math.round(ctx.values.swing);
    const mostSwing = () => (!ctx.advanced ? 45 : coneSet() ? 60 : 90);   // (beyond 90° the string would go slack at the start)
    const coneSet = () => ctx.advanced && ctx.values.kind === 'cone';
    const CONE_R = 0.5;   // (m) the widest circle of the conical pendulum: the stand's post is 57 cm from the axis
    const swing = { state: 'hold', t: 0, th: -30 * RAD, om: 0, side: -1, m: BOB_M, cross: [], period: null, cone: false, phi: 0, turns: 0,   // (pulled to the left first: A on the left, as in figure I-18)
      L: 0.5, th0: 30 * RAD, next: 0, seen: null };
    let swingRuns = [];   // the samples of this swing and the two before it (angle, speed)
    const rate = (th, L) => -G / L * Math.sin(th);
    function rk4(h) {   // one Runge–Kutta step of θ'' = −(g/L) sin θ
      const L = swing.L, th = swing.th, om = swing.om;
      const k1t = om, k1o = rate(th, L);
      const k2t = om + h / 2 * k1o, k2o = rate(th + h / 2 * k1t, L);
      const k3t = om + h / 2 * k2o, k3o = rate(th + h / 2 * k2t, L);
      const k4t = om + h * k3o, k4o = rate(th + h * k3t, L);
      swing.th += h / 6 * (k1t + 2 * k2t + 2 * k3t + k4t); swing.om += h / 6 * (k1o + 2 * k2o + 2 * k3o + k4o);
    }
    const forcesAt = (th, om, L, m = swing.m) => {   // (N) the string's pull, and the net force's parts along the way (+ θ) and towards the axis
      const tension = m * (G * Math.cos(th) + L * om * om);
      return { tension, along: -m * G * Math.sin(th), inward: tension - m * G * Math.cos(th) };
    };
    // (advanced) the period measured: the time between two passes through the lowest point the same way; the graph against the angle, a set for each length
    const periodSets = new Map();
    function periodGraph() {
      const a = ctx.traces.pPer, b = ctx.traces.pPer0; a.clear(); b.clear();
      const L = swing.state === 'hold' ? lengthOf() : swing.L, set = periodSets.get(L.toFixed(2));
      if (set) [...set.values()].sort((p, q) => p[0] - q[0]).forEach(([x, y]) => a.add(x, y));
      const T0 = 2 * Math.PI * Math.sqrt(L / G); b.add(0, T0); b.add(90, T0);
    }
    function toHold3() {
      Object.assign(swing, { state: 'hold', t: 0, L: lengthOf(), th0: swingOf() * RAD * swing.side, om: 0, next: 0, seen: null, m: bobMass(ctx.values, ctx.advanced), cross: [], period: null, cone: coneSet(), phi: swing.side > 0 ? 0 : Math.PI, turns: 0 });
      periodGraph();
      swing.th = swing.th0;
      for (const q of ['pT', 'pW', 'pTan', 'pRad']) ctx.traces[q].clear();
      if (onPend(ctx.values)) ctx.seek(0);   // (not the clock of the other scene, when the pendulum's settings are put back from there)
      moved = true;
      coneLimit();
    }
    const coneMost = () => Math.min(60, Math.floor(Math.asin(Math.min(1, CONE_R / lengthOf())) / RAD + 1e-9));
    function coneLimit() {   // the cone: at most 60°, and a circle no wider than 50 cm (clear of the post)
      if (coneSet() && swingOf() > coneMost()) ctx.set('swing', coneMost());
    }
    function letGo3(play = true) {
      if (swing.state !== 'hold') toHold3();
      Object.assign(swing, { state: 'swing', t: 0, L: lengthOf(), th0: swingOf() * RAD * swing.side, om: 0, next: 0, seen: { bottom: null, done: false }, m: bobMass(ctx.values, ctx.advanced), cross: [], period: null, cone: coneSet(), phi: swing.side > 0 ? 0 : Math.PI, turns: 0 });
      swing.th = swing.th0; periodGraph();
      swingRuns.unshift({ t: [], th: [], v: [] }); swingRuns = swingRuns.slice(0, 3); swing.hist = [];
      refill3(); sample3(); swing.next = 1;
      if (play) ctx.setPlaying(true);
      ctx.seek(0); moved = true;
    }
    function refill3() {
      for (const [q, key] of [['pth', 'th'], ['pv', 'v']]) [0, 1, 2].forEach((k) => {
        const tr = ctx.traces[`${q}${k}`]; tr.clear();
        const one = swingRuns[k]; if (one) one.t.forEach((t, i) => tr.add(t, one[key][i]));
      });
    }
    function sample3() {   // the record, every 0.01 s
      const one = swingRuns[0], f = forcesAt(swing.th, swing.om, swing.L), speed = Math.abs(swing.L * swing.om);
      if (one && swing.t <= 8 + 1e-9) { one.t.push(swing.t); one.th.push(swing.th / RAD); one.v.push(speed); }   // (kept for when it is an earlier swing: as long as the graph shows)
      ctx.traces.pth0.add(swing.t, swing.th / RAD); ctx.traces.pv0.add(swing.t, speed);
      if (swing.hist) { swing.hist.push([swing.t, swing.th]); if (swing.hist.length > 600) swing.hist.splice(0, swing.hist.length - 600); }   // (the last 6 s, for the marks)
      ctx.traces.pT.add(swing.t, f.tension); ctx.traces.pW.add(swing.t, swing.m * G);
      ctx.traces.pTan.add(swing.t, f.along); ctx.traces.pRad.add(swing.t, f.inward);
    }
    // the conical pendulum: round a level circle at ω = √(g ÷ (L cos α)), worked out by the rule (α: the cone's angle)
    const coneOf = (L, alpha, m) => { const w = Math.sqrt(G / (L * Math.cos(alpha))), r = L * Math.sin(alpha); return { w, r, v: w * r, period: 2 * Math.PI / w, tension: m * G / Math.cos(alpha), net: m * G * Math.tan(alpha) }; };
    function advance3(dt) {
      if (swing.state !== 'swing') { ctx.seek(swing.t); return; }
      if (swing.cone) {
        const c = coneOf(swing.L, Math.abs(swing.th0), swing.m);
        swing.t += dt; swing.phi += c.w * dt;
        while (swing.t >= c.period * (swing.turns + 1)) {   // a whole turn: a row of the table
          swing.turns++;
          const row = [swing.L.toFixed(2), String(Math.round(Math.abs(swing.th0) / RAD)), fix(c.r, 3), fix(c.v, 2), fix(c.period, 3), fix(c.tension, 2), fix(c.net, 2)], table = ctx.tables.table4;
          if (!table.rows.some((one) => one.join() === row.join())) table.add(row);
        }
        ctx.seek(swing.t); moved = true; return;
      }
      const until = swing.t + dt;
      while (swing.t < until - 1e-12) {
        const h = Math.min(STEP, until - swing.t), th = swing.th, om = swing.om;
        rk4(h); swing.t += h;
        const seen = swing.seen;
        if (seen && !seen.done) {
          if (!seen.bottom && Math.sign(th) !== Math.sign(swing.th) && th !== 0) {   // through the lowest point: the values there (between the two steps)
            const k = th / (th - swing.th), omB = om + (swing.om - om) * k, f = forcesAt(0, omB, swing.L);
            seen.bottom = { v: Math.abs(swing.L * omB), tension: f.tension, net: f.inward };
          } else if (seen.bottom && Math.sign(om) !== Math.sign(swing.om) && om !== 0) {   // at the far end, standing for a moment
            const k = om / (om - swing.om), thE = th + (swing.th - th) * k;
            seen.done = true; record3(seen.bottom, swing.m * G * Math.abs(Math.sin(thE)));
          }
        }
        if (!swing.period && Math.sign(th) !== Math.sign(swing.th) && th !== 0) {   // through the lowest point (any way): the time, between the two steps
          swing.cross.push(swing.t - h + h * th / (th - swing.th));
          const c = swing.cross;
          if (!swing.period && c.length >= 3) { swing.period = c[2] - c[0]; measured(); }
        }
        if (swing.t >= swing.next * 0.01 - 1e-9) { sample3(); swing.next++; }
      }
      ctx.seek(swing.t); moved = true;
    }
    function record3(bottom, endNet) {
      const row = [swing.L.toFixed(2), String(Math.round(Math.abs(swing.th0) / RAD)), fix(bottom.v, 2), fix(bottom.tension, 2), fix(bottom.net, 2), fix(endNet, 2), swing.m.toFixed(1), '—'];
      const table = ctx.tables.table3, same = table.rows.find((one) => one.slice(0, 7).join() === row.slice(0, 7).join());
      swing.row = !(same && same[7] !== '—');   // (the same row with its period already: nothing to write)
      if (!swing.row) return;
      if (same && table.rows[table.rows.length - 1] === same) table.add(row, true); else table.add(row);   // (the same row still waiting for its period: written again)
    }
    function measured() {   // the period is known: into the table's last row (the one this swing wrote) and the graph
      const table = ctx.tables.table3, last = table.rows[table.rows.length - 1];
      if (swing.row && last) table.add([...last.slice(0, 7), fix(swing.period, 3)], true);
      const key = swing.L.toFixed(2); if (!periodSets.has(key)) periodSets.set(key, new Map());
      periodSets.get(key).set(String(Math.round(Math.abs(swing.th0) / RAD)), [Math.abs(swing.th0) / RAD, swing.period]);
      periodGraph();
    }
    const periodOf = (L, th0) => {   // (s) the period at any swing: 4√(L/g) K(sin(θ₀/2)), K by the arithmetic–geometric mean
      let a = 1, b = Math.cos(Math.abs(th0) / 2); for (let k = 0; k < 20; k++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
      return 2 * Math.PI * Math.sqrt(L / G) / a;
    };

    function drawCone() {   // (advanced) the conical pendulum
      const v = ctx.values, hold = swing.state === 'hold', L = hold ? lengthOf() : swing.L, Lu = L * U, m = hold ? bobMass(v, ctx.advanced) : swing.m;
      const alpha = hold ? swingOf() * RAD : Math.abs(swing.th0), c = coneOf(L, alpha, m), PER_FP = WEIGHT_LONG / (m * G);
      if (hold) { swing.L = L; swing.m = m; }
      const phi = hold ? (swing.side > 0 ? 0 : Math.PI) : swing.phi, r = c.r * U, y = PIV - Lu * Math.cos(alpha);
      const p = new T.Vector3(r * Math.cos(phi), y, -r * Math.sin(phi));
      bob.position.copy(p); bobGrip.position.copy(p); bob.scale.setScalar(Math.cbrt(m / BOB_M));
      way.set(-p.x, PIV - p.y, -p.z); cord.position.set(p.x / 2, (PIV + p.y) / 2, p.z / 2); cord.scale.set(1, Lu, 1); cord.quaternion.setFromUnitVectors(UP, way.clone().normalize());
      const ringY = RING0 + (L - 0.2) * U;
      ring.position.y = ringGrip.position.y = ringY;
      const postTop = ARM_Y - 0.09; cordPost.scale.set(1, postTop - ringY, 1); cordPost.position.y = (postTop + ringY) / 2;
      dialFace.visible = dialCard.visible = false;   // (the string sweeps round through where the protractor stands)
      for (const one of FIVE) { one.ball.visible = false; for (const a of [one.g, one.t, one.net]) a.visible = false; }
      for (const c5 of 'ABCDE') L3[`five${c5}`].l.show(false);
      const toAxis = way.clone().normalize(), inward = new T.Vector3(-Math.cos(phi), 0, Math.sin(phi)), along = new T.Vector3(-Math.sin(phi), 0, -Math.cos(phi));
      const gVec = new T.Vector3(0, -m * G * PER_FP, 0), tVec = toAxis.clone().multiplyScalar(c.tension * PER_FP), netVec = inward.clone().multiplyScalar(c.net * PER_FP);
      const velVec = along.clone().multiplyScalar(c.v * PER_V);
      setArrow(A3.g, p, gVec, !hold && Boolean(v.force));
      setArrow(A3.t, p, tVec, !hold && Boolean(v.force));
      setArrow(A3.net, p, netVec, !hold && Boolean(v.net));
      setArrow(A3.v, p, velVec, !hold && Boolean(v.velocity));
      const lines = [];
      if (!hold && v.net && v.force) lines.push(p.clone().add(gVec), p.clone().add(tVec), p.clone().add(netVec), p.clone().add(tVec));
      if (!hold && v.net) lines.push(new T.Vector3(0, y, 0), p.clone());   // (the radius of the circle, to its middle under the axis)
      dashLines(dashes3, lines);
      // the marks every 0.05 s over the last turn, and the path (the circle)
      marks3.visible = Boolean(v.marks) && !hold;
      if (marks3.visible) { const pts = []; for (let k = Math.ceil(Math.max(0, swing.t - c.period) / 0.05); k * 0.05 <= swing.t + 1e-9; k++) { const q = phi - c.w * (swing.t - k * 0.05); pts.push(new T.Vector3(r * Math.cos(q), y, -r * Math.sin(q))); } setMarks(marks3, pts); }
      path3.visible = Boolean(v.path) && !hold;
      if (path3.visible) setPath(path3, [arcPoints(r, 0, TAU, y)]);
      const tipOf3 = (from, vec, out = 0.3) => from.clone().add(vec).add(vec.clone().normalize().multiplyScalar(out));
      name(L3.g, A3.g, tipOf3(p, gVec), '중력');
      name(L3.t, A3.t, tipOf3(p, tVec), '장력');
      name(L3.net, A3.net, tipOf3(p, netVec, 0.35), v.force ? '알짜힘 (장력 + 중력) = 구심력' : '알짜힘 (= 구심력)');
      if (A3.v.visible) name(L3.v, A3.v, tipOf3(p, velVec), '속도'); else L3.v.l.show(false);
      L3.hold.at.copy(p); L3.hold.l.write(`손으로 잡고 있음 · <b>${Math.round(alpha / RAD)}°</b>`); L3.hold.l.show(hold);
      L3.length.at.set(POST.x - 1.9, ringY - 0.2, POST.z); L3.length.l.write(`줄의 길이 <b>${L.toFixed(2)} m</b>`); L3.length.l.show(true);
      L3.list.l.show(Boolean(v.numbers));
      if (v.numbers) {
        const out = [...(tall() ? [] : [`줄의 길이 ${L.toFixed(2)} m · 줄과 연직선 사이의 각 ${Math.round(alpha / RAD)}° · 추 ${m.toFixed(2)} kg`]),   // (upright: the length is by the ring)
          `반지름 ${it('r')} = ${it('L')} sin α = ${fix(c.r, 3)} m · 속력 ${fix(c.v, 3)} m/s · 주기 ${fix(c.period, 3)} s`,
          ...(hold ? ['손으로 잡고 있음 — 놓으면 수평한 원을 그리도록 밀어 줍니다'] : [`중력 ${fix(m * G, 2)} N · 장력 ${fix(c.tension, 2)} N`, `알짜힘 ${fix(c.net, 2)} N — 수평으로, 원의 중심 쪽 (= 구심력)`])];   // (held: the hand's pull is not counted, so no forces are written)
        if (ctx.advanced && !hold) out.push(`알짜힘 = 장력의 수평 성분 = ${it('mg')} tan α = ${fix(c.net, 2)} N`, `${it('mv')}²/${it('r')} = ${m.toFixed(2)} kg × (${fix(c.v, 3)} m/s)² ÷ ${fix(c.r, 3)} m = ${fix(m * c.v * c.v / c.r, 2)} N`, '(반올림하기 전의 값으로 계산)',
          `주기(${it('T')}) = 2π√(${it('L')} cos α ÷ ${it('g')}) = ${fix(c.period, 3)} s`);
        L3.list.l.write(out.join('<br>'));
        if (tall()) L3.list.at.set(0, 15.6, -1); else L3.list.at.set(8.6, 10.6, -1);   // (upright: above the scene)
      }
    }
    function draw3() {
      if (swing.state === 'hold' ? coneSet() : swing.cone) { drawCone(); return; }
      dialFace.visible = dialCard.visible = true;
      const v = ctx.values, hold = swing.state === 'hold', L = hold ? lengthOf() : swing.L, Lu = L * U;
      const th0 = hold ? swingOf() * RAD * swing.side : swing.th0, th = hold ? th0 : swing.th, om = hold ? 0 : swing.om;
      if (hold) { swing.th = th0; swing.L = L; }
      const at = (a, out = new T.Vector3()) => out.set(Lu * Math.sin(a), PIV - Lu * Math.cos(a), 0);
      const p = at(th);
      bob.position.copy(p); bobGrip.position.copy(p);
      cord.position.set(p.x / 2, (PIV + p.y) / 2, 0); cord.scale.set(1, Lu, 1); cord.quaternion.setFromUnitVectors(UP, way.set(-p.x, PIV - p.y, 0).normalize());
      const ringY = RING0 + (L - 0.2) * U;
      ring.position.y = ringGrip.position.y = ringY;
      const postTop = ARM_Y - 0.09; cordPost.scale.set(1, postTop - ringY, 1); cordPost.position.y = (postTop + ringY) / 2;
      // the arrows (not while held: the hand's pull is not drawn, so the forces drawn would not add up to what holds it still)
      const m = hold ? bobMass(v, ctx.advanced) : swing.m, PER_FP = WEIGHT_LONG / (m * G);   // (the weight's arrow is always as long: 1 N is 4 cm for 0.20 kg)
      if (hold) swing.m = m;
      bob.scale.setScalar(Math.cbrt(m / BOB_M));   // (a brass bob of that mass)
      const f = forcesAt(th, om, L, m), inward = new T.Vector3(-Math.sin(th), Math.cos(th), 0), tangent = new T.Vector3(Math.cos(th), Math.sin(th), 0);
      const gVec = new T.Vector3(0, -m * G * PER_FP, 0), tVec = inward.clone().multiplyScalar(f.tension * PER_FP);
      const netVec = gVec.clone().add(tVec);
      const five = Boolean(v.five) && !hold, live = !hold && !five;
      setArrow(A3.g, p, gVec, live && Boolean(v.force));
      setArrow(A3.t, p, tVec, live && Boolean(v.force));
      setArrow(A3.net, p, netVec, live && Boolean(v.net));
      const velVec = tangent.clone().multiplyScalar(L * om * PER_V);
      setArrow(A3.v, p, velVec, live && Boolean(v.velocity));
      const lines = [];
      if (live && v.net && v.force) lines.push(p.clone().add(gVec), p.clone().add(netVec), p.clone().add(tVec), p.clone().add(netVec));
      // the five places: θ₀, θ₀/2, 0, −θ₀/2, −θ₀ (as far apart along the arc as L θ₀ / 2; closer than 5 cm, only A, C and E)
      const wide = Math.abs(th0) * L / 2 >= 0.05;
      FIVE.forEach((one, k) => {
        const a = th0 * (1 - k / 2), on = five && (wide || k % 2 === 0);
        one.ball.visible = on;
        const q = at(a), w2 = 2 * G / L * Math.max(0, Math.cos(a) - Math.cos(th0)), g5 = forcesAt(a, Math.sqrt(w2), L, m);
        const t5 = new T.Vector3(-Math.sin(a), Math.cos(a), 0).multiplyScalar(g5.tension * PER_FP);
        one.ball.position.copy(q);
        setArrow(one.g, q, gVec, on); setArrow(one.t, q, t5, on); setArrow(one.net, q, gVec.clone().add(t5), on);
        const lab = L3[`five${'ABCDE'[k]}`]; lab.l.show(on); if (on) { lab.at.copy(q); lab.l.write('ABCDE'[k]); }
      });
      // the marks every 0.05 s over the last swing to and fro, and the path (the arc between the two ends)
      marks3.visible = Boolean(v.marks) && !hold;
      if (marks3.visible) {
        const pts = [], from = Math.max(0, swing.t - periodOf(L, th0));   // (every 0.05 s — every fifth sample — over the last period)
        for (const [t, a] of swing.hist || []) if (t >= from - 1e-9 && Math.round(t * 100) % 5 === 0) pts.push(at(a));
        setMarks(marks3, pts);
      }
      path3.visible = Boolean(v.path) && !hold;
      if (path3.visible) { const pts = []; for (let k = 0; k <= 40; k++) pts.push(at(Math.abs(th0) * (2 * k / 40 - 1)).setZ(-0.02)); setPath(path3, [pts]); }
      dashLines(dashes3, lines);
      // the names
      const tipOf3 = (from, vec, out = 0.3) => from.clone().add(vec).add(vec.clone().normalize().multiplyScalar(out));
      name(L3.g, A3.g, tipOf3(p, gVec), '중력');
      name(L3.t, A3.t, tipOf3(p, tVec), '장력');
      name(L3.net, A3.net, tipOf3(p, netVec, 0.35), v.force ? '알짜힘 (장력 + 중력)' : '알짜힘');
      if (A3.v.visible) name(L3.v, A3.v, tipOf3(p, velVec), '속도'); else L3.v.l.show(false);
      L3.hold.at.copy(p); L3.hold.l.write(`손으로 잡고 있음 · <b>${Math.abs(Math.round(th0 / RAD))}°</b>`); L3.hold.l.show(hold);
      L3.length.at.set(POST.x - 1.9, ringY - 0.2, POST.z); L3.length.l.write(`줄의 길이 <b>${L.toFixed(2)} m</b>`); L3.length.l.show(true);
      L3.list.l.show(Boolean(v.numbers));
      if (v.numbers) {
        const out = tall() && !hold ? [] : [`줄의 길이 ${L.toFixed(2)} m · 놓는 각도 ${Math.round(Math.abs(th0) / RAD)}° · 추 ${m.toFixed(2)} kg`];   // (upright, swinging: the length is by the ring)
        const rule = `작은 각에서 주기(${it('T')}) = 2π√(줄의 길이(${it('L')}) ÷ 중력 가속도(${it('g')}))<br>= 2π√(${L.toFixed(2)} m ÷ 9.8 m/s²) = ${fix(2 * Math.PI * Math.sqrt(L / G), 3)} s`;
        if (hold) { out.push('손으로 잡고 있음 — 추를 끌어 각도를 정하고 놓으면 흔들립니다'); if (ctx.advanced) out.push(rule); }
        else {
          out.push(`각도 ${fix(Math.abs(th) / RAD, 1)}° · 속력 ${fix(Math.abs(L * om), 2)} m/s`,
            `중력 ${fix(m * G, 2)} N · 장력 ${fix(f.tension, 2)} N`,
            `알짜힘 ${fix(Math.hypot(f.along, f.inward), 2)} N`);
          const b = swing.seen && swing.seen.bottom;
          if (b) out.push(`최하점에서: 장력 ${fix(b.tension, 2)} N > 중력 ${fix(m * G, 2)} N — 알짜힘 ${fix(b.net, 2)} N, 연직 위`);
          out.push(`최고점에서: 속도 0, 알짜힘 ${fix(m * G * Math.sin(Math.abs(th0)), 2)} N (원의 접선 방향)`);
          if (ctx.advanced) {
            const T0 = 2 * Math.PI * Math.sqrt(L / G);
            out.push(`장력 = ${it('mg')} cos θ + ${it('mv')}²/${it('L')}<br>= ${fix(m * G * Math.cos(th), 2)} N + ${fix(m * L * om * om, 2)} N = ${fix(f.tension, 2)} N (반올림하기 전의 값으로 더함)`);
            out.push(rule, swing.period ? `주기(잰 값) ${fix(swing.period, 3)} s · 작은 각의 식 ${fix(T0, 3)} s (${fix(swing.period / T0, 3)}배)` : '주기: 최하점을 같은 방향으로 두 번 지나면 잽니다');
          }
        }
        L3.list.l.write(out.join('<br>'));
        if (tall()) L3.list.at.set(0, 20.8, -1); else L3.list.at.set(8.6, 10.6, -1);
      }
    }

    const upright3 = new T.Plane(new T.Vector3(0, 0, 1), 0), postPlane = new T.Plane(new T.Vector3(0, 0, 1), -POST.z);
    const tool3 = {
      pick(r) {
        ray.ray.copy(r); world.updateMatrixWorld(true);
        const found = ray.intersectObjects([bob, bobGrip, ring, ringGrip], false)[0];
        return found ? found.object.userData.grip : null;
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) {
        ctx.setPlaying(false);
        if (grip.kind === 'bob' && swing.state === 'swing' && swing.cone) { toHold3(); }   // (the cone caught: held at its angle)
        else if (grip.kind === 'bob' && swing.state === 'swing') {   // caught: held where it was
          const a = Math.max(5, Math.min(mostSwing(), Math.round(Math.abs(swing.th) / RAD)));
          if (ctx.locked.has('swing')) toHold3();   // (the angle locked: held at it again)
          else { swing.side = swing.th < 0 ? -1 : 1; toHold3(); if (a !== swingOf()) ctx.set('swing', a); }
        } else if (swing.state !== 'hold') toHold3();
        grab = { kind: grip.kind };
        return true;
      },
      move(r) {
        if (!grab) return;
        if (grab.kind === 'bob') {   // round the arc: the angle of the pointer seen from the axis (1° steps, from 5° to 45°, 90° advanced, 60° for the cone; either side)
          if (!r.intersectPlane(upright3, hit)) return;
          const where = bob.position.clone().add(new T.Vector3(0, 0.9, 0));
          if (ctx.locked.has('swing')) { say('잠금', where); return; }
          const a = Math.atan2(hit.x, PIV - hit.y) / RAD;
          swing.side = a < 0 ? -1 : 1;
          let most = mostSwing();
          if (coneSet()) most = Math.min(most, coneMost());   // (the circle no wider than 50 cm: clear of the post)
          const to = Math.max(5, Math.min(most, Math.round(Math.abs(a))));
          if (to !== swingOf()) ctx.set('swing', to);
          moved = true; say(coneSet() ? `줄과 연직선 사이의 각 ${swingOf()}°${to === most && Math.abs(a) > most ? ' (스탠드에 닿지 않게 반지름 0.50 m까지)' : ''}` : `놓는 각도 ${swingOf()}°`, where);
          return;
        }
        if (!r.intersectPlane(postPlane, hit)) return;   // the ring, up and down the post: higher is a longer pendulum
        const where = ring.position.clone().add(new T.Vector3(0.9, 0.6, 0));
        if (ctx.locked.has('length')) { say('잠금', where); return; }
        const to = Math.max(0.2, Math.min(1, Math.round((0.2 + (hit.y - RING0) / U) * 100) / 100));
        if (to !== lengthOf()) { ctx.set('length', to); swing.L = to; coneLimit(); periodGraph(); }
        say(`줄의 길이 ${lengthOf().toFixed(2)} m`, where);
      },
      end() {
        const go = grab && grab.kind === 'bob';
        grab = null; tip.show(false); moved = true;
        if (go) letGo3();   // (letting the bob go starts the swing)
      },
    };
    const pendulum = {
      group: S3, labels: L3, tool: tool3, draw: draw3, toStart: toHold3,
      play(on) { if (!on) return; if (swing.state === 'hold') letGo3(); else ctx.seek(swing.t); },
      tick: advance3,
      action(id) {
        if (id === 'reset') toHold3();
        if (id === 'step' && swing.state === 'hold') { letGo3(false); advance3(0.05); }
      },
    };

    // ====================================== both ======================================
    const RIGS = { string, tube, pendulum };
    const now = () => RIGS[onPend(ctx.values) ? 'pendulum' : ctx.values.rig];
    // where the camera looks for each arrangement (wide, upright)
    const PEND_LOOK = [{ target: [0.6, 6.4, 0], r: 24, theta: 0.2, phi: 1.45 }, { target: [0, 8.6, 0], r: 36, theta: 0, phi: 1.45 }];   // (upright: the widest swing, ±71 cm, across the screen)
    const CONE_LOOK = () => ({ target: [0, 6.4, 0], r: tall() ? 30 : 20, theta: 0.15, phi: 1.22 });
    const lookNow = () => (onPend(ctx.values) ? (coneSet() ? CONE_LOOK() : PEND_LOOK[tall() ? 1 : 0]) : onTube(ctx.values) ? { target: [tall() ? -1.2 : 0, 0.4, 0.6], r: tall() ? 20 : 13, theta: 0, phi: 0.92 }
      : ctx.values.pair ? { target: [0, 0.4, 0.4], r: tall() ? 18 : 12, theta: 0, phi: 0.92 } : { ...LOOK[tall() ? 1 : 0], theta: 0, phi: tall() ? 0.75 : 0.92 });
    view.setTool({ pick: (r) => now().tool.pick(r), cursor: (g) => now().tool.cursor(g), start: (g, r) => now().tool.start(g, r), move: (r) => now().tool.move(r), end: () => now().tool.end() });
    function showRig() {
      for (const one of Object.values(RIGS)) { one.group.visible = one === now(); for (const { l } of Object.values(one.labels)) l.show(false); }
      airTable.visible = !onPend(ctx.values);
      tip.show(false); moved = true;
    }
    const last = Object.fromEntries(['scene', 'rig', 'speed', 'arc', 'pair', 'period', 'radius', 'radiusB', 'mass', 'length', 'swing', 'bobMass', 'kind'].map((id) => [id, ctx.values[id]]));
    ctx.on('change', (id) => {
      moved = true;
      if (!(id in last)) return;
      if (last[id] === ctx.values[id]) return;   // (the same value again changes nothing)
      last[id] = ctx.values[id];
      if (['period', 'radius', 'radiusB', 'mass'].includes(id)) { settle(); return; }
      if (id === 'scene' || id === 'rig') { ctx.setPlaying(false); string.toStart(); tube.toStart(); pendulum.toStart(); showRig(); view.look(lookNow()); return; }
      if (id === 'pair') {
        if (ctx.values.pair && ctx.locked.has('radius') && (radius() > 0.23 + 1e-9 || (ctx.locked.has('radiusB') && close()))) {   // (no room for B outside A, and A may not be moved)
          last.pair = false; ctx.set('pair', false); say('반지름이 잠겨 있습니다', pA.g.position.clone().add(new T.Vector3(0, 1.0, 0))); setTimeout(() => tip.show(false), 1800); return;
        }
        crowded(); toStart(); view.look(lookNow()); return;
      }
      if (id === 'kind') { toHold3(); if (onPend(ctx.values)) { ctx.setPlaying(false); view.look(lookNow()); } return; }   // (the frame puts the cone away with the advanced mode, perhaps while the other scene runs)
      if (id === 'length' || id === 'swing' || id === 'bobMass') { if (!grab) { if (onPend(ctx.values)) ctx.setPlaying(false); toHold3(); } return; }   // (a change from the menu: held again at the new setting)
      ctx.setPlaying(false); tube.toStart();
    });
    ctx.on('play', (on) => { if (!selfPause) now().play(on); });
    ctx.on('tick', (t, dt) => { if (dt) now().tick(dt); });
    ctx.on('action', (id) => now().action(id));
    ctx.on('view', () => { moved = true; });
    let wasAdvanced = ctx.advanced;
    ctx.on('mode', () => {
      moved = true; lawCurves();   // (the rule's curves are drawn in the advanced mode only)
      if (wasAdvanced === ctx.advanced) return;   // (only the use of the lesson changed, or the first opening)
      wasAdvanced = ctx.advanced;
      if (!ctx.advanced && ctx.values.swing > 45) ctx.set('swing', 45);   // (back to the basic range)
      if (bobMass(ctx.values, ctx.advanced) !== swing.m) { if (onPend(ctx.values)) ctx.setPlaying(false); toHold3(); }   // (the advanced bob put away, or back)
      if (!ctx.advanced) {   // (the rows weighed with another bob than the basic one would read wrongly without the mass column)
        const table = ctx.tables.table3, keep = table.rows.filter((row) => row[6] === BOB_M.toFixed(1));
        if (keep.length !== table.rows.length) { table.clear(); keep.forEach((row) => table.add(row)); }
      }
    });

    answered = false; toStart(); toReady2(); toHold3(); showRig(); lawCurves();
    return {
      state1: () => ({ ...run, free: run.free && { ...run.free, at: freeAt() } }),
      state2: () => ({ ...shot, at: at2(shot.t) }),
      state3: () => ({ ...swing, seen: swing.seen && { ...swing.seen }, period: periodOf(swing.L, swing.th0) }),
      update() {
        if (!framed) { framed = true; if (tall()) view.look(lookNow()); }
        if (stopSoon) { stopSoon = false; selfPause = true; ctx.setPlaying(false); selfPause = false; }
        if (!moved) return false;
        moved = false; now().draw();
        return true;
      },
    };
  },
};
