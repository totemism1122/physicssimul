// Q-04 로런츠 힘: the arrangements the unit's survey looks at (기본 first, then 심화).
export const mode = 'basic';

const open = async (H, menu, id) => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(1500); };
// a scene from its start in 기본 (or 심화), the display menu's extra toggles off
const scene = async (H, id, adv = false) => {
  await H.stop(); if (Boolean(H.adv) !== adv) { await H.mode(adv); H.adv = adv; }
  await H.choice('vars', 'scene', id); await H.action('time', 'reset'); await H.stop();
  for (const t of ['elec', 'round', 'square']) { try { await H.toggle('layers', t, false); } catch { /* (not in this scene) */ } }
  await H.done();
};
const orbit = async (H, setup = null) => {
  await scene(H, 'orbit', Boolean(setup)); if (setup) await H.choice('vars', 'setup2', setup); else { await H.toggle('inquiry', 'aim', false); await H.slider('vars', 'speed', 8); await H.slider('vars', 'field', 0.2); } await H.done();
};
const spiral = async (H, where, adv = false) => { await scene(H, 'spiral', adv); await H.choice('vars', 'where', where); await H.done(); };
const fly = async (H, ms) => { await H.play(ms); await H.done(); };

export const cases = {
  // 기본: 도선 그네
  sStart: async (H) => { await scene(H, 'swing'); await H.slider('vars', 'dist', 1); await H.slider('vars', 'amps', 2); await H.done(); },
  sPanel: async (H) => { await open(H, 'vars', 'dist'); },
  sOn: async (H) => { await scene(H, 'swing'); await fly(H, 3000); },
  sElec: async (H) => { await H.toggle('layers', 'elec', true); await H.done(); },
  sFar: async (H) => { await H.slider('vars', 'dist', 4); await H.done(); await fly(H, 1500); },
  sGraph: async (H) => { await open(H, 'graph', 'forceD'); },
  sLog: async (H) => { await H.closePanel(); await H.action('inquiry', 'rec1'); await open(H, 'inquiry', 'log1'); },
  sThink: async (H) => { await open(H, 'inquiry', 'think1'); },
  // 기본: 균일한 자기장 속의 원운동
  oStart: async (H) => { await orbit(H); },
  oPanel: async (H) => { await open(H, 'vars', 'speed'); },
  oFly: async (H) => { await orbit(H); await H.toggle('layers', 'round', true); await H.toggle('layers', 'square', true); await fly(H, 1000); },
  oUp: async (H) => { await H.choice('vars', 'fieldDir', 'up'); await H.choice('vars', 'ion', 'he2'); await fly(H, 1000); },
  oWall: async (H) => { await H.choice('vars', 'fieldDir', 'down'); await H.choice('vars', 'ion', 'hp'); await H.slider('vars', 'field', 0.1); await H.slider('vars', 'speed', 20); await fly(H, 3000); },
  oAim: async (H) => { await orbit(H); await H.toggle('inquiry', 'aim', true); await H.done(); },
  oAimFly: async (H) => { await fly(H, 4000); },
  oGraph: async (H) => { await orbit(H); await open(H, 'graph', 'radiusV'); },
  oLog: async (H) => { await H.closePanel(); await H.action('inquiry', 'rec2'); await open(H, 'inquiry', 'log2'); },
  oThink: async (H) => { await open(H, 'inquiry', 'think2'); },
  // 기본: 사이클로트론
  cStart: async (H) => { await scene(H, 'cyclo'); },
  cFly: async (H) => { await fly(H, 2000); },
  cOut: async (H) => { await H.slider('vars', 'volt', 50); await fly(H, 9000); },
  cGraph: async (H) => { await open(H, 'graph', 'cycV'); },
  cLog: async (H) => { await H.closePanel(); await H.action('inquiry', 'rec3'); await open(H, 'inquiry', 'log3'); },
  cThink: async (H) => { await open(H, 'inquiry', 'think3'); },
  // 기본: 나선 운동과 지구 자기장
  hStart: async (H) => { await spiral(H, 'coil'); },
  hFly: async (H) => { await fly(H, 1500); },
  h90: async (H) => { await H.slider('vars', 'theta', 90); await fly(H, 700); },
  h0: async (H) => { await H.slider('vars', 'theta', 0); await fly(H, 700); await H.slider('vars', 'theta', 60); await H.done(); },
  hGraph: async (H) => { await open(H, 'graph', 'helixR'); },
  hThink: async (H) => { await open(H, 'inquiry', 'think4'); },
  eStart: async (H) => { await spiral(H, 'earth'); },
  eFly: async (H) => { await fly(H, 4000); },
  eFar: async (H) => { await H.slider('vars', 'place', 5); await fly(H, 3000); await H.slider('vars', 'place', 3); await H.done(); },
  eWind: async (H) => { await H.action('vars', 'wind'); await H.done(); await H.wait(3000); await H.stop(); },
  eGraph: async (H) => { await spiral(H, 'earth'); await open(H, 'graph', 'latT'); },
  eThink: async (H) => { await open(H, 'inquiry', 'think5'); },
  // 심화
  aSwing: async (H) => { await scene(H, 'swing', true); await H.slider('vars', 'dist', 1); await fly(H, 3000); },
  aSwingElec: async (H) => { await H.toggle('layers', 'elec', true); await H.done(); },
  aSwingGraph: async (H) => { await open(H, 'graph', 'fieldZ'); },
  aSwingThink: async (H) => { await open(H, 'inquiry', 'think1a'); },
  aSel: async (H) => { await orbit(H, 'sel'); },
  aSelFly: async (H) => { await fly(H, 2000); },
  aSelStraight: async (H) => { await H.slider('vars', 'efield', 1.6); await fly(H, 4000); },
  aSelBack: async (H) => { await H.slider('vars', 'efield', 4); await H.choice('vars', 'efDir', 'back'); await H.choice('vars', 'fieldDir', 'up'); await H.done(); },
  aSelGraph: async (H) => { await H.choice('vars', 'efDir', 'front'); await H.choice('vars', 'fieldDir', 'down'); await open(H, 'graph', 'speedT'); },
  aSelThink: async (H) => { await open(H, 'inquiry', 'think2a'); },
  aMass: async (H) => { await orbit(H, 'mass'); },
  aMassFly: async (H) => { await fly(H, 4000); },
  aMassEnd: async (H) => { await H.choice('vars', 'sample', 'x'); await fly(H, 14000); },
  aMassGraph: async (H) => { await open(H, 'graph', 'spectrum'); },
  aMassThink: async (H) => { await open(H, 'inquiry', 'think2b'); },
  aCyc: async (H) => { await scene(H, 'cyclo', true); await H.choice('vars', 'ionC', 'he2'); await H.toggle('vars', 'tune', true); await H.done(); },
  aCycFly: async (H) => { await fly(H, 3000); },
  aCycThink: async (H) => { await open(H, 'inquiry', 'think3a'); },
  aCoil: async (H) => { await spiral(H, 'coil', true); await fly(H, 1500); },
  aBottle: async (H) => { await H.toggle('vars', 'bottle', true); await H.done(); },
  aBottleFly: async (H) => { await fly(H, 2500); },
  aBottleGraph: async (H) => { await open(H, 'graph', 'fieldX'); },
  aBottleThink: async (H) => { await open(H, 'inquiry', 'think4a'); },
  aEarth: async (H) => { await spiral(H, 'earth', true); await fly(H, 3000); },
  aEarthThink: async (H) => { await open(H, 'inquiry', 'think5a'); },
};
