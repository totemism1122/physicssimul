// M-16 Standing waves (3D). Scenes (the user's choices, 2026-12-15):
//
// Scene 1, how a standing wave forms (the textbook's figures III-24 and III-25): a rubber cord from a wave driver (left) to
// a clamp (right), at the real speed. The driver shakes its end up and down; the wave goes right, comes back upside down
// from the clamp, and the two add up. Only at the natural frequencies fₙ = nv/2l does the standing wave grow large. The
// cord is worked out as two waves, one going right (R) and one going left (L), each moved on one point a step (Δx = vΔt,
// as M-13): exact, and the two are there to be shown apart ("나누어 보기", blue and red as the textbook's figure).
//
// Scene 2, a string instrument (pages 121, 124 and 125): one string over a sound box (a monochord), its open length 60 cm
// (도, C4), with a movable bridge (the fixed point) and the scale's marks. Pulled aside and let go, it vibrates as the sum
// of its standing waves (bₙ of a plucked string), the nth dying n times sooner. At first at the real
// speed, one string with its afterimage (the shapes of moments just past, faint: never a band with edges, which looks like
// a string split in two — the user, 2026-12-15); with a toggle, its shape at each moment, 500 times slower.
// Its sound (off at first) is made once at each pluck, from the same standing waves dying the same way, and is always heard
// at the real speed; made equally loud wherever the string is plucked, so that only the tone differs.
//
// Scene 3, standing waves of sound in a tube (the textbook's activity on page 123): a clear acrylic tube with a small
// speaker in front of its mouth and a stopper on a sliding inner tube; or a tube 50 cm long, open at both ends. The tube is
// drawn cut in half: layers of the air move to and fro along it (sound is a longitudinal wave), and a card above it shows
// how far the air moves (the textbook's curves). The open ends' antinodes stand a little outside (end correction 0.6r).
// The air's response: a wave that goes back and forth between the ends, losing a little at each open end (Fable's review).
// The air and its growing are shown 500 times slower; the sound heard (off at first) and the meter beside the speaker go at
// the real speed, where a tube is in full voice within a tenth of a second: so the loud places can be found by ear.
//
// Advanced: scene 1, the cord's tension and linear density set the wave's speed, v = √(F/μ), and the theory's curve is drawn
// on the graph; scene 2, the string's tension, and how large each standing wave is in a pluck; scene 3, the curve of the
// pressure's change (largest where the air's displacement has its nodes) and where the open ends' antinodes really are.
//
// Scene 4 (advanced), a Chladni plate: a square steel plate with free edges, shaken at its middle, with
// sand on it. The plate answers as the sum of its natural shapes (worked out beforehand: tools/make-chladni.mjs), each with
// its own resonance. A grain is thrown up only where the plate's acceleration is more than g, and comes down somewhere near:
// so the sand ends up on the lines that do not shake. The sand moves at the real speed (its hops drawn larger).

import { createStage, GOLD, INK, BLUE, TAU, fix, comma, line, dot, readAxes, readLine, readDot } from '../frame/stage.js';
import { SIZE, SHAPES } from '../data/chladni.js';

const isCord = (v) => v.scene === 'cord', isString = (v) => v.scene === 'string', isPipe = (v) => v.scene === 'pipe', isPlate = (v) => v.scene === 'plate';
const isShut = (v) => isPipe(v) && v.pipe === 'closed';
const isFast = (v) => isString(v) && !v.slowly;   // (the string at the real speed)
const it = (text) => `<i style="font-family: Georgia, serif">${text}</i>`;
const RED = '#ff8a7a', GREEN = '#7fd08a', PURPLE = '#c39be8';

// ---- scene 1 (lengths in m; one unit of the scene is 10 cm) ----
const U1 = 10;
const V1 = 2.4;                        // the wave's speed on the cord (m/s); advanced: √(F/μ), at first the same
const F1 = 0.72, MU1 = 125;            // (advanced) the cord's tension (N) and linear density (g/m) at first
const DX = 0.01;                       // one point a centimetre; a step is the time the wave takes to move one point (1/240 s at V1)
const NMAX = 160;                      // the most points (l = 1.6 m)
const TAU1 = 2.5;                      // the cord's waves die away with this time (s)
const X0 = -8.0, Y1 = 2.0;             // where the driver holds the cord (scene units)
const drive = (f) => 0.016 / f;       // how far the driver shakes (m): 16 mm at 1 Hz, in inverse proportion to f (the cord's slope kept small)
const SETTLE = 3 * TAU1;               // a point of the graph once a frequency has been held this long (s)
let answered = false;                  // the prediction's answer is shown once large swings at two natural frequencies and a small one between have been seen

// ---- scene 2 (one unit of the scene is 5 cm) ----
const U2 = 20, SLOW = 500;             // the string drawn 500 times slower; the clock counts real ms
const XS = 6.0, XN = -6.0;             // the saddle (fixed) and the nut; the open string 60 cm
const SY = 2.3;                        // the string's height (the string pulled furthest, drawn 3 times larger, stays clear of the board)
const DISP = 3;                        // the string's displacement drawn 3 times larger
const F2 = 80;                         // the string's tension (N); in the advanced mode it can be changed
const GAUGE = { thin: { v: 313.96, r: 0.035, name: '가는 줄' }, thick: { v: 156.98, r: 0.055, name: '굵은 줄' } };   // (v at F2; so μ = F2/v²: 0.81 and 3.25 g/m)
const NOTES = [['도', 261.63], ['레', 293.66], ['미', 329.63], ['파', 349.23], ['솔', 392.0], ['라', 440.0], ['시', 493.88], ['도', 523.25]];
const lenOf = (f) => GAUGE.thin.v / (2 * f);   // the marks: lengths of the thin string for the scale (the thick one sounds an octave lower)
const TERMS = 40;
const SCALE = `. 음계 눈금은 장력이 ${F2} N인 가는 줄에 맞춘 것입니다`;
const HEARD = '소리는 줄의 정상파마다 나는 소리를 합친 것이며, 크기는 당긴 폭에만 비례하게 맞추었습니다. 울림통이 소리를 키우고 바꾸는 것은 넣지 않았습니다';
const STILL = 5e-5;                    // a swing smaller than this (m) cannot be seen: the string is still, and its sound over
const PULL = 0.008;                    // the most the string may be pulled aside (m)
const LOUD2 = 0.1;                     // how loud the hardest pull sounds (the r.m.s. of its first 50 ms; 1 is the most the device gives)
const CUT = 9000;                      // the highest frequency put into the sound (Hz)
const DECAY = 2;                       // the fundamental dies away with this time (s), the nth standing wave n times sooner

// ---- scene 3 (one unit of the scene is 10 cm) ----
const U3 = 10, SOUND = 340;
const MOUTH = -8.6, TY = 0.55;         // the mouth of the tube, and the height of its axis
const RIN = 0.025, EC = 0.6 * RIN;      // the tube's inner radius (m) and the end correction
const BIG = 1.0, OPENL = 0.5;          // the long tube (stopper inside), and the short tube open at both ends (m)
const R_END = 0.88;                    // what an open end throws back
const WALL = 0.03;                     // the wave's loss along the tube (per m, amplitude): longer tubes answer a little less
const LAYER = 0.025;                   // the air drawn as layers 2.5 cm apart
const SHOW = 0.22;                     // the most the layers are drawn to move (scene units), at the loudest
const PLMIN = 0.05, PLMAX = 0.9;
const LOUD3 = 0.028;                   // how loud the speaker alone sounds, at 1,000 Hz (1 is the most the device gives; the loudest tube 8 times this)

// ---- scene 4 (one unit of the scene is 3.2 cm) ----
const SIDE = 0.24, U4 = 7.5 / SIDE, PY = 1.15;   // the plate's side (m), the scale, the plate's height
const HZ = Math.sqrt(205e9 * 0.001 ** 2 / (12 * (1 - 0.3 ** 2) * 7850)) / (TAU * SIDE * SIDE);   // Hz per λ: f = (λ/2πa²)√(D/ρh), steel 1 mm thick
const LOSS = 0.02;                     // the plate's loss factor (a resonance is 2 % of its frequency wide)
const EASE = 500, push = (f) => 0.08 * Math.min(1, EASE / f);   // the shaking force against the plate's weight: eased above 500 Hz (else the sand would draw lines at nearly every high frequency)
const CF0 = 50, CF1 = 2000, CFD = 5;   // the generator's range (Hz)
const GRAINS = 4000, HOP = 0.020;      // the grains of sand, and the longest hop (m; up to 400 Hz)
const LOUD4 = 0.025;                   // how loud the plate sounds when it shakes with g (the mean over the plate)

