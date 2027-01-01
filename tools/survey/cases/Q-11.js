// Q-11 광전 효과와 관련 기술: the arrangements the unit's survey looks at.
export const mode = 'basic';

const open = async (H, menu, id) => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(1500); };
const put = async (H, ...sets) => { for (const [id, v] of sets) await (typeof v === 'number' ? H.slider : H.choice)('vars', id, v); await H.done(); };
const scene = async (H, id, adv = false, ...sets) => {
  await H.stop(); if (Boolean(H.adv) !== adv) { await H.mode(adv); H.adv = adv; }
  await H.choice('vars', 'scene', id); await H.wait(2000); await H.action('time', 'reset'); await H.stop(); await put(H, ...sets); await H.wait(1000);
};
const premise = async (H) => { await H.done(); const b = [...H.qa('button')].find((e) => e.textContent.trim().startsWith('가정')); if (b.getAttribute('aria-expanded') !== 'true') H.click(b); await H.wait(600); };

export const cases = {
  // 기본: 광전 효과 실험
  tStart: async (H) => { await scene(H, 'tube', false, ['light', 'blue'], ['metal', 'cs'], ['power', '1'], ['volt', 1], ['link', 'help']); },
  tNone: async (H) => { await put(H, ['light', 'red'], ['metal', 'cu']); },
  tFull: async (H) => { await put(H, ['light', 'uv'], ['metal', 'cs'], ['power', '3'], ['volt', 4]); await H.toggle('layers', 'flow', true); await H.done(); },
  tBack: async (H) => { await put(H, ['volt', 2], ['link', 'stop']); },
  tNoLevels: async (H) => { await H.toggle('layers', 'flow', false); await H.toggle('layers', 'levels', false); await H.done(); },
  tSweep: async (H) => { await H.toggle('layers', 'levels', true); await put(H, ['light', 'yellow']); await H.action('inquiry', 'sweep'); await H.wait(3500); await H.stop(); await H.done(); },
  tSecond: async (H) => { await put(H, ['light', 'blue']); await H.action('inquiry', 'sweep'); await H.wait(6000); await H.stop(); await H.done(); },
  tPanel: async (H) => { await open(H, 'vars', 'volt'); },
  tCurrent: async (H) => { await open(H, 'graph', 'currentG'); },
  tEnergy: async (H) => { await open(H, 'graph', 'energyG'); },
  tGuess: async (H) => { await open(H, 'inquiry', 'powerQ'); },
  tLog: async (H) => { await open(H, 'inquiry', 'log1'); },
  tThink: async (H) => { await open(H, 'inquiry', 'think1'); },
  tPremise: async (H) => { await premise(H); },
  tPremiseGraph: async (H) => { await open(H, 'graph', 'currentG'); },
  // 기본: 태양 전지
  cStart: async (H) => { await scene(H, 'cell', false, ['lamp', 'phone'], ['on', '1']); },
  cNone: async (H) => { await put(H, ['on', '0']); },
  cUv: async (H) => { await put(H, ['lamp', 'uv'], ['on', '3']); await H.toggle('layers', 'flow', true); await H.done(); },
  cBands: async (H) => { await H.toggle('layers', 'bands', true); await put(H, ['lamp', 'ir'], ['on', '2']); },
  cNoted: async (H) => { await H.toggle('layers', 'bands', false); await H.toggle('layers', 'flow', false); await H.action('inquiry', 'rec2'); await H.done(); },
  cPanel: async (H) => { await open(H, 'vars', 'lamp'); },
  cGraph: async (H) => { await open(H, 'graph', 'lampsG'); },
  cLog: async (H) => { await open(H, 'inquiry', 'log2'); },
  cThink: async (H) => { await open(H, 'inquiry', 'think2'); },
  cPremise: async (H) => { await premise(H); },
  cPremiseGraph: async (H) => { await open(H, 'graph', 'lampsG'); },
  // 심화: 광전 효과 실험
  aStart: async (H) => { const b = [...H.qa('button')].find((e) => e.textContent.trim().startsWith('가정')); if (b.getAttribute('aria-expanded') === 'true') H.click(b); await scene(H, 'tube', true, ['light', 'blue'], ['metal', 'cs'], ['power', '1'], ['volt', 1], ['link', 'help']); },
  aEven: async (H) => { await put(H, ['evenL', 'energy'], ['light', 'uv'], ['power', '3'], ['volt', 4]); await H.toggle('layers', 'flow', true); await H.done(); },
  aSweep: async (H) => { await H.toggle('layers', 'flow', false); await put(H, ['light', 'yellow'], ['power', '1']); await H.action('inquiry', 'sweep'); await H.wait(3500); await H.stop(); await H.done(); },
  aSecond: async (H) => { await put(H, ['light', 'blue']); await H.action('inquiry', 'sweep'); await H.wait(6000); await H.stop(); await H.done(); },
  aPanel: async (H) => { await open(H, 'vars', 'evenL'); },
  aCurrent: async (H) => { await open(H, 'graph', 'currentG'); },
  aEnergy: async (H) => { await open(H, 'graph', 'energyG'); },
  aLog: async (H) => { await open(H, 'inquiry', 'log1'); },
  aThink: async (H) => { await open(H, 'inquiry', 'think1a'); },
  aPremiseGraph: async (H) => { await premise(H); await open(H, 'graph', 'energyG'); },
  // 심화: 태양 전지
  bStart: async (H) => { const b = [...H.qa('button')].find((e) => e.textContent.trim().startsWith('가정')); if (b.getAttribute('aria-expanded') === 'true') H.click(b); await scene(H, 'cell', true, ['lamp', 'tune'], ['nm', 700], ['on', '1']); },
  bLong: async (H) => { await put(H, ['nm', 1150], ['on', '3'], ['evenK', 'energy']); },
  bBands: async (H) => { await H.toggle('layers', 'bands', true); await put(H, ['nm', 300]); },
  bPanel: async (H) => { await H.toggle('layers', 'bands', false); await open(H, 'vars', 'nm'); },
  bGraph: async (H) => { await open(H, 'graph', 'waveG'); },
  bThink: async (H) => { await open(H, 'inquiry', 'think2a'); },
  bPremiseGraph: async (H) => { await premise(H); await open(H, 'graph', 'waveG'); },
};
