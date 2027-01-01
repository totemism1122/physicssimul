// Q-10 편광: the arrangements the unit's survey looks at (기본 first, then 심화).
export const mode = 'basic';

const open = async (H, menu, id) => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(1500); };
const put = async (H, ...sets) => { for (const [id, v] of sets) await (typeof v === 'number' ? H.slider : H.choice)('vars', id, v); await H.done(); };
// a kind of light from its start in 기본 (or 심화), with these choices ([id, option]) and sliders ([id, number])
const scene = async (H, id, adv = false, ...sets) => {
  await H.stop(); if (Boolean(H.adv) !== adv) { await H.mode(adv); H.adv = adv; }
  await H.choice('vars', 'scene', id); await H.wait(2000); await H.action('time', 'reset'); await H.stop(); await put(H, ...sets); await H.wait(1000);
};
const log = async (H, rec, table) => { await H.closePanel(); await H.action('inquiry', rec); await open(H, 'inquiry', table); };
const premise = async (H) => { await H.done(); const b = [...H.qa('button')].find((e) => e.textContent.trim().startsWith('가정')); if (b.getAttribute('aria-expanded') !== 'true') H.click(b); await H.wait(600); };

export const cases = {
  // 기본: 전구의 빛
  lStart: async (H) => { await scene(H, 'lamp', false, ['count', '1']); },
  lNone: async (H) => { await put(H, ['count', '0']); },
  lTwo: async (H) => { await put(H, ['count', '2'], ['a1', 0], ['a2', 90]); },
  lSplit: async (H) => { await H.toggle('layers', 'split', true); await H.toggle('layers', 'magnet', true); await H.done(); },
  lNoDials: async (H) => { await H.toggle('layers', 'split', false); await H.toggle('layers', 'magnet', false); await H.toggle('layers', 'dials', false); await H.done(); },
  lPanel: async (H) => { await H.toggle('layers', 'dials', true); await open(H, 'vars', 'a2'); },
  lGraph: async (H) => { await open(H, 'graph', 'lampG'); },
  lLog: async (H) => { await log(H, 'rec1', 'log1'); },
  lGuess: async (H) => { await open(H, 'inquiry', 'turnQ'); },
  lThink: async (H) => { await open(H, 'inquiry', 'think1'); },
  lPremise: async (H) => { await premise(H); },
  lPremiseGraph: async (H) => { await open(H, 'graph', 'lampG'); },
  // 기본: 수면의 반사광
  wStart: async (H) => { await scene(H, 'water', false, ['glasses', 'none']); },
  wNormal: async (H) => { await H.toggle('layers', 'normal', true); await H.done(); },
  wPolar: async (H) => { await put(H, ['glasses', 'polar'], ['tilt', 0]); },
  wSplit: async (H) => { await H.toggle('layers', 'split', true); await H.toggle('layers', 'magnet', true); await H.done(); },
  wTilted: async (H) => { await H.toggle('layers', 'split', false); await H.toggle('layers', 'magnet', false); await H.toggle('layers', 'normal', false); await put(H, ['tilt', 90]); },
  wDark: async (H) => { await put(H, ['glasses', 'dark'], ['tilt', 0]); },
  wNoDials: async (H) => { await H.toggle('layers', 'dials', false); await H.done(); },
  wPanel: async (H) => { await H.toggle('layers', 'dials', true); await open(H, 'vars', 'tilt'); },
  wGraph: async (H) => { await open(H, 'graph', 'waterG'); },
  wLog: async (H) => { await log(H, 'rec2', 'log2'); },
  wGuess: async (H) => { await open(H, 'inquiry', 'tiltQ'); },
  wThink: async (H) => { await open(H, 'inquiry', 'think2'); },
  wPremise: async (H) => { await premise(H); },
  wPremiseGraph: async (H) => { await open(H, 'graph', 'waterG'); },
  // 기본: 디스플레이의 빛
  sPhone: async (H) => { await scene(H, 'screen', false, ['device', 'phone'], ['aS', 0]); },
  sClock: async (H) => { await put(H, ['device', 'clock'], ['aS', 30]); },
  sPad: async (H) => { await put(H, ['device', 'pad'], ['aS', 90]); },
  sBeam: async (H) => { await put(H, ['device', 'beam'], ['aS', 60]); },
  sSplit: async (H) => { await H.toggle('layers', 'split', true); await H.toggle('layers', 'magnet', true); await H.done(); },
  sNoDials: async (H) => { await H.toggle('layers', 'split', false); await H.toggle('layers', 'magnet', false); await H.toggle('layers', 'dials', false); await H.done(); },
  sSweep: async (H) => { await H.toggle('layers', 'dials', true); await H.action('inquiry', 'sweep'); await H.wait(12000); await H.stop(); await H.done(); },
  sPanel: async (H) => { await open(H, 'vars', 'aS'); },
  sGraph: async (H) => { await open(H, 'graph', 'screenG'); },
  sLog: async (H) => { await open(H, 'inquiry', 'log3'); },
  sThink: async (H) => { await open(H, 'inquiry', 'think3'); },
  sPremise: async (H) => { await premise(H); },
  sPremiseGraph: async (H) => { await open(H, 'graph', 'screenG'); },
  // 심화: 전구의 빛
  laTwo: async (H) => { await scene(H, 'lamp', true, ['count', '2'], ['a1', 0], ['a2', 60]); },
  laThree: async (H) => { await put(H, ['count', '3'], ['a2', 90], ['aM', 45]); },
  laSplit: async (H) => { await H.toggle('layers', 'split', true); await H.toggle('layers', 'magnet', true); await H.done(); },
  laNoDials: async (H) => { await H.toggle('layers', 'split', false); await H.toggle('layers', 'magnet', false); await H.toggle('layers', 'dials', false); await H.done(); },
  laPanel: async (H) => { await H.toggle('layers', 'dials', true); await open(H, 'vars', 'aM'); },
  laGraph: async (H) => { await open(H, 'graph', 'lampG'); },
  laLog: async (H) => { await log(H, 'rec1', 'log1'); },
  laThink: async (H) => { await open(H, 'inquiry', 'think1a'); },
  laPremise: async (H) => { await premise(H); },
  laPremiseGraph: async (H) => { await open(H, 'graph', 'lampG'); },
  // 심화: 수면의 반사광
  waStart: async (H) => { await scene(H, 'water', true, ['glasses', 'none'], ['inc', 60]); },
  waNormal: async (H) => { await H.toggle('layers', 'normal', true); await put(H, ['glasses', 'polar'], ['tilt', 0], ['inc', 53]); },
  waSteep: async (H) => { await put(H, ['inc', 10]); },
  waMiddle: async (H) => { await put(H, ['inc', 30]); },
  waLow: async (H) => { await put(H, ['inc', 80], ['tilt', 90]); },
  waNoDials: async (H) => { await H.toggle('layers', 'normal', false); await H.toggle('layers', 'dials', false); await H.done(); },
  waPanel: async (H) => { await H.toggle('layers', 'dials', true); await put(H, ['inc', 53], ['tilt', 0]); await open(H, 'vars', 'inc'); },
  waGraph: async (H) => { await open(H, 'graph', 'reflG'); },
  waLog: async (H) => { await log(H, 'rec2', 'log2'); },
  waThink: async (H) => { await open(H, 'inquiry', 'think2a'); },
  waPremise: async (H) => { await premise(H); },
  waPremiseGraph: async (H) => { await open(H, 'graph', 'reflG'); },
  // 심화: 디스플레이의 빛
  saCirc: async (H) => { await scene(H, 'screen', true, ['device', 'circ'], ['aS', 30]); },
  saClock: async (H) => { await put(H, ['device', 'clock'], ['aS', 20]); },
  saGraph: async (H) => { await open(H, 'graph', 'screenG'); },
  saSweep: async (H) => { await put(H, ['device', 'circ']); await H.action('inquiry', 'sweep'); await H.wait(12000); await H.stop(); await open(H, 'inquiry', 'log3'); },
  saThink: async (H) => { await open(H, 'inquiry', 'think3a'); },
  saPremise: async (H) => { await premise(H); },
  saPremiseGraph: async (H) => { await open(H, 'graph', 'screenG'); },
};
