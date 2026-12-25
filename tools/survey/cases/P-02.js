// P-02 힘과 가속도: the arrangements the unit's survey looks at (심화: the list has the drag's line as well). An older unit:
// its names are laid out by stage.js keepClear — the survey also lists the names moved 30 px or more (harness.js moves()).
export const mode = 'adv';

const scene = async (H, id) => {
  await H.stop(); await H.choice('vars', 'scene', id); await H.action('time', 'reset');
  for (const t of ['forceArrow', 'velocityArrow', 'strobe', 'rateArrow']) await H.toggle('layers', t, true).catch(() => {});   // (the last: 심화 only)
  await H.toggle('layers', 'numbers', true); await H.done();
};
const open = async (H, id, menu) => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(400); };

export const cases = {
  pull: async (H) => { await scene(H, 'pull'); },
  pullRun: async (H) => { await scene(H, 'pull'); await H.play(1500); },                       // (the list follows the cart)
  pullFar: async (H) => { await scene(H, 'pull'); await H.slider('vars', 'force', 6); await H.done(); await H.play(2500); },   // (the cart at the far end of the track)
  pullDrag: async (H) => { await scene(H, 'pull'); await H.slider('vars', 'drag', 3); await H.slider('vars', 'mass', 3); await H.done(); await H.play(2000); },
  brake: async (H) => { await scene(H, 'brake'); },
  brakeRun: async (H) => { await scene(H, 'brake'); await H.slider('vars', 'speed', 1.5); await H.done(); await H.play(2500); },
  hang: async (H) => { await scene(H, 'hang'); },                                              // (two lists: the cart's and the weight's)
  hangRun: async (H) => { await scene(H, 'hang'); await H.slider('vars', 'hang', 0.5); await H.done(); await H.play(1200); },
  hangEnd: async (H) => { await scene(H, 'hang'); await H.play(8000); },
  noValues: async (H) => { await scene(H, 'pull'); await H.toggle('layers', 'numbers', false); await H.done(); },
  panel: async (H) => { await scene(H, 'pull'); await open(H, 'mass', 'vars'); },
  graph: async (H) => { await scene(H, 'hang'); await open(H, 'velocity', 'graph'); },
  basicPull: async (H) => { await H.mode(false); await scene(H, 'pull'); await H.play(1500); },   // (기본 last: the cases after a change of mode are looked at in that mode)
};
