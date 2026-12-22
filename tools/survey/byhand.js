// For a preview that is hidden: the browser then draws a frame a second or less, and the survey would take hours. Here a
// window's time is moved on by hand: its clock, its frames (requestAnimationFrame) and the harness's waits all follow one time
// of its own, 50 ms a frame, and nothing is really drawn (only where the names stand is measured). &hand=1 in index.html.
export async function byHand(win) {
  let now = win.performance.now(), last = 0; const waiting = new Map(), channel = new MessageChannel(), due = [];
  win.performance.now = () => now;
  win.requestAnimationFrame = (work) => { waiting.set(++last, work); return last; };
  win.cancelAnimationFrame = (id) => { waiting.delete(id); };
  const style = win.document.createElement('style'); style.textContent = '*, *::before, *::after { transition: none !important; animation: none !important; }'; win.document.head.append(style);
  const view = win.document.querySelector('.sim').view, r = view.renderer;
  r.render = (scene, camera) => { scene.updateMatrixWorld(); if (!camera.parent) camera.updateMatrixWorld(); };
  channel.port1.onmessage = () => { const go = due.shift(); if (go) go(); };
  const frame = () => { now += 50; const works = [...waiting.values()]; waiting.clear(); for (const work of works) work(now); };
  const wait = (go, ms = 0) => { for (let t = 0; t < ms; t += 50) frame(); due.push(go); channel.port2.postMessage(0); };
  // (the screen's own loop is still waiting for a frame the browser drew: only once it has come does it ask here for the next)
  for (let i = 0; i < 300 && !waiting.size; i++) await new Promise((go) => setTimeout(go, 50));
  if (!waiting.size) throw new Error('the screen never drew');
  return new Proxy(win, { get: (w, key) => {
    if (key === 'setTimeout') return wait;
    if (key === 'requestAnimationFrame') return (go) => { frame(); wait(go); };
    const v = w[key]; return typeof v === 'function' && !/^[A-Z]/.test(String(key)) ? v.bind(w) : v;
  } });
}
