// M-16 정상파: the arrangements the unit's survey looks at (심화: it shows all the basic mode does, and more).
export const mode = 'adv';

const scene = async (H, id) => {
  await H.stop(); await H.choice('vars', 'scene', id); await H.action('time', 'reset'); await H.done();
};
const open = async (H, id, menu = 'graph') => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(1500); };   // (a slow pane draws few pictures: the names need time to settle round the panel)

export const cases = {
  cordStart: async (H) => { await scene(H, 'cord'); },
  cordRes: async (H) => { await scene(H, 'cord'); await H.toggle('layers', 'parts', true); await H.toggle('layers', 'trail', true); await H.play(9000); },
  cordShort: async (H) => { await scene(H, 'cord'); await H.slider('vars', 'len', 0.6); await H.slider('vars', 'freq', 6); await H.play(8000); },
  cordGraph: async (H) => { await scene(H, 'cord'); await H.play(8000); await open(H, 'amp1'); },
  cordLog: async (H) => { await scene(H, 'cord'); await H.play(8000); await open(H, 'rec1', 'inquiry'); await open(H, 'log1', 'inquiry'); },
  cordThink: async (H) => { await scene(H, 'cord'); await open(H, 'think1', 'inquiry'); },
  stringStart: async (H) => { await scene(H, 'string'); },
  stringShort: async (H) => { await scene(H, 'string'); await H.slider('vars', 'slen', 30); await H.choice('vars', 'gauge', 'thick'); await H.done(); },
  stringMoment: async (H) => { await scene(H, 'string'); await H.toggle('layers', 'slowly', true); await open(H, 'shape2'); },
  stringThink: async (H) => { await scene(H, 'string'); await H.toggle('layers', 'slowly', false); await open(H, 'think2', 'inquiry'); },
  stringHeard: async (H) => {   // (the longest premise unfolded)
    await scene(H, 'string'); await H.closePanel(); await H.toggle('layers', 'listen', true);
    if (!H.q('.premise').classList.contains('open')) H.click(H.q('.premise')); await H.done(); await H.wait(800);
  },
  pipeRes: async (H) => { await scene(H, 'pipe'); await H.slider('vars', 'plen', 49.8); await H.play(1500); },
  pipeLong: async (H) => { await scene(H, 'pipe'); await H.slider('vars', 'plen', 90); await H.slider('vars', 'pfreq', 1000); await H.play(1500); },
  pipeOpen: async (H) => { await scene(H, 'pipe'); await H.choice('vars', 'pipe', 'open'); await H.slider('vars', 'pfreq', 325); await H.play(1500); await open(H, 'byFreq'); },
  pipeLog: async (H) => {
    await scene(H, 'pipe'); await H.choice('vars', 'pipe', 'closed'); await H.slider('vars', 'pfreq', 500);
    for (const l of [15.5, 49.5, 83.5]) { await H.slider('vars', 'plen', l); await H.play(1500); await open(H, 'rec3', 'inquiry'); }
    await open(H, 'log3', 'inquiry');
  },
  pipeThink: async (H) => { await scene(H, 'pipe'); await open(H, 'think3', 'inquiry'); },
  pipeHeard: async (H) => {
    await scene(H, 'pipe'); await H.closePanel(); if (!H.q('.premise').classList.contains('open')) H.click(H.q('.premise')); await H.done(); await H.wait(800);
  },
  cordAdv: async (H) => { await scene(H, 'cord'); await H.slider('vars', 'ten1', 1.44); await H.slider('vars', 'mu1', 50); await H.play(1500); await open(H, 'think1Adv', 'inquiry'); },
  stringBars: async (H) => { await scene(H, 'string'); await open(H, 'parts2'); },
  stringAdv: async (H) => { await scene(H, 'string'); await open(H, 'think2Adv', 'inquiry'); },
  pipeAdv: async (H) => {
    await scene(H, 'pipe'); await H.choice('vars', 'pipe', 'closed'); await H.slider('vars', 'pfreq', 500); await H.slider('vars', 'plen', 15.5);
    await H.toggle('layers', 'press', true); await H.toggle('layers', 'ends', true); await H.play(6000); await H.done();
  },
  pipeAdvThink: async (H) => { await scene(H, 'pipe'); await open(H, 'think3Adv', 'inquiry'); },
  plateStart: async (H) => { await scene(H, 'plate'); },
  plateRes: async (H) => { await scene(H, 'plate'); await H.slider('vars', 'cfreq', 720); await H.toggle('layers', 'shake', true); await H.toggle('layers', 'lines', true); await H.play(5000); await H.done(); },
  plateGraph: async (H) => { await scene(H, 'plate'); await H.slider('vars', 'cfreq', 1475); await open(H, 'byPlate'); },
  plateThink: async (H) => { await scene(H, 'plate'); await open(H, 'think4', 'inquiry'); },
  plateHeard: async (H) => {
    await scene(H, 'plate'); await H.closePanel(); await H.toggle('layers', 'shake', true);
    if (!H.q('.premise').classList.contains('open')) H.click(H.q('.premise')); await H.done(); await H.wait(800);
  },
};
