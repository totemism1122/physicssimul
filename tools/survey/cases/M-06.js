// M-06 일반 상대론: the arrangements the unit's survey looks at (all in 심화). Each sets the screen up from wherever
// the one before left it; the survey then looks at it from every view.
export const mode = 'adv';

export const cases = {
  liftStop: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'lift'); await H.choice('vars', 'view1', 'lift'); await H.choice('vars', 'ride', 'upstop'); await H.choice('vars', 'who', 'out'); await H.action('time', 'reset'); await H.done(); await H.play(2500); },
  liftIn: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'lift'); await H.choice('vars', 'view1', 'lift'); await H.choice('vars', 'ride', 'up'); await H.choice('vars', 'who', 'in'); await H.action('time', 'reset'); await H.done(); await H.play(2000); },
  pairRest: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'lift'); await H.choice('vars', 'view1', 'pair'); await H.choice('vars', 'pairKind', 'rest'); await H.toggle('layers', 'reveal', true); await H.action('time', 'drop'); await H.done(); await H.wait(1200); await H.stop(); },
  pairFree: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'lift'); await H.choice('vars', 'view1', 'pair'); await H.choice('vars', 'pairKind', 'free'); await H.toggle('layers', 'reveal', true); await H.action('time', 'drop'); await H.done(); await H.wait(1500); await H.stop(); },
  car: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'lift'); await H.choice('vars', 'view1', 'car'); await H.slider('vars', 'dollM', 1); await H.done(); await H.play(1500); },
  shipSpace: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'ship'); await H.choice('vars', 'place', 'space'); await H.slider('vars', 'sacc', 3); await H.toggle('vars', 'fastBall', true); await H.choice('vars', 'who', 'out'); await H.action('time', 'reset'); await H.done(); await H.play(2500); },
  shipEarth: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'ship'); await H.choice('vars', 'place', 'earth'); await H.toggle('vars', 'fastBall', false); await H.action('time', 'reset'); await H.done(); await H.play(2500); },
  sun15: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'lens'); await H.choice('vars', 'lensKind', 'sun'); await H.slider('vars', 'sunB', 1.5); await H.toggle('layers', 'newton', true); await H.done(); },
  sun06: async (H) => { await H.choice('vars', 'scene', 'lens'); await H.choice('vars', 'lensKind', 'sun'); await H.slider('vars', 'sunB', 0.6); await H.toggle('layers', 'newton', true); await H.done(); },
  galaxy: async (H) => { await H.choice('vars', 'scene', 'lens'); await H.choice('vars', 'lensKind', 'galaxy'); await H.toggle('layers', 'newton', true); await H.done(); },
};
