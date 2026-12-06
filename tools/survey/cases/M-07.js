// M-07 열전달과 우리 생활: the arrangements the unit's survey looks at (심화: it shows all the basic mode does, and more). Each sets the screen up from wherever
// the one before left it; the survey then looks at it from every view.
export const mode = 'adv';

// both sources put to the rod, by a pointer: pressed on the source next to its name (tried farther and farther under
// and over the name until it takes hold: the name stands over its source, or under it on an upright screen), moved to the middle between the two names (the rod's middle: the source stops at the rod's end), let go
const pointer = (H, type, x, y) => H.q('canvas.sim-scene').dispatchEvent(new H.win.PointerEvent(type, { bubbles: true, pointerId: 7, isPrimary: true, clientX: x, clientY: y }));
async function touch(H) {
  await H.settle();   // (a new rod's length moves the camera: the sources are where their names say only once it stops)
  const box = (name) => { const e = H.qa('.scene-label').find((one) => one.textContent.startsWith(name)); if (!e) throw new Error(`no ${name} name`); return e.getBoundingClientRect(); };
  const mid = (box('고열원').left + box('고열원').right + box('저열원').left + box('저열원').right) / 4;
  for (const name of ['고열원', '저열원']) {
    const r = box(name), canvas = H.q('canvas.sim-scene');
    let x = null, y = null;   // (the name may stand a little to one side of its source: three places across it)
    for (let d = 8; d <= 200 && y === null; d += 8) {
      for (const f of [0.5, 0.25, 0.75]) {
        const at = [r.bottom + d, r.top - d].find((one) => { const px = r.left + f * r.width; pointer(H, 'pointerdown', px, one); if (canvas.style.cursor === 'grabbing') return true; pointer(H, 'pointerup', px, one); return false; });
        if (at !== undefined) { x = r.left + f * r.width; y = at; break; }
      }
    }
    if (y === null) throw new Error(`could not take hold of the ${name}`);
    pointer(H, 'pointermove', (x + mid) / 2, y); pointer(H, 'pointermove', mid, y); pointer(H, 'pointerup', mid, y);
    await H.wait(150);
  }
}
const cond = async (H, rod, len) => { await H.stop(); await H.choice('vars', 'scene', 'cond'); await H.choice('vars', 'view1', 'flow'); await H.choice('vars', 'rod', rod); await H.slider('vars', 'len', len); };

export const cases = {
  condApart: async (H) => { await cond(H, 'copper', 0.5); await H.action('time', 'reset'); await H.done(); },
  condLong: async (H) => { await cond(H, 'iron', 1); await H.action('time', 'reset'); await H.done(); },
  condWarm: async (H) => { await cond(H, 'copper', 0.5); await H.action('time', 'reset'); await H.done(); await touch(H); await H.play(800); },
  condLongOn: async (H) => { await cond(H, 'iron', 1); await H.action('time', 'reset'); await H.done(); await touch(H); await H.play(800); },
  condSteady: async (H) => { await cond(H, 'copper', 0.25); await H.action('time', 'reset'); await H.done(); await touch(H); await H.stop(); await H.action('time', 'steady'); await H.done(); await H.play(1500); },
  condFoam: async (H) => { await cond(H, 'foam', 1); await H.slider('vars', 'area', 10); await H.action('time', 'reset'); await H.done(); await touch(H); await H.play(800); },   // (the longest names)
  expandPyrex: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'cond'); await H.choice('vars', 'view1', 'expand'); await H.choice('vars', 'metal', 'pyrex'); await H.slider('vars', 'water', 90); await H.done(); await H.play(3000); },
  expand: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'cond'); await H.choice('vars', 'view1', 'expand'); await H.choice('vars', 'metal', 'lead'); await H.slider('vars', 'water', 100); await H.done(); await H.play(3000); },
  convBottom: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'conv'); await H.choice('vars', 'place', 'bottom'); await H.toggle('vars', 'gel', false); await H.action('time', 'reset'); await H.done(); await H.play(4000); },
  convTop: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'conv'); await H.choice('vars', 'place', 'top'); await H.action('time', 'reset'); await H.done(); await H.play(3000); },
  convGel: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'conv'); await H.choice('vars', 'place', 'bottom'); await H.toggle('vars', 'gel', true); await H.action('time', 'reset'); await H.done(); await H.play(3000); },
  radAir: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'rad'); await H.choice('vars', 'face', 'black'); await H.slider('vars', 'th', 600); await H.slider('vars', 'gap', 5); await H.choice('vars', 'air', 'air'); await H.action('time', 'reset'); await H.done(); await H.play(3000); },
  radNear: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'rad'); await H.slider('vars', 'th', 1000); await H.slider('vars', 'gap', 2); await H.choice('vars', 'air', 'vacuum'); await H.action('time', 'reset'); await H.done(); await H.play(3000); },
  radMirror: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'rad'); await H.slider('vars', 'th', 600); await H.slider('vars', 'gap', 5); await H.choice('vars', 'air', 'vacuum'); await H.choice('vars', 'face', 'mirror'); await H.action('time', 'reset'); await H.done(); await H.play(3000); },
  radFar: async (H) => { await H.stop(); await H.choice('vars', 'scene', 'rad'); await H.slider('vars', 'th', 100); await H.slider('vars', 'gap', 20); await H.choice('vars', 'air', 'air'); await H.action('time', 'reset'); await H.done(); await H.play(2000); },
};
