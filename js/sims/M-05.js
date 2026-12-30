// M-05 Escape speed (3D).
//
// Launch speed and orbit (the textbook's figures I-28 to I-31, Newton's cannon I-24): a body — the Earth, the Moon,
// Mercury, Mars or Jupiter, all drawn the same size — on the model board of M-04 (a dark board like a patch of night
// sky), with a small launch pad on its surface, on the left. The probe is launched from the surface with a speed and a
// direction set by dragging the tip of its velocity arrow (the user, 2026-12-03: as in M-04, in place of the plan's
// "pulled back"): the basic mode's limits are a quarter turn, from level along the surface (0°) to straight up (90°).
// Then it moves under the body's pull alone, F = GMm/r², stepped with Runge–Kutta in radii of the body and hours.
// What becomes of it is settled at the launch by its mechanical energy E = ½mv² − GMm/r and its turn about the body:
// E ≥ 0 escapes; E < 0 comes back down, or (level, at least the speed of a circle) goes round.
// Scale: the body drawn 10, 5 or 2 cm in radius — chosen at the launch so that the orbit keeps on the board (the user
// chose this, 2026-12-03, from the sample). The clock counts hours of the model.
// Several probes at once (inquiry): five speeds level (I-31), one speed in three directions, Newton's cannon (I-24).
// The advanced mode's Hohmann transfer (the user, 2026-12-03: from the Earth's orbit to a moving planet's): the Sun in
// the middle, the Earth and Venus, Mars or Jupiter round it on circles in one plane; a craft riding with the Earth is
// pushed once along its way (or against it, to Venus) onto a half ellipse that touches the planet's orbit, and is pushed
// again there. It meets the planet only if it set off at the right moment. Lengths in AU, time in days.

const TOP = 0.25, BX = 9.5, BZ = 3.8;            // the board: height of its top, half length, half depth (units of 10 cm)
const EDGE_X = BX - 0.2, EDGE_Z = BZ - 0.15;    // a body beyond these has left the board
const SCALES = { near: { s: 1, rate: 0.25 }, mid: { s: 0.5, rate: 1 }, far: { s: 0.2, rate: 4 } };   // units for one radius; hours for one second (the Earth's: other bodies in proportion to their surface circle's period)
const PER_V = 0.2;                              // the velocity arrow on the Earth: 1 km/s is 2 cm (on the others, the escape speed is as long as the Earth's)
const LEAST = 0.27;                             // the shortest force arrow drawn true (2.7 cm), as in M-04
const LIFT = 0.06;                              // the probe and its path are drawn 6 mm farther out than they are, so a probe skimming the surface is not hidden in the ball
const SNAP = 0.3, SNAP_DEG = 4;                 // km/s (on the Earth) and degrees: this near a mark, the arrow snaps onto it
const HILL = 0.1;                               // Newton's cannon: the height of the mountain, in radii (drawn true to the scale: much higher than any real one)
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const BLUE = 0x2f6fd6, GREEN = 0x2e9d5b, GOLD = '#e3c26b';
const minus = (s) => s.replace('-', '−');
const fix = (x, d) => { const k = 10 ** d, r = Math.sign(x) * Math.round(Math.abs(x) * k + 1e-6) / k; return minus((r === 0 ? 0 : r).toFixed(d)); };
const comma = (n) => minus((Math.round(n) || 0).toLocaleString('en-US'));   // (|| 0: no −0)
const num3 = (x) => { const a = Math.abs(x); return a >= 100 ? comma(x) : fix(x, a >= 10 ? 1 : 2); };   // (about three figures)
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sci = (x) => {   // −6.24 × 10¹⁰
  if (!x) return '0';
  let e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e;
  if (Math.abs(Number(m.toFixed(2))) >= 10) { m /= 10; e += 1; }
  return `${fix(m, 2)} × 10${(e < 0 ? '⁻' : '') + String(Math.abs(e)).split('').map((c) => SUP[c]).join('')}`;
};

// the bodies launched from (NASA's planetary fact sheets, 2026-12-03: mass, equatorial radius — the escape speeds of the
// textbook's table I-1 come from these; Jupiter's radius is at its cloud tops, the 1 bar level). G is the textbook's
// 6.67 × 10⁻¹¹. lo, hi, digits: the launch speed's range and its decimals.
const G_SI = 6.67e-11;
const BODIES = {
  earth: { name: '지구', m: 5.97e24, rKm: 6378.1, lo: 0.5, hi: 15, digits: 1 },
  moon: { name: '달', m: 7.35e22, rKm: 1738.1, lo: 0.05, hi: 3.2, digits: 2 },
  mercury: { name: '수성', m: 3.30e23, rKm: 2440.5, lo: 0.1, hi: 5.7, digits: 2 },
  mars: { name: '화성', m: 6.42e23, rKm: 3396.2, lo: 0.1, hi: 6.7, digits: 2 },
  jupiter: { name: '목성', m: 1.898e27, rKm: 71492, lo: 2, hi: 80, digits: 1 },
};
const BODY = Object.fromEntries(Object.entries(BODIES).map(([id, b]) => {
  const gm = G_SI * b.m, rm = b.rKm * 1e3, k = gm * 3600 ** 2 / rm ** 3;
  // k: GM in radii³/hour²; kms: one radius per hour in km/s; tc: the hours of a circle at the surface
  return [id, { ...b, id, gm, k, kms: b.rKm / 3600, vc: Math.sqrt(gm / rm) / 1e3, ve: Math.sqrt(2 * gm / rm) / 1e3, tc: TAU / Math.sqrt(k) }];
}));
// the table of the planets (the textbook's table I-1: surface temperature, atmosphere — NASA; and a row for the Moon).
// The air of Venus, the Earth and Mars: the shares by volume of NASA's fact sheets, not the textbook's wording, which gives
// all three the same nitrogen, oxygen and carbon dioxide (the user, 2026-12-16).
// Mass (10²⁴ kg) and equatorial radius (km) from NASA's fact sheets, written as given; the escape speed is worked out from them.
const PLANETS = [
  ['수성', '0.330', '2,440.5', '440', '없다'], ['금성', '4.87', '6,051.8', '737', '이산화 탄소 96.5 %, 질소 3.5 %<br>(산소는 거의 없음)'],
  ['지구', '5.97', '6,378.1', '288', '질소 78 %, 산소 21 %,<br>아르곤 0.93 %, 이산화 탄소 0.04 %'], ['달', '0.0735', '1,738.1', '—', '거의 없다'],
  ['화성', '0.642', '3,396.2', '210', '이산화 탄소 95 %, 질소 2.6 %,<br>아르곤 1.9 %, 산소 0.16 %'], ['목성', '1898', '71,492', '165', '수소, 헬륨, 메테인, 암모니아'],
  ['토성', '568', '60,268', '134', '수소, 헬륨, 메테인, 암모니아'], ['천왕성', '86.8', '25,559', '76', '수소, 헬륨, 메테인, 암모니아'],
  ['해왕성', '102.4', '24,764', '72', '수소, 헬륨, 메테인, 암모니아'],
];
// the Hohmann transfer between planets: the Sun's pull alone, in AU and days; the orbits circles of the textbook's radii
// (p. 34, as M-04: 10⁶ km ÷ 149.598), the Earth's 1 AU
const AU_KM = 1.495979e8;
const SUN = { id: 'sun', name: '태양', k: 1.32712e20 * 86400 ** 2 / (AU_KM * 1e3) ** 3, kms: AU_KM / 86400, rKm: AU_KM, vc: 0, ve: 1, digits: 2, tc: 365.25 };   // (k: GM in AU³/day²; kms: one AU a day in km/s)
const TARGETS = {
  venus: { id: 'venus', name: '금성', a: 108.21 / 149.598, color: '#dcb36a' },
  mars: { id: 'mars', name: '화성', a: 227.956 / 149.598, color: '#d0704a' },
  jupiter: { id: 'jupiter', name: '목성', a: 778.479 / 149.598, color: '#d2a878' },
};
const MEET = 3;                                 // degrees: this near the planet on reaching its orbit, the craft has met it (in this model)
const HOH_X = 2.5;                              // the Sun drawn this far right of the board's middle (room for the values on the left)
const WAIT_RATE = 10;                           // days a second while waiting to set off (a transfer: about 20 s)
const SUN_DRAW = 0.3, PLANET_DRAW = 0.15;       // the Sun and the planets drawn 3 cm and 1.5 cm in radius (not to scale; the Sun smaller for Jupiter, its Earth orbit only 6.6 cm)
const NICE_RATE = [5, 7, 10, 12, 15, 20, 25, 30, 40, 50, 60], NICE_DAY = [1, 2, 5, 10, 20, 50, 100];
const stepOfBody = (b) => 10 ** -b.digits;
const roundTo = (v, b) => Number((Math.round(v / stepOfBody(b)) * stepOfBody(b)).toFixed(b.digits));

// the orbit of a body at s = [x, y, vx, vy] (radii, radii/hour) about k: its energy per mass, its turn (r × v), its size
// and shape, the way to its nearest point, its centre
function orbitAt([x, y, vx, vy], k) {
  const r = Math.hypot(x, y), v2 = vx * vx + vy * vy, E = v2 / 2 - k / r, L = x * vy - y * vx, tol = 1e-9 * k / r;
  if (E >= -tol) return { E: Math.abs(E) < tol ? 0 : E, L, open: true };   // (at the escape speed itself, E is 0 up to rounding)
  const a = -k / (2 * E), rv = x * vx + y * vy;
  const ex = ((v2 - k / r) * x - rv * vx) / k, ey = ((v2 - k / r) * y - rv * vy) / k;   // (the eccentricity vector, towards the nearest point)
  const e = Math.hypot(ex, ey), ux = e > 1e-12 ? ex / e : -1, uy = e > 1e-12 ? ey / e : 0;
  return { E, L, open: false, a, e, ux, uy, rp: a * (1 - e), ra: a * (1 + e), b: a * Math.sqrt(Math.max(0, 1 - e * e)), cx: -a * ex, cy: -a * ey, period: TAU * Math.sqrt(a ** 3 / k) };
}
// launched from r0 radii on the line to the left of the middle, speed u (radii/hour) at ang (rad) from level (outwards positive)
const orbitOf = (r0, u, ang, k) => orbitAt([-r0, 0, -u * Math.sin(ang), -u * Math.cos(ang)], k);
// half the width and depth (radii) of the box round the whole ellipse, about the body's middle
function reachOf(o) {
  const w = Math.atan2(o.uy, o.ux), c = Math.cos(w), s = Math.sin(w);
  return { x: Math.abs(o.cx) + Math.hypot(o.a * c, o.b * s), y: Math.abs(o.cy) + Math.hypot(o.a * s, o.b * c) };
}
const lines2 = (q) => [1, 0].map((k) => ({ trace: `${q}${k}`, color: [GOLD, '#9aa7c7'][k], name: ['이번', '앞'][k] }));
const linesH = (q) => [['T', '#e58373', '목표 행성'], ['E', '#7fa6e6', '지구'], ['', GOLD, '우주선']].map(([w, color, name]) => ({ trace: q + w, color, name }));
const NICE_MIN = [1, 2, 3, 5, 10, 15, 20, 30, 60, 90, 120, 180, 240, 360, 480, 720];   // the times between the marks of "같은 시간 간격의 위치" (minutes)
const isLaunch = (v) => v.scene !== 'rocket' && v.task !== 'hohmann', isHoh = (v) => v.scene !== 'rocket' && v.task === 'hohmann';   // (scene 1, the advanced mode: a launch, or the Hohmann transfer)
const NICE_R = [4, 5, 6, 8, 10, 15, 20, 30, 40, 50, 60, 80, 100];                       // the right ends of the energy and force graphs (radii)

// ---------- scene 2: the multistage rocket (the textbook's p. 41, figures I-33 and I-34) ----------
// Two rockets in space — no gravity, no air — side by side over the board, each of mass M without its gas, carrying gas m
// and moving at v₀ along +x. One unit of the scene is 1 km, the clock counts seconds.
// The basic mode is the textbook's figure I-34: A, of one piece, lets its gas out at once; B first lets go of its lower
// stage (M/2), already empty, and just after lets the same gas out at once from its upper stage, each by the conservation
// of momentum (mass before)v = (mass after)v' + Δm(v − u), u relative to the rocket just before.
// The advanced mode is the real order (figure I-33): B, of 2 or 3 stages, carries M/k and gas m/k in each; it burns a
// stage's gas, lets the empty stage go, then lights the next. The gas goes out steadily, as much a second from either
// rocket (all of it in T_BURN), so while it burns v = (v at its start) + u ln((mass at its start)/(mass now)).
const RM = 10;                                  // M, the rocket's mass without its gas (t)
const R_PER_V = 0.6;                            // the velocity arrow: 1 km/s is 6 cm (upright: 3 cm)
const T_FIRE = 1.2, T_DROP = 1.0;               // s (basic): both let the gas out at once; just before, B lets its empty lower stage go
const T_LIGHT = 0.3, T_BURN = 1.6, T_COAST = 0.3, DT_PUFF = 0.04;   // s (advanced): lit; all the gas burnt in; between two stages (let go in the middle); a ball of gas drawn every
const LANE_A = -1.6, LANE_B = 1.4, SIDE = 1.1;   // z of the two rockets; how far a stage let go is drawn aside
const R_LEN = 2.8, R_RAD = 0.2, NOSE = 0.5, NOSE0 = -4.2;   // the rocket's length without its nose, its radius; where the nose starts
const R_Y = TOP + 0.45, R_MORE = 6;             // the rockets' height over the board; at most this long after the gas
const R_END = EDGE_X - 0.7, R_END_TALL = 2.0, R_LIST_TALL = 7.4;   // the run stops when a nose and its velocity arrow reach here (upright: the values stand beyond)
const PUSH = 0.9;                               // (basic) the two pushing forces at the moment: drawn this long (equal: the same gas, the same u)
const F_LEN = 0.1;                              // (advanced) the pushing force F = (gas a second)u: 1 × 10⁶ N is 1 cm
const isRocket = (v) => v.scene === 'rocket';
// The prediction (the rockets). answered: its answer is marked (결과), once the two rockets, begun after a guess, have
// let all their gas out.
let answered = false;
const kOf = (v) => (v.stages === '3' ? 3 : 2);

// a rocket of k pieces (1: A): its burns (t0 = t1: all at once), the stages let go, the gas in each piece; and the balls of gas drawn
function rocketPlan(v0, u, m, k, steady) {
  const burns = [], drops = [], gas = Array(k).fill(0);
  let mass = RM + m;
  const burn = (j, dm, t0, t1) => {
    burns.push({ j, t0, t1, M0: mass, dm, u, mu: t1 > t0 ? dm / (t1 - t0) : 0, dv: t1 > t0 ? u * Math.log(mass / (mass - dm)) : dm * u / (mass - dm) });
    mass -= dm;
  };
  if (!steady) {   // (the textbook: the lower stages already empty, let go; then the gas from the top one)
    gas[k - 1] = m;
    for (let j = 0; j < k - 1; j++) { drops.push({ t: T_DROP, j }); mass -= RM / k; }
    burn(k - 1, m, T_FIRE, T_FIRE);
  } else {
    let t = T_LIGHT;
    for (let j = 0; j < k; j++) {
      gas[j] = m / k;
      burn(j, m / k, t, t + T_BURN / k); t += T_BURN / k;
      if (j < k - 1) { drops.push({ t: t + T_COAST / 2, j }); mass -= RM / k; t += T_COAST; }
    }
  }
  let v = v0;
  for (const b of burns) { b.vS = v; v += b.dv; }
  const P = { k, v0, u, m, steady, burns, drops, gas, sx: 1, vEnd: v, tLast: burns[burns.length - 1].t1, puffs: [] };
  for (const d of drops) d.v = vOn(P, d.t);
  for (const b of burns) {
    if (b.t1 === b.t0) { P.puffs.push({ t: b.t0, v: b.vS - u, m: b.dm, j: b.j }); continue; }
    const n = Math.max(1, Math.round((b.t1 - b.t0) / DT_PUFF));
    for (let i = 0; i < n; i++) { const te = b.t0 + (b.t1 - b.t0) * (i + 0.5) / n; P.puffs.push({ t: te, v: vOn(P, te) - u, m: b.dm / n, j: b.j }); }
  }
  return P;
}
const burnDv = (b, t) => (t < b.t0 ? 0 : b.t1 === b.t0 ? b.dv : b.u * Math.log(b.M0 / (b.M0 - b.mu * (Math.min(t, b.t1) - b.t0))));
function burnDx(b, t) {   // how much farther the burn has taken the rocket by t
  if (t <= b.t0) return 0;
  if (b.t1 === b.t0) return b.dv * (t - b.t0);
  const s = Math.min(t, b.t1) - b.t0, W = b.M0 - b.mu * s;   // (∫ u ln(M0/(M0 − μs)) ds)
  return b.u * (s + (W / b.mu) * Math.log(W / b.M0)) + (t > b.t1 ? b.dv * (t - b.t1) : 0);
}
const gasOut = (b, t) => (t < b.t0 ? 0 : b.t1 === b.t0 ? b.dm : b.mu * (Math.min(t, b.t1) - b.t0));
function gasMomentum(b, t) {   // of the gas let out by t (t·km/s): Δm(v − u) at once; ∫ μ(v − u) ds steadily
  if (t < b.t0) return 0;
  if (b.t1 === b.t0) return b.dm * (b.vS - b.u);
  const s = Math.min(t, b.t1) - b.t0;
  return b.mu * (b.vS * s + burnDx(b, b.t0 + s) - b.u * s);
}
const vOn = (P, t) => P.burns.reduce((v, b) => v + burnDv(b, t), P.v0);
const noseOn = (P, t) => P.burns.reduce((x, b) => x + burnDx(b, t), NOSE0 + P.v0 * t);
const keptOn = (P, t) => P.k - P.drops.filter((d) => d.t <= t).length;
const drawnNose = (P, t) => NOSE0 + P.sx * (noseOn(P, t) - NOSE0);   // (on the board: the way squeezed by sx, the same for both rockets)
const tailOn = (P, t) => drawnNose(P, t) - NOSE - R_LEN * keptOn(P, t) / P.k;
const fuelOf = (P, j, t) => P.burns.reduce((m, b) => (b.j === j ? m - gasOut(b, t) : m), P.gas[j] || 0);
const fuelOn = (P, t) => P.burns.reduce((m, b) => m - gasOut(b, t), P.m);
const massOn = (P, t) => RM * keptOn(P, t) / P.k + fuelOn(P, t);
const burningOf = (P, t) => P.burns.find((b) => (b.t1 === b.t0 ? Math.abs(t - b.t0) < 1e-9 : t >= b.t0 && t < b.t1));
// the momentum (kg·m/s) of the rocket, its gas left and let out; all: with the stages let go (basic: as the textbook, without)
function momentum(P, t, all) {
  let q = massOn(P, t) * vOn(P, t) + P.burns.reduce((s, b) => s + gasMomentum(b, t), 0);
  if (all) q += P.drops.reduce((s, d) => (d.t <= t ? s + RM / P.k * d.v : s), 0);
  q *= 1e6;
  return Math.abs(q) < 1 ? 0 : q;   // (v₀ = 0: no 10⁻¹⁰ left over from the sums)
}
const ballR = (m) => 0.16 * Math.cbrt(Math.max(0, m) / 2.5);

