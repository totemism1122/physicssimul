// Helpers a 3D simulation's scene builds on: the names and lists of values kept clear of each other and of the frame's
// buttons, dragging along a line, the framing of a low wide screen, a small display, the picture graphs, and the writing
// of numbers. Taken from M-08 (2026-12-07, the user's choice) and used from M-09 on. M-07 and M-08 keep their own older
// copies of the same code: a fix made here is not made there (made in all three, 2026-12-08: the title and play pills kept
// clear of; and drawing again while the camera moves — cameraMoved here, the same few lines in M-07's and M-08's update()).
//
// A simulation imports it: import { createStage, fix, comma, sci, niceUp, minus, heatRGB } from '../frame/stage.js';
// and inside create(): const stage = createStage({ T, kit, view, world, again: () => { moved = true; } });
// (again: the simulation's own mark that the picture must be drawn again, for a name that could not be placed yet.)

export const TAU = Math.PI * 2;
export const GOLD = '#e3c26b', BLUE = '#6fa8e8', INK = '#f3eedf';
export const minus = (s) => s.replace('-', '−');
export const fix = (x, d) => { const k = 10 ** d, r = Math.sign(x) * Math.round(Math.abs(x) * k + 1e-6) / k; return minus((r === 0 ? 0 : r).toFixed(d)); };
export const comma = (x) => minus(Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','));
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
// 5.9 × 10²⁵
export const sci = (x, d = 1) => {
  if (!x) return '0';
  let e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e;
  if (Math.abs(Number(m.toFixed(d))) >= 10) { m /= 10; e += 1; }
  return `${fix(m, d)} × 10${(e < 0 ? '⁻' : '') + String(Math.abs(e)).split('').map((c) => SUP[c]).join('')}`;
};
// the 1, 2, 2.5, 5 step at or above x (the axes' ends)
export const niceUp = (x) => { const e = 10 ** Math.floor(Math.log10(x || 1)), m = x / e; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * e; };
// temperature as a colour (blue cold to red hot), q from 0 to 1 (as M-07, M-08)
const STOPS = [[0, [0.13, 0.18, 0.55]], [0.25, [0.18, 0.5, 0.85]], [0.5, [0.25, 0.75, 0.45]], [0.75, [0.95, 0.76, 0.2]], [1, [0.86, 0.25, 0.17]]];
export function heatRGB(q) {
  q = Math.min(1, Math.max(0, q));
  for (let k = 1; k < STOPS.length; k++) if (q <= STOPS[k][0]) {
    const [a, ca] = STOPS[k - 1], [b, cb] = STOPS[k], f = (q - a) / (b - a);
    return ca.map((x, i) => x + (cb[i] - x) * f);
  }
  return STOPS[STOPS.length - 1][1];
}

// ---------- picture graphs (drawn by the simulation in a graph panel: ctx.pictures) ----------
const AX = 'rgba(243, 238, 223, 0.5)';
export const ticks = (lo, hi, n = 4) => Array.from({ length: n + 1 }, (_, k) => lo + (hi - lo) * k / n);
export const fifths = (hi) => { const m = hi / 10 ** Math.floor(Math.log10(hi)); return Math.abs(m - 2.5) < 1e-9 || Math.abs(m - 5) < 1e-9 ? 5 : 4; };   // (0, 0.5, … 2.5 rather than 0.625)
export const tidy = (x) => String(Number(x.toPrecision(6)));
// o: { x0, x1, y0, y1, xTicks, yTicks, xName, yName, fx, fy, pad } → { px, py, left, right, top, bottom }
export function axes(gr, w, h, size, o) {
  const fy = o.fy || tidy, fx = o.fx || tidy;
  const left = Math.max(size * 3.2, ...o.yTicks.map((y) => gr.measureText(fy(y)).width + size * 0.6)), right = w - size * (o.pad ?? 1.0), top = size * 1.8, bottom = h - size * 2.6;
  const px = (x) => left + (x - o.x0) / (o.x1 - o.x0) * (right - left), py = (y) => bottom - (y - o.y0) / (o.y1 - o.y0) * (bottom - top);
  gr.strokeStyle = AX; gr.lineWidth = 1.2;
  gr.beginPath(); gr.moveTo(left, top - size * 0.4); gr.lineTo(left, bottom); gr.lineTo(right, bottom); gr.stroke();
  if (o.y0 < 0) { gr.setLineDash([size * 0.2, size * 0.3]); gr.beginPath(); gr.moveTo(left, py(0)); gr.lineTo(right, py(0)); gr.stroke(); gr.setLineDash([]); }
  gr.fillStyle = INK; gr.textAlign = 'left'; gr.fillText(o.yName, 0, size * 0.75);
  gr.textAlign = 'right'; gr.fillText(o.xName, w - size * 0.2, h - size * 0.45);
  gr.textAlign = 'center'; for (const x of o.xTicks) gr.fillText(fx(x), px(x), bottom + size * 0.95);
  gr.textAlign = 'right'; for (const y of o.yTicks) gr.fillText(fy(y), left - size * 0.2, py(y) + size * 0.3);
  return { px, py, left, right, top, bottom };
}
export function line(gr, pts, px, py, color, width = 2, dash = null) {
  if (pts.length < 2) return;
  gr.strokeStyle = color; gr.lineWidth = width; if (dash) gr.setLineDash(dash);
  gr.beginPath(); pts.forEach(([x, y], k) => (k ? gr.lineTo(px(x), py(y)) : gr.moveTo(px(x), py(y)))); gr.stroke(); gr.setLineDash([]);
}
export const dot = (gr, x, y, r, color) => { gr.fillStyle = color; gr.beginPath(); gr.arc(x, y, r, 0, TAU); gr.fill(); };

