// Q-05 전자기 유도: the arrangements the unit's survey looks at (기본 first, then 심화).
export const mode = 'basic';

const open = async (H, menu, id) => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(1500); };
// a scene from its start in 기본 (or 심화), with these choices ([id, option]) and sliders ([id, number])
const scene = async (H, id, adv = false, ...sets) => {
  await H.stop(); if (Boolean(H.adv) !== adv) { await H.mode(adv); H.adv = adv; }
  await H.choice('vars', 'scene', id); await H.action('time', 'reset'); await H.stop(); await put(H, ...sets);
};
const put = async (H, ...sets) => { for (const [id, v] of sets) await (typeof v === 'number' ? H.slider : H.choice)('vars', id, v); await H.done(); };
const fly = async (H, ms) => { await H.play(ms); await H.done(); };
const log = async (H, rec, table) => { await H.closePanel(); await H.action('inquiry', rec); await open(H, 'inquiry', table); };
const premise = async (H) => { const b = [...H.qa('button')].find((e) => e.textContent.trim().startsWith('가정')); if (b.getAttribute('aria-expanded') !== 'true') H.click(b); await H.wait(600); };

export const cases = {
  // 기본: 돌리는 자석
  mStart: async (H) => { await scene(H, 'spin', false, ['body', 'mag'], ['dist', 4], ['turnsM', 20]); },
  mPanel: async (H) => { await open(H, 'vars', 'speed'); },
  mSpin: async (H) => { await H.done(); await H.toggle('layers', 'lines', true); await H.toggle('layers', 'arrows', true); await fly(H, 1300); },
  mFar: async (H) => { await put(H, ['dist', 8], ['turnsM', 40]); await fly(H, 700); },
  mGraph: async (H) => { await open(H, 'graph', 'spinG'); },
  mLog: async (H) => { await log(H, 'rec1', 'log1'); },
  mThink: async (H) => { await open(H, 'inquiry', 'think1'); },
  mPremise: async (H) => { await H.done(); await premise(H); },
  // 기본: 돌리는 코일
  gStart: async (H) => { await scene(H, 'spin', false, ['body', 'gen']); },
  gSpin: async (H) => { await fly(H, 1300); },
  gGraph: async (H) => { await open(H, 'graph', 'spinG'); },
  gPremise: async (H) => { await H.done(); await premise(H); },
  // 기본: 변압기
  tAc: async (H) => { await scene(H, 'trans', false, ['supply', 'ac']); await fly(H, 1500); },
  tPanel: async (H) => { await open(H, 'vars', 'n2'); },
  tMost: async (H) => { await put(H, ['n1', 100], ['n2', 400]); await fly(H, 1000); },
  tDc: async (H) => { await put(H, ['supply', 'dc']); await fly(H, 1500); },
  tGraph: async (H) => { await open(H, 'graph', 'transG'); },
  tPower: async (H) => { await scene(H, 'trans', false, ['supply', 'ac']); await fly(H, 1000); await open(H, 'graph', 'powerG'); },
  tLog: async (H) => { await log(H, 'rec2', 'log2'); },
  tThink: async (H) => { await open(H, 'inquiry', 'think2'); },
  tPremise: async (H) => { await H.done(); await premise(H); },
  // 기본: 인덕터
  iStart: async (H) => { await scene(H, 'induct', false, ['turnsL', 800]); },
  iOn: async (H) => { await fly(H, 700); },
  iMost: async (H) => { await put(H, ['turnsL', 1000]); await fly(H, 11000); },
  iGraph: async (H) => { await open(H, 'graph', 'indG'); },
  iLog: async (H) => { await log(H, 'rec3', 'log3'); },
  iThink: async (H) => { await open(H, 'inquiry', 'think3'); },
  // 기본: 자기 브레이크 진자
  bStart: async (H) => { await scene(H, 'brake', false, ['plate', 'plate'], ['start', 30]); await H.wait(2500); },
  bSwing: async (H) => { await fly(H, 400); },
  bOpen: async (H) => { await put(H, ['plate', 'open'], ['start', 40]); await H.wait(2500); await fly(H, 700); },
  bGraph: async (H) => { await open(H, 'graph', 'swingG'); },
  bHeat: async (H) => { await open(H, 'graph', 'heatG'); },
  bLog: async (H) => { await put(H, ['plate', 'plate'], ['start', 30]); await fly(H, 4500); await log(H, 'rec4', 'log4'); },
  bThink: async (H) => { await open(H, 'inquiry', 'think4'); },
  bPremise: async (H) => { await H.done(); await premise(H); },
  // 심화: 발전기에 이은 저항
  aGen: async (H) => { await scene(H, 'spin', true, ['body', 'gen'], ['circuit', 'closed']); await H.toggle('layers', 'forceG', true); await fly(H, 1300); },
  aGenMost: async (H) => { await put(H, ['turnsG', 100], ['loadG', 5], ['speed', 2]); await fly(H, 700); },
  aGenGraph: async (H) => { await open(H, 'graph', 'handG'); },
  aGenLog: async (H) => { await log(H, 'rec5', 'log5'); },
  aGenThink: async (H) => { await open(H, 'inquiry', 'think1a'); },
  aGenPremise: async (H) => { await H.done(); await premise(H); },
  aGenOpen: async (H) => { await put(H, ['circuit', 'open']); await fly(H, 700); },
  // 심화: 철심 없는 두 코일
  aPair: async (H) => { await scene(H, 'trans', true, ['device', 'apart'], ['gapM', 4]); await fly(H, 1500); },
  aPairFar: async (H) => { await put(H, ['gapM', 15]); await fly(H, 700); },
  aPairGraph: async (H) => { await open(H, 'graph', 'pairG'); },
  aPairMut: async (H) => { await open(H, 'graph', 'mutG'); },
  aPairLog: async (H) => { await log(H, 'rec6', 'log6'); },
  aPairThink: async (H) => { await open(H, 'inquiry', 'think2a'); },
  aPairPremise: async (H) => { await H.done(); await premise(H); },
  // 심화: 인덕터
  aInd: async (H) => { await scene(H, 'induct', true, ['turnsL', 800], ['resL', 20], ['gapR', 100]); },
  aIndOn: async (H) => { await fly(H, 10000); },
  aIndOff: async (H) => { await fly(H, 100); },
  aIndGraph: async (H) => { await open(H, 'graph', 'indG'); },
  aIndLog: async (H) => { await H.done(); await fly(H, 10000); await log(H, 'rec7', 'log7'); },
  aIndThink: async (H) => { await open(H, 'inquiry', 'think3a'); },
  aIndPremise: async (H) => { await H.done(); await premise(H); },
  aIndPlain: async (H) => { await put(H, ['gapR', 0], ['resL', 60]); await fly(H, 300); },
  // 심화: 자기 브레이크 진자
  aBrake: async (H) => { await scene(H, 'brake', true, ['plate', 'closed'], ['metal', 'cu'], ['magnets', 'mid']); await H.wait(2500); await fly(H, 400); },
  aBrakePanel: async (H) => { await open(H, 'vars', 'magnets'); },
  aBrakeGraph: async (H) => { await H.done(); await fly(H, 5000); await open(H, 'graph', 'passG'); },
  aBrakeLog: async (H) => { await log(H, 'rec8', 'log8'); },
  aBrakeThink: async (H) => { await open(H, 'inquiry', 'think4a'); },
  aBrakePremise: async (H) => { await H.done(); await premise(H); },
};
