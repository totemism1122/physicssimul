// Q-03 전류에 의한 자기장: the arrangements the unit's survey looks at (기본 first, then 심화).
export const mode = 'basic';

const open = async (H, id, menu) => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(1500); };
// a scene from its start in 기본 (or 심화), the display menu's toggles put back as they start
const scene = async (H, id, adv = false) => {
  await H.stop(); if (Boolean(H.adv) !== adv) { await H.mode(adv); H.adv = adv; }
  await H.choice('vars', 'scene', id); await H.action('time', 'reset'); await H.stop();
  for (const t of ['arrows', 'parts', 'compare', 'pieces']) { try { await H.toggle('layers', t, false); } catch { /* (not in this scene) */ } }
  await H.choice('layers', 'form', 'flat'); await H.done();
};
const wires = async (H, a, b, aDir = 'up', bDir = 'down', adv = false) => {
  await scene(H, 'wires', adv); await H.slider('vars', 'aAmps', a); await H.slider('vars', 'bAmps', b); await H.choice('vars', 'aDir', aDir); await H.choice('vars', 'bDir', bDir); await H.done();
};
const rings = async (H, n, adv = false) => { await scene(H, 'rings', adv); await H.slider('vars', 'rings', n); await H.done(); };

export const cases = {
  // 기본: 나란한 두 직선 도선
  wStart: async (H) => { await scene(H, 'wires'); },
  wPanel: async (H) => { await open(H, 'aAmps', 'vars'); },
  wParts: async (H) => { await wires(H, 4, 1.5); await H.toggle('layers', 'arrows', true); await H.toggle('layers', 'parts', true); await H.done(); },
  wBoth: async (H) => { await H.choice('layers', 'show', 'both'); await H.done(); },
  wBothSpace: async (H) => { await H.choice('layers', 'form', 'space'); await H.done(); },   // (A and B apart are drawn on the board only)
  wSpace: async (H) => { await H.choice('layers', 'show', 'sum'); await H.done(); },
  wTrace: async (H) => { await scene(H, 'wires'); await H.play(4000); await H.done(); },
  wZero: async (H) => { await scene(H, 'wires'); await H.action('inquiry', 'exSame'); await H.choice('inquiry', 'zeroQ', 'between'); await H.action('inquiry', 'zeroShow'); await H.done(); },
  wZeroOpp: async (H) => { await H.action('inquiry', 'exOpp'); await H.action('inquiry', 'zeroShow'); await H.done(); },
  wGraph: async (H) => { await open(H, 'along', 'graph'); },
  wLog: async (H) => { await H.closePanel(); await H.action('inquiry', 'rec1'); await open(H, 'log1', 'inquiry'); },
  wThink: async (H) => { await open(H, 'think1', 'inquiry'); },
  // 기본: 원형 도선에서 솔레노이드로
  rStart: async (H) => { await rings(H, 1); },
  rCompare: async (H) => { await H.toggle('layers', 'compare', true); await H.toggle('layers', 'arrows', true); await H.done(); },
  rPieces: async (H) => { await H.toggle('layers', 'compare', false); await H.toggle('layers', 'pieces', true); await H.done(); },
  rPts: async (H) => { await rings(H, 1); await H.toggle('inquiry', 'pts', true); await H.choice('inquiry', 'ptsQ', 'Q'); await H.action('inquiry', 'ptsShow'); await H.done(); },
  rSpace: async (H) => { await H.toggle('inquiry', 'pts', false); await H.choice('layers', 'form', 'space'); await H.done(); },
  r50: async (H) => { await rings(H, 50); await H.toggle('layers', 'arrows', true); await H.done(); },
  rGraph: async (H) => { await open(H, 'axisR', 'graph'); },
  rLog: async (H) => { await H.closePanel(); await H.action('inquiry', 'rec2'); await open(H, 'log2', 'inquiry'); },
  rThink: async (H) => { await open(H, 'think2', 'inquiry'); },
  // 심화
  aEarth: async (H) => { await wires(H, 10, 0, 'up', 'down', true); await H.toggle('vars', 'earth', true); await H.toggle('layers', 'arrows', true); await H.toggle('layers', 'parts', true); await H.action('inquiry', 'zeroShow'); await H.done(); },
  aEarthTwo: async (H) => { await H.slider('vars', 'aAmps', 5); await H.slider('vars', 'bAmps', 5); await H.choice('vars', 'bDir', 'up'); await H.action('inquiry', 'zeroShow'); await H.done(); },
  aEarthGraph: async (H) => { await open(H, 'along', 'graph'); },
  aGap2: async (H) => { await wires(H, 10, 10, 'up', 'down', true); await H.slider('vars', 'gap', 2); await H.toggle('layers', 'parts', true); await H.done(); },
  aGap36: async (H) => { await H.slider('vars', 'gap', 36); await H.done(); },
  aThink1: async (H) => { await open(H, 'think1a', 'inquiry'); },
  aCuts: async (H) => { await rings(H, 1, true); await H.toggle('layers', 'pieces', true); await H.done(); },
  aCuts64: async (H) => { await H.choice('layers', 'cuts', 'c64'); await H.choice('layers', 'cutScale', 'k2'); await H.done(); },
  aCuts4: async (H) => { await H.choice('layers', 'cuts', 'c4'); await H.choice('layers', 'cutScale', 'k20'); await H.done(); },
  aSole: async (H) => { await rings(H, 50, true); await H.slider('vars', 'amps', 5); await H.done(); },
  aSoleGraph: async (H) => { await open(H, 'axisR', 'graph'); },
  aThink2: async (H) => { await open(H, 'think2a', 'inquiry'); },
};