export function createStage({ T, kit, view, world, again }) {
  const { mat, add } = kit;
  const canvas = () => view.renderer.domElement;
  const tall = () => window.matchMedia('(max-aspect-ratio: 4/5)').matches;
  const squat = () => window.matchMedia('(max-height: 500px) and (min-aspect-ratio: 4/5)').matches;
  const short = () => tall() && (canvas().clientHeight || innerHeight) < 740;   // (an upright screen with little height: 375×667)
  const across = () => Math.tan(view.camera.fov * Math.PI / 360) * view.camera.aspect, upward = () => Math.tan(view.camera.fov * Math.PI / 360);

  // ---------- names and lists of values ----------
  // (smaller writing where the screen is short: a phone held sideways, or upright with little height)
  const sizeLabel = (one) => { const f = squat() ? (one.lines ? '10px' : '11px') : short() && one.lines ? '11px' : ''; if (one.l.el.style.fontSize !== f) one.l.el.style.fontSize = f; };
  // lines: a block of several lines. shift: how far up the screen from its point (lengths of the scene; negative: below)
  const labelOf = (lines = false, shift = 0) => { const at = new T.Vector3(), one = { at, lines, shift0: shift, l: view.label(at, lines, shift) }; sizeLabel(one); return one; };
  function name(one, on, where, text) { one.l.show(on); if (!on) return; one.at.copy(where); one.base = where.clone(); one.first = false; one.l.write(text); }
  // a name moved sideways on the screen, so that its edge (not its middle) is at its point: dir -1, it stands to the left
  function beside(one, dir) {
    const el = one.l.el, W = el.parentElement?.clientWidth || innerWidth, q = one.at.clone().project(view.camera);
    q.x += dir * (el.offsetWidth / 2 + 3) / W * 2; q.unproject(view.camera); if (!Number.isFinite(q.x)) { again(); return; }   // (before the camera has its size: tried again next frame)
    one.at.copy(q); one.base = one.at.clone();
  }
  // a list put at a place on the screen, whatever the view, at the depth of `depth`: its top-left at (left, top) px in the canvas
  function onScreen(one, left, top, depth) {
    const c = canvas(), W = c.clientWidth, H = c.clientHeight, z = depth.clone().project(view.camera).z;
    one.at.copy(new T.Vector3((left + one.l.el.offsetWidth / 2) / W * 2 - 1, 1 - top / H * 2, z).unproject(view.camera)); one.base = one.at.clone(); one.wantShift = -1e-6;
    one.first = true;   // (put on the screen: placed before the names, which step aside from it)
  }
  const boxOf = (sel) => { const e = canvas().parentElement.querySelector(sel); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width > 1 ? r : null; };
  // on the left, under the title (and under the key, where they would meet). `below` must be more than layOut's margin
  // (4 px): the title is a thing names keep clear of, and a list closer than that would be pushed down a step
  function pin(one, left, below, depth) {
    const el = one.l.el, bx = canvas().getBoundingClientRect(), title = boxOf('.title-pill'), key = boxOf('.key');
    let top = (title ? title.bottom - bx.top : 0) + below;
    if (key && key.left - bx.left < left + el.offsetWidth + 8) top = Math.max(top, key.bottom - bx.top + 6);
    onScreen(one, left, top, depth);
  }
  // on the right, under the mode buttons
  function pinRight(one, right, below, depth) {
    const el = one.l.el, bx = canvas().getBoundingClientRect(), modes = boxOf('.modes');
    onScreen(one, bx.width - right - el.offsetWidth, (modes ? modes.bottom - bx.top : 0) + below, depth);
  }
  // in the middle, just over the premise (or the view bar)
  function overPremise(one, gap, depth) {
    const el = one.l.el, bx = canvas().getBoundingClientRect(), under = boxOf('.premise') || boxOf('.viewbar');
    onScreen(one, (bx.width - el.offsetWidth) / 2, (under ? under.top - bx.top : bx.height) - gap - el.offsetHeight, depth);
  }
  // Every frame each name of the arrangement on screen goes where it was put (its point and its own shift up the screen) if
  // that is clear; else to the nearest clear place, up or down first, then sideways, inside the screen. A list put at a place
  // on the screen (onScreen) goes first, then the names by the things, the other lists of values (keep) last, so a thing's
  // name stays nearest to it. Returns true when a name moved.
  const sprite = new T.Vector3(), upScreen = new T.Vector3();
  const FRAME_UI = '.title-pill, .play-pill, .modes, .key, .fan-toggle, .premise, .viewbar, .panel-host .panel, .dock .panel';
  // (between the eight ways, eight more: a crowded low wide screen (640×360) has gaps the eight alone miss — 2026-12-08)
  const TWEEN = [[0.5, 1], [-0.5, 1], [0.5, -1], [-0.5, -1], [1, 0.5], [-1, 0.5], [1, -0.5], [-1, -0.5]];
  const clash = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  function layOut(labels) {
    const c = canvas(), bx = c.getBoundingClientRect(), W = bx.width, H = bx.height, M = 4;
    const taken = [...c.parentElement.querySelectorAll(FRAME_UI)].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 1 && r.height > 1)
      .map((r) => ({ l: r.left - bx.left - M, t: r.top - bx.top - M, r: r.right - bx.left + M, b: r.bottom - bx.top + M }));
    upScreen.set(0, 1, 0).applyQuaternion(view.camera.quaternion);
    let changed = false;
    for (const one of [...labels.filter((o) => o.first), ...labels.filter((o) => !o.first && !o.keep), ...labels.filter((o) => !o.first && o.keep)]) {
      const el = one.l.el; if (el.hidden || !one.base) continue;
      sizeLabel(one);
      const want = one.wantShift ?? one.shift0, w = el.offsetWidth, h = el.offsetHeight;
      const p = sprite.copy(one.base).addScaledVector(upScreen, want).project(view.camera);
      if (p.z > 1 || !Number.isFinite(p.x + p.y + p.z)) continue;
      const x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H, left0 = x - w / 2, top0 = want < 0 ? y : y - h;
      const inside = (l, t) => [Math.min(Math.max(l, M), Math.max(M, W - M - w)), Math.min(Math.max(t, M), Math.max(M, H - M - h))];
      const free = (l, t) => !taken.some((r) => clash({ l, t, r: l + w, b: t + h }, r));
      let best = null;
      for (let d = 0; d <= 360 && !best; d += 6) {
        for (const [dx, dy] of d ? [[0, d], [0, -d], [d, 0], [-d, 0], [d, d], [-d, d], [d, -d], [-d, -d], ...TWEEN.map(([a, b]) => [a * d, b * d])] : [[0, 0]]) {
          const [l, t] = inside(left0 + dx, top0 + dy); if (free(l, t)) { best = [l, t]; break; }
        }
      }
      const [left, top] = best || inside(left0, top0);
      taken.push({ l: left - M, t: top - M, r: left + w + M, b: top + h + M });
      let shift = want, at = one.base;
      if (Math.abs(left - left0) > 0.5 || Math.abs(top - top0) > 0.5) { shift = -1e-6; at = new T.Vector3((left + w / 2) / W * 2 - 1, 1 - top / H * 2, p.z).unproject(view.camera); }
      if (shift === one.l.shift && at.distanceTo(one.at) < 1e-4) continue;
      one.l.shift = shift; one.at.copy(at); changed = true;
    }
    return changed;
  }

  // ---------- dragging ----------
  // where a pointer's ray comes nearest to a line (P-15's rule for dragging along a rail); null when the line is within about
  // 13° of the line of sight (as from the top: a small move would throw the thing end to end)
  const w0 = new T.Vector3();
  function along(ray, point, dir) {
    w0.copy(ray.origin).sub(point);
    const b = ray.direction.dot(dir), d = ray.direction.dot(w0), e = dir.dot(w0), den = 1 - b * b;
    if (den < 0.05) return null;
    return (e - b * d) / den;
  }
  const picker = new T.Raycaster();
  const hitOf = (ray, list) => { picker.ray.copy(ray); world.updateMatrixWorld(true); return picker.intersectObjects(list.filter((o) => o.visible && o.parent?.visible !== false), true)[0] || null; };

  // ---------- framing ----------
  // a wide screen's framing: the frame's bar at the top (about 50 px) and the premise with the view buttons at the bottom
  // (about 120 px) take more of a low screen (a phone held sideways, 640×360), so the part of the scene that stands between
  // them on a screen 800 px high is fitted between them on this one: farther back, looking lower. 800 px or more: as given.
  function wideLook(ty, r, phi) {
    const k = upward(), band = (H) => [1 - 100 / H, -1 + 240 / H], [t8, b8] = band(800), [t, b] = band(Math.min(800, window.innerHeight || 800));
    const hi = ty + t8 * r * k, lo = ty + b8 * r * k, far = Math.max(r, (hi - lo) / (t - b) / k);
    view.look({ target: [0, hi - t * far * k, 0], r: far, theta: 0, phi });
  }

  // ---------- a display on a small box (a thermometer's or a sensor's reading) ----------
  function screenBox(parent, w, h, x, y, z) {
    const grp = new T.Group(); parent.add(grp); grp.position.set(x, y, z);
    add(grp, kit.roundedBox(w + 0.12, h + 0.12, 0.12, 0.03), mat(0x3a3f47), 0, 0, 0);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.round(256 * h / w);
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    // (the face stands clear of the box and is drawn over it: seen from farther, it sank into the box's front — M-08)
    add(grp, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0, 0.1, false);
    let shown = '';
    grp.userData.write = (title, value) => {
      const key = `${title}|${value}`; if (key === shown) return; shown = key;
      const c = cv.getContext('2d'), W = cv.width, H = cv.height;
      c.fillStyle = '#1c2026'; c.fillRect(0, 0, W, H); c.textAlign = 'center';
      c.fillStyle = '#e8e4d8'; c.font = `600 ${Math.round(H * 0.24)}px "Noto Serif KR", serif`; c.fillText(title, W / 2, H * 0.36);
      c.fillStyle = '#ffd38a'; let px = Math.round(H * 0.36); c.font = `700 ${px}px Georgia, serif`;
      const wide = c.measureText(value).width; if (wide > W * 0.9) { px = Math.floor(px * W * 0.9 / wide); c.font = `700 ${px}px Georgia, serif`; }   // (a long value made smaller to fit)
      c.fillText(value, W / 2, H * 0.82);
      tex.needsUpdate = true;
    };
    return grp;
  }

  // whether the camera has moved, turned or changed its shape since last asked: the simulation draws again, so a list put at a
  // place on the screen (pin, overPremise) is put there from where the camera is now — not left where it was put from the
  // camera at the start of a glide to a fixed view (2026-12-08; M-08 has its own copy). Also when the premise is opened or
  // folded (its height), so a list just over it follows while paused (2026-12-10; M-07 and M-08 have their own copies)
  let camWas = [];
  function cameraMoved() {
    const c = view.camera, now = [...c.position.toArray(), ...c.quaternion.toArray(), c.aspect, boxOf('.premise')?.height || 0];
    if (now.every((x, i) => Math.abs(x - camWas[i]) <= 1e-5)) return false;   // (none yet: undefined, so not the same)
    camWas = now; return true;
  }
  return { tall, squat, short, across, upward, labelOf, name, beside, onScreen, pin, pinRight, overPremise, layOut, along, hitOf, wideLook, screenBox, cameraMoved };
}
