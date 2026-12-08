// M-09 열역학 제1법칙: the arrangements the unit's survey looks at. Each sets the screen up from wherever the one before
// left it; the survey then looks at it from every view (심화: it shows all the basic mode does, and more).
export const mode = 'adv';

const fire = async (H, tinder, push) => { await H.stop(); await H.choice('vars', 'scene', 'fire'); await H.choice('vars', 'tinder', tinder); await H.slider('vars', 'push', push); await H.action('time', 'reset'); await H.done(); };
const proc = async (H, p, gas = 'mono') => { await H.stop(); await H.choice('vars', 'scene', 'proc'); await H.choice('vars', 'proc', p); await H.choice('vars', 'gas', gas); await H.action('time', 'reset'); await H.done(); };

export const cases = {
  fireStart: async (H) => { await fire(H, 'cotton', 0.05); },
  fireBurnt: async (H) => { await fire(H, 'cotton', 0.03); await H.play(3000); },   // (burnt: the longest status line)
  fireSlow: async (H) => { await fire(H, 'tissue', 0.3); await H.play(8000); },     // (pushed slowly, cooled back: the piston at its lowest)
  fireNoLens: async (H) => { await fire(H, 'tissue', 0.3); await H.toggle('layers', 'lens', false); await H.done(); await H.play(8000); },   // (the magnifier off: the scene is not drawn every frame — the lists must follow a glide to a fixed view)
  procT: async (H) => { await proc(H, 'T'); await H.action('time', 'expand'); await H.done(); await H.play(9000); },
  procA: async (H) => { await proc(H, 'A'); await H.action('time', 'squeeze'); await H.done(); await H.play(3000); },
  procAdi: async (H) => { await proc(H, 'A', 'di'); await H.action('time', 'squeeze'); await H.done(); await H.play(3000); },   // (심화: the gas line and the two P V^γ lines, the longest list)
  procVdi: async (H) => { await proc(H, 'V', 'di'); await H.play(36000); },   // (심화, diatomic to 900 K: the heat arrow at its longest)
  procP: async (H) => { await proc(H, 'P'); await H.play(17000); },                  // (the piston at its highest)
  procPw: async (H) => { await proc(H, 'P'); await H.slider('vars', 'weights', 5); await H.done(); await H.play(20000); },   // (five weights at the top: the longest piston name)
  procV: async (H) => { await proc(H, 'V'); await H.done(); await H.play(20000); },                  // (900 K: the longest note)
};
