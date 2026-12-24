// Q-07 반도체 소자: the arrangements the unit's survey looks at (기본 first, then 심화).
export const mode = 'basic';

const open = async (H, menu, id) => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(1500); };
const put = async (H, ...sets) => { for (const [id, v] of sets) await (typeof v === 'number' ? H.slider : typeof v === 'boolean' ? H.toggle : H.choice)('vars', id, v); await H.done(); };
// a scene from its start in 기본 (or 심화), with these choices ([id, option]), sliders ([id, number]) and switches ([id, true])
const scene = async (H, id, adv = false, ...sets) => {
  await H.stop(); if (Boolean(H.adv) !== adv) { await H.mode(adv); H.adv = adv; }
  await H.choice('vars', 'scene', id); await H.action('time', 'reset'); await H.stop(); await put(H, ...sets);
};
const run = async (H, ms) => { await H.play(ms); await H.done(); };
const log = async (H, rec, table) => { await H.closePanel(); await H.action('inquiry', rec); await open(H, 'inquiry', table); };
const premise = async (H) => { await H.done(); const b = [...H.qa('button')].find((e) => e.textContent.trim().startsWith('가정')); if (b.getAttribute('aria-expanded') !== 'true') H.click(b); await H.wait(600); };

const sides = (H, on = true) => H.toggle('layers', 'sides', on), figs = async (H) => { await H.toggle('layers', 'figs', true); await H.done(); };

