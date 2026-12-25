// M-04 케플러 법칙과 중력: the arrangements the unit's survey looks at (심화: the laws' lines beside the list, and the double
// star). An older unit: its names are laid out by stage.js keepClear — the survey also lists the names moved 30 px or more
// from where they were wanted (harness.js moves()).
export const mode = 'adv';

const MARKS = ['velocity', 'force', 'path', 'marks', 'sweep', 'ellipse', 'foci', 'spin'];
const scene = async (H, id, marks = false) => {
  await H.stop(); await H.choice('vars', 'scene', id); await H.action('time', 'reset'); await H.stop();
  for (const t of MARKS) { try { await H.toggle('layers', t, marks); } catch { /* (not in this scene) */ } }
  await H.toggle('layers', 'numbers', true); await H.done();
};
const open = async (H, id, menu) => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(400); };

export const cases = {
  sun: async (H) => { await scene(H, 'sun'); },                                                // (the planet being placed: its three names by the Sun)
  sunMarks: async (H) => { await scene(H, 'sun', true); },
  sunRun: async (H) => { await scene(H, 'sun', true); await H.play(1500); },                   // (the ellipse's names, the two distances to the foci, the area)
  sunFar: async (H) => { await scene(H, 'sun', true); await H.play(4500); },
  sunWide: async (H) => { await scene(H, 'sun', true); await H.slider('vars', 'dist', 1.6); await H.slider('vars', 'speed', 20); await H.done(); await H.play(2000); },
  earthPlanet: async (H) => { await scene(H, 'sun', true); await H.choice('vars', 'planet', 'earth'); await H.done(); await H.play(2000); },
  trio: async (H) => { await scene(H, 'sun'); await H.action('inquiry', 'trio'); await H.done(); await H.play(2000); },   // (A, B, C by the three planets)
  pair: async (H) => { await scene(H, 'sun', true); await H.choice('vars', 'center', 'pair'); await H.done(); await H.play(1500); await H.choice('vars', 'center', 'sun'); await H.done(); },
  earth: async (H) => { await scene(H, 'earth'); },
  earthMarks: async (H) => { await scene(H, 'earth', true); await H.play(1500); },
  earthHigh: async (H) => { await scene(H, 'earth', true); await H.slider('vars', 'sat', 42160); await H.done(); await H.play(1500); },
  twoSats: async (H) => { await scene(H, 'earth', true); await H.action('inquiry', 'twoSats'); await H.done(); await H.play(1500); },
  noValues: async (H) => { await scene(H, 'sun', true); await H.toggle('layers', 'numbers', false); await H.done(); },
  panel: async (H) => { await scene(H, 'sun', true); await open(H, 'dist', 'vars'); },
  graph: async (H) => { await scene(H, 'sun', true); await H.play(1500); await open(H, 'gd', 'graph'); },
  basicSun: async (H) => { await H.mode(false); await scene(H, 'sun', true); await H.play(1500); },   // (기본 last: the cases after a change of mode are looked at in that mode)
};
