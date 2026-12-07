// M-08 물질의 상태 변화와 이상 기체: the arrangements the unit's survey looks at. Each sets the screen up from wherever
// the one before left it; the survey then looks at it from every view (심화: it shows all the basic mode does, and more).
export const mode = 'adv';

// a heater put in, by a pointer: pressed near its name (tried farther and farther under it, and to each side of it: the
// name may stand beside the heater, until it takes hold), moved down by half the picture's height (the heater stops at the cup's bottom), let go
const pointer = (H, type, x, y) => H.q('canvas.sim-scene').dispatchEvent(new H.win.PointerEvent(type, { bubbles: true, pointerId: 7, isPrimary: true, clientX: x, clientY: y }));
async function putIn(H, name) {
  await H.settle();
  const e = H.qa('.scene-label').find((one) => one.textContent.startsWith(name)); if (!e) throw new Error(`no ${name} name`);
  const r = e.getBoundingClientRect(), canvas = H.q('canvas.sim-scene');
  let x = null, y = null;
  for (let d = 4; d <= 240 && y === null; d += 6) {
    const cy = (r.top + r.bottom) / 2;
    for (const [px, py] of [[r.left + r.width / 2, r.bottom + d], [r.left + r.width * 0.3, r.bottom + d], [r.left + r.width * 0.7, r.bottom + d], [r.right + d, cy], [r.left - d, cy], [r.right + d, r.bottom + 10], [r.left - d, r.bottom + 10], [r.right + d, r.bottom + 24], [r.left - d, r.bottom + 24]]) {
      pointer(H, 'pointerdown', px, py);
      if (canvas.style.cursor === 'grabbing') { x = px; y = py; break; }
      pointer(H, 'pointerup', px, py);
    }
  }
  if (y === null) throw new Error(`could not take hold of the heater under ${name}`);
  const down = canvas.getBoundingClientRect().height / 2;
  pointer(H, 'pointermove', x, y + down / 2); pointer(H, 'pointermove', x, y + down); pointer(H, 'pointerup', x, y + down);
  await H.wait(150);
}
const spec = async (H, a, ma, b, mb) => { await H.stop(); await H.choice('vars', 'scene', 'heat'); await H.choice('vars', 'view1', 'spec'); await H.choice('vars', 'matA', a); await H.slider('vars', 'massA', ma); await H.choice('vars', 'matB', b); await H.slider('vars', 'massB', mb); await H.action('time', 'reset'); await H.done(); };
const phase = async (H, ice, ice0, power) => { await H.stop(); await H.choice('vars', 'scene', 'heat'); await H.choice('vars', 'view1', 'phase'); await H.choice('vars', 'dev', 'heat'); await H.slider('vars', 'ice', ice); await H.slider('vars', 'ice0', ice0); await H.slider('vars', 'power', power); await H.action('time', 'reset'); await H.done(); };
const mix = async (H, a, b, m, w, from) => { await H.stop(); await H.choice('vars', 'scene', 'heat'); await H.choice('vars', 'view1', 'mix'); await H.choice('vars', 'objA', a); await H.choice('vars', 'objB', b); await H.slider('vars', 'objM', m); await H.slider('vars', 'mixW', w); await H.choice('vars', 'from', from); await H.action('time', 'reset'); await H.done(); };
const gas = async (H, hold, n, bath) => { await H.stop(); await H.choice('vars', 'scene', 'gas'); await H.choice('vars', 'hold', hold); await H.slider('vars', 'n', n); await H.slider('vars', 'bath', bath); await H.done(); };

export const cases = {
  specApart: async (H) => { await spec(H, 'water', 100, 'iron', 200); },
  specOne: async (H) => { await spec(H, 'water', 100, 'iron', 200); await putIn(H, '용기 A'); await H.play(1500); },
  specSame: async (H) => { await spec(H, 'water', 100, 'iron', 200); await H.action('time', 'same'); await H.done(); await H.play(1500); },
  specOff: async (H) => { await spec(H, 'gold', 100, 'water', 100); await H.action('time', 'same'); await H.done(); await H.play(6000); },   // (gold reaches its limit: both heaters off, the longest line)
  specLong: async (H) => { await spec(H, 'aluminium', 500, 'gold', 500); await H.action('time', 'same'); await H.done(); await H.play(1500); },   // (the longest names)
  mixApart: async (H) => { await mix(H, 'aluminium', 'copper', 200, 200, 'hot'); },
  mixBoth: async (H) => { await mix(H, 'aluminium', 'copper', 200, 200, 'hot'); await H.action('time', 'both'); await H.done(); await H.play(1500); },
  mixLong: async (H) => { await mix(H, 'aluminium', 'aluminium', 500, 500, 'cold'); await H.action('time', 'both'); await H.done(); await H.play(15000); },   // (the longest names, settled)
  phaseApart: async (H) => { await phase(H, 100, -10, 500); },
  phaseOn: async (H) => { await phase(H, 100, -10, 500); await putIn(H, '가열기'); await H.play(2000); },
  phaseCool: async (H) => { await phase(H, 100, 0, 1000); await putIn(H, '가열기'); await H.play(1500); await H.choice('vars', 'dev', 'cool'); await H.done(); await H.play(4000); },   // (heated into the melting, cooled back to −20 ℃)
  phaseLate: async (H) => { await phase(H, 100, 0, 1000); await putIn(H, '가열기'); await H.play(6000); },
  phaseEnd: async (H) => { await phase(H, 100, 0, 1000); await putIn(H, '가열기'); await H.play(30000); },   // (boiled away: the last lines)
  gasT: async (H) => { await gas(H, 'T', 7, 20); await H.slider('vars', 'vol', 0.5); await H.done(); await H.play(1500); },
  gasV: async (H) => { await gas(H, 'V', 5, 100); await H.play(3000); },
  gasP: async (H) => { await gas(H, 'P', 7, 0); await H.slider('vars', 'weights', 5); await H.done(); await H.play(3000); },   // (the longest names)
  gasTall: async (H) => { await gas(H, 'T', 5, 20); await H.slider('vars', 'vol', 4); await H.done(); await H.play(1500); },   // (the piston at its highest)
  gasHigh: async (H) => { await gas(H, 'P', 7, 100); await H.slider('vars', 'weights', 0); await H.done(); await H.play(3000); },   // (the weights' tray at its highest)
  // (advanced) helium (the gas's name in the list, the longest), oxygen
  gasHe: async (H) => { await gas(H, 'P', 7, 0); await H.choice('vars', 'gas', 'he'); await H.slider('vars', 'weights', 5); await H.done(); await H.play(3000); },
  gasO2: async (H) => { await gas(H, 'T', 5, 20); await H.choice('vars', 'gas', 'o2'); await H.slider('vars', 'vol', 2); await H.done(); },
};