export const cases = {
  // 기본: 다이오드 하나
  hStart: async (H) => { await scene(H, 'rect', false, ['circuit', 'half']); },
  hRun: async (H) => { await run(H, 1500); },
  hSides: async (H) => { await sides(H); await run(H, 600); },
  hCap: async (H) => { await put(H, ['cap', true], ['v1', 9]); await run(H, 4300); },
  hFlip: async (H) => { await put(H, ['flip', true]); await run(H, 2500); },
  hPanel: async (H) => { await open(H, 'vars', 'v1'); },
  hVolt: async (H) => { await open(H, 'graph', 'voltG'); },
  hFlow: async (H) => { await open(H, 'graph', 'flowG'); },
  hLog: async (H) => { await run(H, 4500); await log(H, 'rec1', 'log1'); },
  hThink: async (H) => { await open(H, 'inquiry', 'think1'); },
  hPremise: async (H) => { await premise(H); },
  // 기본: LED 여섯 개
  sRun: async (H) => { await scene(H, 'rect', false, ['circuit', 'six']); await run(H, 150); },
  sSides: async (H) => { await sides(H); await run(H, 250); },
  sGraph: async (H) => { await open(H, 'graph', 'sixG'); },
  sLog: async (H) => { await run(H, 700); await log(H, 'rec6', 'log6'); },
  sThink: async (H) => { await open(H, 'inquiry', 'think6'); },
  sPremise: async (H) => { await premise(H); },
  // 기본: 트랜지스터, 직류
  tStart: async (H) => { await scene(H, 'tr', false, ['kind', 'npn'], ['use', 'dc'], ['vb', 2]); },
  tSides: async (H) => { await sides(H); await run(H, 1500); },
  tMost: async (H) => { await put(H, ['vb', 4]); await run(H, 1500); },
  tPnp: async (H) => { await put(H, ['kind', 'pnp'], ['vb', 1.5]); await run(H, 1500); },
  tTurn: async (H) => { await put(H, ['turn', true]); },
  tOpen: async (H) => { await put(H, ['turn', false], ['sw', false]); },
  tPanel: async (H) => { await put(H, ['sw', true]); await open(H, 'vars', 'vb'); },
  tFlow: async (H) => { await open(H, 'graph', 'dcG'); },
  tIc: async (H) => { await open(H, 'graph', 'icG'); },
  tEnergy: async (H) => { await open(H, 'graph', 'energyG'); },
  tLog: async (H) => { await log(H, 'rec2', 'log2'); },
  tThink: async (H) => { await open(H, 'inquiry', 'think2'); },
  tPremise: async (H) => { await premise(H); },
  // 기본: 트랜지스터, 소리 신호
  wStart: async (H) => { await scene(H, 'tr', false, ['kind', 'npn'], ['use', 'sound'], ['bias', 0]); await sides(H, false); await run(H, 600); },
  wBias: async (H) => { await put(H, ['bias', 2.2]); await sides(H); await run(H, 2600); },
  wHear: async (H) => { await H.choice('layers', 'hear', 'raw'); await H.done(); },
  wGraph: async (H) => { await H.choice('layers', 'hear', 'off'); await open(H, 'graph', 'waveG'); },
  wLog: async (H) => { await run(H, 2600); await log(H, 'rec3', 'log3'); },
  wThink: async (H) => { await open(H, 'inquiry', 'think3'); },
  wPremise: async (H) => { await premise(H); },
  // 기본: 논리 회로
  lAnd: async (H) => { await scene(H, 'logic', false, ['gate', 'and'], ['dev', 'switch'], ['a', false], ['b', false]); },
  lAndOn: async (H) => { await put(H, ['a', true], ['b', true]); await figs(H); },
  lAndTr: async (H) => { await put(H, ['dev', 'tr']); },
  lOrTr: async (H) => { await put(H, ['gate', 'or']); },
  lOr: async (H) => { await put(H, ['dev', 'switch']); },
  lNot: async (H) => { await put(H, ['gate', 'not']); },
  lNotTr: async (H) => { await put(H, ['dev', 'tr']); },
  lTable: async (H) => { await open(H, 'inquiry', 'truth'); },
  lThink: async (H) => { await open(H, 'inquiry', 'think4'); },
  lPremise: async (H) => { await premise(H); },
  // 심화: 정류 회로
  xFull: async (H) => { await scene(H, 'rect', true, ['circuit', 'full'], ['cap', false]); await sides(H); await run(H, 1500); },
  xFullCap: async (H) => { await put(H, ['cap', true], ['v1', 9], ['c1', 50], ['r1', 0.5], ['f1', 200]); await run(H, 4200); },
  xFlow: async (H) => { await open(H, 'graph', 'flowG'); },
  xLog1: async (H) => { await run(H, 4500); await log(H, 'rec1', 'log1'); },
  xThink1: async (H) => { await open(H, 'inquiry', 'think1a'); },
  xPremise1: async (H) => { await premise(H); },
  xHalf: async (H) => { await put(H, ['circuit', 'half'], ['cap', true]); await run(H, 3300); },
  // 심화: 트랜지스터
  xTr: async (H) => { await scene(H, 'tr', true, ['use', 'dc'], ['vb', 4], ['gain', 200]); await sides(H); await run(H, 500); },
  xTrLow: async (H) => { await put(H, ['vb', 0.5]); },
  xVce: async (H) => { await open(H, 'graph', 'vceG'); },
  xLog2: async (H) => { await log(H, 'rec2', 'log2'); },
  xThink2: async (H) => { await open(H, 'inquiry', 'think2a'); },
  xPremise2: async (H) => { await premise(H); },
  xSound: async (H) => { await put(H, ['use', 'sound'], ['bias', 2.2], ['amp', 1]); await run(H, 2700); },
  xOut: async (H) => { await open(H, 'graph', 'outG'); },
  xLog3: async (H) => { await run(H, 2700); await log(H, 'rec3', 'log3'); },
  xThink3: async (H) => { await open(H, 'inquiry', 'think3a'); },
  xPremise3: async (H) => { await premise(H); },
  // 심화: 논리 회로
  xNand: async (H) => { await scene(H, 'logic', true, ['gate', 'nand'], ['dev', 'switch'], ['a', true], ['b', true]); await figs(H); },
  xNandTr: async (H) => { await put(H, ['dev', 'tr']); },
  xNorTr: async (H) => { await put(H, ['gate', 'nor']); },
  xNor: async (H) => { await put(H, ['dev', 'switch']); },
  xAny: async (H) => { await put(H, ['gate', 'not'], ['dev', 'tr'], ['va', 2]); },
  xLevel: async (H) => { await open(H, 'graph', 'levelG'); },
  xVa: async (H) => { await open(H, 'vars', 'va'); },
  xThink4: async (H) => { await open(H, 'inquiry', 'think4a'); },
  xPremise4: async (H) => { await premise(H); },
};
