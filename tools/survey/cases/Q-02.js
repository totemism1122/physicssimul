// Q-02 정전기 유도와 유전 분극: the arrangements the unit's survey looks at.
export const mode = 'basic';

const label = (H, word) => H.qa('.scene-label').map((e) => e.textContent).find((t) => t.includes(word)) || '';
// the rod brought by 재생 until it touches and the cylinder has come to rest again (or, held, until `gap` cm)
const start = async (H, obj = 'foil', sign = 'minus', q = 30) => {
  await H.stop(); if (!H.adv) await H.mode(false); await H.choice('vars', 'scene', 'near'); await H.toggle('vars', 'hold', false); await H.choice('vars', 'obj', obj); await H.choice('vars', 'rodSign', sign); await H.slider('vars', 'rodQ', q); await H.action('time', 'reset'); await H.stop();
};
const until = async (H, ok, most = 16000) => { H.click(H.q('.topbar .play')); const t = H.win.performance.now(); while (H.win.performance.now() - t < most && !ok()) await H.wait(60); await H.stop(); await H.done(); };
const open = async (H, id, menu) => { await H.closePanel(); await H.menu(menu); H.click(H.q(`.sub[data-id="${id}"]`)); await H.wait(1200); };
const touched = (H) => label(H, '원통 전체') && !label(H, '원통 전체').includes('원통 전체 0.00');

// the second scene: the nozzle at `gun`, sprayed for `ms` (0: not yet)
const paint = async (H, gun, charged = true, ms = 0) => {
  await H.stop(); await H.mode(false); H.adv = false; await H.choice('vars', 'scene', 'paint'); await H.toggle('vars', 'charged', charged); await H.choice('vars', 'gunAt', gun); await H.action('time', 'reset'); await H.stop(); await H.done(); await H.wait(1200);
  if (ms) { H.click(H.q('.topbar .play')); await H.wait(ms); await H.stop(); await H.done(); }
};

// 심화. everything of it put away, then the first arrangement
const adv = async (H, obj, sign = 'minus', q = 30) => {
  await H.stop(); H.adv = true; await H.mode(true); await H.choice('vars', 'scene', 'near'); await H.toggle('vars', 'can', false); await H.choice('vars', 'obj', obj);
  for (const id of ['field', 'lines', ...(obj === 'paper' ? ['mol'] : [])]) await H.toggle('layers', id, false);
  await start(H, obj, sign, q);
};
// the rod taken hold of under its name and let go over the cylinder
const above = async (H) => {
  await H.done(); const c = H.q('canvas.sim-scene'), box = (w) => H.qa('.scene-label').find((e) => e.textContent.includes(w)).getBoundingClientRect(), r = box('대전체'), o = box('원통 (');
  const send = (type, x, y) => c.dispatchEvent(new H.win.PointerEvent(type, { bubbles: true, pointerId: 1, isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y, pointerType: 'mouse' }));
  let x = r.left + r.width / 2 - 8, y = r.bottom; const till = r.bottom + 60; do { y += 4; send('pointermove', x, y); } while (c.style.cursor !== 'grab' && y < till); if (y >= till) throw new Error('the rod was not found under its name');
  const x1 = o.right + 20, y1 = o.top - 20;
  send('pointerdown', x, y); for (let i = 1; i <= 12; i++) { send('pointermove', x + (x1 - x) * i / 12, y + (y1 - y) * i / 12); await H.wait(30); } send('pointerup', x1, y1); await H.wait(600); await H.stop();
};
const cap = async (H, fill, t, on = true) => { await H.stop(); H.adv = true; await H.mode(true); await H.choice('vars', 'scene', 'cap'); await H.toggle('vars', 'supply', true); await H.choice('vars', 'fill', fill); if (t) await H.slider('vars', 'thick', t); await H.toggle('vars', 'supply', on); await H.done(); await H.wait(900); };

