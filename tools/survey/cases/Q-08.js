// Q-08 빛의 간섭과 회절: the arrangements the unit's survey looks at (기본 first, then 심화).
export const mode = 'basic';

const open = async (H, menu, id) => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(1500); };
const put = async (H, ...sets) => { for (const [id, v] of sets) await (typeof v === 'number' ? H.slider : H.choice)('vars', id, v); await H.done(); };
const show = async (H, ...ids) => { for (const id of ids) await H.toggle('layers', id, true); await H.done(); };
// a scene from its start in 기본 (or 심화), with these choices ([id, option]) and sliders ([id, number]); the bench dissolves and the boards slide into place
const scene = async (H, id, adv = false, ...sets) => {
  await H.stop(); if (Boolean(H.adv) !== adv) { await H.mode(adv); H.adv = adv; }
  await H.choice('vars', 'scene', id); await H.wait(3000); await H.action('time', 'reset'); await H.stop(); await put(H, ...sets); await H.wait(1500);
};
const run = async (H, ms) => { await H.play(ms); await H.done(); };
const log = async (H, rec, table) => { await H.closePanel(); await H.action('inquiry', rec); await open(H, 'inquiry', table); };
const premise = async (H) => { await H.done(); const b = [...H.qa('button')].find((e) => e.textContent.trim().startsWith('가정')); if (b.getAttribute('aria-expanded') !== 'true') H.click(b); await H.wait(600); };

