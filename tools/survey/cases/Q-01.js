// Q-01 전기력선과 등전위면: the arrangements the unit's survey looks at (심화: it shows all the basic mode does, and more).
export const mode = 'adv';

const scene = async (H, id, look) => {
  await H.stop(); await H.choice('vars', 'scene', id); await H.action('time', 'reset'); if (look) await H.choice('layers', 'look', look); await H.done();
};
const open = async (H, id, menu) => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(1500); };

export const cases = {
  linesStart: async (H) => { await scene(H, 'lines'); },
  linesAll: async (H) => { await scene(H, 'lines'); await H.toggle('vars', 'third', true); await H.toggle('layers', 'arrows', true); await H.toggle('layers', 'parts', true); await H.done(); },
  linesPanel: async (H) => { await scene(H, 'lines'); await open(H, 'aSize', 'vars'); },
  linesExample: async (H) => { await scene(H, 'lines'); await H.toggle('vars', 'third', false); await H.toggle('layers', 'arrows', false); await H.action('inquiry', 'example'); await H.done(); },
  linesSpace: async (H) => { await H.choice('layers', 'form', 'space'); await H.done(); },
  linesTrace: async (H) => { await scene(H, 'lines'); await H.choice('layers', 'form', 'flat'); await H.play(5000); },
  linesQuiz: async (H) => { await scene(H, 'lines'); await H.toggle('inquiry', 'quiz', true); await H.action('inquiry', 'check'); await H.done(); },
  linesQuizPanel: async (H) => { await open(H, 'qKind', 'inquiry'); },
  linesBall: async (H) => { await scene(H, 'lines'); await H.toggle('layers', 'ball', true); await H.slider('vars', 'radius', 30); await H.done(); },
  linesBallSmall: async (H) => { await H.slider('vars', 'radius', 10); await H.done(); },
  linesLog: async (H) => { for (const r of [10, 20, 30]) { await H.slider('vars', 'radius', r); await H.action('inquiry', 'rec1'); } await open(H, 'log1', 'inquiry'); },
  linesThink: async (H) => { await open(H, 'think1', 'inquiry'); },
  linesGauss: async (H) => { await scene(H, 'lines'); await H.toggle('layers', 'ball', false); await H.toggle('vars', 'third', true); await H.toggle('layers', 'gauss', true); await H.slider('vars', 'gaussR', 25); await H.done(); },
  linesGaussSmall: async (H) => { await H.slider('vars', 'gaussR', 5); await H.done(); },
  linesGaussLog: async (H) => { await H.action('inquiry', 'recG'); await open(H, 'logG', 'inquiry'); },
  linesGaussThink: async (H) => { await open(H, 'thinkG', 'inquiry'); await H.closePanel(); await H.toggle('layers', 'gauss', false); },
  equiFlat: async (H) => { await scene(H, 'equi', 'flat'); },
  equiRelief: async (H) => { await scene(H, 'equi', 'relief'); },
  equiReliefPanel: async (H) => { await scene(H, 'equi', 'relief'); await open(H, 'rise', 'layers'); },
  equiSpace: async (H) => { await scene(H, 'equi', 'space'); },
  equiAlong: async (H) => { await scene(H, 'equi', 'relief'); await H.toggle('layers', 'linesOver', true); await open(H, 'along', 'graph'); },
  equiLog: async (H) => { await scene(H, 'equi', 'flat'); await H.action('inquiry', 'rec2'); await open(H, 'log2', 'inquiry'); },
  equiThink: async (H) => { await open(H, 'think2', 'inquiry'); },
  equiSlope: async (H) => { await scene(H, 'equi', 'flat'); await H.toggle('vars', 'second', true); await H.toggle('vars', 'third', true); await H.toggle('layers', 'partsV', true); await H.toggle('layers', 'grad', true); await H.action('vars', 'steep'); await H.done(); },
  equiSlopeRelief: async (H) => { await H.choice('layers', 'look', 'relief'); await H.done(); },
  equiAlongE: async (H) => { await open(H, 'alongE', 'graph'); },
  equiSlopeThink: async (H) => { await open(H, 'think2g', 'inquiry'); await H.closePanel(); await H.toggle('layers', 'grad', false); await H.toggle('layers', 'partsV', false); },
  platesFlat: async (H) => { await scene(H, 'plates', 'flat'); },
  platesRelief: async (H) => { await scene(H, 'plates', 'relief'); },
  platesSpace: async (H) => { await scene(H, 'plates', 'space'); },
  platesWay: async (H) => { await scene(H, 'plates', 'flat'); await H.slider('vars', 'q', 3); await H.slider('vars', 'uniform', 500); await H.choice('vars', 'zero', 'plus'); await H.play(1500); await H.done(); },
  platesMinus: async (H) => { await scene(H, 'plates', 'flat'); await H.choice('vars', 'qSign', 'minus'); await H.play(1500); await H.done(); },
  platesLeast: async (H) => { await H.choice('vars', 'qSign', 'plus'); await H.slider('vars', 'uniform', 100); await H.slider('vars', 'q', 1); await H.done(); },
  platesLog: async (H) => { await H.action('inquiry', 'rec3'); await open(H, 'log3', 'inquiry'); },
  platesThink: async (H) => { await open(H, 'think3', 'inquiry'); },
  platesDir: async (H) => { await scene(H, 'plates', 'flat'); await H.toggle('inquiry', 'dirq', true); await H.done(); },
  platesDirPanel: async (H) => { await H.choice('inquiry', 'dirPick', 'b'); await open(H, 'dirPick', 'inquiry'); },
  platesDirAll: async (H) => { await H.choice('inquiry', 'dirPick', 'a'); await H.choice('inquiry', 'dirPick', 'c'); await H.done(); },
};
