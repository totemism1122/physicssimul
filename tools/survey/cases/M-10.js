// M-10 열기관과 우리 생활: the arrangements the unit's survey looks at. Each sets the screen up from wherever the one before
// left it; the survey then looks at it from every view (심화: it shows all the basic mode does, and more).
export const mode = 'adv';

const model = async (H, water) => { await H.stop(); await H.choice('vars', 'scene', 'model'); await H.choice('vars', 'water', water); await H.action('time', 'reset'); await H.done(); };
const cycle = async (H, c, hot = 600, cold = 300) => { await H.stop(); await H.choice('vars', 'scene', 'cycle'); await H.choice('vars', 'cycle', c); await H.slider('vars', 'hot', hot); await H.slider('vars', 'cold', cold); await H.action('time', 'reset'); await H.done(); };
// play until the value list says so (a hidden or crowded preview draws few frames a second, so not a set time)
const until = async (H, text, most = 150000) => {
  const list = () => H.qa('.scene-label.lines').filter((e) => !e.hidden).map((e) => e.textContent).join(' ');
  if (H.q('.topbar .play').getAttribute('aria-label') === '재생') H.q('.topbar .play').click();
  const t0 = Date.now(); while (!list().includes(text) && Date.now() - t0 < most) await H.wait(500);
  await H.stop();
};

export const cases = {
  modelStart: async (H) => { await model(H, 'hot'); },                          // (the engine off the mug: the longest names)
  modelRun: async (H) => { await model(H, 'hot'); await H.play(3000); },        // (set on the mug by the play button and turning: the arrows)
  modelIce: async (H) => { await model(H, 'ice'); await H.play(3000); },        // (the heat the other way: the arrows down)
  modelNoInside: async (H) => { await model(H, 'hot'); await H.toggle('layers', 'inside', false); await H.done(); await H.play(2000); },   // (the cut-away off)
  handStart: async (H) => { await cycle(H, 'hand'); },
  stirlingMid: async (H) => { await cycle(H, 'stirling'); await until(H, 'b → c'); },        // (the cylinder moving to the cold reservoir: a long step line)
  stirlingEnd: async (H) => { await cycle(H, 'stirling', 800); await until(H, '한 순환 끝'); },   // (closed: the result line)
  carnotEnd: async (H) => { await cycle(H, 'carnot', 800, 250); await until(H, '한 순환 끝'); },
  carnotAgain: async (H) => { await cycle(H, 'carnot', 800, 250); await until(H, 'B → C'); await until(H, '지난 순환'); await until(H, 'C → D'); },   // (going round again: the last cycle's line)
  stirlingNoArrows: async (H) => { await cycle(H, 'stirling'); await H.toggle('layers', 'cycleArrows', false); await H.done(); await until(H, 'c → d'); },   // (the arrows off)
  backEnd: async (H) => { await cycle(H, 'back'); await until(H, '한 순환 끝'); },
};
