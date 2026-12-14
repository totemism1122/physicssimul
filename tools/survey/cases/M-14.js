// M-14 도플러 효과: the arrangements the unit's survey looks at (심화: it shows all the basic mode does, and more).
export const mode = 'adv';

const scene = async (H, id) => {
  await H.stop(); await H.choice('vars', 'scene', id); await H.toggle('layers', 'lambda', true);
  await H.action('time', 'reset'); await H.done();
};

const open = async (H, id, menu = 'inquiry') => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); };

// (not counted: the notes to think about are left out, and fastWave and obsRatio on a short phone held upright (375×667) —
// an open reading panel covers the scene there by the frame's design, as in M-12)
export const cases = {
  srcStart: async (H) => { await scene(H, 'source'); },
  srcRun: async (H) => { await scene(H, 'source'); await H.play(6000); },
  srcEnd: async (H) => { await scene(H, 'source'); await H.play(17500); },
  srcLog: async (H) => { await scene(H, 'source'); await H.play(17500); await open(H, 'log'); await H.wait(200); },
  srcGuess: async (H) => { await scene(H, 'source'); await H.choice('inquiry', 'guess', 'high'); await H.play(17500); await open(H, 'guess'); await H.wait(200); },
  srcGraph: async (H) => { await scene(H, 'source'); await H.play(17500); await open(H, 'fab', 'graph'); await H.wait(200); },
  srcFar: async (H) => { await scene(H, 'source'); await H.slider('vars', 'dc', 0.35); await H.play(9000); },
  fastStart: async (H) => { await scene(H, 'source'); await H.slider('vars', 'vs', 2); await H.done(); },   // (the ring pulled furthest)
  srcLong: async (H) => { await scene(H, 'source'); await H.slider('vars', 'vs', 0.9); await H.play(5000); },   // (17,000 Hz: the longest line)
  obsAway: async (H) => { await scene(H, 'observer'); await H.slider('vars', 'svs', -0.5); await H.slider('vars', 'vo', -0.5); await H.play(1500); },
  fastRun: async (H) => { await scene(H, 'source'); await H.slider('vars', 'vs', 1.5); await H.play(1500); },
  fastPast: async (H) => { await scene(H, 'source'); await H.slider('vars', 'vs', 1.5); await H.play(4000); },
  fastWave: async (H) => { await scene(H, 'source'); await H.slider('vars', 'vs', 1.5); await H.play(3000); await open(H, 'wave', 'graph'); await H.wait(300); },
  slowSpheres: async (H) => { await scene(H, 'source'); await H.slider('vars', 'vs', 0.5); await H.toggle('layers', 'spheres', true); await H.play(5000); },
  obsRatio: async (H) => { await scene(H, 'observer'); await H.play(13500); await open(H, 'ratio', 'graph'); await H.wait(300); },
  obsStart: async (H) => { await scene(H, 'observer'); },
  obsRun: async (H) => { await scene(H, 'observer'); await H.play(3000); },
  obsLog: async (H) => { await scene(H, 'observer'); await H.play(13500); await open(H, 'logO'); await H.wait(200); },
};