export const cases = {
  // 기본: 비누막
  fStart: async (H) => { await scene(H, 'film'); },
  fLayers: async (H) => { await show(H, 'waves', 'turns'); },
  fRun: async (H) => { await run(H, 3000); },
  fTop: async (H) => { await put(H, ['h', 9.5]); },
  fLow: async (H) => { await put(H, ['h', 0.5]); },
  fPanel: async (H) => { await open(H, 'vars', 'h'); },
  fThick: async (H) => { await open(H, 'graph', 'thickG'); },
  fGraph: async (H) => { await open(H, 'graph', 'filmG'); },
  fLog: async (H) => { await log(H, 'rec1', 'log1'); },
  fThink: async (H) => { await open(H, 'inquiry', 'think1'); },
  fPremise: async (H) => { await premise(H); },
  // 기본: 물결파
  tStart: async (H) => { await scene(H, 'tank'); },
  tRun: async (H) => { await run(H, 4000); },
  tLayers: async (H) => { await show(H, 'straight', 'gauge'); },
  tWide: async (H) => { await put(H, ['gap', 25], ['freq', 70]); await run(H, 4000); },
  tPanel: async (H) => { await open(H, 'vars', 'gap'); },
  tGraph: async (H) => { await open(H, 'graph', 'tankG'); },
  tLog: async (H) => { await log(H, 'rec2', 'log2'); },
  tThink: async (H) => { await open(H, 'inquiry', 'think2'); },
  tPremise: async (H) => { await premise(H); },
  // 기본: 단일 슬릿
  sStart: async (H) => { await scene(H, 'slit'); },
  sLayers: async (H) => { await show(H, 'band', 'own'); },
  sNear: async (H) => { await put(H, ['far', 0.5]); await H.wait(1500); },
  sFar: async (H) => { await put(H, ['far', 1.5]); await H.wait(1500); },
  sNone: async (H) => { await put(H, ['slit', 'none']); },
  sGraph: async (H) => { await scene(H, 'slit'); await open(H, 'graph', 'slitG'); },
  sWidth: async (H) => { await open(H, 'graph', 'widthG'); },
  sLog: async (H) => { await log(H, 'rec3', 'log3'); },
  sThink: async (H) => { await open(H, 'inquiry', 'think3'); },
  sPremise: async (H) => { await premise(H); },
  // 기본: 두 광원
  pStart: async (H) => { await scene(H, 'pair'); },
  pRays: async (H) => { await show(H, 'rays'); },
  pWide: async (H) => { await put(H, ['apart', 10]); },
  pClose: async (H) => { await put(H, ['apart', 0.5]); },
  pPanel: async (H) => { await open(H, 'vars', 'apart'); },
  pGraph: async (H) => { await open(H, 'graph', 'pairG'); },
  pLog: async (H) => { await log(H, 'rec4', 'log4'); },
  pThink: async (H) => { await open(H, 'inquiry', 'think4'); },
  pPremise: async (H) => { await premise(H); },
  // 심화: 비누막, 비스듬히
  xFilm: async (H) => { await scene(H, 'film', true, ['look', 60]); await show(H, 'waves', 'turns'); },
  xFilmRun: async (H) => { await run(H, 3000); },
  xSpec: async (H) => { await open(H, 'graph', 'specG'); },
  xFilmLog: async (H) => { await log(H, 'rec1', 'log1'); },
  xFilmThink: async (H) => { await open(H, 'inquiry', 'think1a'); },
  xFilmPremise: async (H) => { await premise(H); },
  // 심화: 물결파
  xTank: async (H) => { await scene(H, 'tank', true, ['gap', 25], ['freq', 70]); await show(H, 'straight', 'gauge', 'calm'); await run(H, 4000); },
  xTankLog: async (H) => { await log(H, 'rec2', 'log2'); },
  xTankThink: async (H) => { await open(H, 'inquiry', 'think2a'); },
  xTankPremise: async (H) => { await premise(H); },
  xTankNone: async (H) => { await scene(H, 'tank', true, ['gap', 5], ['freq', 20]); await run(H, 4000); },
  // 심화: 단일 슬릿, 연속 조절
  xSlit: async (H) => { await scene(H, 'slit', true, ['holes', 'one'], ['slit', 'var'], ['a', 0.1], ['lampS', 'any'], ['nm', 700], ['far', 1.5]); await show(H, 'band', 'own'); },
  xSlitNear: async (H) => { await put(H, ['far', 0.5], ['a', 0.4]); await H.wait(1500); },
  xSlitWidth: async (H) => { await open(H, 'graph', 'widthG'); },
  xSlitLog: async (H) => { await log(H, 'rec3', 'log3'); },
  xSlitThink: async (H) => { await open(H, 'inquiry', 'think3a'); },
  xSlitPremise: async (H) => { await premise(H); },
  xSlitWhite: async (H) => { await put(H, ['lampS', 'white']); await open(H, 'graph', 'widthG'); },
  xSlitWhiteLog: async (H) => { await log(H, 'rec3', 'log3'); },
  // 심화: 여러 슬릿
  xMany: async (H) => { await scene(H, 'slit', true, ['holes', 'many']); },
  xTwo: async (H) => { await put(H, ['lampN', 'two'], ['off', 60], ['order', '2']); },
  xHard: async (H) => { await put(H, ['count', '10'], ['off', 50], ['order', '1']); },
  xManyG: async (H) => { await open(H, 'graph', 'manyG'); },
  xZoomG: async (H) => { await open(H, 'graph', 'zoomG'); },
  xManyLog: async (H) => { await log(H, 'rec5', 'log5'); },
  xManyThink: async (H) => { await open(H, 'inquiry', 'think5a'); },
  xManyPremise: async (H) => { await premise(H); },
  // 심화: 두 광원
  xPair: async (H) => { await scene(H, 'pair', true); await show(H, 'rays'); },
  xPairWide: async (H) => { await put(H, ['hole', 0.5], ['apart', 10]); },
  xPairClose: async (H) => { await put(H, ['apart', 0.5]); },
  xHole: async (H) => { await open(H, 'vars', 'hole'); },
  xLeast: async (H) => { await open(H, 'graph', 'leastG'); },
  xPairLog: async (H) => { await log(H, 'rec4', 'log4'); },
  xEyes: async (H) => { await open(H, 'inquiry', 'eyes'); },
  xPairThink: async (H) => { await open(H, 'inquiry', 'think4a'); },
  xPairPremise: async (H) => { await premise(H); },
};
