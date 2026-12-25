// P-12 전류의 자기 작용: the arrangements the unit's survey looks at (심화 first: it shows all the basic mode does, and
// more; then 기본, whose list of values is shorter). An older unit: its names are laid out by stage.js keepClear, so the
// survey also lists the names moved 30 px or more from where they were wanted (harness.js moves()).
export const mode = 'adv';

const start = async (H, shape, amps = 3) => {
  await H.stop(); await H.choice('vars', 'shape', shape); await H.slider('vars', 'amps', amps); await H.slider('vars', 'turn', 0).catch(() => {});   // (심화 only)
  for (const t of ['arrows', 'lines', 'filings', 'north']) await H.toggle('layers', t, false).catch(() => {});
  await H.toggle('layers', 'numbers', true); await H.done();
};
const open = async (H, id, menu) => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(400); };

export const cases = {
  line0: async (H) => { await start(H, 'line', 0); },                                          // (as it opens, the values on)
  line3: async (H) => { await start(H, 'line'); await H.toggle('layers', 'arrows', true); await H.toggle('layers', 'lines', true); await H.toggle('layers', 'north', true); await H.done(); },
  lineHigh: async (H) => { await start(H, 'line'); await H.slider('vars', 'gap', 10); await H.done(); },
  turned: async (H) => { await start(H, 'line'); await H.toggle('layers', 'north', true); await H.slider('vars', 'turn', 90); await H.done(); },   // (the apparatus turned: the north mark and the list stay)
  loop: async (H) => { await start(H, 'loop'); },                                              // (심화: the list's longest, with the formula's lines)
  loopWide: async (H) => { await start(H, 'loop'); await H.slider('vars', 'radius', 8); await H.done(); },
  coil: async (H) => { await start(H, 'coil'); await H.slider('vars', 'turns', 60); await H.done(); },
  noValues: async (H) => { await start(H, 'line'); await H.toggle('layers', 'numbers', false); await H.done(); },   // (the names alone)
  panel: async (H) => { await start(H, 'line'); await open(H, 'amps', 'vars'); },              // (a panel open: the names under it)
  graph: async (H) => { await start(H, 'line'); await open(H, 'fieldCurrent', 'graph'); },
  basicLine: async (H) => { await H.mode(false); await start(H, 'line'); },
  basicCoil: async (H) => { await start(H, 'coil'); },                                         // (기본 last: looked at in 기본)
};
