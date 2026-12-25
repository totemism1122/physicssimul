// Q-07 Semiconductor devices (3D), in three scenes. One unit of the scene is 10 cm; voltages in V, currents in mA, times in s.
//
// A rectifier: one diode with a resistor and a capacitor that can be put in, or six LEDs on a breadboard. A transistor drawn
// large (n-p-n or p-n-p) in its circuit: steady currents with the carriers inside, or a sound's signal on a bias. Logic
// circuits of an LED, and of switches or transistors in their place.
// Nothing here is stepped: the rectifier's state is a function of the time since it was last changed (createRectifier finds the
// moments at which the diode begins and ceases to conduct), so it is the same at any rate of the screen.
import { createStage, GOLD, TAU, axes, dot, fix, line, minus, tidy } from '../frame/stage.js';
import { createFlow } from '../frame/flow.js';

// ====================================================================================================================
// the physics
// ====================================================================================================================
export const DROP = { silicon: 0.7, led: 2.0 };   // the voltage from which each conducts, and which is across it while it does
// A diode (or four: full), a resistor R (kΩ) and a capacitor C (μF, 0: none) on a supply V sin(2πft); flip: the diode the other way round.
// at(t): { v the supply, u the output, on, iD, iC, iR (mA) }, each + the way the current goes round when the diode stands forward.
export function createRectifier({ V, f, R, C, flip = false, full = false }) {
  const w = TAU * f, T = 1 / f, drop = DROP.silicon * (full ? 2 : 1), every = full ? T / 2 : T, first = flip && !full ? T / 2 : 0, tau = R * C * 1e-3;
  const humps = [];   // for each half period that drives it: { on, off: when it conducts, u: the output as it ceases }
  const fall = (u, t) => (C ? u * Math.exp(-t / tau) : 0), root = (g, a, b) => { for (let k = 0; k < 50; k++) { const m = (a + b) / 2; if (g(m) > 0) b = m; else a = m; } return (a + b) / 2; };
  // it ceases where C du/dt + u/R comes down to nothing; the same place in every half period
  const last = root((p) => -(C * 1e-3 * w * V * Math.cos(p) + (V * Math.sin(p) - drop) / R), Math.PI / 2, Math.PI) / w;
  function hump(k) {
    while (humps.length <= k) {
      const n = humps.length, from = first + n * every, was = humps[n - 1];
      const on = from + root((t) => V * Math.sin(w * t) - drop - (was ? fall(was.u, from + t - was.off) : 0), 0, T / 4);
      humps.push({ on, off: from + last, u: V * Math.sin(w * last) - drop });
    }
    return humps[k];
  }
  function at(t) {
    const v = V * Math.sin(w * t), k = Math.floor((t - first) / every), now = k >= 0 ? hump(k) : null;
    if (now && t >= now.on && t < now.off) {
      const p = w * (t - first - k * every), u = V * Math.sin(p) - drop, iR = u / R, iC = C * 1e-3 * w * V * Math.cos(p); return { v, u, on: true, iR, iC, iD: iR + iC };
    }
    const was = now && t >= now.off ? now : k >= 1 ? hump(k - 1) : null, u = was ? fall(was.u, t - was.off) : 0; return { v, u, on: false, iR: u / R, iC: C ? -u / R : 0, iD: 0 };
  }
  // once every hump is like the last: the least and the most of the output
  const span = () => { const a = hump(5), b = hump(6); return [fall(a.u, b.on - a.off), V - drop]; };
  const begins = (k) => hump(k).on;   // (when it comes to conduct for the k-th time: with a capacitor the current is then at its largest)
  return { at, span, begins };
}
// Six LEDs and a resistor (Ω) on a supply: four that send the current one way through the resistor, and two side by side the opposite ways.
export const BRIDGE = { V: 9, f: 2, R: 100, plus: ['D2', 'D5', 'D4'], minus: ['D3', 'D5', 'D1'] };
export function bridgeAt(t, out = new Set()) {   // out: the LEDs pulled out
  const v = BRIDGE.V * Math.sin(TAU * BRIDGE.f * t), way = v >= 0 ? BRIDGE.plus : BRIDGE.minus, left = Math.abs(v) - 3 * DROP.led, i = left > 0 && !way.some((d) => out.has(d)) ? left / BRIDGE.R * 1e3 : 0;
  return { v, i, lit: i ? way : [] };
}
// The transistor: v is the voltage of the base's circuit (V, + the way that opens it). Ic follows Ib only as far as the collector's supply can drive.
export const TR = { be: 0.7, Rb: 10, Vc: 6, Rc: 0.2, most: 30, f: 400 };
export function transistorAt(v, gain = 100) { const ib = Math.max(0, (v - TR.be) / TR.Rb), ic = Math.min(gain * ib, TR.most); return { ib, ic, ie: ib + ic, full: gain * ib > TR.most * (1 + 1e-9) }; }
// The energy of one second (mJ): given by the 6 V battery and by the base's side, turned to heat (and sound) in the collector's
// resistor, the 10 kΩ and the transistor. vs: the voltages of the base's circuit, one if it is steady, or spread over a period.
export function energyOf(vs, gain = 100) {
  const sum = { six: 0, base: 0, load: 0, Rb: 0 }; for (const v of vs) { const { ib, ic } = transistorAt(v, gain); sum.six += TR.Vc * ic; sum.base += v * ib; sum.load += TR.Rc * ic * ic; sum.Rb += TR.Rb * ib * ib; }
  const E = Object.fromEntries(Object.entries(sum).map(([id, x]) => [id, Math.round(x / vs.length * 100) / 100])); E.all = E.six + E.base; E.tr = E.all - E.load - E.Rb; return E;   // (to 0.01, so that the figures as written add up)
}
// The voltage across each junction, + forward: the emitter's and the collector's with the base.
export function junctionsAt(v, gain = 100) { const { ic } = transistorAt(v, gain), be = Math.min(v, TR.be); return { be, bc: be - (TR.Vc - TR.Rc * ic) }; }
// The voltage between the collector and the emitter (V): what the 200 Ω leaves of the battery's.
export const outputAt = (ic) => TR.Vc - TR.Rc * ic;
// NOT with a transistor and any voltage vin at its input. LOW, HIGH: up to where an input is taken as 0 (no current yet), from where as 1 (the current at its limit).
export const LOW = 0.7, HIGH = 3.7;
export function notAt(vin) {
  const { ib, ic, full } = transistorAt(vin), led = Math.max(0, (LOGIC.V - DROP.led - LOGIC.R * ic / 1e3) / (LOGIC.R + LOGIC.R2) * 1e3);
  return { led, a: ic, b: 0, all: led + ic, ba: ib, bb: 0, u: LOGIC.V - LOGIC.R * (ic + led) / 1e3, full };
}
// The logic circuits: 6 V, an LED and 200 Ω (NOT: 50 Ω more before the LED). a, b: the switches closed, or the transistors' inputs at 6 V. Currents: the LED's, through each switch, each base's; u: the voltage left to the LED and its 50 Ω, where they stand beside the switches (the output's).
export const LOGIC = { V: 6, R: 200, R2: 50, ib: 0.53 };
export function logicAt(gate, a, b, real) {
  const I = (LOGIC.V - DROP.led) / LOGIC.R * 1e3, ib = real ? LOGIC.ib : 0;
  if (gate === 'and') { const led = a && b ? I : 0; return { led, a: led, b: led, all: led, ba: a && b ? ib : 0, bb: b ? ib : 0 }; }   // (the upper one's base current has no way on while the lower is shut)
  if (gate === 'or') { const led = a || b ? I : 0, n = a + b || 1; return { led, a: a ? led / n : 0, b: b ? led / n : 0, all: led, ba: a ? ib : 0, bb: b ? ib : 0 }; }
  const on = gate === 'nand' ? a && b : gate === 'nor' ? a || b : a, led = on ? 0 : (LOGIC.V - DROP.led) / (LOGIC.R + LOGIC.R2) * 1e3, all = on ? LOGIC.V / LOGIC.R * 1e3 : 0, n = gate === 'nor' ? a + b || 1 : 1;
  return { led, a: gate !== 'nor' || a ? all / n : 0, b: gate === 'nand' || (gate === 'nor' && b) ? all / n : 0, all: led + all, ba: a && (gate !== 'nand' || b) ? ib : 0, bb: b && gate !== 'not' ? ib : 0, u: on ? 0 : DROP.led + LOGIC.R2 * led / 1e3 };
}

