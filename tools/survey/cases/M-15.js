// M-15 음파의 간섭과 소음 제어: the arrangements the unit's survey looks at (심화: it shows all the basic mode does, and more).
export const mode = 'adv';

const scene = async (H, id) => {
  await H.stop(); await H.choice('vars', 'scene', id); await H.action('time', 'reset'); await H.done();
};

export const cases = {
  twoStart: async (H) => { await scene(H, 'two'); },
  twoRun: async (H) => { await scene(H, 'two'); await H.play(5000); },
  twoLines: async (H) => { await scene(H, 'two'); await H.toggle('layers', 'lines', true); await H.toggle('layers', 'map', true); await H.play(5000); },
  ancOff: async (H) => { await scene(H, 'anc'); await H.play(1500); },
  ancHand: async (H) => { await scene(H, 'anc'); await H.choice('vars', 'anc', 'hand'); await H.play(1500); },
  ancTwo: async (H) => { await scene(H, 'anc'); await H.choice('vars', 'noise', 'two'); await H.choice('vars', 'anc', 'auto'); await H.play(1500); },
  ancTau: async (H) => { await scene(H, 'anc'); await H.choice('vars', 'noise', 'two'); await H.choice('vars', 'anc', 'auto'); await H.slider('vars', 'tau', 0.15); await H.play(1500); },
  beat: async (H) => { await scene(H, 'beat'); await H.slider('vars', 'fB', 436); await H.done(); },
};