function rocketScene({ T, kit, world, view, ctx, tall }) {
  const { mat, add, cyl } = kit;
  const g = new T.Group(); g.visible = false; world.add(g);
  const way = new T.Vector3();
  const perV = () => (tall() ? R_PER_V / 2 : R_PER_V);   // (upright, the board is short for the way: every arrow half as long)
  const bodyMat = mat(0xe4e7ec, { roughness: 0.55 }), band = mat(0xc4cad3, { roughness: 0.55 }), noseMat = mat(0xc8553d, { roughness: 0.6 });
  const finMat = mat(0x3d4450, { roughness: 0.6 }), ringMat = mat(0x5a6170, { roughness: 0.5 });
  // a piece of a rocket lying along +x, its middle at the group's origin
  function pieceOf(len, tint, nose, fins) {
    const p = new T.Group();
    add(p, cyl(R_RAD, R_RAD, len, 28), tint, 0, 0, 0, true, false).rotation.z = -Math.PI / 2;
    add(p, cyl(R_RAD * 1.03, R_RAD * 1.03, 0.035, 28), ringMat, -len / 2 + 0.018, 0, 0, false, false).rotation.z = -Math.PI / 2;
    if (nose) add(p, new T.ConeGeometry(R_RAD, NOSE, 28), noseMat, len / 2 + NOSE / 2, 0, 0, true, false).rotation.z = -Math.PI / 2;
    if (fins) for (let k = 0; k < 4; k++) {
      const hold = new T.Group(); hold.rotation.x = Math.PI / 4 + k * Math.PI / 2; p.add(hold);
      add(hold, kit.box(0.34, 0.025, 0.15), finMat, -len / 2 + 0.17, 0, R_RAD + 0.07, true, false);
    }
    g.add(p); return p;
  }
  const A = { pieces: [pieceOf(R_LEN, bodyMat, true, true)] };
  const B2 = [pieceOf(R_LEN / 2, band, false, true), pieceOf(R_LEN / 2, bodyMat, true, false)];
  const B3 = [pieceOf(R_LEN / 3, band, false, true), pieceOf(R_LEN / 3, bodyMat, false, false), pieceOf(R_LEN / 3, band, true, false)];
  const B = { pieces: B2 };
  // the gas (green, as the textbook): what is left in each piece, seen through the body; the balls let out
  const gasMat = new T.MeshStandardMaterial({ color: 0x5cb85f, roughness: 0.5, depthTest: false, transparent: true });
  const unit = new T.SphereGeometry(1, 20, 14), POOL = 50;
  const ballOf = () => { const b = add(g, unit, gasMat, 0, 0, 0, false, false); b.renderOrder = 9; return b; };
  A.fuels = [ballOf()]; B.fuels = [ballOf(), ballOf(), ballOf()];
  for (const R of [A, B]) R.parcels = Array.from({ length: POOL }, ballOf);
  const arrowOf = (color, thick) => { const a = kit.arrow(color, thick); a.userData.least = thick * 6 * 1.5; g.add(a); return a; };
  function setArrow(a, from, vec, on = true) {   // (as scene 1: a short arrow made smaller as a whole, so its length still matches)
    const n = vec.length();
    a.visible = on && n > 1e-3;
    if (!a.visible) return;
    const least = a.userData.least || 0;
    if (n < least) { a.setLength(least); a.scale.setScalar(n / least); } else { a.setLength(n); a.scale.setScalar(1); }
    a.position.copy(from); a.aim(way.copy(vec).divideScalar(n));
  }
  for (const R of [A, B]) { R.vArrow = arrowOf(BLUE, 0.035); R.gArrow = arrowOf(BLUE, 0.03); R.onRocket = arrowOf(0xe07a3f, 0.035); R.onGas = arrowOf(0xe07a3f, 0.035); }
  const stageArrows = [arrowOf(BLUE, 0.03), arrowOf(BLUE, 0.03)];
  const labelOf = (lines = false, shift = 0) => { const at = new T.Vector3(); return { at, l: view.label(at, lines, shift) }; };
  const L = {};
  for (const id of ['nameA', 'nameB', 'vA', 'vB', 'gA', 'gB', 'pushR']) L[id] = labelOf(false, 0.12);
  L.pushG = labelOf(false, -0.2);
  for (const id of ['mA', 'mB0', 'mB1', 'mB2']) L[id] = labelOf(true, -0.2);   // (the mass of each piece; under it, the gas it still holds whole)
  L.stage0 = labelOf(false, 0.12); L.stage1 = labelOf(false, -0.2);   // (the 2nd stage's name below it)
  L.stageT0 = labelOf(false, -0.05); L.stageT1 = labelOf(false, -0.05);   // (upright: under the stage's back end)
  L.list = labelOf(true, 0.01); L.listT = labelOf(true, -0.01);   // (the values beyond the board's far edge, clear of the rockets; upright: hanging from near the top)
  const allLabels = Object.values(L);

  // ---------- the run ----------
  let PA = null, PB = null, rt = 0, tEnd = 1, moved = true, stopSoon = false, selfPause = false, quiet = false, heldAt = -1, guessed = false;   // (guessed: a guess had been made when the rockets began)
  const setQuiet = (id, value) => { if (ctx.values[id] !== value) { quiet = true; ctx.set(id, value); quiet = false; } };
  const uSet = () => Number(ctx.values.gasU) || 2, mSet = () => Number(ctx.values.gasM) || 2.5, v0Set = () => Math.max(0, Number(ctx.values.v0) || 0);
  const kSet = () => (ctx.advanced ? kOf(ctx.values) : 2);
  function toStart() {
    const v0 = v0Set(), u = uSet(), m = mSet(), steady = !!ctx.advanced;
    PA = rocketPlan(v0, u, m, 1, steady); PB = rocketPlan(v0, u, m, kSet(), steady);
    B.pieces = PB.k === 3 ? B3 : B2;
    for (const p of [...B2, ...B3]) p.visible = B.pieces.includes(p);
    const last = Math.max(PA.tLast, PB.tLast);   // (the last of the gas)
    const end = tall() ? R_END_TALL : R_END, room = (P) => end - P.vEnd * perV() - NOSE0;
    // (all the gas out, and 0.3 s more, before a nose with its arrow reaches the end: else the way is drawn shorter, not the arrows)
    const sx = Math.max(0.1, Math.min(1, ...[PA, PB].map((P) => room(P) / Math.max(1e-6, noseOn(P, last + 0.3) - NOSE0))));
    PA.sx = PB.sx = sx; PA.plan = planOf();
    const reach = (P) => last + Math.max(0, end - P.vEnd * perV() - drawnNose(P, last)) / Math.max(1e-6, sx * P.vEnd);
    tEnd = Math.max(last + 0.3, Math.min(last + R_MORE, reach(PA), reach(PB)));
    rt = 0; heldAt = -1;
    for (const q of ['rA', 'rB']) ctx.traces[q].clear();
    ctx.traces.rA.add(0, v0); ctx.traces.rB.add(0, v0);
    ctx.seek(0); moved = true;
  }
  const pushOn = () => !!ctx.values.push;
  function advance(dt) {
    if (!rt) guessed = Boolean(ctx.values.guess);
    let to = Math.min(tEnd, rt + dt);
    if (pushOn()) {   // (the push of gas let out at once: stopped at the moment itself)
      const h = [...PA.burns, ...PB.burns].filter((b) => b.t1 === b.t0 && b.t0 > heldAt && rt < b.t0 && to >= b.t0).map((b) => b.t0).sort((x, y) => x - y)[0];
      if (h !== undefined) { to = h; heldAt = h; stopSoon = true; }
    }
    rt = to;
    ctx.traces.rA.add(rt, vOn(PA, rt)); ctx.traces.rB.add(rt, vOn(PB, rt));
    if (rt >= tEnd) {
      stopSoon = true; record();
      if (guessed && ctx.values.guess && !answered) { answered = true; ctx.set('guess', ctx.values.guess); }   // (the answer of the prediction: its option is written anew)
    }
    ctx.seek(rt); moved = true;
  }
  const addOnce = (table, row) => { if (!table.rows.some((r) => r.join('|') === row.join('|'))) table.add(row); };
  function record() {
    const f1 = (x) => fix(x, 1), f2 = (x) => fix(x, 2);
    addOnce(ctx.tables.rtable, [f1(PA.v0), f1(PA.u), f1(PA.m), `${PB.k}단`, PA.steady ? '연속' : '한꺼번에', f2(PA.vEnd), f2(PB.vEnd), f2(PA.vEnd - PA.v0), f2(PB.vEnd - PB.v0)]);
  }

  // ---------- drawing ----------
  const ease = (s) => { const c = Math.min(1, Math.max(0, s)); return c * c * (3 - 2 * c); };
  const at = new T.Vector3(), vec = new T.Vector3();
  function placeRocket(R, P, lane, t) {   // the pieces still on, those let go; the gas inside; the balls let out
    const nose = drawnNose(P, t), len = R_LEN / P.k;
    R.pieces.forEach((p, j) => {
      const d = P.drops.find((q) => q.j === j);
      if (d && d.t <= t) {
        const c0 = drawnNose(P, d.t) - NOSE - (P.k - j - 0.5) * len;
        p.position.set(c0 + d.v * (t - d.t) * P.sx, R_Y, lane + (j ? 1.8 : 1) * SIDE * ease((t - d.t) / 0.3));   // (the 2nd stage farther to the front: the two not in a line)
      } else p.position.set(nose - NOSE - (P.k - j - 0.5) * len, R_Y, lane);
    });
    R.fuels.forEach((f, j) => {   // (at the back of its piece)
      const p = j < P.k ? R.pieces[j] : null, left = p ? fuelOf(P, j, t) : 0, r = ballR(left);
      f.visible = left > 1e-9;
      if (!f.visible) return;
      f.scale.setScalar(Math.max(r, 1e-3)); f.position.set(p.position.x - len / 2 + r + 0.04, R_Y, p.position.z);
    });
    let latest = null;
    P.puffs.forEach((s, i) => {
      const b = R.parcels[i], out = s.t <= t, r = Math.max(0.04, ballR(s.m));
      const x0 = P.steady ? tailOn(P, s.t) - r : tailOn(P, s.t) + r + 0.04;   // (steadily: from the back; at once: from where the gas was)
      const x = x0 + s.v * (t - s.t) * P.sx;
      b.visible = out && x > -BX + 0.2 && x < BX - 0.2;
      if (!out) return;
      latest = { s, x, b };
      b.scale.setScalar(r); b.position.set(x, R_Y, lane);
    });
    for (let i = P.puffs.length; i < POOL; i++) R.parcels[i].visible = false;
    return { nose, tail: tailOn(P, t), latest };
  }
  function draw() {
    const t = rt, on = ctx.values, f1 = (x) => fix(x, 1), f2 = (x) => fix(x, 2), steady = PA.steady;
    const a = placeRocket(A, PA, LANE_A, t), b = placeRocket(B, PB, LANE_B, t);
    // the two forces of the push: at once, at the moment itself (every other name hidden); steadily, while the gas goes out
    const fireA = pushOn() ? burningOf(PA, t) : null, fireB = pushOn() ? burningOf(PB, t) : null;
    const still = !steady && !!(fireA || fireB), nameOffA = still || (steady && !!fireA);
    // the velocity arrows: the rockets from their noses, the latest ball of gas, the stages let go
    const showV = !!on.rvel;
    [[A, PA, a, LANE_A, 'vA', 'gA', 0], [B, PB, b, LANE_B, 'vB', 'gB', 1]].forEach(([R, P, s, lane, lv, lg, k]) => {
      const v = vOn(P, t), nameV = t < P.burns[0].t0 ? 'v₀' : t >= P.tLast && !steady ? (k ? 'v₂' : 'v₁') : 'v';
      setArrow(R.vArrow, at.set(s.nose + 0.05, R_Y, lane), vec.set(v * perV(), 0, 0), showV);
      L[lv].l.show(showV && !still); L[lv].at.set(s.nose + 0.05 + v * perV() + 0.15, R_Y + R_RAD, lane);
      L[lv].l.write(on.numbers ? `${nameV} = ${f2(v)} km/s` : nameV);
      const g1 = s.latest && s.latest.b.visible ? s.latest : null, gName = steady ? '나갈 때의 v − u' : 'v₀ − u';
      setArrow(R.gArrow, at.set(g1 ? g1.x : 0, R_Y, lane), vec.set(g1 ? g1.s.v * perV() : 0, 0, 0), showV && !!g1);
      L[lg].l.show(showV && !!g1 && !nameOffA && !(steady && tall()));   // (not while the push is named; upright, the stream too close to the names)
      if (g1) { L[lg].at.set(steady ? Math.min(g1.x, g1.x + g1.s.v * perV()) - 1.1 : g1.x + g1.s.v * perV() + (g1.s.v < 0 ? -0.9 : 0.15), R_Y + R_RAD, lane); L[lg].l.write(on.numbers ? `${gName} = ${f2(g1.s.v)} km/s` : gName); }
    });
    PB.drops.forEach((d, j) => {
      const p = B.pieces[j], out = d.t <= t;
      setArrow(stageArrows[j], at.set(p.position.x + R_LEN / PB.k / 2 + 0.05, R_Y, p.position.z), vec.set(d.v * perV(), 0, 0), showV && out);
      const sl = L[`stage${tall() ? 'T' : ''}${j}`]; L[`stage${tall() ? '' : 'T'}${j}`].l.show(false);
      if (tall()) sl.at.set(p.position.x - R_LEN / PB.k / 2 - 0.1, R_Y, p.position.z); else sl.at.set(p.position.x, R_Y + (j ? -R_RAD : R_RAD), p.position.z);
      sl.l.show(out && t - d.t >= 0.5 && !still);   // (named once drawn aside, clear of B's name)
      sl.l.write(`${tall() ? '빈' : '연료를 다 쓴'} ${j + 1}단 (M/${PB.k})`);   // (upright: short, the 2nd stage near the screen's edge)
    });
    for (let j = PB.drops.length; j < 2; j++) { stageArrows[j].visible = false; L[`stage${j}`].l.show(false); L[`stageT${j}`].l.show(false); }
    // the two forces of the push: the gas on the rocket, the rocket on the gas (steadily, as long as F = (gas a second)u)
    [[A, a, LANE_A, fireA], [B, b, LANE_B, fireB]].forEach(([R, s, lane, f]) => {
      const len = !f ? 0 : steady ? f.mu * f.u * F_LEN : PUSH;
      setArrow(R.onRocket, at.set(s.tail, R_Y, lane + 0.32), vec.set(len, 0, 0), !!f);
      setArrow(R.onGas, at.set(s.tail, R_Y, lane + 0.32), vec.set(-len, 0, 0), !!f);
    });
    L.pushR.l.show(!!fireA); L.pushG.l.show(!!fireA);   // (named on A only)
    if (fireA) {
      const len = steady ? fireA.mu * fireA.u * F_LEN : PUSH;
      L.pushR.at.set(a.tail + Math.max(len, 0.3) * 0.6, R_Y + R_RAD, LANE_A); L.pushR.l.write('가스가 로켓을 미는 힘');
      L.pushG.at.set(a.tail - Math.max(len, 0.3) * 0.6, R_Y - R_RAD, LANE_A + 0.4); L.pushG.l.write('로켓이 가스를 미는 힘');
    }
    // names above; under each piece its mass, and the gas it still holds whole
    L.nameA.l.show(!nameOffA); L.nameA.at.set(a.nose - NOSE - R_LEN / 2, R_Y + R_RAD, LANE_A); L.nameA.l.write('로켓 A (1단)');
    const top = B.pieces[PB.k - 1];
    L.nameB.l.show(!still); L.nameB.at.set(top.position.x, R_Y + R_RAD, LANE_B); L.nameB.l.write(`로켓 B (${PB.k}단)`);
    const whole = (P, j) => P.gas[j] > 0 && fuelOf(P, j, t) >= P.gas[j] - 1e-9;
    L.mA.l.show(!nameOffA); L.mA.at.set(a.nose - NOSE - R_LEN * 0.5, R_Y - R_RAD, LANE_A); L.mA.l.write(whole(PA, 0) ? 'M, 가스 m' : 'M');   // (one line: B's name stands just below)
    ['mB0', 'mB1', 'mB2'].forEach((id, j) => {
      const p = B.pieces[j], off = PB.drops.some((d) => d.j === j && d.t <= t);
      L[id].l.show(j < PB.k && !still && !off);
      if (!p || j >= PB.k) return;
      L[id].at.set(p.position.x, R_Y - R_RAD, p.position.z);
      L[id].l.write(`M/${PB.k}` + (whole(PB, j) ? `<br>가스 ${steady ? `m/${PB.k}` : 'm'}` : !steady && j < PB.k - 1 ? '<br>(빈 단)' : ''));
    });
    // the values
    const list = tall() ? L.listT : L.list; (tall() ? L.list : L.listT).l.show(false);
    list.l.show(!!on.numbers);
    if (!on.numbers) return;
    const p = (mass, v) => sci(mass * 1000 * v * 1000), k = PB.k, n3 = (x) => String(+x.toFixed(3));
    const lines = [`M = ${RM} t, m = ${f1(PA.m)} t, u = ${f1(PA.u)} km/s, v₀ = ${f1(PA.v0)} km/s`];
    if (!steady) {   // (the textbook: B counted from just after its empty stage is let go)
      const fired = t >= T_FIRE;
      for (const [P, name, kept, vn] of [[PA, '로켓 A (1단)', 'M', 'v₁'], [PB, `로켓 B (${k}단: 연료를 다 쓴 1단을 버린 뒤)`, `M/${k}`, 'v₂']]) {
        const mk = RM / P.k, mass = P.k === 1 ? kept : `(${kept})`;
        if (tall()) {   // (upright, narrow: two lines a rocket — the momentum before = after, and the speed)
          const who = `<b>${P.k === 1 ? 'A' : 'B'}</b>: `;
          if (!fired) { lines.push(`${who}(${kept} + m)v₀ = ${p(mk + P.m, P.v0)} kg·m/s`); continue; }
          lines.push(`${who}(${kept} + m)v₀ = ${mass}${vn} + m(v₀ − u) = ${sci(momentum(P, t, false))} kg·m/s`);
          lines.push(`${vn} = v₀ + (m/M)${P.k === 1 ? 'u' : `(${P.k}u)`} = <b>${f2(P.vEnd)} km/s</b>`);
          continue;
        }
        lines.push(`<b>${name}</b>`);
        lines.push(`분출 전 (${kept} + m)v₀ = ${p(mk + P.m, P.v0)} kg·m/s`);
        if (!fired) continue;
        lines.push(`분출 후 ${mass}${vn} + m(v₀ − u) = ${sci(momentum(P, t, false))} kg·m/s`);
        const many = P.k === 1 ? 'u' : `${P.k}u`, times = P.k === 1 ? f1(P.u) : f1(P.k * P.u);
        lines.push(`${vn} = v₀ + (m/M)${P.k === 1 ? 'u' : `(${many})`} = ${f1(P.v0)} + ${f2(P.m / RM)} × ${times} = <b>${f2(P.vEnd)} km/s</b>`);
      }
    } else {   // (the real order: every burn, every stage let go; the momentum of all, the stages let go too)
      const F = PA.burns[0].mu * PA.u, accOf = (P, f) => fix(f.mu * f.u * 1000 / massOn(P, t), 0);
      if (!tall()) lines.push(`1초에 나가는 가스 ${n3(PA.burns[0].mu)} t, 미는 힘 F = ${f2(F)} × 10⁶ N`);
      for (const [P, name, vn, who] of [[PA, '로켓 A (1단)', '나중 속도', 'A'], [PB, `로켓 B (${k}단: 단마다 M/${k}, 가스 m/${k})`, '나중 속도', 'B']]) {
        const started = t >= P.burns[0].t0, done = t >= P.tLast, f = burningOf(P, t), v = vOn(P, t), q0 = p(RM + P.m, P.v0);
        if (tall()) {
          lines.push(`<b>${who}</b>: 운동량 ${started ? `${q0} → ${sci(momentum(P, t, true))}` : q0} kg·m/s`);
          lines.push(done ? `${vn} = <b>${f2(v)} km/s</b>` : `v = ${f2(v)} km/s${f ? `, a = ${accOf(P, f)} m/s²` : ''}`);
          continue;
        }
        lines.push(`<b>${name}</b>`);
        lines.push(started ? `운동량: 처음 ${q0} → 지금 ${sci(momentum(P, t, true))} kg·m/s` : `처음 (M + m)v₀ = ${q0} kg·m/s`);
        P.burns.forEach((q, j) => {
          if (t < q.t0) return;
          const tag = P.k === 1 ? '연소' : `${j + 1}단 연소`, ln = `${f2(q.vS)} + ${f1(q.u)} × ln(${n3(q.M0)}/${n3(q.M0 - q.dm)})`;
          if (t < q.t1) { lines.push(`${tag} 중: v = ${f2(vOn(P, t))} km/s, a = F/(지금 질량) = ${accOf(P, q)} m/s²`); return; }
          if (P.k === 1) { lines.push(`${vn} = v₀ + u ln((M + m)/M) = ${ln} = <b>${f2(P.vEnd)} km/s</b>`); return; }
          const d = P.drops.find((x) => x.j === j);   // (one line a stage: its burn, then let go at the same speed)
          lines.push(`${j + 1}단: ${ln} = ${f2(q.vS + q.dv)} km/s${d && t >= d.t ? ', 분리 뒤 그대로' : ''}`);
        });
        if (done && P.k > 1) lines.push(`${vn} = <b>${f2(P.vEnd)} km/s</b>`);
      }
    }
    if (tall()) list.at.set(R_LIST_TALL, TOP, 0); else list.at.set(5.6, TOP, -BZ - 0.1);
    list.l.write(tall() && innerWidth > 700 ? `<span style="font-size:0.85em">${lines.join('<br>')}</span>` : lines.join('<br>'));
  }

  // ---------- events ----------
  const OWN = ['gasU', 'gasM', 'v0', 'stages'];
  let here = false;   // (the rocket scene already on: choosing it again changes nothing)
  const planOf = () => [v0Set(), uSet(), mSet(), kSet(), !!ctx.advanced].join('|');
  ctx.on('change', (id) => {
    if (!isRocket(ctx.values)) { here = false; return; }
    moved = true;
    if (quiet) return;
    if (id === 'scene') {
      if (here) return;
      here = true;
      if (!ctx.values.rvel) setQuiet('rvel', true);   // (the velocities shown again on coming back)
      if (!ctx.advanced && mSet() > 5) setQuiet('gasM', 5);   // (left at 10 t in the advanced mode, then basic in scene 1)
    } else if (!OWN.includes(id) || planOf() === PA.plan) return;
    ctx.setPlaying(false); toStart();
  });
  ctx.on('play', (on) => {
    if (!isRocket(ctx.values) || selfPause) return;
    if (on && rt >= tEnd - 1e-9) toStart();
    moved = true;
  });
  ctx.on('tick', (t, dt) => { if (isRocket(ctx.values) && dt) advance(dt); });
  ctx.on('action', (id) => { if (isRocket(ctx.values) && id === 'reset') toStart(); });
  let wasAdvanced = ctx.advanced;
  ctx.on('mode', () => {
    const changed = wasAdvanced !== ctx.advanced; wasAdvanced = ctx.advanced;
    if (!isRocket(ctx.values)) return;
    moved = true;
    if (!changed) return;
    if (!ctx.advanced && mSet() > 5) setQuiet('gasM', 5);
    ctx.setPlaying(false); toStart();
  });
  toStart();

  return {
    show(on) { g.visible = on; if (!on) for (const o of allLabels) o.l.show(false); moved = true; },
    update() {
      if (stopSoon) { stopSoon = false; selfPause = true; ctx.setPlaying(false); selfPause = false; }
      if (!moved) return false;
      moved = false; draw(); return true;
    },
    state: () => ({ PA, PB, rt, tEnd }),
  };
}

