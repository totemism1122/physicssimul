// The overlap survey: works a simulation screen through its own menus, the way a pointer would, and measures where
// the scene labels run into each other, into the buttons and panels of the frame, or off the screen.
// For checking only — no simulation loads this. Two ways to use it (docs/progress.md, "겹침 조사 도구"):
//   - one screen, from the preview's JavaScript:
//       const { harness } = await import('/tools/survey/harness.js?' + Date.now()); window.H = harness(window);
//       const { cases } = await import('/tools/survey/cases/M-06.js?' + Date.now()); await H.run(cases, ['sun15']);
//   - all thirteen sizes at once: /tools/survey/?sim=M-06 (tools/survey/index.html).

export const VIEWS = [['free'], ['fixed', 'front'], ['fixed', 'left'], ['fixed', 'right'], ['fixed', 'top']];

export function harness(win) {
  const doc = win.document;
  const q = (s) => doc.querySelector(s), qa = (s) => [...doc.querySelectorAll(s)];
  const wait = (ms) => new Promise((r) => win.setTimeout(r, ms));
  const click = (el) => el.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));

  // ---------- working the menus ----------
  async function fan(on) { const t = q('.fan-toggle'); if ((t.getAttribute('aria-expanded') === 'true') !== on) { click(t); await wait(120); } }
  async function menu(m) { await fan(true); const s = q(`.seg[data-menu="${m}"]`); if (!s) throw new Error(`no menu ${m}`); if (!s.classList.contains('on')) { click(s); await wait(80); } }
  async function closePanel() { for (const b of qa('.panel-host .chip.close')) click(b); await wait(60); }
  async function pill(m, id) { await closePanel(); await menu(m); const p = q(`.sub[data-id="${id}"]`); if (!p) throw new Error(`no item ${id} (it may be hidden here)`); return p; }
  async function choice(m, id, value) {
    click(await pill(m, id)); await wait(100);
    const c = q(`.panel-host .chip.option[data-id="${value}"]`); if (!c) throw new Error(`no choice ${id} = ${value}`);
    click(c); await wait(100); await closePanel();
  }
  async function slider(m, id, value) {
    click(await pill(m, id)); await wait(100);
    const i = q('.panel-host input[type=range]'); if (!i) throw new Error(`no slider ${id}`);
    i.value = value; i.dispatchEvent(new win.Event('input', { bubbles: true })); await wait(100); await closePanel();
  }
  async function toggle(m, id, on) { const p = await pill(m, id); if (p.classList.contains('on') !== on) { click(p); await wait(100); } }
  async function action(m, id) { click(await pill(m, id)); await wait(100); }
  async function mode(advanced) { click(q(`.modes [data-mode="${advanced ? 'adv' : 'basic'}"]`)); await wait(200); }
  // menus away: what a student sees once the choices are made
  async function done() { await closePanel(); await fan(false); await wait(200); }

  // ---------- time ----------
  const playing = () => q('.topbar .play').getAttribute('aria-label') !== '재생';
  async function stop() { if (playing()) { click(q('.topbar .play')); await wait(100); } }
  async function play(ms) { if (!playing()) click(q('.topbar .play')); await wait(ms); await stop(); }

  // ---------- waiting for the camera ----------
  // A fixed view, or a change that moves the camera, glides there over about a second. Rather than wait a set time,
  // wait until every label has stood still for 300 ms and 3 drawn frames (the labels follow the camera); give up after
  // `most` ms and 30 frames. (A hidden preview draws a frame a second or less: 300 ms alone would pass between two frames.)
  const spots = () => qa('.scene-label').map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)}`; }).join(';');
  const frame = () => Promise.race([new Promise((r) => win.requestAnimationFrame(() => r())), wait(2000)]);   // (a page never drawn: not waited for ever)
  async function settle(most = 4000) {
    const t0 = win.performance.now();
    let last = spots(), still = 0, frames = 0;
    await wait(150);
    while (win.performance.now() - t0 < most || frames < 30) {
      await wait(100); await frame(); frames++;
      const now = spots();
      still = now === last ? still + 1 : 0; last = now;
      if (still >= 3) return true;
    }
    return false;   // still moving (an animation that runs while paused, or a camera that never stops)
  }
  async function view(kind, dir) {
    click(q(`.viewbar [data-kind="${kind}"]`)); await wait(50);
    if (dir) { const b = q(`.viewbar [data-dir="${dir}"]`); if (b.disabled) return false; click(b); }
    return settle();
  }

  // ---------- measuring ----------
  const shown = (e, bare = false) => {   // (bare: a button may have no words, only a drawing)
    const r = e.getBoundingClientRect(), cs = win.getComputedStyle(e);
    return r.width > 1 && r.height > 1 && cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05 && (bare || e.textContent.trim()) ? r : null;
  };
  const hit = (a, b, m = 1) => a.left < b.right - m && b.left < a.right - m && a.top < b.bottom - m && b.top < a.bottom - m;
  // how far two boxes lie over each other (the narrower way)
  const depth = (a, b) => Math.round(Math.min(Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)));
  // (the top bar: the title pill — the back arrow and the unit's name — and the play pill — the button and the clock's
  // writing — are measured whole, so a label under the title or the clock is found too, not only one under a button)
  const UI = { '.title-pill': '제목 칸', '.play-pill': '재생 칸', '.modes': '모드 단추', '.key': '범례', '.fan-toggle': '메뉴 단추', '.premise': '가정 칸', '.viewbar': '시점 막대', '.panel-host .panel': '열린 패널', '.dock .panel': '고정한 패널' };
  const name = (e) => (e.classList.contains('lines') ? '값 목록' : e.textContent.trim().slice(0, 16));
  function overlaps() {
    const screen = q('.sim-scene').getBoundingClientRect();
    const labels = qa('.scene-label').map((e) => [e, shown(e)]).filter((x) => x[1]);
    const ui = Object.entries(UI).flatMap(([s, n]) => qa(s).map((e) => [n, shown(e, true)])).filter((x) => x[1]);
    const out = [];
    labels.forEach(([e, r], i) => {
      if (r.left < screen.left - 1 || r.right > screen.right + 1 || r.top < screen.top - 1 || r.bottom > screen.bottom + 1) out.push(`${name(e)} 화면 밖`);
      for (const [f, s] of labels.slice(i + 1)) if (hit(r, s)) out.push(`${name(e)} × ${name(f)}`);
      // (a shallow one — the two edges lying on each other by a few pixels — is marked, to tell it from a label that sits
      // under the bar)
      for (const [n, s] of ui) if (hit(r, s)) { const d = depth(r, s); out.push(`${name(e)} × ${n}${d <= 4 ? ` (닿음 ${d}px)` : ''}`); }
    });
    return [...new Set(out)];
  }

  // How far each name stands from where its simulation wanted it (px): the names that were moved `least` px or more to keep
  // them clear. What overlaps() cannot see — a name pushed so far that it reads as another thing's — is looked for among these,
  // by eye. Only for the simulations whose names stage.js keepClear lays out (P-01 to M-05: their wrapped update carries the
  // names); for the others nothing is found.
  function moves(least = 30) {
    const sim = q('.sim'), ones = sim && sim.scene && sim.scene.update && sim.scene.update.names;
    if (!ones) return [];
    const cam = sim.view.camera, c = q('.sim-scene').getBoundingClientRect(), out = [];
    for (const one of ones) {
      const el = one.l.el, r = shown(el); if (!r || one.out) continue;   // (out: not laid out — on its way off the screen, or a name of one line left under an open panel)
      const want = one.wantShift ?? one.shift0, up = one.base.clone().set(0, 1, 0).applyQuaternion(cam.quaternion);
      const p = one.base.clone().addScaledVector(up, want).project(cam);
      const left = c.left + (p.x + 1) / 2 * c.width - r.width / 2, top = c.top + (1 - p.y) / 2 * c.height - (want < 0 ? 0 : r.height);
      const d = Math.round(Math.hypot(r.left - left, r.top - top));
      if (d >= least) out.push(`${name(el)} ${d}px`);
    }
    return out;
  }

  // ---------- a survey ----------
  // cases: { name: async (H) => { ...set the screen up... } }; each is looked at from every view in `views`.
  // Returns { size, found: { 'case:view': [...] }, moved: { 'case:view': [...] }, moving: [...], errors: { case: message } }.
  async function run(cases, names = Object.keys(cases), views = VIEWS) {
    const found = {}, moved = {}, moving = [], errors = {};
    for (const n of names) {
      try {
        await view('free'); await cases[n](H);
        for (const [kind, dir] of views) {
          const still = await view(kind, dir);
          if (still === false && dir && q(`.viewbar [data-dir="${dir}"]`).disabled) continue;   // (a view this simulation has not)
          let o = overlaps(), ok = still;
          // (a camera may stop and then glide once more — the frame fitted again when the values or the key change: what is
          // found is looked at again a second later, and only what stays is kept)
          if (o.length) { await wait(1000); ok = await settle(); o = overlaps(); }
          const key = `${n}:${dir || kind}`;
          if (!ok) moving.push(key);
          if (o.length) found[key] = o;
          const far = moves(); if (far.length) moved[key] = far;
        }
      } catch (e) { errors[n] = e.message; }
    }
    await view('free');
    return { size: `${win.innerWidth}×${win.innerHeight}`, found, moved, moving, errors };
  }

  const H = { win, q, qa, wait, click, fan, menu, closePanel, choice, slider, toggle, action, mode, done, stop, play, settle, view, overlaps, moves, run };
  return H;
}
