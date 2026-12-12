// M-12 단진동: the arrangements the unit's survey looks at (심화: it shows all the basic mode does, and more).
export const mode = 'adv';

const all = async (H, ids = ['velocity', 'accel', 'force']) => { for (const id of ids) await H.toggle('layers', id, true); };
const spring = async (H, way) => {
  await H.stop(); await H.choice('vars', 'scene', 'spring'); await H.choice('vars', 'way', way); await H.choice('inquiry', 'unknown', 'none');
  await all(H, ['disp', 'velocity', 'accel', 'force', 'strobe', ...(way === 'upright' ? ['paper'] : [])]); await H.action('time', 'reset'); await H.done();
};

export const cases = {
  levelStart: async (H) => { await spring(H, 'level'); },
  levelRun: async (H) => { await spring(H, 'level'); await H.play(1500); },
  uprightStart: async (H) => { await spring(H, 'upright'); },
  uprightRun: async (H) => { await spring(H, 'upright'); await H.play(1500); },
  unknownRun: async (H) => { await spring(H, 'upright'); await H.choice('inquiry', 'unknown', 'q'); await H.done(); await H.play(1500); await H.action('inquiry', 'answer'); await H.done(); },   // (the longest name: the answer)
  shadowStart: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'shadow'); await all(H, ['disp', 'angle', 'velocity', 'accel']); await H.action('time', 'reset'); await H.done(); },
  shadowRun: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'shadow'); await all(H, ['disp', 'angle', 'velocity', 'accel']); await H.action('vars', 'match'); await H.done(); await H.play(1500); },
  shadowAdv: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'shadow'); await all(H, ['disp', 'angle', 'velocity', 'accel']); await H.slider('vars', 'radius', 0.05); await H.slider('vars', 'phase', 90); await H.done(); await H.play(800); },
  dampFree: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'damp'); await H.toggle('vars', 'motor', false); await H.done(); await H.play(2500); },
  dampSkip: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'damp'); await H.toggle('vars', 'motor', true); await H.action('time', 'skip'); await H.done(); },
  dampRun: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'damp'); await H.toggle('vars', 'motor', true); await H.done(); await H.play(2000); },
};