export default {
  premise: (v, adv) => {
    if (isRocket(v)) {
      if (adv) {   // (both short, as the user chose: the screen of a phone or a tablet)
        return ['중력도 공기도 없는 우주 공간이라고 가정합니다', '나중에 나간 가스는 이미 빨라진 로켓에서 나가므로 한 번에 내보낼 때보다 속도 증가량이 작습니다',
          '로켓과 가스의 비율은 실제와 다릅니다'].join('. ');
      }
      return ['중력도 공기도 없는 우주 공간이라고 가정합니다', '로켓 B의 1단은 이미 연료를 다 써 비어 있고, 가스는 한순간에 분출됩니다',
        '로켓과 가스의 비율은 실제와 다릅니다'].join('. ');
    }
    const b = BODY[v.body] || BODY.earth, hoh = adv && isHoh(v), high = adv && !hoh && Number(v.height) > 0;
    if (hoh) {
      return ['태양의 중력만 생각합니다(행성의 중력은 무시)', '행성의 궤도는 같은 평면 위의 원으로 봅니다',
        '우주선은 지구의 중력을 벗어나 지구와 같은 속도로 움직이는 데서 시작합니다', '가속은 한순간에 일어난다고 봅니다',
        `궤도에 닿을 때 행성과 ${MEET}° 안이면 만난 것으로 봅니다`, '태양, 행성, 우주선은 실제 비율보다 크게 그렸습니다'].join('. ');
    }
    return [`${b.name}의 중력만 생각합니다(공기 저항, ${b.name}의 자전, 다른 천체의 중력은 무시)`,
      '발사체는 처음에만 속력을 얻고, 그 뒤로는 엔진 없이 날아갑니다',
      ...(high ? ['발사체는 그 높이에서 쏩니다(그 높이까지 올라가는 과정은 생각하지 않음)'] : []),
      ...(b.id === 'jupiter' ? ['목성은 단단한 표면이 없지만, 구름의 꼭대기를 표면으로 봅니다'] : []),
      ...(b.id !== 'earth' ? ['천체는 모두 같은 크기로 그렸습니다'] : []),
      ...(v._cannon ? [`산의 높이는 ${b.name} 반지름의 0.1배로, 실제 산보다 훨씬 높습니다`] : []),
      '발사대와 발사체는 실제 비율보다 과장되어있습니다'].join('. ');
  },
  clock: (t, v) => (isRocket(v) ? `${t.toFixed(2)} 초` : isHoh(v) ? `${t.toFixed(1)} 일` : `${t.toFixed(2)} 시간`),   // (the frame puts the task back to a launch on leaving the advanced mode)
  fixedViews: ['top', 'front'],
  camera: { target: [0, 0.5, 0.6], r: 17.5, theta: 0, phi: 0.9, rMax: 40 },
  stepTime: 0.05,
  traces: {
    ...Object.fromEntries([0, 1].flatMap((k) => [[`d${k}`, { window: 12, range: 1000, read: (r) => `${comma(r)} km` }], [`v${k}`, { window: 12, range: 1, read: (u) => `${fix(u, 2)} km/s` }]])),
    // the Hohmann transfer: the craft, the Earth, the planet gone to (AU from the Sun; km/s)
    ...Object.fromEntries(['rA', 'rB'].map((q) => [q, { window: 9, range: 1, read: (u) => `${fix(u, 2)} km/s` }])),   // (scene 2: the two rockets' speeds)
    ...Object.fromEntries(['', 'E', 'T'].flatMap((w) => [[`hd${w}`, { window: 700, range: 1, read: (r) => `${fix(r, 2)} AU` }], [`hv${w}`, { window: 700, range: 10, read: (u) => `${fix(u, 1)} km/s` }]])),
  },
  charts: { energy: { names: ['위치 에너지', '운동 에너지', '역학적 에너지'], colors: ['#7fa6e6', '#e58373', GOLD], groups: ['× 10⁹ J'], signed: true, range: 1, read: num3 } },
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'escape', options: [{ id: 'escape', label: '탈출 속도' }, { id: 'rocket', label: '다단 로켓' }] },
      { id: 'task', label: '무엇을 할까', kind: 'choice', value: 'launch', advanced: true, when: (v) => !isRocket(v), options: [{ id: 'launch', label: '발사' }, { id: 'hohmann', label: '호만 전이 궤도', advanced: true }] },
      { id: 'target', label: '목표 행성', kind: 'choice', value: 'mars', advanced: true, when: isHoh, options: Object.values(TARGETS).map((p) => ({ id: p.id, label: p.name })) },
      { id: 'body', label: '천체', kind: 'choice', value: 'earth', when: isLaunch, options: Object.values(BODY).map((b) => ({ id: b.id, label: b.name })) },
      { id: 'speed', label: '발사 속력', kind: 'slider', min: (v) => (BODY[v.body] || BODY.earth).lo, max: (v) => (BODY[v.body] || BODY.earth).hi,
        step: (v) => stepOfBody(BODY[v.body] || BODY.earth), value: 7.9, unit: ' km/s', digits: (v) => (BODY[v.body] || BODY.earth).digits, when: isLaunch },
      { id: 'dir', label: (v, adv) => (adv && Number(v.height) > 0 ? '발사 방향 (수평 0°, 연직 위 90°, 연직 아래 −90°)' : '발사 방향 (수평 0°, 연직 위 90°)'), kind: 'slider',
        min: (v, adv) => (adv && Number(v.height) > 0 ? -90 : 0), max: 90, step: 1, value: 0, unit: '°', when: isLaunch },
      { id: 'height', label: '발사 높이 (지표면에서, 반지름 R의 몇 배)', kind: 'slider', min: 0, max: 5, step: 0.1, value: 0, unit: ' R', digits: 1, advanced: true, when: isLaunch },
      { id: 'mass', label: '발사체의 질량', kind: 'choice', value: '1000', when: isLaunch, options: ['1000', '2000'].map((id) => ({ id, label: `${Number(id).toLocaleString('en-US')} kg` })) },
      { id: 'v0', label: '처음 속도 v₀', kind: 'slider', min: 0, max: 3, step: 0.1, value: 1, unit: ' km/s', digits: 1, when: isRocket },
      { id: 'gasU', label: '가스의 분출 속력 u (로켓에 대해)', kind: 'slider', min: 1, max: 4, step: 0.1, value: 2, unit: ' km/s', digits: 1, when: isRocket },
      { id: 'gasM', label: `가스의 질량 m (로켓의 질량 M = ${RM} t)`, kind: 'slider', min: 0.5, max: (v, adv) => (adv ? 10 : 5), step: 0.5, value: 2.5, unit: ' t', digits: 1, when: isRocket },
      { id: 'stages', label: '로켓 B의 단 수', kind: 'choice', value: '2', advanced: true, when: isRocket, options: [{ id: '2', label: '2단' }, { id: '3', label: '3단', advanced: true }] },
    ],
    graph: [
      { id: 'gr', label: '속도–시간', kind: 'graph', x: '시간', xUnit: '초', when: isRocket,
        plots: [{ y: '속도', floor: true, lines: [{ trace: 'rA', color: '#7fa6e6', name: '로켓 A' }, { trace: 'rB', color: GOLD, name: '로켓 B' }] }] },
      { id: 'gd', label: '중심까지의 거리–시간', kind: 'graph', x: '시간', xUnit: '시간', when: isLaunch, plots: [{ y: '중심까지의 거리', floor: true, lines: lines2('d') }] },
      { id: 'gv', label: '속력–시간', kind: 'graph', x: '시간', xUnit: '시간', when: isLaunch, plots: [{ y: '속력', floor: true, lines: lines2('v') }] },
      { id: 'hd', label: '태양까지의 거리–시간', kind: 'graph', x: '시간', xUnit: '일', advanced: true, when: isHoh, plots: [{ y: '거리', floor: true, lines: linesH('hd') }] },
      { id: 'hv', label: '속력–시간', kind: 'graph', x: '시간', xUnit: '일', advanced: true, when: isHoh, plots: [{ y: '속력', floor: true, lines: linesH('hv') }] },
      { id: 'gu', label: '위치 에너지–거리', kind: 'graph', picture: 'potential', tall: true, when: isLaunch },
      { id: 'gf', label: '만유인력–거리', kind: 'graph', picture: 'force', tall: true, when: isLaunch },
      { id: 'energy', label: '에너지 막대', kind: 'graph', bars: 'energy', when: isLaunch },
    ],
    time: [
      { id: 'reset', label: '처음으로', kind: 'action' },
      { id: 'slow', label: '느리게', kind: 'toggle' },
      { id: 'step', label: '한 단계씩', kind: 'action' },
      { id: 'skip', label: '돌아올 때까지 건너뛰기', kind: 'action', when: (v) => v._away && !isRocket(v) },
      { id: 'window', label: '다음 발사 시기로 건너뛰기', kind: 'action', advanced: true, when: (v) => isHoh(v) && !v._burns },
    ],
    layers: [
      { id: 'velocity', label: '속도 화살표', kind: 'toggle', when: (v) => !isRocket(v) },
      { id: 'rvel', label: '속도 화살표', kind: 'toggle', value: true, when: isRocket },
      { id: 'force', label: '중력', kind: 'toggle', when: (v) => !isRocket(v) },
      { id: 'push', label: '가스와 로켓이 서로 미는 힘', kind: 'toggle', when: isRocket },
      { id: 'path', label: '궤적', kind: 'toggle', value: true, when: (v) => !isRocket(v) },
      { id: 'marks', label: '같은 시간 간격의 위치', kind: 'toggle', when: (v) => !isRocket(v) },
      { id: 'numbers', label: '값', kind: 'toggle' },
    ],
    inquiry: [
      { id: 'burn1', label: (v) => (v.target === 'venus' ? '1차 감속 (Δv₁)' : '1차 가속 (Δv₁)'), kind: 'action', advanced: true, when: (v) => isHoh(v) && !v._burns },
      { id: 'burn2', label: (v) => (v.target === 'venus' ? '2차 감속 (Δv₂)' : '2차 가속 (Δv₂)'), kind: 'action', advanced: true, when: (v) => isHoh(v) && v._burns === 1 },
      { id: 'table', label: '기록 표', kind: 'table', rows: 8, wide: true, when: isLaunch, text: '발사체가 떨어지거나, 한 바퀴를 돌거나, 모형판을 벗어나면 한 줄씩 적힙니다(같은 설정은 한 번만).',
        columns: [{ label: '천체' }, { label: '발사<br>높이', unit: 'km' }, { label: '발사<br>속력', unit: 'km/s' }, { label: '발사<br>방향', unit: '°' }, { label: '질량', unit: 'kg' },
          { label: '역학적<br>에너지', unit: 'J', result: true }, { label: '결과', result: true }, { label: '중심에서<br>가장 먼 거리', unit: 'km', result: true },
          { label: '떨어질 때까지의<br>시간 또는 주기', unit: '시간', result: true }] },
      { id: 'five', label: '다섯 속력 한 번에 (수평)', kind: 'action', when: isLaunch },
      { id: 'dirs', label: '같은 속력, 다른 방향', kind: 'action', when: isLaunch },
      { id: 'cannon', label: '뉴턴의 대포', kind: 'action', when: isLaunch },
      { id: 'guess', label: '예측: 나중 속력이 더 큰 로켓은', kind: 'choice', value: '', when: isRocket,
        options: [{ id: 'a', label: '로켓 A' }, { id: 'b', get label() { return answered ? '로켓 B (결과)' : '로켓 B'; } }, { id: 'same', label: '둘이 같다' }] },
      { id: 'rtable', label: '기록 표', kind: 'table', rows: 8, wide: true, when: isRocket, text: '두 로켓이 가스를 다 분출하고 나면 한 줄씩 적힙니다(같은 설정은 한 번만).',
        columns: [{ label: '처음 속도<br>v₀', unit: 'km/s' }, { label: '분출 속력<br>u', unit: 'km/s' }, { label: '가스의<br>질량 m', unit: 't' }, { label: 'B의<br>단 수' }, { label: '분출<br>방식' },
          { label: 'A의<br>나중 속력', unit: 'km/s', result: true }, { label: 'B의<br>나중 속력', unit: 'km/s', result: true },
          { label: 'A의 속도<br>증가량', unit: 'km/s', result: true }, { label: 'B의 속도<br>증가량', unit: 'km/s', result: true }] },
      { id: 'planets', label: '행성의 물리량', kind: 'table', rows: 9, wide: true, text: '', when: (v) => !isRocket(v),
        columns: [{ label: '천체', result: true }, { label: '질량', unit: '10²⁴ kg', result: true }, { label: '반지름', unit: 'km', result: true },
          { label: '탈출 속도', unit: 'km/s', result: true }, { label: '표면 온도', unit: 'K', result: true }, { label: '대기 성분', result: true }] },
      { id: 'escapeThink', label: '생각해 볼 것', kind: 'note', when: isLaunch,
        text: '① "다섯 속력 한 번에 (수평)"을 누르면 발사 속력이 커질수록 발사체의 운동은 어떻게 달라지나요?<br>② 다섯 발사체가 모두 기록 표에 적힌 뒤 결과가 "탈출"인 줄과 그렇지 않은 줄에서 역학적 에너지는 각각 0과 비교해 어떤가요?<br>③ "같은 속력, 다른 방향"을 누르면 발사체가 탈출하는지를 정하는 것은 발사 방향인가요, 발사 속력인가요?' },
      { id: 'escapeThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isLaunch,
        text: '① "값"을 켜고 "발사 높이 (지표면에서, 반지름 R의 몇 배)"를 0 R, 1.0 R, 2.0 R로 높이면 발사한 높이의 탈출 속도는 어떻게 달라지나요?<br>② 발사 높이를 1.0 R로 두고 7.9 km/s로 수평으로 쏘면 기록 표의 결과는 지표면에서 같은 속력으로 쏠 때와 어떻게 다른가요?' },
      { id: 'hohThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: (v) => isHoh(v) && v.target !== 'venus',
        text: '① "다음 발사 시기로 건너뛰기", "1차 가속 (Δv₁)"을 차례로 누르고 재생하면 "속력–시간" 그래프에서 우주선의 속력은 어떻게 변하나요?<br>② "값"을 켜면 목표 행성의 궤도에 닿은 우주선의 속력은 그 행성의 공전 속력보다 빠른가요, 느린가요?' },
      { id: 'rocketThink', label: '생각해 볼 것', kind: 'note', when: isRocket,
        text: '① 가스의 질량 m을 1.0 t, 2.5 t, 5.0 t으로 바꿔 가며 재생하면 기록 표에서 두 로켓의 속도 증가량은 어떻게 달라지나요?<br>② "처음 속도 v₀"를 0, 1.0, 3.0 km/s로 바꿔 가며 재생하면 기록 표의 나중 속력과 속도 증가량 가운데 달라지지 않는 것은 어느 것인가요?<br>③ "값"을 켜고 재생하면 로켓 A에서 분출 전과 분출 후의 운동량의 합은 서로 어떤가요?' },
      { id: 'rocketThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isRocket,
        text: '① "로켓 B의 단 수"를 2단과 3단으로 바꿔 가며 재생하면 기록 표에서 B의 나중 속력은 어느 쪽이 더 큰가요?<br>② 가스의 질량 m을 5.0 t에서 10.0 t으로 늘려 재생하면 기록 표에서 A의 속도 증가량도 2배가 되나요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('탈출 속도', 60, 96);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5;
    g.beginPath(); g.arc(230, 270, 70, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(230, 200); g.bezierCurveTo(330, 190, 420, 230, 470, 330); g.stroke();
    g.font = 'italic 50px Georgia, serif'; g.fillText('v = √(2GM/R)', 560, 270);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;   // (the whole bench is needed)
    const UP = new T.Vector3(0, 1, 0), way = new T.Vector3();
    const tall = () => window.matchMedia('(max-aspect-ratio: 4/5)').matches;
    const tipSpot = new T.Vector3(), tip = view.label(tipSpot);
    let moved = true, grab = null, framed = false, tipUntil = 0, selfPause = false, stopSoon = false, quiet = false;
    function say(text, at, hold = 0) { tip.write(text); tipSpot.copy(at); tip.show(true); tipUntil = hold ? performance.now() + hold : 0; moved = true; }
    const setQuiet = (id, value) => { if (ctx.values[id] !== value) { quiet = true; ctx.set(id, value); quiet = false; } };

    // ---------- the board: a dark sky with stars, a faint 10 cm grid (as M-04) ----------
    const sky = kit.canvasTexture(2048, 820, (g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.6);
      grd.addColorStop(0, '#1b2452'); grd.addColorStop(0.55, '#10173a'); grd.addColorStop(1, '#080c22');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      g.save(); g.translate(w * 0.5, h * 0.5); g.rotate(0.22);   // a faint band of the Milky Way across, then the stars
      const band = g.createLinearGradient(0, -h * 0.35, 0, h * 0.35);
      band.addColorStop(0, 'rgba(150,160,230,0)'); band.addColorStop(0.5, 'rgba(150,160,230,0.10)'); band.addColorStop(1, 'rgba(150,160,230,0)');
      g.fillStyle = band; g.fillRect(-w, -h * 0.35, w * 2, h * 0.7); g.restore();
      for (let k = 0; k < 900; k++) {
        const x = rnd() * w, y = rnd() * h, big = rnd() < 0.06, r = big ? 1.6 + rnd() * 1.4 : 0.5 + rnd() * 0.9;
        g.fillStyle = `rgba(${rnd() < 0.2 ? '200,215,255' : rnd() < 0.1 ? '255,225,190' : '255,255,255'},${0.35 + rnd() * 0.6})`;
        g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }
      g.strokeStyle = 'rgba(150,175,255,0.10)'; g.lineWidth = 1.5;   // (every 10 cm: 2048 px over 1.9 m)
      for (let k = -9; k <= 9; k++) { const x = w / 2 + k * w / 19; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let k = -3; k <= 3; k++) { const y = h / 2 + k * h / 7.6; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    });
    const parts = new T.Group();
    add(parts, box(BX * 2, 0.1, BZ * 2), new T.MeshBasicMaterial({ map: sky }), 0, TOP - 0.05, 0);
    const frameMat = mat(0x2a2f40, { roughness: 0.6, metalness: 0.3 });
    for (const z of [-1, 1]) add(parts, box(BX * 2 + 0.16, 0.14, 0.08), frameMat, 0, TOP - 0.05, z * (BZ + 0.04));
    for (const x of [-1, 1]) add(parts, box(0.08, 0.14, BZ * 2), frameMat, x * (BX + 0.04), TOP - 0.05, 0);
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) add(parts, box(0.3, TOP - 0.1, 0.3), frameMat, x * (BX - 0.4), (TOP - 0.1) / 2, z * (BZ - 0.4));
    world.add(kit.mergeStatic(parts));

    // ---------- the body (one radius = sc units; resting just above the board), the launch pad on its left, the mountain ----------
    const looks = {};   // the body's surface, painted when first chosen
    const paintOf = {
      earth: (g, w, h) => {   // (as M-04: the sea, the meridians and parallels every 30°, the equator)
        const grd = g.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, '#5f93c9'); grd.addColorStop(0.5, '#2f6fae'); grd.addColorStop(1, '#5f93c9');
        g.fillStyle = grd; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5;
        for (let k = 0; k < 12; k++) { const x = k * w / 12; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
        for (const lat of [-60, -30, 30, 60]) { const y = h / 2 - lat / 180 * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
        g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
      },
      jupiter: (g, w, h) => {   // (bands and the great red spot)
        const tints = ['#d9c3a0', '#b98d62', '#e8dcc4', '#a97a55', '#e2d2b4', '#c49a6c', '#ece2cc', '#b5865c', '#dcc8a6'];
        tints.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * h / tints.length, w, h / tints.length + 1); });
        g.fillStyle = '#b9583f'; g.beginPath(); g.ellipse(w * 0.3, h * 0.64, w * 0.045, h * 0.04, 0, 0, TAU); g.fill();
      },
    };
    const cratered = (base, dark, seed0) => (g, w, h) => {   // the Moon, Mercury, Mars: a plain ground with darker patches
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      let seed = seed0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 70; k++) { g.fillStyle = dark; g.globalAlpha = 0.15 + rnd() * 0.25; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 16, 3 + rnd() * 12, 0, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    };
    paintOf.moon = cratered('#b4b3ad', '#6f6e69', 5); paintOf.mercury = cratered('#a79c90', '#665c52', 7); paintOf.mars = cratered('#c46a3e', '#7a3a22', 9);
    const ballMat = new T.MeshStandardMaterial({ roughness: 0.7 });
    const s1 = new T.Group(); world.add(s1);   // (scene 1's things: hidden in scene 2)
    const ball = add(s1, new T.SphereGeometry(1, 64, 40), ballMat, 0, 0, 0, true, false);
    function setLook() {
      if (!looks[body.id]) looks[body.id] = kit.canvasTexture(512, 256, paintOf[body.id]);
      if (ballMat.map !== looks[body.id]) { ballMat.map = looks[body.id]; ballMat.needsUpdate = true; }
    }
    const shade = add(s1, new T.CircleGeometry(1, 48), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }), 0, TOP + 0.003, 0, false, false);
    shade.rotation.x = -Math.PI / 2;
    const pad = new T.Group(); s1.add(pad);   // (a small pad: a base and a short rail, upright to the surface; its size does not follow the scale)
    add(pad, box(0.12, 0.03, 0.16), mat(0x9aa3b5, { roughness: 0.5, metalness: 0.4 }), 0, 0, 0, false, false);
    add(pad, box(0.02, 0.02, 0.12), mat(0xd9584a, { roughness: 0.5 }), -0.03, 0.02, 0, false, false);
    // Newton's mountain (HILL radii high, to the scale) with a cannon on top, pointing level (+z)
    const hill = add(s1, new T.ConeGeometry(1, 1, 32), mat(0x8a7a66, { roughness: 0.9 }), 0, 0, 0, true, false);
    hill.rotation.z = Math.PI / 2;   // (its point outwards, −x)
    const gun = add(s1, cyl(0.022, 0.03, 0.14, 12), mat(0x3a3f4a, { roughness: 0.5, metalness: 0.5 }), 0, 0, 0, false, false);
    gun.rotation.x = Math.PI / 2;

    // ---------- the probes (up to six at once), arrows, paths, marks, dashed rings of the two speeds ----------
    const POOL = 6;
    const probes = Array.from({ length: POOL }, () => {
      const m = add(s1, new T.SphereGeometry(0.05, 20, 14), mat(0xe3c26b, { roughness: 0.4, metalness: 0.3 }).clone(),   // (each its own: several probes, several colours)
        0, 0, 0, true, false);
      const grip = add(s1, new T.SphereGeometry(0.35, 10, 8), new T.MeshBasicMaterial({ visible: false }), 0, 0, 0, false, false);
      m.userData.grip = grip.userData.grip = { kind: 'probe' };
      return { m, grip };
    });
    const piece = new T.Object3D();
    const arrowOf = (color, thick) => { const a = kit.arrow(color, thick); a.userData.least = thick * 6 * 1.5; s1.add(a); return a; };
    function setArrow(a, from, vec, on = true) {   // (shorter than one and a half heads, the whole arrow is made smaller, so its length still matches)
      const n = vec.length();
      a.visible = on && n > 1e-3;
      if (!a.visible) return;
      const least = a.userData.least || 0;
      if (n < least) { a.setLength(least); a.scale.setScalar(n / least); } else { a.setLength(n); a.scale.setScalar(1); }
      a.position.copy(from); a.aim(way.copy(vec).divideScalar(n));
    }
    const vArrows = Array.from({ length: POOL }, () => arrowOf(BLUE, 0.035)), fArrows = Array.from({ length: POOL }, () => arrowOf(GREEN, 0.03));
    const PATH_N = 6000, MARK_N = 900, tint = new T.Color();
    const path = new T.InstancedMesh(cyl(0.014, 0.014, 1, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }), PATH_N);
    path.count = 0; path.frustumCulled = false; path.renderOrder = 8; s1.add(path);
    const marks = new T.InstancedMesh(new T.SphereGeometry(0.032, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }), MARK_N);
    marks.count = 0; marks.frustumCulled = false; s1.add(marks);
    for (const one of [path, marks]) one.instanceColor = new T.InstancedBufferAttribute(new Float32Array(one.instanceMatrix.count * 3).fill(1), 3);   // (each probe its colour: made before the first drawing, so the material is built with it)
    const offBoard = (q) => Math.abs(q.x) > BX || Math.abs(q.z) > BZ;
    function setPaths(list) {   // list: [points of the scene, colour]
      let n = 0;
      const most = Math.min(2000, Math.floor(PATH_N / Math.max(1, list.length)));   // (an equal share for each probe, so that one going round and round leaves room for the rest)
      const thick = run.mode === 'hohmann' ? 2.5 : 1;   // (round the Sun the board is far smaller to the scale: a bolder line)
      for (const [pts, color] of list) {
        tint.set(color);
        for (let i = Math.max(1, pts.length - most); i < pts.length && n < PATH_N; i++) {
          const p = pts[i - 1], q = pts[i], long = q.distanceTo(p);
          if (long < 1e-5 || offBoard(p) || offBoard(q)) continue;   // (none of it beyond the board)
          piece.position.copy(q).add(p).multiplyScalar(0.5); piece.quaternion.setFromUnitVectors(UP, way.copy(q).sub(p).divideScalar(long)); piece.scale.set(thick, long, thick);
          piece.updateMatrix(); path.setMatrixAt(n, piece.matrix); path.setColorAt(n++, tint);
        }
      }
      path.count = n; path.instanceMatrix.needsUpdate = true; if (path.instanceColor) path.instanceColor.needsUpdate = true;
    }
    function setMarks(list) {   // list: [points of the scene, colour]
      let n = 0;
      const most = Math.floor(MARK_N / Math.max(1, list.length));
      piece.quaternion.identity(); piece.scale.set(1, 1, 1);
      for (const [pts, color] of list) {
        tint.set(color);
        for (const q of pts.slice(-most)) { if (n >= MARK_N || offBoard(q)) continue; piece.position.copy(q); piece.updateMatrix(); marks.setMatrixAt(n, piece.matrix); marks.setColorAt(n++, tint); }
      }
      marks.count = n; marks.instanceMatrix.needsUpdate = true; if (marks.instanceColor) marks.instanceColor.needsUpdate = true;
    }
    // the speed arrow's handle (a gold ring at its tip), and two rings round the pad: the speed of a circle, the escape speed
    const handle = add(s1, new T.TorusGeometry(0.11, 0.025, 8, 24), kit.glow(0xe3c26b), 0, 0, 0, false, false); handle.rotation.x = Math.PI / 2;
    const handleGrip = add(s1, new T.SphereGeometry(0.4, 10, 8), new T.MeshBasicMaterial({ visible: false }), 0, 0, 0, false, false);
    handle.userData.grip = handleGrip.userData.grip = { kind: 'speed' };
    const ringOf = (color) => { const m = add(s1, new T.TorusGeometry(1, 0.012, 6, 48, Math.PI / 2), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false }), 0, 0, 0, false, false); m.rotation.x = Math.PI / 2; return m; };
    const ringC = ringOf(0xffffff), ringE = ringOf(0xf0b25a);
    const halfOf = (color) => { const m = add(s1, new T.TorusGeometry(1, 0.012, 6, 96, Math.PI), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false }), 0, 0, 0, false, false); m.rotation.x = Math.PI / 2; return m; };
    const halfC = halfOf(0xffffff), halfE = halfOf(0xf0b25a);   // (from +x, inwards, round by level, +z, to −x, outwards)
    const circleOf = (color, opacity) => { const m = add(s1, new T.TorusGeometry(1, 0.012, 6, 160), new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }), 0, 0, 0, false, false); m.rotation.x = Math.PI / 2; return m; };
    const orbit1 = circleOf(0xffffff, 0.35), orbit2 = circleOf(0xf0b25a, 0.6);   // (the Hohmann transfer's first and last orbits; orbit1 also marks a launch height)
    const apo = add(s1, new T.TorusGeometry(0.1, 0.02, 8, 24), kit.glow(0xf0b25a), 0, 0, 0, false, false); apo.rotation.x = Math.PI / 2;
    // the Hohmann transfer's Sun (glowing, as M-04), the Earth and the planet gone to, the angle between them, the planet's velocity
    const haloTex = kit.canvasTexture(256, 256, (g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      grd.addColorStop(0, 'rgba(255,230,150,0.95)'); grd.addColorStop(0.25, 'rgba(255,200,90,0.55)'); grd.addColorStop(0.6, 'rgba(255,170,60,0.12)'); grd.addColorStop(1, 'rgba(255,160,60,0)');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
    });
    const sun = new T.Group(); s1.add(sun);
    add(sun, new T.SphereGeometry(1, 32, 20), new T.MeshBasicMaterial({ color: 0xffd36a }), 0, 0, 0, false, false);
    { const halo = new T.Sprite(new T.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); halo.scale.set(6, 6, 1); sun.add(halo); }
    paintOf.venus = (g, w, h) => {   // (pale cloud bands)
      ['#e8d7a8', '#dcc48c', '#efe2bc', '#d6bb82', '#e9dab0'].forEach((c, i, all) => { g.fillStyle = c; g.fillRect(0, i * h / all.length, w, h / all.length + 1); });
    };
    const lookOf = (id) => { if (!looks[id]) looks[id] = kit.canvasTexture(512, 256, paintOf[id]); return looks[id]; };
    const planetOf = () => add(s1, new T.SphereGeometry(PLANET_DRAW, 32, 20), new T.MeshStandardMaterial({ roughness: 0.7 }), 0, 0, 0, true, false);
    const homeP = planetOf(), goalP = planetOf();
    homeP.material.map = lookOf('earth');
    const tArrow = arrowOf(0xe58373, 0.03);
    const lineOf = (n, opacity) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); const m = new T.Line(g, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity, depthWrite: false })); m.frustumCulled = false; s1.add(m); return m; };
    const vee = lineOf(3, 0.45), arc = lineOf(49, 0.8);   // (from the Earth to the Sun to the planet; the arc of the angle between)
    function setLine(line, pts) { const a = line.geometry.attributes.position; pts.forEach((p, i) => a.setXYZ(i, p.x, p.y, p.z)); a.needsUpdate = true; line.geometry.setDrawRange(0, pts.length); }
    const labelOf = (lines = false, shift = 0) => { const at = new T.Vector3(); return { at, l: view.label(at, lines, shift) }; };
    const L = Object.fromEntries(['v', 'f', 'result', 'away', 'earth', 'orbit1', 'orbit2', 'apo', 'home', 'goal', 'tv', 'arc'].map((id) => [id, labelOf()]));
    L.list = labelOf(true, -0.01); L.ringC = labelOf(false, -0.08); L.ringE = labelOf(false, 0.08); L.speed = labelOf(false, -0.12);   // (the speed hangs below the handle; the rings' names at their upright ends, the slower one below)

    // ---------- the run (lengths in radii of the body, time in hours; x to the right, y towards the back of the board) ----------
    let body = BODY[ctx.values.body] || BODY.earth;
    const run = { t: 0, mode: 'one', shots: [], sc: 1, scTo: 1, rate: 0.25, every: 1 / 12, rMax: 5, away: null, again: null, plan: null, burns: [] };
    const one = () => run.shots[0];
    const solo = () => run.mode === 'one' || run.mode === 'hohmann';   // (one probe: its graphs, its values)
    const heightSet = () => (ctx.advanced && isLaunch(ctx.values) ? Math.max(0, Number(ctx.values.height) || 0) : 0);
    const hohSet = () => ctx.advanced && isHoh(ctx.values);
    const sunR = () => (run.plan && run.plan.tg.id === 'jupiter' ? 0.22 : SUN_DRAW);
    const yoOf = (sc) => TOP + (run.mode === 'hohmann' ? sunR() : sc) + 0.03;   // the height of the body's middle: the plane of the orbit (the Sun is drawn the same size at any scale)
    const midX = () => (run.mode === 'hohmann' ? (tall() ? 1.6 : HOH_X) : 0);   // (the middle of the orbits on the board; upright, the premise below leaves less room)
    const sceneAt = (x, y, out = new T.Vector3()) => out.set(x * run.sc + midX(), yoOf(run.sc), -y * run.sc);
    const drawnAt = (x, y, out = new T.Vector3()) => { if (run.mode === 'hohmann') return sceneAt(x, y, out); const r = Math.hypot(x, y), k = (r * run.sc + LIFT) / (r * run.sc); return out.set(x * run.sc * k, yoOf(run.sc), -y * run.sc * k); };   // (6 mm out)
    const perV = () => (run.mode === 'hohmann' ? 0.04 : PER_V * BODY.earth.ve / body.ve);   // (the arrow's length for 1 km/s; round the Sun 4 mm)
    // the speed set: the slider's rounded speed of a circle and escape speed stand for those speeds themselves (not
    // 7.900 and 11.200, which would fall short of the circle, or leave a little over to escape — the review, 2026-12-02)
    // (from a height r0: that height's speeds)
    const exact = (v, b = body, r0 = 1) => { const c = b.vc / Math.sqrt(r0), e = b.ve / Math.sqrt(r0); return v === roundTo(c, b) ? c : v === roundTo(e, b) ? e : v; };
    const speedSet = () => roundTo(Number(ctx.values.speed) || body.vc, body), dirSet = () => Math.round(Number(ctx.values.dir) || 0);
    const massSet = () => Number(ctx.values.mass) || 1000;
    const rateOf = (id) => SCALES[id].rate * body.tc / BODY.earth.tc;
    const ended = (sh) => sh.kind === 'landed' || sh.kind === 'gone';

    function newShot(r0, v, deg, color = GOLD, tag = '') {
      const u = v / body.kms, ang = deg * RAD;
      return { r0, v, deg, u, ang, color, tag, t: 0, turn: 0, s: [-r0, 0, -u * Math.sin(ang), -u * Math.cos(ang)], orbit: orbitOf(r0, u, ang, body.k),
        kind: 'ready', end: null, pts: [], dots: [], next: 0, maxR: r0, logged: false };
    }
    function scaleFor(o) {   // the largest drawing that keeps the whole orbit on the board (escaping: the middle one)
      if (o.open) return 'mid';
      const reach = reachOf(o);
      return ['near', 'mid', 'far'].find((id) => reach.x * SCALES[id].s <= EDGE_X && reach.y * SCALES[id].s <= EDGE_Z) || 'far';
    }
    function setScale(id) { run.scTo = SCALES[id].s; run.rate = rateOf(id); run.every = NICE_MIN.reduce((best, m) => (Math.abs(Math.log(m / 60 / (run.rate * 0.3))) < Math.abs(Math.log(best / 60 / (run.rate * 0.3))) ? m : best)) / 60; }
    const rMaxOf = (o) => (o.open ? 20 : NICE_R.find((x) => x >= o.ra * 1.1) || 100);
    function keepTraces() {   // (the run before is kept as "앞")
      if (!ctx.traces.d0.t.length) return;
      for (const q of ['d', 'v']) {
        const now = ctx.traces[`${q}0`], before = ctx.traces[`${q}1`];
        before.clear(); before.window = now.window; now.t.forEach((t, i) => before.add(t, now.v[i], now.gap[i])); before.began = now.began; now.clear();
      }
    }
    function toStart() {
      keepTraces();
      body = BODY[ctx.values.body] || BODY.earth; setLook();
      if (hohSet()) { toHohmann(); return; }
      Object.assign(run, { t: 0, mode: 'one', again: null, plan: null, burns: [] });
      const r0 = 1 + heightSet();
      run.shots = [newShot(r0, exact(speedSet(), body, r0), r0 > 1 ? dirSet() : Math.max(0, dirSet()))];
      setScale('near');   // (placing: drawn large, to see the pad)
      run.rMax = rMaxOf(one().orbit);
      stopSoon = false;   // (a run that came down at once must not stop the next one)
      setQuiet('_cannon', false); setQuiet('_burns', 0);
      setAway(false); ctx.seek(0); moved = true;
    }
    // the Hohmann transfer between planets (advanced; the user, 2026-12-03): the craft rides with the Earth (worked out from
    // the circle, not stepped) until the student pushes it (Δv₁, along its way — against it, to Venus); it then goes half
    // round an ellipse to the planet's orbit, and the run stops the moment it gets there, to tell whether the planet is there
    // too; a second push (Δv₂) then makes the planet's circle. Pushed at another moment, the second leaves an ellipse.
    const earthAt = (t) => { const w = run.plan.wE, a = Math.PI + w * t; return [Math.cos(a), Math.sin(a), -w * Math.sin(a), w * Math.cos(a)]; };
    const goalAngle = (t) => Math.PI + run.plan.phase0 + run.plan.wT * t;
    const goalAt = (t) => { const { r2, wT } = run.plan, a = goalAngle(t); return [r2 * Math.cos(a), r2 * Math.sin(a), -r2 * wT * Math.sin(a), r2 * wT * Math.cos(a)]; };
    const foldDeg = (rad) => { let d = (rad / RAD) % 360; if (d > 180) d -= 360; if (d <= -180) d += 360; return d; };
    const nearest = (list, x) => list.reduce((best, q) => (Math.abs(Math.log(q / x)) < Math.abs(Math.log(best / x)) ? q : best));
    const everyOf = (rate) => nearest(NICE_DAY, rate * 0.3);   // (days between the marks)
    function toHohmann() {
      body = SUN;
      const tg = TARGETS[ctx.values.target] || TARGETS.mars, r1 = 1, r2 = tg.a, a = (r1 + r2) / 2;
      const wE = Math.sqrt(SUN.k), wT = Math.sqrt(SUN.k / r2 ** 3), vE = wE * SUN.kms, vT = Math.sqrt(SUN.k / r2) * SUN.kms;
      const half = Math.PI * Math.sqrt(a ** 3 / SUN.k), need = Math.PI - wT * half;   // (the planet ahead of the Earth by need at the push)
      const phase0 = need + Math.PI / 2 * Math.sign(wE - wT);   // (a quarter turn from the moment: the angle closes in on it)
      run.plan = { tg, r1, r2, wE, wT, vE, vT, half, need, phase0, dv1: vE * (Math.sqrt(2 * r2 / (r1 + r2)) - 1), dv2: vT * (1 - Math.sqrt(2 * r1 / (r1 + r2))),
        rateGo: nearest(NICE_RATE, half / 20), wait: Math.PI / 2 / Math.abs(wE - wT) };   // (km/s, days)
      goalP.material.map = lookOf(tg.id); goalP.material.needsUpdate = true;
      Object.assign(run, { t: 0, mode: 'hohmann', again: null, burns: [], arrive: null, judge: null, judgedNow: false });
      const sh = newShot(1, vE, 0, GOLD);
      sh.kind = 'ride'; sh.pts = []; sh.dots = [];
      run.shots = [sh];
      run.scTo = (EDGE_Z - 0.1) / (Math.max(1, r2) * 1.06) * (tall() ? 0.85 : 1); run.rate = WAIT_RATE; run.every = everyOf(WAIT_RATE);
      run.rMax = 5;
      for (const w of ['', 'E', 'T']) for (const q of ['hd', 'hv']) { ctx.traces[q + w].clear(); ctx.traces[q + w].window = run.plan.wait + 2 * half; }
      record(sh);
      stopSoon = false;
      setQuiet('_cannon', false); setQuiet('_burns', 0);
      setAway(false); ctx.seek(0); moved = true;
    }
    function burn() {   // a push along the way the craft goes (to Venus: against it)
      if (run.mode !== 'hohmann' || run.burns.length >= 2) return;
      const sh = one(), first = !run.burns.length;
      if (ended(sh) || sh.kind === 'escape') return;
      if (first) sh.s = earthAt(sh.t);
      record(sh);   // (the moment before, and after: a step up or down on the graph)
      const dv = (first ? run.plan.dv1 : run.plan.dv2) / body.kms, [x, y, vx, vy] = sh.s, v = Math.hypot(vx, vy), k = (v + dv) / v;
      sh.s = [x, y, vx * k, vy * k];
      sh.orbit = orbitAt(sh.s, body.k);
      sh.kind = sh.orbit.open ? 'escape' : 'orbit';
      sh.turn = 0;
      run.burns.push({ t: sh.t, x, y });
      if (first) {
        run.arrive = sh.t + run.plan.half;
        run.rate = run.plan.rateGo; run.every = everyOf(run.rate);
        sh.pts = [[x, y]]; sh.dots = [[x, y]]; sh.next = sh.t + run.every;
      }
      record(sh);
      setQuiet('_burns', run.burns.length);
      moved = true;
    }
    function judge(sh) {   // at the planet's orbit: how far round the planet is from the craft (+: ahead of it)
      const d = foldDeg(goalAngle(sh.t) - Math.atan2(sh.s[1], sh.s[0]));
      run.judge = { d, met: Math.abs(d) < MEET };
      run.judgedNow = true;
    }
    function toWindow() {   // on to the next moment to set off: the planet ahead of the Earth by the angle needed (just past it: back to it)
      if (run.mode !== 'hohmann' || run.burns.length) return;
      ctx.setPlaying(false);
      const p = run.plan, rel = p.wT - p.wE, S = TAU / Math.abs(rel);
      let d = (p.need - (p.phase0 + rel * run.t)) / rel;
      d = ((d % S) + S) % S;
      if (S - d < MEET * RAD / Math.abs(rel)) d -= S;
      const to = Math.max(0, run.t + d), sh = one();
      if (to < run.t) for (const w of ['', 'E', 'T']) for (const q of ['hd', 'hv']) { const tr = ctx.traces[q + w]; while (tr.t.length && tr.t[tr.t.length - 1] > to) { tr.t.pop(); tr.v.pop(); tr.gap.pop(); } tr.stamp++; }
      run.t = to; sh.t = to; sh.s = earthAt(to);
      record(sh, true);
      ctx.seek(run.t); moved = true;
    }
    // what becomes of it, settled at the launch: escape (E ≥ 0), a circle (level at the speed of a circle exactly), round and
    // round (its nearest point not below the surface), or down again (anything else; also as fast as to escape, but shot
    // down from a height so that its way meets the surface)
    const nearOf = (sh) => { const { E, L } = sh.orbit, k = body.k; return L * L / (k + Math.sqrt(Math.max(0, k * k + 2 * E * L * L))); };   // (the nearest point of any orbit, open ones too: from E and L)
    function classify(sh) {
      const o = sh.orbit;
      if (o.open) return sh.ang < 0 && nearOf(sh) < 1 - 1e-6 ? 'fall' : 'escape';
      if (sh.ang === 0 && Math.abs(sh.u * body.kms - body.vc / Math.sqrt(sh.r0)) < 1e-9) return 'circle';
      return o.rp >= 1 - 1e-6 ? 'orbit' : 'fall';
    }
    function launch() {
      for (const sh of run.shots) {
        sh.kind = classify(sh); sh.pts = [[-sh.r0, 0]]; sh.dots = [[-sh.r0, 0]]; sh.next = run.every;
        if (sh.kind === 'fall' && sh.r0 === 1 && sh.ang <= 0) land(sh, 0);   // (level and slower than a circle, from the surface: below it at once)
      }
      if (run.mode === 'one') {
        const sh = one(), o = sh.orbit;
        setScale(scaleFor(o)); sh.next = run.every;
        run.rMax = rMaxOf(o);
        const win = o.open ? 12 * body.tc / BODY.earth.tc : Math.max(0.5, o.period * 1.05);
        for (const q of ['d0', 'v0']) { ctx.traces[q].clear(); ctx.traces[q].window = win; }
        record(sh);
      }
    }
    function land(sh, angle) { sh.kind = 'landed'; sh.end = { km: angle * body.rKm }; }   // (on the ground again, angle (rad) round the surface from where it was launched)
    const acc = (x, y) => { const r2 = x * x + y * y, k = -body.k / (r2 * Math.sqrt(r2)); return [k * x, k * y]; };
    function rk4(s, h) {
      const f = (q) => { const a = acc(q[0], q[1]); return [q[2], q[3], a[0], a[1]]; };
      const k1 = f(s), k2 = f(s.map((v, i) => v + h / 2 * k1[i])), k3 = f(s.map((v, i) => v + h / 2 * k2[i])), k4 = f(s.map((v, i) => v + h * k3[i]));
      return s.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    }
    const stepOf = (r) => 0.002 * TAU * r ** 1.5 / Math.sqrt(body.k);   // (a five-hundredth of the turn of a circle this far out)
    const onBoard = (x, y, sc) => Math.abs(x * sc + midX()) <= EDGE_X && Math.abs(y * sc) <= EDGE_Z;
    function stepOnce(sh, h) {   // one step of a probe; true when it has come down
      const s0 = sh.s, inward = (s) => s[0] * s[2] + s[1] * s[3] < 0;
      sh.s = rk4(s0, h);
      // (a way that only just dips below the surface, its nearest point within this step: the step is ended there, so that it is not missed)
      const dips = sh.kind === 'fall' && inward(s0) && !inward(sh.s);
      if (dips) { let lo = 0; for (let n = 0; n < 40; n++) { const mid = (lo + h) / 2; if (inward(rk4(s0, mid))) lo = mid; else h = mid; } sh.s = rk4(s0, h); }
      sh.t += h;
      const [x, y] = sh.s, r = Math.hypot(x, y);
      sh.turn += Math.atan2(s0[0] * y - s0[1] * x, s0[0] * x + s0[1] * y);   // (the angle gone round the body's middle)
      sh.maxR = Math.max(sh.maxR, r);
      if (dips || (sh.kind === 'fall' && r < 1 && inward(sh.s))) {   // through the surface during the step: back to where it crossed
        const r0 = Math.hypot(s0[0], s0[1]), k = r < 1 ? (r0 - 1) / (r0 - r) : 1;
        const [x1, y1] = sh.s;
        sh.s = s0.map((v, i) => v + (sh.s[i] - v) * k); sh.t -= h * (1 - k);
        const [cx, cy] = sh.s;
        sh.turn -= Math.atan2(cx * y1 - cy * x1, cx * x1 + cy * y1);
        land(sh, Math.abs(sh.turn));
        return true;
      }
      return false;
    }
    function follow(sh, to, single) {   // a probe up to the time to
      if (sh.kind === 'ride') { sh.t = to; sh.s = earthAt(to); return; }   // (the craft with the Earth, before the first push)
      const stop = run.mode === 'hohmann' && run.burns.length === 1 && !run.judge ? run.arrive : Infinity;   // (the transfer: halted the moment it reaches the planet's orbit)
      to = Math.min(to, stop);
      while (sh.t < to - 1e-12 && !ended(sh)) {
        const h = Math.min(to - sh.t, stepOf(Math.hypot(sh.s[0], sh.s[1])), Math.max(1e-9, sh.next - sh.t));
        if (stepOnce(sh, h)) break;
        const [x, y] = sh.s, last = sh.pts[sh.pts.length - 1];
        if (sh.t >= sh.next - 1e-9) { sh.dots.push([x, y]); sh.next += run.every; }
        if (Math.hypot(x - last[0], y - last[1]) * run.scTo > 0.04) sh.pts.push([x, y]);   // (a point every 4 mm of the drawing)
        if (!onBoard(x, y, run.scTo)) {
          if (sh.kind === 'escape') { sh.kind = 'gone'; sh.end = { r: Math.hypot(x, y) }; break; }
          if (single && !run.away) setAway(true);
        } else if (single && run.away) setAway(false);
      }
      if (sh.t >= stop - 1e-9) judge(sh);
      if (sh.pts.length > 4000) sh.pts.splice(0, sh.pts.length - 4000);   // (a probe going round and round: the newest turns only)
      if (sh.dots.length > 600) sh.dots.splice(0, sh.dots.length - 600);
      log(sh);
    }
    function advance(dt) {
      run.t += dt * run.rate;
      for (const sh of run.shots) follow(sh, run.t, solo());
      if (run.judgedNow) { run.judgedNow = false; run.t = one().t; stopSoon = true; }   // (at the planet's orbit: the clock stops there)
      if (run.shots.every(ended)) { run.t = Math.max(...run.shots.map((sh) => sh.t)); stopSoon = true; }
      if (solo()) record(one());
      ctx.seek(run.t); moved = true;
    }
    function record(sh, gap = false) {   // the graphs against time (one probe only)
      const [x, y, vx, vy] = sh.s;
      if (run.mode === 'hohmann') {   // (AU and km/s; the Earth and the planet: their circles)
        const tr = ctx.traces, p = run.plan;
        tr.hd.add(sh.t, Math.hypot(x, y), gap); tr.hdE.add(sh.t, 1, gap); tr.hdT.add(sh.t, p.r2, gap);
        tr.hv.add(sh.t, Math.hypot(vx, vy) * body.kms, gap); tr.hvE.add(sh.t, p.vE, gap); tr.hvT.add(sh.t, p.vT, gap);
        return;
      }
      ctx.traces.d0.add(sh.t, Math.hypot(x, y) * body.rKm); ctx.traces.v0.add(sh.t, Math.hypot(vx, vy) * body.kms);
    }
    // off the board, coming back: when it will be back (worked out ahead, on a copy), and "skip" to that moment
    function setAway(on) {
      const sh = one();
      if (on && sh) {
        const save = { s: sh.s, t: sh.t, turn: sh.turn, maxR: sh.maxR, kind: sh.kind, end: sh.end };
        let n = 0;
        while (n++ < 200000 && !ended(sh) && !onBoard(sh.s[0], sh.s[1], run.scTo)) stepOnce(sh, Math.min(0.5, stepOf(Math.hypot(sh.s[0], sh.s[1]))));
        run.away = { back: sh.t, from: [save.s[0], save.s[1]] };
        Object.assign(sh, save);
      } else run.away = null;
      setQuiet('_away', !!run.away);
    }
    function skip() {
      if (!run.away) return;
      run.t = run.away.back;
      follow(one(), run.t, true); record(one());
      setAway(false); ctx.seek(run.t); moved = true;
    }
    // what the record table keeps: a probe down again, once round, or off the board
    const addOnce = (table, row) => { if (!table.rows.some((r) => r.join('|') === row.join('|'))) table.add(row); };
    const energyOf = (sh) => massSet() * sh.orbit.E * (body.rKm * 1e3 / 3600) ** 2;   // (J: the model's radii²/hour² per mass)
    function shortResult(sh) {
      if (sh.kind === 'landed') return sh.t < 1e-9 ? '곧바로 닿음' : `떨어짐 (${comma(sh.end.km)} km)`;
      return sh.kind === 'gone' ? '탈출' : sh.kind === 'escape' ? '탈출하는 중' : sh.kind === 'circle' ? '원 궤도' : sh.kind === 'orbit' ? '타원 궤도' : '떨어지는 중';
    }
    function log(sh) {
      if (sh.logged || run.mode === 'hohmann') return;
      const round = (sh.kind === 'circle' || sh.kind === 'orbit') && Math.abs(sh.turn) >= TAU - 1e-9;
      if (!ended(sh) && !round) return;
      sh.logged = true;
      const far = sh.kind === 'gone' ? '—' : comma((sh.kind === 'landed' ? sh.maxR : sh.orbit.ra) * body.rKm);
      const time = sh.kind === 'gone' ? '—' : fix(sh.kind === 'landed' ? sh.t : sh.orbit.period, 2);
      addOnce(ctx.tables.table, [body.name, comma((sh.r0 - 1) * body.rKm), fix(sh.v, body.digits + (sh.v === roundTo(sh.v, body) ? 0 : 1)), minus(String(sh.deg)), comma(massSet()),
        sci(energyOf(sh)), shortResult(sh), far, time]);
    }
    // the inquiry's several probes at once (from the surface, or from the top of Newton's mountain)
    function startMany(mode, list) {
      ctx.setPlaying(false); keepTraces();
      body = BODY[ctx.values.body] || BODY.earth; setLook();
      Object.assign(run, { t: 0, mode, again: () => startMany(mode, list) });
      run.shots = list.map(([r0, v, deg, color, tag]) => newShot(r0, v, deg, color, tag));
      setScale('near'); setAway(false); stopSoon = false;
      setQuiet('_cannon', mode === 'cannon');
      for (const q of ['d0', 'v0']) ctx.traces[q].clear();
      launch(); ctx.seek(0); moved = true;
      ctx.setPlaying(true);
    }
    const speedName = (v) => `${fix(v, body.digits)} km/s`;
    function many(id) {
      const b = BODY[ctx.values.body] || BODY.earth, r = (v) => roundTo(v, b);
      const nm = (v) => `${fix(v, b.digits)} km/s`;
      if (id === 'five') {   // (figure I-31: the speed of a circle, two ellipses, the escape speed, faster)
        const vs = [b.vc, r(b.vc * 1.14), r(b.vc * 1.266), b.ve, r(b.vc * 1.645)], colors = ['#ffffff', '#9fd0ff', '#8fe0b0', '#f0b25a', '#ff8a7a'];
        startMany('five', vs.map((v, i) => [1, v, 0, colors[i], nm(v)]));
      } else if (id === 'dirs') {   // (escaping or not is settled by the speed, not the direction — the review: 9.5 km/s on the Earth)
        const v1 = r(b.ve * 0.85);
        startMany('dirs', [v1, b.ve].flatMap((v, i) => [0, 45, 90].map((deg) => [1, v, deg, i ? '#f0b25a' : '#9fd0ff', `${nm(v)} · ${deg}°`])));
      } else {   // Newton's cannon (figure I-24): level from the mountain's top, faster and faster, the last at that height's speed of a circle
        const r0 = 1 + HILL, vh = b.vc / Math.sqrt(r0);
        const vs = [r(vh * 0.55), r(vh * 0.8), r(vh * 0.9), r(vh * 0.95), vh], colors = ['#ff8a7a', '#f0b25a', '#e3c26b', '#8fe0b0', '#ffffff'];
        startMany('cannon', vs.map((v, i) => [r0, v, 0, colors[i], i === 4 ? `${fix(v, b.digits + 1)} km/s (이 높이의 원 궤도 속력)` : nm(v)]));
      }
    }

    // ---------- drawing ----------
    const at = new T.Vector3(), vec = new T.Vector3(), tmp = new T.Vector3();
    function resultText(sh) {
      const k = sh.kind;
      if (k === 'ready') return '';
      if (k === 'landed' && sh.t < 1e-9) return '곧바로 지표면에 닿음 (수평으로 쏘면 원 궤도 속력보다 빨라야 함)';
      if (k === 'landed') return sh.end.km < 1 ? `떨어짐 — 발사한 곳${sh.r0 > 1 ? ' 바로 아래' : '으로 되돌아옴'}` : `떨어짐 — 발사한 곳${sh.r0 > 1 ? ' 바로 아래' : ''}에서 지표면을 따라 ${comma(sh.end.km)} km`;
      if (k === 'fall') return '떨어지는 중';
      if (k === 'circle') return '원 궤도';
      if (k === 'orbit') return `타원 궤도 (${body.name} 둘레를 돎)`;
      return k === 'gone' ? `탈출 — 모형판 밖으로 (${body.name} 중심에서 ${comma(sh.end.r * body.rKm)} km)` : '탈출하는 중';
    }
    function hohText(sh) {   // (the Hohmann transfer)
      const p = run.plan, nm = p.tg.name, push = p.dv1 < 0 ? '감속' : '가속', n = run.burns.length, j = run.judge;
      const away = j ? `${nm}은 ${fix(Math.abs(j.d), 1)}° ${j.d > 0 ? '앞' : '뒤'}에 있음` : '';
      if (sh.kind === 'escape' || sh.kind === 'gone') return '태양을 벗어나는 궤도';
      if (!n) return `지구 궤도 — 발사 시기에 우주선을 누르면 1차 ${push}`;
      if (n === 1) {
        if (!j) return `옮겨 가는 궤도 (타원) — ${nm} 궤도에 닿으면 멈춤`;
        const at = j.met ? `${nm}과 만남 (${fix(Math.abs(j.d), 1)}° 차이)` : `${nm} 궤도에 닿았지만 ${away}`;
        return sh.t > run.arrive + 1 ? `${at} · 2차 ${push} 없이 타원을 계속 돎` : `${at} — 우주선을 누르면 2차 ${push}`;
      }
      const e = sh.orbit.e;
      if (e >= 0.05) return `타원 궤도 — ${nm} 궤도에 닿은 곳이 아닌 곳에서 ${push}해 원이 되지 않음`;
      if (e >= 0.005) return `${nm} 궤도에 거의 들어감 (조금 찌그러진 타원)`;
      return !j ? `${nm} 궤도 (원)에 들어감` : j.met ? `${nm}에 도착 — ${nm}과 같은 궤도를 나란히 돎` : `${nm} 궤도 (원)에 들어갔지만 ${away}`;
    }
    function shapeOf(sh) {   // the name of the orbit (advanced)
      const o = sh.orbit;
      if (Math.abs(o.L) < 1e-9 * Math.sqrt(body.k)) return '연직 방향의 직선';
      const down = sh.kind === 'fall' || sh.kind === 'landed';
      if (o.open) return `${o.E === 0 ? '포물선 (역학적 에너지 = 0)' : '쌍곡선 (역학적 에너지 > 0)'}${down ? '<br>탈출 속도 이상이지만 지표면에 먼저 닿음' : ''}`;
      if (o.e < 1e-6) return '원';
      return down ? '타원 (지표면에 닿기 전까지의 일부)' : '타원';
    }
    function groupText() {   // "같은 속력, 다른 방향": once the escaping ones are off the board and the falling ones down
      if (run.mode !== 'dirs' || !run.shots.every((sh) => ended(sh) || sh.kind === 'orbit' || sh.kind === 'circle')) return '';
      const say3 = (list) => (list.every((sh) => sh.kind === 'gone') ? '셋 다 탈출' : list.some((sh) => sh.kind === 'gone') ? '탈출한 것도 있음' : '셋 다 탈출하지 못함');
      return `${speedName(run.shots[0].v)}: ${say3(run.shots.slice(0, 3))} · ${speedName(run.shots[3].v)}: ${say3(run.shots.slice(3))}`;
    }
    function fillChart() {   // the energy bars (one probe only); the range kept for the run, so the bars do not jump
      const chart = ctx.charts.energy;
      if (!solo() || run.mode === 'hohmann') { chart.clear(); return; }
      const sh = one(), m = massSet(), [x, y, vx, vy] = sh.s, unit = (body.rKm * 1e3 / 3600) ** 2 * m / 1e9;   // (GJ for one radius²/hour² per mass)
      const U = -body.k / Math.hypot(x, y) * unit, K = (vx * vx + vy * vy) / 2 * unit, E = sh.orbit.E * unit;
      const U0 = body.k / sh.r0 * unit, K0 = sh.u * sh.u / 2 * unit;
      chart.range = Math.max(U0, K0) / 1.08 + 1e-9;
      chart.set(0, [U, K, E]);
    }
    function draw() {
      const on = ctx.values, sc = run.sc, yo = yoOf(sc), single = solo(), placing = run.mode === 'one' && one().kind === 'ready', cannon = run.mode === 'cannon', hoh = run.mode === 'hohmann';
      ball.visible = shade.visible = !hoh; sun.visible = hoh;
      const outward = (q, to, gap = 0.4) => { const cx = midX(), r = Math.max(0.2, Math.hypot(q.x - cx, q.z)); return to.set(cx + (q.x - cx) * (1 + gap / r), q.y, q.z * (1 + gap / r)); };   // (a name just outside a thing, away from the Sun)
      ball.scale.setScalar(sc); ball.position.set(0, yo, 0); shade.scale.setScalar(sc * 0.95); sun.position.set(midX(), yo, 0); sun.scale.setScalar(sunR());
      const r0 = one().r0, high = run.mode === 'one' && r0 > 1 + 1e-9, padAt = sceneAt(-r0, 0);   // (the launch point: on the pad, or up at a height)
      pad.visible = !cannon && !hoh && !high; pad.position.copy(sceneAt(-1, 0)).add(tmp.set(-0.015, 0, 0)); pad.rotation.z = Math.PI / 2;
      // the circles: a launch height (faint); the Hohmann transfer's orbits of the Earth and of the planet gone to
      orbit1.visible = hoh || high; orbit2.visible = hoh;
      orbit1.material.color.set(hoh ? 0x7fa6e6 : 0xffffff); orbit1.material.opacity = hoh ? 0.6 : 0.35;
      if (hoh) orbit2.material.color.set(run.plan.tg.color);
      for (const [ring, r] of [[orbit1, hoh ? 1 : r0], [orbit2, hoh ? run.plan.r2 : 1]]) { ring.position.set(midX(), yo, 0); ring.scale.set(r * sc, r * sc, 1); }
      L.orbit1.l.show(false); L.orbit2.l.show(false);
      // the Earth and the planet; while waiting, the angle between them seen from the Sun
      homeP.visible = goalP.visible = hoh; L.home.l.show(hoh); L.goal.l.show(hoh);
      const wait = hoh && !run.burns.length;
      vee.visible = arc.visible = wait; L.arc.l.show(wait);
      if (hoh) {
        const p = run.plan, e = earthAt(run.t), g = goalAt(run.t);
        sceneAt(e[0], e[1], homeP.position); sceneAt(g[0], g[1], goalP.position);
        homeP.scale.setScalar(1); goalP.scale.setScalar(p.tg.id === 'jupiter' ? 1.3 : 1);
        outward(homeP.position, L.home.at); L.home.l.write('지구');
        outward(goalP.position, L.goal.at); L.goal.l.write(p.tg.name);
        if (wait) {
          const aE = Math.atan2(e[1], e[0]), d = foldDeg(goalAngle(run.t) - aE), ra = Math.sqrt(p.r2), pts = [];
          setLine(vee, [homeP.position, sceneAt(0, 0), goalP.position]);
          for (let k = 0; k <= 48; k++) { const a = aE + d * RAD * k / 48; pts.push(sceneAt(ra * Math.cos(a), ra * Math.sin(a))); }
          setLine(arc, pts);
          const am = aE + d * RAD / 2; const out = tall() ? 0.6 : 1.25; sceneAt(ra * out * Math.cos(am), ra * out * Math.sin(am), L.arc.at);   // (upright: inside the arc, clear of the menu button at the screen's edge)
          L.arc.l.write(`지금 각 ${Math.round(Math.abs(d))}°`);
        }
        const tv = !!on.velocity; setArrow(tArrow, goalP.position, vec.set(g[2] * body.kms * perV(), 0, -g[3] * body.kms * perV()), tv);
        L.tv.l.show(tv); if (tv) { L.tv.at.copy(goalP.position).add(vec).add(tmp.copy(vec).normalize().multiplyScalar(0.3)); L.tv.l.write(`${p.tg.name}의 속도`); }
      } else { setArrow(tArrow, at, vec, false); L.tv.l.show(false); }
      // where the transfer reaches the planet's orbit (across from the push)
      const showApo = hoh && run.burns.length === 1;
      apo.visible = showApo; L.apo.l.show(showApo && !run.judge);   // (its name gone once there: the planet's name is there)
      if (showApo) { const b = run.burns[0], k = -run.plan.r2 / Math.hypot(b.x, b.y); sceneAt(b.x * k, b.y * k, apo.position); outward(apo.position, L.apo.at, -0.55); L.apo.l.write('만나는 곳'); }   // (its name inside the orbit: the planet's is outside)
      hill.visible = gun.visible = cannon;
      if (cannon) {
        hill.scale.set(0.16 * sc, (HILL + 0.03) * sc, 0.16 * sc); sceneAt(-(1 + HILL / 2 - 0.015), 0, hill.position);
        sceneAt(-(1 + HILL), 0, gun.position); gun.position.x -= 0.03; gun.position.z += 0.04;
      }
      const flying = run.shots.map((sh) => { const [x, y] = sh.s; return !ended(sh) && onBoard(x, y, sc); });
      // the probes, their velocities and pulls
      probes.forEach(({ m, grip }, i) => {
        const sh = run.shots[i], va = vArrows[i], fa = fArrows[i];
        const showIt = !!sh && (flying[i] || sh.kind === 'landed' || (single && sh.kind === 'ready'));
        m.visible = grip.visible = showIt;
        if (!sh) { setArrow(va, at, vec, false); setArrow(fa, at, vec, false); return; }
        const [x, y, vx, vy] = sh.s, r = Math.hypot(x, y);
        drawnAt(x, y, at);
        if (hoh) {   // (the craft on a planet: lifted above it, its place on the board kept true)
          const near = Math.min(at.distanceTo(homeP.position), at.distanceTo(goalP.position));
          at.y += Math.max(0, 1 - near / 0.3) * (PLANET_DRAW * goalP.scale.x + 0.06);
        }
        m.position.copy(at); grip.position.copy(at); m.scale.setScalar(hoh ? 1.8 : 1); m.material.color.set(single ? GOLD : sh.color);
        vec.set(vx * body.kms * perV(), 0, -vy * body.kms * perV());
        setArrow(va, placing ? padAt : at, vec, placing || (!!on.velocity && flying[i]));
        // gravity: the arrow at the surface is one radius long, shorter as 1/r² (at least 2.7 cm, faint)
        const long = (hoh ? 0.45 : 1) * sc / (r * r), short = long < LEAST, inward = tmp.set(-x, 0, y).normalize().clone();
        setArrow(fa, at, inward.clone().multiplyScalar(short ? LEAST : long), !!on.force && flying[i]);
        fa.material.opacity = short ? 0.4 : 1;
        if (i === 0) {
          L.v.l.show(va.visible && !placing && single); if (va.visible && !placing) { L.v.at.copy(at).add(vec).add(tmp.copy(vec).normalize().multiplyScalar(0.3)); L.v.l.write(hoh ? '우주선의 속도' : '속도'); }
          L.f.l.show(fa.visible && single); if (fa.visible) { L.f.at.copy(at).addScaledVector(inward, (short ? LEAST : long) * 0.55); L.f.l.write(`${body.name}의 중력`); }
        }
      });
      handle.visible = handleGrip.visible = placing;
      if (placing) { vec.set(0, 0, 0); const sh = one(); vec.set(-sh.u * Math.sin(sh.ang) * body.kms * perV(), 0, sh.u * Math.cos(sh.ang) * body.kms * perV()); handle.position.copy(padAt).add(vec); handleGrip.position.copy(handle.position); }
      // the two rings round the launch point (placing only), their speeds written at their upright ends: a quarter from the
      // surface (level to straight up), a half from a height (straight down as well); the speeds of that height
      const vcH = body.vc / Math.sqrt(r0), veH = body.ve / Math.sqrt(r0), here = high ? ' (이 높이)' : '';
      for (const [quarter, half, v, tag, text] of [[ringC, halfC, vcH, L.ringC, `원 궤도 속력${here} ${fix(vcH, body.digits)} km/s`], [ringE, halfE, veH, L.ringE, `탈출 속도${here} ${fix(veH, body.digits)} km/s`]]) {
        quarter.visible = placing && !high; half.visible = placing && high; tag.l.show(placing);
        if (!placing) continue;
        const ring = high ? half : quarter;
        ring.position.copy(padAt); ring.scale.set(v * perV(), v * perV(), 1);
        if (!high) ring.rotation.set(Math.PI / 2, 0, Math.PI / 2);   // (the quarter: from level, +z, round to straight up, −x)
        tag.at.copy(padAt).add(tmp.set(-v * perV(), 0, 0)); tag.l.write(text);   // (at the upright end, clear of the arrow)
      }
      L.speed.l.show(placing);
      if (placing) {
        const v = exact(speedSet(), body, r0), name = v === vcH ? ' (원 궤도 속력)' : v === veH ? ' (탈출 속도)' : '';
        if (tall()) L.speed.at.copy(padAt).add(tmp.set(-body.ve * perV() - 2.2, 0, 0));   // (upright: above the rings' names, the level way pointing to the screen's edge)
        else L.speed.at.copy(handle.position).add(tmp.set(0, 0, 0.25));
        L.speed.l.write(`발사 속력 ${fix(v, body.digits)} km/s${name} · 방향 ${one().ang ? `${Math.round(one().ang / RAD)}°` : '수평'}`);
      }
      // the paths and the marks at equal times
      const showPath = !!on.path && !placing;
      setPaths(showPath ? run.shots.map((sh, i) => [[...sh.pts.map(([px, py]) => drawnAt(px, py)), ...(flying[i] ? [drawnAt(sh.s[0], sh.s[1])] : [])], single ? GOLD : sh.color]) : []);
      setMarks(on.marks && !placing ? run.shots.map((sh) => [sh.dots.map(([px, py]) => drawnAt(px, py)), single ? '#ffffff' : sh.color]) : []);
      // the result, and where it went off the board
      const text = hoh ? hohText(one()) : single ? resultText(one()) : groupText();
      L.result.l.show(!!text && !on.numbers && single); if (text) { if (hoh) L.result.at.set(-5, yo, 0); else L.result.at.set(0, yo, -(sc + 0.6)); L.result.l.write(text); }
      L.away.l.show(!!run.away);
      if (run.away) {
        const [fx, fy] = run.away.from;
        sceneAt(fx, fy, L.away.at); L.away.at.x = Math.max(-EDGE_X + 1.2, Math.min(EDGE_X - 1.2, L.away.at.x)); L.away.at.z = Math.max(-EDGE_Z + 0.3, Math.min(EDGE_Z - 0.3, L.away.at.z));
        L.away.l.write(`모형판 밖 — 약 ${fix(run.away.back - run.t, run.mode === 'hohmann' ? 0 : 1)}${run.mode === 'hohmann' ? '일' : '시간'} 뒤 돌아옴`);
      }
      L.earth.l.show(true); if (hoh) L.earth.at.set(midX() + (tall() ? 0.15 : sunR() + 0.2), yo, tall() ? -(sunR() + 0.55) : sunR() + 0.2);   // (upright: to the right of the Sun, the angle being on its left)
      else L.earth.at.set(sc * 0.75, yo, sc * 0.75); L.earth.l.write(body.name);
      // the values (several probes: always, as the key to their colours)
      L.list.l.show(!!on.numbers || !single);
      if (on.numbers || !single) {
        let lines;
        const gap = hoh ? `${run.every}일` : run.every >= 1 ? `${fix(run.every, 1).replace('.0', '')}시간` : `${Math.round(run.every * 60)}분`;
        if (hoh) {
          const sh = one(), [x, y, vx, vy] = sh.s, p = run.plan, nm = p.tg.name, down = p.dv1 < 0;
          const veE = Number(BODY.earth.ve.toFixed(1)), dv = Number(Math.abs(p.dv1).toFixed(2)),   // (as written: the root worked from the numbers shown)
             d = foldDeg(goalAngle(run.t) - Math.atan2(earthAt(run.t)[1], earthAt(run.t)[0]));
          const side = (deg) => `${Math.round(Math.abs(deg))}° ${deg >= 0 ? '앞' : '뒤'}`;
          lines = [`지구 궤도 1.00 AU · ${nm} 궤도 ${fix(p.r2, 2)} AU (태양에서)`,
            `태양에 대한 공전 속력: 지구 ${fix(p.vE, 1)} km/s · ${nm} ${fix(p.vT, 1)} km/s`,
            down ? `1차 감속 ${fix(-p.dv1, 2)} km/s · 2차 감속 ${fix(-p.dv2, 2)} km/s (진행 반대 방향으로 분사)`
              : `1차 가속 Δv₁ = ${fix(p.dv1, 2)} km/s · 2차 가속 Δv₂ = ${fix(p.dv2, 2)} km/s`,
            `옮겨 가는 시간 (타원의 반 바퀴) ${Math.round(p.half)}일`,
            run.burns.length ? `우주선: 태양까지 ${fix(Math.hypot(x, y), 2)} AU · 속력 ${fix(Math.hypot(vx, vy) * body.kms, 1)} km/s`
              : `출발할 때 필요한 각: ${nm}이 ${side(p.need / RAD)} · 지금 ${side(d)}`,
            `지표면에서 바로 간다면 √(${fix(veE, 1)}² + ${fix(dv, 2)}²) = ${fix(Math.sqrt(veE * veE + dv * dv), 1)} km/s`,
            `(지구에 대한 속력. 에너지를 더하므로 ${fix(veE, 1)} + ${fix(dv, 2)}가 아님)`,
            `지구 궤도에서 태양을 벗어나는 속력 √2 × ${fix(p.vE, 1)} = ${fix(Math.SQRT2 * p.vE, 1)} km/s`,
            ...(run.burns.length === 2 ? [`2차 ${down ? '감속' : '가속'}: 1차 ${down ? '감속' : '가속'}하고 ${Math.round(run.burns[1].t - run.burns[0].t)}일 뒤`] : [])];
        } else if (single) {
          const sh = one(), [x, y, vx, vy] = sh.s, r = Math.hypot(x, y), m = massSet(), si = (body.rKm * 1e3 / 3600) ** 2 * m;
          lines = [`발사 속력 ${fix(sh.v, body.digits)} km/s · 방향 ${sh.deg}°${sh.r0 > 1 ? ` · 높이 ${comma((sh.r0 - 1) * body.rKm)} km` : ''}`,
            `${body.name} 중심까지 ${fix(r, 2)} × 반지름 (높이 ${comma((r - 1) * body.rKm)} km)`, `속력 ${fix(Math.hypot(vx, vy) * body.kms, 2)} km/s`,
            `운동 에너지 ${sci((vx * vx + vy * vy) / 2 * si)} J`, `위치 에너지 ${sci(-body.k / r * si)} J`, `역학적 에너지 ${sci(energyOf(sh))} J (일정)`,
            ...(sh.kind === 'escape' || sh.kind === 'gone' ? [] : [`가장 먼 거리 ${fix(sh.maxR, 2)} × 반지름`])];
          if (ctx.advanced) {   // the formulas with the numbers of the launch, the speeds of that height, the orbit's name
            const where = sh.r0 > 1 ? '발사한 높이' : '지표면', E = sh.orbit.E, v0 = sh.u * body.kms, ve0 = body.ve / Math.sqrt(sh.r0);
            lines.push(`E = ½mv² − GMm/r = ${sci(sh.u * sh.u / 2 * si)} − ${sci(body.k / sh.r0 * si)} = ${sci(energyOf(sh))} J`,
              `${where}의 원 궤도 속력 √(GM/r) = ${fix(body.vc / Math.sqrt(sh.r0), 2)} km/s`, `${where}의 탈출 속도 √(2GM/r) = ${fix(ve0, 2)} km/s`,
              ...(sh.kind === 'fall' || sh.kind === 'landed' ? [] : E > 0 ? [`무한히 먼 곳에서의 속력 √(v² − v탈출²) = ${fix(Math.sqrt(v0 * v0 - ve0 * ve0), 2)} km/s`] : E === 0 ? ['무한히 먼 곳에서의 속력 → 0'] : []),
              `궤도의 모양: ${shapeOf(sh)}`);
          }
        } else lines = run.shots.map((sh) => `<span style="color:${sh.color}">●</span> ${sh.tag} — ${shortResult(sh)}`);
        if (on.marks) lines.push(`같은 시간 간격의 위치: 점 사이 ${gap}`);
        if (text) lines.push(text);
        L.list.at.set(tall() ? (hoh ? -6.9 : -5.6) : hoh ? -6.7 : -7, yo, tall() ? 0 : -2.4); L.list.l.write(lines.join('<br>'));   // (clear of the rings' names by the pad)
      }
      fillChart();
    }

    // ---------- the graphs drawn here: the potential energy (figure I-30) and the pull (figure I-29) against the distance ----------
    const WHITE = 'rgba(243, 238, 223, 0.85)', INK = 'rgba(243, 238, 223, 0.7)', AXIS = 'rgba(243, 238, 223, 0.55)';
    const pictureKey = () => { const sh = one(); return sh ? [run.mode, ctx.advanced, body.id, massSet(), run.rMax, sh.orbit.E.toFixed(6), Math.hypot(sh.s[0], sh.s[1]).toFixed(3), Math.hypot(sh.s[2], sh.s[3]).toFixed(3)].join('/') : ''; };
    function frameOf(g, w, h, size, name, yTop, yBot) {   // the axes; x across in radii from 0 to rMax
      const left = size * 0.9, right = w - size * 1.2, top = size * 1.7, bottom = h - size * 1.4;
      const px = (x) => left + x / run.rMax * (right - left), py = (y) => top + (yTop - y) / (yTop - yBot) * (bottom - top);
      g.strokeStyle = AXIS; g.lineWidth = 1.2; g.setLineDash([]);
      g.beginPath(); g.moveTo(left, top - size * 0.4); g.lineTo(left, bottom); g.moveTo(left, py(0)); g.lineTo(right, py(0)); g.stroke();
      g.fillStyle = INK; g.textAlign = 'left'; g.fillText(name, 0, size * 0.75);
      g.textAlign = 'left'; g.fillText('r', right + size * 0.3, py(0));
      g.textAlign = 'center'; g.fillText('R', px(1), py(0) + (yBot < 0 ? -size * 0.7 : size * 0.8));
      g.beginPath(); g.moveTo(px(1), py(0) - 3); g.lineTo(px(1), py(0) + 3); g.stroke();
      g.textAlign = 'right'; g.fillText(`${run.rMax}R`, right, py(0) + (yBot < 0 ? -size * 0.7 : size * 0.8));
      return { left, right, top, bottom, px, py };
    }
    function curve(g, px, py, f, from, to) {
      g.beginPath();
      for (let k = 0; k <= 200; k++) { const x = from + (to - from) * k / 200; if (k) g.lineTo(px(x), py(f(x))); else g.moveTo(px(x), py(f(x))); }
    }
    function lonely(g, w, h, size) { g.fillStyle = INK; g.textAlign = 'center'; g.fillText('발사체를 하나씩 쏠 때 그립니다', w / 2, h / 2); }
    const sideBy = () => ctx.advanced && run.mode === 'one';   // (the advanced launch: what a constant g would give)
    ctx.pictures.potential = {
      key: pictureKey,
      paint(g, w, h, size) {
        if (!solo()) { lonely(g, w, h, size); return; }
        const sh = one(), e = sh.orbit.E / body.k, r = Math.hypot(sh.s[0], sh.s[1]);   // (in GMm/R)
        const yTop = Math.max(0.3, e + 0.3), yBot = -1.15, { right, px, py } = frameOf(g, w, h, size, '위치 에너지', yTop, yBot);
        // the curve −GMm/r from the surface out, and −GMm/R
        g.strokeStyle = WHITE; g.lineWidth = 2; curve(g, px, py, (x) => -1 / x, 1, run.rMax); g.stroke();
        g.strokeStyle = 'rgba(243, 238, 223, 0.3)'; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(px(0), py(-1)); g.lineTo(px(1), py(-1)); g.stroke(); g.setLineDash([]);
        g.fillStyle = INK; g.textAlign = 'left'; g.fillText('−GMm/R', px(1) + size * 0.4, py(-1));
        const late = r > run.rMax * 0.55;   // (the names kept apart: the curve's and the line's at the end away from the probe)
        const xl = late ? 1 + (run.rMax - 1) * 0.2 : run.rMax * 0.8; g.textAlign = 'center'; g.fillText('−GMm/r', px(xl), py(-1 / xl) + size * 0.9);
        if (sideBy()) {   // (advanced) mgh from the surface: −GMm/R + mg(r − R), with g = GM/R² — the same near the surface, ever further off higher up
          const end = Math.min(run.rMax, yTop + 2);
          g.strokeStyle = '#9aa7c7'; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(px(1), py(-1)); g.lineTo(px(end), py(end - 2)); g.stroke(); g.setLineDash([]);
          g.fillStyle = '#9aa7c7'; g.textAlign = 'left'; g.fillText('mgh로 구하면', px(end) + size * 0.4, py(end - 2) + size * 0.3);   // (beside the line's top, clear of the axis name)
        }
        // the mechanical energy: a level line (it does not change)
        g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath(); g.moveTo(px(1), py(e)); g.lineTo(right, py(e)); g.stroke();
        g.fillStyle = GOLD; g.textAlign = late ? 'left' : 'right'; g.fillText('역학적 에너지', late ? px(1) + size * 0.3 : right, py(e) - size * 0.7);
        // the probe now: on the curve, the kinetic energy up to the line
        if (r <= run.rMax) {
          g.strokeStyle = '#e58373'; g.lineWidth = 3; g.beginPath(); g.moveTo(px(r), py(-1 / r)); g.lineTo(px(r), py(e)); g.stroke();
          g.fillStyle = '#e58373'; g.textAlign = late ? 'right' : 'left'; g.fillText('운동 에너지', px(r) + (late ? -1 : 1) * size * 0.4, Math.max((py(-1 / r) + py(e)) / 2, py(e) + size * 0.9));   // (clear of the line's name above it)
          g.fillStyle = '#f3eedf'; g.beginPath(); g.arc(px(r), py(-1 / r), 3.5, 0, TAU); g.fill();
        } else { g.fillStyle = INK; g.textAlign = 'right'; g.fillText('발사체는 그래프 밖 →', right, py(yBot) - size * 0.2); }
      },
    };
    ctx.pictures.force = {
      key: pictureKey,
      paint(g, w, h, size) {
        if (!solo()) { lonely(g, w, h, size); return; }
        const sh = one(), r = Math.hypot(sh.s[0], sh.s[1]), from = Math.min(Math.max(1, r), run.rMax);
        const { right, top, px, py } = frameOf(g, w, h, size, '만유인력', 1.15, 0);   // (in GMm/R²)
        // the area from here out (to ever so far): the work to take the probe away, GMm/r
        g.fillStyle = 'rgba(227, 194, 107, 0.35)'; curve(g, px, py, (x) => 1 / (x * x), from, run.rMax); g.lineTo(px(run.rMax), py(0)); g.lineTo(px(from), py(0)); g.closePath(); g.fill();
        g.strokeStyle = WHITE; g.lineWidth = 2; curve(g, px, py, (x) => 1 / (x * x), 1, run.rMax); g.stroke();
        if (sideBy()) {   // (advanced) a pull as at the surface all the way out: its area would never end
          g.strokeStyle = '#9aa7c7'; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(px(1), py(1)); g.lineTo(right, py(1)); g.stroke(); g.setLineDash([]);
          g.fillStyle = '#9aa7c7'; g.textAlign = 'right'; g.fillText('mg로 일정하다면', right, py(1) - size * 0.7);
        }
        const xn = 1 + (run.rMax - 1) * 0.12; g.fillStyle = INK; g.textAlign = 'left'; g.fillText('GMm/r²', px(xn) + size * 0.5, py(1 / (xn * xn)));
        g.fillStyle = '#f3eedf'; g.beginPath(); g.arc(px(from), py(1 / (from * from)), 3.5, 0, TAU); g.fill();
        const work = massSet() * body.k / r * (body.rKm * 1e3 / 3600) ** 2;
        g.fillStyle = GOLD; g.textAlign = 'right';
        g.fillText('색칠한 넓이 = GMm/r', right, top + size * 2.9); g.fillText(`= ${sci(work)} J`, right, top + size * 4.4);   // (below the dashed mg line of the advanced mode)
        g.fillText('→ ∞', right, py(0) - size * 1.5);   // (the area goes on to ever so far)
      },
    };
    // the table of the planets (not the student's records: "지우기" leaves it)
    { const table = ctx.tables.planets, wipe = table.clear;
      const fill = () => { for (const [name, m24, rKm, temp, air] of PLANETS) table.add([name, m24, rKm, fix(Math.sqrt(2 * G_SI * Number(m24) * 1e24 / (Number(rKm.replace(',', '')) * 1e3)) / 1e3, 2), temp, air]); };
      table.clear = () => { wipe(); fill(); };
      fill();
    }

    // ---------- dragging: the handle (the launch speed and direction), a probe (tap: launch; caught in flight: back) ----------
    const ray = new T.Raycaster(), hit = new T.Vector3(), flat = new T.Plane(new T.Vector3(0, 1, 0), 0);
    view.setTool({
      pick(r) {
        if (isRocket(ctx.values)) return null;   // (scene 2: nothing to drag)
        ray.ray.copy(r); world.updateMatrixWorld(true);
        const things = probes.flatMap(({ m, grip }) => (m.visible ? [m, grip] : []));
        if (run.mode === 'one' && one().kind === 'ready') things.unshift(handle, handleGrip);
        const found = ray.intersectObjects(things, false)[0];
        return found ? found.object.userData.grip : null;
      },
      cursor: (g) => (g ? 'grab' : ''),
      start(g, r) {
        flat.constant = -yoOf(run.sc);
        if (!r.intersectPlane(flat, hit)) return false;
        grab = { kind: g.kind, moved: false, from: hit.clone(), off: handle.position.clone().sub(hit) };
        return true;
      },
      move(r) {
        if (!grab || !r.intersectPlane(flat, hit)) return;
        if (!grab.moved && hit.distanceTo(grab.from) < 0.12) return;   // (not yet a drag: a press that does not move is a tap)
        if (!grab.moved) {
          grab.moved = true;
          if (run.mode === 'hohmann') return;   // (the craft is only tapped: a slip of the finger must not lose the wait)
          if (run.mode !== 'one' || one().kind !== 'ready') { ctx.setPlaying(false); toStart(); return; }   // (caught in flight: back on the pad)
        }
        if (grab.kind !== 'speed') return;
        if (ctx.locked.has('speed') || ctx.locked.has('dir')) { say('잠금', handle.position.clone().add(new T.Vector3(0, 0.5, 0))); return; }
        const r0 = one().r0, low = r0 > 1 ? -90 : 0;   // (from a height, straight down as well)
        const d = hit.clone().add(grab.off).sub(sceneAt(-r0, 0));   // (from the launch point to where the handle is held: level is +z, straight up is −x, straight down +x)
        let v = roundTo(Math.hypot(d.x, d.z) / perV(), body), ang = Math.round(Math.atan2(-d.x, d.z) / RAD);
        ang = Math.max(low, Math.min(90, ang));
        if (Math.abs(ang) < SNAP_DEG) ang = 0; else if (ang > 90 - SNAP_DEG) ang = 90; else if (ang < -90 + SNAP_DEG) ang = low;
        for (const mark of [body.vc / Math.sqrt(r0), body.ve / Math.sqrt(r0)]) if (Math.abs(v - mark) < SNAP * body.ve / BODY.earth.ve) v = roundTo(mark, body);   // (the slider's value standing for the mark)
        v = Math.max(body.lo, Math.min(body.hi, v));
        setQuiet('dir', ang);
        ctx.set('speed', v);
        toStart();
      },
      end() {
        const tap = grab && !grab.moved && grab.kind === 'probe';
        grab = null; if (!tipUntil) tip.show(false); moved = true;
        if (tap && run.mode === 'one' && one().kind === 'ready') ctx.setPlaying(true);   // (the probe, tapped: it is launched)
        if (tap && run.mode === 'hohmann') burn();   // (the satellite, tapped: a push)
      },
    });

    // scene 2, the multistage rocket: its own things, events and drawing; scene 1's put away meanwhile
    answered = false;
    const rk = rocketScene({ T, kit, world, view, ctx, tall });
    function showScene() {
      const two = isRocket(ctx.values);
      s1.visible = !two; rk.show(two);
      if (two) { for (const o of Object.values(L)) o.l.show(false); tip.show(false); }
      if (tall()) view.look(two ? { target: [-2.5, 0.5, 0], r: 24, theta: -Math.PI / 2, phi: 0.35 } : { target: [0, 0.5, 0], r: 19, theta: Math.PI / 2, phi: 0.35 });   // (upright: the rockets fly up the screen)
      moved = true;
    }
    ctx.on('change', (id, value) => {
      moved = true;
      if (quiet) return;
      if (id === 'scene') {
        ctx.setPlaying(false); showScene();
        if (!isRocket(ctx.values)) { if (!ctx.values.path) ctx.set('path', true); toStart(); }   // (the path shown again on coming back)
        return;
      }
      if (isRocket(ctx.values)) return;
      if (id === 'body') {   // the launch speed kept as the same part of the escape speed (so a circle stays a circle, an escape an escape)
        const before = body, after = BODY[value] || BODY.earth, r0 = 1 + heightSet(), q = Math.sqrt(r0), v = exact(roundTo(Number(ctx.values.speed) || before.vc, before), before, r0);
        let next = v === before.vc / q ? roundTo(after.vc / q, after) : v === before.ve / q ? roundTo(after.ve / q, after) : roundTo(v / before.ve * after.ve, after);
        next = Math.max(after.lo, Math.min(after.hi, next));
        setQuiet('speed', next);
      }
      if (id === 'height' && !(Number(value) > 0) && Number(ctx.values.dir) < 0) setQuiet('dir', 0);   // (from the surface: not downwards)
      if (['speed', 'dir', 'body', 'height', 'task', 'target'].includes(id)) { ctx.setPlaying(false); toStart(); }
    });
    ctx.on('play', (on) => {
      if (selfPause || isRocket(ctx.values)) return;
      if (on && run.shots.every(ended)) { if (run.again) { run.again(); return; } toStart(); }
      if (on && run.mode === 'one' && one().kind === 'ready') launch();
      moved = true;
    });
    ctx.on('tick', (t, dt) => { if (dt && !isRocket(ctx.values) && !(run.mode === 'one' && one().kind === 'ready')) advance(dt); });
    ctx.on('action', (id) => {
      if (isRocket(ctx.values)) return;
      if (id === 'reset') { ctx.setPlaying(false); toStart(); }
      if (id === 'skip') skip();
      if (id === 'window') toWindow();
      if (id === 'five' || id === 'dirs' || id === 'cannon') many(id);
      if (id === 'burn1' || id === 'burn2') burn();
      if (id === 'step' && run.mode === 'one' && one().kind === 'ready') { launch(); advance(0.05); }   // (a step from the pad launches, and goes as far as any other)
    });
    ctx.on('view', () => { moved = true; });
    let wasAdvanced = ctx.advanced;
    ctx.on('mode', () => {
      moved = true;
      if (wasAdvanced === ctx.advanced) return;   // (only the use of the lesson changed)
      wasAdvanced = ctx.advanced;
      if (!ctx.advanced) { setQuiet('height', 0); if (Number(ctx.values.dir) < 0) setQuiet('dir', 0); }
      if (isRocket(ctx.values)) return;
      ctx.setPlaying(false); toStart();
    });

    toStart(); run.sc = run.scTo; showScene();
    let lastNow = performance.now();
    return {
      state: () => ({ run, body }),
      update() {
        if (!framed) { framed = true; if (tall()) view.look({ target: [0, 0.5, 0], r: 19, theta: Math.PI / 2, phi: 0.35 }); }   // (upright: the board's long side up the screen)
        const now = performance.now(), dt = Math.min(0.1, (now - lastNow) / 1000); lastNow = now;
        if (Math.abs(run.sc - run.scTo) > 1e-4) { run.sc += (run.scTo - run.sc) * Math.min(1, dt * 6); if (Math.abs(run.sc - run.scTo) < 2e-3) run.sc = run.scTo; moved = true; }   // (the drawing grows or shrinks smoothly)
        if (isRocket(ctx.values)) return rk.update();
        if (tipUntil && now > tipUntil) { tipUntil = 0; tip.show(false); }
        if (stopSoon) { stopSoon = false; selfPause = true; ctx.setPlaying(false); selfPause = false; }
        if (!moved) return false;
        moved = false;
        draw();
        return true;
      },
    };
  },
};
