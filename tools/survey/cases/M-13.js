// M-13 탄성파의 성질과 활용: the arrangements the unit's survey looks at (심화: it shows all the basic mode does, and more).
export const mode = 'adv';

const wave = async (H, way, coil = 'thick') => {
  await H.stop(); await H.choice('vars', 'scene', 'wave'); await H.choice('vars', 'way', way); await H.choice('vars', 'coil', coil);
  for (const id of ['velocity', 'points', 'marks']) await H.toggle('layers', id, true);
  await H.action('time', 'reset'); await H.done();
};
const bound = async (H, end) => { await H.stop(); await H.choice('vars', 'scene', 'bound'); await H.choice('vars', 'end', end); if (end !== 'free') await H.toggle('layers', 'force', true); await H.action('time', 'reset'); await H.done(); };

export const cases = {
  sideStart: async (H) => { await wave(H, 'side'); },
  sideRun: async (H) => { await wave(H, 'side'); await H.action('time', 'twice'); await H.done(); await H.play(1500); },
  sideSteady: async (H) => { await wave(H, 'side'); await H.slider('vars', 'freq', 2); await H.toggle('time', 'steady', true); await H.done(); await H.play(3000); },
  pushSteady: async (H) => { await wave(H, 'push'); await H.slider('vars', 'freq', 1.5); await H.toggle('time', 'steady', true); await H.done(); await H.play(3000); },
  pushRun: async (H) => { await wave(H, 'push', 'thin'); await H.action('time', 'twice'); await H.done(); await H.play(1500); },
  fixedRun: async (H) => { await bound(H, 'fixed'); await H.action('time', 'once'); await H.done(); await H.play(2500); },
  freeStart: async (H) => { await bound(H, 'free'); },
  fixedHit: async (H) => { await bound(H, 'fixed'); await H.action('time', 'once'); await H.done(); await H.play(2050); },   // (the pulse at the post: both forces)
  upKnot: async (H) => { await bound(H, 'up'); await H.action('time', 'once'); await H.done(); await H.play(850); },
  upMeasured: async (H) => { await bound(H, 'up'); await H.toggle('layers', 'split', true); await H.action('time', 'once'); await H.done(); await H.play(1300); },   // (심화: the measured r, t, R, T in the list)
  sideFormula: async (H) => { await wave(H, 'side'); await H.toggle('time', 'steady', true); await H.done(); await H.play(2500); },
  upRun: async (H) => { await bound(H, 'up'); await H.action('time', 'once'); await H.done(); await H.play(1200); },
  downRun: async (H) => { await bound(H, 'down'); await H.action('time', 'once'); await H.done(); await H.play(1000); },
  echoStart: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'echo'); await H.action('time', 'reset'); await H.done(); },
  echoRun: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'echo'); await H.action('time', 'send'); await H.done(); await H.play(2500); },
  echoAnswer: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'echo'); await H.action('inquiry', 'answer'); await H.done(); },
};
