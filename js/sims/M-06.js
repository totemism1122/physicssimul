// M-06 General relativity (3D). Four scenes (2026-12-03 to 12-06).
//
// Scene 1, the elevator and the inertial force (the textbook's figures I-36, I-38, I-39 and "떨어지는 물줄기 관찰"):
// a 1:20 model of a 16 m shaft on the bench (80 cm), the car with a person on a scale and a bottle with a hole.
// A ride is chosen — up or down, speeding up all the way with the chosen acceleration until the emergency brake stops
// it near the end (the user, 2026-12-04: the acceleration lasts, so the jet and the forces can be watched), or a free
// fall stopped by the same brake — and played (slowed at first, the user's choice). The scale reads W = m(g + a) (a: the car's acceleration, up positive). The water
// leaves the hole at √(2g'h), g' = g + a being the pull felt inside, and falls under g'; in a free fall g' = 0.
// Seen from outside (an observer on the ground) the person is pulled by gravity and pushed by the scale; seen from
// inside (riding in the car: the camera goes with it) the inertial force −ma is added, dashed.
// The other arrangement of scene 1 (figure I-37, the user's choice in place of the bus): a car going round a circle
// of 15 m with a doll hanging from its roof. Outside: the tension and gravity, their sum towards the middle (no
// centrifugal force, as in M-03). Inside (the road turns under a car standing still): the centrifugal force mv²/r
// outward, dashed, and the three balance.
// Scene 2, light in a spaceship (figure I-40): a clear ship before a standing sky board, far out in space
// (accelerating upward) or on the ground at rest. A laser and a ball launcher on its left wall, a screen on its
// right. The light is drawn 10⁸ times slower than it is (3 m/s) and the screen plays 10 times slower, so its fall
// can be seen; it is drawn as a line only, the marks at equal times on the ball only (the reviewer, 2026-12-03).
// The arrows of scene 1 carry no names: a key under the play button says what each colour is (the user, 2026-12-04).
// Scene 3, light bent by a heavy body (figures I-41 to I-43): out in space, a source on the left, the Earth on the
// right, a heavy body between, floating; the source and the body stay, the Earth is dragged across the line of sight.
// Light from the source is bent by the weak-field rule — d²z/dx² = −k(z − z_L)/r³, which bends a ray passing at b by
// 2k/b in all, the rule 4GM/(c²b) — drawn 10⁴ times larger; the values are the real ones. The images are the rays that
// reach the Earth, found by shooting back from it; turned round the line they make the ring. Two views: the star behind
// the Sun at an eclipse and a galaxy as a lens (two arcs, a ring when all three stand in line).
// Scene 4, black holes and time (figures I-44 to I-47, page 47): out in space, a star of the Sun's radius made heavier
// (the user, 2026-12-04) until r_s = 2GM/c² reaches its radius (2.36 × 10⁵ Suns): a black hole. Light comes in from far
// away along the exact Schwarzschild light path (u'' + u = (3/2) r_s u²), not drawn larger; a gold ray's height is
// dragged. A clock on the surface beside a clock far away, going √(1 − r_s/R) as fast.

import { readAxes, readLine, readDot } from '../frame/stage.js';   // (what a picture graph draws, noted for a press to read)

const G = 9.8, TAU = Math.PI * 2, RAD = Math.PI / 180;
const BLUE = 0x2f6fd6, GREEN = 0x2e9d5b, BROWN = 0x8a6d3b, ORANGE = 0xe0912f, RED = 0xd9584a, PURPLE = 0x8a4fc4, GOLD = '#e3c26b';
const css = (hex) => `#${hex.toString(16).padStart(6, '0')}`;
// the key under the play button (the arrows carry no names)
const KEY = { g: { color: css(GREEN), name: '중력' }, n: { color: css(BROWN), name: '떠받치는 힘' }, t: { color: css(BLUE), name: '장력' },
  net: { color: css(PURPLE), name: '합력 (구심력)' }, i: { color: css(RED), name: '관성력', dashed: true }, c: { color: css(RED), name: '원심력', dashed: true },
  a: { color: css(ORANGE), name: '가속도' }, q: { color: '#8f949c', name: '중력? 관성력?' } };
const keyOf = (AR, order) => order.filter((k) => AR[k].visible).map((k) => KEY[k]);
const minus = (s) => s.replace('-', '−');
const fix = (x, d) => { const k = 10 ** d, r = Math.sign(x) * Math.round(Math.abs(x) * k + 1e-6) / k; return minus((r === 0 ? 0 : r).toFixed(d)); };
const sci = (x) => {   // 4.06 × 10<sup>−18</sup> (for a label: the Korean font has no superscript ⁻ ⁰ ⁵–⁹)
  let e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e;
  if (Math.abs(Number(m.toFixed(2))) >= 10) { m /= 10; e += 1; }
  return `${fix(m, 2)} × 10<sup>${minus(String(e))}</sup>`;
};

// ---------- scene 1: the elevator ----------
const SX = -3;                                  // the shaft's middle on the bench
const S = 0.5;                                  // 1 m of the real elevator is 0.5 units (5 cm): a 1:20 model
const FLOOR0 = 0.15;                            // the car's floor at the bottom stop
const RISE = 12;                                // m between the bottom stop and the top (the 1st and the 4th floor)
const MASS = 60;                                // kg: the person
const KF = 0.001;                               // force arrows: 1000 N is 1 unit (10 cm)
const KA = 0.2;                                 // the car's acceleration: 1 m/s² is 2 cm
const HOLE = { x: -0.37, y: 0.52, z: -0.2 };    // the hole of the bottle, in the car (units)
const HEAD = 0.15;                              // m of water over the hole
const DROP_DT = 0.02, DROP_MAX = 160;           // s between two drops of the jet; at most this many in the air
const FALL_T = 1;                               // s: the free fall from the top, before the brake
const BRAKE = 8;                                // m/s²: the emergency brake (stronger than any acceleration of the slider)
const PERSON = { x: 0.2, z: 0.05, feet: 0.1, middle: 0.55 };   // where the person stands, the soles and the middle of the body (units, in the car)
// the ride: pieces of steady acceleration, from rest at the bottom (up) or the top (down, fall).
// up, down: speeding up with a until the brake, just strong enough, stops the car at the other end.
// upstop (advanced, the shape of the problem on page 51): passing the 1st floor at a steady v₀, 2 s on so, then slowed by a
// to stop at the 4th floor — 2v₀ + v₀²/(2a) = 12 m, so v₀ = −2a + √(4a² + 24a) (a = 2: 4.0 m/s)
const CRUISE_T = 2;
const cruise = (a) => -CRUISE_T * a + Math.sqrt((CRUISE_T * a) ** 2 + 2 * a * RISE);
function rideOf(kind, a) {
  const segs = [];
  let t = 0, y = kind === 'up' || kind === 'upstop' ? 0 : RISE, v = 0;
  const push = (dur, acc, name) => { segs.push({ t0: t, dur, a: acc, y0: y, v0: v, name }); y += v * dur + acc * dur * dur / 2; v += acc * dur; t += dur; };
  if (kind === 'upstop') {
    v = cruise(a);
    push(CRUISE_T, 0, '일정한 속도');
    push(v / a, -a, '느려짐');
    v = 0; push(1.5, 0, '멈춰 있음');
    return { segs, end: t };
  }
  push(1, 0, '멈춰 있음');
  if (kind === 'fall') {
    push(FALL_T, -G, '자유 낙하');
    push(-v / BRAKE, BRAKE, '비상 제동');   // (stops 1.1 m over the bottom)
  } else {
    const s = kind === 'up' ? 1 : -1, d = RISE * BRAKE / (a + BRAKE), ta = Math.sqrt(2 * d / a);   // d: how far it speeds up
    push(ta, s * a, '빨라짐');
    push(a * ta / BRAKE, -s * BRAKE, '비상 제동');
  }
  v = 0; push(1.5, 0, '멈춰 있음');
  return { segs, end: t };
}
function rideAt(ride, t) {
  const seg = ride.segs.find((one) => t < one.t0 + one.dur) || ride.segs[ride.segs.length - 1];
  const tau = Math.min(seg.dur, Math.max(0, t - seg.t0));
  return { y: seg.y0 + seg.v0 * tau + seg.a * tau * tau / 2, v: seg.v0 + seg.a * tau, a: seg.a, name: seg.name };
}

// ---------- scene 1, the other arrangement: the car going round ----------
const CIRCLE = 15;                              // m: the circle's radius
const TRACK = 3;                                // units: the circle drawn 30 cm (a 1:50 model)
const DOLL_M = 0.2;                             // kg: the doll
const KD_BASIC = 0.18;                          // the doll's force arrows: the doll's weight (1.96 N) is 3.5 cm
const KD_ADV = 0.06;                            // (advanced, the mass chosen up to 1 kg: 9.8 N is 5.9 cm)

// ---------- scene 2: the spaceship ----------
const SLOW = 0.1;                               // the screen plays 10 times slower (model seconds for one second)
const C_MODEL = 3, V_BALL = 2;                  // m/s: the light drawn 10⁸ times slower; the ball thrown sideways
const C_REAL = 3e8;
const Y_SHIP = 1.2;                             // the ship's floor over the bench at the start (units)
const HULL = { w: 3, h: 3, d: 1.4 };            // 30 cm wide and high, 14 cm deep
const SHOT = { x: -1.3, y: 2.2, light: -0.25, ball: 0.25 };   // where the light and the ball leave (in the ship, units)
const SCREEN_X = 1.45;                          // the screen's face (in the ship)
const DOT_DT = 0.02;                            // s (model): the marks at equal times on the ball
const KS = 1;                                   // the ship's acceleration arrow: 1 g is 10 cm
const tL = (SCREEN_X - SHOT.x) / (C_MODEL * 10);   // when the light reaches the screen (model s)

// ---------- scenes 3 and 4: out in space ----------
const R_FAR = 80;                               // how far back the camera may stand (zooming out, and scene 3 fitted in a fixed view)
const XS = -8, XE = 8, YL = 0.65;               // scene 3: the source and the Earth on the line of sight (z = 0); the light's height
// 1919, Sobral, the 4-inch lens: each star's displacement outwards, worked out (Einstein's 1.75″ × R/r) and observed, in ″
// (Dyson, Eddington & Davidson 1920, Phil. Trans. A 220, p. 331). The star's distance from the Sun's centre, r/R = 1.75/worked out.
const SOBRAL = [[0.32, 0.20], [0.33, 0.32], [0.40, 0.56], [0.53, 0.54], [0.75, 0.84], [0.85, 0.97], [0.88, 1.02]], OBS_CSS = '#f08a74';
const EXAG = 1e4, ARC = 206265;                 // the bending drawn 10⁴ times larger; seconds of arc in a radian
// k: a ray passing the body at b is bent by 2k/b (radians, drawn). The Sun: 1.75″ at its edge. A galaxy of 10¹² Suns
// (r_s = 9.57 × 10⁻⁵ kpc): k = 10⁴ r_s / (kpc in one unit across), so one unit is 5.32 kpc (1.73 만 광년)
const LENS = { sun: { x: 3, size: 0.6, k: (1.75 / ARC) * EXAG * 0.6 / 2 }, galaxy: { x: 0, size: 0.3, k: 0.18 } };
const UNIT_LY = (0.957 / 0.18) * 3262;          // light years in one unit across (the galaxy)
const GAL_R = 1.7, SRC_R = 0.3;                 // the galaxies as drawn: the lens 9 kpc in radius (its light; its mass taken at the middle), the far one 1.6 kpc
const SPOTS = Array.from({ length: 600 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 600), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a)]; });   // spread evenly over a disk of radius 1
// scene 4: a star of the Sun's radius (drawn SR) whose mass grows; the slider x is v_esc/c at its surface, M = M_max x²
const C = 3e8, GN = 6.674e-11, M_SUN = 1.989e30, R_SUN = 6.96e8, RS_SUN = 2 * GN * M_SUN / C ** 2;   // r_s of the Sun = 2.95 km
const M_MAX = R_SUN / RS_SUN;                   // 2.36 × 10⁵ Suns: r_s = R, a black hole
const SR = 1, Y4 = YL, XL = 6, REACH4 = 7.6;    // the star's radius drawn (units); the light starts at x = −XL and is drawn out to REACH4
const V4 = 2.6;                                 // units a second: the light drawn at an even pace along its way
// (scene 4's clocks count real seconds: far from the star, light goes V4 units — V4 Sun's radii — in REAL4 real seconds,
// so a second on the screen is REAL4 = 6.03 seconds, and the far clock times light at c — the user, 2026-12-06)
const REAL4 = V4 * R_SUN / C;
const massOf = (v) => Math.max(1, M_MAX * (Number(v.mass) || 0) ** 2);
const comma = (x) => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
// a clock's rate as the list of values writes it, for a graph (no <sup> there): 0.866, and close to 1 as 1 − 2.12 × 10⁻⁶
const rateText = (q) => { const slow = 1 - q; return slow > 1e-9 && slow < 1e-3 ? `1 − ${sci(slow).replace(/<sup>(.*)<\/sup>/, (_, e) => [...e].map((c) => (c === '−' ? '⁻' : SUP[c])).join(''))}` : fix(q, 3); };
const powText = (M) => { if (M < 1e4) return comma(M); let e = Math.floor(Math.log10(M)), m = M / 10 ** e; if (Number(m.toFixed(2)) >= 10) { m /= 10; e += 1; } return `${m.toFixed(2)} × 10${[...String(e)].map((d) => SUP[d]).join('')}`; };

// scene 4, the black hole seen close by: each pixel's light followed back from the camera (r_s = 1). The ray's plane holds
// the middle, the camera (e1) and the pixel's way (e2 across): u = 1/r against the angle φ from e1, u'' + u = (3/2) r_s u²
// (bend = 0: u'' + u = 0, straight). It ends inside r_s (black), far away (the sky that way), or is coloured by the disk
// each time it crosses the level plane between 3 and 12 r_s.
// (advanced, doppler on) the disk's gas goes round on circles, counterclockwise seen from above (its angular momentum along
// +y), Ω = √(GM/r³) = √(0.5/r³), uᵗ = 1/√(1 − 1.5 r_s/r). The light's frequency seen by the camera (standing still at D) over
// the one sent, g = 1 / (√(1 − r_s/D) uᵗ (1 − Ω λ)); λ, the light's angular momentum about +y over its energy, is the same
// all along its way: the light goes back along −φ, so λ = −b (e1 × e2).y, with b = D sin(the pixel's angle)/√(1 − r_s/D)
// (bend = 0: b = D sin — only the way is straight, the rest as it is). Its brightness is g⁴ times, the colour a little whiter
// (g > 1) or redder (g < 1), and the brightest parts pressed under 1 smoothly instead of cut off.
const HOLE_GLSL = `
precision highp float;
uniform vec3 camPos;
uniform mat4 invProj;
uniform mat4 camRot;
uniform float bend;
uniform float diskOn;
uniform float doppler;
varying vec2 vUv;
float hash(vec3 p) { p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.23)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec3 sky(vec3 d) {
  vec3 a = abs(d); vec2 q; float face;
  if (a.x >= a.y && a.x >= a.z) { q = d.yz / a.x; face = d.x > 0.0 ? 1.0 : 2.0; }
  else if (a.y >= a.z) { q = d.xz / a.y; face = d.y > 0.0 ? 3.0 : 4.0; }
  else { q = d.xy / a.z; face = d.z > 0.0 ? 5.0 : 6.0; }
  vec2 gq = q * 60.0, c = floor(gq), f = gq - c;
  float h = hash(vec3(c, face));
  vec3 col = vec3(0.02, 0.027, 0.059);
  if (h > 0.9) {
    vec2 at = 0.2 + 0.6 * vec2(hash(vec3(c, face + 7.0)), hash(vec3(c, face + 13.0)));
    vec2 dd = f - at; float lum = (h - 0.9) / 0.1;
    col += mix(vec3(1.0, 0.85, 0.7), vec3(0.75, 0.85, 1.0), hash(vec3(c, face + 21.0))) * (0.2 + 1.5 * lum * lum) * exp(-dot(dd, dd) / 0.012);
  }
  return col;
}
vec4 disk(float r) {
  float a = smoothstep(3.0, 3.3, r) * (1.0 - smoothstep(9.5, 12.0, r));
  if (a <= 0.0) return vec4(0.0);
  float t = clamp((r - 3.0) / 9.0, 0.0, 1.0);
  vec3 c = mix(vec3(1.0, 0.95, 0.82), vec3(0.92, 0.38, 0.1), pow(t, 0.7));
  float bands = 0.75 + 0.25 * sin(r * 6.0);
  return vec4(c * bands * (0.3 + 0.7 * pow(3.0 / r, 1.5)), a * 0.95);
}
float pull(float u) { return 1.5 * bend * u * u - u; }
vec3 shine(vec3 c, float r, float lam, float stay) {
  float g = 1.0 / (stay / sqrt(1.0 - 1.5 / r) * (1.0 - sqrt(0.5 / (r * r * r)) * lam)), s = clamp(log2(g), -1.0, 1.0);
  return c * (g * g * g * g) * (s > 0.0 ? mix(vec3(1.0), vec3(0.92, 0.98, 1.1), s) : mix(vec3(1.0), vec3(1.0, 0.7, 0.45), -s));
}
vec3 knee(vec3 x) { return mix(x, 0.8 + 0.2 * (1.0 - exp((0.8 - x) / 0.2)), step(0.8, x)); }
void main() {
  vec4 v = invProj * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
  vec3 d = normalize(mat3(camRot) * (v.xyz / v.w));
  float D = length(camPos); vec3 e1 = camPos / D;
  float cr = dot(d, e1); vec3 side = d - cr * e1; float sn = length(side);
  if (sn < 1e-6) { gl_FragColor = vec4(cr < 0.0 ? vec3(0.0) : sky(d), 1.0); return; }
  vec3 e2 = side / sn;
  // the pixel's way is the angle a camera standing still there measures: cot of the coordinate angle is √(1 − r_s/r) times its cot
  float u = 1.0 / D, w = -u * sqrt(1.0 - bend * u) * cr / sn, phi = 0.0;
  float stay = sqrt(1.0 - 1.0 / D), lam = -D * sn / sqrt(1.0 - bend / D) * cross(e1, e2).y;
  const float H = 0.02;
  vec3 col = vec3(0.0); float alpha = 0.0, A0 = e1.y; int end = 0;
  for (int i = 0; i < 800; i++) {
    float k1u = w, k1w = pull(u);
    float k2u = w + 0.5 * H * k1w, k2w = pull(u + 0.5 * H * k1u);
    float k3u = w + 0.5 * H * k2w, k3w = pull(u + 0.5 * H * k2u);
    float k4u = w + H * k3w, k4w = pull(u + H * k3u);
    float u0 = u;
    u += H / 6.0 * (k1u + 2.0 * k2u + 2.0 * k3u + k4u); w += H / 6.0 * (k1w + 2.0 * k2w + 2.0 * k3w + k4w); phi += H;
    float A1 = cos(phi) * e1.y + sin(phi) * e2.y;   // the height over the disk's plane, over r
    if (diskOn > 0.5 && A0 * A1 <= 0.0 && A0 != A1) {
      float t = A0 / (A0 - A1), uc = mix(u0, u, t);
      if (uc > 0.0) {
        float rc = 1.0 / uc;
        vec4 dk = disk(rc);
        if (doppler > 0.5 && dk.a > 0.0) dk.rgb = shine(dk.rgb, rc, lam, stay);
        col += (1.0 - alpha) * dk.a * dk.rgb; alpha += (1.0 - alpha) * dk.a;
      }
    }
    A0 = A1;
    if (u >= 1.0) { end = 1; break; }
    if (u <= 0.0 || (u < 0.01 && w < 0.0)) { end = 2; break; }
    if (alpha > 0.99) break;
  }
  if (end == 2) {
    vec3 away = normalize(u * (-sin(phi) * e1 + cos(phi) * e2) - w * (cos(phi) * e1 + sin(phi) * e2));
    col += (1.0 - alpha) * sky(away);
  }
  gl_FragColor = vec4(doppler > 0.5 ? knee(col) : min(col, vec3(1.0)), 1.0);
}`;

const isLift = (v) => v.scene === 'lift' && (v.view1 || 'lift') === 'lift';
const isPair = (v) => v.scene === 'lift' && v.view1 === 'pair';   // scene 1: the two closed elevators (the equivalence principle)
const isCar = (v) => v.scene === 'lift' && v.view1 === 'car';
const isLens = (v) => v.scene === 'lens';
const isHole = (v) => v.scene === 'hole';
const isNear = (v) => isHole(v) && Number(v.mass) >= 1 && v.look4 === 'near';   // scene 4: the black hole seen close by
const isShip = (v) => v.scene === 'ship';
const isSpace = (v) => isShip(v) && v.place !== 'earth';
// The prediction (the elevator). answered: its answer is marked (결과), once a free fall, begun after a guess, has ended.
let answered = false;

