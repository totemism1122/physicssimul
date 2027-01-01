// P-16 빛과 물질의 이중성: the arrangements the unit's survey looks at, in the photoelectric effect (기본, then 심화, whose
// list of values is longer). The names are laid out by stage.js keepClear or by the unit itself: harness.js moves().
export const mode = 'basic';

const open = async (H, menu, id) => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(800); };
const start = async (H, adv, ...sets) => {
  await H.stop(); await H.mode(adv); await H.choice('vars', 'scene', 'glow'); await H.action('time', 'reset'); await H.toggle('layers', 'numbers', true);
  for (const [id, v] of sets) await (typeof v === 'number' ? H.slider : H.choice)('vars', id, v);
  await H.action('vars', 'charge'); await H.done(); await H.wait(800);
};
// (심화) the lamp whose frequency is set, on a metal
const tuned = (H, metal, f) => start(H, true, ['metal', metal], ['light', 'tune'], ['freq', f]);

export const cases = {
  none: async (H) => { await start(H, false); },                                                 // (no light: the threshold alone)
  phone: async (H) => { await start(H, false, ['light', 'phone'], ['count', 3]); },
  uv: async (H) => { await start(H, false, ['light', 'uv']); },
  panel: async (H) => { await start(H, false, ['light', 'phone']); await open(H, 'vars', 'count'); },
  graph: async (H) => { await start(H, false, ['light', 'uv']); await open(H, 'graph', 'leafTime'); },
  table: async (H) => { await start(H, false, ['light', 'uv']); await open(H, 'inquiry', 'table'); },
  advUv: async (H) => { await start(H, true, ['metal', 'zinc'], ['light', 'uv']); },             // (4.89 − 3.63 = 1.26 eV)
  advPhone: async (H) => { await start(H, true, ['metal', 'sodium'], ['light', 'phone']); },     // (part of the light frees electrons)
  advJustOver: async (H) => { await tuned(H, 'zinc', 8.8); },
  advJustUnder: async (H) => { await tuned(H, 'copper', 10.8); },                                // (the longest line)
  advEdge: async (H) => { await tuned(H, 'calcium', 7); },
  advEight: async (H) => { await tuned(H, 'sodium', 8); },
  advEnergy: async (H) => { await tuned(H, 'sodium', 8); await open(H, 'graph', 'energyFreq'); },
  advGlass: async (H) => { await start(H, true, ['metal', 'zinc'], ['light', 'uv']); await H.toggle('vars', 'pane', true); await H.done(); },
};