export const cases = {
  start: async (H) => { await start(H); await H.done(); },
  startPanel: async (H) => { await open(H, 'rodQ', 'vars'); },
  near: async (H) => { await start(H); await until(H, () => parseFloat(label(H, ' cm')) < 4); },
  nearNet: async (H) => { await H.choice('layers', 'look', 'net'); await H.done(); },
  touched: async (H) => { await H.choice('layers', 'look', 'all'); await start(H, 'foil', 'minus', 50); await until(H, () => touched(H)); await H.wait(300); },
  graph: async (H) => { await open(H, 'curve', 'graph'); },
  paperPlus: async (H) => { await start(H, 'paper', 'plus', 50); await H.toggle('vars', 'hold', true); await until(H, () => parseFloat(label(H, ' cm')) < 1.5); },
  paperNet: async (H) => { await H.choice('layers', 'look', 'net'); await H.done(); },
  paperTouched: async (H) => { await H.choice('layers', 'look', 'all'); await until(H, () => touched(H)); },
  log: async (H) => { await H.action('inquiry', 'rec1'); await open(H, 'log1', 'inquiry'); },
  guess: async (H) => { await open(H, 'guess1', 'inquiry'); },
  think: async (H) => { await open(H, 'think1', 'inquiry'); },
  paintSide: async (H) => { await H.view('free'); await paint(H, 'side', true, 2500); },
  paintTop: async (H) => { await paint(H, 'top', true, 2500); },
  paintFront: async (H) => { await paint(H, 'front', true, 2500); },
  paintFrontView: async (H) => { await H.view('fixed', 'front'); await H.wait(1200); },
  paintTopView: async (H) => { await H.view('fixed', 'top'); await H.wait(1200); },
  paintLeftView: async (H) => { await paint(H, 'side'); await H.view('fixed', 'left'); await H.wait(1200); },
  paintOff: async (H) => { await H.view('free'); await paint(H, 'side', false, 13500); },
  paintLog: async (H) => { await H.action('inquiry', 'rec2'); await open(H, 'log2', 'inquiry'); },
  paintThink: async (H) => { await open(H, 'think2', 'inquiry'); },
  advHand: async (H) => { await adv(H, 'foil'); await H.toggle('vars', 'hold', true); await H.choice('vars', 'hand', 'far'); await until(H, () => parseFloat(label(H, ' cm')) < 4); },
  advHandNear: async (H) => { await H.choice('vars', 'hand', 'near'); await H.done(); },
  advAbove: async (H) => { await adv(H, 'foil', 'plus'); await H.choice('vars', 'hand', 'off'); await start(H, 'foil', 'plus'); await above(H); },
  advField: async (H) => { await adv(H, 'foil'); await H.toggle('vars', 'hold', true); await H.toggle('layers', 'field', true); await until(H, () => parseFloat(label(H, ' cm')) < 4); },
  advLines: async (H) => { await H.toggle('layers', 'field', false); await H.toggle('layers', 'lines', true); await H.done(); },
  advGraph: async (H) => { await open(H, 'curveQ', 'graph'); },
  advMol: async (H) => { await adv(H, 'paper'); await H.toggle('vars', 'hold', true); await H.toggle('layers', 'mol', true); await until(H, () => parseFloat(label(H, ' cm')) < 2); },
  advPremise: async (H) => { await H.done(); H.click(H.q('.premise')); await H.wait(300); },
  advCan: async (H) => { if (H.q('.premise.open')) H.click(H.q('.premise')); await adv(H, 'paper'); await H.toggle('vars', 'can', true); await H.wait(3500); await until(H, () => label(H, '통 전체') && !label(H, '통 전체').includes('통 전체 0.00')); },
  advThink: async (H) => { await H.toggle('vars', 'can', false); await open(H, 'think1a', 'inquiry'); },
  cap: async (H) => { await cap(H, 'paper', 2); },
  capWater: async (H) => { await cap(H, 'water', 3.5); },
  capOff: async (H) => { await cap(H, 'metal', 2, false); },
  capGraph: async (H) => { await open(H, 'curveC', 'graph'); },
  capLog: async (H) => { await H.action('inquiry', 'rec3'); await open(H, 'log3', 'inquiry'); },
  capThink: async (H) => { await open(H, 'think3', 'inquiry'); },
};