export default {
  premise: (v, adv) => {
    if (isLens(v)) {
      // (advanced, compared with Newtonian mechanics: what it takes light to be)
      const newton = adv && v.newton ? '. 뉴턴 역학으로는 빛을 속력 c인 입자로 보고 계산했습니다' : '';
      // (the Sun: where the 1919 values come from, and the one result left out of them — Dyson, Eddington & Davidson 1920, p. 331)
      const eclipse = adv && v.newton && v.lensKind !== 'galaxy' ? '. 1919년 소브랄의 다른 망원경으로는 0.93″이 나왔으나, 관측 보고서(1920)는 이 값에 큰 비중을 두지 않았습니다' : '';
      return (v.lensKind === 'galaxy'
        ? '휘어진 각을 실제보다 1만 배 크게 그렸고, 먼 은하와 지구는 실제보다 아주 가깝게 그렸습니다. 렌즈 은하의 질량은 한가운데 모여 있다고 봅니다'
        : '휘어진 각을 실제보다 1만 배 크게 그렸고, 별은 실제보다 아주 가깝게 그렸습니다. 일식 때라 달이 햇빛을 가려 별이 보입니다') + newton + eclipse;
    }
    if (isNear(v)) {
      return adv && v.disk && v.doppler ? '자전하지 않는 블랙홀이고, 둘레의 가스 원반이 위에서 볼 때 시계 반대 방향으로 돈다고 봅니다. 가스는 어느 쪽이나 똑같이 빛난다고 봅니다'
        : '자전하지 않는 블랙홀이고, 둘레에 빛나는 가스 원반이 있다고 봅니다. 원반이 돌아서 생기는 밝기 차이는 그리지 않았습니다';
    }
    if (isHole(v)) {
      // (where the light is drawn: basic, at an even pace along its way; advanced, at the far clock's time — the user, 2026-12-06)
      return ['별의 반지름은 태양과 같게 두고 질량만 늘린다고 봅니다(실제 별은 이렇게 되지 않습니다). 자전하지 않는 천체로 봅니다',
        '멀리 있는 시계는 별에서 아주 먼 곳에 있습니다',
        adv ? '빛은 멀리 있는 시계의 시각에 맞춰 그렸습니다(눈에 보이는 모습이 아닙니다)' : '빛은 시계에 맞추지 않고 고른 빠르기로 그렸습니다'].join('. ');
    }
    if (isShip(v)) {
      return [isSpace(v) ? '우주선은 천체에서 아주 먼 우주 공간에 있습니다' : '우주선 안의 중력은 어디서나 같다고 봅니다',
        '빛은 실제보다 1억 배 느리게 그렸고, 화면은 10배 느리게 재생합니다'].join('. ');
    }
    if (isPair(v)) {
      return ['두 엘리베이터는 똑같이 만들었고, 실제의 1/10 크기로 그렸습니다. 엘리베이터가 작아 그 안의 중력은 어디서나 같다고 봅니다. 공기 저항은 무시합니다',
        v.pairKind === 'free' ? '우주는 천체에서 아주 먼 곳입니다. 자유 낙하는 떨어지기 시작해 3초 동안만 봅니다'
          : '우주는 천체에서 아주 먼 곳이고, 우주의 엘리베이터는 중력 가속도와 같은 크기(9.8 m/s²)로 가속합니다'].join('. ');
    }
    if (isCar(v)) return '원의 반지름은 15 m입니다. 인형은 흔들리지 않고 기운 채로 있다고 봅니다. 자동차와 인형은 실제 비율보다 크게 그렸습니다';
    return ['공기 저항은 무시합니다', '엘리베이터와 승강로는 실제의 1/20 크기 모형이고, 페트병은 실제보다 크게 그렸습니다',
      v.ride === 'fall' ? '자유 낙하는 엘리베이터가 중력만 받는 경우로, 1초 뒤에 비상 제동 장치가 멈춥니다'
        : v.ride === 'upstop' ? '1층을 일정한 속도로 지날 때부터 봅니다. 그 속도로 2초 동안 올라간 뒤, 정한 크기의 가속도로 느려져 4층에서 멈춥니다. 처음 속도는 4층에서 멈추도록 가속도의 크기에 맞춰 정해집니다'
          : '엘리베이터는 끝에 가까워질 때까지 빨라지다가 비상 제동 장치가 멈춥니다'].join('. ');
  },
  clock: (t, v) => (isShip(v) ? `${(t * SLOW).toFixed(3)} s` : isHole(v) ? `${(t * REAL4).toFixed(1)} s` : `${t.toFixed(1)} s`),
  fixedViews: ['front', 'left', 'right', 'top'],
  camera: { target: [-1.6, 3.9, 0], r: 14.5, theta: 0.22, phi: 1.45, rMax: R_FAR },   // (scene 3: a short upright screen stands back to about 53; a small phone held sideways, fitted in a fixed view, to about 60)
  traces: {
    W: { window: 14, range: 600, read: (w) => `${Math.round(w)} N` },
    A: { window: 14, range: 2, read: (a) => `${fix(a, 1)} m/s²` },
    dl: { window: 0.2, range: 1, read: (y) => `${fix(y, 2)} cm` },
    db: { window: 0.2, range: 1, read: (y) => `${fix(y, 2)} cm` },
  },
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'lift', options: [{ id: 'lift', label: '엘리베이터와 관성력' }, { id: 'ship', label: '우주선 속의 빛' },
        { id: 'lens', label: '빛의 휘어짐과 중력 렌즈' }, { id: 'hole', label: '블랙홀과 시간 지연' }] },
      { id: 'view1', label: '보기', kind: 'choice', value: 'lift', when: (v) => v.scene === 'lift', options: [{ id: 'lift', label: '엘리베이터' }, { id: 'car', label: '원을 도는 자동차' }, { id: 'pair', label: '등가 원리', advanced: true }] },
      { id: 'pairKind', label: '두 엘리베이터', kind: 'choice', value: 'rest', when: isPair,
        options: [{ id: 'rest', label: '지표면에 정지 / 우주에서 가속' }, { id: 'free', label: '자유 낙하 / 우주에 정지' }] },
      { id: 'shuffle', label: '다시 섞기', kind: 'action', when: isPair },   // (not under 탐구: that menu is out of reach in 수업 — the reviewer, 2026-12-06)
      { id: 'ride', label: '운행', kind: 'choice', value: 'up', when: isLift, options: [{ id: 'up', label: '위로' }, { id: 'down', label: '아래로' }, { id: 'fall', label: '자유 낙하' }, { id: 'upstop', label: '위로 가다 멈춤', advanced: true }] },
      { id: 'acc', label: (v) => (v.ride === 'upstop' ? '느려질 때 가속도의 크기' : '가속도의 크기'), kind: 'slider', min: 0.5, max: 5, step: 0.5, value: 2, unit: ' m/s²', digits: 1, when: (v) => isLift(v) && v.ride !== 'fall' },
      { id: 'speed', label: '자동차의 속력', kind: 'slider', min: 0, max: 15, step: 1, value: 10, unit: ' m/s', when: isCar },
      { id: 'dollM', label: '인형의 질량', kind: 'slider', min: 0.2, max: 1, step: 0.1, value: 0.2, unit: ' kg', digits: 1, advanced: true, when: isCar },
      { id: 'place', label: '장소', kind: 'choice', value: 'space', when: isShip, options: [{ id: 'space', label: '우주 공간' }, { id: 'earth', label: '지표면' }] },
      { id: 'fastBall', label: '공을 빛과 같은 속력으로', kind: 'toggle', value: false, advanced: true, when: isShip },
      { id: 'sacc', label: '우주선의 가속도', kind: 'slider', min: 0, max: 2, step: 0.25, value: 1, unit: ' g', digits: 2, when: isSpace },
      { id: 'who', label: '관찰자', kind: 'choice', value: 'out', when: (v) => (v.scene === 'lift' && !isPair(v)) || isSpace(v),
        options: [{ id: 'out', label: '밖에서 봄' }, { id: 'in', label: '안에서 봄' }] },
      { id: 'lensKind', label: '보기', kind: 'choice', value: 'sun', when: isLens, options: [{ id: 'sun', label: '일식 때의 별빛' }, { id: 'galaxy', label: '중력 렌즈' }] },
      { id: 'sunB', label: '시선에서 태양 중심까지', kind: 'slider', min: 0, max: 4, step: 0.1, value: 1.5, digits: 1, unit: ' × 태양 반지름', when: (v) => isLens(v) && v.lensKind !== 'galaxy' },
      { id: 'galB', label: '시선에서 은하 중심까지', kind: 'slider', min: 0, max: 3, step: 0.1, value: 1.5, digits: 1, unit: '만 광년', when: (v) => isLens(v) && v.lensKind === 'galaxy' },
      { id: 'gmass', label: '은하의 질량', kind: 'slider', min: 1, max: 2, step: 0.25, value: 1, digits: 2, unit: ' × 10¹² 태양 질량', when: (v) => isLens(v) && v.lensKind === 'galaxy' },
      { id: 'mass', label: '별의 질량', kind: 'slider', min: 0, max: 1, step: 0.01, value: 0, when: isHole,
        show: (x) => `태양 질량의 ${powText(M_MAX * x * x < 1 ? 1 : M_MAX * x * x)}배${x === 1 ? ' (블랙홀)' : ''}` },
      { id: 'look4', label: '보기', kind: 'choice', value: 'path', when: (v) => isHole(v) && Number(v.mass) >= 1, options: [{ id: 'path', label: '빛의 길' }, { id: 'near', label: '가까이서 본 블랙홀' }] },
      { id: 'aim4', label: '금색 빛의 겨냥 높이', kind: 'slider', min: -4.5, max: 4.5, step: 0.05, value: 1.6, digits: 2, unit: ' × 별 반지름', when: (v) => isHole(v) && !isNear(v) },
    ],
    graph: [
      { id: 'gW', label: '저울의 눈금–시간', kind: 'graph', x: '시간', xUnit: 's', when: isLift,
        plots: [{ y: '저울의 눈금', floor: true, lines: [{ trace: 'W', color: GOLD, name: '저울의 눈금' }] }, { y: '가속도', lines: [{ trace: 'A', color: '#f0a05a', name: '엘리베이터의 가속도' }] }] },
      { id: 'gY', label: '떨어진 거리–시간', kind: 'graph', x: '시간', xUnit: 's', xDigits: 3, when: isShip,
        plots: [{ y: '떨어진 거리 (우주선 안에서)', floor: true, lines: [{ trace: 'dl', color: '#ff7a6b', name: '빛' }, { trace: 'db', color: '#f0a030', name: '공' }] }] },
      { id: 'gSky', label: '지구에서 본 하늘', kind: 'graph', picture: 'sky', when: isLens },
      { id: 'gBend', label: '휘어진 각–가장 가까운 거리', kind: 'graph', picture: 'bend', when: isLens },
      { id: 'gRate', label: '표면 시계의 빠르기–질량', kind: 'graph', picture: 'rate', when: isHole },
      { id: 'gBend4', label: '휘어진 각–겨냥 높이', kind: 'graph', picture: 'bend4', when: isHole },
      { id: 'gReach4', label: '금색 빛이 지나온 길이–시각', kind: 'graph', picture: 'reach4', advanced: true, when: (v) => isHole(v) && !isNear(v) },
    ],
    time: [
      { id: 'reset', label: '처음으로', kind: 'action', when: (v) => !isNear(v) },
      { id: 'slow', label: '느리게', kind: 'toggle', value: true, when: (v) => !isNear(v) },   // (on for scene 1; scene 2 is slowed already)
      { id: 'drop', label: '공 놓기', kind: 'action', when: isPair },
    ],
    layers: [
      { id: 'force', label: '힘 화살표', kind: 'toggle', value: true, when: (v) => v.scene === 'lift' },
      { id: 'accel', label: '가속도 화살표', kind: 'toggle', value: true, when: (v) => v.scene === 'lift' || isShip(v) },
      { id: 'fan', label: '빛의 길', kind: 'toggle', value: true, when: isLens },
      { id: 'newton', label: '뉴턴 역학으로 계산한 값과 비교', kind: 'toggle', value: false, advanced: true, when: isLens },
      { id: 'marks', label: '같은 시간 간격의 위치 (공)', kind: 'toggle', value: true, when: isShip },
      { id: 'disk', label: '빛나는 원반', kind: 'toggle', value: true, when: isNear },
      { id: 'doppler', label: '원반이 돌아서 생기는 밝기 차', kind: 'toggle', value: true, advanced: true, when: (v) => isNear(v) && v.disk },
      { id: 'straight', label: '빛이 휘지 않는다면', kind: 'toggle', value: false, when: isNear },
      { id: 'reveal', label: '밖을 보기', kind: 'toggle', value: false, when: isPair },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      { id: 'guess', label: '예측: 자유 낙하하는 동안 물줄기는', kind: 'choice', value: '', when: isLift,
        options: [{ id: 'more', label: '더 세게 나온다' }, { id: 'same', label: '그대로 나온다' }, { id: 'none', get label() { return answered ? '나오지 않는다 (결과)' : '나오지 않는다'; } }] },
      // (advanced, the user, 2026-12-06: everything added to scenes 1 and 2 this time belongs to the advanced mode)
      { id: 'liftLog', label: '기록 표', kind: 'table', rows: 16, wide: true, advanced: true, when: isLift,
        text: '운행의 한 단계가 끝날 때마다 한 줄씩 적힙니다. 가속도와 관성력은 위쪽을 +로 적습니다.',
        columns: [{ label: '운행' }, { label: '단계', result: true }, { label: '엘리베이터의<br>가속도', unit: 'm/s²', result: true }, { label: '저울의<br>눈금', unit: 'N', result: true },
          { label: '관성력<br>(안에서 볼 때)', unit: 'N', result: true }, { label: '물줄기', result: true }] },
      { id: 'shipLog', label: '기록 표', kind: 'table', rows: 10, wide: true, advanced: true, when: isShip,
        text: '공이 스크린에 닿을 때마다 한 줄씩 적힙니다. 떨어진 거리는 우주선 안에서 잰 값입니다.',
        columns: [{ label: '장소' }, { label: '우주선의<br>가속도', unit: 'g' }, { label: '공의<br>속력', unit: 'm/s' }, { label: '빛이<br>떨어진 거리', unit: 'cm', result: true },
          { label: '공이<br>떨어진 거리', unit: 'cm', result: true }, { label: '실제 빛이<br>떨어질 거리', unit: 'm', result: true }] },
      { id: 'liftThink', label: '생각해 볼 것', kind: 'note', when: isLift,
        text: '① "운행"을 "위로"와 "아래로"로 바꿔 가며 재생하면 "저울의 눈금–시간" 그래프에서 엘리베이터가 빨라지는 동안의 눈금은 멈춰 있을 때와 비교해 각각 어떤가요?<br>② "가속도의 크기"를 5.0 m/s²로 키워 재생하면 빨라지는 동안의 눈금과 멈춰 있을 때 눈금의 차이는 어떻게 달라지나요?<br>③ "관찰자"를 "안에서 봄"으로 바꾸고 "값"을 켜고 재생하면 관성력의 방향은 엘리베이터의 가속도 방향과 서로 어떤가요?' },
      { id: 'liftThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isLift,
        text: '"운행"을 "위로 가다 멈춤"으로 바꿔 재생하면 기록 표의 줄마다 "저울의 눈금"과 "관성력 (안에서 볼 때)"을 더한 값은 서로 어떤가요?' },
      { id: 'carThink', label: '생각해 볼 것', kind: 'note', when: isCar,
        text: '① "값"을 켜고 "자동차의 속력"을 5, 10, 15 m/s로 높이면 인형이 기운 각은 어떻게 달라지나요?<br>② "관찰자"를 "밖에서 봄"과 "안에서 봄"으로 바꿔 가며 보면 "안에서 봄"일 때만 "값"에 나타나는 힘은 원의 안쪽과 바깥쪽 가운데 어느 쪽을 향하나요?' },
      { id: 'pairThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isPair,
        text: '① "힘 화살표"와 "밖을 보기"를 켜면 지표면에 정지한 엘리베이터와 우주에서 가속하는 엘리베이터에서 사람에게 아래로 그려진 힘은 각각 무엇인가요?<br>② "두 엘리베이터"를 "자유 낙하 / 우주에 정지"로 바꾸고 "공 놓기"를 누르면 두 엘리베이터에서 놓은 공은 각각 어떻게 되나요?' },
      { id: 'shipThink', label: '생각해 볼 것', kind: 'note', when: isShip,
        text: '① "관찰자"를 "밖에서 봄"과 "안에서 봄"으로 바꿔 가며 재생하면 빛이 지나간 길은 각각 곧은가요, 휘었나요?<br>② "값"을 켜고 "우주선의 가속도"를 0.00 g, 1.00 g, 2.00 g로 바꿔 가며 재생하면 빛이 떨어진 거리는 어떻게 달라지나요?<br>③ "장소"를 "지표면"으로 바꿔 재생하면 빛이 떨어진 거리는 우주 공간에서 1.00 g로 가속할 때와 서로 어떤가요?' },
      { id: 'shipThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isShip,
        text: '"공을 빛과 같은 속력으로"를 켜고 재생하면 기록 표에서 빛이 떨어진 거리와 공이 떨어진 거리는 서로 어떤가요?' },
      { id: 'lensThink', label: '생각해 볼 것', kind: 'note', when: isLens,
        text: '① "값"을 켜고 "시선에서 태양 중심까지"를 4.0에서 1.0 × 태양 반지름으로 줄이면 휘어진 각은 어떻게 달라지나요?<br>② "보기"를 "중력 렌즈"로 바꾸고 "시선에서 은하 중심까지"를 0으로 줄이면 "지구에서 본 하늘" 그래프에서 먼 은하는 어떤 모양으로 보이나요?<br>③ 이어서 "은하의 질량"을 2.00 × 10¹² 태양 질량으로 키우면 그 모양의 크기는 어떻게 달라지나요?' },
      { id: 'holeThink', label: '생각해 볼 것', kind: 'note', when: isHole,
        text: '① "별의 질량"을 키워 가며 재생하면 "별 표면의 시계"와 "멀리 있는 시계" 가운데 더 느리게 가는 것은 어느 것인가요?<br>② "값"을 켜고 "별의 질량"을 끝까지 키우는 동안 표면의 탈출 속도는 어떤 값에 가까워지나요?<br>③ 블랙홀이 된 뒤 "금색 빛의 겨냥 높이"를 4.5에서 조금씩 낮추면 금색 빛이 지나는 길은 어떻게 달라지나요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('등가 원리', 60, 96);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5;
    g.strokeRect(120, 160, 150, 190);
    g.beginPath(); g.moveTo(330, 330); g.lineTo(330, 180); g.lineTo(315, 205); g.moveTo(330, 180); g.lineTo(345, 205); g.stroke();
    g.beginPath(); g.moveTo(470, 190); g.quadraticCurveTo(620, 190, 760, 300); g.stroke();
    g.font = 'italic 50px Georgia, serif'; g.fillText('W = m(g + a)', 560, 110);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    answered = false;
    if (world.userData.things) world.userData.things.visible = false;   // (the whole bench is needed)
    // (scenes 3 and 4 are out in space: the room and the bench, as the frame built them, are put away then — taken here, before
    // anything of this simulation is added)
    const roomParts = view.scene.children.filter((o) => o !== world && !o.isLight), benchParts = world.children.filter((o) => o !== world.userData.things);
    const UP = new T.Vector3(0, 1, 0), way = new T.Vector3();
    const tall = () => window.matchMedia('(max-aspect-ratio: 4/5)').matches;
    let moved = true, stopSoon = false, selfPause = false;

    // ---------- shared: arrows (a dashed one for an inertial force), labels, lines of short pieces ----------
    const arrowOf = (parent, color, thick) => { const a = kit.arrow(color, thick); a.userData.least = thick * 6 * 1.5; parent.add(a); return a; };
    function dashedOf(parent, color, thick) {   // the inertial force: drawn dashed, as the textbook marks a force that is not a pull or a push of anything
      const material = new T.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false });
      const a = new T.Group(), head = thick * 6, N = 12, piece = cyl(thick, thick, 1, 10);
      const dashes = Array.from({ length: N }, () => { const m = new T.Mesh(piece, material); m.renderOrder = 10; a.add(m); return m; });
      const tip = new T.Mesh(new T.ConeGeometry(thick * 2.6, head, 18), material); tip.renderOrder = 10; a.add(tip);
      a.setLength = (length) => {
        const body = Math.max(0.001, length - head), n = Math.max(2, Math.min(N, Math.round(body / (thick * 5)))), seg = body / (2 * n - 1);
        dashes.forEach((d, i) => { d.visible = i < n; d.scale.y = seg; d.position.y = seg * (2 * i + 0.5); });
        tip.position.y = body + head / 2;
      };
      a.aim = (direction) => a.quaternion.setFromUnitVectors(UP, direction);
      a.userData.least = head * 1.5; a.setLength(1); parent.add(a);
      return a;
    }
    function setArrow(a, from, vec, on = true) {   // (shorter than one and a half heads, the whole arrow is made smaller, so its length still matches)
      const n = vec.length();
      a.visible = on && n > 1e-3;
      if (!a.visible) return;
      const least = a.userData.least || 0;
      if (n < least) { a.setLength(least); a.scale.setScalar(n / least); } else { a.setLength(n); a.scale.setScalar(1); }
      a.position.copy(from); a.aim(way.copy(vec).divideScalar(n));
    }
    // a phone held sideways has little height
    const squat = () => window.matchMedia('(max-height: 500px) and (min-aspect-ratio: 4/5)').matches;
    const labelOf = (lines = false, shift = 0) => { const at = new T.Vector3(), one = { at, lines, shift0: shift, l: view.label(at, lines, shift) }; return one; };
    function name(one, on, where, text) { one.l.show(on); if (!on) return; one.at.copy(where); one.l.write(text); if (one.keep) { one.base = where.clone(); keepIn(one); } }
    // A list that hangs from a place of the scene is kept inside the part of the screen that no bar, key, note or open panel
    // covers: where its place would put it partly outside, it is moved just far enough in (to the same depth of the scene).
    const sprite = new T.Vector3(), upScreen = new T.Vector3();
    function freeBox() {
      const c = view.renderer.domElement, box = c.getBoundingClientRect(), root = c.parentElement, W = box.width, H = box.height;
      let top = 0, bottom = H, right = W, fan = null;
      const rects = (sel) => [...root.querySelectorAll(sel)].filter((e) => !e.hidden && e.offsetParent && e.getClientRects().length).map((e) => e.getBoundingClientRect());
      for (const r of rects('.topbar > *')) top = Math.max(top, r.bottom - box.top);
      for (const r of rects('.bottom > *')) bottom = Math.min(bottom, r.top - box.top);
      for (const r of rects('.fan-toggle')) fan = { top: r.top - box.top - 6, bottom: r.bottom - box.top + 6, right: r.right - box.left + 6 };   // (kept clear of only beside it)
      for (const r of rects('.panel-host > *, .dock > *')) {   // an open panel: beside the scene on a wide screen, under it on an upright one
        if (r.width < 4 || r.height < 4) continue;
        if (r.left - box.left > W / 2) right = Math.min(right, r.left - box.left); else if (r.top - box.top > H / 2) bottom = Math.min(bottom, r.top - box.top);
      }
      return { top: top + 6, bottom: bottom - 6, left: 6, right: right - 6, fan, W, H };
    }
    // where a label will stand on the screen (left, top, right, bottom, in pixels of the scene), from its point and shift; null if hidden
    function rectOf(one) {
      const el = one.l.el; if (el.hidden) return null;
      const c = view.renderer.domElement, W = c.clientWidth, H = c.clientHeight, w = el.offsetWidth, h = el.offsetHeight;
      upScreen.set(0, 1, 0).applyQuaternion(view.camera.quaternion);
      const p = sprite.copy(one.at).addScaledVector(upScreen, one.l.shift).project(view.camera), x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H, top = one.l.shift < 0 ? y : y - h;
      return [x - w / 2, top, x + w / 2, top + h];
    }
    function keepIn(one) {
      const el = one.l.el; if (el.hidden || !one.base) return false;
      const f = freeBox(), w = el.offsetWidth, h = el.offsetHeight;
      upScreen.set(0, 1, 0).applyQuaternion(view.camera.quaternion);
      const p = sprite.copy(one.base).addScaledVector(upScreen, one.shift0).project(view.camera);
      const x = (p.x + 1) / 2 * f.W, y = (1 - p.y) / 2 * f.H, left0 = x - w / 2, top0 = one.shift0 < 0 ? y : y - h;
      const inY = (t) => Math.min(Math.max(t, f.top), Math.max(f.top, f.bottom - h));
      const spot = (l, t0) => { const t = inY(t0), lb = f.fan && t < f.fan.bottom && t + h > f.fan.top ? f.fan.right : f.left; return [Math.min(Math.max(l, lb), Math.max(lb, f.right - w)), t]; };
      // where it would cover another label, the corners of the free part are tried, and the one covering least is taken
      // (the corner taken before is kept unless another is clearly better, so that it does not jump to and fro)
      const box = view.renderer.domElement.getBoundingClientRect();
      const others = [...el.parentElement.querySelectorAll('.scene-label')].filter((o) => o !== el && !o.hidden).map((o) => o.getBoundingClientRect());
      const covered = (l, t) => others.reduce((s, r) => s + Math.max(0, Math.min(l + w, r.right - box.left) - Math.max(l, r.left - box.left)) * Math.max(0, Math.min(t + h, r.bottom - box.top) - Math.max(t, r.top - box.top)), 0);
      const spots = [spot(left0, top0), spot(f.right, f.bottom), spot(f.left, f.bottom), spot(f.right, f.top), spot(f.left, f.top)];
      const cost = spots.map(([l, t]) => covered(l, t));
      let pick = 0;
      if (cost[0] > 0) { pick = cost.indexOf(Math.min(...cost)); if (one.spotWas !== undefined && cost[one.spotWas] <= cost[pick] + 0.15 * w * h) pick = one.spotWas; }
      one.spotWas = pick;
      const [left, top] = spots[pick];
      let shift = one.shift0, at = one.base;
      if (Math.abs(left - left0) > 0.5 || Math.abs(top - top0) > 0.5) { shift = -1e-6; at = new T.Vector3((left + w / 2) / f.W * 2 - 1, 1 - top / f.H * 2, p.z).unproject(view.camera); }
      if (shift === one.l.shift && at.distanceTo(one.at) < 1e-4) return false;
      one.l.shift = shift; one.at.copy(at); return true;
    }
    // a name on the right (dir 1) or the left (−1) of its point, level with it, kept so as the camera goes (after name(); a
    // false point puts it back over or under the point, as its own shift says)
    function sideSpot(one, p, dir, up = 0) {   // (up: pixels higher than level)
      const el = one.l.el, W = el.parentElement?.clientWidth || innerWidth, H = el.parentElement?.clientHeight || innerHeight, q = p.clone().project(view.camera);
      const x = Math.max(10 + el.offsetWidth / 2, Math.min(W - 10 - el.offsetWidth / 2, (q.x + 1) / 2 * W + dir * (14 + el.offsetWidth / 2))), y = (1 - q.y) / 2 * H - el.offsetHeight / 2 - up;
      q.x = 2 * x / W - 1; q.y = 1 - 2 * y / H; return q.unproject(view.camera);
    }
    function beside(one, p, dir, up = 0) {
      one.side = p ? { p: p.clone(), dir, up } : null;
      if (p && !one.l.el.hidden) { one.l.shift = -1e-6; one.at.copy(sideSpot(one, p, dir, up)); }
    }
    const piece = new T.Object3D();
    function pathOf(parent, color, thick, most) {   // a line of short pieces through a list of points
      const ink = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false });
      const m = new T.InstancedMesh(cyl(thick, thick, 1, 6), ink, most); m.count = 0; m.frustumCulled = false; m.renderOrder = 8; parent.add(m); return m;
    }
    function setPath(mesh, pts) {
      let n = 0;
      for (let k = 1; k < pts.length && n < mesh.instanceMatrix.count; k++) {
        const long = pts[k].distanceTo(pts[k - 1]); if (long < 1e-5) continue;
        piece.position.copy(pts[k]).add(pts[k - 1]).multiplyScalar(0.5); piece.quaternion.setFromUnitVectors(UP, way.copy(pts[k]).sub(pts[k - 1]).divideScalar(long)); piece.scale.set(1, long, 1);
        piece.updateMatrix(); mesh.setMatrixAt(n++, piece.matrix);
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    }
    function setSegs(mesh, pairs) {   // separate pieces: [from, to] each
      let n = 0;
      for (const [a, b] of pairs) {
        const long = a.distanceTo(b); if (long < 1e-5 || n >= mesh.instanceMatrix.count) continue;
        piece.position.copy(a).add(b).multiplyScalar(0.5); piece.quaternion.setFromUnitVectors(UP, way.copy(b).sub(a).divideScalar(long)); piece.scale.set(1, long, 1);
        piece.updateMatrix(); mesh.setMatrixAt(n++, piece.matrix);
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    }
    const dashed = (a, b, dash = 0.16) => { const n = Math.max(1, Math.floor(a.distanceTo(b) / dash / 2)), out = []; for (let k = 0; k < n; k++) out.push([a.clone().lerp(b, k / n), a.clone().lerp(b, (k + 0.5) / n)]); return out; };
    function setDots(mesh, pts) {
      piece.quaternion.identity(); piece.scale.set(1, 1, 1);
      mesh.count = Math.min(mesh.instanceMatrix.count, pts.length);
      for (let k = 0; k < mesh.count; k++) { piece.position.copy(pts[k]); piece.updateMatrix(); mesh.setMatrixAt(k, piece.matrix); }
      mesh.instanceMatrix.needsUpdate = true;
    }
    const inside = () => ctx.values.who === 'in';
    const M = {
      steel: mat(0x9aa0a8, { roughness: 0.5, metalness: 0.4 }), dark: mat(0x4a4038), pale: mat(0xf4f1ec), skin: mat(0xf0d2b6),
      glass: new T.MeshStandardMaterial({ color: 0xcfe3ee, transparent: true, opacity: 0.22, roughness: 0.2, depthWrite: false }),
    };
    function person(parent, shirt) {   // 0.85 units tall: 1.7 m at 1:20
      const p = new T.Group(); parent.add(p);
      for (const x of [-0.045, 0.045]) add(p, cyl(0.03, 0.03, 0.4, 10), mat(0x6f6a60), x, 0.2, 0);
      add(p, cyl(0.065, 0.085, 0.32, 14), mat(shirt), 0, 0.56, 0);
      add(p, new T.SphereGeometry(0.07, 14, 10), M.skin, 0, 0.79, 0);
      for (const x of [-0.105, 0.105]) add(p, cyl(0.022, 0.022, 0.3, 8), mat(shirt), x, 0.55, 0);
      return p;
    }

    // ================= scene 1: the elevator =================
    const lift = (() => {
      const g = new T.Group(); world.add(g);
      // the shaft: a frame of four posts, the floors at the back (1st to 4th), the pulley at the top
      const parts = new T.Group();
      add(parts, box(1.7, 0.1, 1.4), M.dark, SX, 0.05, 0);
      for (const [x, z] of [[-0.68, -0.55], [0.68, -0.55], [-0.68, 0.55], [0.68, 0.55]]) add(parts, box(0.06, 8.2, 0.06), M.steel, SX + x, 4.1, z);
      add(parts, box(1.5, 0.1, 1.2), M.steel, SX, 8.25, 0);
      for (const z of [-0.55, 0.55]) add(parts, box(1.42, 0.06, 0.06), M.steel, SX, 8.2, z);
      for (const x of [-0.68, 0.68]) add(parts, box(0.06, 0.06, 1.16), M.steel, SX + x, 8.2, 0);
      for (let k = 0; k <= 3; k++) {
        const y = FLOOR0 + k * 4 * S;
        add(parts, box(1.3, 0.04, 0.12), mat(0xd8cdb8), SX, y - 0.02, -0.6);
        add(parts, new T.PlaneGeometry(0.28, 0.16), mat(0xffffff, { map: kit.textTexture(128, 72, '#f6f1e4', (c) => { c.fillStyle = '#3a4a66'; c.font = '700 44px Georgia, serif'; c.textAlign = 'center'; c.fillText(`${k + 1}층`, 64, 52); }) }), SX - 0.85, y + 0.25, -0.56, false);
      }
      g.add(kit.mergeStatic(parts));
      add(g, cyl(0.16, 0.16, 0.08, 24), M.dark, SX, 7.98, 0).rotation.x = Math.PI / 2;
      const cable = add(g, box(0.015, 1, 0.015), M.dark, SX, 4, 0, false, false);
      // the car: open in front, clear at the sides
      const cab = new T.Group(); g.add(cab); cab.position.set(SX, FLOOR0, 0);
      add(cab, box(1.1, 0.05, 0.9), mat(0x8c7b66), 0, 0.025, 0);
      add(cab, box(1.1, 0.05, 0.9), mat(0xd8d2c6), 0, 1.225, 0);
      add(cab, box(1.1, 1.2, 0.04), mat(0xe9dfcc), 0, 0.625, -0.43);
      for (const x of [-0.535, 0.535]) add(cab, box(0.03, 1.15, 0.86), M.glass, x, 0.625, 0, false, false);
      add(cab, box(0.5, 0.02, 0.3), kit.glow(0xfff8e0), 0, 1.19, 0, false, false);
      add(cab, box(0.8, 0.025, 0.025), M.steel, 0, 0.45, -0.39);
      // the person on the scale
      add(cab, box(0.3, 0.05, 0.26), M.pale, PERSON.x, 0.075, PERSON.z);
      person(cab, 0xd9849a).position.set(PERSON.x, PERSON.feet, PERSON.z);
      // the bottle on a shelf of the left wall, its hole towards the middle
      add(cab, box(0.22, 0.03, 0.2), mat(0xc39f72), -0.41, HOLE.y - 0.035, HOLE.z);
      add(cab, cyl(0.05, 0.05, 0.24, 18), M.glass, -0.42, HOLE.y + 0.1, HOLE.z, false, false);
      add(cab, cyl(0.046, 0.046, 0.15, 18), mat(0x5b9bd5, { transparent: true, opacity: 0.75 }), -0.42, HOLE.y + 0.055, HOLE.z, false);
      add(cab, cyl(0.022, 0.022, 0.035, 12), mat(0x3f6aa6), -0.42, HOLE.y + 0.24, HOLE.z);
      const drops = new T.InstancedMesh(new T.SphereGeometry(0.014, 8, 6), mat(0x4f8fd0), DROP_MAX); drops.count = 0; drops.frustumCulled = false; cab.add(drops);
      // the arrows: on the person (gravity, the scale's push, the inertial force) and the car's acceleration beside the shaft
      const AR = { g: arrowOf(cab, GREEN, 0.022), n: arrowOf(cab, BROWN, 0.022), i: dashedOf(cab, RED, 0.022), a: arrowOf(cab, ORANGE, 0.03) };
      const L = { list: labelOf(true, 0) }; L.list.keep = true;

      let ride = null, t = 0, water = [], spawn = 0, guessed = false;   // (guessed: a guess had been made when the ride began)
      const jetOf = (ge) => (ge < 0.05 ? '안 나옴' : ge > G + 0.05 ? '세게' : ge < G - 0.05 ? '약하게' : '보통');
      function stepWater(dt, a) {   // the jet, in the car: drops leave the hole at √(2g'h) and fall under g' = g + a
        const ge = G + a, out = ge > 0 ? Math.sqrt(2 * ge * HEAD) : 0, floor = (0.06 - HOLE.y) / S, wall = (0.5 - HOLE.x) / S;
        spawn += dt;
        while (spawn >= DROP_DT) { spawn -= DROP_DT; if (out > 0.02 && water.length < DROP_MAX) water.push({ x: out * spawn, y: -ge * spawn * spawn / 2, vx: out, vy: -ge * spawn }); }
        for (const d of water) { d.x += d.vx * dt; d.y += d.vy * dt - ge * dt * dt / 2; d.vy -= ge * dt; }
        water = water.filter((d) => d.y > floor && d.x < wall && d.y < 0.5);
      }
      function toStart() {
        ride = rideOf(ctx.values.ride, Number(ctx.values.acc) || 2); t = 0; water = []; spawn = 0;
        const a0 = rideAt(ride, 0).a;
        for (let k = 0; k < 60; k++) stepWater(1 / 60, a0);   // (the jet already running)
        for (const q of ['W', 'A']) ctx.traces[q].clear();
        record(true);
        ctx.seek(0); moved = true;
      }
      function record(gap = false) { const s = rideAt(ride, t); ctx.traces.W.add(t, Math.max(0, MASS * (G + s.a)), gap); ctx.traces.A.add(t, s.a, gap); }
      // (advanced) the record table: a row for each stage of the ride, as it ends while played
      const RIDE_NAME = { up: '위로', down: '아래로', fall: '자유 낙하', upstop: '위로 가다 멈춤' };
      const up = (x, d) => (Math.abs(x) * 10 ** d >= 0.5 && x > 0 ? '+' : '') + fix(x, d);   // (+ on what is upward, as the table's note says)
      function log(seg) {
        const ge = G + seg.a;
        ctx.tables.liftLog.add([RIDE_NAME[ctx.values.ride] || '', seg.name, up(seg.a, 1), String(Math.round(Math.max(0, MASS * ge))), up(-MASS * seg.a, 0), jetOf(ge)]);
      }
      function advance(dt) {
        if (t < 1e-9) guessed = Boolean(ctx.values.guess);
        const t0 = t;
        let left = Math.min(dt, ride.end - t);
        while (left > 1e-9) { const h = Math.min(left, 1 / 120); stepWater(h, rideAt(ride, t + h / 2).a); t += h; left -= h; }
        if (ctx.advanced) for (const seg of ride.segs) { const end = seg.t0 + seg.dur; if (t0 < end - 1e-9 && t >= end - 1e-9) log(seg); }
        record();
        if (t >= ride.end - 1e-9) {
          stopSoon = true;
          if (ctx.values.ride === 'fall' && guessed && ctx.values.guess && !answered) { answered = true; ctx.set('guess', ctx.values.guess); }   // (the answer of the prediction: its option is written anew)
        }
        moved = true;
      }
      const cabMiddle = () => [SX, cab.position.y + 0.6, 0];
      function draw() {
        const s = rideAt(ride, t), ge = G + s.a, W = Math.max(0, MASS * ge), inn = inside();
        cab.position.y = FLOOR0 + s.y * S;
        cable.visible = ctx.values.ride !== 'fall';
        const top = 7.9, low = cab.position.y + 1.25; cable.scale.y = top - low; cable.position.y = (top + low) / 2;
        piece.quaternion.identity(); piece.scale.set(1, 1, 1);
        water.forEach((d, k) => { piece.position.set(HOLE.x + d.x * S, HOLE.y + d.y * S, HOLE.z); piece.updateMatrix(); drops.setMatrixAt(k, piece.matrix); });
        drops.count = water.length; drops.instanceMatrix.needsUpdate = true;
        const fOn = !!ctx.values.force;
        setArrow(AR.g, new T.Vector3(PERSON.x - 0.02, PERSON.middle, PERSON.z + 0.12), new T.Vector3(0, -MASS * G * KF, 0), fOn);
        setArrow(AR.n, new T.Vector3(PERSON.x + 0.09, PERSON.feet, PERSON.z + 0.12), new T.Vector3(0, W * KF, 0), fOn);
        setArrow(AR.i, new T.Vector3(PERSON.x - 0.11, PERSON.middle, PERSON.z + 0.12), new T.Vector3(0, -MASS * s.a * KF, 0), fOn && inn);
        setArrow(AR.a, new T.Vector3(1.0, 0.6, 0), new T.Vector3(0, s.a * KA, 0), !!ctx.values.accel);
        cab.updateMatrixWorld(true);
        ctx.key(keyOf(AR, ['g', 'n', 'i', 'a']));
        const dir = (x) => (Math.abs(x) < 0.005 ? '' : x > 0 ? ' (위)' : ' (아래)');
        const lines = [`<b>${s.name}</b>`, `엘리베이터의 가속도 ${fix(Math.abs(s.a), 1)} m/s²${dir(s.a)}`, `엘리베이터의 속도 ${fix(Math.abs(s.v), 1)} m/s${dir(s.v)}`,
          `저울의 눈금 <b>${Math.round(W)} N</b> (멈춰 있을 때 ${Math.round(MASS * G)} N)`,
          ...(inn ? [`관성력 ${Math.round(Math.abs(MASS * s.a))} N${dir(-s.a)}`] : []),
          `물줄기: ${jetOf(ge)}`];
        name(L.list, !!ctx.values.numbers, cab.localToWorld(new T.Vector3(tall() ? 0 : 2.9, tall() ? 1.55 : 1.0, 0)), lines.join('<br>'));
        if (inn) view.look({ target: cabMiddle(), now: true });
      }
      return {
        g, toStart, advance, draw, ended: () => t >= ride.end - 1e-9, labels: Object.values(L),
        frame() { view.look(inside() ? { target: cabMiddle(), r: 7, now: true } : { target: [SX + (tall() ? 0 : 1.4), 3.9, 0], r: 14.5, phi: 1.45 }); },
        state: () => ({ ride, t, water: water.length }),
      };
    })();

    // ================= scene 1, the other arrangement: the car going round =================
    const car = (() => {
      const g = new T.Group(); world.add(g);
      const spin = new T.Group(); g.add(spin);   // the road and what stands round it: turned under the car, seen from inside
      const road = kit.canvasTexture(1024, 1024, (c, w) => {
        const k = w / 2 / 3.7;
        c.fillStyle = '#8d8f93'; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, TAU); c.fill();
        c.fillStyle = '#8fb26f'; c.beginPath(); c.arc(w / 2, w / 2, 2.3 * k, 0, TAU); c.fill();
        c.strokeStyle = '#f4f1e6'; c.lineWidth = 6; c.setLineDash([30, 26]); c.beginPath(); c.arc(w / 2, w / 2, TRACK * k, 0, TAU); c.stroke();
        c.setLineDash([]); c.lineWidth = 8; c.strokeStyle = '#e9e4d6';
        for (const r of [2.35, 3.62]) { c.beginPath(); c.arc(w / 2, w / 2, r * k, 0, TAU); c.stroke(); }
      });
      add(spin, cyl(3.7, 3.7, 0.04, 72), M.dark, 0, 0.02, 0);
      const top = add(spin, new T.CircleGeometry(3.7, 72), mat(0xffffff, { map: road }), 0, 0.045, 0, false); top.rotation.x = -Math.PI / 2;
      let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 7; k++) {   // trees on the island, cones by the road: to see the road turn
        const a = k / 7 * TAU + rnd() * 0.4, r = 0.8 + rnd() * 1.1;
        add(spin, cyl(0.04, 0.05, 0.2, 8), mat(0x7a5a3c), r * Math.sin(a), 0.14, r * Math.cos(a));
        add(spin, new T.ConeGeometry(0.2, 0.45, 12), mat(0x5f9a5c), r * Math.sin(a), 0.45, r * Math.cos(a));
      }
      for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; add(spin, new T.ConeGeometry(0.07, 0.18, 12), mat(0xe0702f), 3.75 * Math.sin(a), 0.13, 3.75 * Math.cos(a)); }
      // the car: drawn 1.3 units long (a 1:50 model would be 0.9), a clear cabin with the doll hanging from the roof
      const body = new T.Group(); g.add(body);
      add(body, box(1.3, 0.2, 0.6), mat(0xc8443a), 0, 0.2, 0);
      add(body, box(0.75, 0.26, 0.56), M.glass, -0.05, 0.43, 0, false, false);
      add(body, box(0.75, 0.03, 0.56), mat(0xb03a31), -0.05, 0.575, 0);
      for (const x of [-0.42, 0.42]) for (const z of [-0.3, 0.3]) add(body, cyl(0.11, 0.11, 0.08, 16), M.dark, x, 0.11, z).rotation.x = Math.PI / 2;
      const driver = person(body, 0x5b6b8c); driver.scale.setScalar(0.42); driver.position.set(0.1, 0.3, 0.12);
      const STRING = 0.18,   // (the 1 kg doll of the advanced mode, 0.077 across, hangs clear of the body below and the glass at the side)
        pivot = new T.Group(); pivot.position.set(-0.05, 0.56, 0); body.add(pivot);
      add(pivot, cyl(0.004, 0.004, STRING, 6), M.dark, 0, -STRING / 2, 0, false);
      const doll = add(pivot, new T.SphereGeometry(0.045, 14, 10), mat(0xf2c14e), 0, -STRING, 0);
      const AR = { g: arrowOf(g, GREEN, 0.02), t: arrowOf(g, BLUE, 0.02), net: arrowOf(g, PURPLE, 0.024), c: dashedOf(g, RED, 0.02), a: arrowOf(g, ORANGE, 0.028) };
      const L = { list: labelOf(true, 0) }; L.list.keep = true;
      let phi = 0;
      const speed = () => Number(ctx.values.speed) || 0;
      return {
        g, labels: Object.values(L),
        toStart() { phi = 0; ctx.seek(0); moved = true; },
        advance(dt) { phi = (phi + speed() / CIRCLE * dt) % TAU; moved = true; },
        ended: () => false,
        draw() {
          // (advanced: the doll's mass chosen — the arrows drawn smaller, KD_ADV for every mass, so they stay in proportion)
          const adv = ctx.advanced, m = adv ? Number(ctx.values.dollM) || DOLL_M : DOLL_M, KD = adv ? KD_ADV : KD_BASIC;
          doll.scale.setScalar(Math.cbrt(m / DOLL_M));   // (a heavier doll of the same stuff: larger)
          const inn = inside(), v = speed(), ac = v * v / CIRCLE, th = Math.atan(ac / G), at = inn ? 0 : phi;
          spin.rotation.y = inn ? -phi : 0;
          body.position.set(TRACK * Math.sin(at), 0, TRACK * Math.cos(at)); body.rotation.y = at;
          pivot.rotation.x = -th;   // (leaning outward: the car's own +z)
          g.updateMatrixWorld(true);
          const bob = doll.getWorldPosition(new T.Vector3()), top = pivot.getWorldPosition(new T.Vector3());
          const out = new T.Vector3(Math.sin(at), 0, Math.cos(at)), w = m * G, fOn = !!ctx.values.force;
          const gv = new T.Vector3(0, -w * KD, 0), tv = top.clone().sub(bob).normalize().multiplyScalar(w / Math.cos(th) * KD), cv = out.clone().multiplyScalar(w * Math.tan(th) * KD);
          setArrow(AR.g, bob, gv, fOn); setArrow(AR.t, bob, tv, fOn);
          setArrow(AR.net, bob, cv.clone().negate(), fOn && !inn && v > 0);
          setArrow(AR.c, bob, cv, fOn && inn && v > 0);
          setArrow(AR.a, body.position.clone().add(new T.Vector3(0, 0.75, 0)), out.clone().multiplyScalar(-ac * 0.1), !!ctx.values.accel && !inn && v > 0);
          ctx.key(keyOf(AR, ['g', 't', 'net', 'c', 'a']));
          const lines = [`자동차의 속력 ${v} m/s (${Math.round(v * 3.6)} km/h)`, `원의 반지름 ${CIRCLE} m`, `구심 가속도 ${fix(ac, 2)} m/s²`,
            `인형이 기운 각 ${fix(th / RAD, 1)}°`, ...(adv ? [`인형의 질량 ${fix(m, 1)} kg`] : []), `인형의 무게 ${fix(w, 2)} N`, ...(inn ? [`원심력 ${fix(m * ac, 2)} N (바깥쪽)`] : adv ? [`합력 (구심력) ${fix(m * ac, 2)} N (안쪽)`] : []),
            ...(adv && v > 0 ? [squat() ? `질량을 바꿔도 중력(중력 질량에 비례)과 ${inn ? '원심력' : '구심력'}(관성 질량에 비례)이<br>같은 비율로 바뀌어 기운 각이 같습니다`   // (a phone held sideways: a line fewer)
              : `질량을 바꿔도 중력(중력 질량에 비례)과<br>${inn ? '원심력' : '구심력'}(관성 질량에 비례)이 같은 비율로 바뀌어<br>기운 각이 같습니다`] : [])];
          name(L.list, !!ctx.values.numbers, inn ? (tall() ? new T.Vector3(0, 1.75, TRACK) : new T.Vector3(1.4, 0.9, 1.3)) : tall() ? new T.Vector3(0, 0.1, -3.8) : new T.Vector3(5.6, 0.2, 0), lines.join('<br>'));
        },
        frame() {
          // (upright, inside: the list higher over the car and the car lower, so the tension of a heavy doll at full speed (advanced) stays clear of it)
          const low = tall() ? Math.min(1, Math.max(0, (812 - innerHeight) / 145)) : 0;   // (a short upright screen: the car lower still)
          view.look(inside() ? { target: [0, tall() ? 0.8 + 0.5 * low : 0.45, TRACK], r: tall() ? 6.6 + 0.6 * low : 6, theta: -Math.PI / 2, phi: 1.2 } : { target: [tall() ? 0 : 1.2, 0.4, 0.3], r: 12, theta: 0, phi: 0.85 });
        },
        state: () => ({ phi }),
      };
    })();

    // ================= scene 2: the spaceship =================
    // the starry sky: the standing board of scene 2 and the flat board of scenes 3 and 4
    const stars = kit.canvasTexture(2048, 1024, (c, w, h) => {
      const grd = c.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.6);
      grd.addColorStop(0, '#1b2452'); grd.addColorStop(0.55, '#10173a'); grd.addColorStop(1, '#080c22');
      c.fillStyle = grd; c.fillRect(0, 0, w, h);
      let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 900; k++) {
        const x = rnd() * w, y = rnd() * h, big = rnd() < 0.06, r = big ? 1.6 + rnd() * 1.4 : 0.5 + rnd() * 0.9;
        c.fillStyle = `rgba(${rnd() < 0.2 ? '200,215,255' : '255,255,255'},${0.35 + rnd() * 0.6})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      }
    });
    const ship = (() => {
      const g = new T.Group(); world.add(g);
      const skyTex = kit.canvasTexture(64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fcbf2'); gr.addColorStop(1, '#eaf4fb'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
      const space = new T.Group(), ground = new T.Group(); g.add(space, ground);
      add(space, box(14, 7, 0.1), new T.MeshBasicMaterial({ map: stars }), 0, 3.6, -2.4, false, false);
      add(ground, box(14, 7, 0.1), new T.MeshBasicMaterial({ map: skyTex }), 0, 3.6, -2.4, false, false);
      for (const grp of [space, ground]) add(grp, box(14.2, 0.2, 0.6), M.dark, 0, 0.1, -2.4);
      add(ground, box(10, Y_SHIP - 0.06, 3.6), mat(0x9b7b55), 0, (Y_SHIP - 0.06) / 2, -0.4);
      add(ground, box(10, 0.06, 3.6), mat(0x7fa65a), 0, Y_SHIP - 0.03, -0.4);
      // the ship: a clear hull, a nose, an engine with a flame; the laser and the launcher on the left wall, the screen on the right
      const sh = new T.Group(); g.add(sh);
      const hull = box(HULL.w, HULL.h, HULL.d);
      add(sh, hull, new T.MeshStandardMaterial({ color: 0xbcd6ee, transparent: true, opacity: 0.16, roughness: 0.2, depthWrite: false }), 0, HULL.h / 2, 0, false, false);
      const edges = new T.LineSegments(new T.EdgesGeometry(hull), new T.LineBasicMaterial({ color: 0x5b6b8c })); edges.position.y = HULL.h / 2; sh.add(edges);
      add(sh, box(HULL.w, 0.06, HULL.d), mat(0xd9dde3), 0, 0.03, 0);
      const nose = add(sh, new T.ConeGeometry(HULL.w / Math.SQRT2, 1.2, 4), mat(0xe9ecef), 0, HULL.h + 0.6, 0); nose.rotation.y = Math.PI / 4; nose.scale.z = HULL.d / HULL.w;
      add(sh, cyl(0.42, 0.6, 0.35, 20), M.dark, 0, -0.175, 0);
      const flame = add(sh, new T.ConeGeometry(0.4, 1, 18), kit.glow(0xffa64d), 0, -0.85, 0, false, false); flame.rotation.x = Math.PI;
      add(sh, box(0.16, 0.14, 0.16), M.dark, SHOT.x - 0.08, SHOT.y, SHOT.light);
      add(sh, box(0.02, 0.06, 0.06), kit.glow(0xff4a3a), SHOT.x + 0.005, SHOT.y, SHOT.light, false, false);
      add(sh, cyl(0.06, 0.06, 0.22, 14), mat(0x8a8f99), SHOT.x - 0.06, SHOT.y, SHOT.ball).rotation.z = Math.PI / 2;
      const screenTex = kit.canvasTexture(256, 512, (c, w, h) => {
        c.fillStyle = '#f7f4ec'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7a8399'; c.lineWidth = 2;
        for (let k = 0; k <= 26; k++) { const y = h * k / 26; c.beginPath(); c.moveTo(k % 5 ? w * 0.6 : w * 0.35, y); c.lineTo(w, y); c.stroke(); }
      });
      const screen = add(sh, box(0.04, 2.6, 1.2), mat(0xffffff, { map: screenTex }), SCREEN_X + 0.02, 1.6, 0); screen.rotation.y = Math.PI;
      add(sh, box(0.012, 0.012, 1.2), new T.MeshBasicMaterial({ color: 0xe3c26b }), SCREEN_X - 0.001, SHOT.y, 0, false, false);
      const photon = add(g, new T.SphereGeometry(0.05, 14, 10), kit.glow(0xff3b2f), 0, 0, 0, false, false);
      const spotL = add(sh, new T.CircleGeometry(0.06, 20), kit.glow(0xff3b2f), SCREEN_X - 0.005, 0, SHOT.light, false, false); spotL.rotation.y = -Math.PI / 2;
      const ball = add(g, new T.SphereGeometry(0.07, 18, 12), mat(0xf0a030), 0, 0, 0);
      const lightPath = pathOf(g, 0xff3b2f, 0.018, 80);
      const dots = new T.InstancedMesh(new T.SphereGeometry(0.06, 12, 8), new T.MeshBasicMaterial({ color: 0xf0a030, transparent: true, opacity: 0.55, depthWrite: false }), 20);
      dots.count = 0; dots.frustumCulled = false; g.add(dots);
      const accArrow = arrowOf(g, ORANGE, 0.035);
      const L = { list: labelOf(true, -0.01) }; L.list.keep = true;

      let tau = 0;   // model seconds since the shot
      // (advanced: the ball thrown as fast as the light — the same way down: in the ship, a thing's fall depends on its speed
      // (and the ship's acceleration), not on its mass)
      const fast = () => ctx.advanced && !!ctx.values.fastBall;
      const vB = () => (fast() ? C_MODEL : V_BALL), tB = () => (SCREEN_X - SHOT.x) / (vB() * 10);   // the ball's speed; when it reaches the screen
      const space_ = () => isSpace(ctx.values);
      const A = () => (space_() ? (Number(ctx.values.sacc) || 0) * G : 0);   // the ship's acceleration (m/s²)
      const Aeff = () => (space_() ? A() : G);                               // how fast things fall in the ship, seen from inside
      const shipY = (t) => Y_SHIP + A() * t * t / 2 * 10;
      const rel = (t, speed) => new T.Vector3(SHOT.x + speed * t * 10, SHOT.y - Aeff() * t * t / 2 * 10, 0);   // in the ship (units), from its floor
      // where a thing that was at rel(ti) at the time ti is drawn now: outside, where it was in the room; inside, where it is in the ship
      const placed = (ti, speed, z) => { const p = rel(ti, speed); p.y += inside() && space_() ? shipY(tau) : shipY(ti); p.z = z; return p; };
      function record(gap = false) {
        const fall = (t) => Aeff() * t * t / 2 * 100;
        if (tau <= tL + 1e-9 || gap) ctx.traces.dl.add(Math.min(tau, tL), fall(Math.min(tau, tL)), gap);
        ctx.traces.db.add(Math.min(tau, tB()), fall(Math.min(tau, tB())), gap);
      }
      const realFall = () => Aeff() * ((SCREEN_X - SHOT.x) / 10 / C_REAL) ** 2 / 2;   // m: how far real light falls across the ship
      function log() {
        const fall = (t) => fix(Aeff() * t * t / 2 * 100, 2);
        ctx.tables.shipLog.add([space_() ? '우주 공간' : '지표면', fix(A() / G, 2), String(vB()), fall(tL), fall(tB()), Aeff() > 0 ? sci(realFall()) : '0']);
      }
      return {
        g, labels: Object.values(L),
        toStart() { tau = 0; for (const q of ['dl', 'db']) ctx.traces[q].clear(); record(true); ctx.seek(0); moved = true; },
        advance(dt) {
          const was = tau;
          tau = Math.min(tB() + 0.01, tau + dt * SLOW); record();
          if (was < tL && tau > tL + 1e-9) ctx.traces.dl.add(tL, Aeff() * tL * tL / 2 * 100);   // (the light's line ends where it reaches the screen — the reviewer, 2026-12-06)
          if (ctx.advanced && was < tB() && tau >= tB()) log();   // (advanced) the ball has reached the screen: a row of the record table
          if (tau >= tB() + 0.01 - 1e-9) stopSoon = true;
          moved = true;
        },
        ended: () => tau >= tB() + 0.01 - 1e-9,
        draw() {
          const sp = space_(), inn = inside() && sp;
          space.visible = sp; ground.visible = !sp;
          sh.position.y = shipY(tau);
          flame.visible = sp && A() > 0; flame.scale.set(1, 0.4 + 0.4 * A() / G, 1);
          const tl = Math.min(tau, tL), pts = [];
          for (let k = 0; k <= 40; k++) pts.push(placed(tl * k / 40, C_MODEL, SHOT.light));
          setPath(lightPath, tau > 0 ? pts : []);
          photon.visible = tau > 0 && tau < tL; photon.position.copy(placed(tl, C_MODEL, SHOT.light));
          spotL.visible = tau >= tL; spotL.position.y = rel(tL, C_MODEL).y;
          ball.position.copy(placed(Math.min(tau, tB()), vB(), SHOT.ball));
          const marks = [];
          if (ctx.values.marks) for (let ti = DOT_DT; ti < Math.min(tau, tB()) - 1e-6; ti += DOT_DT) marks.push(placed(ti, vB(), SHOT.ball));
          setDots(dots, marks);
          setArrow(accArrow, new T.Vector3(-2.1, sh.position.y + 1.2, 0), new T.Vector3(0, A() / G * KS, 0), !!ctx.values.accel && sp);
          ctx.key(accArrow.visible ? [KEY.a] : []);
          const dl = Aeff() * tl * tl / 2 * 100, db = Aeff() * Math.min(tau, tB()) ** 2 / 2 * 100;
          const real = realFall();
          const lines = [sp ? `우주선의 가속도 ${fix(A() / G, 2)} g (${fix(A(), 1)} m/s², 위)` : `중력 가속도 ${fix(G, 1)} m/s²`,
            `빛이 떨어진 거리 <b>${fix(dl, 2)} cm</b>`, `공이 떨어진 거리 <b>${fix(db, 2)} cm</b>`, '(우주선 안에서 잰 값)',
            ...(Aeff() > 0 ? [`실제 빛이라면 ${sci(real)} m`] : []),
            ...(fast() ? [`공의 속력 ${vB()} m/s (그린 빛과 같음)`] : []),
            ...(fast() && Aeff() > 0 ? [`우주선 안에서 떨어지는 길은 질량과 상관없이<br>처음 속력으로 정해집니다.${tall() ? '<br>' : ' '}그래서 질량이 없는 빛도 휩니다`] : [])];
          name(L.list, !!ctx.values.numbers, tall() ? new T.Vector3(0, sh.position.y - 1.4, 0.8) : new T.Vector3(4.6, sh.position.y + 3.9, 0), lines.join('<br>'));
          if (inn) view.look({ target: [0, sh.position.y + 1.6, 0], now: true });
        },
        frame() { view.look(inside() && space_() ? { target: [0, shipY(tau) + 1.6, 0], r: 11, now: true } : { target: [tall() ? 0 : 1, 2.9, 0], r: 12.5, theta: 0, phi: 1.38 }); },
        state: () => ({ tau, tL, tB: tB() }),
      };
    })();

    // ================= scene 1, the third arrangement: two closed elevators (figures I-38 and I-39) =================
    // Two cars alike, side by side, each with a person on a scale, a bottle with a hole and a ball in hand. One is on the
    // Earth, the other far out in space; which is which is shuffled, and the walls hide the outside until "밖을 보기".
    // Inside, everything goes as under one pull g' — g (on the ground at rest / pushed at g in space) or 0 (falling freely /
    // at rest in space) — so the two show the same: the reviewer (2026-12-06), the cars stand still on the screen, only what
    // is behind them changes. Drawn 1:10 (one unit is 1 m).
    const pair = (() => {
      const g = new T.Group(); world.add(g);
      const FREE_T = 3;                                   // s: the free fall seen (19.6 → 29.4 m/s past the building)
      const Y0 = 0.8, CW = 2.2, CH = 2.4, CD = 1.6, CX = 1.6, BOARD = { w: 3.05, h: 4.1, z: -1.35 };
      const KF2 = 0.0012, KA2 = 0.08;                     // 1000 N is 1.2 units (1.2 m); 1 m/s² is 8 cm
      const P2 = { x: 0.45, z: 0.05, feet: 0.16, middle: 1.12 };
      const HOLE2 = { x: -0.8, y: 0.95, z: -0.3 }, BALL_R = 0.07, BALL0 = { x: 0.24, y: 0.9, z: 0.1 }, FLOOR2 = 0.06;
      const facade = kit.canvasTexture(256, 256, (c, w, h) => {   // a wall of windows, repeating upward (seen falling past)
        c.fillStyle = '#d9c7a8'; c.fillRect(0, 0, w, h);
        for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { c.fillStyle = (r + k) % 3 ? '#7f9bb8' : '#a9c1d8'; c.fillRect(18 + k * 60, 14 + r * 64, 40, 40); }
        c.fillStyle = '#bba989'; for (let r = 0; r < 4; r++) c.fillRect(0, 60 + r * 64, w, 4);
      });
      facade.wrapS = facade.wrapT = T.RepeatWrapping; facade.repeat.set(1, 1.5);
      const shutM = mat(0x9aa0a8), wallM = mat(0xe9dfcc), boardShut = mat(0x8c9198);
      const cabs = [0, 1].map((k) => {
        const x = k ? CX : -CX, c = { side: new T.Group() };
        g.add(c.side);
        // behind: a board for each car (shut grey; the building's wall; the stars), and what holds it up
        c.boardShut = add(c.side, box(BOARD.w, BOARD.h, 0.08), boardShut, x, 0.2 + BOARD.h / 2, BOARD.z, false, false);
        c.boardEarth = add(c.side, box(BOARD.w, BOARD.h, 0.08), new T.MeshBasicMaterial({ map: facade }), x, 0.2 + BOARD.h / 2, BOARD.z, false, false);   // (one texture: only one car is on the Earth)
        c.boardSpace = add(c.side, box(BOARD.w, BOARD.h, 0.08), new T.MeshBasicMaterial({ map: stars }), x, 0.2 + BOARD.h / 2, BOARD.z, false, false);
        c.base = add(c.side, box(CW + 0.2, Y0, CD + 0.2), shutM, x, Y0 / 2, 0);                  // (shut: the same stand under both)
        c.ground = new T.Group(); c.side.add(c.ground);
        add(c.ground, box(BOARD.w, Y0 - 0.06, CD + 1.2), mat(0x9b7b55), x, (Y0 - 0.06) / 2, -0.35);
        add(c.ground, box(BOARD.w, 0.06, CD + 1.2), mat(0x7fa65a), x, Y0 - 0.03, -0.35);
        c.flame = add(c.side, new T.ConeGeometry(0.38, 0.5, 18), kit.glow(0xffa64d), x, Y0 - 0.5, 0, false, false); c.flame.rotation.x = Math.PI;
        c.nozzle = add(c.side, cyl(0.35, 0.5, 0.25, 20), M.dark, x, Y0 - 0.12, 0);
        // the car: floor, roof, back and side walls (shut: plain; open: clear), the front open to us
        const cab = new T.Group(); cab.position.set(x, Y0, 0); c.side.add(cab); c.cab = cab;
        add(cab, box(CW, FLOOR2, CD), mat(0x8c7b66), 0, FLOOR2 / 2, 0);
        add(cab, box(CW, 0.06, CD), mat(0xd8d2c6), 0, CH - 0.03, 0);
        add(cab, box(1, 0.02, 0.5), kit.glow(0xfff8e0), 0, CH - 0.07, 0, false, false);
        c.walls = [add(cab, box(CW, CH, 0.05), wallM, 0, CH / 2, -CD / 2 + 0.025), add(cab, box(0.05, CH, CD), wallM, -CW / 2 + 0.025, CH / 2, 0), add(cab, box(0.05, CH, CD), wallM, CW / 2 - 0.025, CH / 2, 0)];
        c.glass = [add(cab, box(CW, CH, 0.05), M.glass, 0, CH / 2, -CD / 2 + 0.025, false, false), add(cab, box(0.05, CH, CD), M.glass, -CW / 2 + 0.025, CH / 2, 0, false, false), add(cab, box(0.05, CH, CD), M.glass, CW / 2 - 0.025, CH / 2, 0, false, false)];
        // the person on the scale, the bottle on a shelf of the left wall (its hole towards the middle), the ball
        add(cab, box(0.6, 0.1, 0.52), M.pale, P2.x, FLOOR2 + 0.05, P2.z);
        const who = person(cab, 0xd9849a); who.scale.setScalar(2); who.position.set(P2.x, P2.feet, P2.z);
        add(cab, box(0.4, 0.05, 0.4), mat(0xc39f72), HOLE2.x + 0.05, HOLE2.y - 0.07, HOLE2.z);
        add(cab, cyl(0.1, 0.1, 0.48, 18), M.glass, HOLE2.x, HOLE2.y + 0.2, HOLE2.z, false, false);
        add(cab, cyl(0.092, 0.092, 0.3, 18), mat(0x5b9bd5, { transparent: true, opacity: 0.75 }), HOLE2.x, HOLE2.y + 0.11, HOLE2.z, false);
        add(cab, cyl(0.044, 0.044, 0.07, 12), mat(0x3f6aa6), HOLE2.x, HOLE2.y + 0.48, HOLE2.z);
        c.drops = new T.InstancedMesh(new T.SphereGeometry(0.025, 8, 6), mat(0x4f8fd0), DROP_MAX); c.drops.count = 0; c.drops.frustumCulled = false; cab.add(c.drops);
        c.ball = add(cab, new T.SphereGeometry(BALL_R, 18, 12), mat(0xf0a030), BALL0.x, BALL0.y, BALL0.z);
        c.AR = { n: arrowOf(cab, BROWN, 0.035), q: arrowOf(cab, 0x8f949c, 0.035), g: arrowOf(cab, GREEN, 0.035), i: dashedOf(cab, RED, 0.035), a: arrowOf(c.side, ORANGE, 0.045) };
        c.name = labelOf(false, 0);
        return c;
      });
      const L = { list: labelOf(true, -0.01) }; L.list.keep = true;   // (hanging down from its point)
      const kind = () => (ctx.values.pairKind === 'free' ? 'free' : 'rest');
      const open = () => Boolean(ctx.values.reveal);
      const pull = () => (kind() === 'free' ? 0 : G);   // g' inside, the same in both cars
      let earthLeft = true, t = 0, water = [], spawn = 0, ballAt = null, ballV = 0, landed = null;
      function stepWater(dt) {   // the jet, in a car: drops leave the hole at √(2g'h) and fall under g'
        const ge = pull(), out = ge > 0 ? Math.sqrt(2 * ge * HEAD) : 0, floor = FLOOR2 - HOLE2.y, wall = P2.x - 0.35 - HOLE2.x;
        spawn += dt;
        while (spawn >= DROP_DT) { spawn -= DROP_DT; if (out > 0.02 && water.length < DROP_MAX) water.push({ x: out * spawn, y: -ge * spawn * spawn / 2, vx: out, vy: -ge * spawn }); }
        for (const d of water) { d.x += d.vx * dt; d.y += d.vy * dt - ge * dt * dt / 2; d.vy -= ge * dt; }
        water = water.filter((d) => d.y > floor && d.x < wall);
      }
      function stepBall(dt) {
        if (ballAt === null || landed !== null) return;
        const ge = pull(), low = FLOOR2 + BALL_R;
        ballAt += ballV * dt - ge * dt * dt / 2; ballV -= ge * dt;
        if (ballAt <= low) { landed = Math.sqrt(2 * (BALL0.y - low) / ge); ballAt = low; ballV = 0; }   // (from rest at BALL0.y, under a steady g')
      }
      return {
        g, labels: [L.list, ...cabs.map((c) => c.name)],
        toStart() {
          t = 0; water = []; spawn = 0; ballAt = null; ballV = 0; landed = null;
          for (let k = 0; k < 60; k++) stepWater(1 / 60);   // (the jet already running)
          ctx.seek(0); moved = true;
        },
        fresh() { this.toStart(); earthLeft = Math.random() < 0.5; if (ctx.values.reveal) ctx.set('reveal', false); },   // shuffled and shut
        drop() { ballAt = BALL0.y; ballV = 0; landed = null; moved = true; },   // (again: back in the hand and let go)
        advance(dt) {
          let left = dt;
          if (kind() === 'free') left = Math.min(left, FREE_T - t);   // (falling freely: seen for 3 s)
          while (left > 1e-9) { const h = Math.min(left, 1 / 120); stepWater(h); stepBall(h); t += h; left -= h; }
          if (this.ended()) stopSoon = true;
          moved = true;
        },
        ended: () => kind() === 'free' && t >= FREE_T - 1e-9,
        draw() {
          const op = open(), fr = kind() === 'free', ge = pull(), W = MASS * ge, fOn = !!ctx.values.force, aOn = !!ctx.values.accel;
          const shown = { n: false, q: false, g: false, i: false, a: false };
          cabs.forEach((c, k) => {
            const earth = (k === 0) === earthLeft;
            c.boardShut.visible = !op; c.boardEarth.visible = op && earth; c.boardSpace.visible = op && !earth;
            c.base.visible = !op; c.ground.visible = op && earth && !fr;
            c.flame.visible = op && !earth && !fr; c.nozzle.visible = op && !earth;
            for (const w of c.walls) w.visible = !op;
            for (const w of c.glass) w.visible = op;
            // falling past the building: the wall goes up ½ g t² (t over again every 2 s)
            if (earth) facade.offset.y = op && fr ? -(G * t * t / 2) / BOARD.h * facade.repeat.y % 1 : 0;
            // the jet and the ball
            piece.quaternion.identity(); piece.scale.set(1, 1, 1);
            water.forEach((d, j) => { piece.position.set(HOLE2.x + d.x, HOLE2.y + d.y, HOLE2.z); piece.updateMatrix(); c.drops.setMatrixAt(j, piece.matrix); });
            c.drops.count = water.length; c.drops.instanceMatrix.needsUpdate = true;
            c.ball.position.set(BALL0.x, ballAt === null ? BALL0.y : ballAt, BALL0.z);
            // the forces on the person: the scale's push; shut, a grey pull "gravity? the inertial force?"; open, named
            const mid = new T.Vector3(P2.x - 0.05, P2.middle, P2.z + 0.3), down = new T.Vector3(0, -MASS * G * KF2, 0);
            setArrow(c.AR.n, new T.Vector3(P2.x + 0.22, P2.feet, P2.z + 0.3), new T.Vector3(0, W * KF2, 0), fOn && W > 0);
            setArrow(c.AR.q, mid, down, fOn && !op && !fr);
            setArrow(c.AR.g, mid, down, fOn && op && earth);
            setArrow(c.AR.i, new T.Vector3(P2.x + 0.09, P2.middle, P2.z + 0.3), down.clone().multiplyScalar(fr ? -1 : 1), fOn && op && (fr ? earth : !earth));
            // the car's acceleration, open: up at g, pushed in space; down at g, falling on the Earth
            const ax = (k === 0 ? -CX : CX) + CW / 2 + 0.25;   // (on the right of each car: the left of the screen has the menu)
            setArrow(c.AR.a, new T.Vector3(ax, Y0 + CH / 2, 0), new T.Vector3(0, (fr ? -G : G) * KA2, 0), aOn && op && (fr ? earth : !earth));
            for (const key of Object.keys(shown)) shown[key] = shown[key] || c.AR[key].visible;
            const where = !op ? '' : earth ? (fr ? ': 지표면에서 자유 낙하' : ': 지표면에 정지') : (fr ? ': 우주에 정지' : ': 우주에서 가속');
            name(c.name, true, new T.Vector3(k ? CX : -CX, Y0 + CH + 0.15, 0), `<b>${k ? 'B' : 'A'}</b>${where}`);
          });
          ctx.key([['n', KEY.n], ['q', KEY.q], ['g', KEY.g], ['i', KEY.i], ['a', KEY.a]].filter(([k]) => shown[k]).map(([, one]) => one));
          // the values: one list for both (they are the same while shut)
          const ball = ballAt === null ? '손에 있음' : ge === 0 ? '떠 있음' : landed !== null ? `놓고 ${fix(landed, 2)} s 뒤 바닥` : '떨어지는 중';
          const jet = ge > 0 ? '나옴' : '안 나옴';
          const row = (head, a, b) => `<tr><td>${head}</td><td style="padding: 0 0.6em">${a}</td><td>${b}</td></tr>`;
          const place = (earth) => (earth ? (fr ? '지표면 (자유 낙하)' : '지표면 (정지)') : (fr ? '우주 (정지)' : '우주 (g로 가속)'));
          const rows = [row('', '<b>A</b>', '<b>B</b>'), row('저울의 눈금', `${Math.round(W)} N`, `${Math.round(W)} N`), row('물줄기', jet, jet), row('공', ball, ball),
            ...(op && !squat() ? [row('있는 곳', place(earthLeft), place(!earthLeft))] : [])];   // (a phone held sideways: the names say it)
          const end = op ? (fr ? '안에서 보면 중력과 관성력이 평형을 이루어<br>우주에 떠 있을 때처럼 중력을 느끼지 못합니다' : '저울의 눈금이 중력 때문인지 관성력 때문인지<br>안에서는 구별할 수 없습니다')
            : '엘리베이터 안에서 잰 값은<br>A와 B가 같습니다';
          name(L.list, !!ctx.values.numbers, tall() ? new T.Vector3(0, -0.1, 1.2) : new T.Vector3(CX + CW / 2 + 2.6, Y0 + CH * (squat() ? 0.66 : 0.9), 0)   /* (a phone held sideways: under the names) */,
            `<table style="border-collapse: collapse">${rows.join('')}</table>${end}`);
        },
        frame() { view.look(tall() ? { target: [0, Y0 + 0.2, 0], r: 17, theta: 0, phi: 1.42 } : squat() ? { target: [3.6, Y0 + 0.9, 0], r: 13.5, theta: 0, phi: 1.45 } : { target: [1.2, Y0 + 1.3, 0], r: 10.5, theta: 0, phi: 1.45 }); },
        state: () => ({ earthLeft, t, water: water.length, ballAt, landed }),
      };
    })();

    // ---------- out in space: a dark sky and stars all round instead of the room (points: sharp at any size) ----------
    const roomBack = view.scene.background, spaceBack = new T.Color(0x05070f);
    const sky = (() => {
      const N = 2600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
      let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < N; k++) {
        const u = rnd() * 2 - 1, a = rnd() * TAU, r = 90, w = Math.sqrt(1 - u * u), lum = 0.35 + 0.65 * rnd() ** 3, warm = rnd();
        pos.set([r * w * Math.cos(a), r * u, r * w * Math.sin(a)], k * 3);
        col.set([lum * (warm > 0.7 ? 1 : 0.85), lum * 0.92, lum * (warm > 0.7 ? 0.8 : 1)], k * 3);
      }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
      const p = new T.Points(geo, new T.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, toneMapped: false, depthWrite: false }));
      p.visible = false; p.frustumCulled = false; view.scene.add(p); return p;
    })();
    function inSpace(on) {
      for (const o of roomParts) o.visible = !on;
      for (const o of benchParts) o.visible = !on;
      view.scene.background = on ? spaceBack : roomBack; sky.visible = on;
    }
    function galaxyTexture() {   // a spiral galaxy as photographs show one: a yellowish middle, bluish arms of stars, a few pink clouds
      return kit.canvasTexture(512, 512, (c, w) => {
        const m = w / 2; let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const halo = c.createRadialGradient(m, m, 0, m, m, m * 0.95);
        halo.addColorStop(0, 'rgba(255, 244, 222, 1)'); halo.addColorStop(0.07, 'rgba(255, 226, 170, 0.95)'); halo.addColorStop(0.22, 'rgba(230, 200, 160, 0.4)');
        halo.addColorStop(0.55, 'rgba(150, 165, 210, 0.2)'); halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        c.fillStyle = halo; c.fillRect(0, 0, w, w);
        for (let arm = 0; arm < 2; arm++) for (let k = 0; k < 2600; k++) {
          const t = rnd(), r = m * (0.1 + 0.82 * t), a = arm * Math.PI + 3.2 * Math.log(1 + 4 * t) + (rnd() - 0.5) * 0.5;
          const x = m + r * Math.cos(a) + (rnd() - 0.5) * m * 0.06, y = m + r * Math.sin(a) + (rnd() - 0.5) * m * 0.06, hot = rnd() < 0.12;
          c.fillStyle = hot ? `rgba(255, 190, 210, ${0.7 * (1 - t * 0.6)})` : `rgba(190, 210, 255, ${0.55 * (1 - t * 0.6)})`;
          c.beginPath(); c.arc(x, y, (hot ? 2.6 : 1.7) * (1.2 - t * 0.5), 0, TAU); c.fill();
        }
      });
    }
    const LIGHT = 0xf3c55a, SEEN = 0xe8ecf5, FAN = 0xa9c4ff, NEWT = 0x6fd6b8;   // NEWT: the light's way worked out by Newtonian mechanics (advanced)
    const thin = (pts, most = 240) => { const step = Math.ceil(pts.length / most); return pts.filter((q, i) => i % step === 0 || i === pts.length - 1); };
    const glowOf = (color, opacity = 1) => new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });

    // ================= scene 3: light bent by a heavy body — out in space, the source, the body and the Earth floating =================
    // Worked in the plane holding the line through the source and the body (x) and the Earth: the source at (XS, 0), the
    // body at (B.x, 0), the Earth at (XE, rho), rho ≥ 0. The source and the body stay; the Earth is moved in the plane x = XE,
    // across the line (basic: level only, turn 0 or π; advanced: any way round, turn a, from +z towards +y).
    // Round that line every way is alike, so a way of light found in the plane is turned by a round it (and every way: the ring).
    const lens = (() => {
      const g = new T.Group(); world.add(g);
      const P = (x, z, y = YL) => new T.Vector3(x, y, z);
      const turned = (x, r, a) => new T.Vector3(x, YL + r * Math.sin(a), r * Math.cos(a));   // a point of the plane turned by a round the line
      const star = add(g, new T.SphereGeometry(0.13, 16, 12), glowOf(0xfff2c8), XS, YL, 0, false, false);
      const galaxyTex = galaxyTexture();
      const spriteOf = (w, h, x, turn) => { const one = new T.Sprite(new T.SpriteMaterial({ map: galaxyTex, blending: T.AdditiveBlending, transparent: true, depthWrite: false, rotation: turn })); one.scale.set(w, h, 1); one.position.set(x, YL, 0); g.add(one); return one; };
      const far = spriteOf(SRC_R * 2.1, SRC_R * 1.4, XS, -0.5);   // (the picture's disk fills 0.95 of it)
      const seen = [0, 1].map(() => add(g, new T.SphereGeometry(0.13, 16, 12), glowOf(0xfff2c8, 0.5), XS, YL, 0, false, false));
      const earth = add(g, new T.SphereGeometry(0.22, 24, 16), mat(0x3d7fd1), XE, YL, 0);
      const sun = add(g, new T.SphereGeometry(LENS.sun.size, 40, 24), glowOf(0xffc94a), LENS.sun.x, YL, 0, false, false);
      const gal = spriteOf(GAL_R * 2.1, GAL_R * 1.05, LENS.galaxy.x, 0.3);
      const grip = add(g, new T.SphereGeometry(0.7, 10, 8), new T.MeshBasicMaterial({ visible: false }), XE, YL, 0, false, false);
      // the far galaxy seen through the lens: every part of it, at the places it is seen (arcs, or a ring)
      const arcs = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ color: 0xfff0d6, size: 0.07, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false }));
      arcs.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(SPOTS.length * 6), 3)); arcs.frustumCulled = false; g.add(arcs);
      const ways = Array.from({ length: 8 }, () => pathOf(g, LIGHT, 0.022, 250));
      const CONE = 8, fans = Array.from({ length: CONE * 2 }, () => pathOf(g, FAN, 0.011, 250)); for (const m of fans) m.material.opacity = 0.45;
      const backs = pathOf(g, SEEN, 0.012, 200);
      // (advanced) the way of the light that reaches the Earth, worked out by Newtonian mechanics (bent half as much at the same
      // distance), where the star is then seen, and that place
      const nway = pathOf(g, NEWT, 0.012, 250), nback = pathOf(g, NEWT, 0.008, 200);
      const nseen = add(g, new T.SphereGeometry(0.06, 12, 8), glowOf(NEWT), XS, YL, 0, false, false);
      const guide = pathOf(g, 0x8f9bc4, 0.008, 300); guide.material.opacity = 0.55;   // (the line through the source and the body, and the Earth's track: where things float)
      const rail = pathOf(g, 0xfff2c8, 0.014, 300); rail.material.opacity = 0.8; rail.count = 0;   // (while the Earth is dragged: where it can go)
      const L = { src: labelOf(false, 0.3), seen: labelOf(false, -0.3), seen2: labelOf(false, -0.3), body: labelOf(false, 0.75), earth: labelOf(false, 0.35), list: labelOf(true, -0.01) };
      L.list.keep = true;   // (hanging down: under the Earth on an upright screen, in the empty lower left on a wide one)

      // the light's way z(x) (dz/dx = p), bent towards the body at (B.x, 0): d²z/dx² = −k z/r³ — 2k/b in all for a ray passing at b
      function trace(x0, z0, p0, x1, B, stop) {
        const dir = Math.sign(x1 - x0), pts = [[x0, z0]];
        let x = x0, z = z0, p = p0, close = Infinity;
        const pull = (xx, zz) => { const r = Math.hypot(xx - B.x, zz); return -B.k * zz / (r * r * r); };
        while ((x1 - x) * dir > 1e-9) {
          const r = Math.hypot(x - B.x, z); close = Math.min(close, r);
          if (r < stop) return { pts, z, p, close, hit: true };
          const h = dir * Math.min(Math.abs(x1 - x), Math.max(0.002, Math.min(0.1, 0.1 * r)));
          const zm = z + p * h / 2, pm = p + pull(x, z) * h / 2;
          z += pm * h; p += pull(x + h / 2, zm) * h; x += h; pts.push([x, z]);
        }
        return { pts, z, p, close, hit: false };
      }
      // the ray that leaves the Earth with slope p and reaches the source, passing the body on one side (+1) or the other (−1).
      // b0: the body's distance from the straight Earth–source line, at its x. First guess: the thin lens, crossing the body's
      // plane at u from that line with u(u − b0) = b_E²; then halved between two rays either side of it until it lands on the source
      function aim(B, rho, side) {
        const Do = XE - B.x, Ds = B.x - XS, pc = rho / (XE - XS), b0 = pc * Do - rho;
        const u = (b0 - side * Math.sqrt(b0 * b0 + 8 * B.k * Do * Ds / (Do + Ds))) / 2;
        const guess = pc - u / Do, gap = Math.abs(u - b0) / Do;
        const at = (p) => { const w = trace(XE, rho, p, XS, B, 0.003); return w.hit ? side : Math.sign(w.z) || side; };
        let near = guess - side * gap * 0.5, far = guess + side * gap * 0.5;
        if (at(near) !== side || at(far) === side) { near = guess - side * gap * 0.9; far = guess + side * gap * 2; }
        for (let k = 0; k < 40; k++) { const mid = (near + far) / 2; if (at(mid) === side) near = mid; else far = mid; }
        return (near + far) / 2;
      }
      const perOf = (sunView) => (sunView ? LENS.sun.size : 1e4 / UNIT_LY);   // one step of the slider, in units
      // ringOf: θ_E kept for the lens mass it was traced for; turn: the way round the line the Earth was last moved to
      let st = null, turn = 0, ringOf = null;
      // the largest distance off the line the Earth can be moved to, in units (the slider's end)
      function reachOf() { const sunView = ctx.values.lensKind !== 'galaxy', B = sunView ? LENS.sun : LENS.galaxy; return (sunView ? 4 : 3) * perOf(sunView) * (XE - XS) / (B.x - XS); }

      // ---- the fixed views: 정면 and 상단 fit the whole scene to the screen; in all four, the values have a place of their own ----
      // fitted: framed for a fixed view the last time (so that leaving it frames the scene again); sizeWas: the screen it was framed
      // for; listAt: where the values hang from in a fixed view (null: as in the free view)
      // barsWas: where the bars ended then (the key above changes with the scene and with 빛의 길)
      let fitted = false, sizeWas = '', barsWas = '', listAt = null, listWas = '';
      // the values' size, as measured on 375 × 812, 844 × 390 and 1280 × 800, with a little to spare (listWas: as the scene was
      // fitted for). Compared with Newtonian mechanics, a few lines more — on a phone, as many as the case needs: more where the
      // light it works out goes through the Sun, and (sideways) for the galaxy's two images
      const lowScreen = () => { const h = view.renderer.domElement.clientHeight || innerHeight; return tall() ? h < 740 : squat() && h < 380; };   // (a short screen, upright or a phone held sideways: the 1919 lines shorter)
      function listSize() {
        const adv = ctx.advanced, sq = !tall() && squat(), nw = newtonOn(), sunView = ctx.values.lensKind !== 'galaxy';
        const hid = sunView && st && st.newton && st.newton.hidden, gone = sunView && st && st.images.every((im) => im.hidden);
        const low = lowScreen(), upright = !nw ? (adv ? 124 : 74) : !sunView ? 124 : gone ? 52 : hid ? 158 : low ? 122 : 178, sideways = !nw ? (adv ? 92 : 62) : !sunView ? 105 : hid || low ? 121 : 136;   // (the Sun compared: with the 1919 lines)
        return { listH: tall() ? upright : sq ? sideways : (nw ? (sunView ? 222 : 200) : adv ? 165 : 128), listW: (sq ? (adv ? 345 : 280) : nw ? 480 : adv ? 410 : 300) + 8 };
      }
      const fitCam = new T.PerspectiveCamera(40, 1, 0.1, 500), fitX = new T.Vector3(), fitY = new T.Vector3();
      // (the camera as the frame will put it, in the fixed view dir: worked out here, as it may still be gliding there)
      function poseAt(dir, target, d, W, H) {
        const [th, ph] = view.FIXED[dir];
        fitCam.aspect = W / H; fitCam.updateProjectionMatrix();
        fitCam.position.set(target.x + d * Math.sin(ph) * Math.sin(th), target.y + d * Math.cos(ph), target.z + d * Math.sin(ph) * Math.cos(th));
        fitCam.lookAt(target); fitCam.updateMatrixWorld();
      }
      const pxOf = (p, W, H) => { const q = p.clone().project(fitCam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
      const atPx = (x, y, target, W, H) => new T.Vector3(x / W * 2 - 1, 1 - y / H * 2, target.clone().project(fitCam).z).unproject(fitCam);
      // the part of the screen no bar covers, and the menu button (an open panel is not counted: the scene stays as it is when one opens)
      function bars() {
        const c = view.renderer.domElement, box = c.getBoundingClientRect(), root = c.parentElement, W = box.width, H = box.height;
        let top = 0, bottom = H, fan = null;
        const rects = (sel) => [...root.querySelectorAll(sel)].filter((e) => !e.hidden && e.offsetParent && e.getClientRects().length).map((e) => e.getBoundingClientRect());
        for (const r of rects('.topbar > *')) top = Math.max(top, r.bottom - box.top);
        for (const r of rects('.bottom > *')) bottom = Math.min(bottom, r.top - box.top);
        for (const r of rects('.fan-toggle')) fan = { top: r.top - box.top - 6, bottom: r.bottom - box.top + 6, right: r.right - box.left + 6 };
        return { top: top + 6, bottom: bottom - 6, left: 6, right: W - 6, fan, W, H };
      }
      // what 정면 and 상단 must show (core): the line of sight and its ends (the ways of light go on a little past the Earth), the
      // Earth's track (basic) or circle (advanced), the lens; and (loose) the images round the source — the far galaxy's arcs, most
      // with the heaviest lens and the Earth farthest: these may reach under the bars, so that the scene is not made small for them
      function fitPoints() {
        const sunView = ctx.values.lensKind !== 'galaxy', adv = ctx.advanced, E = reachOf() + 0.3, bx = (sunView ? LENS.sun : LENS.galaxy).x;
        const Sz = sunView ? 0.8 : 5.8, Sy = sunView ? 0.8 : adv ? 5.8 : 3.8, Ey = adv ? E : 0, By = sunView ? 0.6 : 0.9;
        return { core: [P(XS - 0.6, 0), P(XE + 1.5, 0), P(XE, E), P(XE, -E), P(XE, 0, YL + Ey), P(XE, 0, YL - Ey), P(bx, 0, YL + By), P(bx, 0, YL - By), P(bx, By), P(bx, -By)],
          loose: [P(XS, Sz), P(XS, -Sz), P(XS, 0, YL + Sy), P(XS, 0, YL - Sy)] };
      }
      // (room for the names round the points: the source's on its middle, over or under — upright, on its right; smaller on a phone held sideways)
      const padOf = () => (tall() ? { l: 16, r: 26, t: 36, b: 34 } : squat() ? { l: 52, r: 22, t: 26, b: 22 } : { l: 62, r: 26, t: 36, b: 30 });
      // the place to look at and the distance (the camera's own, before the frame's factor for tall screens) that put the core
      // points inside the free part f, less the room kept for the values (below: down; above: up; at the left: across), and the loose ones on
      // the screen (above the values kept below), in the fixed view dir
      function fit(dir, { core, loose }, f, keep) {
        const { W, H } = f, PAD = padOf(), target = core.reduce((s, p) => s.add(p), new T.Vector3()).divideScalar(core.length);
        let d = 30, left = f.left + (keep.left || 0), box = null, lbox = null;
        const measure = (pts) => {
          let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
          for (const p of pts) { const [x, y] = pxOf(p, W, H); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
          return [x0, y0, x1, y1];
        };
        const bottom = f.bottom - (keep.down || 0), lBottom = keep.down ? bottom : H - 4, top = f.top + (keep.up || 0), lTop = keep.up ? top : 4;
        for (let pass = 0; pass < 2; pass++) {
          for (let k = 0; k < 12; k++) {
            poseAt(dir, target, d, W, H);
            const [x0, y0, x1, y1] = measure(core), [, ly0, , ly1] = measure(loose), [, ty] = pxOf(target, W, H);
            const s = Math.max((x1 - x0) / Math.max(f.right - left - PAD.l - PAD.r, 40), (y1 - y0) / Math.max(bottom - top - PAD.t - PAD.b, 40),
              (ty - ly0) / Math.max(ty - lTop, 20), (ly1 - ty) / Math.max(lBottom - ty, 20));
            // (the core's middle, names' room included, to the free part's middle)
            const cx = (x0 - PAD.l + x1 + PAD.r) / 2 - (left + f.right) / 2, cy = (y0 - PAD.t + y1 + PAD.b) / 2 - (top + bottom) / 2;
            const per = 2 * d * Math.tan(20 * RAD) / H;   // (lengths of the scene in a pixel, at the point looked at)
            fitX.set(1, 0, 0).applyQuaternion(fitCam.quaternion); fitY.set(0, 1, 0).applyQuaternion(fitCam.quaternion);
            target.addScaledVector(fitX, cx * per).addScaledVector(fitY, -cy * per);
            d *= s;
          }
          poseAt(dir, target, d, W, H); box = measure(core); lbox = measure(loose);
          // (the scene beside the menu button: kept on its right)
          if (pass || !f.fan || box[0] - PAD.l >= f.fan.right || box[3] + PAD.b < f.fan.top || box[1] - PAD.t > f.fan.bottom) break;
          left = Math.max(left, f.fan.right);
        }
        const tf = W / H < 0.8 ? 1.3 : 1;
        if (d > R_FAR * tf) { d = R_FAR * tf; poseAt(dir, target, d, W, H); box = measure(core); lbox = measure(loose); }
        // (fits: the core with its names' room inside the free part — not so where the room kept for the values left too little)
        const fits = box[1] - PAD.t >= top - 3 && box[3] + PAD.b <= bottom + 3 && box[0] - PAD.l >= left - 3 && box[2] + PAD.r <= f.right + 3;
        return { target, d, tf, box, lbox, left, pad: PAD, fits };
      }
      function solve() {
        const v = ctx.values, sunView = v.lensKind !== 'galaxy', base = sunView ? LENS.sun : LENS.galaxy;
        const B = { x: base.x, size: base.size, sun: sunView, k: base.k * (sunView ? 1 : Number(v.gmass) || 1) };
        const Do = XE - B.x, Ds = B.x - XS, off = (Number(sunView ? v.sunB : v.galB) || 0) * perOf(sunView);   // the body off the line of sight
        const rho = off * (Do + Ds) / Ds, pc = rho / (XE - XS);
        const images = [1, -1].map((side) => {
          const p = aim(B, rho, side), w = trace(XE, rho, p, XS, B, 1e-4);
          // sky: seen off the source's real place (drawn, radians); alpha: bent by (drawn, radians)
          return { p, w, b: w.close, hidden: sunView && w.close < B.size, alpha: 2 * B.k / w.close, sky: pc - p };
        });
        st = { B, rho, off, turn, thB: Math.atan2(pc * Do - rho, Do), images, inLine: !sunView && off < 1e-6 };
        // (the Sun: the light that reaches the Earth past the Sun's visible side, worked out by Newtonian mechanics — k halved; it
        // passes the Sun a little closer, as it is bent less, and may go through it where the light of general relativity does not)
        const lit = images.find((one) => !one.hidden);
        if (sunView && lit) {
          const NB = { ...B, k: B.k / 2 }, side = images.indexOf(lit) ? -1 : 1, p = aim(NB, rho, side), w = trace(XE, rho, p, XS, NB, 1e-4);
          st.newton = { p, w, hidden: w.close < B.size, sky: pc - p };
        }   // thB (≤ 0): the body seen off the source, towards turn
        if (!sunView) {
          // the far galaxy is not a point: each part of it is seen twice, θ = (β ± √(β² + 4θ_E²))/2 along β from the lens (β: that
          // part off the lens, as seen; the far galaxy stays put, the lens is seen at thB towards turn: (z, y) = thB (cos a, sin a)).
          // θ_E: the ring's radius, from the light traced all the way when the three are in line
          // (the angles are drawn large, so the thin-lens θ_E would be some 7 % off the traced ways)
          if (!ringOf || ringOf.k !== B.k) ringOf = { k: B.k, tE: Math.abs(aim(B, 0, 1)) };
          const tE = ringOf.tE, bs = SRC_R / (XE - XS), pts = [], lz = st.thB * Math.cos(turn), ly = st.thB * Math.sin(turn);
          for (const [u, w] of SPOTS) {
            const bz = u * bs - lz, by = w * bs - ly, b = Math.hypot(bz, by) || 1e-9, root = Math.sqrt(b * b + 4 * tE * tE);
            for (const t of [(b + root) / 2, (b - root) / 2]) pts.push([lz + bz / b * t, ly + by / b * t]);
          }
          Object.assign(st, { cloud: pts, tE, ringCase: Math.abs(st.thB) < bs, nearCase: Math.abs(st.thB) < 3 * bs });   // ring: the far galaxy covers the lens's direction
        }
        moved = true;
      }
      const real = (alpha) => alpha / EXAG * ARC;   // seconds of arc, as it really is
      const newtonOn = () => ctx.advanced && !!ctx.values.newton;   // (advanced: compared with what Newtonian mechanics works out)

      // the sky seen from the Earth (looking back along the line of sight; the angles drawn 10⁴ times larger, as the scene)
      const pictureKey = () => (st ? [st.B.sun, st.rho, st.turn, st.B.k, ctx.advanced, newtonOn(), ...st.images.map((im) => im.p.toFixed(7))].join('/') : '');
      const NEWT_CSS = css(NEWT);
      ctx.pictures.sky = {
        key: pictureKey,
        paint(g, w, h, size) {
          if (!st) return;
          const { B, images, thB } = st, Do = XE - B.x, rB = Math.atan2(B.size, Do);
          const shown = images.filter((im) => !im.hidden);
          // (compared with Newtonian mechanics, the Sun: the two seen places lie close to the real one — round the star, drawn larger;
          // the Sun's edge comes in from the side)
          const nw = newtonOn() && B.sun && shown.length && st.newton, close = !!nw;
          // (close: the real place and the seen one of general relativity — the farther — either side of the middle, Newton's between)
          const mid = close ? shown[0].sky / 2 : 0;
          const most = close ? Math.abs(mid) * 1.9 : Math.max(Math.abs(thB) + (B.sun ? rB * 1.6 : GAL_R / Do), ...shown.map((im) => Math.abs(im.sky)), 0.04) * 1.2;
          // (looking back along the line of sight: +z seen on the left, +y up; an angle a towards turn, as the scene)
          // (close: laid out across — the picture is too low for them up and down — the Sun on the side it is on in the sky;
          // an arrow says where it is when it lies beyond the picture)
          const c = close ? (Math.cos(st.turn) < 0 ? -1 : 1) : Math.cos(st.turn), sn = close ? 0 : Math.sin(st.turn);
          const cx = w / 2, cy = h / 2 + size * (close ? 1 : 0.5), sc = (close ? w / 2 : Math.min(w / 2, h / 2 - size)) / most;
          const X = (a) => cx - (a - mid) * c * sc, Y = (a) => cy - (a - mid) * sn * sc;
          if (B.sun) {   // the Sun hidden by the Moon, its glow round it
            // (close: the Sun's edge drawn large — its glow kept to a thin band, so that it does not cover the writing)
            const out = close ? Math.min(1.7, 1 + size * 1.5 / (rB * sc)) : 1.7;
            const glow = g.createRadialGradient(X(thB), Y(thB), rB * sc * 0.9, X(thB), Y(thB), rB * sc * out);
            glow.addColorStop(0, 'rgba(255, 214, 120, 0.85)'); glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
            g.fillStyle = glow; g.beginPath(); g.arc(X(thB), Y(thB), rB * sc * out, 0, TAU); g.fill();
            g.fillStyle = '#15151c'; g.beginPath(); g.arc(X(thB), Y(thB), rB * sc, 0, TAU); g.fill();
          } else {
            const gw = GAL_R / Do * sc / 0.95;   // (the lens galaxy's light, as the scene draws it)
            g.save(); g.globalCompositeOperation = 'lighter'; g.translate(X(thB), Y(thB)); g.rotate(-0.3); g.drawImage(galaxyTex.image, -gw, -gw / 2, gw * 2, gw); g.restore();
          }
          g.strokeStyle = 'rgba(243, 238, 223, 0.7)'; g.lineWidth = 1.2; g.setLineDash([3, 3]);
          g.beginPath(); g.arc(X(0), Y(0), Math.max(5, B.sun ? size * (close ? 0.3 : 0.35) : SRC_R / (XE - XS) * sc), 0, TAU); g.stroke(); g.setLineDash([]);
          if (B.sun) { g.fillStyle = '#fff2c8'; for (const im of shown) { g.beginPath(); g.arc(X(im.sky), Y(im.sky), Math.max(close ? 3 : 3.5, size * (close ? 0.2 : 0.25)), 0, TAU); g.fill(); } }
          else {   // every part of the far galaxy where it is seen: arcs, or a ring
            g.fillStyle = 'rgba(255, 240, 214, 0.55)'; const dot = Math.max(1.3, size * 0.1);
            for (const [tz, ty] of st.cloud) { g.beginPath(); g.arc(cx - tz * sc, cy - ty * sc, dot, 0, TAU); g.fill(); }
          }
          if (close) {   // (the Sun beyond the picture: which way it is, by the edge)
            const dx = X(thB) - X(0), dy = Y(thB) - Y(0), n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
            const al = size * 1.1, reach = w / 2 - al * 1.5 - 4;
            if (Math.hypot(X(thB) - cx, Y(thB) - cy) - rB * sc > w / 2) {   // (its edge beyond the picture's side)
              const ax = cx + ux * reach, ay = cy + uy * reach;
              g.strokeStyle = 'rgba(255, 214, 120, 0.9)'; g.fillStyle = 'rgba(255, 214, 120, 0.9)'; g.lineWidth = 1.6;
              g.beginPath(); g.moveTo(ax - ux * al, ay - uy * al); g.lineTo(ax + ux * al, ay + uy * al); g.stroke();
              g.beginPath(); g.moveTo(ax + ux * al * 1.5, ay + uy * al * 1.5); g.lineTo(ax + ux * al * 0.7 - uy * al * 0.45, ay + uy * al * 0.7 + ux * al * 0.45); g.lineTo(ax + ux * al * 0.7 + uy * al * 0.45, ay + uy * al * 0.7 - ux * al * 0.45); g.fill();
              g.textAlign = 'center'; g.fillText('태양 쪽', ax, ay + size * 1.6);
            }
          }
          if (close && !nw.hidden) { g.strokeStyle = NEWT_CSS; g.lineWidth = 1.6; g.beginPath(); g.arc(X(nw.sky), Y(nw.sky), Math.max(3, size * 0.2), 0, TAU); g.stroke(); }
          g.fillStyle = '#f3eedf'; g.textAlign = 'left'; g.fillText(close ? '점선 원: 실제 위치   밝은 점: 일반 상대론' : '점선 원: 실제 위치   밝은 점: 보이는 위치', 0, size * 0.75);
          if (close) { g.fillStyle = NEWT_CSS; g.fillText(nw.hidden ? '뉴턴 역학으로 계산하면 태양에 가려짐' : '속 빈 점: 뉴턴 역학으로 계산', 0, size * 1.85); g.fillStyle = '#f3eedf'; }
          g.textAlign = 'right'; g.fillText(close ? '(별 둘레를 크게, 가로로 그림)' : '(각은 1만 배 크게)', w, h - size * 0.3);
        },
      };
      // the bending against how close the light passes: α = 4GM/(c²b), as it really is
      ctx.pictures.bend = {
        key: pictureKey,
        paint(g, w, h, size) {
          if (!st) return;
          const { B, images } = st, per = perOf(B.sun), xMax = B.sun && !ctx.advanced ? 5 : 6, xMin = B.sun ? 1 : 0.3;   // (b in Sun radii, or in 만 광년; the Sun advanced: to 6, for the stars of 1919)
          const nOn = newtonOn(), keyed = ctx.advanced && h >= size * 7, obs = nOn && B.sun && h >= size * 9;   // (obs: the stars of 1919, only with their rule — two lines more, so a taller graph)
          const at = (b) => real(2 * B.k / (b * per)), yMax = at(xMin) * (obs ? 1.3 : 1.1);   // (with the stars: room for two more lines of the rule)
          const left = size * 2.6, right = w - size * 0.6, top = size * 1.6, bottom = h - size * 2.6;
          const px = (b) => left + b / xMax * (right - left), py = (a) => bottom - a / yMax * (bottom - top);
          // (read by pressing: written as the list of values writes them)
          readAxes(g, { left, right, top, bottom, x0: 0, x1: xMax, y0: 0, y1: yMax, px, py, xName: B.sun ? '태양 반지름' : '만 광년',
            read: { x: B.sun ? (b) => `${fix(b, 2)} × 태양 반지름` : (b) => `${fix(b, 1)}만 광년`, y: (a) => `${fix(a, B.sun ? 2 : 1)}″` } });
          const curveOf = (part) => Array.from({ length: 121 }, (_, k) => { const b = xMin + (xMax - xMin) * k / 120; return [b, at(b) * part]; });
          g.strokeStyle = 'rgba(243, 238, 223, 0.5)'; g.lineWidth = 1.2;
          g.beginPath(); g.moveTo(left, top - size * 0.4); g.lineTo(left, bottom); g.lineTo(right, bottom); g.stroke();
          g.fillStyle = '#f3eedf'; g.textAlign = 'left'; g.fillText('휘어진 각 (″)', 0, size * 0.75);
          const bName = ctx.advanced ? '가장 가까운 거리 b' : '가장 가까운 거리';
          g.textAlign = 'right'; g.fillText(B.sun ? `${bName} (× 태양 반지름)` : `${bName} (만 광년)`, right, h - size * 0.45);
          for (let b = 1; b <= xMax; b++) { g.textAlign = 'center'; g.fillText(String(b), px(b), bottom + size * 0.9); }
          g.textAlign = 'right'; g.fillText(fix(at(xMin), B.sun ? 2 : 1), left - size * 0.2, py(at(xMin)) + size * 0.3);
          g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath();
          for (let k = 0; k <= 120; k++) { const b = xMin + (xMax - xMin) * k / 120; if (k) g.lineTo(px(b), py(at(b))); else g.moveTo(px(b), py(at(b))); }
          g.stroke(); if (g.reading) readLine(g, curveOf(1), px, py, undefined, GOLD);
          const on = (im) => !im.hidden && im.b / per <= xMax && im.b / per >= xMin * 0.98;
          if (nOn) {   // (Newtonian mechanics: half as much at the same b — dashed, and the same b's point on it, hollow)
            g.strokeStyle = NEWT_CSS; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath();
            for (let k = 0; k <= 120; k++) { const b = xMin + (xMax - xMin) * k / 120; if (k) g.lineTo(px(b), py(at(b) / 2)); else g.moveTo(px(b), py(at(b) / 2)); }
            g.stroke(); g.setLineDash([]); if (g.reading) readLine(g, curveOf(0.5), px, py, undefined, NEWT_CSS, [6, 4]);
            g.lineWidth = 1.6; for (const im of images) if (on(im)) { g.beginPath(); g.arc(px(im.b / per), py(real(im.alpha) / 2), 4, 0, TAU); g.stroke(); readDot(g, px(im.b / per), py(real(im.alpha) / 2), undefined, NEWT_CSS); }
          }
          g.fillStyle = '#fff2c8';
          for (const im of images) if (on(im)) { g.beginPath(); g.arc(px(im.b / per), py(real(im.alpha)), 4.5, 0, TAU); g.fill(); readDot(g, px(im.b / per), py(real(im.alpha)), undefined, '#fff2c8'); }
          if (obs) {
            g.strokeStyle = OBS_CSS; g.lineWidth = 2; const d = 3.5;
            for (const [calc, seen] of SOBRAL) { const x = px(1.75 / calc), y = py(seen); g.beginPath(); g.moveTo(x - d, y - d); g.lineTo(x + d, y + d); g.moveTo(x - d, y + d); g.lineTo(x + d, y - d); g.stroke(); readDot(g, x, y, (a, say) => say(a), OBS_CSS); }   // (read: a measurement, written beside the curve's value even where it lies on the curve)
          }
          if (keyed) {   // (the rules, top right — where the curves are low — in their lines' colours, a little smaller; M: the body's mass)
            const rows = [[GOLD, '일반 상대론 4GM/(c²b)'], nOn && [NEWT_CSS, '뉴턴 역학 2GM/(c²b)'], ['#f3eedf', B.sun ? 'M: 태양의 질량' : 'M: 렌즈 은하의 질량'], obs && [OBS_CSS, '× 1919년 관측 (소브랄):'], obs && [OBS_CSS, '별이 옮겨 보인 각']].filter(Boolean);
            const font = g.font; g.font = font.replace(/[\d.]+px/, `${(size * 0.85).toFixed(1)}px`); g.textAlign = 'right';
            rows.forEach(([color, text], i) => { g.fillStyle = color; g.fillText(text, right, size * (0.75 + 1.0 * i)); });
            g.font = font;
          }
        },
      };

      return {
        g, labels: Object.values(L), grip, solve,
        toStart() { solve(); ctx.seek(0); },
        advance() { stopSoon = true; },   // (nothing moves: the light is drawn all along its way)
        ended: () => false,
        // the Earth dragged to (y, z) off the line in the plane x = XE (basic: z only); the slider keeps the body's distance from
        // the Earth–source line (one step: 0.1), the way round is kept apart (advanced: drawn to 0°, 90°, 180°, 270° within 3°).
        // A locked slider: basic, the Earth stays; advanced, only turned round at that distance.
        dragAt(y, z) {
          const sunView = ctx.values.lensKind !== 'galaxy', id = sunView ? 'sunB' : 'galB', locked = ctx.locked.has(id);
          if (locked && !ctx.advanced) return;
          const B = sunView ? LENS.sun : LENS.galaxy, Do = XE - B.x, Ds = B.x - XS;
          let a = z < 0 ? Math.PI : 0, rho = Math.abs(z);
          if (ctx.advanced) {
            rho = Math.hypot(y, z); a = Math.atan2(y, z);
            const q = Math.round(a / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(a - q) < 3 * RAD) a = q;
            a = ((a % TAU) + TAU) % TAU;
          }
          const value = locked ? ctx.values[id] : Math.min(sunView ? 4 : 3, Math.max(0, Math.round(rho * Ds / (Do + Ds) / perOf(sunView) * 10) / 10));
          const swung = value > 0 && Math.abs(a - turn) > 1e-9;
          if (swung) turn = a;
          if (value !== ctx.values[id]) ctx.set(id, value); else if (swung) solve();
        },
        reach: () => reachOf(),
        toBasic() { if (Math.abs(Math.sin(turn)) > 1e-9) { turn = Math.cos(turn) >= 0 ? 0 : Math.PI; if (isLens(ctx.values)) solve(); } },   // (leaving the advanced mode: back on the level line)
        // (advanced, the fixed view "우": seen from behind the Earth, the plane it can go in faces the screen)
        backed: () => ctx.advanced && ctx.view.kind === 'fixed' && ctx.view.dir === 'right',
        // while dragging: the way it can go, lit (pairs of points), or nothing
        showRail(pairs) { if (pairs) setSegs(rail, pairs); else rail.count = 0; },
        earthAt: () => earth.position,
        rhoNow: () => (st ? st.rho : 0),
        draw() {
          if (!st) solve();
          const { B, rho, images, inLine } = st, sunView = B.sun;
          sun.visible = sunView; gal.visible = !sunView; star.visible = sunView; far.visible = !sunView;
          const Q = (x, z) => turned(x, z, st.turn);   // a point of the plane worked in, turned to where the Earth is
          earth.position.copy(Q(XE, rho)); grip.position.copy(earth.position);
          // where things float: the line through the source and the body, and where the Earth can go (basic: a level line;
          // advanced: the plane across the line, a dashed circle as far as the slider goes and its cross)
          const R = this.reach(), circle = [];
          if (ctx.advanced) for (let k = 0; k < 72; k++) circle.push([turned(XE, R, k / 72 * TAU), turned(XE, R, (k + 0.5) / 72 * TAU)]);
          setSegs(guide, [...dashed(P(XS - 0.6, 0), P(XE + 0.6, 0), 0.25), ...dashed(P(XE, -R - 0.3), P(XE, R + 0.3), 0.12),
            ...(ctx.advanced ? [...dashed(P(XE, 0, YL - R - 0.3), P(XE, 0, YL + R + 0.3), 0.12), ...circle] : [])]);
          // the ways of light: leaving the source on two cones round the line through the source and the body
          const Ds = B.x - XS, bE = Math.sqrt(2 * B.k * (XE - B.x) * Ds / (XE - XS)), stop = B.size * (sunView ? 1 : 0.8);   // (not through the galaxy's middle, where the mass is not one point)
          const reach = sunView ? [1.08, 1.6].map((f) => f * B.size) : [0.7, 1.35].map((f) => f * bE);
          fans.forEach((m, i) => {
            if (!ctx.values.fan) { m.count = 0; return; }
            const w = trace(XS, 0, reach[i % 2] / Ds, XE + 1.5, B, stop), a = Math.floor(i / 2) / CONE * TAU;
            setPath(m, thin(w.pts, 160).map(([x, z]) => turned(x, z, a)));
          });
          const shown = images.filter((im) => !im.hidden), segs = [], seenAt = [], D = XE - XS;
          for (const m of ways) m.count = 0;
          for (const m of seen) m.visible = false;
          arcs.visible = !sunView;
          if (!sunView) {   // the far galaxy's every part where it is seen: (z, y) = θ D on the source's plane
            const at = arcs.geometry.attributes.position;
            st.cloud.forEach(([tz, ty], k) => at.setXYZ(k, XS, YL + ty * D, tz * D));
            at.needsUpdate = true;
          }
          if (inLine && shown.length) {   // all three in line: the light comes round every side
            const base = thin(shown[0].w.pts, 120), zr = Math.abs(shown[0].p * (XS - XE));
            ways.forEach((m, j) => { const a = j / ways.length * TAU; setPath(m, base.map(([x, z]) => turned(x, Math.abs(z), a))); });
            for (const a of [0, Math.PI]) segs.push(...dashed(P(XE, 0), turned(XS, zr, a)));
          } else {
            shown.forEach((im, i) => {
              setPath(ways[i], thin(im.w.pts).map(([x, z]) => Q(x, z)));
              const zs = rho + im.p * (XS - XE); seenAt[i] = Q(XS, zs);
              if (sunView) { seen[i].visible = true; seen[i].position.copy(seenAt[i]); }
              segs.push(...dashed(Q(XE, rho), seenAt[i]));
            });
          }
          setSegs(backs, segs);
          // (advanced, compared with Newtonian mechanics: its light's way, its seen direction and place; the seen places made smaller,
          // as the two lie close)
          const nw = newtonOn() && sunView && st.newton && !st.newton.hidden ? st.newton : null;
          for (const m of seen) m.scale.setScalar(newtonOn() ? 0.5 : 1);
          if (nw) {
            const at = Q(XS, rho + nw.p * (XS - XE));
            setPath(nway, thin(nw.w.pts).map(([x, z]) => Q(x, z))); setSegs(nback, dashed(Q(XE, rho), at)); nseen.position.copy(at);
          } else { nway.count = 0; nback.count = 0; }
          nseen.visible = !!nw;
          // (compared with Newtonian mechanics: the key a line longer — on a phone, its names shorter, so that it stays as wide as before)
          const gr = newtonOn() ? ' (일반 상대론)' : '', short = tall() || (newtonOn() && squat());
          ctx.key([{ color: css(LIGHT), name: `지구에 닿는 빛${gr}` }, { color: css(SEEN), name: short ? '보이는 방향' : '지구에서 보이는 방향', dashed: true },
            nw && { color: css(NEWT), name: short ? '뉴턴 역학으로 계산한 길' : '뉴턴 역학으로 계산한 빛의 길' },
            ctx.values.fan && { color: css(FAN), name: '빛의 길' }].filter(Boolean));
          // (a fixed view fitted between the bars, and the key just written made them taller or shorter: fitted again)
          if (fitted) { const b = bars(), z = listSize(); if (`${Math.round(b.top)}/${Math.round(b.bottom)}` !== barsWas || `${z.listH}/${z.listW}` !== listWas) this.frame(true); }   // (or the values grew)
          // (a phone held sideways: the source's name on its left, and an image's over it on its right, clear of the key)
          const sq = !tall() && squat();
          // (advanced, from behind the Earth: the source, the body and the images all lie behind the middle of the screen —
          // their names left out, the Earth's kept)
          const bk = this.backed();
          // (upright, the fixed views 정면 and 상단, the whole scene across the screen: the names at the source on its right, the
          // source's under the line, so that the scene need not leave room on its left)
          // (a phone held sideways, fitted: over the source, as there is room kept for it — on its left the values may be)
          const fitFT = ctx.view.kind === 'fixed' && (ctx.view.dir === 'front' || ctx.view.dir === 'top'), fitV = tall() && fitFT;
          L.src.l.shift = 0.3; name(L.src, !bk, P(XS, 0), sunView ? '별 (실제 위치)' : '먼 은하 (실제 위치)'); beside(L.src, ((sq && !fitFT) || fitV) && P(XS, 0), fitV ? 1 : -1, fitV ? -16 : 8);
          const ring = !sunView && st.ringCase, upOf = (p) => p.clone().project(view.camera).y, srcUp = upOf(P(XS, 0));
          [L.seen, L.seen2].forEach((one, i) => {   // (on the far side of the image from the source on screen: clear of the source's name)
            const on = !bk && !ring && !!seenAt[i];
            const over = on && !tall() && upOf(seenAt[i]) > srcUp + 0.02;
            if (on) one.l.shift = over ? 0.3 : sq ? -0.12 : -0.3;   // (upright: below them all; sideways, a little closer)
            name(one, on, seenAt[i] || P(XS, 0), '보이는 위치'); beside(one, ((sq && over) || fitV) && seenAt[i], 1, fitV ? 0 : -6);
            // (wide, the star seen just above itself — the Earth on the far side of the line: the star's own name goes under it,
            // clear of the image's over it)
            if (over && sunView && !sq) L.src.l.shift = -0.3;
          });
          if (tall() && seenAt[0] && seenAt[1] && !L.seen.l.el.hidden && !L.seen2.l.el.hidden) {   // (upright, the two images close: the second's name one step lower)
            const W = L.seen.l.el.parentElement?.clientWidth || innerWidth, gap = Math.abs(seenAt[0].clone().project(view.camera).x - seenAt[1].clone().project(view.camera).x) / 2 * W;
            if (gap < (L.seen.l.el.offsetWidth + L.seen2.l.el.offsetWidth) / 2 + 6) L.seen2.l.shift = -2.1;
          }
          if (ring && !bk) {   // (upright, seen from above: beside the ring, clear of the source's name)
            const zr = st.tE * D; L.seen.l.shift = tall() ? -0.3 : 0.3;
            name(L.seen, true, tall() ? turned(XS, zr, 0) : P(XS, 0, YL + zr), '고리 모양으로 보임'); beside(L.seen, fitV ? (ctx.view.dir === 'top' ? P(XS, -zr) : P(XS, 0, YL + zr)) : sq && P(XS, 0, YL + 0.6 * zr), 1);   // (sideways: on the ring's right, under its top; upright, fitted: beside its top)
          }
          L.body.l.shift = sunView ? 0.75 : GAL_R * 0.6;
          name(L.body, !bk, P(B.x, 0), sunView ? '태양' : '렌즈 은하');
          L.earth.l.shift = bk && earth.position.y > YL + 0.5 ? -0.35 : 0.35;   // (from behind the Earth, it high up: its name under it, clear of the key)
          name(L.earth, true, earth.position, '지구');
          // (the fixed views 좌 and 우, looking along the line: the source, the body and the Earth lie close together on the screen —
          // each name beside its point: the Earth's on its side away from the body, the body's and (a line lower) the source's on the other)
          const along = !bk && ctx.view.kind === 'fixed' && (ctx.view.dir === 'left' || ctx.view.dir === 'right');
          const away = along && earth.position.clone().project(view.camera).x < P(B.x, 0).project(view.camera).x - 0.01 ? -1 : 1;
          beside(L.earth, along && earth.position, away); beside(L.body, along && P(B.x, 0), -away);
          if (!bk && newtonOn()) {   // (a name reaching up under the bars — the key, longer when compared with Newtonian mechanics: under its point;
            // before the Earth's and the body's are kept apart, below)
            const top = freeBox().top;
            for (const one of [L.earth, L.body, L.src]) { const r = rectOf(one); if (r && !one.side && one.l.shift > 0 && r[1] < top) one.l.shift = -one.l.shift; }
          }
          if (!along && !bk) {   // (the Earth turned close to the body on the screen, as in a small fitted view: the body's name under it)
            const re = rectOf(L.earth), rb = rectOf(L.body);
            const meet = (a, b) => a && b && Math.min(a[2], b[2]) > Math.max(a[0], b[0]) && Math.min(a[3], b[3]) > Math.max(a[1], b[1]);
            if (meet(re, rb)) {   // (or, if that still meets it, the body's back over it and the Earth's under the Earth)
              L.body.l.shift = -L.body.l.shift;
              if (meet(rectOf(L.earth), rectOf(L.body))) { L.body.l.shift = -L.body.l.shift; L.earth.l.shift = -0.35; }
            }
          }
          if (along) {   // (the Earth's name on the menu button: back over the Earth)
            const fb = freeBox(), re = rectOf(L.earth);
            if (fb.fan && re && re[0] < fb.fan.right && re[3] > fb.fan.top && re[1] < fb.fan.bottom) { beside(L.earth, null); L.earth.l.shift = 0.35; L.earth.at.copy(earth.position); }
            // (on the values, kept at the top — the Earth turned up: a little lower beside it, or else under it; as the values stood
            // at the last drawing)
            const rl = rectOf(L.list), onList = () => { const rn = rectOf(L.earth); return rn && rl && Math.min(rn[2], rl[2]) > Math.max(rn[0], rl[0]) && Math.min(rn[3], rl[3]) > Math.max(rn[1], rl[1]); };
            if (L.earth.side && onList()) { beside(L.earth, earth.position, away, -12); if (onList()) { beside(L.earth, null); L.earth.l.shift = -0.35; L.earth.at.copy(earth.position); } }
          }
          if (along) beside(L.src, P(XS, 0), -away, -26);
          const lines = [], wide = !tall() && !squat();   // (upright, or a phone held sideways: the lines that only repeat a slider are left out)
          // (compared with Newtonian mechanics: each angle says which worked it out; Newton's at the same distance, half — the
          // light Newtonian mechanics brings to the Earth passes elsewhere, and its distance is not written)
          const nOn = newtonOn(), byGR = nOn ? '(일반 상대론으로 계산) ' : '', br = wide ? ' ' : '<br>', br2 = tall() ? '<br>' : ' ';   // (not wide: the long lines broken, so that the values stay as narrow as before)
          const half = '같은 거리를 지날 때 일반 상대론 값의 절반';
          if (sunView) {
            const im = images.find((one) => !one.hidden) || images[0];   // (the image passing the Sun on the far side goes through it)
            lines.push(wide && `시선에서 태양 중심까지 ${fix(st.off / B.size, 1)} × 태양 반지름`);
            if (im.hidden) lines.push(nOn ? `<b>별빛이 태양에 가려 보이지 않습니다</b>${br}(일반 상대론으로 계산해도, 뉴턴 역학으로 계산해도)` : '<b>별빛이 태양에 가려 보이지 않습니다</b>');
            else {
              lines.push(`빛이 지나간 곳: 태양 중심에서 ${fix(im.b / B.size, 2)} × 태양 반지름`, `휘어진 각 ${byGR}<b>${fix(real(im.alpha), 2)}″</b>${wide ? '' : ' (실제 값)'}`);
              if (nOn) {
                // (a short upright screen, or a phone with Newton's light hidden — two lines more —: the same distance said in the
                // brackets, and the 1919 lines in three, for room)
                const low = lowScreen() || (!wide && st.newton && st.newton.hidden);
                lines.push(low ? `휘어진 각 (뉴턴 역학, 같은 거리) <b>${fix(real(im.alpha) / 2, 2)}″</b>` : `휘어진 각 (뉴턴 역학으로 계산) <b>${fix(real(im.alpha) / 2, 2)}″</b>${br}— ${half}`);
                if (st.newton && st.newton.hidden) lines.push(`뉴턴 역학으로 계산하면 이 그림에서는${br2}별빛이 태양에 가려 보이지 않습니다`);
                // (1919: the Sun's edge — the values as they would be there)
                lines.push(low ? '1919년 일식 관측 (태양 가장자리로 고친 값):<br>소브랄(4인치 망원경) 1.98″, 프린시페 1.61″<br>— 뉴턴 역학 0.87″보다 일반 상대론 1.75″에 가까움'
                  : `1919년 일식 관측${br2}(태양 가장자리를 스칠 때로 고친 값):${br}소브랄(4인치 망원경) 1.98″, 프린시페 1.61″<br>— 뉴턴 역학으로 계산한 0.87″보다${br}일반 상대론으로 계산한 1.75″에 가까웠습니다`);
              }
              if (!nOn || wide) lines.push('별은 태양에서 먼 쪽으로 옮겨 보입니다');
            }
          } else {
            const tag = wide ? '' : ' (실제 값)', ly = (b) => fix(b * UNIT_LY / 1e4, 1);
            lines.push(wide && `은하의 질량 ${fix(Number(ctx.values.gmass) || 1, 2)} × 10¹² 태양 질량`, wide && `시선에서 은하 중심까지 ${fix(st.off * UNIT_LY / 1e4, 1)}만 광년`);
            if (ring) {   // (the ring's size: the two ways traced, taken together)
              const b = (images[0].b + images[1].b) / 2, alpha = (images[0].alpha + images[1].alpha) / 2;
              lines.push('<b>고리 모양으로 보입니다</b>', `고리: 은하 중심에서 ${ly(b)}만 광년,${nOn ? br : ' '}휘어진 각 ${byGR}<b>${fix(real(alpha), 1)}″</b>${tag}`);
              if (nOn) lines.push(`휘어진 각 (뉴턴 역학으로 계산) <b>${fix(real(alpha) / 2, 1)}″</b>${br}— ${half}`);
            } else {
              // (on a phone, compared with Newtonian mechanics: the count left out, for room — the lines 상 1, 상 2 say it)
              if (!(nOn && !wide)) lines.push(`보이는 상 <b>${shown.length}개</b>${st.nearCase ? ' (호 모양으로 늘어나 보임)' : ''}`);
              images.forEach((im, i) => lines.push(`상 ${i + 1}: 은하 중심에서 ${ly(im.b)}만 광년,${nOn ? br : ' '}휘어진 각 ${byGR}<b>${fix(real(im.alpha), 1)}″</b>${tag}`));
              if (nOn) lines.push(`휘어진 각 (뉴턴 역학으로 계산) ${images.map((im, i) => `상 ${i + 1} <b>${fix(real(im.alpha) / 2, 1)}″</b>`).join(', ')}<br>— ${half}`);
            }
          }
          // (compared with Newtonian mechanics, on a phone: the two lines about turning the Earth round are left out, for room)
          const spare = wide || !nOn;
          if (spare && ctx.advanced && st.off > 0 && !(sunView && images.every((one) => one.hidden))) lines.push('방향을 바꿔도 휘어진 각은 같습니다');
          lines.push(wide && '(값은 실제 크기입니다)');   // (upright: '(실제 값)' after the angle instead, one line less)
          if (spare && ctx.advanced && !bk) lines.push(tall() ? '지구 뒤(고정 시점 "우")에서 보면<br>지구를 어느 쪽으로나 옮길 수 있습니다' : '지구 뒤(고정 시점 "우")에서 보면 지구를 어느 쪽으로나 옮길 수 있습니다');
          // (from behind the Earth: under the dashed circle, upright; on its left from the middle down, wide)
          name(L.list, !!ctx.values.numbers, bk ? (tall() ? P(XE, 0, YL - R - 1.6) : P(XE, squat() ? 16 : 11, YL)) : listAt ? listAt : tall() ? P(XE + 1.2, 0) : P(-6.2, 4.6), lines.filter(Boolean).join('<br>'));
          // a "보이는 위치" name that would cover another name, a bar or the menu button, or go off the screen, is left out
          // (its dot and dashed line stay): the images seen off the level line (advanced), and the fixed views (looking along the line)
          const fb = freeBox(), clear = (r) => r[1] >= fb.top - 6 && r[3] <= fb.bottom + 6 && r[0] >= 0 && r[2] <= fb.right + 6 && !(fb.fan && r[0] < fb.fan.right && r[1] < fb.fan.bottom && r[3] > fb.fan.top);
          const hit = (a, b) => a && b && Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0;
          for (const one of [L.seen2, L.seen]) {
            const r = rectOf(one);
            if (r && (!clear(r) || [L.src, L.body, L.earth, L.list, L.seen, L.seen2].some((o) => o !== one && hit(r, rectOf(o))))) one.l.show(false);
          }
          // (then the source's, if it would still cover the Earth's, the body's or the values; the Earth's name is always kept)
          const rs = rectOf(L.src); if (rs && [L.body, L.earth, L.list].some((o) => hit(rs, rectOf(o)))) L.src.l.show(false);
          // (the Earth's name on the values — the Earth turned down close to them: on its other side, if that is clear of them)
          if (!L.earth.side && newtonOn()) { const rl = rectOf(L.list); if (hit(rectOf(L.earth), rl)) { L.earth.l.shift = -L.earth.l.shift; if (hit(rectOf(L.earth), rl)) L.earth.l.shift = -L.earth.l.shift; } }
        },
        // keep: the angle looked from is left as it is (the view was changed by hand)
        frame(keep) {   // (a phone held sideways: a little farther, and the light a little higher, between the bars)
          // (upright: a less tall screen, such as 375 × 667, stands back and takes the light a little up, clear of the key and the values)
          // (wide but less than 16 : 10, such as an iPad held sideways: stands back and goes a little left, so that the Earth stays on the screen and the source clear of the menu)
          const c = view.renderer.domElement, narrow = Math.max(1, 1.6 / ((c.clientWidth || innerWidth) / (c.clientHeight || innerHeight)));
          // (advanced: three lines more in the values, so more room below; compared with Newtonian mechanics — many more lines, and
          // a longer premise — the line from the source to the Earth put in the middle of the room above the values, which stand on
          // the premise, and stood back step by step until it fits there)
          const H = c.clientHeight || innerHeight;
          const k = tall() ? Math.max(1, H / Math.max(H - (newtonOn() ? 430 : ctx.advanced ? 390 : 320), 100) / (780 / 460)) : 1;
          let aimed = null, aimR = 0;
          if (tall() && newtonOn() && ctx.view.kind !== 'fixed') {
            const most = ctx.values.lensKind === 'galaxy' ? 124 : lowScreen() ? 158 : 178;   // (the longest the values get here)
            const f = bars(), W = c.clientWidth || innerWidth, floor = f.bottom - most - 4, roof = f.top + 34, ph = 0.35;   // (roof: the source's name above it)
            const t = new T.Vector3(1.1, YL, 0), yOf = (x) => pxOf(P(x, 0), W, f.H)[1];
            const pose = (d) => {   // (as the free view stands when framed: theta π/2, upright 1.3 times farther)
              fitCam.aspect = W / f.H; fitCam.updateProjectionMatrix();
              fitCam.position.set(t.x + d * Math.sin(ph), t.y + d * Math.cos(ph), t.z); fitCam.lookAt(t); fitCam.updateMatrixWorld();
            };
            for (let kk = 1; kk < 1.78; kk += 0.05) {   // (34 kk^1.5 up to R_FAR)
              aimR = Math.min(R_FAR, 34 * kk ** 1.5);
              const d = aimR * 1.3, per = 2 * d * Math.tan(20 * RAD) / f.H;
              for (let i = 0; i < 4; i++) {
                pose(d); fitY.set(0, 1, 0).applyQuaternion(fitCam.quaternion);
                t.addScaledVector(fitY, ((roof + floor) / 2 - (yOf(XS) + yOf(XE)) / 2) * per);
              }
              pose(d); if (yOf(XE) <= floor && yOf(XS) >= roof) break;
            }
            aimed = t.toArray();
          }
          // (advanced, from behind the Earth: the plane it can go in, the whole dashed circle, between the bars)
          const to = tall() ? { target: aimed || [1.1 + 5 * (k - 1), YL, 0], r: aimR || 34 * k ** 1.5, theta: Math.PI / 2, phi: 0.35 } : { target: [squat() ? 0.6 : -3 * (narrow - 1), YL, squat() ? 1.8 : 0.4], r: squat() ? 20 : 17.5 * narrow ** 1.4, theta: 0.22, phi: 1.0 };
          const behind = this.backed();
          if (behind) { to.target = tall() ? [XE, YL - 2.5, 0] : squat() ? [XE, YL + 0.2, 9] : [XE, YL, 2.5]; to.r = tall() ? 24 * k : squat() ? 26 : 16 * narrow ** 1.4; }   // (upright: the circle high, the values under it; wide: the circle on the right of the values; a phone sideways: farther, and more so)   // (the free view's angle is kept for later)
          // the other fixed views: 정면 and 상단 fit the whole scene between the bars, the values under it or on its left (whichever
          // leaves the scene larger); 좌 and 우 keep the framing, the values below the middle (upright) or on the left (wide)
          const dir = ctx.view.dir;
          fitted = ctx.view.kind === 'fixed'; listAt = null;
          const f = bars();
          if (fitted && f.W && f.H) {
            const { W } = f, adv = ctx.advanced;
            sizeWas = `${c.clientWidth}x${c.clientHeight}`; barsWas = `${Math.round(f.top)}/${Math.round(f.bottom)}`;
            const { listH, listW } = listSize(); listWas = `${listH}/${listW}`;
            const besideFan = f.fan && f.top < f.fan.bottom && f.top + listH > f.fan.top ? f.fan.right - f.left : 0;
            if (!behind && (dir === 'front' || dir === 'top')) {
              // (upright: the values under the scene, or — where they would reach the menu button — under the button; the scene then
              // also tried wholly above the button; or the values at the top and the scene under them)
              const pts = fitPoints(), ways = tall() ? [{ down: listH }, f.fan && { down: f.bottom - f.fan.top + 6 }, { up: listH }].filter(Boolean) : [{ down: listH }, { left: listW + besideFan }];
              const tries = ways.map((one) => {
                const got = { one, ...fit(dir, pts, f, one) };
                got.y = one.down ? Math.max(got.box[3] + got.pad.b, got.lbox[3] + 4) : f.top;
                if (one.up && f.fan && (W - 335) / 2 < f.fan.right && f.top + listH > f.fan.top) got.fits = false;   // (above: clear of the menu button's row)
                if (one.down && f.fan && (W - 335) / 2 < f.fan.right && got.y < f.fan.bottom && got.y + listH > f.fan.top) got.y = f.fan.bottom + 2;   // (+2: clear of the button's row even after rounding)
                got.ok = got.fits && got.y + (one.down ? listH : 0) <= f.bottom + 4;
                return got;
              });
              const best = tries.filter((one) => one.ok).reduce((a, b) => (!a || b.d < a.d ? b : a), null) || tries.find((one) => one.fits) || tries[0];
              poseAt(dir, best.target, best.d, W, f.H);
              to.target = best.target.toArray(); to.r = best.d / best.tf;
              listAt = atPx(best.one.left ? f.left + besideFan + listW / 2 : best.one.up ? W / 2 : (best.left + f.right) / 2, best.y, best.target, W, f.H);
            } else if (!behind) {   // (좌, 우: the scene lies round the middle; wide, the values at the top left and the scene moved right of them)
              // (looking along the line, the source is the nearest thing in 좌 and the Earth in 우: upright, the point looked at goes to
              // the middle of the line, so that neither comes nearer than the frame's near cut)
              if (tall()) to.target[0] = 0;
              const t = new T.Vector3(...to.target), d = to.r * (W / f.H < 0.8 ? 1.3 : 1); poseAt(dir, t, d, W, f.H);
              const [, cy] = pxOf(t, W, f.H);
              // (upright: under the middle, and under the lowest the Earth can go, its name beside it — or, where there is not room
              // for them there, at the top)
              if (tall()) {
                const low = Math.max(cy + 70, pxOf(P(XE, 0, YL - (adv ? reachOf() : 0)), W, f.H)[1] + 26);
                if (low + listH > f.bottom && newtonOn()) {   // (compared with Newtonian mechanics, the values at the top: the scene moved down, to the middle of what is left under them)
                  const per = 2 * d * Math.tan(20 * RAD) / f.H;
                  fitY.set(0, 1, 0).applyQuaternion(fitCam.quaternion);
                  t.addScaledVector(fitY, ((f.top + listH + 8 + f.bottom) / 2 - cy) * per);
                  to.target = t.toArray(); poseAt(dir, t, d, W, f.H);
                  listAt = atPx(W / 2, f.top, t, W, f.H);
                } else listAt = atPx(W / 2, low + listH > f.bottom ? f.top : low, t, W, f.H);
              }
              else {   // (seen a little from above, the near end of the line sinks on the screen: what is there, from the source to the
                // Earth's reach, is put in the middle of the free part right of the values — and stood back from where it would not fit)
                const want = Math.max(W / 2, f.left + besideFan + listW + 150), pts = [...fitPoints().core, P(XS, 0)];
                let dd = d;
                for (let k = 0; k < 8; k++) {
                  poseAt(dir, t, dd, W, f.H);
                  let y0 = Infinity, y1 = -Infinity, x0 = Infinity, x1 = -Infinity;
                  for (const p of pts) { const [x, y] = pxOf(p, W, f.H); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
                  const per = 2 * dd * Math.tan(20 * RAD) / f.H;
                  fitX.set(1, 0, 0).applyQuaternion(fitCam.quaternion); fitY.set(0, 1, 0).applyQuaternion(fitCam.quaternion);
                  t.addScaledVector(fitX, ((x0 + x1) / 2 - want) * per).addScaledVector(fitY, -((y0 + y1) / 2 - (f.top + f.bottom) / 2) * per);
                  dd = Math.min(R_FAR * (W / f.H < 0.8 ? 1.3 : 1), dd * Math.max(1, (y1 - y0 + 70) / (f.bottom - f.top)));
                }
                to.target = t.toArray(); to.r = dd / (W / f.H < 0.8 ? 1.3 : 1); poseAt(dir, t, dd, W, f.H);
                listAt = atPx(f.left + besideFan + listW / 2, f.top, t, W, f.H);
              }
            }
          }
          view.look(keep ? { target: to.target, r: to.r } : to);
        },
        fitted: () => fitted,
        // (the screen's size changed while framed for a fixed view)
        resized() { const c = view.renderer.domElement; return fitted && sizeWas !== `${c.clientWidth}x${c.clientHeight}`; },
        state: () => (st ? { rho: st.rho, off: st.off, turn: st.turn / RAD, images: st.images.map((im) => ({ p: im.p, b: im.b, hidden: im.hidden, arcsec: real(im.alpha) })) } : null),
      };
    })();
    // dragging (scenes 3 and 4): the gold ray's start (x = −XL) along a level line across the light's way; the Earth (x = XE)
    // the same in the basic mode, and in the advanced mode anywhere in the plane x = XE — straight where the plane faces the
    // pointer (the fixed view "우", or a free view turned round behind the Earth), else up–down or across, by the way the
    // pointer first goes (6 px). The place first held keeps under the pointer.
    {
      const ray = new T.Raycaster(), w0 = new T.Vector3(), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
      const which = () => (isLens(ctx.values) ? 'lens' : isHole(ctx.values) && !isNear(ctx.values) ? 'hole' : null);
      // how far along the line (through p, along u) the point nearest the pointer's ray is; null when the ray runs along it
      const along = (r, p, u) => { w0.copy(r.origin).sub(p); const b = r.direction.dot(u), d = r.direction.dot(w0), den = 1 - b * b; return den > 1e-4 ? (w0.dot(u) - b * d) / den : null; };
      const onScreen = (r) => { const q = r.origin.clone().addScaledVector(r.direction, 10).project(view.camera), c = view.renderer.domElement; return [q.x * c.clientWidth / 2, -q.y * c.clientHeight / 2]; };
      const screenOf = (p) => { const q = p.clone().project(view.camera), c = view.renderer.domElement; return [q.x * c.clientWidth / 2, -q.y * c.clientHeight / 2]; };
      // { how: 'plane' | 'axis' | null (not yet), at: the Earth then, s: the pointer on the screen then, r0: its ray then,
      //   grab (plane: where it was held, from the Earth), u, mid, half, t0 (axis: the line, its half length, where it was held) }
      let hold = null;
      const lineRail = (p, u, half) => [[p.clone().addScaledVector(u, -half), p.clone().addScaledVector(u, half)]];
      const ringRail = (R) => Array.from({ length: 96 }, (_, k) => [turnedAt(R, k / 96 * TAU), turnedAt(R, (k + 1) / 96 * TAU)]);
      const turnedAt = (R, a) => new T.Vector3(XE, YL + R * Math.sin(a), R * Math.cos(a));
      // the line the Earth may go along, through where it was: its length kept within the dashed circle
      function axis(u) {
        const R = lens.reach(), at = hold.at, c = u === Y ? at.z : at.y - YL, half = Math.sqrt(Math.max(R * R - c * c, 0));
        const mid = u === Y ? new T.Vector3(XE, YL, at.z) : new T.Vector3(XE, at.y, 0);
        const t = along(hold.r0, mid, u);   // (the place first held keeps under the pointer)
        hold.how = 'axis'; hold.u = u; hold.mid = mid; hold.half = half; hold.t0 = t === null ? null : t - (u === Y ? at.y - YL : at.z);
        // (the line very short — the Earth near the circle's edge across it: not kept to it, the Earth goes round the circle)
        if (half < 0.5) hold.half = Infinity;
        lens.showRail(locked() ? ringRail(lens.rhoNow()) : half < 0.5 ? ringRail(R) : lineRail(mid, u, half + 0.3));
      }
      // the slider of the distance locked (탐구): basic, the Earth stays; advanced, it only goes round at that distance
      const locked = () => ctx.locked.has(ctx.values.lensKind !== 'galaxy' ? 'sunB' : 'galB');
      // the plane faces the pointer: not in the fixed views 정면 and 상단 (there: up–down, and across, as said)
      function facing(r) {
        const t = (XE - r.origin.x) / r.direction.x;
        return Math.abs(r.direction.x) >= 0.5 && t > 0 && !(ctx.view.kind === 'fixed' && (ctx.view.dir === 'front' || ctx.view.dir === 'top')) ? t : 0;
      }
      view.setTool({
        // (basic, the fixed view 정면: the Earth would only come nearer or go farther — not dragged there)
        pick(r) { const w = which(); if (!w || (w === 'lens' && !ctx.advanced && ctx.view.kind === 'fixed' && ctx.view.dir === 'front')) return null; ray.ray.copy(r); world.updateMatrixWorld(true); return ray.intersectObject((w === 'lens' ? lens : hole).grip, false).length ? { kind: 'grip' } : null; },
        cursor: (grip) => (grip ? 'grab' : ''),
        start(grip, r) {
          hold = null; if (which() !== 'lens') return true;
          hold = { at: lens.earthAt().clone(), s: onScreen(r), r0: r.clone() };
          const t = facing(r);
          if (!ctx.advanced) { if (locked()) { hold = null; return true; } axis(Z); }
          else if (t) {
            const hit = r.origin.clone().addScaledVector(r.direction, t);
            hold.how = 'plane'; hold.grab = hit.sub(hold.at); lens.showRail(ringRail(locked() ? lens.rhoNow() : lens.reach()));
          } else hold.how = null;
          return true;
        },
        move(r) {
          const w = which(); if (!w) return;
          if (w === 'hole') {   // (the gold ray's start: along the level line, as before)
            const z = along(r, new T.Vector3(-XL, Y4, 0), Z); if (z !== null) hole.dragTo(z); return;
          }
          if (!hold) return;
          if (hold.how === 'plane') {   // (where the pointer's ray meets the plane, less where it first held the Earth)
            const t = (XE - r.origin.x) / r.direction.x; if (!(Math.abs(r.direction.x) >= 0.5 && t > 0)) return;   // (the plane seen edge on, or behind)
            const hit = r.origin.clone().addScaledVector(r.direction, t).sub(hold.grab);
            lens.dragAt(hit.y - YL, hit.z); return;
          }
          if (!hold.how) {   // (not yet decided: the way the pointer first goes, up–down or across, as the two lines look on the screen)
            const [x1, y1] = onScreen(r), dx = x1 - hold.s[0], dy = y1 - hold.s[1], m = Math.hypot(dx, dy); if (m < 6) return;
            const o = screenOf(hold.at), sy = screenOf(hold.at.clone().add(Y)), sz = screenOf(hold.at.clone().add(Z));
            const fit = (q) => { const ex = q[0] - o[0], ey = q[1] - o[1], n = Math.hypot(ex, ey) || 1; return Math.abs(ex * dx + ey * dy) / n / m; };
            // (a line seen much shorter than the other — looking along it — is not taken: 정면, up–down; 상단, across)
            const ly = Math.hypot(sy[0] - o[0], sy[1] - o[1]), lz = Math.hypot(sz[0] - o[0], sz[1] - o[1]);
            axis(ly < 0.5 * lz ? Z : lz < 0.5 * ly ? Y : fit(sy) > fit(sz) ? Y : Z);
          }
          const t = along(r, hold.mid, hold.u); if (t === null) return;
          if (hold.t0 === null) hold.t0 = t - (hold.u === Y ? hold.at.y - YL : hold.at.z);
          const v = Math.max(-hold.half, Math.min(hold.half, t - hold.t0));   // (kept on the lit line, within the circle)
          if (hold.u === Y) lens.dragAt(v, hold.at.z); else lens.dragAt(hold.at.y - YL, v);
        },
        end() { hold = null; lens.showRail(null); moved = true; },
      });
    }

    // ================= scene 4: a star made heavier until it is a black hole — out in space =================
    // The star keeps the Sun's radius R (drawn SR); its mass M grows, and with it r_s = 2GM/c². Light comes in from the left
    // in the level plane through the star's middle, each ray at its own height b, along the Schwarzschild light path (exact,
    // not drawn larger): u = 1/r against the angle φ, u'' + u = (3/2) r_s u², from far away (u = 0, du/dφ = 1/b). A ray
    // ends on the star's surface, or at the horizon once R = r_s. The light is drawn going at an even pace along its way.
    const hole = (() => {
      const g = new T.Group(); world.add(g);
      const P = (x, z, y = Y4) => new T.Vector3(x, y, z);
      const glowTex = kit.canvasTexture(256, 256, (c, w) => {
        const r = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        r.addColorStop(0, 'rgba(255, 214, 140, 0.9)'); r.addColorStop(0.45, 'rgba(255, 190, 110, 0.35)'); r.addColorStop(1, 'rgba(255, 170, 90, 0)');
        c.fillStyle = r; c.fillRect(0, 0, w, w);
      });
      const star = add(g, new T.SphereGeometry(SR, 48, 32), glowOf(0xffd27a), 0, Y4, 0, false, false);
      const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, blending: T.AdditiveBlending, transparent: true, depthWrite: false })); halo.scale.set(SR * 3.4, SR * 3.4, 1); halo.position.set(0, Y4, 0); g.add(halo);
      const dark = add(g, new T.SphereGeometry(SR, 48, 32), new T.MeshBasicMaterial({ color: 0x000000 }), 0, Y4, 0, false, false);
      const plane = new T.Mesh(new T.CircleGeometry(REACH4, 96), new T.MeshBasicMaterial({ color: 0x6f7fb0, transparent: true, opacity: 0.07, depthWrite: false, side: T.DoubleSide }));
      plane.rotation.x = -Math.PI / 2; plane.position.y = Y4; g.add(plane);   // (the plane the light goes in, faintly: where things are)
      // circles in that plane, seen through the star: r_s, and 1.5 r_s (where light can go round)
      const circleOf = (color) => { const m = pathOf(g, color, 0.014, 200); m.material.depthTest = false; m.renderOrder = 12; return m; };
      const rsLine = circleOf(0xff8a7a), roundLine = circleOf(0xbfd0ff);
      const rsDot = add(g, new T.SphereGeometry(0.035, 10, 8), new T.MeshBasicMaterial({ color: 0xff8a7a, depthTest: false }), 0, Y4, 0, false, false); rsDot.renderOrder = 12;
      const dashedCircle = (r, n = 64) => { const out = []; for (let k = 0; k < n; k++) out.push([P(r * Math.cos(k / n * TAU), r * Math.sin(k / n * TAU)), P(r * Math.cos((k + 0.5) / n * TAU), r * Math.sin((k + 0.5) / n * TAU))]); return out; };
      // the light coming in: pale rays either side, and the gold one whose height is dragged
      const HEIGHTS = [0.45, 0.9, 1.35, 1.9, 2.6, 3.4].flatMap((b) => [b, -b]);
      const pale = HEIGHTS.map(() => { const m = pathOf(g, LIGHT, 0.012, 320); m.material.opacity = 0.5; return m; });
      const gold = pathOf(g, LIGHT, 0.026, 320);
      const heads = new T.InstancedMesh(new T.SphereGeometry(0.06, 10, 8), glowOf(0xfff2c8), HEIGHTS.length + 1); heads.frustumCulled = false; g.add(heads);
      const grip = add(g, new T.SphereGeometry(0.45, 10, 8), new T.MeshBasicMaterial({ visible: false }), -XL, Y4, 1.6, false, false);
      const knob = add(g, new T.SphereGeometry(0.11, 16, 12), glowOf(0xfff2c8), -XL, Y4, 1.6, false, false);
      const marks = pathOf(g, SEEN, 0.01, 120);   // the gold ray's height, and the edge inside which light is drawn in (black hole)
      // the clocks: one on the star's surface (just outside the horizon, once a black hole), one far away
      const face = kit.canvasTexture(256, 256, (c, w) => {
        c.fillStyle = '#f7f3ea'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 6, 0, TAU); c.fill(); c.lineWidth = 10; c.strokeStyle = '#3a4256'; c.stroke();
        for (let k = 0; k < 12; k++) {
          const a = k / 12 * TAU, r1 = w / 2 - 18, r2 = w / 2 - (k % 3 ? 34 : 48);
          c.lineWidth = k % 3 ? 4 : 8; c.beginPath(); c.moveTo(w / 2 + Math.sin(a) * r1, w / 2 - Math.cos(a) * r1); c.lineTo(w / 2 + Math.sin(a) * r2, w / 2 - Math.cos(a) * r2); c.stroke();
        }
      });
      function clockOf(x, z) {   // a dial turned to the camera; its hand goes round once in 60 s of its own time
        const c = new T.Group(); c.position.set(x, Y4, z); g.add(c);
        c.add(new T.Mesh(new T.CircleGeometry(0.32, 40), new T.MeshBasicMaterial({ map: face })));
        const hand = new T.Group(); c.add(hand);
        const stick = new T.Mesh(new T.PlaneGeometry(0.026, 0.25), new T.MeshBasicMaterial({ color: 0xc0392b })); stick.position.set(0, 0.1, 0.01); hand.add(stick);
        return { c, hand };
      }
      const clocks = { s: clockOf(0, -SR - 0.45), f: clockOf(-XL + 0.6, -4.3) };
      view.onUpdate(() => { if (isHole(ctx.values)) for (const one of Object.values(clocks)) one.c.lookAt(view.camera.position); return false; });
      const L = { cs: labelOf(false, -0.4), cf: labelOf(false, -0.4), body: labelOf(false, 0), rs: labelOf(false, 0.2), round: labelOf(false, 0.2), aim: labelOf(false, 0.25),
        edge: labelOf(false, 0.2), come: labelOf(false, -1e-6), go: labelOf(false, -1e-6), list: labelOf(true, -0.01) };
      L.list.l.shift = -1e-6;   // (the list's places are places of the screen: it hangs from them, with no step down in the scene)

      // ---------- the light's ways ----------
      function rayOf(b, rs, surf) {   // the way of a ray at height b (units); rs: r_s; surf: where it ends (the surface or the horizon)
        if (Math.abs(b) < 1e-3) return { pts: [[-XL, 0], [-surf, 0]], hit: true, bend: null };   // (straight in along the line through the middle)
        const sign = b < 0 ? -1 : 1, B = Math.abs(b), h = 0.004, f = (q) => 1.5 * rs * q * q - q, out = [];
        let u = 0, w = 1 / B, phi = 0, hit = false, last = null;
        const put = (uu, a) => {
          const r = 1 / uu, x = -r * Math.cos(a), z = sign * r * Math.sin(a);
          if (x >= -XL && r < REACH4) {
            // (the first point: the way begins where it crosses x = −XL, between this point and the one before; far out it is all but straight)
            if (!out.length && last && last[0] < -XL) { const q = (-XL - last[0]) / (x - last[0]); out.push([-XL, last[1] + (z - last[1]) * q]); }
            out.push([x, z]);
          }
          last = [x, z];
        };
        for (let n = 0; n < 7000; n++) {
          const k1u = w, k1w = f(u), k2u = w + h / 2 * k1w, k2w = f(u + h / 2 * k1u), k3u = w + h / 2 * k2w, k3w = f(u + h / 2 * k2u), k4u = w + h * k3w, k4w = f(u + h * k3u);
          const u0 = u; u += h / 6 * (k1u + 2 * k2u + 2 * k3u + k4u); w += h / 6 * (k1w + 2 * k2w + 2 * k3w + k4w); phi += h;
          if (u >= 1 / surf) { put(1 / surf, phi - h + h * (1 / surf - u0) / (u - u0)); hit = true; break; }   // (ended on the surface: the last point put on it)
          if (u <= 0) { phi += -h + h * u0 / (u0 - u); break; }   // gone far away again (the angle where u = 0, between the steps)
          put(u, phi);
        }
        return { pts: out, hit, bend: hit ? null : phi - Math.PI };
      }
      const along = (pts) => { const s = [0]; for (let k = 1; k < pts.length; k++) s.push(s[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); return s; };
      let rays = [], aimRay = null, t4 = 0;
      const starOf = () => { const M = massOf(ctx.values), f = Math.min(1, M / M_MAX); return { M, f, rs: SR * f, black: f > 0.9999 }; };
      function solve() {
        rays = HEIGHTS.map(make);
        aimRay = make(aimZ());
        drawnAt = null; moved = true;
      }
      // the gold ray's height in the scene: the slider's sign turned over, so that + is up on a wide screen and right on an
      // upright one, as the slider goes (the scene's +z is down the wide screen, left on the upright one)
      const aimZ = () => -(Number(ctx.values.aim4) || 0) * SR;
      // the far clock's time (in units: lengths over c) at each point of a way: between two points, with r the distance from
      // the middle, dt² = dr²/(1 − r_s/r)² + r²dφ²/(1 − r_s/r) (a ray of light), the dr part summed exactly (Δr + r_s ln…);
      // a ray that ends on the horizon gets there at t = ∞
      function farTimes(pts, rs) {
        const t = [0];
        for (let k = 1; k < pts.length; k++) {
          const r0 = Math.hypot(...pts[k - 1]), r1 = Math.hypot(...pts[k]);
          if (r1 - rs < 1e-9) { t.push(Infinity); continue; }
          const A = Math.abs(r1 - r0 + rs * Math.log((r1 - rs) / (r0 - rs))), rm = (r0 + r1) / 2;
          const dphi = Math.atan2(pts[k - 1][0] * pts[k][1] - pts[k - 1][1] * pts[k][0], pts[k - 1][0] * pts[k][0] + pts[k - 1][1] * pts[k][1]);
          t.push(t[k - 1] + Math.sqrt(A * A + rm * rm * dphi * dphi / (1 - rs / rm)));
        }
        return t;
      }
      // the last stretch into the horizon (ending at t = ∞): from r0 at t0, where it is at the far clock's time τ — near the
      // horizon a ray goes all but straight in, t − t0 = (r0 − r) + r_s ln((r0 − r_s)/(r − r_s)), solved by halving
      const inTo = (r0, rs, dt) => { let lo = rs, hi = r0; for (let n = 0; n < 60; n++) { const m = (lo + hi) / 2; if (r0 - m + rs * Math.log((r0 - rs) / (m - rs)) > dt) lo = m; else hi = m; } return (lo + hi) / 2; };
      const NEAR4 = 0.003;   // (how near the horizon a ray going in counts as having got there, for the light to be over)
      function make(b) {
        const { rs } = starOf(), r = rayOf(b, rs, SR);
        // (straight in: two points only — cut into 200 pieces, closer near the end, so that the head keeps the far clock's time between them)
        if (r.pts.length === 2) { const [[x0], [x1]] = r.pts; r.pts = Array.from({ length: 201 }, (_, k) => [x1 + (x0 - x1) * (1 - k / 200) ** 2, 0]); }
        r.s = along(r.pts); r.len = r.s[r.s.length - 1] || 0; r.v = r.pts.map(([x, z]) => P(x, z));
        r.t = farTimes(r.pts, rs); r.rs = rs;
        const n = r.t.length, tl = r.t[n - 1];
        if (n < 2) r.end = 0;
        else if (isFinite(tl)) r.end = tl;
        else {   // (into the horizon: from the last point still farther than NEAR4 from it, the straight-in rule)
          let k = n - 2; while (k > 0 && Math.hypot(...r.pts[k]) - rs < NEAR4) k--;
          const r0 = Math.hypot(...r.pts[k]); r.end = r.t[k] + Math.max(0, r0 - rs - NEAR4 + rs * Math.log((r0 - rs) / NEAR4));
        }
        return r;
      }
      let drawnAt = null;   // (how far the light was drawn last: once it has all passed, the ways are not drawn again)
      // the way drawn up to s: basic, the length along it; advanced (by), the far clock's time; the head where it has got to (null once ended)
      function upTo(mesh, r, s, by) {
        if (!r.pts.length) { mesh.count = 0; return null; }
        if (s === Infinity) { setPath(mesh, thin(r.v, 300)); return null; }
        let k = 1; while (k < r.pts.length && by[k] < s) k++;
        const pts = r.v.slice(0, k);
        let head = null;
        if (k < r.pts.length) {
          const [x0, z0] = r.pts[k - 1], [x1, z1] = r.pts[k];
          let q;
          if (isFinite(by[k])) q = (s - by[k - 1]) / ((by[k] - by[k - 1]) || 1);
          else { const r0 = Math.hypot(x0, z0), rr = inTo(r0, r.rs, s - by[k - 1]); q = (r0 - rr) / ((r0 - Math.hypot(x1, z1)) || 1); }
          head = P(x0 + (x1 - x0) * q, z0 + (z1 - z0) * q); pts.push(head);
        }
        setPath(mesh, thin(pts, 300));
        return head;
      }
      const far = () => ctx.advanced;   // (advanced: the light drawn at the far clock's time)
      const lastOf = () => (far() ? Math.max(aimRay.end, ...rays.map((r) => r.end)) : Math.max(aimRay.len, ...rays.map((r) => r.len)));
      const bendText = (rad) => { const deg = Math.abs(rad) / RAD; return deg >= 1 ? `${fix(deg, 1)}°` : `${fix(deg * 3600, deg * 3600 >= 100 ? 0 : 2)}″`; };

      // ---------- the graphs ----------
      ctx.pictures.rate = {   // the clock on the surface against the mass: √(1 − r_s/R) = √(1 − M/M_max)
        key: () => String(ctx.values.mass),
        paint(gc, w, h, size) {
          const { M } = starOf(), left = size * 2.6, right = w - size * 0.8, top = size * 1.6, bottom = h - size * 2.6;
          const px = (m) => left + m / M_MAX * (right - left), py = (q) => bottom - q * (bottom - top);
          readAxes(gc, { left, right, top, bottom, x0: 0, x1: M_MAX, y0: 0, y1: 1, px, py, xName: '별의 질량', read: { x: (m) => `태양 질량의 ${powText(m)}배`, y: rateText } });   // (read by pressing: both as the list of values writes them)
          gc.strokeStyle = 'rgba(243, 238, 223, 0.5)'; gc.lineWidth = 1.2;
          gc.beginPath(); gc.moveTo(left, top - size * 0.4); gc.lineTo(left, bottom); gc.lineTo(right, bottom); gc.stroke();
          gc.fillStyle = '#f3eedf'; gc.textAlign = 'left'; gc.fillText('표면 시계의 빠르기 (멀리 있는 시계 = 1)', 0, size * 0.75);
          gc.textAlign = 'right'; gc.fillText('별의 질량 (× 10⁵ 태양 질량)', right, h - size * 0.45);
          for (const m of [0, 0.5, 1, 1.5, 2]) { gc.textAlign = 'center'; gc.fillText(fix(m, 1), px(m * 1e5), bottom + size * 0.9); }
          gc.textAlign = 'right'; for (const q of [0, 0.5, 1]) gc.fillText(fix(q, 1), left - size * 0.2, py(q) + size * 0.3);
          gc.strokeStyle = GOLD; gc.lineWidth = 2; gc.beginPath();
          for (let k = 0; k <= 200; k++) { const m = M_MAX * k / 200, q = Math.sqrt(Math.max(0, 1 - m / M_MAX)); if (k) gc.lineTo(px(m), py(q)); else gc.moveTo(px(m), py(q)); }
          gc.stroke(); if (gc.reading) readLine(gc, Array.from({ length: 201 }, (_, k) => [M_MAX * k / 200, Math.sqrt(Math.max(0, 1 - k / 200))]), px, py, undefined, GOLD);
          gc.fillStyle = '#fff2c8'; gc.beginPath(); gc.arc(px(M), py(Math.sqrt(Math.max(0, 1 - M / M_MAX))), 4.5, 0, TAU); gc.fill(); readDot(gc, px(M), py(Math.sqrt(Math.max(0, 1 - M / M_MAX))), Math.sqrt(Math.max(0, 1 - M / M_MAX)), '#fff2c8');   // (the star's own value, not one read off the px: 1 − 2.12 × 10⁻⁶)
        },
      };
      let bendCache = null;
      ctx.pictures.bend4 = {   // how much a ray is bent against its height, for this mass (broken where the rays end on the star)
        key: () => `${ctx.values.mass}/${ctx.values.aim4}`,
        paint(gc, w, h, size) {
          const { rs, M } = starOf();
          if (!bendCache || bendCache.M !== M) {
            const pts = []; for (let k = 0; k <= 90; k++) { const b = 0.05 + 4.45 * k / 90, r = rayOf(b, rs, SR); pts.push([b, r.hit ? null : Math.abs(r.bend)]); }
            bendCache = { M, pts };
          }
          const live = bendCache.pts.filter(([, a]) => a !== null), top0 = Math.max(...live.map(([, a]) => a), 1e-12);
          const inDeg = top0 / RAD >= 1, unit = inDeg ? 1 / RAD : 3600 / RAD, peak = top0 * unit;
          // the axis's top: a round number over the largest bend (near the edge of capture, where it grows without end, 400°)
          const yMax = inDeg && peak > 180 ? 400 : [1, 2, 5, 10, 20].map((k) => k * 10 ** Math.floor(Math.log10(peak))).find((v) => v >= peak * 1.05);
          const left = size * 2.6, right = w - size * 0.8, top = size * 1.6, bottom = h - size * 2.6;
          const px = (b) => left + b / 4.5 * (right - left), py = (a) => bottom - Math.min(a * unit, yMax) / yMax * (bottom - top);
          // (read by pressing: the angle in the axis's unit, written as the list of values writes it; the curve where it is drawn at the top edge stands for more and is not read)
          const sayA = (a) => (inDeg ? `${fix(a, 1)}°` : `${fix(a, a >= 100 ? 0 : 2)}″`);
          readAxes(gc, { left, right, top, bottom, x0: 0, x1: 4.5, y0: 0, y1: yMax, px, py, xName: '겨냥 높이의 크기', read: { x: (b) => `${fix(b, 2)} × 별 반지름`, y: sayA } });
          gc.strokeStyle = 'rgba(243, 238, 223, 0.5)'; gc.lineWidth = 1.2;
          gc.beginPath(); gc.moveTo(left, top - size * 0.4); gc.lineTo(left, bottom); gc.lineTo(right, bottom); gc.stroke();
          gc.fillStyle = '#f3eedf'; gc.textAlign = 'left'; gc.fillText(inDeg ? '휘어진 각 (°)' : '휘어진 각 (″)', 0, size * 0.75);
          gc.textAlign = 'right'; gc.fillText('겨냥 높이의 크기 (× 별 반지름)', right, h - size * 0.45);
          for (const b of [1, 2, 3, 4]) { gc.textAlign = 'center'; gc.fillText(String(b), px(b), bottom + size * 0.9); }
          gc.textAlign = 'right'; gc.fillText(String(Number(yMax.toPrecision(2))), left - size * 0.2, top + size * 0.3); gc.fillText('0', left - size * 0.2, bottom + size * 0.3);
          gc.strokeStyle = GOLD; gc.lineWidth = 2; gc.beginPath(); let on = false;
          for (const [b, a] of bendCache.pts) { if (a === null) { on = false; continue; } if (on) gc.lineTo(px(b), py(a)); else gc.moveTo(px(b), py(a)); on = true; }
          gc.stroke(); if (gc.reading) readLine(gc, bendCache.pts.map(([b, a]) => [b, a === null || a * unit >= yMax ? NaN : a]), px, py, undefined, GOLD);   // (read as the dot on it is: one value there)
          if (aimRay && !aimRay.hit) { gc.fillStyle = '#fff2c8'; gc.beginPath(); gc.arc(px(Math.abs(Number(ctx.values.aim4) || 0)), py(Math.abs(aimRay.bend)), 4.5, 0, TAU); gc.fill(); readDot(gc, px(Math.abs(Number(ctx.values.aim4) || 0)), py(Math.abs(aimRay.bend)), Math.abs(aimRay.bend) * unit, '#fff2c8'); }
        },
      };

      // advanced: how far the gold ray has come along its way (as drawn) against the far clock's time, beside light going at
      // c (a dashed line, of slope 1) — flatter near the star; into a black hole, flat short of the horizon for ever
      const nice = (v) => [1, 2, 5, 10].map((k) => k * 10 ** Math.floor(Math.log10(v))).find((x) => x >= v);
      function reachCurve() {   // [far clock's time (units), length come (units)], out to the end of the graph
        const r = aimRay, out = [], n = r.t.length;
        for (let k = 0; k < n; k++) if (isFinite(r.t[k])) out.push([r.t[k], r.s[k]]);
        if (n > 1 && !isFinite(r.t[n - 1])) {   // (the last stretch into the horizon)
          const r0 = Math.hypot(...r.pts[n - 2]), t0 = r.t[n - 2], s0 = r.s[n - 2], piece = r.s[n - 1] - s0, deep = r0 - Math.hypot(...r.pts[n - 1]);
          for (let j = 1; j <= 60; j++) { const dt = r.end * 1.6 * j / 60; out.push([t0 + dt, s0 + piece * (r0 - inTo(r0, r.rs, dt)) / (deep || 1)]); }
        }
        return out;
      }
      ctx.pictures.reach4 = {
        key: () => `${ctx.values.mass}/${ctx.values.aim4}/${fix(t4, 2)}`,
        paint(gc, w, h, size) {
          if (!aimRay || aimRay.pts.length < 2) return;
          const sec = R_SUN / C, pts = reachCurve(), xMax = nice(aimRay.end * sec * 1.1), yMax = nice(aimRay.len * 1.05);
          const left = size * 2.6, right = w - size * 0.8, top = size * 1.6, bottom = h - size * 2.6;
          const px = (t) => left + Math.min(t * sec, xMax) / xMax * (right - left), py = (l) => bottom - Math.min(l, yMax) / yMax * (bottom - top);
          readAxes(gc, { left, right, top, bottom, x0: 0, x1: xMax, y0: 0, y1: yMax, px, py, xName: '멀리 있는 시계의 시각', read: { x: (t) => `${fix(t, 1)} s`, y: (l) => `${fix(l, 2)} × 별 반지름` } });   // (read by pressing)
          gc.strokeStyle = 'rgba(243, 238, 223, 0.5)'; gc.lineWidth = 1.2;
          gc.beginPath(); gc.moveTo(left, top - size * 0.4); gc.lineTo(left, bottom); gc.lineTo(right, bottom); gc.stroke();
          gc.fillStyle = '#f3eedf'; gc.textAlign = 'left'; gc.fillText('금색 빛이 지나온 길이 (× 별 반지름)', 0, size * 0.75);
          gc.textAlign = 'right'; gc.fillText('멀리 있는 시계의 시각 (s)', right, h - size * 0.45);
          gc.textAlign = 'center'; gc.fillText('0', left, bottom + size * 0.9); gc.fillText(String(xMax), right, bottom + size * 0.9);
          gc.textAlign = 'right'; gc.fillText(String(yMax), left - size * 0.2, top + size * 0.3); gc.fillText('0', left - size * 0.2, bottom + size * 0.3);
          // light going at c all the way: length = time (in units)
          gc.save(); gc.setLineDash([5, 4]); gc.strokeStyle = 'rgba(243, 238, 223, 0.55)'; gc.lineWidth = 1.2;
          const tc = Math.min(yMax, xMax / sec); gc.beginPath(); gc.moveTo(px(0), py(0)); gc.lineTo(px(tc), py(tc)); gc.stroke(); gc.restore();
          readLine(gc, [[0, 0], [tc, tc]], px, py, undefined, 'rgba(243, 238, 223, 0.8)', [5, 4]);
          gc.strokeStyle = GOLD; gc.lineWidth = 2; gc.beginPath(); pts.forEach(([t, l], k) => (k ? gc.lineTo(px(t), py(l)) : gc.moveTo(px(t), py(l)))); gc.stroke();
          if (gc.reading) readLine(gc, pts.map(([t, l]) => [t, t * sec > xMax ? NaN : l]), px, py, undefined, GOLD);   // (past the end of the time axis it is drawn at the edge: not read)
          gc.textAlign = 'right'; gc.fillStyle = GOLD; gc.fillText('금색 빛', right, bottom - size * 1.5);   // (the lower right: under both lines)
          gc.fillStyle = 'rgba(243, 238, 223, 0.8)'; gc.fillText('- - 30만 km/s로 갈 때', right, bottom - size * 0.4);
          const now = t4 * V4;
          const tail = !isFinite(aimRay.t[aimRay.t.length - 1]);
          if (now > 0 && (tail || now <= pts[pts.length - 1][0])) {   // (where the gold ray's head is now; none once it has ended)
            let k = 1; while (k < pts.length && pts[k][0] < now) k++;
            const [ta, la] = pts[Math.min(k, pts.length) - 1], [tb, lb] = pts[Math.min(k, pts.length - 1)], q = tb > ta ? Math.min(1, (now - ta) / (tb - ta)) : 1;
            gc.fillStyle = '#fff2c8'; gc.beginPath(); gc.arc(px(Math.min(now, xMax / sec)), py(la + (lb - la) * q), 4.5, 0, TAU); gc.fill(); if (now * sec <= xMax) readDot(gc, px(now), py(la + (lb - la) * q), undefined, '#fff2c8');
          }
        },
      };

      // ---------- the black hole seen close by (once the star is one): each pixel's light followed back on the GPU (HOLE_GLSL) ----------
      // Drawn into a smaller picture, and only when the camera or a toggle changes, from the shown picture's onBeforeRender
      // (as three.js's Reflector draws its mirror picture). The star's radius SR is r_s here.
      const plain = new T.Group(); for (const o of [...g.children]) plain.add(o); g.add(plain);   // (all of the light's ways above)
      const QUAD = new T.PlaneGeometry(2, 2), FLAT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
      const holeMat = new T.ShaderMaterial({ vertexShader: FLAT, fragmentShader: HOLE_GLSL, depthTest: false, depthWrite: false,
        uniforms: { camPos: { value: new T.Vector3() }, invProj: { value: new T.Matrix4() }, camRot: { value: new T.Matrix4() }, bend: { value: 1 }, diskOn: { value: 1 }, doppler: { value: 0 } } });
      const holeScene = new T.Scene(), flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const quad = new T.Mesh(QUAD, holeMat); quad.frustumCulled = false; holeScene.add(quad);
      const picture = new T.WebGLRenderTarget(2, 2, { depthBuffer: false });
      const shown = new T.Mesh(QUAD, new T.ShaderMaterial({ vertexShader: FLAT, uniforms: { map: { value: picture.texture } },
        fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.0); }',
        depthTest: false, depthWrite: false, transparent: true, blending: T.NoBlending }));
      shown.frustumCulled = false; shown.renderOrder = 999; shown.visible = false; g.add(shown);
      const middle = new T.Vector3(), LONG = window.matchMedia('(pointer: coarse)').matches ? 640 : 960;   // (the picture's long side, in pixels)
      // while the camera is being turned, half as many pixels each way (a phone's frame stays quick, and the frame's own step
      // down of quality is not set off); drawn again sharp the frame after it stops
      // a slow device (a phone, a tablet): three sharp pictures are timed (not the first two, which also build the shader and
      // warm up), and if even the quickest took over 60 ms the picture is made smaller, down to 320 pixels on its long side
      let drawnFor = '', seenFrom = '', sharp = true, still = 0, long = LONG, drawn = 0, times = [];
      const one = new Uint8Array(4);
      view.onUpdate((dt) => { if (!nearOn() || sharp) return false; still += dt; return still >= 0.15; });
      shown.onBeforeRender = (renderer, scene, camera) => {
        const from = [...camera.matrixWorld.elements.map((x) => x.toFixed(5)), camera.projectionMatrix.elements[0].toFixed(5), camera.projectionMatrix.elements[5].toFixed(5)].join();
        if (from !== seenFrom) { seenFrom = from; still = 0; }
        sharp = still >= 0.15;
        const c = renderer.domElement, k = Math.min(1, (sharp ? long : long / 2) / Math.max(c.clientWidth, c.clientHeight, 1));
        const w = Math.max(2, Math.round(c.clientWidth * k)), h = Math.max(2, Math.round(c.clientHeight * k)), un = holeMat.uniforms;
        g.localToWorld(middle.set(0, Y4, 0));
        un.camPos.value.copy(camera.position).sub(middle).divideScalar(SR);
        un.camRot.value.copy(camera.matrixWorld); un.invProj.value.copy(camera.projectionMatrixInverse);
        un.bend.value = ctx.values.straight ? 0 : 1; un.diskOn.value = ctx.values.disk ? 1 : 0; un.doppler.value = dopplerOn() ? 1 : 0;
        const key = [w, h, from, un.bend.value, un.diskOn.value, un.doppler.value].join();
        if (key === drawnFor) return;
        drawnFor = key;
        if (picture.width !== w || picture.height !== h) picture.setSize(w, h);
        const before = renderer.getRenderTarget(), t0 = performance.now(), timing = sharp && drawn > 1 && times.length < 3;
        renderer.setRenderTarget(picture); renderer.render(holeScene, flatCam);
        if (timing) {   // (reading one pixel back waits until the picture is done)
          renderer.readRenderTargetPixels(picture, 0, 0, 1, 1, one); times.push(performance.now() - t0);
          if (((times.length === 3 && Math.min(...times) > 60) || times[times.length - 1] > 150) && long > 320) { long = Math.max(320, Math.round(long * 0.75)); drawnFor = ''; times = []; moved = true; }
        }
        renderer.setRenderTarget(before); drawn++;
      };
      const nearOn = () => isNear(ctx.values);
      const dopplerOn = () => ctx.advanced && nearOn() && Boolean(ctx.values.disk) && Boolean(ctx.values.doppler);
      // how straight down the camera looks: the height of its way from the middle (1: straight down)
      const downness = () => view.camera.position.clone().sub(g.localToWorld(middle.set(0, Y4, 0))).normalize().y;
      // (advanced, doppler on) the side of the disk coming towards the camera is always the left of the screen: the camera is
      // always over the disk, which goes round counterclockwise seen from above. Each side named just outside the disk's edge
      // at the height of its middle, kept in the screen's free part (clear of the menu button beside it, and moved under or
      // over the list where it would be on it, and over or under the fan menu while it is open); not named looking (nearly)
      // straight down, where the two are alike.
      const across = new T.Vector3(), edgeAt = new T.Vector3();
      function sideNames() {
        let changed = false;
        const on = dopplerOn() && downness() < 0.985;
        g.localToWorld(middle.set(0, Y4, 0)); across.setFromMatrixColumn(view.camera.matrixWorld, 0); across.y = 0; across.normalize();
        const fb = on && freeBox(), list = L.list.l.el, box = on && view.renderer.domElement.getBoundingClientRect();
        const opened = on ? [...document.querySelectorAll('.fan.open svg > g, .submenu button')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0) : [];
        const fanBox = opened.length && { l: Math.min(...opened.map((r) => r.left)) - box.left - 6, t: Math.min(...opened.map((r) => r.top)) - box.top - 6,
          r: Math.max(...opened.map((r) => r.right)) - box.left + 6, b: Math.max(...opened.map((r) => r.bottom)) - box.top + 6 };
        for (const [side, sgn, text] of [[L.come, -1, '다가오는 쪽'], [L.go, 1, '멀어지는 쪽']]) {
          const q = edgeAt.copy(middle).addScaledVector(across, sgn * 12.5 * SR).project(view.camera), show = on && q.z < 1;
          if (side.l.el.hidden === show) { side.l.show(show); changed = true; }
          if (!show) continue;
          side.l.write(text);
          const el = side.l.el, w = el.offsetWidth, h = el.offsetHeight, inY = (t) => Math.min(Math.max(t, fb.top), Math.max(fb.top, fb.bottom - h));
          let top = inY((1 - q.y) / 2 * fb.H);
          const place = () => { const lb = fb.fan && top < fb.fan.bottom && top + h > fb.fan.top ? fb.fan.right : fb.left; return Math.min(Math.max((q.x + 1) / 2 * fb.W - w / 2, lb), Math.max(lb, fb.right - w)); };
          let left = place();
          if (!list.hidden) {
            const r = list.getBoundingClientRect(), lt = r.top - box.top, lbm = r.bottom - box.top, ll = r.left - box.left, lr = r.right - box.left;
            if (left < lr && left + w > ll && top < lbm && top + h > lt) { top = lbm + 6 + h <= fb.bottom ? lbm + 6 : inY(lt - 6 - h); left = place(); }
          }
          if (fanBox && left < fanBox.r && left + w > fanBox.l && top < fanBox.b && top + h > fanBox.t) {
            top = fanBox.t - h >= fb.top ? fanBox.t - h : fanBox.b + h <= fb.bottom ? fanBox.b : top; left = place();
          }
          q.set((left + w / 2) / fb.W * 2 - 1, 1 - top / fb.H * 2, q.z).unproject(view.camera);
          if (q.distanceTo(side.at) > 1e-5) { side.at.copy(q); changed = true; }
        }
        return changed;
      }
      view.onUpdate(() => nearOn() && sideNames());
      // the values sit at a place of the screen, not of the scene (the camera goes round the hole): kept there every frame
      // (wide: the upper right, over the disk; upright: under the hole)
      // (wide: as far right as 0.52 of the half width, less when the list would run past the right edge; a low wide screen,
      // a phone held sideways, keeps it under the buttons at the top and shortens it; upright: its foot just over the assumptions)
      const short = () => !tall() && (L.list.l.el.parentElement?.clientHeight || innerHeight) < 500;
      const listSpot = () => {
        const el = L.list.l.el, box = el.parentElement?.getBoundingClientRect(), W = box?.width || innerWidth, H = box?.height || innerHeight;
        const x = Math.min(0.52, 1 - (el.offsetWidth / 2 + 10) / (W / 2)), under = document.querySelector('.premise:not([hidden])');
        const foot = under && box ? under.getBoundingClientRect().top - box.top - 8 : H * 0.85, top = Math.min(foot - el.offsetHeight, H * 0.69);
        return new T.Vector3(tall() ? 0 : x, tall() ? 1 - 2 * top / H : short() ? 1 - 2 * 64 / H : 0.8, 0.5).unproject(view.camera);
      };
      view.onUpdate(() => { if (!nearOn() || L.list.l.el.hidden) return false; if (listSpot().distanceTo(L.list.at) < 1e-5) return false; drawNear(ctx.values); return true; });
      // the list's place moved, if need be, so that the list is all on the screen (a less wide screen sees less on either side)
      // and its foot over the assumptions (the list hangs from its place)
      const inside = (p) => {
        const el = L.list.l.el, box = el.parentElement?.getBoundingClientRect(), W = box?.width || innerWidth, H = box?.height || innerHeight;
        const half = Math.min(1, (el.offsetWidth / 2 + 10) / (W / 2)), q = p.clone().project(view.camera), under = document.querySelector('.premise:not([hidden])');
        q.x = Math.max(-1 + half, Math.min(1 - half, q.x));
        if (under && box) q.y = Math.max(q.y, 1 - 2 * (under.getBoundingClientRect().top - box.top - 8 - el.offsetHeight) / H);
        return q.unproject(view.camera);
      };
      // wide: the edge of capture named on the left of its dashed line, at its middle (the gold ray may be aimed either side)
      const leftOf = (p) => {
        const el = L.edge.l.el, W = el.parentElement?.clientWidth || innerWidth, q = p.clone().project(view.camera);
        const x = Math.max(el.offsetWidth / 2 + 10, (q.x + 1) / 2 * W - 40 - el.offsetWidth / 2);
        q.x = 2 * x / W - 1; return q.unproject(view.camera);
      };
      // wide: the path view's list at a place of the screen, the lower right over the assumptions; if the gold ray's way goes
      // under it there (aimed low, a light star: nearly straight), the list is lifted to just over the way, while there is room
      const seen = new T.Vector3();
      const pathSpot = () => {
        const el = L.list.l.el, box = el.parentElement?.getBoundingClientRect(), W = box?.width || innerWidth, H = box?.height || innerHeight;
        const w = el.offsetWidth, h = el.offsetHeight, half = Math.min(1, (w / 2 + 10) / (W / 2)), under = document.querySelector('.premise:not([hidden])');
        let foot = under && box ? under.getBoundingClientRect().top - box.top - 8 : H * 0.85;
        let high = Infinity, meets = false;
        for (const p of aimRay ? aimRay.v : []) {
          seen.copy(p).project(view.camera);
          const x = (seen.x + 1) / 2 * W, y = (1 - seen.y) / 2 * H;
          if (x < W - 10 - w - 6) continue;
          high = Math.min(high, y); if (y > foot - h - 6 && y < foot + 6) meets = true;
        }
        if (meets && box && high - 10 - h > Math.max(96, 0.12 * H)) {   // (not where another name is: then the way goes under the list)
          const top = high - 10 - h + box.top, bottom = high - 10 + box.top, right = box.left + W - 10, left = right - w;
          const hit = Object.values(L).some((o) => o !== L.list && !o.l.el.hidden && (() => { const r = o.l.el.getBoundingClientRect(); return r.right > left && r.left < right && r.bottom > top && r.top < bottom; })());
          if (!hit) foot = high - 10;
        }
        return new T.Vector3(1 - half, 1 - 2 * (foot - h) / H, 0.5).unproject(view.camera);
      };
      // upright: the knob's name and the edge's both sit over the line the light starts from: the edge's goes to the other side
      // of the middle from the knob, clear of the knob's name, and the knob's moves inward if the screen leaves no room
      let aimBase = null;
      const sideBySide = () => {
        const W = L.aim.l.el.parentElement?.clientWidth || innerWidth, wa = L.aim.l.el.offsetWidth / 2, we = L.edge.l.el.offsetWidth / 2;
        const k = aimBase.clone().project(view.camera), e = P(-XL - 0.4, 0).project(view.camera);
        const px = (q) => (q.x + 1) / 2 * W, toX = (q, x) => { q.x = 2 * x / W - 1; return q.unproject(view.camera); };
        const dir = px(k) > px(e) + 1 ? -1 : 1;
        const ec = Math.max(we + 10, Math.min(W - we - 10, px(k) + dir * (wa + 12 + we)));
        let ac = px(k);
        if (!L.edge.l.el.hidden) ac = dir > 0 ? Math.min(ac, ec - we - 12 - wa) : Math.max(ac, ec + we + 12 + wa);
        ac = Math.max(wa + 10, Math.min(W - wa - 10, ac));
        return { a: toX(k, ac), e: toX(e, ec) };
      };
      let listBase = null, edgeBase = null;   // (the path view's list and wide edge name: where they are meant to be; moved as the camera goes)
      view.onUpdate(() => {
        if (!isHole(ctx.values) || nearOn()) return false;
        let changed = false;
        if (listBase && !L.list.l.el.hidden) { const p = tall() ? inside(listBase) : pathSpot(); if (p.distanceTo(L.list.at) > 1e-5) { L.list.at.copy(p); changed = true; } }
        if (edgeBase && !L.edge.l.el.hidden) { const p = leftOf(edgeBase); if (p.distanceTo(L.edge.at) > 1e-5) { L.edge.at.copy(p); changed = true; } }
        if (aimBase && tall()) {
          const { a, e } = sideBySide();
          if (a.distanceTo(L.aim.at) > 1e-5) { L.aim.at.copy(a); changed = true; }
          if (!L.edge.l.el.hidden && e.distanceTo(L.edge.at) > 1e-5) { L.edge.at.copy(e); changed = true; }
        }
        return changed;
      });
      function drawNear(v) {
        for (const one of Object.values(L)) if (one !== L.list) one.l.show(false);
        const bendOn = !v.straight, D = view.camera.position.distanceTo(g.localToWorld(middle.set(0, Y4, 0))) / SR, dop = dopplerOn(), roomy = !tall() && !short();   // (roomy: wide, and not low)
        const down = downness() >= 0.985;   // (looking straight down: no side comes towards the camera)
        const lines = [
          '검은 부분: 블랙홀의 그림자 (이 방향에서는 빛이 오지 않음)',
          bendOn && '그림자는 지름이 사건의 지평선의 약 2.6배로 보입니다',
          !bendOn ? '빛이 휘지 않는다면 그림자는 사건의 지평선 크기입니다' : v.disk ? '그림자 둘레의 가는 빛고리: 블랙홀 둘레를 돌아 나온 원반의 빛' : '그림자 가장자리에서는 뒤쪽 별빛이 휘어 보입니다',
          v.disk && { spare: down ? 3 : 9, text: bendOn ? '블랙홀 뒤쪽 원반의 빛이 휘어 위와 아래로도 보입니다' : '빛이 휘지 않는다면 원반은 평평하게 보입니다' },
          // (advanced, doppler on) why one side is brighter; the slowing of time near the hole, on a wide screen or looking down
          // (looking down no side comes towards the camera, and the names of the two sides are put away: why one side is
          // brighter is left out then)
          dop && { spare: 2, text: `원반의 가스는 블랙홀 둘레를 돕니다${bendOn ? `${tall() ? '<br>' : ' '}(안쪽 끝에서 빛의 속력의 절반)` : ''}` },
          dop && !down && (tall() ? '다가오는 가스의 빛은 진동수가 높아지고 앞쪽으로 모여 밝게<br>보입니다(빛의 도플러 효과). 가스가 더 뜨거운 것이 아닙니다'
            : '다가오는 가스의 빛은 진동수가 높아지고 앞쪽으로 모여 밝게 보입니다(빛의 도플러 효과).<br>가스가 더 뜨거운 것이 아닙니다'),
          dop && (roomy || down) && (tall() ? '블랙홀 가까이에서는 시간이 느리게 가서<br>(빛의 길 보기의 표면 시계와 같은 까닭), 움직임의 효과를 빼면<br>안쪽에서 나온 빛일수록 낸 것보다 더 붉고 어둡게 도착합니다'
            : '블랙홀 가까이에서는 시간이 느리게 가서(빛의 길 보기의 표면 시계와 같은 까닭),<br>움직임의 효과를 빼면 안쪽에서 나온 빛일수록 낸 것보다 더 붉고 어둡게 도착합니다'),
          roomy && `블랙홀 중심에서 보는 곳까지 r<sub>s</sub>의 ${fix(D, 0)}배`,
          !short() && !(tall() && dop) && { spare: 1, text: tall() ? '2019년(M87*)과 2022년(우리은하 중심)에 공개된<br>훨씬 무거운 블랙홀의 사진에도 어두운 그림자와<br>그 둘레의 밝은 고리가 보입니다'
            : '2019년(M87*)과 2022년(우리은하 중심)에 공개된 훨씬 무거운 블랙홀의<br>사진에도 어두운 그림자와 그 둘레의 밝은 고리가 보입니다' },
          dop && roomy && !down && 'M87* 사진의 고리 한쪽이 더 밝은 것도 도는 가스의 이 효과로 설명합니다',
        ];
        // upright, where the list would reach up beside the menu button (a short screen, the fixed viewpoint's two rows of
        // buttons under it): the photographs' line left out first, then the gas's speed, then (looking down, where it is not
        // seen so) the disk behind the hole seen over and under it
        const crowded = () => {
          const fb = freeBox(), el = L.list.l.el, box = el.parentElement.getBoundingClientRect(), under = document.querySelector('.premise:not([hidden])');
          if (!fb.fan || !under) return false;
          return Math.min(under.getBoundingClientRect().top - box.top - 8 - el.offsetHeight, 0.69 * box.height) < fb.fan.bottom && (box.width - el.offsetWidth) / 2 < fb.fan.right;
        };
        for (let k = 0; k <= 3; k++) {
          name(L.list, !!v.numbers, listSpot(), lines.filter((o) => o && !(o.spare <= k)).map((o) => o.text || o).join('<br>'));
          if (v.numbers) L.list.at.copy(listSpot());   // (again after the writing, so that its size is the new one)
          if (!v.numbers || !tall() || !crowded()) break;
        }
        sideNames();
        ctx.key([]);
      }

      return {
        g, labels: Object.values(L), grip, solve,
        toStart() { t4 = 0; solve(); ctx.seek(0); },
        aimed() { aimRay = make(aimZ()); drawnAt = null; moved = true; },
        advance(dt) { t4 += dt; moved = true; },
        ended: () => t4 * V4 > lastOf(),   // (the clocks keep going once the light has passed; playing again then starts it all over)
        // the gold ray's height dragged (its start, on the left), either side of the middle
        dragTo(z) { if (ctx.locked.has('aim4')) return; const v = Math.min(4.5, Math.max(-4.5, Math.round(-z / SR * 20) / 20)) || 0; if (v !== ctx.values.aim4) ctx.set('aim4', v); },
        draw() {
          const near = nearOn(); plain.visible = !near; shown.visible = near;
          if (near) { drawNear(ctx.values); return; }
          L.come.l.show(false); L.go.l.show(false);
          const v = ctx.values, { M, f, rs, black } = starOf(), rate = Math.sqrt(Math.max(0, 1 - f)), wide = !tall();
          star.visible = halo.visible = !black; dark.visible = black;
          // r_s (and 1.5 r_s once outside the star): a circle when it can be seen, else a dot, never drawn larger than it is
          const pxPer = view.renderer.domElement.clientHeight / (2 * Math.tan(20 * RAD) * view.camera.position.distanceTo(P(0, 0)));
          const rsBig = rs * pxPer > 3;
          setSegs(rsLine, rsBig && !black ? dashedCircle(rs) : []); rsDot.visible = !rsBig && !black;
          setSegs(roundLine, 1.5 * rs > SR ? dashedCircle(1.5 * rs) : []);
          // the light, as far as it has got
          // (advanced: s is the far clock's time, in units; the rays going into a black hole never end — they are drawn on
          // until a little past the last of the others, their heads then all but on the horizon)
          const s = Math.min(t4 * V4, lastOf() + 1), key = t4 > 0 ? `${far()}/${s}` : `${far()}/-`;
          if (key !== drawnAt) {
            drawnAt = key; const at = [];
            rays.forEach((r, i) => { const head = upTo(pale[i], r, s, far() ? r.t : r.s); if (head) at.push(head); });
            const ah = upTo(gold, aimRay, t4 > 0 ? s : Infinity, far() ? aimRay.t : aimRay.s); if (ah) at.push(ah);
            heads.count = at.length; piece.quaternion.identity(); piece.scale.set(1, 1, 1);
            at.forEach((p, k) => { piece.position.copy(p); piece.updateMatrix(); heads.setMatrixAt(k, piece.matrix); });
            heads.instanceMatrix.needsUpdate = true;
          }
          const b0 = aimZ(), bc = 1.5 * Math.sqrt(3) * rs;
          grip.position.set(-XL, Y4, b0); knob.position.copy(grip.position);
          setSegs(marks, [...dashed(P(-XL, 0), P(-XL, b0), 0.1), ...(black ? dashed(P(-XL - 0.4, -bc), P(-XL - 0.4, bc), 0.1) : [])]);
          // the clocks
          const tauS = black ? 0 : t4 * REAL4 * rate, tauF = t4 * REAL4;   // (real seconds)
          // (wide: the surface clock on the right of the star, the far one far on the right; upright: on the right of the screen, as the light comes down)
          // (a phone held sideways has little height between the bars: the names round the hole go to other sides of it there —
          // the hole's under it, the clocks' on the right of their dials, the round of light's over the far side of its circle)
          const sq = wide && squat();
          clocks.s.c.position.copy(wide ? P(SR + 0.55, 0) : P(0, -SR - 0.45)); clocks.f.c.position.copy(wide ? (sq ? P(6, -5.5) : P(4.4, -6.6)) : P(-XL + 0.6, b0 < 0 ? 3.1 : -3.1));   // (out of the gold ray's way: wide, past the farthest aim; upright, on the other side)
          clocks.s.hand.rotation.z = -(tauS % 60) / 60 * TAU; clocks.f.hand.rotation.z = -(tauF % 60) / 60 * TAU;
          L.cs.l.shift = sq ? -1e-6 : -0.4;
          name(L.cs, true, clocks.s.c.position, black ? '지평선 가까이의 시계<br><b>멀리서 보면 멈춘 것처럼 보임</b>' : `별 표면의 시계 <b>${fix(tauS, 1)} s</b>`);
          L.cf.l.shift = sq ? -1e-6 : wide ? 0.45 : -0.4;   // (wide: over its dial, the light going under it)
          name(L.cf, true, clocks.f.c.position, `멀리 있는 시계 <b>${fix(tauF, 1)} s</b>`);
          for (const [one, clock] of [[L.cs, clocks.s], [L.cf, clocks.f]]) beside(one, sq && clock.c.position, 1, one === L.cs ? 8 : 0);   // (the surface clock's a little high: clear of the values under it)
          L.body.l.shift = sq ? -(SR + 0.3) : SR + 0.3;
          name(L.body, true, P(0, 0), black ? '블랙홀 (사건의 지평선)' : '별');
          L.rs.l.shift = rsBig ? (wide ? 0.2 : 0) : 0.15;
          const ka = wide ? 2.4 : -Math.PI / 2;   // (upright: on the circle's left, the star's name being over it)
          name(L.rs, !black && (rsBig || wide), P(rsBig ? rs * Math.cos(ka) : 0, rsBig ? -rs * Math.sin(ka) : 0), 'r<sub>s</sub>');
          const ra = wide ? (sq ? -Math.PI / 2 : Math.PI - 0.7) : 0.25; L.round.l.shift = sq ? 0.65 : wide ? -0.65 : -0.95;   // (upright: under the hole, its name being over it)
          name(L.round, 1.5 * rs > SR, P(1.5 * rs * Math.cos(ra), 1.5 * rs * Math.sin(ra)), `빛이 원을 그리며${sq ? '<br>' : ' '}돌 수 있는 곳 (1.5 r<sub>s</sub>)`);   // (sideways: in two lines, narrower)
          L.aim.l.shift = sq && b0 < 0 ? -0.25 : 0.25;   // (sideways, the knob on the far side: under it, clear of the round of light's name)
          name(L.aim, true, P(-XL, b0), '끌어서 겨냥');
          L.edge.l.shift = wide ? (sq ? 0.5 : 0) : 0.2;   // (sideways: a little higher, clear of the menu button)
          edgeBase = wide ? P(-XL - 0.4, 0) : null; aimBase = P(-XL, b0);
          name(L.edge, black, P(-XL - 0.4, 0), '이 안으로 겨냥한 빛은<br>빠져나오지 못함');   // (two lines: wide, on the left of the dashed line; upright, over it, beside the knob's name)
          if (black && wide) L.edge.at.copy(leftOf(edgeBase));
          if (!wide) { const { a, e } = sideBySide(); L.aim.at.copy(a); if (black) L.edge.at.copy(e); }
          // the values
          const ratio = 1 / f, esc = C * Math.sqrt(f) / 1e3, slow = 1 - rate;
          const full = !short(), rsKm = RS_SUN * (M) / 1e3, lines = [
            (wide ? full : !black && !far()) && `별의 질량 태양 질량의 <b>${powText(M)}</b>배`,   // (a phone held sideways, or upright with a black hole or advanced: the slider says so; the room goes to the lines under)
            !black && full && !(far() && !wide) && `블랙홀이 되는 반지름 r<sub>s</sub> ${rsKm >= 100 ? comma(rsKm) : fix(rsKm, 2)} km${ratio >= 100 ? ` (별 반지름의 1/${comma(ratio)})` : ` (별 반지름의 ${fix(f * 100, 0)}%)`}`,
            `표면의 탈출 속도 ${black ? '30만 km/s (빛의 속력과 같음)' : `${comma(esc)} km/s`}`,   // (on every screen: the things to think about ask for it — where the room is little, another line gives way)
            // (a black hole: that light cannot come out is said wherever the escape speed is — "the same as light's" alone could be read as light just getting away)
            black ? '<b>빛이 밖으로 나오지 못합니다</b>' : far() && wide && !full ? null : `표면 시계의 빠르기 <b>${slow < 1e-3 ? `1 − ${sci(slow)}` : fix(rate, 3)}</b>${wide ? ' (멀리 있는 시계 = 1)' : ''}`,
            far() && (wide ? !full : black) ? null :   // (advanced, little room — a phone held sideways, or upright with a black hole: the escape speed's line has its place)
             aimRay.hit ? (black ? (far() ? `금색 빛: 블랙홀로 들어감${wide && full ? ' (멀리 있는 시계로는 끝없이 걸림)' : ''}` : '금색 빛: 블랙홀로 들어가 나오지 못함') : '금색 빛: 별에 부딪힘') : `금색 빛이 휘어진 각 <b>${bendText(aimRay.bend)}</b>`,
            wide && full && (black ? '별의 반지름이 r<sub>s</sub>보다 작거나 같으면 블랙홀입니다' : '질량이 클수록 같은 높이로 지나는 빛이 더 휩니다'),
            wide && full && black && '우리은하 중심의 블랙홀은 이보다 약 18배 무겁고 큽니다',
            // (advanced: the light drawn at the far clock's time — who measures what, said every time)
            // (upright, or a phone held sideways: shorter, one line each, the room being little)
            ...(!far() ? [] : black ? (wide && full ? ['멀리 있는 시계의 시각으로는 빛이 사건의 지평선에 끝내 닿지 않습니다', '블랙홀로 떨어지는 관찰자가 재면 빛은 30만 km/s로 지평선을 지나 들어갑니다']
              : ['멀리 있는 시계로는 빛이 지평선에 끝내 닿지 않음', '떨어지는 관찰자가 재면 빛은 30만 km/s로 들어감'])
              : wide && full ? ['멀리 있는 시계로 시간을 재면, 별 가까이를 지나는 빛은 더 오래 걸립니다', '빛이 지나는 자리에 있는 관찰자가 재면 빛의 속력은 언제나 30만 km/s입니다']
              : ['멀리 있는 시계로 재면 빛이 별 가까이에서 더 오래 걸림', '그 자리의 관찰자가 재면 빛은 언제나 30만 km/s']),
          ];
          listBase = P(4.9, 0);   // (upright: between the star and the assumptions; wide: the lower right of the screen)
          name(L.list, !!v.numbers, listBase, lines.filter(Boolean).join('<br>'));
          if (v.numbers) L.list.at.copy(tall() ? inside(listBase) : pathSpot());   // (after the writing, so that its size is the new one)
          // (advanced, upright: the far clock's lines make the values taller; on a short screen they reach the name of the round of
          // light — that name is then left out, its dashed circle staying)
          const meet = (a, b) => a && b && a[3] > b[1] && a[1] < b[3] && a[2] > b[0] && a[0] < b[2];
          if (far() && tall() && v.numbers && 1.5 * rs > SR && meet(rectOf(L.round), rectOf(L.list))) L.round.l.show(false);
          // (a phone held sideways, little room: where the values reach another name, the lines that the slider or the scene
          // shows already are left out — the mass's first (if it is there), then the surface clock's rate, then the gold ray's
          // (a black hole: the gold ray's before that light cannot come out, which goes with the escape speed);
          // the escape speed's line stays, the things to think about asking for it, and so do the far clock's)
          if (sq && v.numbers) {
            const others = () => Object.values(L).filter((o) => o !== L.list && !o.l.el.hidden).map(rectOf);
            for (const k of black ? [0, 4, 3] : [0, 3, 4]) {
              if (!others().some((r) => meet(r, rectOf(L.list)))) break;
              lines[k] = null; name(L.list, true, listBase, lines.filter(Boolean).join('<br>')); L.list.at.copy(pathSpot());
            }
          }
          ctx.key([{ color: css(LIGHT), name: '멀리서 오는 빛' }]);
        },
        frame() {
          // (upright: about 320 px of the height go to the buttons and the assumptions; a less tall screen, such as 375 × 667,
          // stands back, and the scene goes a little down, so that the light's starting line stays under the key)
          const upright = () => { const H = view.renderer.domElement.clientHeight || innerHeight; return 26 * Math.max(1, H / Math.max(H - 320, 100) / (780 / 460)); };
          if (nearOn()) view.look({ target: [0, Y4, 0], r: tall() ? 30 : short() ? 30 : 24, theta: 0.5, phi: 1.42 });   // (nearly in the disk's plane)
          else view.look(tall() ? { target: [0.3 - 4.5 * (upright() / 26 - 1), Y4, 0], r: upright(), theta: Math.PI / 2, phi: 0.3 } : squat() ? { target: [0.4, Y4, 1.0], r: 21, theta: 0, phi: 0.95 } : { target: [-1.6, Y4, 1.2], r: 16, theta: 0, phi: 0.95 });
        },
        state: () => { const { M, f, rs, black } = starOf(); return { t4, M, f, rs, black, aim: aimRay && { hit: aimRay.hit, deg: aimRay.bend === null ? null : aimRay.bend / RAD }, rays: rays.map((r) => (r.hit ? 'hit' : fix(r.bend / RAD, 2))), near: nearOn(), picture: [picture.width, picture.height], long }; },
      };
    })();

    // ---------- which arrangement is on ----------
    const all = [lift, car, pair, ship, lens, hole];
    const active = () => (isShip(ctx.values) ? ship : isCar(ctx.values) ? car : isPair(ctx.values) ? pair : isLens(ctx.values) ? lens : isHole(ctx.values) ? hole : lift);
    function showOnly() {
      const on = active();
      inSpace(on === lens || on === hole);
      for (const one of all) { one.g.visible = one === on; if (one !== on) for (const o of one.labels) o.l.show(false); }
      on.frame(); moved = true;
    }
    // a phone or tablet turned between upright and wide: the arrangement is framed again (each scene is laid out for one or the other)
    let tallWas = tall(), squatWas = squat();
    view.onUpdate(() => {
      if (squat() !== squatWas) { squatWas = squat(); active().frame(); moved = true; }
      if (tall() === tallWas) { if (active() !== lens || !lens.resized()) return false; lens.frame(true); moved = true; return true; }   // (scene 3, a fixed view: framed again for the new size)
      tallWas = tall(); active().frame(); moved = true; return true;
    });
    // the camera glides to a new place over several frames: once it stops, the scene is drawn again, so that the choices made
    // from where things fall on the screen (which side of a point a name goes) are made for the place it stopped at
    const camWas = new T.Vector3(), turnWas = new T.Quaternion();
    let gliding = false;
    view.onUpdate(() => {
      const c = view.camera, still = c.position.distanceToSquared(camWas) < 1e-10 && c.quaternion.angleTo(turnWas) < 1e-6;
      camWas.copy(c.position); turnWas.copy(c.quaternion);
      if (!still) gliding = true; else if (gliding) { gliding = false; moved = true; }
      return false;
    });
    // (a list kept clear of the bars is kept so while the view turns, the scene moves and the bars change)
    view.onUpdate(() => {
      let changed = false;
      for (const one of active().labels) {
        if (one.keep && keepIn(one)) changed = true;
        if (one.side && !one.l.el.hidden) { const q = sideSpot(one, one.side.p, one.side.dir, one.side.up); if (q.distanceTo(one.at) > 1e-5) { one.at.copy(q); changed = true; } }
      }
      return changed;
    });
    const chosen = { view1: ctx.values.view1, pairKind: ctx.values.pairKind, ride: ctx.values.ride, place: ctx.values.place, scene: ctx.values.scene };
    let nearWas = false;   // (scene 4: was the black hole seen close by, before this change)
    // (advanced) the disk's brightness from its going round: on at first each time it comes on offer again (the frame puts it
    // out while it is not), unless it was put out by hand the last time it was on offer
    let dopplerWant = true, dopplerShown = false;
    const keepDoppler = (id) => {
      const offered = ctx.advanced && isNear(ctx.values) && Boolean(ctx.values.disk);
      if (offered && dopplerShown && id === 'doppler') dopplerWant = Boolean(ctx.values.doppler);
      if (offered && !dopplerShown && Boolean(ctx.values.doppler) !== dopplerWant) ctx.set('doppler', dopplerWant);
      dopplerShown = offered;
    };
    ctx.on('change', (id) => {
      moved = true; keepDoppler(id);
      ctx.setPlayable(!isNear(ctx.values));   // (the black hole seen close by: no time goes, the play button is put out — the user, 2026-12-05)
      const same = ['view1', 'pairKind', 'ride', 'place', 'scene'].includes(id) && ctx.values[id] === chosen[id];   // (the chip already chosen pressed again)
      if (id in chosen) chosen[id] = ctx.values[id];   // (only the one told: the frame may tell of other values changed in between, before this one)
      if (same) return;
      // (scene 1's choices put back by the frame on leaving the advanced mode while another scene is shown: nothing here starts again)
      if ((id === 'view1' && ctx.values.scene !== 'lift') || (id === 'pairKind' && !isPair(ctx.values))) return;
      if (id === 'scene' || id === 'view1') {
        ctx.setPlaying(false); showOnly(); active().toStart();
        if (isPair(ctx.values)) pair.fresh();
        // (a layer of the other scene is put out by the frame while it is not on offer: shown again on coming back)
        const v = ctx.values;
        if (isShip(v) && !v.marks) ctx.set('marks', true);
        if (v.scene === 'lift' && !v.force) ctx.set('force', true);
        if ((v.scene === 'lift' || isShip(v)) && !v.accel) ctx.set('accel', true);
        if (isLens(v) && !v.fan) ctx.set('fan', true);
        if (isNear(v) && !v.disk) ctx.set('disk', true);
        nearWas = isNear(v);
        if (id === 'scene') ctx.set('slow', v.scene === 'lift');   // (scene 1 is slowed at first; scene 2 plays 10 times slower already)
        return;
      }
      if (id === 'newton') { if (lens.fitted() || tall()) lens.frame(true); return; }   // (a fixed view, or upright: framed again for the values' new size)
      if (['lensKind', 'sunB', 'galB', 'gmass'].includes(id)) {
        lens.solve();
        // (a fixed view: the Sun and the galaxy each fitted; upright, compared with Newtonian mechanics, the values' room differs)
        if (id === 'lensKind' && (lens.fitted() || (tall() && ctx.advanced && ctx.values.newton))) lens.frame(true);
        return;
      }   // (a fixed view: the Sun and the galaxy each fitted)
      if (id === 'mass' || id === 'look4') {
        if (id === 'mass') hole.toStart();
        if (isNear(ctx.values) && !ctx.values.disk) ctx.set('disk', true);   // (put out by the frame while not on offer)
        if (id === 'look4' || isNear(ctx.values) !== nearWas) hole.frame();
        nearWas = isNear(ctx.values);
        return;
      }
      if (id === 'aim4') { hole.aimed(); return; }
      if (id === 'pairKind') { ctx.setPlaying(false); pair.fresh(); return; }
      if (id === 'who' || id === 'place') { active().frame(); if (id === 'place') { ctx.setPlaying(false); active().toStart(); } return; }
      // (the frame also puts the ride back to '위로' on leaving the advanced mode, whatever is shown: only the elevator starts again — the reviewer, 2026-12-06)
      if ((['ride', 'acc'].includes(id) && active() === lift) || (['sacc', 'fastBall'].includes(id) && active() === ship)) { ctx.setPlaying(false); active().toStart(); }
    });
    ctx.on('play', (on) => { if (selfPause) return; if (on && active().ended()) active().toStart(); moved = true; });
    ctx.on('tick', (t, dt) => { if (dt) active().advance(dt); });
    ctx.on('action', (id) => {
      if (id === 'reset') { ctx.setPlaying(false); active().toStart(); }
      if (id === 'drop') { if (pair.ended()) pair.toStart(); pair.drop(); ctx.setPlaying(true); }   // (the ball let go: time goes, so it can fall)
      if (id === 'shuffle') { ctx.setPlaying(false); pair.fresh(); }
    });
    // (scene 3, advanced: the fixed view "우" stands back behind the Earth; on leaving it, the usual framing again)
    // (the mode is also told on 수업·탐구 and on opening: framed again only when basic and advanced change)
    let advWas = ctx.advanced;
    const reframe = (always) => { if (isLens(ctx.values) && (always || ctx.view.kind === 'fixed' || lens.fitted())) lens.frame(true); };
    ctx.on('view', () => { moved = true; reframe(false); });
    ctx.on('mode', () => {
      moved = true; keepDoppler('mode'); if (!ctx.advanced) lens.toBasic();
      if (ctx.advanced !== advWas) reframe(true); advWas = ctx.advanced;   // (수업·탐구 alone: the zoom is kept)
    });

    for (const one of all) one.toStart();
    ctx.seek(0);
    let framed = false;
    return {
      state: () => ({ lift: lift.state(), car: car.state(), pair: pair.state(), ship: ship.state(), lens: lens.state(), hole: hole.state() }),
      update() {
        if (!framed) { framed = true; showOnly(); }
        if (stopSoon) { stopSoon = false; selfPause = true; ctx.setPlaying(false); selfPause = false; }
        if (!moved) return false;
        moved = false;
        active().draw();
        return true;
      },
    };
  },
};
