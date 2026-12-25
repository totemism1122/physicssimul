// P-11 자성체: the arrangements the unit's survey looks at (심화: the temperature's lines in the list). An older unit: its
// names are laid out by stage.js keepClear — the survey also lists the names moved 30 px or more (harness.js moves()).
export const mode = 'adv';

const start = async (H, kind, lift = 15) => {
  await H.stop(); await H.choice('vars', 'kind', kind); await H.slider('vars', 'temp', 20).catch(() => {}); await H.toggle('vars', 'flipped', false).catch(() => {});   // (심화 only)
  await H.slider('vars', 'lift', lift); await H.action('time', 'reset'); await H.stop();
  await H.toggle('layers', 'numbers', true); await H.done();
};
const open = async (H, id, menu) => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(400); };

export const cases = {
  far: async (H) => { await start(H, 'ferro'); },                                              // (as it opens, the values on)
  near: async (H) => { await start(H, 'ferro', 0); await H.play(2000); },                      // (the magnet down over the piece: the tip's place)
  mid: async (H) => { await start(H, 'ferro', 5); await H.play(2000); },
  hot: async (H) => { await start(H, 'ferro', 0); await H.slider('vars', 'temp', 900); await H.done(); await H.play(2000); },   // (심화: the list's longest, with the Curie temperature)
  flipped: async (H) => { await start(H, 'ferro', 0); await H.toggle('vars', 'flipped', true); await H.done(); await H.play(2000); },
  para: async (H) => { await start(H, 'para', 0); await H.play(2000); },                       // (the longest name of a material)
  dia: async (H) => { await start(H, 'dia', 0); await H.play(2000); },
  noValues: async (H) => { await start(H, 'ferro', 0); await H.toggle('layers', 'numbers', false); await H.done(); },
  panel: async (H) => { await start(H, 'ferro', 5); await open(H, 'lift', 'vars'); },
  graph: async (H) => { await start(H, 'ferro', 5); await open(H, 'fieldTime', 'graph'); },
  basicNear: async (H) => { await H.mode(false); await H.stop(); await H.slider('vars', 'lift', 0); await H.toggle('layers', 'numbers', true); await H.done(); await H.play(2000); },   // (기본 last)
};