export default {
  premise: (v, adv) => (isCord(v)
    ? `${adv ? '고무줄은 장력이 달라져도 선밀도가 그대로라고 봅니다. 파동은' : `고무줄에서 파동의 속력은 ${V1} m/s이고,`} 실제 빠르기로 보입니다. 무게 때문에 줄이 처지는 것은 무시합니다. 진동 발생기는 줄 끝을 위아래로 흔들고, 그 진폭은 진동수에 반비례합니다(1 Hz에서 1.6 cm). 줄의 파동은 조금씩 줄어듭니다(2.5초에 약 37 %로)`
    : isString(v)
      ? (v.slowly ? `줄의 움직임은 ${SLOW}배 느리게, 위아래로 ${DISP}배 크게 그립니다. 줄은 받침 사이에서만 진동합니다${adv ? SCALE : ''}${v.listen ? `. 소리는 실제 빠르기로 들려 몇 초 만에 잦아들지만, 느리게 보는 줄은 계속 움직입니다. ${HEARD}` : ''}`
        : `줄은 한 가닥이며, 실제 빠르기로 떨려 화면에는 순간의 모양만 띄엄띄엄 보입니다(위아래로 ${DISP}배 크게). 잔상은 조금 전 순간들의 줄을 옅게 겹쳐 그린 것입니다. 기본 진동은 ${DECAY}초마다 약 37 %로 줄고, n배 진동은 n배 빨리 줄어드는 것으로 봅니다${adv ? SCALE : ''}${v.listen ? `. ${HEARD}` : ''}`)
      : isPlate(v) ? `한 변 24 cm, 두께 1 mm인 강철판의 가운데를 흔들고, 가장자리는 자유롭다고 봅니다. 흔드는 힘의 크기는 일정하지만 ${EASE} Hz보다 높은 진동수에서는 진동수에 반비례하게 줄입니다. 판의 진동 모양과 고유 진동수는 계산한 값이며, 실제 판에서는 고정하는 방법 등에 따라 다릅니다. 모래는 판의 가속도가 중력 가속도보다 큰 곳에서만 튀어 오르고, 튀는 모습은 어림하여 크게 그립니다. 공기의 영향, 모래의 무게가 판에 주는 영향, 판 밖으로 떨어지는 모래는 넣지 않았습니다${v.shake ? '. 판의 진동은 매우 느리게, 알아보기 쉽게 부풀려 그립니다. 그린 폭은 실제 폭에 비례하지 않습니다' : ''}`
      : `소리의 속력은 ${SOUND} m/s입니다. 공기층의 움직임과 공명이 자라는 모습은 ${comma(SLOW)}배 느리게, 매우 크게 부풀려 그립니다. 들리는 소리와 소리 크기 막대는 실제 빠르기라 곧바로 커지고 작아집니다. 스피커는 관 입구를 막지 않으며, 열린 끝의 배는 관 밖 약 ${fix(EC * 100, 1)} cm(관 반지름의 0.6배)에 생깁니다. 소리 크기 그래프는 소리가 충분히 울린 뒤의 크기입니다${adv && v.press ? '. 변위 곡선과 압력 변화 곡선은 가장 큰 폭을 같게 맞추어 그립니다' : ''}`),
  fixedViews: ['front', 'top'],
  camera: { target: [0, 1.4, 0], r: 22, theta: 0, phi: 1.25, rMax: 40 },
  clock: (t, v) => (isCord(v) || isPlate(v) || (isString(v) && !v.slowly) ? `${t.toFixed(2)} s` : `${(t / SLOW * 1000).toFixed(2)} ms`),
  stepTime: 0.05,
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'cord',
        options: [{ id: 'cord', label: '정상파의 발생' }, { id: 'string', label: '현악기' }, { id: 'pipe', label: '관의 정상파' }, { id: 'plate', label: '클라드니 판', advanced: true }] },
      { id: 'freq', label: '진동수 <i>f</i>', kind: 'slider', min: 0.5, max: 6, step: 0.05, value: 1, unit: ' Hz', digits: 2, when: isCord },
      { id: 'len', label: '줄의 길이 <i>l</i>', kind: 'slider', min: 0.6, max: 1.6, step: 0.05, value: 1.2, unit: ' m', digits: 2, when: isCord },
      { id: 'ten1', label: '장력 <i>F</i>', kind: 'slider', min: 0.36, max: 2.16, step: 0.04, value: F1, unit: ' N', digits: 2, advanced: true, when: isCord },
      { id: 'mu1', label: '줄의 선밀도 <i>μ</i>', kind: 'slider', min: 50, max: 250, step: 25, value: MU1, unit: ' g/m', advanced: true, when: isCord },
      { id: 'gauge', label: '줄', kind: 'choice', value: 'thin', when: isString,
        options: [{ id: 'thin', label: GAUGE.thin.name }, { id: 'thick', label: GAUGE.thick.name }] },
      { id: 'slen', label: '줄의 길이 <i>l</i>', kind: 'slider', min: 30, max: 60, step: 0.1, value: 60, unit: ' cm', digits: 1, when: isString },
      { id: 'ten2', label: '장력 <i>F</i>', kind: 'slider', min: 40, max: 160, step: 5, value: F2, unit: ' N', advanced: true, when: isString },
      { id: 'pipe', label: '관', kind: 'choice', value: 'closed', when: isPipe,
        options: [{ id: 'closed', label: '한쪽 막힌 관 (마개)' }, { id: 'open', label: '양쪽 열린 관 (50 cm)' }] },
      { id: 'pfreq', label: '소리의 진동수 <i>f</i>', kind: 'slider', min: 100, max: 1000, step: 5, value: 500, unit: ' Hz', when: isPipe },
      { id: 'plen', label: '입구에서 마개까지 <i>l</i>', kind: 'slider', min: PLMIN * 100, max: PLMAX * 100, step: 0.1, value: 10, unit: ' cm', digits: 1, when: isShut },
      { id: 'cfreq', label: '진동수 <i>f</i>', kind: 'slider', min: CF0, max: CF1, step: CFD, value: 270, unit: ' Hz', when: isPlate },
      { id: 'sand', label: '모래 다시 뿌리기', kind: 'action', when: isPlate },
    ],
    graph: [
      { id: 'amp1', label: '배의 진폭–진동수', kind: 'graph', picture: 'amp1', tall: true, when: isCord },
      { id: 'shape2', label: '줄의 모양', kind: 'graph', picture: 'shape2', tall: true, when: isString },
      { id: 'parts2', label: '정상파 성분의 진폭', kind: 'graph', picture: 'parts2', tall: true, advanced: true, when: isString },
      { id: 'byLen', label: '소리 크기–길이', kind: 'graph', picture: 'byLen', tall: true, when: isShut },
      { id: 'byFreq', label: '소리 크기–진동수', kind: 'graph', picture: 'byFreq', tall: true, when: isPipe },
      { id: 'byPlate', label: '판의 떨림–진동수', kind: 'graph', picture: 'byPlate', tall: true, when: isPlate },
    ],
    time: [
      { id: 'reset', label: '처음으로', kind: 'action' },
      { id: 'slow', label: '느리게', kind: 'toggle' },
      { id: 'step', label: '한 단계씩', kind: 'action' },
    ],
    layers: [
      { id: 'parts', label: '나누어 보기', kind: 'toggle', when: isCord },
      { id: 'trail', label: '잔상', kind: 'toggle', when: isCord },
      { id: 'marks', label: '마디·배', kind: 'toggle', value: true, when: isCord },
      { id: 'air', label: '공기층', kind: 'toggle', value: true, when: isPipe },
      { id: 'curve', label: '공기의 변위 곡선', kind: 'toggle', value: true, when: isPipe },
      { id: 'press', label: '압력 변화 곡선', kind: 'toggle', advanced: true, when: (v) => isPipe(v) && v.curve },
      { id: 'ends', label: '열린 끝의 배 자리', kind: 'toggle', advanced: true, when: (v) => isPipe(v) && v.curve },
      { id: 'shake', label: '판의 진동 (느리고 크게)', kind: 'toggle', when: isPlate },
      { id: 'lines', label: '마디선', kind: 'toggle', when: isPlate },
      { id: 'after', label: '잔상', kind: 'toggle', value: true, when: isFast },
      { id: 'slowly', label: `순간 모양 보기 (${SLOW}배 느리게)`, kind: 'toggle', when: isString },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
      { id: 'listen', label: '소리 듣기', kind: 'toggle', when: (v) => !isCord(v) },
    ],
    inquiry: [
      { id: 'guess1', label: '예측: 진동수를 높이면 줄은', kind: 'choice', value: '', when: isCord,
        options: [{ id: 'up', label: '점점 크게 흔들린다' }, { id: 'down', label: '점점 작게 흔들린다' },
          { id: 'some', get label() { return answered ? '몇몇 진동수에서만 크다 (결과)' : '몇몇 진동수에서만 크다'; } }] },
      { id: 'rec1', label: '지금 값 기록', kind: 'action', when: isCord },
      { id: 'log1', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isCord,
        text: `한 진동수로 ${fix(SETTLE, 1)}초 동안 흔든 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 진폭은 줄에서 가장 크게 흔들리는 곳의 값이고, "진폭 ÷ 발생기"는 진동 발생기가 줄 끝을 흔드는 진폭으로 나눈 값입니다.`,
        columns: [{ label: '길이 <i>l</i>', unit: 'm' }, { label: '진동수 <i>f</i>', unit: 'Hz' }, { label: '파장 <i>λ</i>', unit: 'm' }, { label: '길이', unit: '÷ 반파장' },
          { label: '진폭', unit: 'cm' }, { label: '진폭', unit: '÷ 발생기', result: true }, { label: '속력 <i>v</i>', unit: 'm/s', advanced: true }] },
      { id: 'think1', label: '생각해 볼 것', kind: 'note', when: isCord,
        text: '① "처음으로"를 누르고 "나누어 보기"를 켠 채 재생해 보세요. 고정점에서 되돌아오는 파동은 들어간 파동과 무엇이 다른가요? 정상파가 생긴 뒤 마디에서는 두 파동의 변위가 늘 어떤 관계인가요?<br>② 진동수를 1.0 Hz에서 조금씩 높이며 기록해 보세요. 줄이 크게 흔들릴 때 길이 ÷ 반파장은 어떤 수인가요? 그 사이의 진동수에서는 왜 크게 흔들리지 않을까요?<br>③ 2.0 Hz에서 줄의 길이를 1.2 m와 0.6 m로 바꾸어 견주어 보세요. 파장은 같은데 마디의 수는 어떻게 달라지나요? 기본 진동의 진동수는 줄의 길이와 어떤 관계인가요?' },
      { id: 'think1Adv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isCord,
        text: '① 장력을 0.36 N에서 1.44 N으로 4배 키우면 파동의 속력과 기본 진동의 진동수는 각각 몇 배가 되나요? 선밀도를 50 g/m에서 200 g/m로 4배 키우면 어떻게 되나요? 현악기에서 낮은 음을 내는 줄이 더 굵은 까닭을 생각해 보세요.<br>② "배의 진폭–진동수" 그래프의 곡선은 오래 흔든 뒤의 진폭을 이론으로 구한 것입니다. 이웃한 봉우리 사이의 간격은 <i>v</i>, <i>l</i>과 어떤 관계인가요?' },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: isString,
        text: '① "소리 듣기"를 켜고 받침을 60 cm와 30 cm에 놓아 차례로 튕겨 보세요. 줄의 길이가 절반이 되면 기본 진동의 파장과 진동수는 각각 몇 배가 되나요? 소리의 높이는 어떻게 달라지나요?<br>② 같은 길이에서 가는 줄과 굵은 줄을 견주어 보세요. 기본 진동의 파장은 같은데 진동수는 왜 다른가요? 굵은 줄로 가는 줄 60 cm와 같은 높이의 소리를 내려면 길이를 얼마로 해야 하나요?<br>③ "순간 모양 보기"를 켜고 그래프 "줄의 모양"을 연 뒤, 줄의 가운데와 받침 가까이를 차례로 튕겨 보세요. 2배 진동은 어떻게 다른가요? 두 소리는 높이가 같은데 왜 다르게 들릴까요?' },
      { id: 'think2Adv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isString,
        text: '① 그래프 "정상파 성분의 진폭"을 열고 줄의 가운데, 1/3 되는 곳, 1/4 되는 곳을 차례로 튕겨 보세요. 각각 몇 배 진동이 없나요? 없는 정상파는 튕긴 곳에 무엇이 있는 정상파인가요?<br>② 줄의 기본 진동과 그 소리는 진동수가 같습니다. 그런데 줄에서의 파장과 공기에서의 파장은 왜 다른가요?' },
      { id: 'rec3', label: '지금 값 기록', kind: 'action', when: isShut },
      { id: 'log3', label: '기록 표', kind: 'table', wide: true, rows: 5, when: isShut,
        text: '마개를 입구 쪽에서 천천히 빼면서 소리가 가장 크게 들리는 곳마다 "지금 값 기록"을 누릅니다. 진동수마다 한 줄에, 입구에서 첫 번째(<i>l</i><sub>0</sub>), 두 번째(<i>l</i><sub>1</sub>), 세 번째(<i>l</i><sub>2</sub>) 자리를 적습니다. 파장은 이웃한 두 자리의 차로 구합니다: <i>λ</i> = 2(<i>l</i><sub>2</sub> − <i>l</i><sub>1</sub>). 세 번째 자리가 관을 벗어나면 2(<i>l</i><sub>1</sub> − <i>l</i><sub>0</sub>)로 구합니다. 진동수가 280 Hz보다 낮으면 자리가 하나뿐이라 구할 수 없습니다.',
        columns: [{ label: '진동수 <i>f</i>', unit: 'Hz' }, { label: '<i>l</i><sub>0</sub>', unit: 'cm' }, { label: '<i>l</i><sub>1</sub>', unit: 'cm' }, { label: '<i>l</i><sub>2</sub>', unit: 'cm' },
          { label: '파장 <i>λ</i>', unit: 'm' }, { label: '속력 <i>fλ</i>', unit: 'm/s', result: true }, { label: '4<i>f</i><i>l</i><sub>0</sub>', unit: 'm/s', advanced: true, result: true }] },
      { id: 'think3', label: '생각해 볼 것', kind: 'note', when: isPipe,
        text: '① 한쪽 막힌 관에서 "소리 듣기"를 켜고 재생한 뒤, 마개를 천천히 빼면서 소리가 크게 들리는 세 곳을 기록해 보세요. 이웃한 두 곳 사이의 거리는 파장의 몇 배인가요? 첫 번째 자리 <i>l</i><sub>0</sub>은 왜 파장의 1/4보다 조금 짧을까요?<br>② 마개를 50 cm에 두고 진동수를 100 Hz부터 높이며 크게 울리는 진동수를 찾아보세요. 양쪽 열린 관(50 cm)에서도 찾아보세요. 크게 울리는 진동수는 각각 기본 진동수의 몇 배인가요? 한쪽 막힌 관에서는 왜 짝수 배가 없을까요?<br>③ 플루트는 양쪽이 열린 관처럼 울립니다. 막고 있던 구멍을 열면 그 부분에 배가 생깁니다. 입 쪽에서 첫 번째로 열린 구멍이 입에 가까울수록 소리의 높이는 어떻게 될까요?' },
      { id: 'think3Adv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isPipe,
        text: '① "압력 변화 곡선"을 켜 보세요. 공기가 움직이지 않는 변위의 마디에서 압력은 왜 가장 크게 변할까요? 양쪽 공기층이 움직이는 방향을 살펴보세요.<br>② 열린 끝의 배가 꼭 관 끝에 생긴다면 <i>l</i><sub>0</sub> = <i>λ</i>/4이므로 속력은 4<i>f</i><i>l</i><sub>0</sub>입니다. 기록 표의 4<i>f</i><i>l</i><sub>0</sub>은 왜 340 m/s보다 작을까요? 이웃한 두 자리의 차로 구하면 왜 이 문제가 없어질까요?' },
      { id: 'think4', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isPlate,
        text: '① 재생한 채 진동수를 50 Hz부터 천천히 높이며 그래프 "판의 떨림–진동수"에서 봉우리가 되는 진동수를 찾고, 그때의 모래 무늬를 살펴보세요. "판의 진동"을 켜고 보면 모래가 모이는 선은 어떤 곳인가요? 줄의 정상파에서는 무엇에 해당하나요?<br>② 진동수가 높은 무늬일수록 선과 선 사이의 간격은 어떻게 달라지나요? 줄에서 진동수를 높일 때와 견주어 보세요.<br>③ 그래프의 봉우리가 되는 진동수는 모두 가장 낮은 것의 정수배인가요? 현악기의 소리와 달리 심벌즈의 소리는 높이가 또렷하지 않은 까닭을 생각해 보세요.' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('정상파', 60, 96);
    // (the n of f drawn small by hand, as M-15's subscripts)
    [['nv / 2l', 190], ['nv / 4l', 260], ['nv / 2l', 330]].forEach(([rest, y]) => {
      let x = 90; g.font = 'italic 40px Georgia, serif'; g.fillText('f', x, y); x += g.measureText('f').width + 1;
      g.font = 'italic 26px Georgia, serif'; g.fillText('n', x, y + 10); x += g.measureText('n').width + 6;
      g.font = 'italic 40px Georgia, serif'; g.fillText(`= ${rest}`, x, y);
    });
    g.font = '30px Georgia, serif';
    g.fillText('양 끝이 고정된 줄 (n = 1, 2, 3, …)', 330, 190); g.fillText('한쪽 끝만 열린 관 (n = 1, 3, 5, …)', 330, 260); g.fillText('양쪽 끝이 열린 관 (n = 1, 2, 3, …)', 330, 330);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;   // (the whole bench is needed)
    let moved = true; answered = false;
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, pin, overPremise, layOut, along, hitOf, cameraMoved, screenBox } = S;
    const vals = () => ctx.values;
    const low = window.matchMedia('(max-height: 500px)');
    const M = {
      steel: mat(0x9aa1b1, { roughness: 0.45, metalness: 0.45 }), dark: mat(0x3a3f47), gen: mat(0x5b6b8c), cable: mat(0x2a2d33),
      knob: mat(0x2f3446), cord: mat(0x3f9a5a), wood: mat(0xc99a62), woodDark: mat(0x7a5230), ebony: mat(0x2a2420), bone: mat(0xf1ead8),
      brass: mat(0xc9a04a, { roughness: 0.4, metalness: 0.5 }), cone: mat(0x1d2026), cork: mat(0xb48a5a),
      acrylic: new T.MeshStandardMaterial({ color: 0xdff0f6, roughness: 0.15, transparent: true, opacity: 0.35, side: T.DoubleSide, depthWrite: false }),
      acrylic2: new T.MeshStandardMaterial({ color: 0xd2e6ee, roughness: 0.15, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false }),
      grip: new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
    };
    const RIGHT = new T.Vector3(1, 0, 0);
    let playingNow = false;
    const run = { t: 0 };
    const L = {
      list: labelOf(true, 0), tip: labelOf(false, 0.1),
      drv: labelOf(false, 0.1), gen1: labelOf(false, 0.1), clamp: labelOf(false, 0.1), near: labelOf(false, 0.05), node: labelOf(false, 0.05), anti: labelOf(false, 0.05),
      bridge: labelOf(false, 0.1), str: labelOf(false, 0.1),
      spk: labelOf(false, 0.1), gen3: labelOf(false, 0.1), plug: labelOf(false, 0.1), meter: labelOf(false, 0.1),
      plate: labelOf(false, 0.1), drv4: labelOf(false, 0.1), gen4: labelOf(false, 0.1),
    };
    L.list.keep = true;
    let tipTime = 0;
    function say(text, where, seconds = 1.2) { name(L.tip, true, where, text); tipTime = seconds; moved = true; }
    let setting = false;
    const set = (id, value) => { setting = true; ctx.set(id, value); setting = false; };
    const hint = (text) => (!playingNow && !panelBox() ? ` (${text})` : '');   // (short names beside an open panel on a phone)
    const fromTop = () => ctx.view.kind === 'fixed' && ctx.view.dir === 'top';

    // a rope: rings of `sides` points round a line along x (the slope is small, so each ring stands upright); update(n, xs,
    // ys, z) lays its first n points. Cheap enough to lay again every frame.
    function makeRope(parent, most, radius, material, sides = 8) {
      const pos = new Float32Array(most * sides * 3), nor = new Float32Array(most * sides * 3), idx = [];
      for (let i = 0; i < most - 1; i++) for (let s = 0; s < sides; s++) {
        const a = i * sides + s, b = i * sides + (s + 1) % sides, c = a + sides, d = b + sides;
        idx.push(a, c, b, b, c, d);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setIndex(idx);
      for (let i = 0; i < most; i++) for (let s = 0; s < sides; s++) { const q = s / sides * TAU, o = (i * sides + s) * 3; nor[o + 1] = Math.cos(q); nor[o + 2] = Math.sin(q); }
      const mesh = new T.Mesh(geo, material); mesh.frustumCulled = false; mesh.castShadow = true; parent.add(mesh);
      let r = radius;
      return {
        mesh,
        radius(x) { r = x; },
        update(n, xs, ys, z) {
          for (let i = 0; i < n; i++) for (let s = 0; s < sides; s++) {
            const q = s / sides * TAU, o = (i * sides + s) * 3;
            pos[o] = xs[i]; pos[o + 1] = ys[i] + r * Math.cos(q); pos[o + 2] = z + r * Math.sin(q);
          }
          geo.setDrawRange(0, Math.max(0, n - 1) * sides * 6); geo.attributes.position.needsUpdate = true;
        },
      };
    }
    // a knob on top of a signal generator, turned by dragging sideways (as M-15's dials)
    function genKnob(parent, x, y, z) {
      const g = new T.Group(); parent.add(g); g.position.set(x, y, z);
      add(g, cyl(0.32, 0.36, 0.3, 24), M.knob, 0, 0.15, 0);
      add(g, box(0.06, 0.05, 0.3), new T.MeshBasicMaterial({ color: 0xe3c26b }), 0, 0.32, -0.15, false, false);
      const grip = add(g, box(1.0, 0.9, 1.0), M.grip, 0, 0.4, 0, false, false);
      return { g, grip };
    }

    // ==================================================================================================================
    // Scene 1: the cord
    // ==================================================================================================================
    const g1 = new T.Group(); world.add(g1);
    const cord = { R: new Float64Array(NMAX + 1), L: new Float64Array(NMAX + 1), n: 120, t: 0, phase: 0, yd: 0,
      peak: new Float64Array(1400), pk: 0, since: 0, v: V1, dt: DX / V1, fade: Math.exp(-DX / V1 / TAU1) };
    const vc = () => (ctx.advanced ? Math.round(Math.sqrt(vals().ten1 / (vals().mu1 / 1000)) * 1e6) / 1e6 : V1);   // the wave's speed on the cord
    const nOf = () => Math.round(vals().len / DX);
    // the wave driver: a box whose rod moves up and down, holding the cord's end
    add(g1, box(1.2, 1.3, 1.2), M.gen, X0 - 0.5, 0.65, 0);
    add(g1, box(1.25, 0.08, 1.25), M.dark, X0 - 0.5, 1.32, 0);
    const rod = add(g1, cyl(0.06, 0.06, 0.8, 12), M.steel, X0, 1.6, 0);
    add(g1, box(0.5, 0.04, 0.9), M.dark, X0 - 0.5, 0.9, 0.62);
    // the signal generator, at the back on the left, with its knob
    const gen1 = screenBox(g1, 1.4, 0.6, -7.0, 0.6, -2.65);
    add(g1, box(1.8, 1.2, 1.0), M.gen, -7.0, 0.6, -3.25);
    const knob1 = genKnob(g1, -6.45, 1.2, -3.25);
    add(g1, box(1.3, 0.06, 0.06), M.cable, -7.85, 0.04, -2.2).rotation.y = 0.9;
    // the clamp on a stand, dragged along the cord
    const clampG = new T.Group(); g1.add(clampG);
    add(clampG, box(1.0, 0.12, 1.4), M.dark, 0, 0.06, -0.5);
    add(clampG, cyl(0.07, 0.07, Y1 + 0.6, 12), M.steel, 0, (Y1 + 0.6) / 2, -0.9);
    add(clampG, box(0.12, 0.12, 0.95), M.steel, 0, Y1, -0.45);
    add(clampG, box(0.3, 0.34, 0.3), M.dark, 0, Y1, 0);
    const clampGrip = add(clampG, box(1.3, Y1 + 1.0, 1.8), M.grip, 0, (Y1 + 1.0) / 2, -0.4, false, false);
    // a metre rule on the bench under the cord (cm from the driver)
    const ruleTex = kit.canvasTexture(2048, 64, (g, w, h) => {
      g.fillStyle = '#f4ead0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a3f30'; g.fillStyle = '#4a3f30'; g.font = '22px Georgia, serif'; g.textAlign = 'center';
      for (let c = 0; c <= 170; c++) {
        const x = c / 170 * w, long = c % 10 === 0; g.lineWidth = long ? 2 : 1;
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, long ? 26 : c % 5 === 0 ? 18 : 11); g.stroke();
        if (long && c > 0 && c < 170) g.fillText(String(c), x, 50);
      }
    });
    add(g1, box(17.0, 0.03, 0.5), mat(0xffffff, { map: ruleTex }), X0 + 8.5, 0.015, 1.1, false);
    const cordRope = makeRope(g1, NMAX + 1, 0.07, M.cord, 10);
    const partMat = [BLUE, RED].map((c) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false }));
    const partRopes = partMat.map((m) => { const r = makeRope(g1, NMAX + 1, 0.025, m, 6); r.mesh.castShadow = false; r.mesh.renderOrder = 6; return r; });
    // the afterimage: the cord's shape at 12 moments of the last period
    const TRAILS = 12;
    const trail = { lines: [], shapes: [], next: 0, every: 0 };
    for (let k = 0; k < TRAILS; k++) {
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array((NMAX + 1) * 3), 3));
      const ln = new T.Line(geo, new T.LineBasicMaterial({ color: 0x2f6f44, transparent: true, opacity: 0.35, depthWrite: false }));
      ln.frustumCulled = false; g1.add(ln); trail.lines.push(ln); trail.shapes.push(null);
    }
    // the marks of the nodes and antinodes, on the rule
    const nodeMarks = new T.InstancedMesh(new T.CylinderGeometry(0.11, 0.11, 0.05, 16), new T.MeshBasicMaterial({ color: 0x2f62b8 }), 20);
    const antiMarks = new T.InstancedMesh(new T.CylinderGeometry(0.11, 0.11, 0.05, 16), new T.MeshBasicMaterial({ color: 0xc8392f }), 20);
    for (const m of [nodeMarks, antiMarks]) { m.count = 0; m.frustumCulled = false; g1.add(m); }
    const m4 = new T.Matrix4();
    const xs1 = new Float32Array(NMAX + 1), ys1 = new Float32Array(NMAX + 1), ysR = new Float32Array(NMAX + 1), ysL = new Float32Array(NMAX + 1);

    // one step of the cord: each wave moves on a point (and dies away a little); the clamp throws back R turned over, the
    // driver sets the end: R(0) = y_driver − L(0)
    function step1() {
      const { n, R, L: Lw, dt, fade } = cord, f = vals().freq;
      for (let i = n; i >= 1; i--) R[i] = R[i - 1] * fade;
      for (let i = 0; i < n; i++) Lw[i] = Lw[i + 1] * fade;
      Lw[n] = -R[n];
      cord.phase += TAU * f * dt; cord.yd = drive(f) * Math.sin(cord.phase);
      R[0] = cord.yd - Lw[0];
      cord.t += dt;
      // the largest displacement over the last period (the antinode's amplitude)
      let most = 0; for (let i = 0; i <= n; i++) most = Math.max(most, Math.abs(R[i] + Lw[i]));
      cord.peak[cord.pk] = most; cord.pk = (cord.pk + 1) % cord.peak.length;
    }
    const ampNow = () => { const k = Math.min(cord.peak.length, Math.ceil(1 / vals().freq / cord.dt) + 1); let m = 0; for (let j = 1; j <= k; j++) m = Math.max(m, cord.peak[(cord.pk - j + cord.peak.length) % cord.peak.length]); return m; };
    function clearCord() { cord.R.fill(0); cord.L.fill(0); cord.peak.fill(0); cord.t = 0; cord.phase = 0; cord.yd = 0; cord.since = 0; trail.shapes.fill(null); }
    // a new length: the points past the clamp are still
    function resize1() { const n = nOf(); for (let i = n + 1; i <= NMAX; i++) { cord.R[i] = 0; cord.L[i] = 0; } cord.L[n] = -cord.R[n]; cord.n = n; cord.since = cord.t; trail.shapes.fill(null); }
    // (advanced) another tension or linear density: the wave moves a point in another time from now on
    function retune() { const v = vc(); if (v === cord.v) return; cord.v = v; cord.dt = DX / v; cord.fade = Math.exp(-cord.dt / TAU1); cord.peak.fill(0); cord.since = cord.t; trail.shapes.fill(null); }
    // the frequency nearest a natural one (within half the resonance's width): its n, or 0
    const WIDTH = 1 / (TAU1 * Math.PI);   // (the resonance's full width at half power, Hz)
    function nearN() { const v = vals(), n = Math.round(2 * v.len * v.freq / cord.v); return n >= 1 && Math.abs(v.freq - n * cord.v / (2 * v.len)) <= WIDTH / 2 ? n : 0; }
    // the graph's points: the antinode's amplitude once a frequency has been held SETTLE seconds (one list per length and speed)
    const tried = { len: null, v: 0, pts: new Map() };
    function note1() {
      const v = vals();
      if (tried.len !== v.len || tried.v !== cord.v) { tried.len = v.len; tried.v = cord.v; tried.pts = new Map(); }
      if (cord.t - cord.since >= SETTLE) tried.pts.set(v.freq.toFixed(2), [v.freq, ampNow()]);
      if (!answered && v.guess1 && seen1()) { answered = true; set('guess1', v.guess1); }   // (the answer shown, once a guess is made)
    }
    function seen1() {   // two natural frequencies tried at this length, and one between that is not
      const f1 = tried.v / (2 * tried.len), near = (f) => Math.abs(f - Math.max(1, Math.round(f / f1)) * f1) <= WIDTH / 2;
      const all = [...tried.pts.values()].map(([f]) => f), peaks = all.filter(near), low1 = Math.min(...peaks), high1 = Math.max(...peaks);
      return all.some((f) => !near(f) && f > low1 && f < high1);
    }
    // a row of the record table; the same setting again only renews its row
    let logKey = '';
    function logRow1() {
      const v = vals(), left = cord.since + SETTLE - cord.t;
      if (left > 1e-6) { say(`${fix(Math.ceil(left * 10) / 10, 1)}초 더 흔든 뒤에 기록합니다`, new T.Vector3(X0 + v.len * U1 / 2, Y1 + 1.6, 0), 1.8); return; }
      const lam = cord.v / v.freq, amp = ampNow(), key = `${v.len}:${v.freq}:${cord.v}`;
      ctx.tables.log1.add([fix(v.len, 2), fix(v.freq, 2), fix(lam, 3), fix(v.len / (lam / 2), 2), fix(amp * 100, 2), `${fix(amp / drive(v.freq), 1)}배`, fix(cord.v, 2)], key === logKey);
      logKey = key;
    }
    // (advanced) the amplitude the theory gives once settled
    function theory1(f, l) {
      const k = TAU * f / cord.v, y = l / (cord.v * TAU1), N = 60;
      const den = Math.hypot(Math.sin(k * l) * Math.cosh(y), Math.cos(k * l) * Math.sinh(y));
      let most = 0; for (let i = 0; i <= N; i++) { const s = (l * i) / N, yy = y * (l - s) / l; most = Math.max(most, Math.hypot(Math.sin(k * (l - s)) * Math.cosh(yy), Math.cos(k * (l - s)) * Math.sinh(yy))); }
      return drive(f) * most / den;
    }
    ctx.pictures.amp1 = {
      key: () => { const v = vals(); return `${v.len}:${cord.v}:${v.freq}:${[...tried.pts.keys()].join()}:${Math.round(ampNow() * 1e4)}:${ctx.advanced}`; },
      paint(gr, w, h, size) {
        const v = vals(), left = size * 3.0, right = w - size * 1.0, top = size * 3.0, bottom = h - size * 3.3, F = 6;
        const Y = 10;   // cm
        const px = (f) => left + f / F * (right - left), py = (y) => bottom - Math.min(y, Y * 1.05) / Y * (bottom - top);
        // (read by pressing. What is drawn at the top edge stands for more: a dot is read by its own amplitude, the curve is not read there)
        readAxes(gr, { left, right, top, bottom, x0: 0, x1: F, y0: 0, y1: Y, px, py, xName: '(Hz)', yName: '(cm)', xTicks: [0, F], yTicks: [0, Y] });
        gr.strokeStyle = 'rgba(243, 238, 223, 0.25)'; gr.lineWidth = 1; gr.fillStyle = INK; gr.textAlign = 'right';
        for (let y = 0; y <= Y; y += 2) { gr.beginPath(); gr.moveTo(left, py(y)); gr.lineTo(right, py(y)); gr.stroke(); gr.fillText(String(y), left - size * 0.3, py(y) + size * 0.3); }
        gr.textAlign = 'center'; for (let f = 0; f <= F; f++) gr.fillText(String(f), px(f), bottom + size * 1.3);
        gr.textAlign = 'right'; gr.fillText('진동수 (Hz)', right, bottom + size * 2.6);
        gr.textAlign = 'left'; gr.fillText(`배의 진폭 (cm) · 줄의 길이 ${fix(v.len, 2)} m`, 0, size * 0.6);
        gr.fillText(`한 진동수를 ${fix(SETTLE, 1)}초 동안 두면 점이 찍힙니다`, 0, size * 1.7);
        if (ctx.advanced) {
          const pts = []; for (let i = 0; i <= 600; i++) { const f = 0.3 + (F - 0.3) * i / 600; pts.push([f, theory1(f, v.len) * 100]); }
          line(gr, pts, px, py, 'rgba(227, 194, 107, 0.5)', 1.4, null, (y, say) => (y < Y * 1.05 * (1 - 1e-9) ? say(y) : ''));
        }
        for (const [f, a] of tried.pts.values()) dot(gr, px(f), py(a * 100), size * 0.3, GOLD, a * 100);
        gr.strokeStyle = INK; gr.lineWidth = 1.5; gr.beginPath(); gr.arc(px(v.freq), py(ampNow() * 100), size * 0.42, 0, TAU); gr.stroke(); readDot(gr, px(v.freq), py(ampNow() * 100), ampNow() * 100, INK);
      },
    };
    function draw1(v) {
      const n = cord.n, xc = X0 + v.len * U1;
      clampG.position.x = xc;
      rod.position.y = Y1 + cord.yd * U1 - 0.4;
      for (let i = 0; i <= n; i++) { xs1[i] = X0 + i * DX * U1; ysR[i] = Y1 + cord.R[i] * U1; ysL[i] = Y1 + cord.L[i] * U1; ys1[i] = Y1 + (cord.R[i] + cord.L[i]) * U1; }
      cordRope.radius(0.07 * Math.sqrt(ctx.advanced ? v.mu1 / MU1 : 1));   // (a heavier cord is thicker)
      cordRope.update(n + 1, xs1, ys1, 0);
      partRopes.forEach((r, k) => { r.mesh.visible = !!v.parts; if (v.parts) r.update(n + 1, xs1, k ? ysL : ysR, 0.12); });
      // the afterimage
      trail.lines.forEach((ln, k) => {
        const shape = trail.shapes[k]; ln.visible = !!v.trail && !!shape && shape.length === n + 1;
        if (!ln.visible) return;
        const p = ln.geometry.attributes.position.array;
        for (let i = 0; i <= n; i++) { p[i * 3] = xs1[i]; p[i * 3 + 1] = shape[i]; p[i * 3 + 2] = -0.02; }
        ln.geometry.setDrawRange(0, n + 1); ln.geometry.attributes.position.needsUpdate = true;
      });
      // the nodes and antinodes, near a natural frequency once the standing wave has grown
      const nn = nearN(), amp = ampNow(), grown = nn && amp > Math.min(3, 0.6 / Math.sinh(v.len / (cord.v * TAU1))) * drive(v.freq);   // (a slow or long cord answers less: 0.6 of the most it can)
      let a = 0, b = 0;
      if (v.marks && grown) {
        const half = cord.v / (2 * v.freq) * U1;   // (half a wavelength, scene units, counted from the clamp)
        for (let m = 0; m <= nn; m++) { m4.makeTranslation(Math.max(X0, xc - m * half), 0.06, 1.1); nodeMarks.setMatrixAt(a++, m4); }
        for (let m = 0; m < nn; m++) { m4.makeTranslation(xc - (m + 0.5) * half, 0.06, 1.1); antiMarks.setMatrixAt(b++, m4); }
      }
      nodeMarks.count = a; antiMarks.count = b; nodeMarks.instanceMatrix.needsUpdate = true; antiMarks.instanceMatrix.needsUpdate = true;
      gen1.userData.write('신호 발생기', `${fix(v.freq, 2)} Hz`);
      name(L.drv, true, new T.Vector3(X0 - 0.5, 2.3, 0), '진동 발생기');
      name(L.gen1, true, new T.Vector3(-7.0, 1.9, -3.25), `신호 발생기${hint('손잡이를 끌어 돌리기')}`);
      name(L.clamp, true, new T.Vector3(xc, Y1 + 0.9, -0.9), `고정점${hint('끌어 옮기기')}`);
      const half = cord.v / (4 * v.freq) * U1;
      name(L.node, !!(v.marks && grown), new T.Vector3(xc, 0.1, 1.4), '마디');
      name(L.anti, !!(v.marks && grown), new T.Vector3(xc - half, 0.1, 1.4), '배');
      name(L.near, !!(v.marks && grown), new T.Vector3(X0, 0.1, 1.4), '거의 마디');
      ctx.key(v.parts ? [{ color: BLUE, name: '오른쪽으로 가는 파동' }, { color: RED, name: '왼쪽으로 가는 파동' }, { color: '#3f9a5a', name: '고무줄 (합성파)' }] : []);
      if (!v.numbers) return;
      const narrow = tall() || low.matches, out = [], lam = cord.v / v.freq, adv = ctx.advanced;
      out.push(narrow ? `${it('f')} ${fix(v.freq, 2)} Hz · ${it('l')} ${fix(v.len, 2)} m${adv ? '' : ` · ${it('v')} ${V1} m/s`}`
        : `진동수 ${it('f')} ${fix(v.freq, 2)} Hz · 줄의 길이 ${it('l')} ${fix(v.len, 2)} m${adv ? '' : ` · 파동의 속력 ${it('v')} ${V1} m/s`}`);
      if (adv) out.push(`${narrow ? '' : '파동의 속력 '}${it('v')} = √(${it('F')}/${it('μ')}) = ${fix(cord.v, 2)} m/s (${it('F')} ${fix(v.ten1, 2)} N, ${it('μ')} ${v.mu1} g/m)`);
      const wave = `파장 ${it('λ')} = ${it('v')}/${it('f')} = ${fix(lam, 3)} m`;
      if (adv && low.matches) out[0] += ` · ${wave}`; else out.push(wave);   // (one line fewer on a low screen: clear of the menu button)
      out.push(`배의 진폭 ${fix(amp * 100, 2)} cm (진동 발생기의 진폭 ${fix(drive(v.freq) * 100, 3)} cm)`);
      if (grown) out.push(nn === 1 ? `정상파: 기본 진동 (고유 진동수 ${it('f')}<sub>1</sub> = ${it('v')}/2${it('l')} = ${fix(cord.v / (2 * v.len), 2)} Hz)`
        : `정상파: ${nn}배 진동 (고유 진동수 ${it('f')}<sub>${nn}</sub> = ${nn}${it('v')}/2${it('l')} = ${fix(nn * cord.v / (2 * v.len), 2)} Hz)`);
      L.list.l.write(out.join('<br>'));
    }
    function advance1(t) {   // the cord's time catches up with the clock's
      while (cord.t + cord.dt <= t + 1e-9) {
        step1();
        // a shape for the afterimage every twelfth of a period
        trail.every += cord.dt;
        if (trail.every >= 1 / vals().freq / TRAILS) { trail.every = 0; const n = cord.n, s = new Float32Array(n + 1); for (let i = 0; i <= n; i++) s[i] = Y1 + (cord.R[i] + cord.L[i]) * U1; trail.shapes[trail.next] = s; trail.next = (trail.next + 1) % TRAILS; }
      }
      note1();
    }

    // ==================================================================================================================
    // Scene 2: the monochord
    // ==================================================================================================================
    const g2 = new T.Group(); world.add(g2);
    add(g2, box(14.4, 1.5, 3.2), M.wood, 0, 0.75, 0);
    add(g2, box(14.5, 0.1, 3.3), M.woodDark, 0, 1.55, 0);
    add(g2, new T.CircleGeometry(0.75, 36).rotateX(-Math.PI / 2), M.ebony, 2.6, 1.61, -0.6, false);
    // the fingerboard's strip with the scale's marks (the thin string's lengths; the thick one sounds an octave lower)
    const scaleTex = kit.canvasTexture(2048, 160, (g, w, h) => {
      g.fillStyle = '#efe2c3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a3a28'; g.fillStyle = '#4a3a28'; g.textAlign = 'center';
      const X = (l) => (XS - l * U2 - (XN - 0.4)) / (XS - XN + 0.4) * w;
      g.font = '22px Georgia, serif';
      for (let c = 30; c <= 60; c++) { const x = X(c / 100); g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, c % 5 ? 14 : 26); g.stroke(); if (c % 10 === 0) g.fillText(`${c} cm`, x, 50); }
      g.font = '700 58px "Noto Serif KR", serif';
      for (const [n, f] of NOTES) { const x = X(lenOf(f)); g.lineWidth = 5; g.beginPath(); g.moveTo(x, 62); g.lineTo(x, 96); g.stroke(); g.fillText(n, x, 152); }
    });
    add(g2, box(XS - XN + 0.4, 0.02, 1.1), mat(0xffffff, { map: scaleTex }), (XS + XN - 0.4) / 2, 1.61, 0.95, false);
    // the nut (left end), the saddle (right end), the pins holding the string, the movable bridge
    add(g2, box(0.3, SY - 1.6, 1.2), M.bone, XN - 0.15, (SY + 1.6) / 2, 0);
    add(g2, box(0.3, SY - 1.6, 1.2), M.bone, XS + 0.15, (SY + 1.6) / 2, 0);
    for (const x of [XN - 0.8, XS + 0.8]) add(g2, cyl(0.12, 0.12, SY - 1.5, 12), M.brass, x, (SY + 1.5) / 2 + 0.05, 0);
    const deadL = add(g2, cyl(0.03, 0.03, 1, 8).rotateZ(Math.PI / 2), M.steel, 0, SY, 0);
    const tails = [add(g2, cyl(0.03, 0.03, 0.8, 8).rotateZ(Math.PI / 2), M.steel, XN - 0.5, SY - 0.05, 0), add(g2, cyl(0.03, 0.03, 0.8, 8).rotateZ(Math.PI / 2), M.steel, XS + 0.5, SY - 0.05, 0)];
    tails[0].rotation.z = Math.PI / 2 + 0.06; tails[1].rotation.z = Math.PI / 2 - 0.06;
    const bridgeG = new T.Group(); g2.add(bridgeG);
    add(bridgeG, box(0.28, SY - 1.6, 1.6), M.ebony, 0, (SY + 1.6) / 2, 0);
    const bridgeGrip = add(bridgeG, box(0.9, 1.6, 2.0), M.grip, 0, SY - 0.1, 0, false, false);
    const stringRope = makeRope(g2, 161, GAUGE.thin.r, M.steel, 8);
    // the afterimage at the real speed: the string's shapes at moments just past, the older the fainter
    const AFTER = 24;
    const ghosts = Array.from({ length: AFTER }, (_, k) => {
      const g = makeRope(g2, 161, GAUGE.thin.r, new T.MeshBasicMaterial({ color: 0x59606e, transparent: true, opacity: 0.3 * (1 - k / AFTER), depthWrite: false }), 4);
      g.mesh.visible = false; g.mesh.castShadow = false; g.mesh.renderOrder = 4; return g;
    });
    const stringGrip = add(g2, box(1, 1.0, 1.0), M.grip, 0, SY, 0, false, false);
    const pluck = { on: false, p: 0, h: 0, b: new Float64Array(TERMS + 1), held: false };
    const xs2 = new Float32Array(161), ys2 = new Float32Array(161);
    const lOf = () => vals().slen / 100, vOf = () => GAUGE[vals().gauge].v * (ctx.advanced ? Math.sqrt(vals().ten2 / F2) : 1), f1Of = () => vOf() / (2 * lOf());
    const XB = () => XS - lOf() * U2;
    // the string pulled aside at p (m from the bridge), h high: a triangle, as the sum of its standing waves
    function coefficients(l, p, h) { for (let n = 1; n <= TERMS; n++) pluck.b[n] = 2 * h * l * l / (n * n * Math.PI * Math.PI * p * (l - p)) * Math.sin(n * Math.PI * p / l); }
    // the displacement at s (m from the bridge), real time τ (s) after letting go: Σ bₙ e^{−nτ/DECAY} sin(nπs/l) cos(2πfₙτ)
    const fadeOf = (n, tau) => Math.exp(-n * tau / DECAY);
    function y2(s, tau, upto = TERMS) {
      const l = lOf(); if (!pluck.on && !pluck.held) return 0;
      if (pluck.held) tau = 0;
      const f1 = f1Of(); let y = 0;
      for (let n = 1; n <= upto; n++) y += pluck.b[n] * fadeOf(n, tau) * Math.sin(n * Math.PI * s / l) * Math.cos(TAU * n * f1 * tau);
      return y;
    }
    const tauNow = () => Math.max(0, run.t / (vals().slowly ? SLOW : 1));
    // At the real speed the string swings several times between two pictures of the screen. Each picture shows one moment of
    // those swings (its phase, a part of the period). Taken by the clock, a frequency that fits the screen's rate would look
    // frozen or slow; so the moments step by the golden ratio, which never settles into a pattern.
    const N2 = 161, GOLDEN = (Math.sqrt(5) - 1) / 2, sn2 = new Float64Array((TERMS + 1) * N2), shape2 = new Float32Array(N2);
    for (let n = 1; n <= TERMS; n++) for (let i = 0; i < N2; i++) sn2[n * N2 + i] = Math.sin(n * Math.PI * i / (N2 - 1));
    const fast = { count: 0 };   // (pictures since letting go; the first is the string as pulled)
    function shapeAt(phase) {   // the string at a part of its period, as large as it swings now (m)
      const tau = tauNow(); shape2.fill(0);
      for (let n = 1; n <= TERMS; n++) { const a = pluck.b[n] * fadeOf(n, tau) * Math.cos(TAU * n * phase); if (Math.abs(a) > 1e-7) for (let i = 0; i < N2; i++) shape2[i] += a * sn2[n * N2 + i]; }
      return shape2;
    }
    const phaseOf = (back) => ((fast.count - back) * GOLDEN) % 1;
    const ghostsNow = () => (fastOn() && vals().after ? Math.min(AFTER, fast.count) : 0);
    const fastOn = () => pluck.on && !vals().slowly;
    function release() {   // (let go: the clock starts again from 0, the moment of letting go)
      coefficients(lOf(), pluck.p, pluck.h); pluck.on = true; pluck.held = false; run.t = 0; fast.count = 0; ctx.seek(0);
      still(); sound.data = null; sound.heard = 0; sound.over = false; if (sound.ac) wake();
    }
    function mute() { pluck.on = false; pluck.held = false; moved = true; }
    // the nearest note's name (within 1 %), for the list
    function noteOf(f) {
      for (const k of [1, 0.5, 2]) for (const [i, [n, g]] of NOTES.entries()) if (Math.abs(f / (g * k) - 1) < 0.01) return k < 1 ? `낮은 ${n}` : k > 1 || i === 7 ? `높은 ${n}` : n;
      return '';
    }
    // ---- its sound ----
    // Each standing wave sounds at its own frequency, as strongly as it pulls on the bridge (∝ n bₙ), and dies as it is drawn
    // to. The whole is worked out at the pluck into one buffer. It follows the string: silent while time stands still, and
    // taken up again where the string is. (500 times slower the sound still runs at the real speed, from where it was cut.)
    // (scene 3's speaker: one sine, kept running and turned up and down)
    const tone = { osc: null, gain: null, f: 0, level: 0 };
    const sound = { ac: null, src: null, gain: null, data: null, from: 0, heard: 0, over: false };
    function wake() {   // (only from a press or a drag: a browser lets no sound start otherwise)
      if (!sound.ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; sound.ac = new AC(); }
      if (sound.ac.state !== 'running') sound.ac.resume().catch(() => {});   // (suspended, or iOS's "interrupted" after the phone slept)
    }
    function ring(ac) {
      const rate = ac.sampleRate, f1 = f1Of(), N = Math.max(1, Math.ceil(rate * DECAY * Math.log(Math.abs(pluck.h) / STILL)));
      const buf = ac.createBuffer(1, N, rate), d = buf.getChannelData(0);
      for (let n = 1; n <= TERMS && n * f1 < CUT; n++) {   // (each a cosine dying away, worked out from its last two values)
        const r = Math.exp(-n / (DECAY * rate)), c = Math.cos(TAU * n * f1 / rate), last = Math.min(N, Math.ceil(rate * DECAY * 9 / n));
        let a = n * pluck.b[n], b = a * r * c;
        for (let i = 0; i < last; i++) { d[i] += a; const next = 2 * r * c * b - r * r * a; a = b; b = next; }
      }
      const head = Math.min(N, Math.round(rate * 0.05)); let sum = 0, most = 0;
      for (let i = 0; i < head; i++) { sum += d[i] * d[i]; most = Math.max(most, Math.abs(d[i])); }
      const k = Math.min(LOUD2 / Math.sqrt(sum / head), 0.5 / most) * Math.abs(pluck.h) / PULL;
      for (let i = 0; i < N; i++) d[i] *= k;
      return buf;
    }
    function still() {   // (a finger on the string: faded in a few ms, no click)
      const { ac, src, gain } = sound; if (!src) return;
      sound.heard += ac.currentTime - sound.from; sound.src = sound.gain = null; src.onended = null;
      gain.gain.cancelScheduledValues(0); gain.gain.setTargetAtTime(0, ac.currentTime, 0.005); src.stop(ac.currentTime + 0.04);
    }
    function listen2() {   // (each picture: the sound made to agree with the string)
      const v = vals(), on = isString(v) && v.listen && playingNow && pluck.on && !document.hidden;
      if (!on) { still(); sound.over = false; return; }
      if (sound.src || sound.over || !sound.ac || sound.ac.state !== 'running') return;
      const ac = sound.ac; sound.data ||= ring(ac);
      if (!v.slowly && !v.slow) sound.heard = tauNow();   // (the clock slowed: the sound goes on from where it was cut)
      if (sound.heard >= sound.data.duration) return;   // (it has died away)
      const src = ac.createBufferSource(), gain = ac.createGain(); src.buffer = sound.data; src.connect(gain); gain.connect(ac.destination);
      gain.gain.setValueAtTime(0, ac.currentTime); gain.gain.linearRampToValueAtTime(1, ac.currentTime + 0.003);
      src.onended = () => { if (sound.src === src) { sound.src = sound.gain = null; sound.over = true; sound.heard = sound.data.duration; } };
      src.start(0, sound.heard); sound.src = src; sound.gain = gain; sound.from = ac.currentTime;
    }
    // scenes 3 and 4: one sine: the speaker's, as loud as the meter shows; or the plate's, by how hard it shakes (low notes turned up a little, as the ear hears them weaker)
    function listen3() {
      const v = vals(), { ac } = sound; if (!ac) return;
      const f = isPlate(v) ? v.cfreq : v.pfreq, on = v.listen && playingNow && !document.hidden, ear = Math.min(1.6, (1000 / f) ** 0.35);
      if (on && isPlate(v)) field4(f);   // (the plate's answer at this frequency, not the last drawn one's)
      const level = !on ? 0 : isPipe(v) ? LOUD3 * ear * loud.now : isPlate(v) ? Math.min(0.25, LOUD4 * ear * plate.mean * plate.on) : 0;
      if (!tone.osc) {
        if (!level) return;
        tone.osc = ac.createOscillator(); tone.gain = ac.createGain(); tone.gain.gain.value = 0; tone.osc.frequency.value = tone.f = f;
        tone.osc.connect(tone.gain); tone.gain.connect(ac.destination); tone.osc.start();
      }
      if (level && tone.f !== f) { tone.osc.frequency.setTargetAtTime(f, ac.currentTime, 0.004); tone.f = f; }
      if (Math.abs(level - tone.level) > 1e-4 || (!level && tone.level)) { tone.gain.gain.setTargetAtTime(level, ac.currentTime, 0.02); tone.level = level; }
    }
    // silent while the page is out of sight (no pictures then); closed when the simulation is left (the frame has no word for
    // that: the address changes). As in M-14 and M-15.
    const hush = () => { if (document.hidden) { still(); listen3(); } };
    const leave = () => {
      if (/\/M-16(\?|$)/.test(location.hash)) return;   // (still here: another mode)
      if (sound.ac) sound.ac.close(); sound.ac = sound.src = sound.gain = null; tone.osc = tone.gain = null; tone.level = 0;
      document.removeEventListener('visibilitychange', hush); window.removeEventListener('hashchange', leave);
    };
    document.addEventListener('visibilitychange', hush); window.addEventListener('hashchange', leave);
    ctx.pictures.shape2 = {
      key: () => `${vals().slowly}:${vals().after}:${fast.count}:${run.t.toFixed(4)}:${pluck.on}:${pluck.held}:${pluck.p}:${pluck.h}:${vals().slen}:${vals().gauge}`,
      paint(gr, w, h, size) {
        const l = lOf(), left = size * 3.0, right = w - size * 1.0, top = size * 4.0, bottom = h - size * 3.3, tau = tauNow();
        const Y = PULL * 1000 * 1.1;   // mm
        const px = (s) => left + s / l * (right - left), py = (y) => (top + bottom) / 2 - y / Y * (bottom - top) / 2;
        readAxes(gr, { left, right, top, bottom, x0: 0, x1: l, y0: -Y, y1: Y, px, py, xName: '(cm)', yName: '(mm)', yTicks: [-8, 8], read: { x: (s) => `${fix(s * 100, 1)} cm` } });   // (read by pressing: the distance in cm, as on the axis)
        gr.strokeStyle = 'rgba(243, 238, 223, 0.25)'; gr.lineWidth = 1; gr.fillStyle = INK; gr.textAlign = 'right';
        for (const y of [-8, -4, 0, 4, 8]) { gr.beginPath(); gr.moveTo(left, py(y)); gr.lineTo(right, py(y)); gr.stroke(); gr.fillText(String(y), left - size * 0.3, py(y) + size * 0.3); }
        gr.textAlign = 'center'; for (let c = 0; c <= l * 100 + 1e-6; c += 10) gr.fillText(String(c), px(c / 100), bottom + size * 1.3);
        gr.textAlign = 'right'; gr.fillText('받침에서의 거리 (cm)', right, bottom + size * 2.6);
        gr.textAlign = 'left'; gr.fillText('변위 (mm)', 0, size * 0.6);
        if (!pluck.on && !pluck.held) { gr.fillText('줄을 끌어 당겼다 놓으면 그려집니다', 0, size * 1.7); return; }
        const keyRow = (row, y) => { let at = 0; for (const [text, color] of row) { gr.fillStyle = color; gr.fillText(text, at, y); at += gr.measureText(text).width + size * 0.7; } };   // (the key)
        if (fastOn()) {
          const draw = (back, color, width) => line(gr, Array.from(shapeAt(phaseOf(back)), (y, i) => [l * i / (N2 - 1), y * 1000]), px, py, color, width, null, !back);   // (the string now is read; what it was a moment ago is not)
          for (let k = ghostsNow(); k >= 1; k--) draw(k, `rgba(227, 194, 107, ${0.3 * (1 - (k - 1) / AFTER)})`, 1);
          draw(0, GOLD, 2.2);
          keyRow([['줄의 모양', GOLD], ...(vals().after ? [['옅은 선: 잔상', INK]] : [])], size * 1.7); keyRow([['정상파 성분은 순간 모양 보기에서', INK]], size * 2.75);
          return;
        }
        const N = 240, all = [], three = [], parts = [[], [], []];
        for (let i = 0; i <= N; i++) {
          const s = l * i / N; all.push([s, y2(s, tau) * 1000]);
          if (pluck.on) { let sum = 0; for (let n = 1; n <= 3; n++) { const y = pluck.b[n] * fadeOf(n, tau) * Math.sin(n * Math.PI * s / l) * Math.cos(TAU * n * f1Of() * tau) * 1000; parts[n - 1].push([s, y]); sum += y; } three.push([s, sum]); }
        }
        // (read by pressing: of the five lines four are written at once — the one pressed, then the string, then the standing waves from the first)
        if (pluck.on) { [BLUE, GREEN, PURPLE].forEach((c, k) => line(gr, parts[k], px, py, c, 1.2, null, false)); line(gr, three, px, py, INK, 1.2, [4, 4], false); }
        line(gr, all, px, py, GOLD, 2.2, null, false);
        if (pluck.on) { readLine(gr, three, px, py, undefined, INK, [4, 4]); [PURPLE, GREEN, BLUE].forEach((c, k) => readLine(gr, parts[2 - k], px, py, undefined, c)); }
        readLine(gr, all, px, py, undefined, GOLD);
        if (!pluck.on) { keyRow([['당긴 모양', GOLD]], size * 1.7); return; }
        keyRow([['줄의 모양', GOLD], ['세 정상파의 합 (점선)', INK]], size * 1.7);
        keyRow([['정상파:', INK], ['기본 진동', BLUE], ['2배 진동', GREEN], ['3배 진동', PURPLE]], size * 2.75);
      },
    };
    // (advanced) how large each standing wave is in this pluck (mm): now, and as it was let go (the outline)
    ctx.pictures.parts2 = {
      key: () => `${tauNow().toFixed(3)}:${pluck.on}:${pluck.held}:${pluck.p}:${pluck.h}:${vals().slen}:${vals().slowly}`,
      paint(gr, w, h, size) {
        const left = size * 3.0, right = w - size * 1.0, top = size * 3.0, bottom = h - size * 3.3, Y = 7, tau = pluck.held ? 0 : tauNow(), gap = (right - left) / 10;
        const py = (y) => bottom - Math.min(y, Y) / Y * (bottom - top);
        gr.strokeStyle = 'rgba(243, 238, 223, 0.25)'; gr.lineWidth = 1; gr.fillStyle = INK; gr.textAlign = 'right';
        for (const y of [0, 2, 4, 6]) { gr.beginPath(); gr.moveTo(left, py(y)); gr.lineTo(right, py(y)); gr.stroke(); gr.fillText(String(y), left - size * 0.3, py(y) + size * 0.3); }
        gr.textAlign = 'center'; for (let n = 1; n <= 10; n++) gr.fillText(String(n), left + (n - 0.5) * gap, bottom + size * 1.3);
        gr.textAlign = 'right'; gr.fillText('몇 배 진동', right, bottom + size * 2.6);
        gr.textAlign = 'left'; gr.fillText('진폭 (mm)', 0, size * 0.6);
        if (!pluck.on && !pluck.held) { gr.fillText('줄을 끌어 당겼다 놓으면 그려집니다', 0, size * 1.7); return; }
        gr.fillText(pluck.held ? '당긴 모양을 이루는 정상파' : '테두리: 놓은 순간', 0, size * 1.7);
        for (let n = 1; n <= 10; n++) {
          const b = Math.abs(pluck.b[n]) * 1000, x = left + (n - 0.5) * gap - gap * 0.3, y = py(b * fadeOf(n, tau));
          gr.fillStyle = [BLUE, GREEN, PURPLE][n - 1] || GOLD; gr.fillRect(x, y, gap * 0.6, bottom - y);   // (the first three in the colours of "줄의 모양")
          gr.strokeStyle = INK; gr.lineWidth = 1; gr.strokeRect(x, py(b), gap * 0.6, bottom - py(b));
        }
      },
    };
    function draw2(v) {
      const l = lOf(), xb = XB(), n = 161, tau = tauNow();
      bridgeG.position.x = xb;
      deadL.scale.x = Math.max(0.01, xb - XN); deadL.position.x = (xb + XN) / 2; deadL.visible = xb - XN > 0.05;
      const r = GAUGE[v.gauge].r, k = U2 * DISP, quick = fastOn(), past = ghostsNow();
      for (let i = 0; i < n; i++) xs2[i] = xb + l * i / (n - 1) * U2;
      const now = quick ? shapeAt(phaseOf(0)) : null;
      stringRope.radius(r); for (let i = 0; i < n; i++) ys2[i] = SY + (quick ? now[i] : y2(l * i / (n - 1), tau)) * k;
      stringRope.update(n, xs2, ys2, 0);
      ghosts.forEach((g, m) => {
        g.mesh.visible = m < past; if (m >= past) return;
        const was = shapeAt(phaseOf(m + 1)); for (let i = 0; i < n; i++) ys2[i] = SY + was[i] * k;
        g.radius(r * 0.8); g.update(n, xs2, ys2, 0);
      });
      stringGrip.scale.x = l * U2 * 0.92; stringGrip.position.x = xb + l * U2 / 2;
      const f1 = f1Of(), nn = noteOf(f1);
      name(L.bridge, true, new T.Vector3(xb, SY + 0.95, 0), `받침 (고정점)${hint('끌어 옮기기')}`);
      name(L.str, !pluck.on && !pluck.held, new T.Vector3(xb + l * U2 / 2, SY + 0.35, 0), panelBox() || fromTop() ? '줄' : '줄 (끌어 당겼다 놓기)');
      if (!v.numbers) return;
      const narrow = tall() || low.matches, out = [];
      out.push(narrow ? `${it('l')} ${fix(l * 100, 1)} cm · ${GAUGE[v.gauge].name}${ctx.advanced ? '' : ` ${it('v')} ${comma(vOf())} m/s`}`
        : `줄의 길이 ${it('l')} ${fix(l * 100, 1)} cm · ${GAUGE[v.gauge].name}${ctx.advanced ? '' : ` (줄에서 파동의 속력 ${it('v')} ${comma(vOf())} m/s)`}`);
      out.push(`기본 진동수 ${it('f')}<sub>1</sub> = ${it('v')}/2${it('l')} = ${fix(f1, 1)} Hz${nn ? ` · ${nn}` : ''}`);
      out.push(`기본 진동의 파장 ${it('λ')}<sub>1</sub> = 2${it('l')} = ${fix(2 * l, 2)} m`);
      if (ctx.advanced) {
        out.splice(1, 0, `${it('v')} = √(${it('F')}/${it('μ')}) = ${comma(vOf())} m/s (${it('F')} ${v.ten2} N, ${it('μ')} ${fix(F2 / GAUGE[v.gauge].v ** 2 * 1000, 2)} g/m)`);
        out.push(`${narrow ? '공기 중' : '공기 중 소리의'} 파장 ${SOUND} m/s ÷ ${it('f')}<sub>1</sub> = ${fix(SOUND / f1, 2)} m`);
      }
      L.list.l.write(out.join('<br>'));
    }

    // ==================================================================================================================
    // Scene 3: the tube
    // ==================================================================================================================
    const g3 = new T.Group(); world.add(g3);
    const X3 = (m) => MOUTH + m * U3;   // m from the mouth → the scene
    const R3 = RIN * U3;
    // a tube cut in half along its length (the far half kept), from x0 to x1 (scene units), outer radius ro
    function halfTube(parent, x0, x1, ri, ro, material) {
      const g = new T.Group(); parent.add(g);
      const len = x1 - x0, mid = (x0 + x1) / 2;
      add(g, new T.CylinderGeometry(ro, ro, len, 40, 1, true, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), material, mid, TY, 0, false, false);
      add(g, new T.CylinderGeometry(ri, ri, len, 40, 1, true, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), material, mid, TY, 0, false, false);
      for (const x of [x0, x1]) add(g, new T.RingGeometry(ri, ro, 40, 1, -Math.PI / 2, Math.PI).rotateY(Math.PI / 2), material, x, TY, 0, false, false);
      return g;
    }
    // the long tube (1 m) on two blocks, a tape measure along its top
    const bigG = new T.Group(); g3.add(bigG);
    halfTube(bigG, X3(0), X3(BIG), R3, R3 + 0.03, M.acrylic);
    for (const x of [X3(0.15), X3(0.85)]) add(bigG, box(0.5, TY - R3 + 0.02, 0.6), M.woodDark, x, (TY - R3) / 2, 0);
    const tapeTex = kit.canvasTexture(2048, 48, (g, w, h) => {
      g.fillStyle = '#f2d64b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a3020'; g.fillStyle = '#3a3020'; g.font = '20px Georgia, serif'; g.textAlign = 'center';
      for (let c = 0; c <= 100; c++) { const x = c / 100 * w; g.lineWidth = c % 10 ? 1 : 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, c % 10 ? (c % 5 ? 10 : 16) : 22); g.stroke(); if (c % 10 === 0 && c > 0 && c < 100) g.fillText(String(c), x, 40); }
    });
    add(bigG, box(BIG * U3, 0.01, 0.14), mat(0xffffff, { map: tapeTex }), X3(BIG / 2), TY + R3 + 0.035, -0.12, false).rotation.x = -0.5;
    // the inner tube with its stopper (a cork disc) and a handle at its far end
    const plugG = new T.Group(); bigG.add(plugG);
    const INNER = 9.5;
    halfTube(plugG, 0, INNER, R3 - 0.03, R3 - 0.005, M.acrylic2);
    add(plugG, new T.CylinderGeometry(R3 - 0.006, R3 - 0.006, 0.12, 32, 1, false, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), M.cork, 0.06, TY, 0, false);
    add(plugG, cyl(0.1, 0.1, 0.5, 16).rotateZ(Math.PI / 2), M.dark, INNER + 0.25, TY, 0);
    const plugGrip = add(plugG, box(INNER + 0.6, 1.0, 1.0), M.grip, INNER / 2 + 0.3, TY, 0, false, false);
    // the short tube open at both ends (50 cm)
    const shortG = new T.Group(); g3.add(shortG);
    halfTube(shortG, X3(0), X3(OPENL), R3, R3 + 0.03, M.acrylic);
    for (const x of [X3(0.1), X3(0.4)]) add(shortG, box(0.5, TY - R3 + 0.02, 0.6), M.woodDark, x, (TY - R3) / 2, 0);
    const tapeS = add(shortG, box(OPENL * U3, 0.01, 0.14), mat(0xffffff, { map: tapeTex.clone() }), X3(OPENL / 2), TY + R3 + 0.035, -0.12, false); tapeS.rotation.x = -0.5;
    tapeS.material.map.repeat.set(0.5, 1); tapeS.material.map.needsUpdate = true;
    // the small speaker in front of the mouth, on a stand, and the signal generator
    const spkG = new T.Group(); g3.add(spkG); spkG.position.set(X3(0) - 0.55, 0, 0);
    add(spkG, box(0.3, 0.5, 0.5), M.dark, -0.12, TY, 0);
    add(spkG, cyl(0.17, 0.08, 0.05, 20).rotateZ(-Math.PI / 2), M.cone, 0.05, TY, 0);
    add(spkG, cyl(0.04, 0.04, TY - 0.25, 10), M.steel, -0.12, (TY - 0.25) / 2, 0);
    add(spkG, cyl(0.25, 0.28, 0.05, 20), M.dark, -0.12, 0.025, 0);
    const GX = 2.2;   // (the generator, at the back on the right: clear of the card over the air column)
    const gen3 = screenBox(g3, 1.4, 0.6, GX, 0.6, -2.65);
    add(g3, box(1.8, 1.2, 1.0), M.gen, GX, 0.6, -3.25);
    const knob3 = genKnob(g3, GX + 0.55, 1.2, -3.25);
    add(g3, new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(GX - 0.8, 0.05, -2.7), new T.Vector3(-9.8, 0.05, -2.2), new T.Vector3(X3(0) - 0.7, 0.05, 0)), 20, 0.04, 6), M.cable, 0, 0, 0);
    // a meter of how loud the sound is (at the mouth)
    const meter = new T.Group(); g3.add(meter); meter.position.set(-9.75, 0, -1.0);
    add(meter, box(0.4, 2.1, 0.3), M.gen, 0, 1.05, 0);
    add(meter, box(0.26, 1.85, 0.05), mat(0x1c2026), 0, 1.1, 0.16);
    const bar3 = add(meter, box(0.2, 1, 0.06), new T.MeshBasicMaterial({ color: 0xe3c26b }), 0, 0.3, 0.18, false, false);
    // the air: thin half discs across the tube, moving to and fro along it
    const MOSTL = 40;
    const layers = new T.InstancedMesh(new T.CircleGeometry(R3 - 0.01, 24, -Math.PI / 2, Math.PI).rotateY(Math.PI / 2), new T.MeshBasicMaterial({ color: 0x3f73c0, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false }), MOSTL);
    layers.count = 0; layers.frustumCulled = false; layers.renderOrder = 5; g3.add(layers);
    // the card above the tube: how far the air moves (the textbook's curves)
    const CARD = { x0: X3(0) - 0.4, x1: X3(BIG) + 0.2, y0: TY + 0.6, y1: TY + 2.4 }, CW = 2048, CH = Math.round(2048 * 1.8 / 10.6);
    const cardCv = document.createElement('canvas'); cardCv.width = CW; cardCv.height = CH;
    const cardTex = new T.CanvasTexture(cardCv); cardTex.colorSpace = T.SRGBColorSpace; cardTex.anisotropy = 8;
    const card = add(g3, new T.PlaneGeometry(CARD.x1 - CARD.x0, CARD.y1 - CARD.y0), new T.MeshBasicMaterial({ map: cardTex, transparent: true, depthWrite: false }), (CARD.x0 + CARD.x1) / 2, (CARD.y0 + CARD.y1) / 2, -0.3, false, false);

    // ---- the air's response ----
    const closed = () => vals().pipe === 'closed';
    const lenNow = () => (closed() ? vals().plen / 100 : OPENL);
    // how strongly the tube answers (the amplitude inside against the sound coming in, alone): the wave goes to and fro
    // between the ends; closed: |1/(1 + r e^{−2ik(l+e)})|, open at both ends: |1/(1 − r² e^{−2ik(l+2e)})|
    function gainOf(f, l, shut = closed()) {
      const k = TAU * f / SOUND;
      const m = (shut ? R_END : R_END * R_END) * Math.exp(-2 * WALL * l);
      if (shut) { const q = 2 * k * (l + EC); return 1 / Math.hypot(1 + m * Math.cos(q), m * Math.sin(q)); }
      const q = 2 * k * (l + 2 * EC); return 1 / Math.hypot(1 - m * Math.cos(q), m * Math.sin(q));
    }
    const GMAX = 1 / (1 - R_END);
    // the air's displacement amplitude at x (m from the mouth), as a fraction of the most: closed, a node at the stopper;
    // open, an antinode just outside the far end (and just outside the mouth too, at resonance only)
    function shapeOf(x, f, l, shut = closed()) {
      const k = TAU * f / SOUND;
      return shut ? Math.sin(k * (l - x)) : Math.cos(k * (l + EC - x));   // (the pattern is tied to the far end, which throws the wave back)
    }
    // the air's amplitude now, grown or shrunk toward the steady one: the wave from the speaker goes in, to and fro, and adds
    // to what is there each round trip T: A → 1 + ρA, where ρ = −m e^{iq} (closed) or m e^{iq} (open), so dA/dt = (1 − cA)/T
    // with c = 1 − ρ; the steady A = 1/c (gainOf). At resonance the round trips add in step and A grows for many of them;
    // off resonance they fall out of step and A settles small (with a little to-and-fro while it settles).
    const air3 = { re: 0, im: 0 };
    function cOf(f, l, shut = closed()) {
      const k = TAU * f / SOUND, m = (shut ? R_END : R_END * R_END) * Math.exp(-2 * WALL * l), q = 2 * k * (l + (shut ? EC : 2 * EC)), sg = shut ? 1 : -1;
      return { re: 1 + sg * m * Math.cos(q), im: sg * m * Math.sin(q), T: 2 * (l + (shut ? EC : 2 * EC)) / SOUND, peak: 1 / (1 - m) };
    }
    function advance3(dtReal) {   // (exact for one step: A(t+dt) = A∞ + (A − A∞) e^{−c dt/T})
      const v = vals(), c = cOf(v.pfreq, lenNow()), d = c.re * c.re + c.im * c.im, sre = c.re / d, sim = -c.im / d;
      const x = dtReal / c.T, e = Math.exp(-c.re * x), cr = e * Math.cos(c.im * x), ci = -e * Math.sin(c.im * x);
      const dre = air3.re - sre, dim = air3.im - sim;
      air3.re = sre + dre * cr - dim * ci; air3.im = sim + dre * ci + dim * cr;
    }
    const ampNow3 = () => Math.hypot(air3.re, air3.im);
    // how loud it is at the real speed (the amplitude, against the speaker alone): the steady one, reached at once
    const loud = { now: 0 };
    const ampScale = () => ampNow3() / GMAX;   // (both tubes drawn to one scale)
    // near resonance, once grown: the harmonic's n (the pattern fits the tube, an antinode just outside the mouth), or 0
    function resonance3() {
      const v = vals(), l = lenNow(), shut = closed(), c = cOf(v.pfreq, l, shut);
      if (gainOf(v.pfreq, l, shut) < 0.7 * c.peak || ampNow3() < 0.5 * c.peak) return 0;
      return Math.round((shut ? 4 * (l + EC) : 2 * (l + 2 * EC)) * v.pfreq / SOUND);
    }
    // how loud, as a level for the meter and the graphs: dB above the sound with no tube, from −8 to +20
    const levelOf = (g) => Math.max(0, Math.min(1, (20 * Math.log10(g) + 8) / 28));
    // the records: how loud at each length tried (1 mm), at each frequency tried (5 Hz)
    const rec = { byLen: new Float32Array(Math.round(PLMAX * 1000) + 1).fill(NaN), byFreq: new Float32Array(181).fill(NaN), plate: new Float32Array((CF1 - CF0) / CFD + 1).fill(NaN), lastP: null, lenKey: '', freqKey: '', lastL: null, lastF: null };
    function note3() {
      const v = vals(), lk = `${v.pfreq}`, fk = `${v.pipe}:${lenNow()}`;
      if (rec.lenKey !== lk) { rec.lenKey = lk; rec.byLen.fill(NaN); rec.lastL = null; }
      if (rec.freqKey !== fk) { rec.freqKey = fk; rec.byFreq.fill(NaN); rec.lastF = null; }
      if (closed()) {   // (the lengths passed over as well, when dragged quickly)
        const now = Math.round(v.plen * 10), from = rec.lastL ?? now;
        for (let mm = Math.min(from, now); mm <= Math.max(from, now); mm++) rec.byLen[mm] = levelOf(gainOf(v.pfreq, mm / 1000));
        rec.lastL = now;
      }
      const fi = Math.round((v.pfreq - 100) / 5), f0 = rec.lastF ?? fi;
      for (let i = Math.min(f0, fi); i <= Math.max(f0, fi); i++) rec.byFreq[i] = levelOf(gainOf(100 + 5 * i, lenNow()));
      rec.lastF = fi;
    }
    function paintRecord(gr, w, h, size, data, x0, x1, xTicks, xName, at, title) {
      const left = size * 3.0, right = w - size * 1.0, top = size * 2.6, bottom = h - size * 3.3;
      const px = (x) => left + (x - x0) / (x1 - x0) * (right - left), py = (y) => bottom - y * (bottom - top);
      readAxes(gr, { left, right, top, bottom, x0, x1, y0: 0, y1: 1, px, py, xName, xTicks: [...xTicks, x1], fx: comma });   // (read by pressing: across only — the loudness has no scale)
      gr.strokeStyle = 'rgba(243, 238, 223, 0.25)'; gr.lineWidth = 1; gr.fillStyle = INK;
      for (const y of [0, 0.5, 1]) { gr.beginPath(); gr.moveTo(left, py(y)); gr.lineTo(right, py(y)); gr.stroke(); }
      gr.textAlign = 'right'; gr.fillText('큼', left - size * 0.3, py(1) + size * 0.3); gr.fillText('작음', left - size * 0.3, py(0) + size * 0.3);
      gr.textAlign = 'center'; for (const x of xTicks) gr.fillText(comma(x), px(x), bottom + size * 1.3);
      gr.textAlign = 'right'; gr.fillText(xName, right, bottom + size * 2.6);
      gr.textAlign = 'left'; gr.fillText(title, 0, size * 0.6);
      let piece = [];   // (a stretch not yet passed over is left empty)
      for (const p of [...data, [NaN, NaN]]) { if (Number.isNaN(p[1])) { if (piece.length > 1) line(gr, piece, px, py, GOLD, 2); else if (piece.length === 1) dot(gr, px(piece[0][0]), py(piece[0][1]), 2, GOLD); piece = []; } else piece.push(p); }
      if (at) { gr.strokeStyle = INK; gr.setLineDash([4, 4]); gr.beginPath(); gr.moveTo(px(at), top); gr.lineTo(px(at), bottom); gr.stroke(); gr.setLineDash([]); }
    }
    const runs = (arr, toX) => { const out = []; arr.forEach((y, i) => { out.push([toX(i), Number.isNaN(y) ? NaN : y]); }); return out; };
    ctx.pictures.byLen = {
      key: () => `${vals().plen}:${vals().pfreq}:${rec.lenKey}`,
      paint(gr, w, h, size) {
        const pts = runs(rec.byLen, (mm) => mm / 10).filter(([x]) => x >= PLMIN * 100);
        paintRecord(gr, w, h, size, pts, 0, 90, [0, 15, 30, 45, 60, 75, 90], '입구에서 마개까지 (cm)', vals().plen, `소리 크기 · 진동수 ${comma(vals().pfreq)} Hz (마개가 지나간 곳)`);
      },
    };
    ctx.pictures.byFreq = {
      key: () => `${vals().plen}:${vals().pfreq}:${rec.freqKey}`,
      paint(gr, w, h, size) {
        const pts = runs(rec.byFreq, (i) => 100 + 5 * i);
        paintRecord(gr, w, h, size, pts, 100, 1000, [100, 300, 500, 700, 900], '진동수 (Hz)', vals().pfreq, `소리 크기 · ${closed() ? `한쪽 막힌 관 ${fix(lenNow() * 100, 1)} cm` : '양쪽 열린 관 50 cm'} (지나간 진동수)`);
      },
    };
    // a place where it is loud, put into the row of its frequency: the first, second or third from the mouth
    function logRow3() {
      const v = vals(), l = lenNow(), g = gainOf(v.pfreq, l), at = new T.Vector3(X3(0) + 1.5, TY + 2.9, 0);
      if (Math.abs(loud.now - g) > 0.15 * g) { say('재생해 소리를 낸 뒤에 기록합니다', at, 1.8); return; }
      if (g < 0.7 * cOf(v.pfreq, l).peak) { say('소리가 더 큰 곳을 찾아 기록합니다', at, 1.8); return; }
      const k = (Math.round(4 * (l + EC) * v.pfreq / SOUND) - 1) / 2;
      if (k > 2) { say('세 번째 큰 소리까지만 기록합니다', at, 1.8); return; }
      // (loud at the tube's far end, but the loudest place is beyond it: the place would be read wrong)
      if ((2 * k + 1) * SOUND / v.pfreq / 4 - EC > PLMAX) { say('소리가 가장 큰 곳은 마개를<br>더 빼야 하는 곳이라 기록하지 않습니다', at, 2.4); return; }
      const rows = ctx.tables.log3.rows, old = rows.findIndex((row) => row.f === v.pfreq), at3 = old < 0 ? [null, null, null] : rows.splice(old, 1)[0].at;
      at3[k] = l;
      const far = 5 * SOUND / v.pfreq / 4 - EC > PLMAX;   // (the third place is out of the tube)
      const [a, b] = far ? [at3[0], at3[1]] : [at3[1], at3[2]], lam = a !== null && b !== null ? 2 * (b - a) : null;
      const row = [comma(v.pfreq), ...at3.map((x) => (x === null ? '—' : fix(x * 100, 1))), lam === null ? '—' : fix(lam, 3), lam === null ? '—' : fix(lam * v.pfreq, 0), at3[0] === null ? '—' : fix(4 * v.pfreq * at3[0], 0)];
      row.f = v.pfreq; row.at = at3; ctx.tables.log3.add(row);
    }
    // the pressure's change along the tube: a quarter of a wavelength from the displacement (its nodes are the other's antinodes)
    const pressOf = (x, f, l, shut) => { const k = TAU * f / SOUND; return shut ? Math.cos(k * (l - x)) : Math.sin(k * (l + EC - x)); };
    let cardKey = '';
    function paintCard(v) {
      const press = ctx.advanced && v.press, ends = ctx.advanced && v.ends;
      const nn = resonance3(), big = tall() ? 1.5 : 1, key = `${press}:${ends}:${big}:${v.pipe}:${v.pfreq}:${lenNow()}:${Math.round(ampScale() * 200)}:${nn}`; if (key === cardKey) return; cardKey = key;
      const g = cardCv.getContext('2d'), l = lenNow(), f = v.pfreq, shut = closed(), sc = ampScale();
      const W = CARD.x1 - CARD.x0, X = (m) => (X3(m) - CARD.x0) / W * CW, mid = CH * 0.52, A = CH * 0.36 * Math.min(1, sc);
      g.clearRect(0, 0, CW, CH);
      g.fillStyle = 'rgba(253, 250, 242, 0.9)'; g.fillRect(0, 0, Math.max(X(l + EC) + 40 * big, 760 * big), CH);   // (a card as long as the air column; its writing larger on an upright phone, where it is seen aslant)
      g.strokeStyle = 'rgba(60, 60, 70, 0.35)'; g.lineWidth = 2; g.setLineDash([10, 10]);
      g.beginPath(); g.moveTo(X(-0.02), mid); g.lineTo(X(l) + 4, mid); g.stroke();
      for (const m of [0, l]) { g.beginPath(); g.moveTo(X(m), 20); g.lineTo(X(m), CH - 20); g.stroke(); }
      g.setLineDash([]);
      const from = -EC, to = shut ? l : l + EC, N = 400;
      for (const [shape, color, dash] of [...(press ? [[pressOf, '#7a4fb0', [16, 9]]] : []), [shapeOf, '#c8392f', []]]) {
        g.strokeStyle = color; g.lineWidth = 5; g.setLineDash(dash);
        for (const sgn of [1, -1]) {
          g.beginPath(); for (let i = 0; i <= N; i++) { const x = from + (to - from) * i / N, y = mid - sgn * shape(x, f, l, shut) * A; if (i) g.lineTo(X(x), y); else g.moveTo(X(x), y); }
          g.stroke();
        }
      }
      if (ends) {   // (where the open ends' antinodes really are)
        g.strokeStyle = '#2e8b57'; g.lineWidth = 4; g.setLineDash([6, 6]);
        for (const m of shut ? [-EC] : [-EC, l + EC]) { g.beginPath(); g.moveTo(X(m), 20); g.lineTo(X(m), CH - 20); g.stroke(); }
      }
      g.setLineDash([]);
      g.fillStyle = '#2f3446'; g.font = `600 ${34 * big}px "Noto Serif KR", serif`; g.textAlign = 'left';
      let at = 20;
      for (const [text, color] of press ? [['움직이는 폭 (변위)', '#c8392f'], ['압력 변화의 폭', '#7a4fb0']] : [['공기가 관을 따라 앞뒤로 움직이는 폭 (변위)', '#2f3446']]) { g.fillStyle = color; g.fillText(text, at, 40 * big); at += g.measureText(text).width + 36; }
      g.fillStyle = '#2f3446';
      g.textAlign = 'center'; g.font = `${30 * big}px "Noto Serif KR", serif`;
      g.fillText('입구', X(0), CH - 8); g.fillText(shut ? '마개' : '끝', X(l), CH - 8);
      if (nn) {   // (at resonance: the nodes and antinodes, as scene 1's marks)
        const half = SOUND / f / 2, end = shut ? l : l + EC, tol = 0.002;
        g.font = `600 ${28 * big}px "Noto Serif KR", serif`;
        for (let j = 0; ; j++) {
          const node = shut ? end - j * half : end - (j + 0.5) * half, anti = shut ? end - (j + 0.5) * half : end - j * half;
          if (node < -EC - tol && anti < -EC - tol) break;
          for (const [x, word, color] of [[node, '마디', '#2f62b8'], [anti, '배', '#c8392f']]) {
            if (x < -EC - tol) continue;
            g.fillStyle = color; g.beginPath(); g.arc(X(x), mid, 9, 0, TAU); g.fill();
            g.strokeStyle = 'rgba(253, 250, 242, 0.95)'; g.lineWidth = 8; g.strokeText(word, X(x), mid - 18); g.fillText(word, X(x), mid - 18);
          }
        }
      }
      cardTex.needsUpdate = true;
    }
    function draw3(v) {
      const shut = closed(), l = lenNow(), f = v.pfreq, tau = run.t / SLOW;
      bigG.visible = shut; shortG.visible = !shut;
      plugG.position.x = X3(l);
      // the layers: equally spaced in the air column, each moved by its displacement now
      const sc = ampScale(), w = Math.cos(TAU * f * tau);
      let k = 0;
      if (v.air) for (let x = LAYER / 2; x < l && k < MOSTL; x += LAYER) { m4.makeTranslation(X3(x) + SHOW * sc * shapeOf(x, f, l, shut) * w, TY, 0); layers.setMatrixAt(k++, m4); }
      layers.count = k; layers.instanceMatrix.needsUpdate = true;
      card.visible = !!v.curve; if (v.curve) paintCard(v);
      const lev = loud.now > 0 ? levelOf(loud.now) : 0, nn = resonance3();
      bar3.scale.y = Math.max(0.02, lev * 1.8); bar3.position.y = 0.25 + bar3.scale.y / 2;
      gen3.userData.write('신호 발생기', `${comma(f)} Hz`);
      const near = tall();   // (seen along the tube from the speaker's end: the names on this side of it)
      name(L.spk, true, near ? new T.Vector3(X3(0) - 0.6, 0, 1.0) : new T.Vector3(X3(0) - 0.6, TY + 0.6, 0), '스피커');
      name(L.gen3, true, new T.Vector3(GX, 1.9, -3.25), `신호 발생기${hint('손잡이를 끌어 돌리기')}`);
      name(L.plug, shut, new T.Vector3(X3(l) + 0.3, near ? 0 : TY - 0.45, near ? 1.6 : 0.3), `마개${hint('작은 관을 끌어 옮기기')}`);
      name(L.meter, true, new T.Vector3(-9.75, 2.4, -1.0), '소리 크기');
      if (!v.numbers) return;
      const out = [];
      out.push(`소리의 진동수 ${it('f')} ${comma(f)} Hz`);
      out.push(shut ? `입구에서 마개까지 ${it('l')} ${fix(l * 100, 1)} cm (한쪽 막힌 관)` : `관의 길이 ${it('l')} ${fix(l * 100, 1)} cm (양쪽 열린 관)`);
      if (nn) out.push(`공명: ${nn === 1 ? '기본 진동' : `${nn}배 진동`} · 입구 바로 밖이 배`);
      if (ctx.advanced && v.ends && v.curve) out.push(`열린 끝의 배 (초록 점선): 관 밖 ${it('e')} = ${fix(EC * 100, 1)} cm`);
      if (ctx.advanced && nn) {
        const num = `${nn === 1 ? '' : nn}${it('v')}`, e2 = shut ? `4(${it('l')} + ${it('e')})` : `2(${it('l')} + 2${it('e')})`;
        out.push(`고유 진동수 ${it('f')}<sub>${nn}</sub> = ${num}/${e2} = ${comma(nn * SOUND / (shut ? 4 * (l + EC) : 2 * (l + 2 * EC)))} Hz`);
      }
      L.list.l.write(out.join('<br>'));
    }

    // ==================================================================================================================
    // Scene 4: the Chladni plate
    // ==================================================================================================================
    const g4 = new T.Group(); world.add(g4);
    const GN = 81, half4 = SIDE * U4 / 2, G4X = 5.9, G4Z = -1.9;
    add(g4, cyl(0.75, 0.85, 0.7, 28), M.gen, 0, 0.35, 0); add(g4, cyl(0.5, 0.5, 0.06, 24), M.dark, 0, 0.73, 0);
    const stem = add(g4, cyl(0.07, 0.07, PY - 0.72, 12), M.steel, 0, (PY + 0.72) / 2, 0);
    const bolt = add(g4, cyl(0.13, 0.13, 0.09, 6), M.brass, 0, PY + 0.06, 0);
    const gen4 = screenBox(g4, 1.4, 0.6, G4X, 0.6, G4Z + 0.6);
    add(g4, box(1.8, 1.2, 1.0), M.gen, G4X, 0.6, G4Z);
    const knob4 = genKnob(g4, G4X + 0.55, 1.2, G4Z);
    add(g4, new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(G4X - 0.8, 0.05, G4Z + 0.4), new T.Vector3(3.2, 0.05, 1.2), new T.Vector3(0.8, 0.05, 0.1)), 20, 0.04, 6), M.cable, 0, 0, 0);
    // the plate: a sheet of GN × GN points (moved when its vibration is shown) and its edge
    const at4 = (i) => (i / (GN - 1) * 2 - 1) * half4;
    const sheetGeo = new T.PlaneGeometry(half4 * 2, half4 * 2, GN - 1, GN - 1).rotateX(-Math.PI / 2);   // (point j·GN + i at x = at4(i), z = at4(j))
    add(g4, sheetGeo, new T.MeshStandardMaterial({ color: 0x515b6c, roughness: 0.5, metalness: 0.35, side: T.DoubleSide }), 0, PY, 0);
    const rimAt = []; for (let i = 0; i < GN - 1; i++) rimAt.push([i, 0]); for (let j = 0; j < GN - 1; j++) rimAt.push([GN - 1, j]);
    for (let i = GN - 1; i > 0; i--) rimAt.push([i, GN - 1]); for (let j = GN - 1; j >= 0; j--) rimAt.push([0, j]);
    const rimGeo = new T.BufferGeometry(), rimPos = new Float32Array(rimAt.length * 6), rimIdx = [];
    rimAt.forEach(([i, j], k) => { for (const b of [0, 1]) { rimPos[(k * 2 + b) * 3] = at4(i); rimPos[(k * 2 + b) * 3 + 2] = at4(j); } if (k) rimIdx.push(k * 2 - 2, k * 2, k * 2 - 1, k * 2, k * 2 + 1, k * 2 - 1); });
    rimGeo.setAttribute('position', new T.BufferAttribute(rimPos, 3)); rimGeo.setIndex(rimIdx);
    add(g4, rimGeo, new T.MeshBasicMaterial({ color: 0x9aa3b4, side: T.DoubleSide }), 0, PY, 0, false, false).frustumCulled = false;
    // the natural shapes at those points (worked out when the scene is first opened)
    let shapes = null;
    function shapes4() {
      if (shapes) return shapes;
      const P = Array.from({ length: GN }, (_, i) => {   // (Legendre polynomials times √((2n + 1)/2))
        const z = i / (GN - 1) * 2 - 1, p = [1, z]; for (let k = 1; k < SIZE - 1; k++) p.push(((2 * k + 1) * z * p[k] - k * p[k - 1]) / (k + 1));
        return p.map((y, k) => y * Math.sqrt((2 * k + 1) / 2));
      });
      shapes = SHAPES.map(([lam, c]) => {
        const w = new Float32Array(GN * GN);
        for (let j = 0; j < GN; j++) {
          const row = new Float64Array(SIZE); let q = 0;
          for (let a = 0; a < SIZE; a += 2) for (let b = a; b < SIZE; b += 2) { row[a] += c[q] * P[j][b]; row[b] += c[q] * P[j][a]; q++; }
          for (let i = 0; i < GN; i++) { let sum = 0; for (let a = 0; a < SIZE; a += 2) sum += row[a] * P[i][a]; w[j * GN + i] = sum; }
        }
        return { f: lam * HZ, mid: w[(GN * GN - 1) / 2], w };
      });
      return shapes;
    }
    // the plate's acceleration at f (in g): Σ φₙ(middle)φₙ(x) f²/(fₙ² − f² + iηfₙf), the first the whole plate up and down.
    // amp: its size at each point; top: what it is at the moment it is largest (its zero lines are the nodal lines), side: a
    // quarter of a period later (small near a resonance)
    const plate = { f: 0, amp: new Float32Array(GN * GN), top: new Float32Array(GN * GN), side: new Float32Array(GN * GN), most: 0, mean: 0, on: 0, stands: false };
    function answer(f, whole = true) {   // (the parts in step and a quarter behind, for each shape)
      const part = shapes4().map(({ f: fn, mid }) => { if (!fn) return [-mid, 0]; const a = fn * fn - f * f, b = LOSS * fn * f, d = a * a + b * b; return [mid * f * f * a / d, -mid * f * f * b / d]; });
      if (!whole) {   // (only the corners, the middle and a net of points between: enough for the graph)
        let most = 0;
        for (let j = 0; j < GN; j += 4) for (let i = 0; i <= j; i += 4) { let x = 0, y = 0; part.forEach(([p, q], n) => { const w = shapes[n].w[j * GN + i]; x += p * w; y += q * w; }); most = Math.max(most, Math.hypot(x, y)); }
        return most * push(f);
      }
      return part;
    }
    function field4(f) {
      if (plate.f === f) return; plate.f = f;
      const part = answer(f), force = push(f), { amp, top, side } = plate; let best = 0, sum = 0, late = 0; plate.most = 0;
      top.fill(0); side.fill(0);
      part.forEach(([p, q], n) => { const { w } = shapes[n]; for (let k = 0; k < w.length; k++) { top[k] += force * p * w[k]; side[k] += force * q * w[k]; } });
      for (let k = 0; k < amp.length; k++) { amp[k] = Math.hypot(top[k], side[k]); sum += amp[k] ** 2; if (amp[k] > plate.most) { plate.most = amp[k]; best = k; } }
      plate.mean = Math.sqrt(sum / amp.length);
      const c = top[best] / plate.most, d = side[best] / plate.most;   // (counted from the moment it is largest)
      for (let k = 0; k < amp.length; k++) { const a = top[k], b = side[k]; top[k] = a * c + b * d; side[k] = b * c - a * d; late += side[k] ** 2; }
      plate.stands = late < 0.12 * sum;   // (between two close resonances parts of the plate lag behind others: no line of it stays still)
      drawLines();
    }
    const valueAt = (arr, x, z) => {   // (x, z from 0 to 1)
      const a = Math.min(GN - 1.001, Math.max(0, x * (GN - 1))), b = Math.min(GN - 1.001, Math.max(0, z * (GN - 1))), i = a | 0, j = b | 0, p = a - i, q = b - j, k = j * GN + i;
      return (arr[k] * (1 - p) + arr[k + 1] * p) * (1 - q) + (arr[k + GN] * (1 - p) + arr[k + GN + 1] * p) * q;
    };
    // the natural frequency the generator is at (within about half the resonance's width, or the generator's step), or 0
    const near4 = (f) => { const at = shapes4().find((one) => one.f && Math.abs(f - one.f) <= Math.max(CFD / 2, LOSS * 0.55 * one.f)); return at ? at.f : 0; };
    // the nodal lines, as flat ribbons a little above the sand (the squares of points crossed where `top` changes sign)
    const ribbonGeo = new T.BufferGeometry(), MOSTS = 6000, ribbonPos = new Float32Array(MOSTS * 18);
    ribbonGeo.setAttribute('position', new T.BufferAttribute(ribbonPos, 3));
    const ribbons = add(g4, ribbonGeo, new T.MeshBasicMaterial({ color: 0x6fb0ff, side: T.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false }), 0, PY + 0.09, 0, false, false);
    ribbons.frustumCulled = false; ribbons.renderOrder = 6;
    function drawLines() {
      const w = plate.top; let n = 0;
      for (let j = 0; j < GN - 1; j++) for (let i = 0; i < GN - 1; i++) {
        const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], y = c.map(([a, b]) => w[b * GN + a]), cut = [];
        for (let e = 0; e < 4; e++) { const u = y[e], v = y[(e + 1) % 4]; if ((u < 0) !== (v < 0)) { const t = u / (u - v), [a, b] = c[e], [p, q] = c[(e + 1) % 4]; cut.push([at4(a + (p - a) * t), at4(b + (q - b) * t)]); } }
        if (cut.length === 4 && (y[0] + y[1] + y[2] + y[3] < 0) !== (y[0] < 0)) cut.push(cut.shift());   // (a crossing of two lines: the pairs by the middle's sign)
        for (let k = 0; k + 1 < cut.length && n < MOSTS; k += 2) {
          const [[x0, z0], [x1, z1]] = [cut[k], cut[k + 1]], d = Math.hypot(x1 - x0, z1 - z0) || 1, ox = -(z1 - z0) / d * 0.025, oz = (x1 - x0) / d * 0.025;
          ribbonPos.set([x0 - ox, 0, z0 - oz, x1 - ox, 0, z1 - oz, x1 + ox, 0, z1 + oz, x0 - ox, 0, z0 - oz, x1 + ox, 0, z1 + oz, x0 + ox, 0, z0 + oz], n * 18); n++;
        }
      }
      ribbonGeo.setDrawRange(0, n * 6); ribbonGeo.attributes.position.needsUpdate = true;
    }
    // the sand: each grain at rest, or in a hop from (x0, z0) to (x1, z1) (0..1 across the plate)
    const sand = { x0: new Float32Array(GRAINS), z0: new Float32Array(GRAINS), x1: new Float32Array(GRAINS), z1: new Float32Array(GRAINS), part: new Float32Array(GRAINS), time: new Float32Array(GRAINS), high: new Float32Array(GRAINS), lie: new Float32Array(GRAINS) };
    const grains = new T.InstancedMesh(new T.OctahedronGeometry(0.038), mat(0xecd39a), GRAINS); grains.frustumCulled = false; g4.add(grains);
    function scatter() { for (let k = 0; k < GRAINS; k++) { sand.x0[k] = sand.x1[k] = Math.random(); sand.z0[k] = sand.z1[k] = Math.random(); sand.time[k] = 0; sand.lie[k] = 0.02 + 0.04 * Math.random(); } moved = true; }
    const inside = (x) => { const y = Math.abs(x); return y > 1 ? 2 - y : y; };   // (no grain falls off: turned back at the edge)
    function advance4(dt) {
      plate.on += (1 - plate.on) * (1 - Math.exp(-dt / 0.06));
      const { x0, z0, x1, z1, part, time, high } = sand, { amp, on } = plate, longest = HOP / SIDE * Math.min(1, Math.sqrt(400 / plate.f));   // (thrown up slower at a higher frequency, for the same acceleration)
      const pushed = 4 * dt * Math.max(0, Math.min(1, (plate.most - 1) / 7)) ** 2;   // (the fewer grains fly, the seldomer they push the others)
      for (let k = 0; k < GRAINS; k++) {
        if (time[k] > 0) { part[k] += dt / time[k]; if (part[k] < 1) continue; x0[k] = x1[k]; z0[k] = z1[k]; time[k] = 0; }
        const over = valueAt(amp, x0[k], z0[k]) * on - 1;
        if (over <= 0) { if (Math.random() < pushed) roll(k); continue; }   // (held to the plate where it shakes with less than g)
        const go = longest * (0.04 + 0.96 * Math.min(1, 3 * over / plate.most)) * (0.3 + 0.7 * Math.random()), q = TAU * Math.random();
        x1[k] = inside(x0[k] + go * Math.cos(q)); z1[k] = inside(z0[k] + go * Math.sin(q));
        part[k] = 0; time[k] = 0.06 + 0.06 * Math.random(); high[k] = (0.05 + 0.25 * Math.min(1, over / 10)) * Math.random();
      }
    }
    // a grain beside a nodal line, where it is not thrown up, is pushed on toward the line by those landing after it (else the
    // sand would stop at both edges of the still strip and draw each line double)
    function roll(k) {
      const x = sand.x0[k], z = sand.z0[k], e = 1 / (GN - 1), { top } = plate, w = valueAt(top, x, z);
      const gx = (valueAt(top, x + e, z) - valueAt(top, x - e, z)) / (2 * e), gz = (valueAt(top, x, z + e) - valueAt(top, x, z - e)) / (2 * e), g2 = gx * gx + gz * gz;
      const far = Math.abs(w) / Math.sqrt(g2 + 1e-9) * SIDE; if (far > 0.012 || far < 0.0015 + 0.04 * (sand.lie[k] - 0.02)) return;   // (m; each stops a little before the line)
      const part = 0.3 + 0.4 * Math.random();
      sand.x1[k] = inside(x - part * w * gx / g2); sand.z1[k] = inside(z - part * w * gz / g2); sand.part[k] = 0; sand.time[k] = 0.15; sand.high[k] = 0;
    }
    function note4() {
      const i = Math.round((vals().cfreq - CF0) / CFD), from = rec.lastP ?? i;
      for (let k = Math.min(i, from); k <= Math.max(i, from); k++) if (Number.isNaN(rec.plate[k])) rec.plate[k] = Math.max(0, Math.min(1, (20 * Math.log10(answer(CF0 + CFD * k, false)) + 16) / 52));   // (dB: from −16 to +36 over g)
      rec.lastP = i;
    }
    ctx.pictures.byPlate = {
      key: () => `${vals().cfreq}:${rec.lastP}`,
      paint(gr, w, h, size) { paintRecord(gr, w, h, size, runs(rec.plate, (i) => CF0 + CFD * i), 0, CF1 * 1.08, [0, 500, 1000, 1500, 2000], '진동수 (Hz)', vals().cfreq, '판이 떨리는 세기 (지나간 진동수)'); },
    };
    function draw4(v) {
      const f = v.cfreq; field4(f); note4();
      const phase = TAU * 0.7 * run.t, big = v.shake ? 0.5 * plate.on / (plate.most + 6) : 0, c = big * Math.cos(phase), d = big * Math.sin(phase);   // (slow; the larger the shaking the wider, but never out of hand)
      const pos = sheetGeo.attributes.position, { top, side } = plate, up = (k) => c * top[k] + d * side[k];
      if (big || plate.bent) {
        for (let k = 0; k < GN * GN; k++) pos.array[k * 3 + 1] = up(k);
        pos.needsUpdate = true; sheetGeo.computeVertexNormals();
      }
      if (big || plate.bent !== false) {
        rimAt.forEach(([i, j], k) => { const y = up(j * GN + i); rimPos[k * 6 + 1] = y; rimPos[k * 6 + 4] = y - 0.05; });
        rimGeo.attributes.position.needsUpdate = true;
      }
      plate.bent = big > 0;
      const mid = up((GN * GN - 1) / 2); bolt.position.y = PY + 0.06 + mid; stem.position.y = (PY + 0.72) / 2 + mid;
      const arr = grains.instanceMatrix.array, { x0, z0, x1, z1, part, time, high, lie } = sand;
      for (let k = 0; k < GRAINS; k++) {
        const q = time[k] > 0 ? Math.min(1, part[k]) : 0, x = x0[k] + (x1[k] - x0[k]) * q, z = z0[k] + (z1[k] - z0[k]) * q, o = k * 16;
        arr[o] = arr[o + 5] = arr[o + 10] = arr[o + 15] = 1;
        arr[o + 12] = (x * 2 - 1) * half4; arr[o + 14] = (z * 2 - 1) * half4;
        arr[o + 13] = PY + lie[k] + 4 * high[k] * q * (1 - q) + (big ? c * valueAt(top, x, z) + d * valueAt(side, x, z) : 0);
      }
      grains.instanceMatrix.needsUpdate = true;
      const own = near4(f); ribbons.visible = !!(v.lines && plate.stands);
      gen4.userData.write('신호 발생기', `${comma(f)} Hz`);
      name(L.gen4, true, new T.Vector3(G4X, 1.9, G4Z), `신호 발생기${hint('손잡이를 끌어 돌리기')}`);
      name(L.plate, true, new T.Vector3(-half4, PY + 0.2, -half4), '강철판과 모래');
      name(L.drv4, !tall(), new T.Vector3(0, 0.1, half4 + 0.3), '진동 발생기 (판 아래 가운데)');
      if (!v.numbers) return;
      const out = [`진동수 ${it('f')} ${comma(f)} Hz`];
      if (!plate.on) { out.push('재생하면 판이 떨리기 시작합니다'); L.list.l.write(out.join('<br>')); return; }
      out.push(`판의 가속도 (가장 센 곳): 중력 가속도의 ${plate.most < 9.95 ? fix(plate.most, 1) : fix(plate.most, 0)}배`);
      if (own) out.push(`공명: 판의 고유 진동수 약 ${comma(own)} Hz`); else if (plate.most < 1) out.push('어디에서도 모래가 튀어 오르지 않습니다');
      L.list.l.write(out.join('<br>'));
    }

    // ==================================================================================================================
    // handling
    // ==================================================================================================================
    const pluckPlane = new T.Plane(new T.Vector3(0, 0, 1), 0), hitPt = new T.Vector3();
    const KNOBS = { knob1: { id: 'freq', at: knob1.g.position, min: 0.5, max: 6, step: 0.05 }, knob3: { id: 'pfreq', at: knob3.g.position, min: 100, max: 1000, step: 5 }, knob4: { id: 'cfreq', at: knob4.g.position, min: CF0, max: CF1, step: CFD } };
    let grab = null;
    function snapLen(l) {   // (a bridge near a mark of the scale stops on it)
      for (const [, f] of NOTES) { const m = lenOf(f); if (Math.abs(l - m) < 0.003) return Math.round(m * 1000) / 1000; }
      return l;
    }
    view.setTool({
      pick(r) {
        const v = vals();
        if (isCord(v)) { const found = hitOf(r, [clampGrip, knob1.grip]); return found ? { kind: found.object === clampGrip ? 'clamp' : 'knob1' } : null; }
        if (isString(v)) { const found = hitOf(r, [bridgeGrip, stringGrip]); return found ? { kind: found.object === bridgeGrip ? 'bridge' : 'string' } : null; }
        if (isPlate(v)) return hitOf(r, [knob4.grip]) ? { kind: 'knob4' } : null;
        const list = [knob3.grip]; if (closed()) list.push(plugGrip);
        const found = hitOf(r, list); return found ? { kind: found.object === plugGrip ? 'plug' : 'knob3' } : null;
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) {
        const lock = (id, where) => { if (!ctx.locked.has(id)) return false; grab = { blocked: true }; say('잠금', where); return true; };
        if (grip.kind === 'clamp') {
          if (lock('len', new T.Vector3(clampG.position.x, Y1 + 1.2, 0))) return true;
          const s0 = along(r, new T.Vector3(0, Y1, 0), RIGHT); grab = { kind: 'clamp', s0, l0: vals().len, blocked: s0 === null };
          if (s0 === null) say('이 시점에서는 옮길 수 없습니다', new T.Vector3(clampG.position.x, Y1 + 1.2, 0), 1.8);
          return true;
        }
        if (KNOBS[grip.kind]) {
          const { id, at } = KNOBS[grip.kind];
          if (lock(id, at.clone().setY(2.0))) return true;
          const s0 = along(r, at.clone().setY(1.5), RIGHT); grab = { kind: 'knob', id, at, of: KNOBS[grip.kind], s0, v0: vals()[id], blocked: s0 === null }; return true;
        }
        if (grip.kind === 'bridge') {
          if (lock('slen', new T.Vector3(XB(), SY + 0.95, 0))) return true;
          const s0 = along(r, new T.Vector3(0, SY, 0), RIGHT); grab = { kind: 'bridge', s0, l0: lOf(), blocked: s0 === null };
          if (s0 === null) say('이 시점에서는 옮길 수 없습니다', new T.Vector3(XB(), SY + 0.95, 0), 1.8);
          return true;
        }
        if (grip.kind === 'string') {
          if (!r.intersectPlane(pluckPlane, hitPt)) { grab = { blocked: true }; return true; }
          if (fromTop()) { grab = { blocked: true }; say('이 시점에서는 줄을 당길 수 없습니다', new T.Vector3(XB() + lOf() * U2 / 2, SY + 0.6, 0), 1.8); return true; }
          ctx.setPlaying(false); grab = { kind: 'string' }; pluck.on = false; pluck.held = true; pluck.h = 0; pluck.p = lOf() / 2; this.move(r); return true;
        }
        if (grip.kind === 'plug') {
          if (lock('plen', new T.Vector3(X3(lenNow()), TY + 0.8, 0))) return true;
          const s0 = along(r, new T.Vector3(0, TY, 0), RIGHT); grab = { kind: 'plug', s0, l0: lenNow(), blocked: s0 === null };
          if (s0 === null) say('이 시점에서는 옮길 수 없습니다', new T.Vector3(X3(lenNow()), TY + 0.8, 0), 1.8);
          return true;
        }
        return false;
      },
      move(r) {
        if (!grab || grab.blocked) return;
        if (grab.kind === 'clamp') {
          const s = along(r, new T.Vector3(0, Y1, 0), RIGHT); if (s === null) return;
          const len = Math.max(0.6, Math.min(1.6, Math.round((grab.l0 + (s - grab.s0) / U1) * 20) / 20));
          if (len !== vals().len) set('len', len), resize1();
          say(`${it('l')} ${fix(len, 2)} m`, new T.Vector3(clampG.position.x, Y1 + 1.4, 0), 1.2);
          moved = true; return;
        }
        if (grab.kind === 'knob') {
          const s = along(r, grab.at.clone().setY(1.5), RIGHT); if (s === null) return;
          const steps = Math.round((s - grab.s0) / 0.12);
          const { min, max, step } = grab.of, value = Math.max(min, Math.min(max, Math.round((grab.v0 + step * steps) * 20) / 20));
          if (value !== vals()[grab.id]) { set(grab.id, value); if (grab.id === 'freq') cord.since = cord.t; }
          say(grab.id === 'freq' ? `${fix(value, 2)} Hz` : `${comma(value)} Hz`, grab.at.clone().setY(2.2), 1.2);
          moved = true; return;
        }
        if (grab.kind === 'bridge') {
          const s = along(r, new T.Vector3(0, SY, 0), RIGHT); if (s === null) return;
          const l = snapLen(Math.max(0.3, Math.min(0.6, Math.round((grab.l0 - (s - grab.s0) / U2) * 1000) / 1000)));
          if (Math.abs(l * 100 - vals().slen) > 1e-6) { set('slen', Math.round(l * 1000) / 10); mute(); }
          const nn = noteOf(f1Of());
          say(`${fix(l * 100, 1)} cm${nn ? ` · ${nn}` : ''}`, new T.Vector3(XB(), SY + 1.25, 0), 1.2);
          moved = true; return;
        }
        if (grab.kind === 'string') {
          if (!r.intersectPlane(pluckPlane, hitPt)) return;
          const l = lOf(); let s = Math.max(0.05 * l, Math.min(0.95 * l, (hitPt.x - XB()) / U2)); const mid = Math.abs(s - l / 2) < 0.01, h = Math.max(-PULL, Math.min(PULL, (hitPt.y - SY) / U2 / DISP));
          if (mid) s = l / 2;   // (near the middle: the middle itself, where the even standing waves are missing)
          // (advanced: a third and a quarter of the string as well, where every third and every fourth one is missing)
          const part = mid || !ctx.advanced ? null : [[1, 3], [2, 3], [1, 4], [3, 4]].find(([a, b]) => Math.abs(s - a / b * l) < 0.007);
          if (part) s = part[0] / part[1] * l;
          pluck.p = mid || part ? s : Math.round(s * 1000) / 1000; pluck.h = h; coefficients(l, pluck.p, h);
          say(`${mid ? '줄의 가운데' : part ? `줄의 ${part[0]}/${part[1]}` : `받침에서 ${fix(pluck.p * 100, 1)} cm`} · 당긴 폭 ${fix(Math.abs(h) * 1000, 1)} mm`, new T.Vector3(XB() + pluck.p * U2, SY + Math.max(0, h) * U2 * DISP + 0.6, 0), 1.2);
          moved = true; return;
        }
        if (grab.kind === 'plug') {
          const s = along(r, new T.Vector3(0, TY, 0), RIGHT); if (s === null) return;
          const l = Math.max(PLMIN, Math.min(PLMAX, Math.round((grab.l0 + (s - grab.s0) / U3) * 1000) / 1000));
          if (Math.abs(l * 100 - vals().plen) > 1e-6) set('plen', Math.round(l * 1000) / 10);
          say(`${it('l')} ${fix(l * 100, 1)} cm`, new T.Vector3(X3(l), TY + 1.0, 0), 1.2);
          moved = true;
        }
      },
      end() {
        const held = grab; grab = null; moved = true;
        if (!held || held.blocked) return;
        if (held.kind === 'string') {
          pluck.held = false;
          if (Math.abs(pluck.h) < 0.0005) { pluck.on = false; return; }   // (barely pulled: the string just stopped)
          release(); ctx.setPlaying(true);
        }
      },
    });

    // ==================================================================================================================
    // framing, the frame's events
    // ==================================================================================================================
    function frame() {
      const v = vals();
      if (isCord(v)) view.look(tall() ? { target: [0, 1.6, 0], r: 34, theta: -0.75, phi: 1.2 } : { target: [-0.5, 1.5, 0.6], r: Math.max(16, 9.6 / S.across()), theta: 0, phi: 1.32 });
      else if (isString(v)) view.look(tall() ? { target: [-1.0, 1.4, 0], r: 19, theta: -1.15, phi: 1.12 } : { target: [0, 2.0, 0.4], r: Math.max(13, 8.6 / S.across()), theta: 0, phi: 1.2 });
      else if (isPlate(v)) view.look(tall() ? { target: [0.1, 0, 2.7], r: 24, theta: -0.45, phi: 0.8 } : { target: [-1.7, 0.4, 0.3], r: Math.max(14.5, 9 / S.across()), theta: 0, phi: 0.8 });
      else view.look(tall() ? { target: [-5.6, 1.0, 0], r: 17.5, theta: -1.1, phi: 1.1 } : { target: [-4.9, 1.3, 0.3], r: Math.max(12, 6.5 / S.across()), theta: 0, phi: 1.33 });
    }
    function showScene() {
      const v = vals();
      g1.visible = isCord(v); g2.visible = isString(v); g3.visible = isPipe(v); g4.visible = isPlate(v);
      for (const one of Object.values(L)) if (one !== L.list) one.l.show(false);
      ctx.key([]);
    }
    let tallWas = tall();
    view.onUpdate(() => { if (tall() === tallWas) return false; tallWas = tall(); frame(); moved = true; return true; });
    // On a phone an open panel covers part of the scene: the names of the things under it are put away with them
    // (pushed aside they would stand by other things, or stay behind the panel).
    const panelBox = () => { const p = (tall() || low.matches) && view.renderer.domElement.parentElement.querySelector('.panel-host .panel'), r = p && p.getBoundingClientRect(); return r && r.height > 1 ? r : null; };
    let coverWas = '';
    function underPanel() {
      const r = panelBox(), bx = view.renderer.domElement.getBoundingClientRect(), p = new T.Vector3(); if (!r) return;
      for (const one of Object.values(L)) {
        if (one === L.list || one === L.tip || one.l.el.hidden || !one.base) continue;
        p.copy(one.base).project(view.camera);
        const x = bx.left + (p.x + 1) / 2 * bx.width, y = bx.top + (1 - p.y) / 2 * bx.height;
        const w = tall() ? 0 : one.l.el.offsetWidth / 2;   // (held sideways: a name reaching in under the panel as well)
        if (x > r.left - w && x < r.right + w && y > r.top && y < r.bottom) one.l.show(false);
      }
    }
    view.onUpdate(() => { const r = panelBox(), now = r ? `${Math.round(r.top)}:${Math.round(r.bottom)}` : ''; if (now === coverWas) return false; coverWas = now; moved = true; return true; });
    view.onUpdate(() => layOut(Object.values(L)));

    function toStart() {
      ctx.setPlaying(false); run.t = 0; ctx.seek(0);
      retune(); clearCord(); cord.n = nOf(); mute(); air3.re = 0; air3.im = 0; loud.now = 0; plate.on = 0; scatter();
      moved = true;
    }
    // (the frame turns off a toggle while it is out of sight: each scene's toggles come back as the user last left them)
    const keep = { parts: [isCord, false], trail: [isCord, false], marks: [isCord, true], air: [isPipe, true], curve: [isPipe, true], slowly: [isString, false], after: [isFast, true],
      press: [(v) => isPipe(v) && ctx.advanced && v.curve, false], ends: [(v) => isPipe(v) && ctx.advanced && v.curve, false], shake: [isPlate, false], lines: [isPlate, false] };
    function restore() { for (const [id, [here, value]] of Object.entries(keep)) if (here(vals()) && ctx.values[id] !== value) { set(id, value); was[id] = value; } }
    const was = { ...ctx.values };
    ctx.on('change', (id) => {
      moved = true;
      if (ctx.values[id] === was[id]) return;
      was[id] = ctx.values[id];
      if (id === 'scene') { restore(); toStart(); showScene(); frame(); return; }
      if (id in keep && keep[id][0](vals())) keep[id][1] = ctx.values[id];
      if (setting) return;
      if (id === 'len') resize1();
      if (id === 'freq') cord.since = cord.t;
      if (id === 'ten1' || id === 'mu1') retune();
      if (id === 'slen' || id === 'gauge' || id === 'ten2') mute();
      if (id === 'curve') restore();   // (the card back: its other curves as they were left)
      if (id === 'slowly') restore();   // (back at the real speed: the afterimage as it was left)
      if (id === 'slowly' && pluck.on) release();   // (the same pull, let go again: the two views start from the same moment)
      if (id === 'listen' && ctx.values[id]) { wake(); sound.heard = 0; sound.over = false; }   // (in the slow view: heard from the pluck)
      if (id === 'pipe') { air3.re = 0; air3.im = 0; }   // (another tube: its sound starts afresh)
    });
    ctx.on('tick', (t) => {
      if (t < run.t - 1e-9) { run.t = t; return; }   // (back to the start: toStart has seen to it)
      const gone = t - run.t; run.t = t; moved = true;
      if (fastOn()) fast.count++;
      if (fastOn() && Math.abs(pluck.h) * fadeOf(1, tauNow()) < STILL) { mute(); ctx.setPlaying(false); }   // (the swing too small to see: the string is still)
      if (isCord(vals())) advance1(t); else if (isPipe(vals()) && gone > 0) { advance3(gone / SLOW); loud.now += (gainOf(vals().pfreq, lenNow()) - loud.now) * (1 - Math.exp(-gone / 0.06)); }
      else if (isPlate(vals()) && gone > 0) { field4(vals().cfreq); advance4(Math.min(gone, 0.1)); }
    });
    ctx.on('play', (on) => { playingNow = on; moved = true; if (on && sound.ac) wake(); });
    ctx.on('action', (id) => { moved = true; if (id === 'reset') toStart(); if (id === 'rec1') logRow1(); if (id === 'rec3') logRow3(); if (id === 'sand') scatter(); });
    ctx.on('view', () => { moved = true; });
    let advWas = ctx.advanced;
    ctx.on('mode', () => {   // (the tension and the linear density count only in the advanced mode)
      moved = true; if (ctx.advanced === advWas) return; advWas = ctx.advanced;
      retune(); if (vals().ten2 !== F2) mute(); restore();
    });

    function draw() {
      const v = vals();
      L.list.l.show(!!v.numbers);
      if (isCord(v)) draw1(v); else if (isString(v)) draw2(v); else if (isPlate(v)) draw4(v); else { note3(); draw3(v); }
      if (v.numbers) {
        const lift = new T.Vector3(0, 0.5, 0);
        const r = panelBox(), el = L.list.l.el, bx = view.renderer.domElement.getBoundingClientRect();
        // (just over an open panel: from its usual place a tall panel on a short screen is further than layOut looks)
        if (r && tall() && r.bottom > bx.top + bx.height / 2) {
          const over = ['.play-pill', '.key'].map((q) => view.renderer.domElement.parentElement.querySelector(q)?.getBoundingClientRect()).filter((b) => b && b.height > 1);
          const room = r.top - Math.max(bx.top, ...over.map((b) => b.bottom));
          if (room < el.offsetHeight + 16) L.list.l.show(false);   // (no room between the key and the panel: back when the panel closes)
          else S.onScreen(L.list, (bx.width - el.offsetWidth) / 2, r.top - bx.top - 8 - el.offsetHeight, lift);
        }
        else if (tall()) overPremise(L.list, 8, lift); else pin(L.list, 16, 10, lift);
      }
      underPanel();
    }

    showScene(); toStart();
    let framed = false, lastNow = performance.now();
    return {
      state: () => ({ plate: { f: plate.f, most: plate.most, mean: plate.mean, on: plate.on, own: shapes ? shapes.map((one) => one.f) : [], amp: plate.amp }, sand, air: ampNow3(), loud: loud.now, tone: [tone.f, tone.level], res: resonance3(), recLen: rec.byLen.filter((y) => !Number.isNaN(y)).length, recFreq: rec.byFreq.filter((y) => !Number.isNaN(y)).length, t: run.t, cordT: cord.t, v1: cord.v, theory: theory1(vals().freq, vals().len), v2: vOf(), n: cord.n, amp: ampNow(), near: nearN(), pts: [...tried.pts.values()], pluck: { ...pluck, b: [...pluck.b.slice(1, 6)] }, sound: { ac: sound.ac ? sound.ac.state : 'none', on: !!sound.src, heard: sound.heard, data: sound.data }, gain: gainOf(vals().pfreq, lenNow()) }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
        if (!framed) { framed = true; frame(); }
        if (tipTime > 0) { tipTime -= dt; if (tipTime <= 0) { L.tip.l.show(false); moved = true; } }
        if (cameraMoved()) moved = true;
        listen2(); listen3();
        if (!moved) return false;
        moved = false; draw(); layOut(Object.values(L));
        return true;
      },
    };
  },
};