// === THE SPEC =======================================================================================================
const isRect = (v) => v.scene === 'rect', isHalf = (v) => isRect(v) && v.circuit === 'half', isFull = (v) => isRect(v) && v.circuit === 'full', isDio = (v) => isHalf(v) || isFull(v), isSix = (v) => isRect(v) && v.circuit === 'six', isTr = (v) => v.scene === 'tr', isDC = (v) => isTr(v) && v.use === 'dc', isSound = (v) => isTr(v) && v.use === 'sound', isLogic = (v) => v.scene === 'logic', isNot = (v) => isLogic(v) && v.gate === 'not', isBeside = (v) => ['not', 'nand', 'nor'].includes(v.gate), isAny = (v) => isNot(v) && v.dev === 'tr';   // (isBeside: the switches stand beside the LED. isAny: its input can be at any voltage, in the advanced mode)
const INK = { i: '#d1342b', way: '#ef7a2d', e: '#2a5fd0', hole: '#6a3fc4' }, SLOW1 = 200, SLOW2 = 800;   // how much slower than it is: the rectifier, the sound
const PLAIN = { c1: 20, r1: 1, f1: 100, gain: 100, amp: 0.8 };   // what the advanced mode alone can change, as it is in the basic one: the rectifier's capacitor (μF), resistor (kΩ) and frequency (Hz), the transistor's gain, the signal's greatest voltage (V)
const PER1 = 6, PER2 = 4, IB_BY = 20;   // mA for 1 cm of an arrow: in the circuits, at the large transistor; and how much larger the base's is drawn
const answers = { capQ: '', sixQ: '', pullQ: '', satQ: '', srcQ: '', outQ: '', invQ: '', batQ: '', fullQ: '', peakQ: '', vceQ: '', limQ: '', midQ: '' };   // the answers of the predictions, once seen: the option is marked (결과)
const asked = (id, label, when, options) => ({ id, label, kind: 'choice', value: '', when, options: options.map(([one, text]) => ({ id: one, get label() { return text + (answers[id] === one ? ' (결과)' : ''); } })) });
const GATES = { and: 'AND', or: 'OR', not: 'NOT', nand: 'NAND', nor: 'NOR' }, whole = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : fix(x, 1));
export default {
  premise: (v, adv) => (isDio(v) ? '전류가 흐르는 동안 규소 다이오드 양 끝의 전압은 0.7 V로 일정하고, 역방향 바이어스에서는 전류가 흐르지 않는다고 봅니다(실제로는 아주 조금 흐릅니다)<br>전원과 도선의 저항은 무시합니다. ' + (v.cap ? '축전기는 처음에 비어 있습니다. ' : '') + '소자는 크게 그렸고, 실제보다 200배 느리게 보여 줍니다'
    : isSix(v) ? '전류가 흐르는 동안 LED 양 끝의 전압은 2.0 V로 일정하다고 봅니다. 브레드보드와 소자는 크게 그렸습니다<br>판 위에 비친 금속 띠는 구멍 아래에서 서로 이어져 있는 부분입니다. 쓰는 것만 그렸습니다'
      : isTr(v) ? `트랜지스터는 크게 그린 모형입니다. 이미터와 베이스 사이의 전압은 전류가 흐르는 동안 0.7 V이고, 전류 증폭률은 ${adv ? '고른 값으로 ' : '100으로 '}일정하다고 봅니다${adv ? '(실제로는 전류와 온도에 따라 달라집니다)' : ''}<br>전류가 가장 클 때 컬렉터와 이미터 사이의 전압은 0 V로 봅니다(실제로는 0.1~0.3 V)${adv ? '. 출력 전압은 컬렉터와 이미터 사이의 전압입니다' : ''}${isSound(v) ? '. 스피커는 200 Ω의 저항으로 봅니다<br>실제보다 800배 느리게 보여 줍니다. "소리 듣기"의 소리는 실제 진동수(400 Hz)이고, 스피커에 바로 이을 때에도 10 kΩ의 저항을 거칩니다' : '<br>전자와 양공은 크고 느리게, 수를 줄여 그렸습니다. 반도체 안의 진한 것은 이동을 따라가 보려고 표시한 일부입니다<br>p형과 n형 반도체는 원래 전기적으로 중성입니다'}`
        : 'LED 양 끝의 전압은 켜져 있는 동안 2.0 V, 켜진 트랜지스터의 컬렉터와 이미터 사이의 전압은 0 V로 봅니다<br>트랜지스터의 입력은 10 kΩ의 저항을 거쳐 전지의 6 V나 0 V에 이어집니다' + (['or', 'nor'].includes(v.gate) ? '. 두 길이 모두 이어지면 전류는 똑같이 나뉜다고 봅니다' : '') + (!adv ? '' : `${isAny(v) ? `<br>이 회로에서는 입력 전압이 ${LOW} V 이하이면 0, ${HIGH} V 이상이면 1로 약속합니다(약속한 전압은 회로마다 다릅니다). 전류 증폭률은 100입니다` : ''}${isBeside(v) ? '<br>출력 전압은 50 Ω의 저항과 LED에 함께 걸리는 전압입니다' : ''}${v.gate === 'nand' && v.dev === 'tr' ? '. A만 1일 때 위쪽 트랜지스터의 베이스에서 컬렉터로 흐르는 약한 전류(약 0.25 mA)는 무시합니다' : ''}`)),
  fixedViews: ['front', 'left', 'right', 'top'],
  camera: { target: [0, 0.6, 0], r: 5, theta: 0.1, phi: 1.1, rMax: 16 },
  stepTime: 0.05,
  clock: (t, v) => (isDio(v) ? `${fix(t * 1e3 / SLOW1, 1)} ms` : isSound(v) ? `${fix(t * 1e3 / SLOW2, 2)} ms` : `${t.toFixed(1)} s`),
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'rect', options: [{ id: 'rect', label: '정류 회로' }, { id: 'tr', label: '트랜지스터의 증폭 작용' }, { id: 'logic', label: '기초 논리 회로' }] },
      { id: 'circuit', label: '회로', kind: 'choice', value: 'half', when: isRect, options: [{ id: 'half', label: '다이오드 하나' }, { id: 'six', label: 'LED 여섯 개' }, { id: 'full', label: '다이오드 네 개', advanced: true }] },
      { id: 'v1', label: '교류 전압의 최댓값', kind: 'slider', min: 3, max: 9, step: 0.5, value: 5, unit: ' V', when: isDio },
      { id: 'flip', label: '다이오드 뒤집기', kind: 'toggle', when: isHalf },
      { id: 'cap', label: '축전기 끼우기', kind: 'toggle', when: isDio },
      { id: 'c1', label: '전기 용량', kind: 'slider', min: 5, max: 50, step: 5, value: PLAIN.c1, unit: ' μF', advanced: true, when: (v) => isDio(v) && v.cap },
      { id: 'r1', label: '저항', kind: 'slider', min: 0.5, max: 2, step: 0.1, value: PLAIN.r1, unit: ' kΩ', advanced: true, when: isDio },
      { id: 'f1', label: '교류의 진동수', kind: 'slider', min: 50, max: 200, step: 10, value: PLAIN.f1, unit: ' Hz', advanced: true, when: isDio },
      { id: 'kind', label: '트랜지스터의 종류', kind: 'choice', value: 'npn', when: isTr, options: [{ id: 'npn', label: 'n-p-n형' }, { id: 'pnp', label: 'p-n-p형' }] },
      { id: 'use', label: '베이스 쪽 전원', kind: 'choice', value: 'dc', when: isTr, options: [{ id: 'dc', label: '직류' }, { id: 'sound', label: '소리 신호와 바이어스' }] },
      { id: 'vb', label: '베이스 쪽 전압', kind: 'slider', min: 0, max: 4, step: 0.1, value: 2, unit: ' V', when: isDC },
      { id: 'sw', label: '베이스 쪽 스위치', kind: 'toggle', value: true, when: isDC },
      { id: 'turn', label: '베이스 쪽 전지 뒤집기', kind: 'toggle', when: isDC },
      { id: 'bias', label: '바이어스 전압', kind: 'slider', min: 0, max: 4, step: 0.1, value: 0, unit: ' V', when: isSound },
      { id: 'amp', label: '신호 전압의 최댓값', kind: 'slider', min: 0.2, max: 1, step: 0.1, value: PLAIN.amp, unit: ' V', advanced: true, when: isSound },
      { id: 'gain', label: '전류 증폭률', kind: 'slider', min: 100, max: 200, step: 10, value: PLAIN.gain, unit: '', advanced: true, when: isTr },
      { id: 'gate', label: '논리 회로', kind: 'choice', value: 'and', when: isLogic, options: Object.entries(GATES).map(([id, label]) => ({ id, label, ...(id[0] === 'n' && id !== 'not' && { advanced: true }) })) },
      { id: 'dev', label: '끼운 소자', kind: 'choice', value: 'switch', when: isLogic, options: [{ id: 'switch', label: '스위치' }, { id: 'tr', label: '트랜지스터' }] },
      { id: 'a', label: '입력 A', kind: 'toggle', when: isLogic },
      { id: 'va', label: '입력 A의 전압', kind: 'slider', min: 0, max: 6, step: 0.1, value: 0, unit: ' V', advanced: true, when: isAny },
      { id: 'b', label: '입력 B', kind: 'toggle', when: (v) => isLogic(v) && v.gate !== 'not' },
    ],
    graph: [
      { id: 'voltG', label: '전압–시간', kind: 'graph', picture: 'voltG', tall: true, when: isDio },
      { id: 'flowG', label: '전류–시간', kind: 'graph', picture: 'flowG', tall: true, when: isDio },
      { id: 'sixG', label: '저항의 전류–시간', kind: 'graph', picture: 'sixG', tall: true, when: isSix },
      { id: 'dcG', label: '전류–시간', kind: 'graph', picture: 'dcG', tall: true, when: isDC },
      { id: 'icG', label: '컬렉터 전류–베이스 전류', kind: 'graph', picture: 'icG', tall: true, when: isDC },
      { id: 'waveG', label: '전류–시간', kind: 'graph', picture: 'waveG', tall: true, when: isSound },
      { id: 'vceG', label: '출력 전압–베이스 쪽 전압', kind: 'graph', picture: 'vceG', tall: true, advanced: true, when: isDC },
      { id: 'outG', label: '두 전압–시간', kind: 'graph', picture: 'outG', tall: true, advanced: true, when: isSound },
      { id: 'levelG', label: '출력 전압–입력 전압', kind: 'graph', picture: 'levelG', tall: true, advanced: true, when: isAny },
      { id: 'energyG', label: '1초 동안의 에너지', kind: 'graph', picture: 'energyG', tall: true, when: isTr },
    ],
    time: [{ id: 'reset', label: '처음으로', kind: 'action' }, { id: 'slow', label: '느리게', kind: 'toggle', when: (v) => !isLogic(v) }, { id: 'step', label: '한 단계씩', kind: 'action', when: (v) => !isLogic(v) }],
    layers: [
      { id: 'flow', label: '전류', kind: 'toggle', value: true },
      { id: 'charges', label: '축전기의 전하', kind: 'toggle', value: true, when: isDio },
      { id: 'sides', label: '바이어스 표시', kind: 'toggle', when: (v) => isRect(v) || isTr(v) },
      { id: 'motes', label: '전하 운반자', kind: 'toggle', value: true, when: isDC },
      { id: 'numbers', label: '값', kind: 'toggle', value: true, when: (v) => !isLogic(v) },
      { id: 'figs', label: '값', kind: 'toggle', when: isLogic },   // (its own: off at first here)
      { id: 'hear', label: '소리 듣기', kind: 'choice', value: 'off', when: isSound, options: [{ id: 'off', label: '끄기' }, { id: 'raw', label: '신호를 스피커에 바로' }, { id: 'amp', label: '트랜지스터를 거쳐서' }] },
    ],
    inquiry: [
      asked('capQ', '예측: 다이오드의 전류가 끊기면', (v) => isDio(v) && v.cap, [['none', '저항의 전류도 끊긴다'], ['cap', '축전기에서 저항으로 흐른다'], ['src', '전원에서 저항으로 흐른다']]),
      { ...asked('fullQ', '예측: 저항의 전류는', (v) => isFull(v) && !v.cap, [['one', '한 주기에 한 번 흐른다'], ['two', '한 주기에 두 번 흐른다'], ['turn', '방향이 계속 바뀐다']]), advanced: true },
      { ...asked('peakQ', '예측: 전기 용량이 커지면', (v) => isDio(v) && v.cap, [['more', '다이오드의 최대 전류가 커진다'], ['same', '최대 전류가 그대로이다'], ['less', '최대 전류가 작아진다']]), advanced: true },
      { id: 'rec1', label: '지금 값 기록', kind: 'action', when: isDio },
      { id: 'log1', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isDio, text: '두 주기 넘게 재생한 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다.',
        columns: [{ label: '전원의 최댓값', unit: 'V' }, { label: '다이오드' }, { label: '축전기' }, { label: '저항', unit: 'kΩ', advanced: true }, { label: '진동수', unit: 'Hz', advanced: true }, { label: '저항의 전압', unit: 'V', result: true }, { label: '다이오드 전류의 최댓값', unit: 'mA', result: true, advanced: true }] },
      { id: 'think1', label: '생각해 볼 것', kind: 'note', when: isHalf,
        text: '① 다이오드를 뒤집으면 저항의 전압은 어떻게 달라지나요? 다이오드의 정류 작용을 순방향 바이어스와 역방향 바이어스로 설명해 보세요.<br>② 저항의 전압의 최댓값은 전원의 최댓값보다 왜 0.7 V 작을까요?<br>③ 정류된 전류는 방향이 일정합니다. 세기도 일정한가요?<br>④ 축전기를 끼우면 저항의 전압이 고르게 됩니다. 축전기가 전압을 새로 만든 것일까요? 다이오드의 전류가 끊긴 동안 저항에서 생기는 열은 어디에 저장되어 있던 에너지일까요?<br>⑤ 축전기를 끼우면 다이오드에는 짧은 동안 큰 전류가 흐릅니다. "전류–시간" 그래프에서 한 주기 동안 다이오드를 지난 전하량과 저항을 지난 전하량을 견주어 보세요.<br>⑥ 휴대전화 충전기에는 왜 정류 회로가 필요할까요?' },
      { id: 'think1a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isDio,
        text: '① 다이오드를 네 개 쓰면 저항의 전압의 최댓값은 전원의 최댓값보다 얼마나 작나요? 하나를 쓸 때와 다른 까닭은 무엇일까요?<br>② 축전기를 끼웠을 때 저항의 전압이 오르내리는 폭(맥동)을 줄이려면 전기 용량, 저항, 진동수를 각각 어떻게 바꾸어야 하나요? 시간 상수 RC와 주기를 견주어 설명해 보세요.<br>③ 다른 조건이 같을 때 다이오드를 네 개 쓰면 하나일 때보다 맥동이 작습니다. 축전기가 방전하는 시간과 관련지어 까닭을 설명해 보세요.<br>④ 전기 용량을 키우면 맥동은 줄지만 다이오드에는 더 짧은 동안 더 큰 전류가 흐릅니다. 까닭은 무엇일까요? 다이오드를 고를 때 무엇을 살펴야 할까요?<br>⑤ 전원을 켠 직후의 첫 전류가 그 뒤보다 큽니다. 까닭은 무엇일까요?' },
      asked('sixQ', '예측: 한 번도 켜지지 않는 LED는', isSix, [['none', '없다'], ['one', 'D6이다'], ['two', 'D5와 D6이다']]),
      asked('pullQ', '예측: D2를 빼면 저항의 전류는', isSix, [['same', '그대로이다'], ['half', '한 주기에 한 번 흐른다'], ['none', '흐르지 않는다']]),
      { id: 'rec6', label: '지금 값 기록', kind: 'action', when: isSix },
      { id: 'log6', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isSix, text: '한 주기(0.5 s) 넘게 재생한 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다.',
        columns: [{ label: '뺀 LED' }, { label: '빨간 도선이 +일 때' }, { label: '검은 도선이 +일 때' }, { label: '저항의 전류', result: true }] },
      { id: 'think6', label: '생각해 볼 것', kind: 'note', when: isSix,
        text: '① 빨간 도선의 전압이 높을 때와 검은 도선의 전압이 높을 때 전류가 지나는 LED를 차례로 적어 보세요. 저항에 흐르는 전류의 방향은 어떤가요?<br>② D5와 D6은 나란히 이어져 있는데 D6은 왜 켜지지 않을까요?<br>③ 여섯 개가 모두 꺼지는 때가 있습니다. 켜진 LED마다 양 끝의 전압이 2.0 V임을 이용해 까닭을 설명해 보세요.<br>④ D2를 빼면 저항의 전류는 어떻게 되나요? D6을 빼면, D5를 빼면 어떨까요?<br>⑤ D5와 D6을 빼고 그 자리를 도선으로 이으면 저항의 전류는 어떻게 달라질까요?<br>⑥ 진동수가 60 Hz이면 LED는 우리 눈에 어떻게 보일까요?' },
      asked('satQ', '예측: 베이스 전류를 계속 키우면', isDC, [['on', '컬렉터 전류도 계속 커진다'], ['stop', '컬렉터 전류에 한계가 있다'], ['less', '컬렉터 전류가 줄어든다']]),
      { ...asked('vceQ', '예측: 베이스 전류가 커지면', isDC, [['up', '출력 전압이 높아진다'], ['down', '출력 전압이 낮아진다'], ['same', '출력 전압이 그대로이다']]), advanced: true },
      { ...asked('limQ', '예측: 전류 증폭률이 커지면', isDC, [['up', '컬렉터 전류의 한계가 커진다'], ['same', '한계가 그대로이다'], ['down', '한계가 작아진다']]), advanced: true },
      { id: 'rec2', label: '지금 값 기록', kind: 'action', when: isDC },
      { id: 'log2', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isDC, text: '베이스 쪽 전압을 바꾸며 "지금 값 기록"을 누르면 한 줄씩 적습니다.',
        columns: [{ label: '증폭률', advanced: true }, { label: '베이스 쪽 전압', unit: 'V' }, { label: '베이스 전류', unit: 'mA' }, { label: '컬렉터 전류', unit: 'mA', result: true }, { label: '이미터 전류', unit: 'mA', result: true }, { label: '출력 전압', unit: 'V', result: true, advanced: true }] },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: isDC,
        text: '① 컬렉터와 베이스 사이는 역방향 바이어스인데도 컬렉터에 전류가 흐릅니다. 베이스가 매우 얇다는 것과 관련지어 까닭을 설명해 보세요. 베이스를 두껍게 만들면 어떻게 될까요?<br>② 기록 표에서 세 전류 사이의 관계를 찾아보세요. 컬렉터 전류는 베이스 전류의 몇 배인가요? 언제까지 그런가요?<br>③ 베이스 전류가 커져서 컬렉터 전류가 되는 것일까요? 컬렉터 전류의 에너지는 어디에서 나오는지 "1초 동안의 에너지"에서 찾아보세요.<br>④ 베이스 쪽 스위치를 여닫으면 컬렉터 전류는 어떻게 되나요? 이런 스위칭 작용은 어디에 쓰일까요?<br>⑤ 베이스 쪽 전지를 뒤집으면 왜 전류가 흐르지 않을까요? p-n-p형에서는 전지의 방향이 왜 반대일까요?<br>⑥ 트랜지스터를 수도의 밸브에 빗대기도 합니다. 비유가 맞는 점과 맞지 않는 점은 무엇일까요?' },
      { id: 'think2a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isDC,
        text: '① 출력 전압(컬렉터와 이미터 사이의 전압)은 6 V에서 200 Ω에 걸리는 전압을 뺀 값입니다. 베이스 전류가 커지면 출력 전압은 왜 낮아질까요?<br>② "출력 전압–베이스 쪽 전압" 그래프에서 컬렉터 전류가 흐르지 않는 부분(차단), 베이스 쪽 전압에 따라 변하는 부분, 한계에 이른 부분(포화)을 찾아보세요. 증폭할 때와 스위치로 쓸 때 각각 어느 부분을 이용할까요?<br>③ 전류 증폭률이 큰 트랜지스터로 바꾸면 무엇이 달라지고 무엇이 그대로인가요? 컬렉터 전류의 한계를 키우려면 무엇을 바꾸어야 할까요?<br>④ 트랜지스터를 스위치로 쓸 때 베이스 전류를 넉넉히 흘려 포화시키는 까닭은 무엇일까요? 트랜지스터에서 열로 바뀌는 에너지와 관련지어 설명해 보세요.' },
      asked('srcQ', '예측: 커진 신호의 에너지는', isSound, [['sig', '소리 신호에서 나온다'], ['six', '6 V 전지에서 나온다'], ['tr', '트랜지스터가 만든다']]),
      { id: 'rec3', label: '지금 값 기록', kind: 'action', when: isSound },
      { id: 'log3', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isSound, text: '바이어스 전압을 정하고 한 주기(2.5 ms) 넘게 재생한 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다.',
        columns: [{ label: '증폭률', advanced: true }, { label: '신호', unit: 'V', advanced: true }, { label: '바이어스 전압', unit: 'V' }, { label: '베이스 전류', unit: 'mA' }, { label: '컬렉터 전류', unit: 'mA', result: true }, { label: '출력 전압', unit: 'V', result: true, advanced: true }, { label: '커진 신호의 모양', result: true }] },
      { id: 'think3', label: '생각해 볼 것', kind: 'note', when: isSound,
        text: '① 바이어스 전압이 0 V이면 신호의 어느 부분만 커지나요? 까닭은 무엇일까요?<br>② 신호 전체가 커지는 바이어스 전압의 범위를 찾아보세요. 바이어스 전압이 너무 크면 왜 신호의 위쪽이 잘릴까요?<br>③ 바이어스 전압을 바꾸며 "소리 듣기"로 들어 보세요. 잘린 신호의 소리는 어떻게 다른가요?<br>④ 스피커에 전달된 에너지는 소리 신호가 준 에너지보다 훨씬 큽니다. 에너지가 보존되지 않는 것일까요?<br>⑤ 마이크의 신호를 스피커에 바로 이으면 소리가 거의 나지 않습니다. 까닭을 전류로 설명해 보세요.' },
      { id: 'think3a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isSound,
        text: '① "두 전압–시간" 그래프에서 베이스 쪽 전압이 가장 높을 때 출력 전압은 어떤가요? 두 모양이 서로 뒤집힌 까닭은 무엇일까요?<br>② 신호 전체가 커질 때 출력 전압이 오르내리는 폭은 신호의 몇 배인가요? 전류 증폭률을 바꾸면 이 배율은 어떻게 달라지나요?<br>③ 신호가 커지면 전체를 증폭할 수 있는 바이어스 전압의 범위는 어떻게 되나요? 전류 증폭률이 200이고 신호의 최댓값이 0.8 V이면 알맞은 바이어스 전압이 있을까요?<br>④ 배율이 커지면 출력 신호의 에너지도 커집니다. 이 에너지는 어디에서 나올까요?' },
      asked('outQ', '예측: A만 1이면 출력 F는', (v) => isLogic(v) && v.gate !== 'not', [['0', '0 (꺼짐)'], ['1', '1 (켜짐)']]),
      asked('invQ', '예측: A가 1이면 출력 F는', isNot, [['0', '0 (꺼짐)'], ['1', '1 (켜짐)']]),
      asked('batQ', '예측: A가 1이면 전지의 전류는', isNot, [['more', '커진다'], ['less', '작아진다'], ['none', '0이 된다']]),
      { ...asked('midQ', '예측: 입력 전압이 2 V이면', isAny, [['same', 'LED의 밝기가 그대로이다'], ['dim', 'LED가 어두워진다'], ['off', 'LED가 꺼진다']]), advanced: true },
      { id: 'truth', label: '입력과 출력 표', kind: 'table', wide: true, rows: 4, when: isLogic, text: '입력을 바꾸면 해 본 조합이 한 줄씩 채워집니다.', columns: [{ label: '입력 A' }, { label: '입력 B' }, { label: '출력 F', result: true }] },
      { id: 'think4', label: '생각해 볼 것', kind: 'note', when: isLogic,
        text: '① AND 회로와 OR 회로에서 두 스위치는 어떻게 이어져 있나요? 이은 모양과 출력을 관련지어 설명해 보세요.<br>② NOT 회로에서 스위치를 닫으면 LED가 꺼집니다. 전류가 흐르는 길과 LED 양 끝의 전압으로 까닭을 설명해 보세요.<br>③ 이 회로에서 0과 1은 무엇을 나타내기로 한 약속인가요? 반대로 정하면 AND 회로의 표는 어떻게 바뀔까요?<br>④ 스위치를 트랜지스터로 바꾸어도 표는 같습니다. 트랜지스터를 여닫는 것은 무엇인가요? 손으로 여닫는 스위치보다 좋은 점은 무엇일까요?<br>⑤ LED를 트랜지스터의 이미터 쪽에 이은 OR 회로도 있습니다. 그 회로의 표도 이 회로와 같을까요?<br>⑥ 집적 회로 하나에는 수많은 트랜지스터가 들어 있습니다. 이런 칩이 없다면 우리 생활은 어떻게 달라질까요?' },
      { id: 'think4a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isLogic,
        text: '① NAND 회로와 NOR 회로에서 두 소자는 LED 옆의 길에 각각 어떻게 이어져 있나요? 두 회로의 표를 AND 회로, OR 회로의 표와 견주어 보세요.<br>② NAND 회로의 두 입력에 늘 같은 값을 넣으면 어떤 회로와 같아지나요? NAND 회로만으로 AND 회로를 만들려면 어떻게 이으면 될까요?<br>③ NOT 회로에 트랜지스터를 끼우고 입력 A의 전압을 조금씩 바꾸어 보세요. 0과 1 사이에 쓰지 않는 전압의 범위를 두는 까닭은 무엇일까요?<br>④ 입력에 0.3 V쯤의 잡음이 섞여도 출력이 달라지지 않게 하려면 0과 1에 각각 몇 V의 전압을 쓰면 좋을까요?<br>⑤ 이 NOT 회로의 출력 F가 1일 때의 출력 전압 2.8 V를 다음 NOT 회로의 입력으로 쓰면 1로 볼 수 있나요? 출력 전압을 더 높이려면 회로를 어떻게 바꾸어야 할까요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5; g.font = '52px Georgia, serif'; g.fillText('반도체 소자', 60, 90);
    g.beginPath(); g.moveTo(80, 250); g.lineTo(170, 250); g.moveTo(170, 205); g.lineTo(170, 295); g.lineTo(250, 250); g.closePath(); g.moveTo(250, 205); g.lineTo(250, 295); g.moveTo(250, 250); g.lineTo(340, 250); g.stroke();
    g.beginPath(); g.arc(600, 235, 78, 0, TAU); g.moveTo(470, 235); g.lineTo(572, 235); g.moveTo(572, 190); g.lineTo(572, 280); g.moveTo(572, 215); g.lineTo(635, 175); g.lineTo(635, 120); g.moveTo(572, 255); g.lineTo(635, 295); g.lineTo(635, 350); g.stroke();
    g.beginPath(); g.moveTo(632, 293); g.lineTo(606, 292); g.lineTo(619, 270); g.closePath(); g.fill();
    g.font = 'italic 46px Georgia, serif'; g.fillText('I', 760, 250); g.fillText('I', 850, 250); g.fillText('I', 940, 250); g.font = '28px Georgia, serif'; g.fillText('E', 780, 260); g.fillText('B', 870, 260); g.fillText('C', 960, 260); g.font = '42px Georgia, serif'; g.fillText('=', 806, 248); g.fillText('+', 896, 248);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;
    let moved = true;
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, beside, layOut, cameraMoved } = S;
    const vals = () => ctx.values, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V3(0, 1, 0), XX = V3(1, 0, 0), ZZ = V3(0, 0, 1);
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), locked = (id, at) => { if (!ctx.locked.has(id)) return false; flow.say('잠금', at); return true; };
    const M = { steel: mat(0x8f96a8, { roughness: 0.5 }), pale: mat(0xf2efe9), dark: mat(0x3a4057), wood: mat(0xc39f72), board: mat(0xe4d8c2), copper: mat(0xc58a4f, { roughness: 0.45, metalness: 0.3 }), red: mat(0xd8402f), box: mat(0x5b6b8c), gold: mat(0xe3a93b, { roughness: 0.6 }), card: mat(0xe9dcc0), plate: mat(0xaab4c6, { roughness: 0.5, metalness: 0.2 }), black: mat(0x2b2f3a), hole: mat(0x55503f), panel: mat(0xf4eee2, { emissive: 0x5c564a }) };
    const L = {}; for (const [id, up] of Object.entries({ dio: 0.08, cap: 0.08, R: 0.08, C: -0.01, B: -0.01, E: -0.01, base: -0.02, load: 0.06, bat: -0.02, A: 0.06, Bb: 0.06, F: 0.06, tray: -0.03, out: 0.06 })) L[id] = labelOf(false, up); L.cb = labelOf(false, 0); L.eb = labelOf(false, 0); L.list = labelOf(true, 0); L.list.keep = true; L.tip = labelOf(false, 0.1);
    const rigs = {}; for (const id of ['half', 'six', 'tr', 'logic']) { rigs[id] = new T.Group(); world.add(rigs[id]); }
    const m4 = new T.Matrix4(), p3 = V3(), s3 = V3(), ONE = V3(1, 1, 1), NONE = new T.Quaternion();
    const rod = (parent, paint, r = 0.014) => add(parent, cyl(r, r, 1, 6), paint, 0, 0, 0, false);
    function stretch(one, a, b) { const p = V3(...a), q = V3(...b); one.scale.y = p.distanceTo(q); one.position.copy(p).add(q).multiplyScalar(0.5); one.quaternion.setFromUnitVectors(UP, q.sub(p).normalize()); }
    const lead = (parent, paint, points, r) => { for (let k = 1; k < points.length; k++) stretch(rod(parent, paint, r), points[k - 1], points[k]); };
    const setArrow = (arrow, at, dir, long) => { arrow.visible = Math.abs(long) > 1e-4; if (!arrow.visible) return; const way = s3.copy(dir).multiplyScalar(Math.sign(long)); arrow.position.copy(at).addScaledVector(way, -Math.abs(long) / 2); arrow.setLength(Math.abs(long)); arrow.aim(way); };   // (at: its middle)
    const arrowsOf = (parent, n) => Array.from({ length: n }, () => { const one = kit.arrow(INK.i, 0.012); parent.add(one); return one; });
    // the way a current goes: the wires' own lines drawn stronger, more so the larger it is
    function track(parent, ...lines) {
      const paint = new T.MeshBasicMaterial({ color: INK.way, transparent: true }), g = new T.Group(); parent.add(g); for (const pts of lines) lead(g, paint, pts, 0.023);
      return (i, most) => { g.visible = i > 1e-3; paint.opacity = 0.35 + 0.65 * Math.min(1, i / most); };
    }
    // a small picture lying on a board or standing on a panel
    const decal = (parent, w, h, px, paint, x, y, z, flat) => { const one = add(parent, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ transparent: true, map: kit.canvasTexture(px, Math.round(px * h / w), paint) }), x, y, z, false, false); if (flat) one.rotation.x = -Math.PI / 2; return one; };
    const symbol = (g, w, h, x0 = 0) => { const c = h / 2, a = x0 + (w - x0) * 0.3, b = x0 + (w - x0) * 0.68, t = h * 0.3; g.strokeStyle = g.fillStyle = '#2b3550'; g.lineWidth = h * 0.07; g.beginPath(); g.moveTo(x0 + 4, c); g.lineTo(w - 4, c); g.moveTo(b, c - t); g.lineTo(b, c + t); g.stroke(); g.beginPath(); g.moveTo(a, c - t); g.lineTo(a, c + t); g.lineTo(b, c); g.fill(); };
    const letters = (parent, text, size, x, y, z, color = '#2b3550', flat = false) => decal(parent, size * Math.max(1, text.length * 0.6), size, 64 * Math.max(1, text.length), (g, w, h) => { g.fillStyle = color; g.font = `700 ${h * 0.8}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2); }, x, y, z, flat);
    // a resistor lying along a line, from end to end of its body
    function ohm(parent, at, dir, long = 0.36, r = 0.055) { const g = new T.Group(); g.position.set(...at); g.quaternion.setFromUnitVectors(UP, dir); parent.add(g); add(g, cyl(r, r, long, 18), M.card, 0, 0, 0); for (const [k, paint] of [[-0.28, M.red], [-0.05, M.dark], [0.18, M.gold]]) add(g, cyl(r * 1.03, r * 1.03, long * 0.1, 18), paint, 0, k * long, 0); return g; }
    function meter(parent, x, y, z, w = 0.54) { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); add(g, box(w, 0.3, 0.26), M.box, 0, 0.15, 0); const face = S.screenBox(g, w - 0.14, 0.2, 0, 0.16, 0.11); return { g, write: (...text) => face.userData.write(...text) }; }
    // an LED's bulb: its light goes as the current
    const glass = mat(0xb9cf86, { roughness: 0.4 });
    function bulb(parent, x, y, z, r = 0.09, front = false) {
      const g = new T.Group(); g.position.set(x, y, z); if (front) g.rotation.x = Math.PI / 2; parent.add(g); const lit = new T.MeshBasicMaterial({ color: '#d9ff5a', transparent: true }), halo = new T.MeshBasicMaterial({ color: '#d4ff4a', transparent: true, depthWrite: false });
      for (const paint of [glass, lit]) { const k = paint === lit ? 1.02 : 1; add(g, cyl(r * k, r * k, r * 1.4, 22), paint, 0, r * 0.7, 0, paint === glass); add(g, new T.SphereGeometry(r * k, 22, 12, 0, TAU, 0, Math.PI / 2), paint, 0, r * 1.4, 0, paint === glass); } add(g, cyl(r * 1.18, r * 1.18, r * 0.25, 22), glass, 0, 0, 0);
      const ring = add(g, new T.SphereGeometry(r * 1.9, 20, 14), halo, 0, r * 1.2, 0, false, false);
      return { g, light(q) { lit.opacity = q; halo.opacity = 0.28 * q; ring.visible = q > 0.01; } };
    }

    // ====================================== 1a. one diode ======================================
    const BACK = -0.85, FRONT = 0.95, Y = 0.1, XL = -1.7, XC = 0.5, XR = 1.5, XD = -1.2, SLOT = V3(XC, 0, 0.5), SPARE = V3(-0.45, 0, 0.3), SPARE4 = V3(1.0, 0, 0.3), MID = 0.05, X1 = -1.6, X2 = -0.2;   // (SPARE: where the capacitor waits. MID, X1, X2: the middle and the two legs of the four diodes)
    const half = { src: meter(rigs.half, -1.0, 0, FRONT), arrows: arrowsOf(rigs.half, 3) };
    {
      const g = rigs.half, only = half.one = new T.Group(), four = half.four = new T.Group(); g.add(only, four); add(g, box(3.9, 0.04, 2.5), M.board, -0.05, 0, 0.1).castShadow = false;   // (only: what the circuit of one diode has of its own, four: that of four)
      const diode = (parent, x, z, dz = 0, wide = 0.5) => { const one = new T.Group(); one.position.set(x, 0, z); parent.add(one); add(one, box(0.62, 0.03, wide), M.wood, 0, 0.03, dz); add(one, cyl(0.085, 0.085, 0.32, 24), M.black, 0, Y + 0.03, 0).rotation.z = Math.PI / 2; add(one, cyl(0.087, 0.087, 0.05, 24), M.pale, 0.1, Y + 0.03, 0).rotation.z = Math.PI / 2; for (const s of [-1, 1]) lead(one, M.steel, [[s * 0.21, Y, 0], [s * 0.15, Y + 0.02, 0]], 0.02); return one; };
      lead(only, M.copper, [[-1.27, Y, FRONT], [XL, Y, FRONT], [XL, Y, BACK], [XD - 0.2, Y, BACK]]); lead(only, M.copper, [[XD + 0.2, Y, BACK], [XC, Y, BACK]]); lead(only, M.copper, [[XC, Y, FRONT], [-0.73, Y, FRONT]]); lead(g, M.copper, [[XC, Y, BACK], [XR, Y, BACK], [XR, Y, FRONT], [XC, Y, FRONT]]); for (const z of [BACK, FRONT]) add(g, cyl(0.035, 0.035, 0.13, 14), M.gold, XC, 0.08, z);
      ohm(g, [XR, Y, 0.3], ZZ, 0.42, 0.07);
      half.dio = diode(only, XD, BACK, 0.08);
      for (const s of [1, -1]) decal(half.dio, 0.44, 0.17, 192, (q, w, h) => symbol(q, w, h), 0, 0.047, s * 0.22, true);
      add(half.dio, box(0.62, 0.03, 0.2), M.wood, 0, 0.03, -0.24);
      half.ends = [-1, 1].map((s) => ['p', 'n'].map((ch) => letters(only, ch, 0.17, XD + s * 0.42, 0.03, BACK + 0.17, '#2b3550', true)));   // (at each end, the letter for either way round)
      half.tracks = [track(only, [[-1.27, Y, FRONT], [XL, Y, FRONT], [XL, Y, BACK], [XC, Y, BACK]], [[XC, Y, FRONT], [-0.73, Y, FRONT]]), track(g, [[XC, Y, BACK], [XC, Y, 0.33]], [[XC, Y, 0.67], [XC, Y, FRONT]]), track(g, [[XC, Y, BACK], [XR, Y, BACK], [XR, Y, FRONT], [XC, Y, FRONT]])];
      // four diodes, two on a leg, all toward the back wire; the supply stands between the legs, joined to the middle of each
      lead(four, M.copper, [[X1, Y, BACK], [XC, Y, BACK]]); lead(four, M.copper, [[X1, Y, FRONT], [XC, Y, FRONT]]); lead(four, M.copper, [[-1.22, Y, MID], [X1, Y, MID]]); lead(four, M.copper, [[-0.68, Y, MID], [X2, Y, MID]]);
      for (const x of [X1, X2]) { lead(four, M.copper, [[x, Y, FRONT], [x, Y, MID + 0.65]]); lead(four, M.copper, [[x, Y, MID + 0.25], [x, Y, MID - 0.25]]); lead(four, M.copper, [[x, Y, MID - 0.65], [x, Y, BACK]]); for (const z of [BACK, MID, FRONT]) add(four, new T.SphereGeometry(0.03, 14, 10), M.copper, x, Y, z); }
      for (const [id, x, z] of [['D1', X1, MID - 0.45], ['D2', X2, MID - 0.45], ['D3', X1, MID + 0.45], ['D4', X2, MID + 0.45]]) { const one = diode(four, x, z, -0.03, 0.58); one.rotation.y = Math.PI / 2; decal(one, 0.4, 0.15, 192, (q, w, h) => symbol(q, w, h), 0, 0.047, 0.17, true); letters(four, id, 0.16, x - 0.215, 0.05, z, '#2b3550', true); }
      half.ways = [[[[-1.22, Y, MID], [X1, Y, MID], [X1, Y, BACK], [XC, Y, BACK]], [[XC, Y, FRONT], [X2, Y, FRONT], [X2, Y, MID], [-0.68, Y, MID]]], [[[-0.68, Y, MID], [X2, Y, MID], [X2, Y, BACK], [XC, Y, BACK]], [[XC, Y, FRONT], [X1, Y, FRONT], [X1, Y, MID], [-1.22, Y, MID]]]].map((lines) => track(four, ...lines));   // (the supply's left end the higher: D1 and D4; its right end: D2 and D3)
    }
    // the capacitor: its upper plate to the back wire, its lower to the front one
    const cap = { g: new T.Group(), wires: new T.Group(), PW: 0.5, PD: 0.34, y: [0.17, 0.52] }, SIGN = 5e-6, SIGNS = 90; rigs.half.add(cap.g, cap.wires);
    {
      const { g, PW, PD, y } = cap; add(g, box(0.62, 0.05, 0.46), M.wood, 0, 0.045, 0); for (const h of y) add(g, box(PW, 0.025, PD), M.plate, 0, h, 0); add(g, box(0.05, 0.5, 0.05), M.pale, -0.28, 0.3, 0); add(g, box(0.06, 0.03, 0.05), M.pale, -0.26, y[1], 0); add(g, cyl(0.02, 0.02, 0.1, 10), M.pale, 0, 0.11, 0);
      lead(g, M.copper, [[0, y[1], -PD / 2], [0, y[1], -0.24], [0, Y, -0.24]]); lead(g, M.copper, [[0, y[0], PD / 2], [0, Y, 0.24]]); lead(cap.wires, M.copper, [[XC, Y, BACK], [XC, Y, SLOT.z - 0.24]]); lead(cap.wires, M.copper, [[XC, Y, SLOT.z + 0.24], [XC, Y, FRONT]]);
      cap.signs = ['+', '−'].map((ch, k) => { const paint = new T.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, map: kit.canvasTexture(64, 64, (q) => { q.fillStyle = k ? '#2a5fd0' : '#d8402f'; q.beginPath(); q.arc(32, 32, 30, 0, TAU); q.fill(); q.fillStyle = '#ffffff'; q.fillRect(14, 27, 36, 10); if (!k) q.fillRect(27, 14, 10, 36); }) }), one = new T.InstancedMesh(new T.PlaneGeometry(0.07, 0.07), paint, SIGNS); one.frustumCulled = false; one.renderOrder = 9; g.add(one); return one; });
      cap.charge = (q, on) => {   // q: the upper plate's (C); the last sign grows with the part left over
        const n = Math.min(SIGNS, Math.abs(q) / SIGN), many = on && n > 0.02 ? Math.ceil(n - 1e-9) : 0, up = q > 0 ? 0 : 1;
        for (let k = 0; k < many; k++) { const x = ((k * 0.618 + 0.3) % 1 - 0.5) * (PW - 0.08), z = ((k * 0.414 + 0.5) % 1 - 0.5) * (PD - 0.06), part = Math.min(1, n - k); s3.set(part, part, part); cap.signs[up].setMatrixAt(k, m4.compose(p3.set(x, y[1] - 0.04, z), view.camera.quaternion, s3)); cap.signs[1 - up].setMatrixAt(k, m4.compose(p3.set(x, y[0] + 0.04, z), view.camera.quaternion, s3)); }
        for (const one of cap.signs) { one.count = many; one.instanceMatrix.needsUpdate = true; }
      };
      cap.g.position.copy(SPARE);
    }
    // a small oscilloscope across the resistor
    const scope = { cv: document.createElement('canvas') };
    {
      const g = new T.Group(); g.position.set(0.75, 0, -1.55); rigs.half.add(g); add(g, box(1.3, 0.86, 0.36), M.box, 0, 0.43, 0); scope.cv.width = 320; scope.cv.height = 200; scope.tex = new T.CanvasTexture(scope.cv); scope.tex.colorSpace = T.SRGBColorSpace;
      add(g, new T.PlaneGeometry(1.0, 0.625), new T.MeshBasicMaterial({ map: scope.tex }), -0.09, 0.45, 0.185, false); for (const y of [0.25, 0.45, 0.65]) add(g, cyl(0.05, 0.05, 0.04, 20), M.dark, 0.53, y, 0.19).rotation.x = Math.PI / 2;
      lead(rigs.half, M.red, [[1.28, 0.1, -1.36], [1.62, 0.05, -1.2], [1.62, 0.05, 0], [XR, Y, 0.02]], 0.009); lead(rigs.half, M.dark, [[1.34, 0.1, -1.36], [1.7, 0.05, -1.2], [1.7, 0.05, 0.6], [XR, Y, 0.58]], 0.009);
    }

    // ====================================== 1b. six LEDs on a breadboard ======================================
    const P = 0.11, CX = 0.35, TOP = 0.12, COL = { L: CX - 0.825, T: CX - 0.275, R: CX + 0.275, M: CX + 0.825 }, row = (side, k) => side * (0.165 + P * k), RAIL = 0.92;   // the columns used: the corners of the textbook's square (T, B: the supply's), and the far side of the pair
    const six = { src: meter(rigs.six, -2.05, 0, 0.0), out: new Set(), leds: {}, arrows: arrowsOf(rigs.six, 3) };
    {
      const g = rigs.six, S1 = TOP + 0.006, up = (k) => row(-1, k), dn = (k) => row(1, k); six.src.write('교류 전원', '9 V, 2 Hz');
      add(g, box(3.46, TOP, 2.14), M.pale, CX, TOP / 2, 0); add(g, box(3.46, 0.004, 0.07), M.board, CX, TOP, 0);
      const spots = []; for (let c = 0; c < 30; c++) { const x = CX + (c - 14.5) * P; for (let k = 0; k < 5; k++) spots.push([x, up(k)], [x, dn(k)]); if (c % 6 < 5) for (const z of [RAIL - P, RAIL]) spots.push([x, z], [x, -z]); }
      const holes = new T.InstancedMesh(box(0.034, 0.004, 0.034), M.hole, spots.length); spots.forEach(([x, z], k) => holes.setMatrixAt(k, m4.makeTranslation(x, TOP + 0.003, z))); g.add(holes);
      // the metal under the holes that are used, as if seen through
      const band = new T.MeshBasicMaterial({ color: '#c9a24e', transparent: true, opacity: 0.55 }), under = (x, z, w, d) => add(g, box(w, 0.003, d), band, x, TOP + 0.002, z, false, false);
      for (const x of [COL.L, COL.T, COL.R, COL.M]) for (const s of [-1, 1]) under(x, row(s, 2), 0.075, 4 * P + 0.07); under(CX, RAIL, 30 * P, 0.075);
      const hop = (x, a, b, h = 0.09) => [[x, S1, a], [x, TOP + h, a + (b - a) * 0.15], [x, TOP + h, b - (b - a) * 0.15], [x, S1, b]], flat = (x, a, b) => [[x, S1, a], [x, S1, b]];
      const wireT = [[-2.05, 0.1, -0.12], [-2.05, 0.05, -1.3], [COL.T, 0.05, -1.3], [COL.T, 0.2, -1.12], [COL.T, 0.2, up(4) - 0.05], [COL.T, S1, up(4)]], wireB = [[-2.05, 0.1, 0.12], [-2.05, 0.05, 1.3], [COL.T, 0.05, 1.3], [COL.T, 0.22, 1.12], [COL.T, 0.22, dn(4) + 0.05], [COL.T, S1, dn(4)]];
      lead(g, M.red, wireT); lead(g, M.dark, wireB); for (const [paint, way] of [[M.red, -1], [M.dark, 1]]) { lead(g, paint, [[-2.05, 0.077, 0.6 * way], [-2.05, 0.054, 1.2 * way]], 0.032); lead(g, paint, [[COL.T, 0.06, 1.29 * way], [COL.T, 0.2, 1.12 * way], [COL.T, 0.2, 0.98 * way]], 0.032); }   // (thicker there than the current's track: their colours, by which the figures call them, stay in sight)
      const jump = { L: hop(COL.L, dn(0), up(0)), R: hop(COL.R, dn(0), up(0)), M: hop(COL.M, up(0), dn(0)), rail: hop(COL.L, RAIL, dn(4)) }; for (const [id, pts] of Object.entries(jump)) lead(g, { L: M.gold, R: M.gold, M: M.gold, rail: M.steel }[id], pts, 0.016);
      const res = [[COL.M, S1, dn(3)], [COL.M, 0.23, dn(3)], [COL.M, 0.23, RAIL], [COL.M, S1, RAIL]]; lead(g, M.steel, res, 0.01); ohm(g, [COL.M, 0.23, (dn(3) + RAIL) / 2], ZZ, 0.28, 0.05);
      // each LED: from the strip its current comes from to the one it goes to
      for (const [id, from, to, side, k] of [['D1', 'L', 'T', -1, 2], ['D2', 'T', 'R', -1, 3], ['D5', 'R', 'M', -1, 2], ['D4', 'L', 'T', 1, 2], ['D3', 'T', 'R', 1, 3], ['D6', 'M', 'R', 1, 2]]) {
        const one = { g: new T.Group(), z: row(side, k), x: (COL[from] + COL[to]) / 2, way: COL[to] > COL[from] ? 1 : -1 }, w = 0.275; one.g.position.set(one.x, 0, one.z); if (one.way < 0) one.g.rotation.y = Math.PI; g.add(one.g);
        const legs = [[-w, S1, 0], [-w, 0.2, 0], [-0.035, 0.27, 0], [-0.035, 0.34, 0], [0.035, 0.34, 0], [0.035, 0.27, 0], [w, 0.2, 0], [w, S1, 0]]; lead(one.g, M.steel, legs, 0.009); one.bulb = bulb(one.g, 0, 0.34, 0, 0.085); one.track = track(one.g, legs);
        decal(g, 0.4, 0.13, 256, (q, a, h) => { q.fillStyle = 'rgba(255,255,255,0.85)'; q.fillRect(0, 0, a, h); q.fillStyle = '#2b3550'; q.font = `700 ${h * 0.7}px Georgia, serif`; q.textBaseline = 'middle'; q.fillText(id, 6, h / 2); if (one.way < 0) { q.translate(a + h * 1.15, 0); q.scale(-1, 1); } symbol(q, a, h, h * 1.15); }, one.x, TOP + 0.009, one.z + 0.17, true); six.leds[id] = one;
      }
      const pair = [flat(COL.R, up(2), up(2) - 0.001), flat(COL.M, up(2), up(0)), jump.M, flat(COL.M, dn(0), dn(3)), res, [[COL.M, S1, RAIL], [COL.L, S1, RAIL]], jump.rail];
      six.tracks = { plus: track(g, wireT, flat(COL.T, up(4), up(3)), flat(COL.R, up(3), up(2)), ...pair, flat(COL.L, dn(4), dn(2)), flat(COL.T, dn(2), dn(4)), wireB), minus: track(g, wireB, flat(COL.T, dn(4), dn(3)), flat(COL.R, dn(3), dn(0)), jump.R, flat(COL.R, up(0), up(2)), ...pair, flat(COL.L, dn(4), dn(0)), jump.L, flat(COL.L, up(0), up(2)), flat(COL.T, up(2), up(4)), wireT) };
    }
    const LED_AT = (id) => { const one = six.leds[id]; return six.out.has(id) ? V3(-0.45 + 0.32 * (Number(id[1]) - 1), -0.1, -1.62) : V3(one.x, 0, one.z); };

    // ====================================== 2. a transistor drawn large ======================================
    const PZ = 0.1, XB = -1.75, XV = 1.75, YT = 2.32, Y0 = 0.2, YB = 1.51, EDGE = [1.0, 1.45, 1.57, 2.1], WIDE = 1.1;   // EDGE: the emitter's foot, the base's two faces, the collector's top
    const panelOf = (parent, x, w, h) => { add(parent, box(w, h, 0.06), M.panel, x, h / 2 + 0.03, -0.03, true, false); for (const s of [-1, 1]) add(parent, box(0.12, 0.06, 0.7), M.wood, x + s * (w / 2 - 0.2), 0.03, 0.05); };
    // a battery standing up, and a mark at each end that changes places when it is turned over
    function battery(parent, x, y, long = 0.5) {
      const g = new T.Group(); g.position.set(x, y, PZ); parent.add(g); const cell = new T.Group(); g.add(cell); add(cell, cyl(0.1, 0.1, long, 24), M.dark, 0, 0, 0); add(cell, cyl(0.102, 0.102, long * 0.25, 24), M.gold, 0, long * 0.34, 0); add(cell, cyl(0.035, 0.035, 0.05, 14), M.steel, 0, long / 2 + 0.02, 0);
      const marks = ['+', '−'].map((ch, k) => letters(g, ch, 0.17, 0.2, 0, 0, k ? '#24345c' : '#c2352a')); return { g, set(up) { cell.rotation.z = up ? 0 : Math.PI; marks[0].position.y = (up ? 1 : -1) * (long / 2 - 0.02); marks[1].position.y = -marks[0].position.y; } };
    }
    // a switch between two contacts, its arm hinged at the first; along: from the first to the second
    function lever(parent, x, y, dir, long = 0.3) {
      const g = new T.Group(); g.position.set(x, y, PZ); g.quaternion.setFromUnitVectors(UP, dir); parent.add(g); for (const s of [-1, 1]) add(g, new T.SphereGeometry(0.035, 16, 12), M.steel, 0, s * long / 2, 0);
      const arm = new T.Group(); arm.position.y = -long / 2; g.add(arm); add(arm, cyl(0.02, 0.02, long, 10), M.copper, 0, long / 2, 0); add(arm, new T.SphereGeometry(0.04, 16, 12), M.dark, 0, long * 0.72, 0.03); return { g, set(on) { arm.rotation.z = on ? 0 : -0.65; } };
    }
    const tr = { base: meter(rigs.tr, XB, 0.72, PZ - 0.02, 0.62), six: null, arrows: arrowsOf(rigs.tr, 3) };
    {
      const g = rigs.tr, z = PZ; panelOf(g, 0, 4.3, 2.55);
      lead(g, M.copper, [[0, EDGE[3], z], [0, YT, z], [XV, YT, z], [XV, Y0, z], [0, Y0, z], [0, EDGE[0], z]]); lead(g, M.copper, [[0, Y0, z], [XB, Y0, z], [XB, 0.74, z]]); lead(g, M.copper, [[XB, 1.0, z], [XB, YB, z], [XB + 0.1, YB, z]]); lead(g, M.copper, [[XB + 0.4, YB, z], [-WIDE / 2, YB, z]]);
      tr.load = ohm(g, [XV, 1.75, z], UP, 0.42, 0.07); tr.six = battery(g, XV, 0.85); ohm(g, [-1.08, YB, z], XX, 0.32, 0.055); tr.sw = lever(g, XB + 0.25, YB, XX);
      tr.signal = new T.Group(); g.add(tr.signal); { const one = meter(tr.signal, XB + 0.25, YB - 0.16, PZ - 0.02, 0.44); tr.sig = one; }
      tr.horn = new T.Group(); tr.horn.position.set(XV, 1.75, z); g.add(tr.horn); add(tr.horn, cyl(0.24, 0.24, 0.1, 40), M.dark, 0, 0, 0).rotation.x = Math.PI / 2; add(tr.horn, new T.ConeGeometry(0.2, 0.08, 40, 1, true), mat(0xe9dcc0, { side: T.DoubleSide }), 0, 0, 0.06).rotation.x = -Math.PI / 2; add(tr.horn, new T.SphereGeometry(0.06, 20, 14), M.dark, 0, 0, 0.05);
      tr.poles = ['+', '−'].map((ch, k) => letters(g, ch, 0.17, XB + 0.42, 0, 0.012, k ? '#24345c' : '#c2352a'));
      const clear = (color) => new T.MeshStandardMaterial({ color, roughness: 1, transparent: true, opacity: 0.8, depthWrite: false, emissive: color, emissiveIntensity: 0.25 }); tr.paint = { n: clear(0xa9c8ee), p: clear(0xf2b3c0) };
      tr.blocks = [0, 1, 2].map((k) => { const one = add(g, box(WIDE, EDGE[k + 1] - EDGE[k] - 0.006, 0.3), tr.paint.n, 0, (EDGE[k] + EDGE[k + 1]) / 2, 0.17); one.renderOrder = 1; return one; });
      tr.names = ['n', 'p'].map((ch) => [0, 2].map((k) => letters(g, ch, 0.24, WIDE / 2 - 0.14, (EDGE[k] + EDGE[k + 1]) / 2, 0.33))); for (const one of tr.names.flat()) one.renderOrder = 3;
      tr.tracks = { base: track(g, [[XB, 1.0, z], [XB, YB, z], [XB + 0.1, YB, z]], [[XB + 0.1, YB, z], [-WIDE / 2, YB, z]], [[0, Y0, z], [XB, Y0, z], [XB, 0.74, z]]), main: track(g, [[0, EDGE[3], z], [0, YT, z], [XV, YT, z], [XV, Y0, z], [0, Y0, z], [0, EDGE[0], z]]) };
    }
    // The carriers. They are counted by the charge that has gone in, so their number does not hang on the screen's rate: PACE of
    // them a second for 1 mA at the emitter, and of so many, as many as the base's current is of the emitter's meet one of the base's own.
    // WAYS: where one is at an age, [until, from, to]: up the emitter, across the base, and up the collector: drawn over a strip at
    // its edge that has no carriers of its own (STRIP), or, at the most current, when that junction is not reverse biased, evenly.
    const PACE = 0.2, MOTES = 420, STRIP = 0.16, MEET = 1.1, REFILL = [0.35, 1.1], GAP = 0.1, FIRST = 0.87;   // (PACE: so few that even a slow screen, 15 pictures a second, shows which way the wires' electrons go. FIRST: so that the first meeting comes soon)
    const WAYS = [[[0.9, 1.0, 1.45], [1.3, 1.45, 1.57], [1.4, 1.57, 1.57 + STRIP], [2.14, 1.57 + STRIP, 2.1]], [[0.9, 1.0, 1.45], [1.3, 1.45, 1.57], [2.36, 1.57, 2.1]]], ageOut = (one) => (one.meets ? MEET : WAYS[one.way].at(-1)[0]);
    // wires: how many places the electrons in each wire have gone on (e: the emitter's, b: the base's, c: the collector's)
    const flowing = { list: [], count: 0, meets: FIRST, n: 0, steps: 0, met: [], t: 0, on: false, wires: { e: 0, b: 0, c: 0 } };
    const nowTr = () => { const v = vals(); return transistorAt(isSound(v) ? soundAt(clockT) : feed(), v.gain); };
    function runMotes(dt, now) {
      const F = flowing, rate = PACE * now.ie, c0 = F.count, t0 = F.t; F.t += dt; F.count += rate * dt; for (const id of ['e', 'b', 'c']) F.wires[id] += PACE * now[`i${id}`] * dt;
      for (let k = Math.floor(c0) + 1; k <= F.count; k++) {
        F.meets += now.ib / now.ie; const meets = F.meets >= 1; F.n++; const one = { born: t0 + (k - c0) / rate, meets, way: now.full ? 1 : 0, x: ((F.n * 0.618034) % 1 - 0.5) * (WIDE - 0.12), z: 0.07 + 0.2 * ((F.n * 0.414214) % 1) }; F.list.push(one);
        if (meets) { F.meets -= 1; const j = ((F.steps + F.met.length) * 2 + 3) % OWN.length; Object.assign(one, { x: OWN[j].x, z: OWN[j].z }); F.met.push({ t: one.born + MEET, j }); }   // (it goes to where one of the base's own is)
      }
      while (F.met.length && F.met[0].t < F.t - REFILL[1]) { F.met.shift(); F.steps++; } F.list = F.list.filter((one) => F.t - one.born < ageOut(one));
    }
    // begun as if it had been going on for a while, so that the picture is not empty before it is played; with no current the electrons in the wires stay where they are
    function warm() {
      const now = isDC(vals()) ? nowTr() : { ie: 0 }; Object.assign(flowing, { list: [], met: [], count: 0, meets: FIRST, n: 0, steps: 0, t: 0, on: now.ie > 0 }); if (!flowing.on) return;
      flowing.wires = { e: 0, b: FIRST - PACE * now.ib * (MEET + REFILL[0]), c: -PACE * now.ic * WAYS[now.full ? 1 : 0].at(-1)[0] }; for (let k = 0; k < 28; k++) runMotes(0.2, now);   // (so that one goes out as one comes, and as a hole is made)
    }
    const shape = { ball: new T.SphereGeometry(0.026, 12, 9), ring: new T.PlaneGeometry(0.085, 0.085) }, ringMap = kit.canvasTexture(64, 64, (g) => { g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc(32, 32, 25, 0, TAU); g.fill(); g.strokeStyle = INK.hole; g.lineWidth = 7; g.setLineDash([9, 6]); g.beginPath(); g.arc(32, 32, 26, 0, TAU); g.stroke(); });
    const motes = {}; for (const [id, geo, paint] of [['e', shape.ball, { color: INK.e }], ['h', shape.ring, { map: ringMap, depthWrite: false }], ['e0', shape.ball, { color: INK.e, opacity: 0.35 }], ['h0', shape.ring, { map: ringMap, opacity: 0.4, depthWrite: false }]]) { const one = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ transparent: true, ...paint }), MOTES); one.frustumCulled = false; one.renderOrder = 2; rigs.tr.add(one); motes[id] = one; }
    const spark = add(rigs.tr, new T.RingGeometry(0.7, 1, 28), new T.MeshBasicMaterial({ color: GOLD, transparent: true, depthTest: false }), 0, 0, 0.34, false, false); spark.renderOrder = 11;
    // the carriers the blocks have of their own: the emitter's, the base's in a row (OWN), and the collector's, clear of the strip (u: how far up what is left)
    const spread = (n, k) => Array.from({ length: n }, (_, j) => ({ x: ((j * 0.7549 + 0.4) % 1 - 0.5) * (WIDE - 0.12), u: (j * 0.5698 + 0.2) % 1, z: 0.06 + 0.2 * ((j * 0.3819) % 1), k })), REST = [...spread(24, 0), ...spread(20, 2)];
    const OWN = Array.from({ length: 5 }, (_, j) => ({ x: ((j + 0.5) / 5 - 0.5) * (WIDE - 0.12), z: 0.06 + 0.2 * ((j * 0.3819) % 1) }));
    // the wires, each from the transistor outward to where the three come together; the switch's place in the base's
    const LINES = { e: [[0, EDGE[0]], [0, Y0]], c: [[0, EDGE[3]], [0, YT], [XV, YT], [XV, Y0], [0, Y0]], b: [[-WIDE / 2, YB], [XB, YB], [XB, Y0], [0, Y0]] }, OPEN = [XB + 0.1, XB + 0.4];
    const longOf = (pts) => pts.slice(1).reduce((sum, [x, y], k) => sum + Math.hypot(x - pts[k][0], y - pts[k][1]), 0), alongLine = (pts, s) => { for (let k = 1; k < pts.length; k++) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], long = Math.hypot(x1 - x0, y1 - y0); if (s <= long) return [x0 + (x1 - x0) * s / long, y0 + (y1 - y0) * s / long]; s -= long; } return pts.at(-1); };
    function drawMotes(on) {
      const v = vals(), n = { e: 0, h: 0, e0: 0, h0: 0 }, npn = v.kind === 'npn', main = npn ? 'e' : 'h', other = npn ? 'h' : 'e', F = flowing, full = nowTr().full;
      const put = (id, x, y, z, k = 1) => { if (n[id] < MOTES) motes[id].setMatrixAt(n[id]++, m4.compose(p3.set(x, y, z), id[0] === 'h' ? view.camera.quaternion : NONE, s3.set(k, k, k))); };
      const ease = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); }, now = F.met.find((one) => F.t >= one.t), next = F.met.find((one) => F.t < one.t && F.t > one.t - 0.4);
      if (on) {
        for (const r of REST) { const lo = EDGE[r.k] + (r.k === 2 && !full ? STRIP : 0.05), hi = EDGE[r.k + 1] - 0.05; put(main + '0', r.x, lo + r.u * (hi - lo), r.z); }
        // the base's own: one is gone when it is met; then those between it and the wire each go on by one place, and one is made anew at the wire's end
        const since = now ? F.t - now.t : 0, w = ease((since - REFILL[0]) / (REFILL[1] - REFILL[0])), edge = { x: -WIDE / 2, z: PZ };
        OWN.forEach((one, j) => { if (!now || j > now.j) put(other + (next?.j === j ? '' : '0'), one.x, YB, one.z); else if (since >= REFILL[0]) { const a = OWN[j - 1] || edge; put(other + '0', a.x + (one.x - a.x) * w, YB, a.z + (one.z - a.z) * w); } else if (j < now.j) put(other + '0', one.x, YB, one.z); });
        for (const one of F.list) {
          const age = F.t - one.born, way = WAYS[one.way], k = way.findIndex(([until]) => age < until); if (k < 0) continue; const [until, a, b] = way[k], from = k ? way[k - 1][0] : 0, y = a + (b - a) * (age - from) / (until - from), out = Math.min(1, (y - EDGE[0]) / 0.1, (EDGE[3] - y) / 0.1);
          put(main, one.x * out, y, PZ + (one.z - PZ) * out);
        }
        // in the wires only electrons move. They are there all along, evenly, and go the faster the larger the current: by one place for each that crosses the wire's end
        for (const [id, pts] of Object.entries(LINES)) {
          const outward = npn === (id !== 'e'), at = ((F.wires[id] % 1) + 1) % 1, long = longOf(pts);
          for (let s = (outward ? at : 1 - at) * GAP; s < long; s += GAP) { const [x, y] = alongLine(pts, s); if (id === 'b' && !v.sw && y > YB - 1e-6 && x > OPEN[0] && x < OPEN[1]) continue; put('e', x, y, PZ + 0.03, 0.8); }
        }
      }
      for (const [id, one] of Object.entries(motes)) { one.count = n[id]; one.instanceMatrix.needsUpdate = true; }
      const u = now ? (F.t - now.t) / 0.6 : 1; spark.visible = on && u < 1; if (spark.visible) { spark.position.set(OWN[now.j].x, YB, 0.34); spark.scale.setScalar(0.04 + 0.08 * u); spark.material.opacity = 1 - u; }
    }

    // ====================================== 3. logic circuits ======================================
    const LT = 2.05, LB = 0.3, LX = -1.85, LR = -1.25, logic = { bat: battery(rigs.logic, LX, 1.15), gates: {}, tray: new T.Group() }; logic.bat.set(true); panelOf(rigs.logic, 0.05, 4.6, 2.45);
    ohm(rigs.logic, [LR, LT, PZ], XX, 0.4, 0.06); lead(rigs.logic, M.copper, [[LX, 1.4, PZ], [LX, LT, PZ], [LR, LT, PZ]]); lead(rigs.logic, M.copper, [[LX, 0.9, PZ], [LX, LB, PZ]]);
    // a transistor of the usual size of the board: the collector above, the emitter below, the base to the side (dir)
    function little(parent, x, y, dir) {
      const g = new T.Group(); g.position.set(x, y, PZ); parent.add(g); const body = add(g, cyl(0.13, 0.13, 0.2, 28, 1), M.black, 0, 0, 0); body.scale.z = 0.7; lead(g, M.steel, [[0, 0.24, 0], [0, 0.1, 0]], 0.014); lead(g, M.steel, [[0, -0.1, 0], [0, -0.24, 0]], 0.014); lead(g, M.steel, [[dir * 0.12, 0, 0], [dir * 0.24, 0, 0]], 0.014);
      letters(g, 'C', 0.12, -dir * 0.09, 0.19, 0); letters(g, 'B', 0.12, dir * 0.2, 0.1, 0); letters(g, 'E', 0.12, -dir * 0.09, -0.19, 0); return g;
    }
    // an LED on the panel, its symbol beside it; way: the current's
    function panelLED(parent, x, y, way) { const one = bulb(parent, x, y, PZ, 0.1, true), flat = Math.abs(way.x) > 0.5, d = decal(parent, 0.34, 0.15, 128, (g, w, h) => symbol(g, w, h), x + (flat ? 0 : 0.27), y + (flat ? -0.24 : 0), 0.012); if (!flat) d.rotation.z = -Math.PI / 2; return { ...one, at: V3(x, y, PZ) }; }
    // each gate's own: { led, spots: where A and B stand, set, tracks: [set, current of the state] }
    function gateOf(plan) {
      const g = new T.Group(); rigs.logic.add(g); const one = { g, spots: {}, tracks: [] }, z = PZ, at = (pts) => pts.map(([x, y]) => [x, y, z]);
      for (const pts of plan.wires) lead(g, M.copper, at(pts)); one.led = panelLED(g, ...plan.led); if (plan.ohm) ohm(g, [...plan.ohm, z], UP, 0.3, 0.05); for (const [pts, of] of plan.ways) one.tracks.push([track(g, at(pts)), of]);
      for (const [key, [x, y, kx]] of Object.entries(plan.spots)) {
        const dir = Math.sign(kx - x), spot = one.spots[key] = { x, y, kx, sw: lever(g, x, y, UP, 0.48), tr: new T.Group(), arrow: arrowsOf(g, 1)[0] }; g.add(spot.tr); little(spot.tr, x, y, dir);
        spot.key = meter(spot.tr, kx, y - 0.15, z - 0.02, 0.42); lead(spot.tr, M.copper, at([[x + dir * 0.24, y], [kx - dir * 0.21, y]])); ohm(spot.tr, [x + dir * 0.45, y, z], XX, 0.18, 0.035); spot.way = track(spot.tr, at([[kx - dir * 0.21, y], [x + dir * 0.12, y]]));
      }
      one.arrow = arrowsOf(g, 1)[0]; if (plan.ohm) one.down = arrowsOf(g, 1)[0]; if (plan.over) { one.over = arrowsOf(g, 1)[0]; one.overX = plan.over; } if (plan.ohm) add(g, new T.SphereGeometry(0.045, 16, 12), M.copper, plan.led[0], LT, PZ); one.foot = plan.foot ?? -0.72; return one;
    }
    {
      const top = [[LX, 1.4], [LX, LT]], low = [[LX, LB], [LX, 0.9]];
      logic.gates.and = gateOf({ led: [-0.65, LT, XX], spots: { a: [0.4, 1.5, 1.35], b: [0.4, 0.78, 1.35] },
        wires: [[[LR, LT], [0.4, LT], [0.4, 1.74]], [[0.4, 1.26], [0.4, 1.02]], [[0.4, 0.54], [0.4, LB], [LX, LB]]], ways: [[[...top, [0.4, LT], [0.4, 0.54]], (s) => s.led], [[[0.4, 0.54], [0.4, LB], ...low], (s) => s.led + s.bb]] });   // (a base's current goes back to the battery too)
      logic.gates.or = gateOf({ led: [-0.65, LT, XX], spots: { a: [0.3, 1.15, -0.65], b: [0.95, 1.15, 1.9] },
        wires: [[[LR, LT], [0.95, LT], [0.95, 1.39]], [[0.3, LT], [0.3, 1.39]], [[0.3, 0.91], [0.3, LB]], [[0.95, 0.91], [0.95, LB], [LX, LB]]], ways: [[[...top, [0.3, LT]], (s) => s.all], [[[0.3, LT], [0.3, LB]], (s) => s.a], [[[0.3, LT], [0.95, LT], [0.95, LB], [0.3, LB]], (s) => s.b], [[[0.3, LB], ...low], (s) => s.all]] });
      logic.gates.not = gateOf({ led: [-0.35, 0.85, UP.clone().negate()], ohm: [-0.35, 1.5], spots: { a: [0.7, 1.15, 1.65] },
        wires: [[[LR, LT], [0.7, LT], [0.7, 1.39]], [[-0.35, LT], [-0.35, LB]], [[0.7, 0.91], [0.7, LB], [LX, LB]]], ways: [[[...top, [-0.35, LT]], (s) => s.all], [[[-0.35, LT], [-0.35, LB]], (s) => s.led], [[[-0.35, LT], [0.7, LT], [0.7, LB], [-0.35, LB]], (s) => s.a], [[[-0.35, LB], ...low], (s) => s.all]] });
      const beside = (x) => ({ led: [x, 0.85, UP.clone().negate()], ohm: [x, 1.5] });
      logic.gates.nand = gateOf({ ...beside(-0.35), over: 0.12, spots: { a: [0.6, 1.5, 1.55], b: [0.6, 0.78, 1.55] },
        wires: [[[LR, LT], [0.6, LT], [0.6, 1.74]], [[-0.35, LT], [-0.35, LB]], [[0.6, 1.26], [0.6, 1.02]], [[0.6, 0.54], [0.6, LB], [LX, LB]]], ways: [[[...top, [-0.35, LT]], (s) => s.all], [[[-0.35, LT], [-0.35, LB]], (s) => s.led], [[[-0.35, LT], [0.6, LT], [0.6, LB], [-0.35, LB]], (s) => s.a], [[[-0.35, LB], ...low], (s) => s.all]] });
      logic.gates.nor = gateOf({ ...beside(-0.8), foot: -1.3, spots: { a: [0.75, 1.15, -0.1], b: [1.15, 1.15, 1.98] },
        wires: [[[LR, LT], [1.15, LT], [1.15, 1.39]], [[-0.8, LT], [-0.8, LB]], [[0.75, LT], [0.75, 1.39]], [[0.75, 0.91], [0.75, LB]], [[1.15, 0.91], [1.15, LB], [LX, LB]]], ways: [[[...top, [-0.8, LT]], (s) => s.all], [[[-0.8, LT], [-0.8, LB]], (s) => s.led], [[[-0.8, LT], [0.75, LT]], (s) => s.a + s.b], [[[0.75, LT], [0.75, LB]], (s) => s.a], [[[0.75, LT], [1.15, LT], [1.15, LB], [0.75, LB]], (s) => s.b], [[[0.75, LB], [-0.8, LB]], (s) => s.a + s.b], [[[-0.8, LB], ...low], (s) => s.all]] });
      // the other device, on a tray before the panel
      const t = logic.tray; rigs.logic.add(t); add(t, box(0.9, 0.05, 0.4), M.wood, 0, 0.025, 0); logic.spare = { switch: new T.Group(), tr: new T.Group() }; logic.pairs = [-0.2, 0.2].map((x) => { const one = [new T.Group(), little(logic.spare.tr, x, 0.3, 1)], s = lever(one[0], x, 0.3, UP, 0.36); logic.spare.switch.add(one[0]); s.g.position.z = 0; s.set(false); add(one[0], box(0.34, 0.48, 0.03), M.panel, x + 0.08, 0.29, -0.05); one[1].position.z = 0; return one; }); t.add(logic.spare.switch, logic.spare.tr);
    }
    const TRAY = V3(1.6, 0, 0.85); logic.tray.position.copy(TRAY);

    // ====================================== the state ======================================
    let clockT = 0, wave = null, most = 0, steady = 0, per = PER1, pulls = [[0, new Set()]], biases = [[0, 0]], feeds = [[0, 0]];   // most: the largest current of the diode (mA). pulls: [from when, the LEDs out]. biases: [from when, the bias (V)], feeds: the steady voltage of the base's circuit: the graphs keep what went before
    const dropOf = (v) => DROP.silicon * (isFull(v) ? 2 : 1), PERS = [PER1, 10, 20, 40, 80];
    function setWave() {   // (steady: the diode's largest current once the first charging is over. per: mA for 1 cm of an arrow, of PERS the first with which the longest has room: the diode's wire is 15 cm, the capacitor's 11)
      const v = vals(), peak = (from) => { let m = 0; for (let k = 0; k <= 800; k++) m = Math.max(m, wave.at((from + k / 400) / v.f1).iD); return Math.max(m, wave.at(wave.begins(from * (isFull(v) ? 2 : 1))).iD); }; wave = createRectifier({ V: v.v1, f: v.f1, R: v.r1, C: v.cap ? v.c1 : 0, flip: v.flip, full: isFull(v) }); most = peak(0); steady = peak(4);
      per = PERS.find((x) => most / x <= (isFull(v) ? 7 : 12)) || PERS.at(-1);
    }
    const outAt = (t) => { let o = pulls[0][1]; for (const [from, x] of pulls) if (from <= t + 1e-9) o = x; return o; };
    const since = (list, t) => { let b = list[0][1]; for (const [from, x] of list) if (from <= t + 1e-9) b = x; return b; }, biasAt = (t) => since(biases, t), feed = () => { const v = vals(); return v.sw ? (v.turn ? -v.vb : v.vb) : 0; }, put0 = (list, x) => { while (list.length && list.at(-1)[0] >= clockT - 1e-9) list.pop(); list.push([clockT, x]); if (list[0][0] > 0) list.unshift([0, x]); }, soundAt = (t) => biasAt(t) + vals().amp * Math.sin(TAU * TR.f * t / SLOW2);
    const inputOf = () => { const v = vals(); return ctx.advanced && isAny(v) ? v.va : v.a ? LOGIC.V : 0; }, between = () => { const x = inputOf(); return x > LOW + 1e-9 && x < HIGH - 1e-9; };   // (the voltage of input A; between: neither 0 nor 1)
    const nowLogic = () => { const v = vals(); return isAny(v) ? notAt(inputOf()) : logicAt(v.gate, v.a, v.b, v.dev === 'tr'); };
    const levels = new Map();   // NOT's output against the input's voltage, as far as tried
    const noteLevel = () => { if (isAny(vals())) levels.set(inputOf().toFixed(1), [inputOf(), nowLogic().u]); };
    const tried = new Map();   // what has been tried with a steady voltage, for the graphs: { v, ib, ic, gain }
    const note = () => { if (!isDC(vals())) return; const { ib, ic, full } = nowTr(), one = fresh.satQ, v = Math.max(0, feed()), { gain } = vals(); tried.set(`${v.toFixed(1)}|${gain}`, { v, ib, ic, gain }); if (full) fresh.limQ?.gains.add(gain); if (fresh.vceQ) { if (ib > fresh.vceQ.ib + 1e-9 && ic > fresh.vceQ.ic + 1e-9) fresh.vceQ.seen = true; Object.assign(fresh.vceQ, { ib, ic }); } if (one) { if (ib && !full) one.low = true; else if (full && one.low) one.seen = true; } };   // (satQ: seen to have gone up into the limit)
    function noteAsked() {   // what has been set since a prediction was made: A alone at 1; A gone from 0 to 1
      const v = vals(); if (!isLogic(v)) return; noteLevel(); if (fresh.midQ && isAny(v) && Math.abs(inputOf() - 2) < 0.05) fresh.midQ.seen = true; for (const id of ['outQ', 'invQ']) if (fresh[id] && v.a && (v.gate === 'not' ? id === 'invQ' : id === 'outQ' && !v.b)) fresh[id].seen = true;
      if (fresh.batQ && v.gate === 'not') { if (!v.a) { if (!between()) fresh.batQ.low = true; } else if (fresh.batQ.low) fresh.batQ.seen = true; }
    }
    function noteTruth() {   // the combination on show goes into the table, in the order of 0 and 1
      const v = vals(); if (!isLogic(v) || between()) return; const real = v.dev === 'tr', any = ctx.advanced && isAny(v), F = nowLogic().led > 0, say = (x) => `${+x} (${any ? (x ? `${HIGH} V 이상` : `${LOW} V 이하`) : real ? (x ? '6 V' : '0 V') : x ? '닫힘' : '열림'})`, line = [say(v.a), v.gate === 'not' ? '–' : say(v.b), `${+F} (${F ? '켜짐' : '꺼짐'})`], t = ctx.tables.truth;
      if (t.rows.some((r) => r.join() === line.join())) return; const all = [...t.rows, line].sort((p, q) => (p[0] + p[1] < q[0] + q[1] ? -1 : 1)); t.rows.length = 0; t.rows.push(...all.slice(0, -1)); t.add(all.at(-1));
    }
    // ---------- predictions: told only by what has been seen since they were made (fresh: { from }: since when) ----------
    let fresh = {}, due = null, told = 0;   // (told: until when the answer before stays on the screen; the next waits)
    const PERIOD6 = 1 / BRIDGE.f, PERIOD3 = SLOW2 / TR.f;
    function ask() {
      const v = vals(); if (due || performance.now() < told) return; const open = (id) => v[id] && !answers[id] && fresh[id], seen = (id, long) => open(id) && clockT - fresh[id].from >= long - 1e-9;
      if (isDio(v) && v.cap && seen('capQ', SLOW1 / v.f1) && !wave.at(clockT / SLOW1).on) due = { id: 'capQ', answer: 'cap' };
      if (isFull(v) && !v.cap && seen('fullQ', SLOW1 / v.f1)) due = { id: 'fullQ', answer: 'two' };
      if (isDio(v) && v.cap && seen('peakQ', SLOW1 / v.f1)) { const one = fresh.peakQ, key = `${v.circuit}|${v.v1}|${v.r1}|${v.f1}`; if (one.key !== key) Object.assign(one, { key, least: v.c1 }); if (v.c1 > one.least) due = { id: 'peakQ', answer: 'more' }; else one.least = v.c1; }   // (a smaller one seen first, all else the same)
      if (isSix(v) && !six.out.size && seen('sixQ', PERIOD6)) due = { id: 'sixQ', answer: 'one' };
      if (isDC(v) && open('satQ') && fresh.satQ.seen) due = { id: 'satQ', answer: 'stop' };
      if (isDC(v)) { if (!due && open('vceQ') && fresh.vceQ.seen) due = { id: 'vceQ', answer: 'down' }; if (!due && open('limQ') && fresh.limQ.gains.size > 1) due = { id: 'limQ', answer: 'same' }; }
      if (isSound(v) && fresh.srcQ?.shown != null && open('srcQ') && clockT - fresh.srcQ.shown >= PERIOD3 - 1e-9) due = { id: 'srcQ', answer: 'six' };
      if (isLogic(v)) for (const [id, answer] of [['midQ', 'dim'], ['outQ', ['and', 'nor'].includes(v.gate) ? '0' : '1'], ['invQ', '0'], ['batQ', 'more']]) if (!due && open(id) && fresh[id].seen) due = { id, answer };
      if (isSix(v) && six.out.size === 1 && six.out.has('D2') && seen('pullQ', PERIOD6)) due = { id: 'pullQ', answer: 'half' };
    }
    const sayAt = () => (isDio(vals()) ? V3(0, 1.0, -0.9) : isTr(vals()) ? V3(0, 2.62, PZ) : isLogic(vals()) ? (tall() && !flow.panelBox() ? V3(0.05, -0.55, 1.9) : V3(0.1, 2.28, PZ)) : V3(CX, 0.75, -0.9));
    function tellDue() {
      const { id, answer } = due, mine = vals()[id]; due = null; if (!mine) return; answers[id] = answer; delete fresh[id]; told = performance.now() + 3500;
      ctx.set(id, mine);   // (set again: an open panel is drawn with the answer marked)
      flow.say(`${mine === answer ? '예측이 맞았습니다' : '예측과 다릅니다'}${{ capQ: ' (축전기가 방전하며 전류를 흐르게 합니다)', fullQ: ' (두 방향의 전압을 모두 이용합니다)', peakQ: ' (더 짧은 동안에 채웁니다)', sixQ: ' (D6에는 순방향 바이어스가 걸리지 않습니다)', pullQ: ' (D2를 지나던 길만 끊어집니다)', satQ: ' (6 V ÷ 200 Ω = 30 mA가 한계입니다)', srcQ: ' (소리 신호는 그 에너지를 조절합니다)', vceQ: ' (200 Ω에 걸리는 전압이 커집니다)', limQ: ' (6 V와 200 Ω이 정합니다)', midQ: ' (16 mA에서 5.6 mA로 줄어듭니다)', outQ: { and: ' (B에서 길이 끊어져 있습니다)', or: ' (A를 지나는 길이 이어집니다)', nand: ' (옆의 길이 B에서 끊어져 LED로 흐릅니다)', nor: ' (전류가 A 쪽 길로만 흐릅니다)' }[vals().gate], invQ: ' (전류가 A 쪽 길로만 흐릅니다)', batQ: ` (16 mA → ${vals().dev === 'tr' ? fix(30 + nowLogic().ba, 2) : '30'} mA, LED로는 흐르지 않습니다)` }[id]}`, sayAt(), 3.5);
    }
    function forget() { due = null; fresh = {}; told = 0; for (const id of Object.keys(answers)) { answers[id] = ''; if (vals()[id]) flow.set(id, ''); } }
    // ---------- the tables ----------
    const put = (id, row) => { const t = ctx.tables[id], last = t.rows.at(-1); t.add(row, !!last && last.join() === row.join()); };   // (the same again: not a new line)
    function record1() {
      const v = vals(); if (clockT / SLOW1 < 2 / v.f1 - 1e-9) { flow.say('두 주기 넘게 재생한 뒤에 기록해 주세요', sayAt(), 2); return; }
      const ends = wave.span().map((x) => (x < 0.005 ? '0' : `${v.flip ? '−' : ''}${fix(x, 2)}`)); if (v.flip) ends.reverse(); put('log1', [whole(v.v1), isFull(v) ? '네 개' : v.flip ? '뒤집음' : '그대로', v.cap ? `${v.c1} μF` : '없음', whole(v.r1), String(v.f1), ends.join(' ~ '), fix(steady, 1)]);
    }
    function record6() {
      if (clockT - pulls.at(-1)[0] < PERIOD6 - 1e-9) { flow.say('한 주기(0.5 s) 넘게 재생한 뒤에 기록해 주세요', sayAt(), 2); return; }
      const lit = [1, 3].map((k) => bridgeAt(PERIOD6 * k / 4, six.out).lit), n = lit.filter((x) => x.length).length; put('log6', [[...six.out].sort().join(', ') || '없음', ...lit.map((x) => x.join(' → ') || '모두 꺼짐'), ['흐르지 않음', '한 방향, 한 주기에 한 번', '한 방향, 한 주기에 두 번'][n]]);
    }
    function record2() { const v = vals(), { ib, ic, ie, out } = figures(); put('log2', [String(v.gain), v.sw ? `${v.turn && v.vb ? '−' : ''}${fix(v.vb, 1)}` : '스위치 열림', ib, ic, ie, out]); }
    function record3() {
      if (clockT - biases.at(-1)[0] < PERIOD3 - 1e-9) { flow.say('한 주기(2.5 ms) 넘게 재생한 뒤에 기록해 주세요', sayAt(), 2); return; }
      const { bias: b, amp, gain } = vals(), [lo, hi] = [b - amp, b + amp].map((x) => transistorAt(x, gain)), num = (x, d) => (x ? fix(x, d) : '0'), range = (id, d) => (hi[id] ? `${num(lo[id], d)} ~ ${num(hi[id], d)}` : '0'), outs = [hi, lo].map((x) => fix(outputAt(x.ic), 2)), cut = b - amp < TR.be - 1e-9;
      put('log3', [String(gain), fix(amp, 1), fix(b, 1), range('ib', 2), range('ic', 1), hi.ic ? outs.join(' ~ ') : outs[0], !hi.ic ? '전류가 흐르지 않음' : lo.full ? '전류가 변하지 않음' : cut && hi.full ? '양쪽이 잘림' : cut ? '아래쪽이 잘림' : hi.full ? '위쪽이 잘림' : '전체가 커짐']);
    }
    ctx.on('action', (id) => ({ rec1: record1, rec2: record2, rec3: record3, rec6: record6 })[id]?.());
    // ---------- the signal heard (off at first): a note with the shape of the speaker's current, as strong as it changes ----------
    // straight to the speaker it still comes through the 10 kΩ; the loudness of both goes as the current, by one measure
    const LOUD = 0.03, rawOf = () => vals().amp / (TR.Rb + TR.Rc), sound = { ac: null, osc: null, gain: null, key: '' };   // (LOUD: per mA. rawOf: mA)
    function wake() {   // (from a press only: a browser lets no sound start otherwise)
      if (!sound.ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const ac = sound.ac = new AC(); sound.osc = ac.createOscillator(); sound.gain = ac.createGain(); sound.osc.frequency.value = TR.f; sound.gain.gain.value = 0; sound.osc.connect(sound.gain); sound.gain.connect(ac.destination); sound.osc.start(); }
      if (sound.ac.state !== 'running') sound.ac.resume().catch(() => {});
    }
    function listen() {
      if (!sound.ac) return; const v = vals(), how = isSound(v) && !document.hidden ? v.hear : 'off', key = how === 'off' ? how : [how, v.amp, how === 'amp' ? `${v.bias}|${v.gain}` : ''].join('|'); if (key === sound.key) return; sound.key = key; if (how !== 'off') sound.osc.setPeriodicWave(noteOf(how, v.bias)); sound.gain.gain.setTargetAtTime(how === 'off' ? 0 : LOUD, sound.ac.currentTime, 0.02);
    }
    function noteOf(how, b) {   // its harmonics (the steady part of the current makes no sound)
      const N = 512, H = 40, re = new Float32Array(H + 1), im = new Float32Array(H + 1); for (let k = 0; k < N; k++) { const p = TAU * k / N, y = how === 'raw' ? rawOf() * Math.sin(p) : transistorAt(b + vals().amp * Math.sin(p), vals().gain).ic; for (let n = 1; n <= H; n++) { re[n] += 2 / N * y * Math.cos(n * p); im[n] += 2 / N * y * Math.sin(n * p); } }
      return sound.ac.createPeriodicWave(re, im, { disableNormalization: true });
    }
    document.addEventListener('visibilitychange', listen);
    ctx.on('tick', (t, dt) => { clockT = t; moved = true; if (dt && isDC(vals())) runMotes(dt, nowTr()); });
    const spec = Object.fromEntries(Object.values(ctx.spec.menus).flat().map((item) => [item.id, item]));
    function again0() { clockT = 0; ctx.seek(0); biases = [[0, vals().bias]]; feeds = [[0, feed()]]; pulls = [[0, new Set(six.out)]]; for (const one of Object.values(fresh)) { one.from = 0; one.shown = null; } setWave(); moved = true; }   // from the start of its time, playing on if it was

    // ====================================== framing ======================================
    const FRAMES = { half: [-0.05, 0.4, 2.05, 1.3, 0.1, 0.98, 0.12], six: [-0.15, 0.2, 2.3, 1.4, 0.05, 0.8, 0.28], tr: [0, 1.25, 2.3, 1.4, 0.1, 1.38, 0.22], logic: [0.05, 1.15, 2.4, 1.4, 0.1, 1.36, 0.22] }, place = () => { const v = vals(); return isDio(v) ? 'half' : isSix(v) ? 'six' : v.scene; }, spareAt = () => (isFull(vals()) ? SPARE4 : SPARE);   // (the circuits of one diode and of four stand on the same board)
    function frame() {
      const [x, y, w, h, theta, phi, up] = FRAMES[place()], rise = up + (isFull(vals()) ? 0.15 : 0), H = view.renderer.domElement.clientHeight || innerHeight, k = S.upward();
      if (tall()) { const r = Math.max((w + (isRect(vals()) ? 0.2 : 0)) / S.across(), h * 1.7 / k); view.look({ target: [x, y - rise * r * k, 0], r: r / 1.3, theta, phi }); return; }   // (rise: higher on the screen, so that the menu's button hides nothing that is worked, nor one of the four diodes)
      const top = 1 - 130 / H, low = -1 + 200 / H, r = Math.max(2 * h / (top - low) / k, w / S.across()); view.look({ target: [x, y - (top + low) / 2 * r * k, 0], r, theta, phi });
    }
    // ====================================== the frame's events ======================================
    function wipe() { flow.hush(); ctx.setPlaying(false); again0(); warm(); }
    const flow = createFlow({ ctx, T, stage: S, view, names: L, tip: L.tip, again: () => { moved = true; }, on: {
      scene() { forget(); flow.set('hear', 'off'); flow.set('va', vals().a ? LOGIC.V : 0); listen(); grab = null; six.out.clear(); tried.clear(); levels.clear(); ctx.tables.truth.clear(); wipe(); ctx.setPlayable(!isLogic(vals())); frame(); note(); noteTruth(); noteLevel(); },
      change(id) {
        if (id in answers) { if (due?.id === id) due = null; answers[id] = ''; delete fresh[id]; if (vals()[id]) fresh[id] = { from: clockT, low: id === 'batQ' ? !vals().a && !between() : id === 'satQ' && nowTr().ib > 0 && !nowTr().full, gains: new Set(isDC(vals()) && nowTr().full ? [vals().gain] : []), ib: nowTr().ib, ic: nowTr().ic }; if (id === 'srcQ' && vals()[id]) flow.say('재생하며 "1초 동안의 에너지"를 열어 보세요', sayAt(), 2.5); return; }
        if (id === 'circuit') { forget(); six.out.clear(); wipe(); frame(); } if (['v1', 'flip', 'cap', 'c1', 'r1', 'f1'].includes(id)) again0();
        if (id === 'hear' && vals().hear !== 'off') wake(); if (id === 'use') { forget(); flow.set('hear', 'off'); wipe(); note(); } if (id === 'hear' || id === 'bias' || id === 'use') listen(); if (id === 'kind') warm(); if (['vb', 'sw', 'turn'].includes(id)) { put0(feeds, feed()); if (!flow.isPlaying() || flowing.on !== nowTr().ie > 0) warm(); note(); }
        if (id === 'gain' || id === 'amp') { again0(); if (!flow.isPlaying()) warm(); note(); listen(); }
        if (id === 'bias') { put0(biases, vals().bias); if (fresh.srcQ) fresh.srcQ.shown = null; }
        if (id === 'va') { const v = vals(), a = v.va >= HIGH - 1e-9; flow.set('a', a); }   // (input A and its voltage go together)
        else if (['a', 'gate', 'dev'].includes(id)) { if (id === 'a' && isAny(vals()) && ctx.advanced && ctx.locked.has('va')) flow.set('a', !vals().a); else flow.set('va', vals().a ? LOGIC.V : 0); }
        if (id === 'gate') forget(); if (id === 'gate' || id === 'dev') ctx.tables.truth.clear(); if (['a', 'b', 'va'].includes(id)) noteAsked(); if (['gate', 'dev', 'a', 'b', 'va'].includes(id)) { noteTruth(); noteLevel(); }
      },
      mode(advanced) {   // what belongs to the advanced mode alone is let go, and what was found with it
        const v = vals(), here = isDio(v) ? ['c1', 'r1', 'f1'] : isTr(v) ? ['gain', 'amp'] : [], other = !advanced && here.some((id) => v[id] !== PLAIN[id]);
        if (!advanced) {
          for (const item of Object.values(ctx.spec.menus).flat()) if (item.advanced && item.id in answers) { answers[item.id] = ''; delete fresh[item.id]; if (due?.id === item.id) due = null; flow.set(item.id, ''); }
          for (const [id, x] of Object.entries(PLAIN)) flow.set(id, x); for (const [key, one] of tried) if (one.gain !== PLAIN.gain) tried.delete(key);
          for (const [id, plain] of [['log1', (l) => l[1] !== '네 개' && ['없음', `${PLAIN.c1} μF`].includes(l[2]) && l[3] === '1' && l[4] === '100'], ['log2', (l) => l[0] === '100'], ['log3', (l) => l[0] === '100' && l[1] === '0.8']]) { const t = ctx.tables[id], rows = t.rows.filter(plain); if (rows.length < t.rows.length) { t.clear(); for (const l of rows) t.add(l); } }
          levels.clear(); if (other) wipe(); listen();
        }
        if (isAny(v)) ctx.tables.truth.clear(); flow.set('va', vals().a ? LOGIC.V : 0); noteTruth(); noteLevel();   // (its lines are written otherwise in the other mode)
        setWave(); note(); flow.restore(); moved = true;
      },
      reset() { forget(); listen(); grab = null; six.out.clear(); tried.clear(); levels.clear(); ctx.tables.truth.clear(); wipe(); note(); noteTruth(); noteLevel(); },
    } });
    setWave(); warm();

    // ====================================== handling ======================================
    let grab = null; const hit = V3(), seg = [V3(), V3()], level = new T.Plane(UP, -0.3), front = new T.Plane(ZZ, -0.3);
    const near = (r, a, b = a) => Math.sqrt(Math.max(0, r.distanceSqToSegment(seg[0].set(...a), seg[1].set(...b))));
    view.setTool({
      pick(r) {
        const v = vals(), list = [];
        if (isDio(v)) { if (isHalf(v)) list.push({ id: 'flip', d: near(r, [XD - 0.2, 0.12, BACK], [XD + 0.2, 0.12, BACK]) - 0.16, at: V3(XD, 0.3, BACK) }); const p = cap.g.position; list.push({ id: 'cap', d: near(r, [p.x - 0.15, 0.35, p.z], [p.x + 0.15, 0.35, p.z]) - 0.2 }); const q = half.src.g.position; list.push({ id: 'v1', d: near(r, [q.x, 0.16, q.z], [q.x, 0.16, q.z]) - 0.24, dir: XX, at: V3(q.x, 0.4, q.z), per: 0.08 }); }
        if (isSix(v)) for (const [id, one] of Object.entries(six.leds)) { const p = one.g.position; list.push({ id: 'led', led: id, d: near(r, [p.x, p.y + 0.3, p.z], [p.x, p.y + 0.5, p.z]) - 0.12 }); }
        if (isTr(v)) { list.push({ id: isDC(v) ? 'vb' : 'bias', d: near(r, [XB - 0.15, 0.87, PZ], [XB + 0.15, 0.87, PZ]) - 0.17, dir: XX, at: V3(XB, 1.05, PZ), per: 0.03 }); if (isDC(v)) list.push({ id: 'sw', d: near(r, [XB + 0.12, YB, PZ], [XB + 0.38, YB, PZ]) - 0.12, at: V3(XB + 0.25, YB + 0.2, PZ) }); }
        if (isLogic(v)) { const p = logic.tray.position; list.push({ id: 'dev', d: near(r, [p.x - 0.25, 0.25 + p.y, p.z], [p.x + 0.25, 0.25 + p.y, p.z]) - 0.25, at: V3(TRAY.x, 0.7, TRAY.z) }); for (const [id, s] of Object.entries(logic.gates[v.gate].spots)) { const at = V3(s.x, s.y + 0.3, PZ); list.push({ id, at, d: near(r, [s.x, s.y - 0.2, PZ], [s.x, s.y + 0.2, PZ]) - 0.15 }); if (v.dev === 'tr') list.push({ ...(isAny(v) && ctx.advanced ? { id: 'va', dir: XX, per: 0.015 } : { id }), at: V3(s.kx, s.y + 0.2, PZ), d: near(r, [s.kx - 0.1, s.y, PZ], [s.kx + 0.1, s.y, PZ]) - 0.16 }); } }
        const best = list.sort((a, b) => a.d - b.d)[0]; return best && best.d < 0.04 ? best : null;
      },
      cursor: (grip) => (grip ? (grip.dir || ['cap', 'dev'].includes(grip.id) ? 'grab' : 'pointer') : ''),
      start(grip, r) {
        grab = { ...grip, moved: false }; const body = grip.id === 'cap' ? cap.g : grip.id === 'dev' ? logic.tray : null;
        if (body) { const p = r.intersectPlane(grip.id === 'cap' ? level : front.set(ZZ, -TRAY.z), hit); if (p) grab.off = body.position.clone().sub(p); grab.from = body.position.clone(); }
        if (grip.dir) { const x = S.along(r, grip.at, grip.dir); if (x === null) return false; grab.x0 = x; grab.v0 = vals()[grip.id]; } return true;
      },
      move(r) {
        moved = true;
        if (grab.off) { const p = r.intersectPlane(grab.id === 'cap' ? level : front.set(ZZ, -TRAY.z), hit); if (!p) return; const to = p.clone().add(grab.off); if (!grab.moved && to.distanceTo(grab.from) < 0.06) return; grab.moved = true; if (grab.id === 'cap') { to.set(clamp(to.x, -1.2, 1.1), 0.02, clamp(to.z, -0.5, 0.7)); } else to.set(clamp(to.x, -1.8, 1.8), clamp(to.y, 0, 1.4), TRAY.z); grab.to = to; }
        else if (grab.dir) { const x = S.along(r, grab.at, grab.dir); if (x === null) return; if (!grab.moved && Math.abs(x - grab.x0) < 0.012) return; grab.moved = true; const { min, max, step } = spec[grab.id], to = Number(clamp(Math.round((grab.v0 + (x - grab.x0) / grab.per * step) / step) * step, min, max).toFixed(2)); if (to !== vals()[grab.id] && !locked(grab.id, grab.at)) ctx.set(grab.id, to); }
      },
      end() {
        const held = grab; grab = null; moved = true; if (!held) return; const v = vals(), flipIt = (id) => { if (!(id === 'a' && isAny(v) && ctx.advanced && locked('va', held.at))) ctx.set(id, !v[id]); };
        if (held.id === 'cap') { const on = held.moved ? held.to.distanceTo(SLOT) < held.to.distanceTo(spareAt()) : !v.cap; if (on !== v.cap) ctx.set('cap', on); }
        else if (held.id === 'dev') { if ((!held.moved || held.to.y > 0.35) && !locked('dev', held.at)) ctx.set('dev', v.dev === 'tr' ? 'switch' : 'tr'); }
        else if (held.id === 'led') { if (six.out.has(held.led)) six.out.delete(held.led); else six.out.add(held.led); if (pulls.at(-1)[0] >= clockT - 1e-9) pulls.pop(); pulls.push([clockT, new Set(six.out)]); for (const one of Object.values(fresh)) one.from = clockT; }
        else if (['flip', 'sw', 'a', 'b'].includes(held.id)) flipIt(held.id); else if (held.id === 'vb' && !held.moved) flipIt('turn'); else if (held.id === 'va' && !held.moved) flipIt('a');
      },
    });

    // ====================================== drawing ======================================
    const gold = (text) => `<span style="color: ${GOLD}">${text}</span>`, signed = (x, d) => (x > 0 && Number(fix(x, d)) !== 0 ? '+' : '') + fix(x, d), hint = (text) => flow.hint(text), sub = (ch) => `<i>I</i><sub>${ch}</sub>`;
    function drawHalf(out) {
      const v = vals(), s = wave.at(clockT / SLOW1), way = v.flip ? -1 : 1, cm = 0.1 / per, on = v.flow, four = isFull(v), pair = s.v >= 0 ? 'D1, D4' : 'D2, D3'; half.one.visible = !four; half.four.visible = four; half.src.g.position.set(four ? -0.95 : -1, 0, four ? MID : FRONT); half.ways.forEach((set, k) => set(on && (s.v >= 0) === (k === 0) ? s.iD : 0, 50)); half.dio.rotation.y = v.flip ? Math.PI : 0; half.src.write('교류 전원', `최대 ${whole(v.v1)} V`); cap.wires.visible = v.cap; cap.charge(v.cap ? way * v.c1 * 1e-6 * s.u : 0, v.charges);
      setArrow(half.arrows[0], V3(four ? 0.15 : -0.25, 0.14, BACK), XX, on ? way * s.iD * cm : 0); setArrow(half.arrows[1], V3(XC + 0.32, 0.14, -0.28), ZZ, on ? way * s.iC * cm : 0); setArrow(half.arrows[2], V3(XR - 0.1, 0.14, -0.3), ZZ, on ? way * s.iR * cm : 0);
      half.tracks[0](on ? s.iD : 0, 50); half.tracks[1](on ? Math.abs(s.iC) : 0, 50); half.tracks[2](on ? s.iR : 0, 50);
      const above = ctx.view.kind === 'fixed' && ctx.view.dir === 'top'; let bias = '';   // (above: seen from the top the labels stand behind the things)
      name(L.R, true, V3(XR, 0.22, above ? 0.02 : 0.3), `저항 ${whole(v.r1)} kΩ`); const low = !v.cap; name(L.cap, true, V3(cap.g.position.x + (low && tall() && !four ? 0.22 : 0), low ? -0.12 : 0.62, cap.g.position.z + (low ? 0.4 : above ? -0.36 : 0)), `축전기${v.cap ? ` ${v.c1} μF` : hint('끌어다 끼우기')}`);
      const iD = Math.round(s.iD * 10), iR = Math.round(s.iR * 10), one = (x) => fix(x / 10, 1);
      out.push(`전원의 전압 ${signed(s.v, 2)} V · 저항의 전압 ${signed(way * s.u, 2)} V (순간값)`, gold(s.on ? `${four ? `전류가 지나는 다이오드 ${pair}` : '다이오드에 전류가 흐름'}: ${one(iD)} mA` : `다이오드에 전류가 흐르지 않음${v.cap ? ' (축전기를 채울 때 흐름)' : ''}`));
      if (v.cap) out.push(s.on ? (iD >= iR ? `다이오드 ${one(iD)} = 축전기를 채움 ${one(iD - iR)} + 저항 ${one(iR)} mA` : `다이오드 ${one(iD)} + 축전기 ${one(iR - iD)} = 저항 ${one(iR)} mA`) : `저항의 전류 ${one(iR)} mA는 축전기에서 나옴`); else out.push(`저항의 전류 ${one(iR)} mA`);
      if (ctx.advanced) { const [lo, hi] = wave.span().map((x) => fix(x, 2)); if (v.cap) out.push(`저항의 전압 ${way < 0 ? `−${hi} ~ ${Number(lo) ? '−' : ''}${lo}` : `${lo} ~ ${hi}`} V (맥동의 폭 ${fix(hi - lo, 2)} V)`, `시간 상수 RC = ${whole(v.r1)} kΩ × ${v.c1} μF = ${whole(v.r1 * v.c1)} ms (주기 ${fix(1e3 / v.f1, 1)} ms)`); else out.push(`저항의 전압의 ${way < 0 ? '크기의 ' : ''}최댓값 ${whole(v.v1)} − ${four ? '0.7 × 2' : '0.7'} = ${fix(v.v1 - dropOf(v), 1)} V`); }
      if (four) { if (v.sides) out.push(s.on ? `순방향 바이어스: ${pair} · 역방향 바이어스: ${s.v >= 0 ? 'D2, D3' : 'D1, D4'}` : '네 다이오드 모두 순방향으로 0.7 V가 걸리지 않음'); return; }
      // which side of the diode is the higher: + when it is the p side
      const across = s.on ? DROP.silicon : way * s.v - s.u, none = Math.abs(across) < 0.005; half.ends.forEach((pair, k) => pair.forEach((one, n) => { one.visible = v.sides && n === (v.flip ? 1 - k : k); }));
      if (v.sides) { bias = `<br>${none ? '바이어스 없음' : across > 0 ? gold('순방향 바이어스') : '역방향 바이어스'}`; out.push(none ? '다이오드 양 끝의 전압 0 V' : `다이오드의 ${across > 0 ? 'p' : 'n'}형 쪽이 ${fix(Math.abs(across), 2)} V 높음${across > 0 && !s.on ? ' (0.7 V보다 낮아 흐르지 않음)' : ''}`); }
      name(L.dio, true, V3(XD, 0.28, BACK - (above ? 0.36 : 0)), `다이오드${hint('누르면 뒤집힘')}${bias}`);
    }
    function drawSix(out) {
      const v = vals(), s = bridgeAt(clockT, six.out), plus = s.v >= 0, cm = 0.1 / PER1; for (const [id, one] of Object.entries(six.leds)) { const lit = s.lit.includes(id); one.bulb.light(lit ? s.i / 30 : 0); one.track(v.flow && lit ? s.i : 0, 30); }
      six.tracks.plus(v.flow && plus ? s.i : 0, 30); six.tracks.minus(v.flow && !plus ? s.i : 0, 30); const long = v.flow ? s.i * cm * (plus ? 1 : -1) : 0;
      setArrow(six.arrows[0], V3(-1.3, 0.12, -1.3), XX, long); setArrow(six.arrows[1], V3(-0.9, 0.12, 1.3), XX, -long); setArrow(six.arrows[2], V3(CX, TOP + 0.06, RAIL), XX, v.flow ? -s.i * cm : 0);
      name(L.R, true, V3(COL.M + (tall() ? 0.5 : 0.38), 0.06, 0.8), '저항 100 Ω'); name(L.dio, Boolean(hint('')), V3(0.72, -0.08, 1.38), 'LED를 누르면 빼고 끼움');
      const V = Math.round(Math.abs(s.v) * 10) / 10, lit = s.i && V > 6; out.push(`전원의 전압 ${signed(s.v, 1)} V (순간값${V ? `, ${plus ? '빨간' : '검은'} 도선의 전압이 높음` : ''})`, gold(lit ? `켜진 LED: ${s.lit.join(' → ')}` : `켜진 LED 없음 (${V > 6 ? 'LED를 빼서 길이 끊어짐' : '2.0 V × 3 = 6 V보다 높아야 켜짐'})`)); out.push(lit ? `저항의 전류 (${fix(V, 1)} − 2.0 × 3) V ÷ 100 Ω = ${fix((V - 6) * 10, 0)} mA` : '저항의 전류 0 mA'); if (six.out.size) out.push(`뺀 LED: ${[...six.out].sort().join(', ')}`);
      if (v.sides && lit) out.push(`순방향 바이어스: ${[...s.lit].sort().join(', ')} · 역방향 바이어스: ${Object.keys(six.leds).filter((id) => !s.lit.includes(id) && !six.out.has(id)).sort().join(', ')}`);
    }
    const figures = () => { const s = nowTr(), d = isDC(vals()) ? 2 : 3, ib = fix(s.ib, d), ic = fix(s.full ? s.ic : Number(ib) * vals().gain, 1); return { ib, ic, ie: fix(Number(ib) + Number(ic), d), out: fix(outputAt(Number(ic)), 2) }; };   // (from the figures as written, so that they agree)
    const fromTop = () => ctx.view.kind === 'fixed' && ctx.view.dir === 'top';   // (from the top the transistor's labels stand clear of the board, before it or behind it)
    function drawSides(v) {   // which way each junction is biased, on the side of the base's wire
      const open = isDC(v) && !v.sw, j = junctionsAt(isDC(v) ? feed() : soundAt(clockT), v.gain), say = (x) => (Math.abs(x) < 0.05 ? '바이어스 없음' : `${x > 0 ? gold('순방향 바이어스') : '역방향 바이어스'}<br>${fix(Math.abs(x), 1)} V`);
      for (const [one, y, text] of [[L.cb, 1.8, `컬렉터–베이스<br>${open ? '역방향 바이어스' : say(j.bc)}`], [L.eb, 1.12, `이미터–베이스<br>${open ? '바이어스 없음' : say(j.be)}`]]) { const low = one === L.eb && tall(); name(one, true, V3(low ? WIDE / 2 + 0.06 : -WIDE / 2 - 0.05, low ? 0.72 : y, fromTop() ? (one === L.eb ? -0.55 : 0.8) : 0.3), text); beside(one, low ? 1 : -1); }   // (on a phone the switch stands where the emitter's would be)
    }
    function drawTr(out) {
      const v = vals(), s = nowTr(), npn = v.kind === 'npn', way = npn ? 1 : -1, cm = 0.1 / PER2, on = v.flow, dc = isDC(v), z = PZ + 0.04, volts = dc ? (v.turn ? -v.vb : v.vb) : soundAt(clockT), top = fromTop();
      tr.blocks.forEach((one, k) => { one.material = tr.paint[npn === (k !== 1) ? 'n' : 'p']; }); tr.names.forEach((pair, k) => pair.forEach((one) => { one.visible = npn === (k === 0); })); tr.six.set(npn); tr.sw.g.visible = dc; tr.sw.set(v.sw); tr.signal.visible = !dc; tr.load.visible = dc; tr.horn.visible = !dc;
      tr.sig.write('소리 신호', `${fix(v.amp, 1)} V`); tr.base.write(dc ? '베이스 쪽 전압' : '바이어스 전압', `${fix(dc ? v.vb : v.bias, 1)} V`); const upPlus = npn !== (dc && v.turn); tr.poles[0].position.y = upPlus ? 1.02 : 0.74; tr.poles[1].position.y = upPlus ? 0.74 : 1.02;
      setArrow(tr.arrows[0], V3(0.95, YT + 0.09, z), XX, on ? -way * s.ic * cm : 0); setArrow(tr.arrows[1], V3(-0.74, YB + 0.09, z), XX, on ? way * s.ib * IB_BY * cm : 0); setArrow(tr.arrows[2], V3(0.1, 0.6, z), UP, on ? -way * s.ie * cm : 0); tr.tracks.base(on ? s.ib : 0, 0.33); tr.tracks.main(on ? s.ic : 0, 30); drawMotes(dc && v.motes);
      const kindOf = (k) => (npn === (k !== 1) ? 'n형' : 'p형'), side = (one, y, text) => { name(one, true, V3(WIDE / 2 + 0.06, y, top ? 0.8 : 0.3), text); beside(one, 1); }; side(L.C, 1.92, `컬렉터 C (${kindOf(2)})`); side(L.B, 1.56, `베이스 B (${kindOf(1)})`); side(L.E, 1.28, `이미터 E (${kindOf(0)})`);
      name(L.load, true, V3(XV, 2.02, top ? -0.4 : z), dc ? '저항 200 Ω' : '스피커 (200 Ω)'); name(L.bat, true, V3(XV, 0.54, top ? 0.6 : z), '전지 6 V'); name(L.R, true, V3(-1.08, YB + 0.08, top ? -0.4 : z), '10 kΩ'); if (dc) name(L.base, Boolean(hint('')), tall() ? V3(-0.95, 0.5, z) : V3(XB, 0.66, top ? 0.7 : z), tall() ? '드래그 · 누르기' : '좌우로 드래그 · 누르면 뒤집힘');
      const { ib, ic, ie, out: vce } = figures(), adv = ctx.advanced; if (v.sides) drawSides(v);
      if (!dc) out.push(`베이스 쪽 전압 ${fix(v.bias, 1)} ${Math.round((volts - v.bias) * 100) < 0 ? '−' : '+'} ${fix(Math.abs(volts - v.bias), 2)} = ${fix(Number(fix(v.bias, 1)) + Math.round((volts - v.bias) * 100) / 100, 2)} V (순간값)`);
      out.push(`베이스 전류 ${sub('B')} = ${ib} mA`, gold(`컬렉터 전류 ${sub('C')} = ${ic} mA${s.full ? ' (더 커지지 못함)' : s.ib ? ` = ${v.gain} × ${ib} mA` : ''}`)); if (dc || !adv) out.push(`이미터 전류 ${sub('E')} = ${ib} + ${ic} = ${ie} mA`);
      if (adv) out.push(`출력 전압 6 V − 200 Ω × ${ic} mA = ${vce} V`);
      if (s.full) out.push(`전지 6 V ÷ ${dc ? '저항' : '스피커'} 200 Ω = ${TR.most} mA가 한계${adv ? ' (포화)' : ''}`); else if (dc && !s.ib) out.push(`${v.sw ? (v.turn && v.vb ? '이미터와 베이스 사이가 역방향 바이어스' : '베이스 쪽 전압이 0.7 V보다 크지 않음') : '베이스 쪽 스위치가 열림'} · ${adv ? '차단' : `${npn ? '전자가' : '양공이'} 건너가지 못함`}`);
      if (!dc && v.hear !== 'off') out.push(v.hear === 'raw' ? `들리는 소리: 신호를 바로 (전류 최대 ${fix(rawOf(), 2)} mA)` : '들리는 소리: 트랜지스터를 거친 신호');
    }
    function logicFigures(out, v, s, real) {   // (base: the current of one base, (6 − 0.7) V ÷ 10 kΩ)
      const who = real ? '컬렉터' : '스위치의', bases = [s.ba, s.bb].filter(Boolean), sum = (x) => (bases.length ? `${[x, ...bases.map((y) => fix(y, 2))].filter((y) => y !== 0).join(' + ')} = ${fix(x + bases.length * LOGIC.ib, 2)}` : `${x}`);
      if (ctx.advanced && isAny(v)) {
        const vin = inputOf(), ic = fix(s.a, 1), led = s.led > 1e-9 ? fix(s.led, 1) : '0'; out.push(gold(`출력 전압 ${s.led > 1e-9 ? `2.0 V + 50 Ω × ${led} mA` : `6 V − 200 Ω × ${ic} mA`} = ${s.u > 1e-9 ? fix(s.u, 2) : 0} V`), `LED의 전류 ${led} mA`, `컬렉터 전류 ${s.full || s.a >= TR.most - 1e-9 ? '30 mA (더 커지지 못함)' : s.ba ? `100 × ${fix(s.ba, 2)} mA = ${ic} mA` : '0 mA'}`, s.ba ? `베이스 전류 (${fix(vin, 1)} − 0.7) V ÷ 10 kΩ = ${fix(s.ba, 2)} mA` : '베이스 전류 0 mA (0.7 V보다 크지 않음)'); if ([0, LOGIC.V].includes(vin)) out.push(`전지에서 나온 전류 ${s.ba ? `30 + 0.53 = ${fix(30 + LOGIC.ib, 2)}` : '16'} mA`); return;   // (in between the input is not the battery's 6 V)
      }
      if (isBeside(v)) {
        const off = !s.led; out.push(gold(off ? 'LED의 전류 0 mA' : 'LED의 전류 (6 − 2.0) V ÷ (200 + 50) Ω = 16 mA'), ctx.advanced ? (off ? '출력 전압 0 V (2.0 V보다 낮아 LED가 켜지지 않음)' : '출력 전압 2.0 V + 50 Ω × 16 mA = 2.8 V') : off ? 'LED 양 끝의 전압 0 V (2.0 V보다 낮아 켜지지 않음)' : 'LED 양 끝의 전압 2.0 V');
        out.push(v.gate === 'nor' && off ? `${who} 전류 A ${s.a} mA, B ${s.b} mA` : `${v.gate === 'not' ? `${who} 전류` : `두 ${real ? '트랜지스터' : '스위치'} 쪽의 전류`} ${off ? '6 V ÷ 200 Ω = 30' : '0'} mA`);
      }
      else out.push(gold(s.led ? 'LED의 전류 (6 − 2.0) V ÷ 200 Ω = 20 mA' : 'LED의 전류 0 mA (길이 끊어짐)')); if (v.gate === 'or' && s.led) out.push(`${who} 전류 A ${s.a} mA, B ${s.b} mA`);
      if (real) out.push(bases.length ? `베이스 전류 (6 − 0.7) V ÷ 10 kΩ = 0.53 mA${bases.length > 1 ? '씩' : ''}` : `베이스 전류 0 mA${v.gate === 'and' && v.a ? ' (B가 꺼져 길이 없음)' : ''}`); out.push(`전지에서 나온 전류 ${bases.length && s.all === 0 && bases.length === 1 ? '0.53' : sum(s.all)} mA`);
    }
    function drawLogic(out) {
      const v = vals(), s = nowLogic(), real = v.dev === 'tr', any = ctx.advanced && isAny(v), mid = between(), aside = isBeside(v), G = logic.gates[v.gate], cm = 0.1 / PER1, top = fromTop(), at = (x, y, back) => V3(x, y, top ? (back ? -0.42 : 0.55) : PZ); for (const [id, one] of Object.entries(logic.gates)) one.g.visible = id === v.gate;
      for (const [id, spot] of Object.entries(G.spots)) {
        spot.sw.g.visible = !real; spot.sw.set(v[id]); spot.tr.visible = real; spot.key.write(`입력 ${id.toUpperCase()}`, any ? `${fix(inputOf(), 1)} V` : v[id] ? '6 V' : '0 V'); spot.way(v.flow ? s[`b${id}`] : 0, 0.5); const i = s[id]; setArrow(spot.arrow, V3(spot.x, 0.62, PZ + 0.04), UP, v.flow && !['and', 'nand'].includes(v.gate) ? -i * cm : 0);
        const tag = L[id === 'a' ? 'A' : 'Bb'], side = ['or', 'nor'].includes(v.gate) && id === 'a' ? -1 : 1; name(tag, true, real && !top ? at(spot.kx, spot.y + 0.2) : at(spot.x + (top ? 0 : side > 0 ? 0.4 : -0.1), spot.y, id === 'b'), `${id.toUpperCase()} = ${mid ? '?' : +v[id]} (${any ? `${fix(inputOf(), 1)} V` : real ? (v[id] ? '6 V' : '0 V') : v[id] ? '닫힘' : '열림'})${id === 'a' ? hint(any ? (tall() ? '드래그' : '좌우로 드래그 · 누르기') : '누르기') : ''}`); if (!real && !top) beside(tag, side);   // (by the switch, or over the input's box: off the current's path)
      }
      if (v.figs) logicFigures(out, v, s, real); G.led.light(s.led / 20); for (const [set, of] of G.tracks) set(v.flow ? of(s) : 0, 30); setArrow(G.arrow, V3(G.foot, LB, PZ + 0.04), XX, v.flow ? -s.all * cm : 0); if (G.down) setArrow(G.down, V3(G.led.at.x, 0.52, PZ + 0.04), UP, v.flow ? -s.led * cm : 0); if (G.over) setArrow(G.over, V3(G.overX, LT, PZ + 0.04), XX, v.flow ? s.a * cm : 0);   // (back to the battery, along the foot)
      const lx = G.led.at.x; const under = tall() && !top && v.gate === 'nor'; name(L.F, true, under ? at(lx + 0.1, 0.43) : aside ? at(lx - (top ? 0 : 0.14), G.led.at.y, true) : at(lx, G.led.at.y + 0.14, true), gold(mid ? (tall() ? 'F = ?' : 'F = ? (0도 1도 아님)') : `F = ${+(s.led > 0)} (${s.led > 0 ? '켜짐' : '꺼짐'})`)); if (aside && !top) beside(L.F, under ? 1 : -1);   // (under: on a phone the battery is too near)
      if (ctx.advanced && aside) name(L.out, true, at(lx + 0.5, LT + 0.1), `출력 전압 ${s.u > 1e-9 ? fix(s.u, any ? 2 : 1) : 0} V`);
      name(L.R, true, at(LR, LT + 0.1), '200 Ω'); if (aside) { name(L.load, true, at(lx - (top ? 0 : 0.09), 1.44), '50 Ω'); if (!top) beside(L.load, -1); } name(L.bat, true, at(LX + (top ? 0 : 0.17), 0.64, true), '전지 6 V'); if (!top) beside(L.bat, 1);
      logic.pairs[1].forEach((one) => { one.visible = v.gate !== 'not'; }); logic.spare.switch.visible = real; logic.spare.tr.visible = !real; const p = logic.tray.position; name(L.tray, true, V3(p.x, p.y, p.z + 0.22), `${real ? '스위치' : '트랜지스터'}${hint('끌어다 끼우기')}`);
    }

    // ====================================== graphs ======================================
    const PALE = '#e9dcc0', SKY = '#8fb8f5', WARM = '#f0a58f', LEAF = '#a9d08a', FAINT = 'rgba(233,220,192,0.45)';
    // a window of the last `span` of the time t (from 0 while it is shorter), and its marks
    const windowOf = (t, span) => { const x0 = Math.max(0, t - span), step = span / 4, from = Math.ceil(x0 / step - 1e-9); return { x0, x1: x0 + span, xTicks: Array.from({ length: 5 }, (_, k) => (from + k) * step).filter((x) => x <= x0 + span + 1e-9) }; };
    const sample = (x0, t, n, f) => Array.from({ length: n + 1 }, (_, k) => x0 + (t - x0) * k / n).map((x) => [x, f(x)]);
    const legend = (gr, size, items) => { let x = 0; gr.textAlign = 'left'; for (const [text, color] of items) { gr.fillStyle = color; gr.fillText(text, x, size * 0.75); x += gr.measureText(text).width + size * 0.8; } };
    const volts = (t) => { const s = wave.at(t / 1e3); return [s.v, s.u * (vals().flip ? -1 : 1)]; };   // (t: ms)
    ctx.pictures.voltG = {
      key: () => { const v = vals(); return [clockT, v.circuit, v.v1, v.flip, v.cap, v.c1, v.r1, v.f1].join('|'); },
      paint(gr, w, h, size) {
        const t = clockT * 1e3 / SLOW1, { x0, x1, xTicks } = windowOf(t, 40), top = vals().v1, down = size * 1.3; legend(gr, size, [['전원의 전압', PALE], ['저항의 전압', SKY]]); gr.save(); gr.translate(0, down); legend(gr, size, [['전압 (V)', PALE], ...(vals().cap ? [['점선: 축전기가 없을 때', WARM]] : [])]);
        const on = axes(gr, w, h - down, size, { x0, x1, y0: -top, y1: top, xTicks, yTicks: [-top, 0, top], fy: (y) => minus(tidy(y)), xName: '시간 (ms)', yName: '', pad: 1.2, read: { y: ['(V)', 2] } }), pts = sample(x0, t, 500, volts); line(gr, pts.map(([x, y]) => [x, y[0]]), on.px, on.py, PALE, 1.5); if (vals().cap) line(gr, pts.map(([x, y]) => [x, isFull(vals()) ? Math.max(0, Math.abs(y[0]) - dropOf(vals())) : vals().flip ? Math.min(0, y[0] + DROP.silicon) : Math.max(0, y[0] - DROP.silicon)]), on.px, on.py, WARM, 1.6, [4, 3]); line(gr, pts.map(([x, y]) => [x, y[1]]), on.px, on.py, SKY, 2.4); dot(gr, on.px(t), on.py(volts(t)[1]), size * 0.3, GOLD); gr.restore();
      },
    };
    // a line in pieces: each run of points of one colour (which(k): its colour, or nothing to leave it out)
    const pieces = (gr, pts, on, which) => { let run = [], was = null; const end = () => { if (was) line(gr, run, on.px, on.py, was, 2.4); }; pts.forEach((p, k) => { const color = which(k); if (color !== was) { end(); run = was && color ? [run.at(-1)] : []; was = color; } run.push(p); }); end(); };
    const topOf = (x) => { const ten = 10 ** Math.floor(Math.log10(x)); return [1, 2, 3, 4, 6, 8, 10].find((k) => k * ten >= x) * ten; };   // (the end of an axis: close, for the first charging current is far above the rest)
    ctx.pictures.flowG = {   // the diode's current, and the resistor's with where it comes from
      key: () => ctx.pictures.voltG.key(),
      paint(gr, w, h, size) {
        const v = vals(), way = v.flip ? -1 : 1, t = clockT * 1e3 / SLOW1, { x0, x1, xTicks } = windowOf(t, 40), all = sample(x0, t, 600, (x) => wave.at(x / 1e3)), half = h / 2, now = wave.at(t / 1e3);
        [['iD', topOf(most * 0.999)], ['iR', topOf((v.v1 - dropOf(v)) / v.r1 * 0.999)]].forEach(([id, top], k) => {
          gr.save(); gr.translate(0, k * half); const ends = v.flip ? [-top, 0] : [0, top], on = axes(gr, w, half, size, { x0, x1, y0: ends[0], y1: ends[1], xTicks: k ? xTicks : [], yTicks: [ends[0], (ends[0] + ends[1]) / 2, ends[1]], fy: (y) => minus(tidy(y)), xName: k ? '시간 (ms)' : '', yName: '', pad: 1.2, read: { y: ['(mA)', 1] } });
          legend(gr, size, k ? [['저항 (mA)', PALE], ...(v.cap ? [['전원에서', SKY], ['축전기에서', WARM]] : [])] : [['다이오드 (mA)', PALE], ...(isFull(v) ? [['D1, D4', SKY], ['D2, D3', LEAF]] : [])]);
          pieces(gr, all.map(([x, s]) => [x, way * s[id]]), on, (n) => (!k && isFull(v) && all[n][1].v < 0 ? LEAF : k && v.cap && !all[n][1].on ? (all[n][1].iR ? WARM : SKY) : SKY)); dot(gr, on.px(t), on.py(way * now[id]), size * 0.28, GOLD); gr.restore();
        });
      },
    };
    ctx.pictures.sixG = {
      key: () => `${clockT}|${pulls.length}|${[...six.out].join()}`,
      paint(gr, w, h, size) {
        const { x0, x1, xTicks } = windowOf(clockT, 2), all = sample(x0, clockT, 600, (t) => bridgeAt(t, outAt(t))), down = size * 1.3; legend(gr, size, [['D2 → D5 → D4', SKY], ['D3 → D5 → D1', WARM]]); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0, x1, y0: 0, y1: 40, xTicks, yTicks: [0, 20, 40], xName: '시간 (s)', yName: '저항의 전류 (mA)', pad: 1.2, read: { y: 0 } }), pts = all.map(([x, s]) => [x, s.i]); line(gr, pts, on.px, on.py, PALE, 1.2); pieces(gr, pts, on, (k) => (all[k][1].i ? (all[k][1].v > 0 ? SKY : WARM) : null)); dot(gr, on.px(clockT), on.py(bridgeAt(clockT, six.out).i), size * 0.3, GOLD); gr.restore();
      },
    };
    ctx.pictures.icG = {
      key: () => `${tried.size}|${nowTr().ib}|${vals().gain}`,
      paint(gr, w, h, size) { const now = nowTr(), { gain } = vals(), on = axes(gr, w, h, size, { x0: 0, x1: 0.4, y0: 0, y1: 40, xTicks: [0, 0.1, 0.2, 0.3, 0.4], yTicks: [0, 20, 40], xName: '베이스 전류 (mA)', yName: '컬렉터 전류 (mA)', pad: 1.2, read: { x: isDC(vals()) ? 2 : 3, y: 1 } }); for (const one of tried.values()) dot(gr, on.px(one.ib), on.py(one.ic), size * 0.22, one.gain === gain ? SKY : FAINT); dot(gr, on.px(now.ib), on.py(now.ic), size * 0.36, GOLD); },
    };
    // (advanced) the voltage left between the collector and the emitter against that of the base's side: the points tried; the paler ones are of other gains
    ctx.pictures.vceG = {
      key: () => `${tried.size}|${feed()}|${vals().gain}`,
      paint(gr, w, h, size) { const { gain } = vals(), down = size * 1.3; legend(gr, size, [[`증폭률 ${gain}`, SKY], ['다른 증폭률', FAINT]]); gr.save(); gr.translate(0, down); const on = axes(gr, w, h - down, size, { x0: 0, x1: 4, y0: 0, y1: 6, xTicks: [0, 1, 2, 3, 4], yTicks: [0, 3, 6], xName: '베이스 쪽 전압 (V)', yName: '출력 전압 (V)', pad: 1.2 }); for (const one of tried.values()) dot(gr, on.px(one.v), on.py(outputAt(one.ic)), size * 0.22, one.gain === gain ? SKY : FAINT); dot(gr, on.px(Math.max(0, feed())), on.py(outputAt(nowTr().ic)), size * 0.36, GOLD); gr.restore(); },
    };
    // (advanced) NOT: the output's voltage against the input's: the points tried, and the voltages agreed on for 0 and 1
    ctx.pictures.levelG = {
      key: () => `${levels.size}|${inputOf()}`,
      paint(gr, w, h, size) {
        const down = size * 1.3; legend(gr, size, [['0으로 쓰는 입력', SKY], ['1로 쓰는 입력', WARM]]); gr.save(); gr.translate(0, down); const on = axes(gr, w, h - down, size, { x0: 0, x1: 6, y0: 0, y1: 3, xTicks: [0, 1, 2, 3, 4, 5, 6], yTicks: [0, 1, 2, 3], xName: '입력 전압 (V)', yName: '출력 전압 (V)', pad: 1.2 });
        for (const [from, to, color] of [[0, LOW, SKY], [HIGH, 6, WARM]]) { gr.save(); gr.globalAlpha = 0.25; gr.fillStyle = color; gr.fillRect(on.px(from), on.py(3), on.px(to) - on.px(from), on.py(0) - on.py(3)); gr.restore(); }
        for (const [x, y] of levels.values()) dot(gr, on.px(x), on.py(y), size * 0.22, PALE); dot(gr, on.px(inputOf()), on.py(nowLogic().u), size * 0.36, GOLD); gr.restore();
      },
    };
    // the base's current over the collector's, against the time (t0, span: in the unit of the axis; of(x): the state then)
    const FLOWS = [['ib', [0, 0.2, 0.4], '베이스 전류 (mA)', WARM, 0, () => (isDC(vals()) ? 2 : 3)], ['ic', [0, 20, 40], '컬렉터 전류 (mA)', SKY, 0, 1]], SWINGS = [['vin', [0, 2.5, 5], '베이스 쪽 전압 (V)', WARM, -1], ['out', [0, 3, 6], '출력 전압 (V)', SKY]];
    function twoFlows(gr, w, h, size, t, span, unit, of, rows = FLOWS) {   // (rows: which of the state, its ticks, name and colour, where its axis begins, and the decimal places the list of values writes it with)
      const { x0, x1, xTicks } = windowOf(t, span), half = h / 2, all = sample(x0, t, 500, of), now = of(t);
      rows.forEach(([id, yTicks, yName, color, y0 = 0, places], k) => { gr.save(); gr.translate(0, k * half); const on = axes(gr, w, half, size, { x0, x1, y0, y1: yTicks.at(-1), xTicks: k ? xTicks : [], yTicks, xName: k ? `시간 (${unit})` : '', yName, pad: 1.2, read: places === undefined ? undefined : { y: typeof places === 'function' ? places() : places } }); line(gr, all.map(([x, s]) => [x, s[id]]), on.px, on.py, color, 2.2); dot(gr, on.px(t), on.py(now[id]), size * 0.28, GOLD); gr.restore(); });
    }
    const swing = (x) => { const vin = soundAt(x * SLOW2 / 1e3), s = transistorAt(vin, vals().gain); return { ...s, vin, out: outputAt(s.ic) }; }, swingKey = () => [clockT, vals().bias, vals().gain, vals().amp].join('|');
    ctx.pictures.outG = { key: swingKey, paint(gr, w, h, size) { twoFlows(gr, w, h, size, clockT * 1e3 / SLOW2, 10, 'ms', swing, SWINGS); } };
    ctx.pictures.waveG = { key: swingKey, paint(gr, w, h, size) { twoFlows(gr, w, h, size, clockT * 1e3 / SLOW2, 10, 'ms', swing); } };
    ctx.pictures.dcG = { key: () => `${clockT}|${feed()}|${vals().gain}`, paint(gr, w, h, size) { twoFlows(gr, w, h, size, clockT, 8, 's', (x) => transistorAt(since(feeds, x), vals().gain)); } };
    ctx.pictures.energyG = {
      key() { if (fresh.srcQ && fresh.srcQ.shown == null) fresh.srcQ.shown = clockT; return [vals().use, isDC(vals()) ? feed() : vals().bias, vals().gain, vals().amp].join('|'); },   // (asked only while it is open: from then on the answer is being seen)
      paint(gr, w, h, size) {
        const dc = isDC(vals()), E = energyOf(dc ? [feed()] : Array.from({ length: 400 }, (_, k) => vals().bias + vals().amp * Math.sin(TAU * (k + 0.5) / 400)), vals().gain), left = size * 8.2, room = w - left - size * 4.2, all = fix(E.all, 2);
        const rows = [[`전원이 준 에너지: ${all} mJ`], ['6 V 전지', E.six, SKY], [dc ? '베이스 쪽 전지' : '신호와 바이어스', E.base, WARM], [`${dc ? '열' : '열과 소리'}로 바뀐 에너지: ${all} mJ`], [dc ? '200 Ω 저항' : '스피커', E.load, SKY], ['트랜지스터', E.tr, SKY], ['10 kΩ 저항', E.Rb, WARM]], step = Math.min(size * 2.1, h / 7.7);
        rows.forEach(([text, x, color], k) => { const y = size * 0.75 + step * (k + (k > 2 ? 0.5 : 0)); gr.textAlign = 'left'; gr.fillStyle = PALE; gr.fillText(text, x === undefined ? 0 : size * 0.6, y); if (x === undefined) return; gr.fillStyle = color; const long = x / 180 * room; gr.fillRect(left, y - size * 0.75, long, size); gr.fillText(fix(x, 2), left + long + size * 0.4, y); });
      },
    };
    let scoped = '';
    function drawScope() {   // the supply's voltage and the resistor's, over the last three periods
      const key = ctx.pictures.voltG.key(); if (key === scoped) return; scoped = key; const g = scope.cv.getContext('2d'), W = 320, H = 200, t = clockT * 1e3 / SLOW1, x0 = Math.max(0, t - 30), px = (x) => (x - x0) / 30 * W, py = (y) => H / 2 - y / 10 * H / 2;
      g.fillStyle = '#16241f'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(160,220,190,0.22)'; g.lineWidth = 1; g.beginPath(); for (let k = 1; k < 10; k++) { g.moveTo(k * W / 10, 0); g.lineTo(k * W / 10, H); } for (let k = 1; k < 8; k++) { g.moveTo(0, k * H / 8); g.lineTo(W, k * H / 8); } g.stroke();
      const pts = sample(x0, t, 300, volts); line(g, pts.map(([x, y]) => [x, y[0]]), px, py, '#c9b98a', 2); line(g, pts.map(([x, y]) => [x, y[1]]), px, py, '#7fe0ff', 4); dot(g, px(t), py(volts(t)[1]), 6, '#ffffff'); scope.tex.needsUpdate = true;
    }

    // ---------- the picture ----------
    function keys() {
      const v = vals(); if (!v.flow) return []; if (!isTr(v)) return [{ color: INK.i, name: `전류 (1 cm에 ${isDio(v) ? per : PER1} mA)` }];
      return [{ color: INK.i, name: `전류 (1 cm에 ${PER2} mA, 베이스 전류만 ${IB_BY}배로)` }];
    }
    // what the dots stand for: a line of the list (the row under the play button draws arrows only), there also when the figures are off
    const bead = (fill, rim) => `<span style="display:inline-block;width:0.8em;height:0.8em;border-radius:50%;background:${fill};border:1.5px solid ${rim}"></span>`, dotsLine = `${bead(INK.e, '#a9c4f7')} 전자 &nbsp; ${bead('#f4eef8', '#a58be0')} 양공`;
    // over an open panel on a phone the list lies on the things: their names go, and are not pushed up among the buttons
    function underList(top, rect) { for (const one of Object.values(L)) { if (one === L.list || one === L.tip || one.l.el.hidden || !one.base) continue; const y = (1 - p3.copy(one.base).project(view.camera).y) / 2 * rect.height; if (y > top - (one === L.eb ? 48 : 14)) one.l.show(false); } }   // (eb: three lines, with no other clear place than over the blocks)
    function draw() {
      const v = vals(), out = [], here = place(); for (const [id, g] of Object.entries(rigs)) g.visible = id === here; for (const one of Object.values(L)) if (one !== L.tip) one.l.show(false);
      ({ half: drawHalf, six: drawSix, tr: drawTr, logic: drawLogic })[here](out); if (here === 'half') drawScope(); ctx.key(keys());
      if (!v.numbers && !isLogic(v)) out.length = 0; if (isDC(v) && v.motes) out.push(dotsLine);
      if (out.length) {
        const deep = V3(0, 1, 0), r = flow.panelBox(), el = L.list.l.el, rect = view.renderer.domElement.getBoundingClientRect(); L.list.l.show(true); L.list.l.write(out.join('<br>'));
        // (over an open panel there may be little room: then the last lines go first)
        const low = (sel) => { const e = view.renderer.domElement.parentElement.querySelector(sel), b = e && !e.hidden && e.getBoundingClientRect(); return b && b.width > 1 ? b.bottom : 0; }, over = () => { const h = el.offsetHeight; return tall() ? r.top - 8 - h < Math.max(low('.key'), low('.play-pill')) + 5 : isLogic(v) && rect.right - 16 - el.offsetWidth < r.right + 5 && low('.modes') + 10 + h > r.top - 5; };
        while (r && out.length && over()) { out.pop(); L.list.l.write(out.join('<br>')); } if (!out.length) L.list.l.show(false);
        else if (r && tall()) S.onScreen(L.list, (rect.width - el.offsetWidth) / 2, r.top - rect.top - 8 - el.offsetHeight, deep), underList(r.top - rect.top - 8 - el.offsetHeight, rect); else if (tall()) S.overPremise(L.list, 8, deep); else if (isLogic(v) && !view.renderer.domElement.parentElement.querySelector('.dock .panel')) S.pinRight(L.list, 16, 10, deep); else S.pin(L.list, 16, 10, deep);   // (logic: the current's path is at the left)
      }
      flow.underPanel();
    }
    let tallWas = tall(), framed = false, last = performance.now(), sizeWas = '';
    return {
      leave() { document.removeEventListener('visibilitychange', listen); if (sound.ac) sound.ac.close(); sound.ac = null; },
      state: () => ({ clockT, wave: wave.at(clockT / SLOW1), six: bridgeAt(clockT, six.out), out: [...six.out], tr: nowTr(), logic: nowLogic(), sound: [sound.key, sound.ac?.state], motes: { alive: flowing.list.length, n: flowing.n, met: flowing.steps + flowing.met.filter((one) => one.t <= flowing.t).length, t: flowing.t } }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
        const c = view.renderer.domElement, size = `${c.clientWidth}x${c.clientHeight}`; if (!framed || tall() !== tallWas || size !== sizeWas) { framed = true; tallWas = tall(); sizeWas = size; frame(); moved = true; }
        const glide = (body, to) => { const p = body.position, far = p.distanceTo(to); if (far < 1e-4) return; if (far < 0.004 || grab?.to === to) p.copy(to); else p.lerp(to, 1 - Math.exp(-dt * 12)); moved = true; };   // (things go to their places, or follow the hand)
        glide(cap.g, grab?.id === 'cap' && grab.to ? grab.to : vals().cap ? SLOT : spareAt()); glide(logic.tray, grab?.id === 'dev' && grab.to ? grab.to : TRAY); for (const [id, one] of Object.entries(six.leds)) glide(one.g, LED_AT(id));
        ask(); if (due) tellDue(); flow.tick(dt); if (cameraMoved()) moved = true; if (!moved) return false; moved = false; draw(); layOut(Object.values(L)); return true;
      },
    };
  },
};
