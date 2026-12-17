// The part of a simulation that was copied from unit to unit until M-16 (docs/progress.md, "코드 검토 (2026-12-16)", 사 and
// 아-2·3·4): which changes count, what a change of scene or mode does, the switches that come back as they were left, the
// writing that shows for a moment, and the names under an open panel. Used from Q-01 on; the earlier units keep their own.
// What it decides is tried out in tools/check-flow.mjs (node): run it after any change here.
//
// const flow = createFlow({ ctx, T, stage, view, names: L, tip: L.tip, again: () => { moved = true; },
//   on: { scene(now, before), change(id, before), mode(advanced), reset() } });
// and in update(dt): flow.tick(dt); while drawing, after the names are written: flow.underPanel().

export const it = (text) => `<i style="font-family: Georgia, serif">${text}</i>`;

// What a change means. judge(id) is asked once for every 'change' the frame sends:
//   'same'    the value is what it was (the frame sends a change for a button pressed again)
//   'scene'   another scene
//   'hidden'  the item is not on offer in this scene or mode: the frame has put it away
//   'own'     set by the simulation itself, inside quietly(…)
//   'user'    the one to act on
// forget: the switches that stay off once they are put away (a puzzle that ends when the scene is left).
export function createJudge(ctx, forget = []) {
  const items = new Map(Object.values(ctx.spec.menus).flat().map((item) => [item.id, item]));
  const was = { ...ctx.values }, left = {};   // left: each switch as the user last left it while it was on offer
  for (const item of items.values()) if (item.kind === 'toggle' && !forget.includes(item.id)) left[item.id] = item.value === true;
  let own = 0, advWas = ctx.advanced;
  const offered = (id) => { const item = items.get(id); return Boolean(item) && (!item.advanced || ctx.advanced) && (!item.when || item.when(ctx.values)); };
  return {
    offered,
    before: (id) => was[id],
    quietly(work) { own++; try { work(); } finally { own--; } },
    judge(id) {
      const now = ctx.values[id];
      if (now === was[id]) return 'same';
      was[id] = now;
      if (id === 'scene') return 'scene';
      if (!offered(id)) return 'hidden';
      if (id in left) left[id] = now;
      return own ? 'own' : 'user';
    },
    // whether basic ↔ advanced has really changed ('mode' also comes for 수업·탐구 and when the page opens)
    modeChanged() { if (ctx.advanced === advWas) return false; advWas = ctx.advanced; return true; },
    // the switches on offer that are not as they were left (the frame turns a switch off when it puts it away)
    toRestore: () => Object.keys(left).filter((id) => offered(id) && ctx.values[id] !== left[id]),
    // Set by the simulation itself. It is remembered even when nothing changes now: a switch that is put away is off already,
    // and would otherwise come back beside the one that was to take its place (Q-01: two spheres at once).
    put(id, value) { if (id in left) left[id] = value; if (ctx.values[id] !== value) { own++; try { ctx.set(id, value); } finally { own--; } } },
    left,
  };
}

export function createFlow({ ctx, T, stage, view, names, tip, again, on, forget }) {
  const J = createJudge(ctx, forget);
  let playing = false, tipTime = 0;
  const set = J.put;
  function restore() { for (const id of J.toRestore()) set(id, J.left[id]); }

  ctx.on('change', (id) => {
    again();
    const before = J.before(id), what = J.judge(id);
    if (what === 'scene') { restore(); hush(); on.scene(ctx.values.scene, before); }
    else if (what === 'user') { restore(); on.change(id, before); }   // (a choice may have brought switches back)
  });
  ctx.on('mode', () => { again(); if (J.modeChanged()) { restore(); if (on.mode) on.mode(ctx.advanced); } });
  ctx.on('action', (id) => { again(); if (id === 'reset') on.reset(); });
  ctx.on('play', (now) => { playing = now; again(); });
  ctx.on('view', again);

  // ---------- a word that shows for a moment ----------
  function say(text, where, seconds = 1.2) { stage.name(tip, true, where, text); tipTime = seconds; again(); }
  function hush() { tipTime = 0; tip.l.show(false); }
  function tick(dt) { if (tipTime > 0) { tipTime -= dt; if (tipTime <= 0) { hush(); again(); } } }

  // ---------- an open panel on a phone ----------
  // It covers part of the scene: the names of the things under it are put away with them (pushed aside they would stand by
  // other things, or stay behind the panel). From M-16.
  const low = window.matchMedia('(max-height: 500px)'), canvas = view.renderer.domElement, spot = new T.Vector3();
  function panelBox() {
    const panel = (stage.tall() || low.matches) && canvas.parentElement.querySelector('.panel-host .panel'), r = panel && panel.getBoundingClientRect();
    return r && r.height > 1 ? r : null;
  }
  function underPanel() {
    const r = panelBox(); if (!r) return;
    const bx = canvas.getBoundingClientRect();
    for (const one of Object.values(names)) {
      if (one.keep || one === tip || one.l.el.hidden || !one.base) continue;
      spot.copy(one.base).project(view.camera);
      const x = bx.left + (spot.x + 1) / 2 * bx.width, y = bx.top + (1 - spot.y) / 2 * bx.height, w = stage.tall() ? 0 : one.l.el.offsetWidth / 2;
      if (x > r.left - w && x < r.right + w && y > r.top && y < r.bottom) one.l.show(false);
    }
  }
  let cover = '';
  view.onUpdate(() => { const r = panelBox(), now = r ? `${Math.round(r.top)}:${Math.round(r.bottom)}` : ''; if (now === cover) return false; cover = now; again(); return true; });

  return { set, restore, offered: J.offered, say, hush, tick, panelBox, underPanel, isPlaying: () => playing, hint: (text) => (!playing && !panelBox() ? ` (${text})` : '') };
}
