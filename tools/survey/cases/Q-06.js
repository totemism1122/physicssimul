// Q-06 저항, 축전기, 인덕터의 활용: the arrangements the unit's survey looks at (기본 first, then 심화).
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

export const cases = {
  // 기본: 교류와 세 소자
  oR: async (H) => { await scene(H, 'one', false, ['part', 'R']); await run(H, 2500); },
  oRMost: async (H) => { await put(H, ['r1', 100], ['f1', 200]); await run(H, 1500); },
  oC: async (H) => { await put(H, ['part', 'C'], ['c1', 50]); await run(H, 2500); },
  oCFill: async (H) => { await put(H, ['fill', true]); await run(H, 2500); },
  oL: async (H) => { await put(H, ['part', 'L'], ['l1', 20]); await run(H, 2500); },
  oLMost: async (H) => { await put(H, ['l1', 100]); await run(H, 2500); },
  oPanel: async (H) => { await open(H, 'vars', 'f1'); },
  oFlow: async (H) => { await open(H, 'graph', 'flowG'); },
  oLog: async (H) => { await log(H, 'rec1', 'log1'); },
  oThink: async (H) => { await open(H, 'inquiry', 'think1'); },
  oPremise: async (H) => { await premise(H); },
  // 기본: 전기 진동
  lStart: async (H) => { await scene(H, 'lc', false, ['res2', 'none'], ['c2', 50], ['l2', 50]); },
  lRun: async (H) => { await run(H, 1400); },
  lMost: async (H) => { await put(H, ['c2', 100], ['l2', 100]); await run(H, 1100); },
  lLost: async (H) => { await put(H, ['res2', 'some'], ['c2', 50], ['l2', 20]); await run(H, 2400); },
  lBars: async (H) => { await open(H, 'graph', 'barsG'); },
  lSwing: async (H) => { await open(H, 'graph', 'swingG'); },
  lLog: async (H) => { await log(H, 'rec2', 'log2'); },
  lThink: async (H) => { await open(H, 'inquiry', 'think2'); },
  lPremise: async (H) => { await premise(H); },
  // 기본: RLC 회로와 공명
  rRun: async (H) => { await scene(H, 'rlc', false, ['r3', 10], ['l3', 50], ['c3', 50]); await run(H, 2600); },
  rTune: async (H) => { await H.action('vars', 'tune'); await run(H, 2000); },
  rMost: async (H) => { await put(H, ['r3', 50], ['l3', 100], ['c3', 100]); await run(H, 1500); },
  rRes: async (H) => { await open(H, 'graph', 'resG'); },
  rLog: async (H) => { await log(H, 'rec3', 'log3'); },
  rThink: async (H) => { await open(H, 'inquiry', 'think3'); },
  rPremise: async (H) => { await premise(H); },
  // 기본: 앰프
  aMid: async (H) => { await scene(H, 'use', false, ['device', 'amp'], ['treble', 5], ['bass', 5]); },
  aEnds: async (H) => { await put(H, ['treble', 10], ['bass', 0]); },
  aTone: async (H) => { await open(H, 'graph', 'toneG'); },
  aLog: async (H) => { await log(H, 'rec4', 'log4'); },
  aThink: async (H) => { await open(H, 'inquiry', 'think4'); },
  aPremise: async (H) => { await premise(H); },
  // 기본: 보안 검색대
  gStart: async (H) => { await scene(H, 'use', false, ['device', 'gate'], ['thing', 'big']); },
  gMid: async (H) => { await run(H, 1850); },
  gEnd: async (H) => { await run(H, 2600); },
  gCoin: async (H) => { await put(H, ['thing', 'coin']); await run(H, 1850); },
  gGraph: async (H) => { await open(H, 'graph', 'gateG'); },
  gLog: async (H) => { await log(H, 'rec5', 'log5'); },
  gThink: async (H) => { await open(H, 'inquiry', 'think5'); },
  gPremise: async (H) => { await premise(H); },
  // 심화: 교류와 세 소자
  xC: async (H) => { await scene(H, 'one', true, ['part', 'C'], ['f1', 100]); await run(H, 2500); },
  xL: async (H) => { await put(H, ['part', 'L']); await run(H, 2500); },
  xPhase: async (H) => { await open(H, 'graph', 'phaseG'); },
  xThink: async (H) => { await open(H, 'inquiry', 'think1a'); },
  xPremise: async (H) => { await premise(H); },
  // 심화: 전기 진동
  xOwn: async (H) => { await scene(H, 'lc', true, ['c2', 50], ['l2', 50], ['res2', 'set'], ['r2', 20]); await run(H, 700); },
  xOwnMost: async (H) => { await put(H, ['r2', 80]); await run(H, 5000); },
  xOwnPanel: async (H) => { await open(H, 'vars', 'r2'); },
  xDamp: async (H) => { await open(H, 'graph', 'dampG'); },
  xLog: async (H) => { await log(H, 'rec2', 'log2'); },
  xThink2: async (H) => { await open(H, 'inquiry', 'think2a'); },
  xPremise2: async (H) => { await premise(H); },
  // 심화: RLC 회로와 공명
  xRlc: async (H) => { await scene(H, 'rlc', true, ['r3', 20], ['l3', 100], ['c3', 20]); await run(H, 2600); },
  xVolt: async (H) => { await open(H, 'graph', 'voltG'); },
  xTurn: async (H) => { await open(H, 'graph', 'turnG'); },
  xLog3: async (H) => { await log(H, 'rec3', 'log3'); },
  xThink3: async (H) => { await open(H, 'inquiry', 'think3a'); },
  xPremise3: async (H) => { await premise(H); },
};
