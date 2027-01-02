// Q-12 레이저의 원리와 활용: the arrangements the unit's survey looks at.
export const mode = 'basic';

const open = async (H, menu, id) => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(1500); };
const put = async (H, ...sets) => { for (const [id, v] of sets) await (typeof v === 'number' ? H.slider : H.choice)('vars', id, v); await H.done(); };
const scene = async (H, id, adv = false, ...sets) => {
  await H.stop(); if (Boolean(H.adv) !== adv) { await H.mode(adv); H.adv = adv; }
  await H.choice('vars', 'scene', id); await H.wait(2000); await H.action('time', 'reset'); await H.stop(); await put(H, ...sets); await H.wait(1000);
};
const premise = async (H) => { await H.done(); const b = [...H.qa('button')].find((e) => e.textContent.trim().startsWith('가정')); if (b.getAttribute('aria-expanded') !== 'true') H.click(b); await H.wait(600); };

export const cases = {
  // 레이저 빛의 특징
  rStart: async (H) => { await scene(H, 'traits', false, ['source', 'torch'], ['slot', 'none'], ['far', 4]); },
  rNear: async (H) => { await put(H, ['source', 'laser'], ['slot', 'slits'], ['far', 1]); },
  rFar: async (H) => { await put(H, ['source', 'led'], ['slot', 'prism'], ['far', 8]); },
  rNoWaves: async (H) => { await H.toggle('layers', 'waves', false); await put(H, ['source', 'laser'], ['slot', 'none']); },
  rPanel: async (H) => { await H.toggle('layers', 'waves', true); await open(H, 'vars', 'far'); },
  rSpectrum: async (H) => { await put(H, ['source', 'led']); await open(H, 'graph', 'spectrumG'); },
  rAcross: async (H) => { await open(H, 'graph', 'acrossG'); },
  rNoted: async (H) => { await put(H, ['source', 'laser'], ['slot', 'slits']); await H.action('inquiry', 'rec1'); await H.done(); },
  rLog: async (H) => { await open(H, 'inquiry', 'log1'); },
  rThink: async (H) => { await open(H, 'inquiry', 'think1'); },
  rPremise: async (H) => { await premise(H); },
  rPremiseGraph: async (H) => { await open(H, 'graph', 'acrossG'); },
  // 유도 방출
  eStart: async (H) => { await scene(H, 'emit', false, ['light', 'fit'], ['sent', '6'], ['up', '5']); },
  eEnd: async (H) => { await H.play(6000); await H.done(); },
  eAlone: async (H) => { await put(H, ['light', 'none']); await H.play(1500); await H.done(); },
  eNoLevels: async (H) => { await H.toggle('layers', 'levels', false); await H.done(); },
  ePanel: async (H) => { await H.toggle('layers', 'levels', true); await open(H, 'vars', 'up'); },
  eGuess: async (H) => { await put(H, ['light', 'fit'], ['sent', '1'], ['up', '3']); await H.choice('inquiry', 'passQ', 'same'); await H.done(); await H.play(5200); await H.done(); },
  eTold: async (H) => { await put(H, ['sent', '6'], ['up', '6']); await H.play(5200); await H.done(); },
  eNoted: async (H) => { await H.action('inquiry', 'rec2'); await H.done(); },
  eOut: async (H) => { await open(H, 'graph', 'outG'); },
  eAsk: async (H) => { await open(H, 'inquiry', 'passQ'); },
  eLog: async (H) => { await open(H, 'inquiry', 'log2'); },
  eThink: async (H) => { await open(H, 'inquiry', 'think2'); },
  ePremise: async (H) => { await premise(H); },
  ePremiseGraph: async (H) => { await open(H, 'graph', 'outG'); },
  // 레이저 발생 장치
  lStart: async (H) => { await scene(H, 'laser', false, ['pump', 'high'], ['mirrors', 'in']); },
  lOn: async (H) => { await H.play(12000); await H.done(); },
  lOut: async (H) => { await put(H, ['mirrors', 'out']); },
  lPanel: async (H) => { await open(H, 'vars', 'pump'); },
  lGuess: async (H) => { await put(H, ['mirrors', 'in']); await H.choice('inquiry', 'mirrorQ', 'same'); await H.done(); },
  lEarly: async (H) => { await H.action('inquiry', 'rec3'); await H.done(); },
  lCount: async (H) => { await open(H, 'graph', 'countG'); },
  lEnergy: async (H) => { await open(H, 'graph', 'energyG'); },
  lAsk: async (H) => { await open(H, 'inquiry', 'mirrorQ'); },
  lLog: async (H) => { await open(H, 'inquiry', 'log3'); },
  lThink: async (H) => { await open(H, 'inquiry', 'think3'); },
  lPremise: async (H) => { await premise(H); },
  lPremiseGraph: async (H) => { await open(H, 'graph', 'energyG'); },
  // 광섬유와 광통신
  fStart: async (H) => { await scene(H, 'fiber', false, ['angle', 20], ['signal', 'a']); },
  fFlat: async (H) => { await put(H, ['angle', 0]); },
  fSteep: async (H) => { await put(H, ['angle', 60]); await H.play(3000); await H.done(); },
  fPanel: async (H) => { await open(H, 'vars', 'angle'); },
  fGuess: async (H) => { await put(H, ['angle', 31]); await H.choice('inquiry', 'angleQ', 'fade'); await H.done(); },
  fNoted: async (H) => { await H.action('inquiry', 'rec4'); await H.done(); },
  fSignal: async (H) => { await open(H, 'graph', 'signalG'); },
  fAsk: async (H) => { await open(H, 'inquiry', 'angleQ'); },
  fLog: async (H) => { await open(H, 'inquiry', 'log4'); },
  fWhy: async (H) => { await open(H, 'inquiry', 'why4'); },
  fThink: async (H) => { await open(H, 'inquiry', 'think4'); },
  fPremise: async (H) => { await premise(H); },
  fPremiseGraph: async (H) => { await open(H, 'graph', 'signalG'); },
  // 심화: 레이저의 처음 지름
  aBeam: async (H) => { await scene(H, 'traits', true, ['source', 'laser'], ['slot', 'none'], ['d0', 1], ['far', 8]); },
  aNoted: async (H) => { await H.action('inquiry', 'rec1'); await H.done(); },
  aPanel: async (H) => { await open(H, 'vars', 'd0'); },
  aLog: async (H) => { await open(H, 'inquiry', 'log1'); },
  aThink: async (H) => { await open(H, 'inquiry', 'think1a'); },
  aPremise: async (H) => { await premise(H); },
  aPremiseGraph: async (H) => { await open(H, 'graph', 'acrossG'); },
  // 심화: 반사율, 준위의 수
  bStart: async (H) => { await scene(H, 'laser', true, ['pump', 'high'], ['mirrors', 'in'], ['back', '70']); await H.play(12000); await H.done(); },
  bPanel: async (H) => { await open(H, 'vars', 'back'); },
  bLevels: async (H) => { await open(H, 'graph', 'levelsG'); },
  bLog: async (H) => { await open(H, 'inquiry', 'log3'); },
  bThink: async (H) => { await open(H, 'inquiry', 'think3a'); },
  bOut: async (H) => { await put(H, ['mirrors', 'out']); },
  bPremise: async (H) => { await premise(H); },
  bPremiseGraph: async (H) => { await open(H, 'graph', 'levelsG'); },
  // 심화: 광섬유의 종류, 임계각
  cStart: async (H) => { await scene(H, 'fiber', true, ['made', 'plastic'], ['angle', 30]); },
  cSteep: async (H) => { await put(H, ['angle', 60]); },
  cFlat: async (H) => { await put(H, ['angle', 0]); },
  cGlass: async (H) => { await put(H, ['made', 'glass'], ['angle', 15]); },
  cNoted: async (H) => { await H.action('inquiry', 'rec4'); await H.done(); },
  cLog: async (H) => { await open(H, 'inquiry', 'log4'); },
  cThink: async (H) => { await open(H, 'inquiry', 'think4a'); },
  cPremise: async (H) => { await premise(H); },
  cPremiseGraph: async (H) => { await open(H, 'graph', 'signalG'); },
  // 정면에서, 그리고 긴 안내가 떠 있을 때
  sSlits: async (H) => { await scene(H, 'traits', false, ['source', 'led'], ['slot', 'slits'], ['far', 8]); await premise(H); },
  sFront: async (H) => { await scene(H, 'laser', false, ['pump', 'high'], ['mirrors', 'in']); await H.view('fixed', 'front'); },
  sEmit: async (H) => { await scene(H, 'emit', false, ['light', 'other'], ['up', '0']); await H.choice('inquiry', 'passQ', 'same'); await H.done(); await H.play(6500); },
  sEmitFree: async (H) => { await H.view('free'); },
};
