// M-11 열역학 제2법칙: the arrangements the unit's survey looks at. Each sets the screen up from wherever the one before
// left it; the survey then looks at it from every view (심화: it shows all the basic mode does, and more).
export const mode = 'adv';

// the partition opened, by a pointer: pressed under its name (tried farther and farther under it, and to each side of it:
// on a low screen the name may be pushed beside the partition, until it takes hold), moved up by a third of the picture's
// height, let go (the partition goes on to the top of the box at most)
const pointer = (H, type, x, y) => H.q('canvas.sim-scene').dispatchEvent(new H.win.PointerEvent(type, { bubbles: true, pointerId: 7, isPrimary: true, clientX: x, clientY: y }));
async function open(H) {
  await H.settle();
  const e = H.qa('.scene-label').find((one) => !one.hidden && one.textContent.includes('칸막이')); if (!e) throw new Error('no partition name');
  const r = e.getBoundingClientRect(), canvas = H.q('canvas.sim-scene');
  let x = null, y = null;
  for (let d = 4; d <= 240 && y === null; d += 6) {
    for (const px of [...Array.from({ length: 9 }, (_, k) => r.left + r.width * (k + 1) / 10), ...Array.from({ length: 12 }, (_, k) => r.left - 10 * (k + 1)), ...Array.from({ length: 12 }, (_, k) => r.right + 10 * (k + 1))]) {
      pointer(H, 'pointerdown', px, r.bottom + d);
      if (canvas.style.cursor === 'grabbing') { x = px; y = r.bottom + d; break; }
      pointer(H, 'pointerup', px, r.bottom + d);
    }
  }
  if (y === null) throw new Error('could not take hold of the partition');
  const up = canvas.getBoundingClientRect().height / 3;
  pointer(H, 'pointermove', x, y - up / 2); pointer(H, 'pointermove', x, y - up); pointer(H, 'pointerup', x, y - up);
  await H.wait(150);
}
const box = async (H, fill, count) => {
  await H.stop(); await H.choice('vars', 'scene', 'box'); await H.choice('vars', 'fill', fill);
  await H.choice('vars', fill === 'hot' ? 'countHot' : 'count', count); await H.action('time', 'reset'); await H.done();
};
const urn = async (H, balls, rate) => { await H.stop(); await H.choice('vars', 'scene', 'urn'); await H.choice('vars', 'balls', balls); await H.choice('vars', 'urnRate', rate); await H.action('time', 'reset'); await H.done(); };
const dice = async (H, n, rate) => { await H.stop(); await H.choice('vars', 'scene', 'dice'); await H.choice('vars', 'dice', n); await H.choice('vars', 'diceRate', rate); await H.action('time', 'reset'); await H.done(); };

export const cases = {
  twoStart: async (H) => { await box(H, 'two', '100'); },                                          // (closed: the hint on the partition's name)
  twoOpen: async (H) => { await box(H, 'two', '100'); await open(H); await H.play(3000); },       // (open: the line of returns)
  twoBack: async (H) => { await box(H, 'two', '100'); await open(H); await H.play(3000); await H.action('time', 'reverse'); await H.done(); await H.wait(1500); },   // (the film backwards: two more lines)
  vacuumOpen: async (H) => { await box(H, 'vacuum', '100'); await open(H); await H.play(3000); },
  oneFollow: async (H) => { await box(H, 'two', '1'); await H.toggle('layers', 'follow', true); await H.done(); await open(H); await H.play(2000); },
  hotStart: async (H) => { await box(H, 'hot', '100'); await H.play(2000); },                      // (the longest names: the plate, the temperatures)
  hotOpen: async (H) => { await box(H, 'hot', '100'); await H.play(2000); await open(H); await H.play(2000); },
  urnStart: async (H) => { await urn(H, '20', '1'); },
  urnRun: async (H) => { await urn(H, '20', '20'); await H.play(3000); },
  urnMany: async (H) => { await urn(H, '100', '20'); await H.play(3000); },                        // (the number display)
  diceTwo: async (H) => { await dice(H, '2', '10'); await H.play(2000); },
  diceMany: async (H) => { await dice(H, '10000', '100'); await H.play(2000); },
};
