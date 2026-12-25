// Graphs drawn straight onto a canvas: axes with their names, no numbers on the axes.
// A trace is the record of one quantity against time; the simulation adds samples to it and every graph
// that shows it redraws itself. Pressing a graph marks the nearest moment and writes the values there.
// A chart holds the numbers of a bar chart (a few bars in each of a few groups).

const INK = 'rgba(243, 238, 223, 0.7)', AXIS = 'rgba(243, 238, 223, 0.55)', LINE = '#e3c26b';

// Super- and subscripts (10⁻⁸, v₀) come from a small face of their own (css/base.css) that the browser fetches
// only when the page shows one; a canvas does not ask for it, so it is fetched here and every graph drawn again.
let typeReady = 0;
if (document.fonts && document.fonts.load) document.fonts.load('16px "Noto Serif KR"', '⁰⁻₀').then(() => { typeReady++; }, () => {});

// window: the most seconds shown across the graph.  range: the least value at the top edge (the bottom edge is -range).
// A graph always shows the whole of its record: the time axis starts short and widens up to the window, and the
// value axis widens to hold the largest value on show. Both widen in steps, so the picture does not creep.
// read(value): how a value is written when a point of the graph is pressed.
export function createTrace({ window = 8, range = 1, read = (value) => value.toFixed(1) } = {}) {
  const trace = {
    window, range, read, t: [], v: [], gap: [], stamp: 0,
    began: 0,   // when the stretch of the oldest sample kept began (its own first samples may have been dropped)
    // gap: true starts a new stretch (the recording was standing still before this sample)
    add(t, v, gap = false) {
      if (!trace.t.length) trace.began = t;
      trace.t.push(t); trace.v.push(v); trace.gap.push(gap); trace.stamp++;
      while (trace.t.length > 2 && trace.t[1] < t - trace.window) { trace.t.shift(); trace.v.shift(); trace.gap.shift(); if (trace.gap[0]) trace.began = trace.t[0]; }   // (the simulation may widen the window during a run)
    },
    clear() { trace.t.length = trace.v.length = trace.gap.length = 0; trace.stamp++; },
  };
  return trace;
}

// names: one for each bar of a group.  colors: likewise.  groups: the names of the groups.
// signed: bars may point down from a middle line.  range: the least value at the top edge.
// title: what the chart shows, written at its top right (used when several charts share a panel).
export function createChart({ names, colors, groups, title = '', signed = true, range = 1, read = (value) => value.toFixed(1) }) {
  const chart = {
    names, colors, groups, title, signed, range, read, stamp: 0,
    values: groups.map(() => null),                      // one list of numbers for each group, or null while it is not known
    set(group, numbers) { chart.values[group] = numbers; chart.stamp++; },
    clear() { chart.values = groups.map(() => null); chart.stamp++; },
  };
  return chart;
}

const ROUND = [1, 1.5, 2, 3, 5, 7.5];
function roomFor(most, least) {   // the smallest step of the range that holds the value with a little to spare
  let range = least;
  for (let k = 1; range < most * 1.08; k++) range = least * ROUND[k % 6] * 10 ** Math.floor(k / 6);
  return range;
}
function roundRect(g, x, y, w, h, r) {   // a path, for browsers without roundRect
  const c = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + c, y); g.arcTo(x + w, y, x + w, y + h, c); g.arcTo(x + w, y + h, x, y + h, c);
  g.arcTo(x, y + h, x, y, c); g.arcTo(x, y, x + w, y, c); g.closePath();
}
// A small dark plate with writing, kept inside the picture (limit: its right edge). text: a string, or several
// [[writing, colour], …], each after a spot of its colour (set one under the other where they would not fit side by side).
function note(g, text, x, y, size, limit) {
  const parts = typeof text === 'string' ? [[text]] : text, spot = size * 0.8, gap = size * 0.9, height = size * 1.5;
  const wide = parts.map(([words, color]) => g.measureText(words).width + (color ? spot : 0)), width = wide.reduce((a, b) => a + b, 0) + gap * (parts.length - 1) + size * 0.9;
  if (parts.length > 1 && width > limit - 2) { parts.forEach((part, k) => note(g, [part], x, y + k * (height + 2), size, limit)); return; }
  const px = Math.max(1, Math.min(limit - width - 1, x + size * 0.6)), py = Math.max(1, y - height - size * 0.3);
  g.fillStyle = 'rgba(12, 15, 24, 0.92)'; roundRect(g, px, py, width, height, height / 2); g.fill();
  let at = px + size * 0.45;
  parts.forEach(([words, color], k) => {
    if (color) { g.fillStyle = color; g.beginPath(); g.arc(at + size * 0.25, py + height / 2, size * 0.25, 0, Math.PI * 2); g.fill(); at += spot; }
    g.fillStyle = '#f3eedf'; g.textAlign = 'left'; g.fillText(words, at, py + height / 2 + 0.5); at += wide[k] - (color ? spot : 0) + gap;
  });
}
// Sizes the canvas for sharp drawing and calls paint(g, w, h, size) whenever key() gives a new answer.
function keepDrawn(canvas, key, paint) {
  const g = canvas.getContext('2d');
  let drawn = '', frame = 0;
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (!w || !h) return;
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, w, h);
    const style = getComputedStyle(canvas), size = parseFloat(style.fontSize) || 12;
    g.font = `${size}px ${style.fontFamily}`; g.textBaseline = 'middle';
    paint(g, w, h, size);
  }
  function tick() {
    frame = requestAnimationFrame(tick);
    const now = `${canvas.clientWidth}x${canvas.clientHeight}/${typeReady}/${key()}`;
    if (now !== drawn) { drawn = now; draw(); }
  }
  tick();
  return { stop: () => cancelAnimationFrame(frame) };
}

// item: { x: name of the time axis, plots: [{ y: name, trace: id }] }. Several plots share the time axis, one above
// the other. xUnit: the unit of that axis where a record is kept against something other than time ('m'; 's' if left out).
// xDigits: how many decimals the place of a marked point is written with (2 if left out).
// A plot may hold several lines instead of one: { y, lines: [{ trace, color, name }] }.
// span: [from, to]. The horizontal axis then shows just that stretch, whatever the record: for a quantity that may go
// back and forth or stand still, like the volume of a gas. The record is drawn as a path from sample to sample, the
// area is counted with its sign along that path (negative where it runs backwards) and is always that of the whole
// record, and a marked point is written with its place on the axis.
// area: a unit (for a force against time, 'N·s'). The plot is then shaded between each line and the time axis and the
// area is written under it, with its sign: that of the whole record on show, or (without span) up to the marked moment.
// dots: true. The samples of the plot are drawn as separate points, not joined: for values tried one by one.
// floor: true. For a quantity that is never below nought: the axis lies along the bottom and the plot takes the whole height.
// marks: [[value, name], …]. Numbers on an axis, each with a faint line across the plot: on a plot for its value axis,
// on the item for the horizontal axis (written under the last plot; one that would run into the axis's name is left out).
// A line may have dots: true of its own, and quiet: true (its name is written only while it has a record: a line of the advanced mode). A sample may be NaN: a place of the record that is empty (a line breaks there).
// What read() gives as '' is left out of the writing at a marked point. At a marked point each line is read at its own
// sample nearest the mark, so the lines of a plot need not have their samples at the same places (or any at all).
export function createGraph(canvas, item, traces) {
  const none = createTrace();   // a plot without a record shows its axes only
  const plots = (item.plots || [{ y: item.y }]).map((plot) => ({
    y: plot.y, area: plot.area, dots: plot.dots, floor: plot.floor, marks: plot.marks, lines: (plot.lines || [{ trace: plot.trace, color: LINE }]).map((line) => ({ ...line, trace: traces[line.trace] || none })),
  }));
  const empty = () => plots.every((plot) => plot.lines.every((line) => !line.trace.t.length));
  let mark = null;       // the moment marked by pressing the graph (a time of the record), or null
  let scale = null;      // how the time axis was last drawn: { left, right, start, span, end }
  function paint(g, w, h, size) {
    const left = size * 0.9, right = w - 4, each = (h - size * 1.5) / plots.length, notes = [];
    scale = null;
    plots.forEach(({ y, lines, area, dots, floor, marks }, i) => {
      const top = i * each + size * 1.7, bottom = (i + 1) * each - size * 0.2, mid = floor ? bottom : (top + bottom) / 2, half = floor ? bottom - top : (bottom - top) / 2;
      g.strokeStyle = AXIS; g.lineWidth = 1.2; g.setLineDash([]);
      g.beginPath(); g.moveTo(left, top); g.lineTo(left, bottom); g.moveTo(left, mid); g.lineTo(right, mid); g.stroke();
      g.fillStyle = INK; g.textAlign = 'left'; g.fillText(y, 0, i * each + size * 0.75);
      let nameX = g.measureText(y).width + size * 0.9;   // the names of the lines, each in its own colour
      for (const line of lines) if (line.name && !(line.quiet && !line.trace.t.length)) { g.fillStyle = line.color; g.fillText(line.name, nameX, i * each + size * 0.75); nameX += g.measureText(line.name).width + size * 0.7; }
      // the axes follow the line whose record reaches furthest (the first line, if none reaches further), so that an
      // empty first line (a run before which there was none) does not leave the plot blank, nor a shorter one cut the rest
      const lead = lines.reduce((best, { trace }) => (trace.t.length && (!best.t.length || trace.t[trace.t.length - 1] > best.t[best.t.length - 1]) ? trace : best), lines[0].trace), n = lead.t.length;
      if (!n) return;
      const fixed = item.span, length = lead.t[n - 1] - lead.t[0];
      const span = fixed ? fixed[1] - fixed[0] : [lead.window / 16, lead.window / 4].find((one) => one >= length) || lead.window;
      const start = fixed ? fixed[0] : Math.max(lead.t[0], lead.t[n - 1] - span), end = fixed ? fixed[1] : lead.t[n - 1];
      let most = 0;
      for (const { trace } of lines) for (let k = 0; k < trace.t.length; k++) if (trace.t[k] >= start && Number.isFinite(trace.v[k])) most = Math.max(most, Math.abs(trace.v[k]));
      const range = roomFor(most, lead.range);
      const px = (t) => left + (t - start) / span * (right - left), py = (v) => mid - v / range * half;
      if (i === 0) scale = { left, right, start, span, end };
      if (marks || item.marks) {
        const across = item.marks || [], under = i === plots.length - 1 ? w - g.measureText(item.x).width - size * 0.8 : 0;
        g.strokeStyle = 'rgba(243, 238, 223, 0.16)'; g.lineWidth = 1; g.setLineDash([2, 3]);
        g.beginPath();
        for (const [value] of marks || []) { g.moveTo(left, py(value)); g.lineTo(right, py(value)); }
        for (const [value] of across) { g.moveTo(px(value), top); g.lineTo(px(value), bottom); }
        g.stroke();
        const font = g.font;
        g.font = font.replace(/[\d.]+px/, `${size * 0.88}px`); g.fillStyle = 'rgba(243, 238, 223, 0.5)'; g.textAlign = 'left';
        for (const [value, name] of marks || []) g.fillText(name, left + size * 0.35, py(value) - size * 0.55);
        g.textAlign = 'center';
        for (const [value, name] of across) if (px(value) + g.measureText(name).width / 2 < under) g.fillText(name, px(value), h - size * 0.75);
        g.font = font;
      }
      g.save(); g.beginPath(); g.rect(left, top - size * 0.4, right - left, bottom - top + size * 0.8); g.clip();
      g.strokeStyle = 'rgba(243, 238, 223, 0.3)'; g.lineWidth = 1; g.setLineDash([2, 4]);
      g.beginPath();
      for (let k = 1; k < n; k++) if (lead.gap[k] && lead.t[k] > start) { g.moveTo(px(lead.t[k]), top); g.lineTo(px(lead.t[k]), bottom); }
      g.stroke();
      const until = !fixed && mark !== null && mark >= start && mark <= end ? mark : Infinity;   // areas are taken up to here
      if (area) for (const { trace, color } of lines) {
        let last = -1;
        g.beginPath();
        for (let k = 0; k < trace.t.length && trace.t[k] <= until + 1e-9; k++) { if (last < 0) g.moveTo(px(trace.t[k]), mid); g.lineTo(px(trace.t[k]), py(trace.v[k])); last = k; }
        if (last < 1) continue;
        g.lineTo(px(trace.t[last]), mid); g.closePath(); g.globalAlpha = 0.22; g.fillStyle = color; g.fill(); g.globalAlpha = 1;
      }
      g.lineWidth = 2; g.lineJoin = 'round'; g.setLineDash([]);
      for (const { trace, color, dots: own } of lines) {
        if (dots || own) { g.fillStyle = color; for (let k = 0; k < trace.t.length; k++) { g.beginPath(); g.arc(px(trace.t[k]), py(trace.v[k]), 2.6, 0, Math.PI * 2); g.fill(); } continue; }
        g.strokeStyle = color; g.beginPath();
        for (let k = 0; k < trace.t.length; k++) { if (k && Number.isFinite(trace.v[k - 1])) g.lineTo(px(trace.t[k]), py(trace.v[k])); else g.moveTo(px(trace.t[k]), py(trace.v[k])); }
        g.stroke();
      }
      g.restore();
      if (area) {   // by the trapezium rule over the samples
        const sums = lines.filter(({ trace }) => trace.t.length > 1).map(({ trace, name }) => {
          let sum = 0;
          for (let k = 1; k < trace.t.length && trace.t[k] <= until + 1e-9; k++) if (trace.t[k - 1] >= start - 1e-9) sum += (trace.v[k] + trace.v[k - 1]) / 2 * (trace.t[k] - trace.t[k - 1]);
          const size2 = Math.abs(sum).toFixed(2);
          return (name ? name + ' ' : '') + (Number(size2) === 0 ? size2 : (sum > 0 ? '+' : '−') + size2);
        });
        const last = i === plots.length - 1;   // under the last plot the writing shares the row of the time axis's name
        g.fillStyle = INK; g.textAlign = last ? 'left' : 'right';
        g.fillText('넓이 ' + sums.join('  ') + ' ' + area, last ? left : right, (i + 1) * each + size * 0.75);
      }
      if (mark === null || mark < start || mark > end) return;
      // Each line is read at its own sample nearest the marked place (only samples that hold a value count). The mark
      // stands at the nearest of these, of any line; a line with nothing near there (it is empty, or its points were
      // tried one by one at other places) is left out, so that lines need not have their samples at the same places.
      const near = (trace) => { let k = -1; for (let j = 0; j < trace.t.length; j++) if (Number.isFinite(trace.v[j]) && (k < 0 || Math.abs(trace.t[j] - mark) < Math.abs(trace.t[k] - mark))) k = j; return k; };
      const picks = lines.map((line) => ({ ...line, k: near(line.trace) })).filter((one) => one.k >= 0);
      if (!picks.length) return;
      const here = picks.reduce((a, b) => (Math.abs(b.trace.t[b.k] - mark) < Math.abs(a.trace.t[a.k] - mark) ? b : a)), place = here.trace.t[here.k];
      const shown = picks.filter((one) => Math.abs(one.trace.t[one.k] - place) <= span * 0.015);
      let from = here.k;                           // time is counted from where this stretch of the record began
      while (from > 0 && !here.trace.gap[from]) from--;
      const began = from ? here.trace.t[from] : here.trace.began;
      const x = px(place), at = (one) => one.trace.v[one.k];
      g.strokeStyle = 'rgba(243, 238, 223, 0.5)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, top); g.lineTo(x, bottom); g.stroke();
      g.fillStyle = '#f3eedf';
      for (const one of shown) { g.beginPath(); g.arc(x, py(at(one)), 3.5, 0, Math.PI * 2); g.fill(); }
      const text = shown.map((one) => { const value = one.trace.read(at(one)); return value && `${one.name ? `${one.name} ` : ''}${value}`; }).filter(Boolean).join('   ');
      if (text) notes.push(() => note(g, text, x, lines.length > 1 ? top + size * 1.6 : py(at(shown[0])), size, w));
      if (i === plots.length - 1) notes.push(() => note(g, `${(fixed ? place : place - began).toFixed(item.xDigits || 2)} ${item.xUnit || 's'}`, x, bottom + size * 1.9, size, w - g.measureText(item.x).width - size * 0.8));
    });
    for (const write of notes) write();            // the writing goes on top of every plot
    g.fillStyle = INK; g.textAlign = 'right'; g.fillText(item.x, w - 2, h - size * 0.75);
  }
  const stamps = () => plots.map((plot) => plot.lines.map((line) => line.trace.stamp).join('.')).join('/');
  const kept = keepDrawn(canvas, () => { if (mark !== null && empty()) mark = null; return `${mark}/${stamps()}`; }, paint);

  // Pressing or dragging marks a moment. A press on the mark itself, without dragging, takes it away.
  let pressed = false, dragged = false, onMark = false;
  function timeAt(e) {   // the moment under the pointer, kept within the record
    const r = canvas.getBoundingClientRect(), t = scale.start + (e.clientX - r.left - scale.left) / (scale.right - scale.left) * scale.span;
    return Math.max(scale.start, Math.min(scale.end, t));
  }
  function down(e) {
    if (!scale) return;
    const t = timeAt(e);
    onMark = mark !== null && Math.abs(t - mark) < scale.span * 0.03;
    pressed = true; dragged = false; mark = t;
    try { canvas.setPointerCapture(e.pointerId); } catch (error) { /* works without capture too */ }
  }
  function move(e) { if (pressed && scale) { dragged = true; mark = timeAt(e); } }
  function up() { if (pressed && onMark && !dragged) mark = null; pressed = false; }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  return kept;
}

// A picture the simulation draws itself (a diagram that is not a record against time). picture(): what the
// simulation has put in ctx.pictures under the item's name, { key(), paint(g, w, h, size) }, or nothing yet.
// It is drawn again whenever key() gives a new answer.
// Pressing it reads it, as far as it was drawn with axes(), line() and dot() of js/frame/stage.js: while the picture is
// painted these note down what they draw (g.reading; the rules are written there). A press within REACH px of a line or a dot
// marks that place: a line up and down through it, the values there of the line or dot pressed and of every other line
// that passes that place just once and every dot at it — in the same axes and in axes above or below with the same span,
// no more than MOST values in each — and the place itself written by the horizontal axis. Dragging moves the mark; a press on it, without dragging, or a press
// away from every line takes it away. The mark is kept as a place on the horizontal axis and read anew whenever the picture
// is drawn again (of several lines there, the one nearest to where it was); with nothing left there, it goes.
// A picture whose axes are noted upright (readAxes, o.upright) is read turned: the mark is a place on the upright axis, the
// line through it runs across, and the place is written with the values, at the line or dot. (seen is then kept turned —
// across and up exchanged — so that every rule below holds as it stands; only a press coming in and the drawing are turned back.)
// ?reads=1 in the address: what was noted is drawn over each picture in pink, and counted in the canvas's data-reads
// (axes / lines / dots) with what a mark writes in data-mark, to check what a new picture lets a press read.
// REACH: how near a press must be; EDGE: how far past its axes a line is still read; SHORT: stretches shorter than this are
// taken at their ends; BESIDE: a mark this near a dot goes to the dot; SAME: dots no further apart than this stand at one
// place; STEP: a stretch rising more than this within one px across is a jump; MOST: values written in one axes.
const REACH = 18, EDGE = 4, SHORT = 6, BESIDE = 1.5, SAME = 0.3, STEP = 2.5, MOST = 4;
export function createPicture(canvas, picture) {
  const check = /[?&]reads=1/.test(location.href);
  let mark = null;      // { box: which of the picture's axes, name: of its horizontal axis, x, y: the place, as values on those axes }
  let seen = null;      // what the picture drew last: { boxes, runs, dots }, with their places in the canvas's own px
  let presses = 0;      // (a press or a drag: the picture is drawn again)

  // where the things noted stand on the canvas (they were drawn under whatever shift the picture had set: a picture of two halves)
  function placed({ boxes, runs, dots }, base) {
    const up = boxes.some((b) => b.up);
    const out = (m) => { const a = m.a / base.a, d = m.d / base.d, e = (m.e - base.e) / base.a, f = (m.f - base.f) / base.d; return up ? (x, y) => [d * y + f, a * x + e] : (x, y) => [a * x + e, d * y + f]; };
    for (const b of boxes) { b.out = out(b.m); [b.L, b.T] = b.out(b.left, b.top); [b.R, b.B] = b.out(b.right, b.bottom); }
    for (const b of boxes) if (b.lent) { const other = boxes.find((o) => !o.lent && o.x0 === b.x0 && o.x1 === b.x1); if (other) b.x = other.x; }
    if (up) for (const b of boxes) { [b.x0, b.x1, b.y0, b.y1] = [b.y1, b.y0, b.x1, b.x0]; [b.x, b.y] = [b.y, b.x]; }   // (turned: L…R runs down the canvas from y1 to y0, T…B across it from x0 to x1)
    const inside = (b, X, Y) => X >= b.L - EDGE && X <= b.R + EDGE && Y >= b.T - EDGE && Y <= b.B + EDGE, kept = [];
    for (const d of dots) {
      [d.X, d.Y] = out(d.m)(d.x, d.y); d.box = null;
      for (let k = d.n - 1; k >= 0 && !d.box; k--) if (boxes[k].x && inside(boxes[k], d.X, d.Y)) d.box = boxes[k];
      if (d.box) { d.at = Math.max(d.box.L, Math.min(d.box.R, d.X)); kept.push(d); }   // (at: where it stands along the axis, a dot drawn a little outside counted at the end)
    }
    return { boxes, runs: runs.filter((run) => run.box.x), dots: kept, up };
  }
  // a line's points on the canvas, and the colour of each stretch between two of them
  function nodes(run) {
    if (!run.nodes) {
      run.nodes = []; run.colors = [];
      run.parts.forEach(({ pts, color }, n) => pts.forEach((p, k) => {
        if (n && !k) return;
        const at = run.box.out(run.px(p[0]), run.py(p[1])), was = run.nodes[run.nodes.length - 1];
        if (was && Math.abs(at[0] - was[0]) < 0.01 && Math.abs(at[1] - was[1]) < 0.5) return;   // (a point given twice is one place, not an upright stretch)
        run.nodes.push(at); run.colors.push(color);
      }));
    }
    return run.nodes;
  }
  // the part of a stretch that lies in its axes (and a little over): from where to where along it, or null
  function within(ax, ay, bx, by, b) {
    let from = 0, to = 1;
    for (const [p, q] of [[ax - bx, ax - b.L + EDGE], [bx - ax, b.R + EDGE - ax], [ay - by, ay - b.T + EDGE], [by - ay, b.B + EDGE - ay]]) {
      if (!p) { if (q < 0) return null; continue; }
      const r = q / p;
      if (p < 0) { if (r > to) return null; from = Math.max(from, r); } else { if (r < from) return null; to = Math.min(to, r); }
    }
    return [from, to];
  }
  // the line or dot nearest to a place on the canvas, no further than reach: { box, X, Y }. A dot is taken before a line
  // that is a little nearer (a value tried, on the line of the law); on a line of many short stretches, its nearest point.
  function nearest(cx, cy, only, reach) {
    let best = null;
    const take = (far, box, X, Y, first) => { if (far <= reach && (!best || far - first < best.far)) best = { far: far - first, box, X, Y }; };
    for (const run of seen.runs) {
      if (only && run.box !== only) continue;
      const n = nodes(run);
      for (let k = 1; k < n.length; k++) {
        const [ax, ay] = n[k - 1], [bx, by] = n[k]; if (!Number.isFinite(ax + ay + bx + by)) continue;
        const part = within(ax, ay, bx, by, run.box); if (!part) continue;
        const dx = bx - ax, dy = by - ay, long = dx * dx + dy * dy;
        let t = Math.max(part[0], Math.min(part[1], long ? ((cx - ax) * dx + (cy - ay) * dy) / long : 0));
        if (long < SHORT * SHORT) { const end = t < 0.5 ? 0 : 1; if (end >= part[0] && end <= part[1]) t = end; }
        take(Math.hypot(cx - ax - t * dx, cy - ay - t * dy), run.box, ax + t * dx, ay + t * dy, 0);
      }
    }
    for (const d of seen.dots) if (!only || d.box === only) take(Math.hypot(cx - d.X, cy - d.Y), d.box, d.X, d.Y, 6);
    return best;
  }
  // where a line stands over X: [{ Y, color }, …], only what is in its axes. A stretch that jumps there (upright, or as good
  // as upright: a step drawn through many points) gives one of its ends — a value the line has, not one between: the end
  // nearest to `want`. An upright one is marked wide (the line has no one value there). (A line noted smooth has no jumps and no upright stretches: it is read between its points throughout.)
  function over(run, X, want) {
    const n = nodes(run), b = run.box, found = [], same = (p, q) => Math.abs(p - q) < 1e-6;
    for (let k = 1; k < n.length; k++) {
      const [ax, ay] = n[k - 1], [bx, by] = n[k]; if (!Number.isFinite(ax + ay + bx + by)) continue;
      const jump = !run.smooth && Math.abs(bx - ax) < 1 && Math.abs(by - ay) > STEP, end = () => (want === undefined ? Math.abs(X - ax) <= Math.abs(X - bx) : Math.abs(want - ay) <= Math.abs(want - by)) ? ay : by;
      let Y, wide = false;
      if (!run.smooth && Math.abs(bx - ax) < 0.01) { if (Math.abs(X - ax) > 0.5) continue; wide = jump; Y = jump ? end() : (ay + by) / 2; }
      else if (same(X, ax)) Y = ay;
      else if (same(X, bx)) { if (k < n.length - 1 && Number.isFinite(n[k + 1][0] + n[k + 1][1])) continue; Y = by; }   // (a point between two stretches is counted with the one it begins)
      else if ((X - ax) * (X - bx) < 0) Y = jump ? end() : ay + (X - ax) / (bx - ax) * (by - ay);
      else continue;
      if (Y >= b.T - EDGE && Y <= b.B + EDGE) found.push({ Y, wide, color: run.colors[k] });
    }
    return found;
  }
  const xOf = (b, x) => b.L + (x - b.x0) / (b.x1 - b.x0) * (b.R - b.L), yOf = (b, y) => b.B - (y - b.y0) / (b.y1 - b.y0) * (b.B - b.T);
  const valueOf = (b, Y) => b.y0 + (b.B - Y) / (b.B - b.T) * (b.y1 - b.y0);
  // the line or dot in the axes b that stands at X nearest to the height `want`
  function nearestAt(b, X, want) {
    let best = null;
    for (const run of seen.runs) if (run.box === b) for (const one of over(run, X, want)) if (!best || Math.abs(one.Y - want) < Math.abs(best.Y - want)) best = { ...one, box: b, run, read: run.read };
    for (const d of seen.dots) if (d.box === b && Math.abs(d.at - X) <= SAME && (!best || Math.abs(d.Y - want) <= Math.abs(best.Y - want) + 2.5)) best = { Y: d.Y, color: d.color, box: b, dot: d, read: d.read };
    return best;
  }
  // what stands at the mark: { boxes (each with at: where the mark stands across it), list: [{ Y, color, box, words }, …] with
  // the one the mark is on first, y: the height of that one on its axis }; null when nothing stands there
  function atMark() {
    const b = seen.boxes[mark.box], tiny = b && Math.abs(b.x1 - b.x0) * 1e-9;
    if (!b || !b.x || b.xName !== mark.name || mark.x < Math.min(b.x0, b.x1) - tiny || mark.x > Math.max(b.x0, b.x1) + tiny) return null;
    const main = nearestAt(b, xOf(b, mark.x), yOf(b, mark.y));
    if (!main) return null;
    // (axes above or below with the same span: the same value stands at its own place across each, their left ends not always in line)
    const boxes = seen.boxes.filter((o) => o === b || (o.x && o.x0 === b.x0 && o.x1 === b.x1 && o.L < b.R && o.R > b.L)), list = [main];
    // (a dot on its line, or two dots at one place, are written once: with the number the dot stands for if it has one, in the
    // line's colour. Read in different ways — a line to another scale lying on this one — they are two values.)
    const fits = (p, q) => p.read === q.read || (p.dot && typeof p.read === 'number' && q.read === undefined);
    const add = (one) => {
      const twin = list.find((o) => o.box === one.box && Math.abs(o.Y - one.Y) < 2.5 && (o.dot || one.dot) && (fits(o, one) || fits(one, o)));
      if (!twin) { list.push(one); return; }
      if (twin.read === undefined) twin.read = one.read;
      if (twin.dot && one.run) twin.color = one.color;
    };
    for (const o of boxes) {
      o.at = xOf(o, mark.x);
      for (let k = seen.runs.length - 1; k >= 0; k--) {   // (the lines drawn last first: of many, those are kept)
        const run = seen.runs[k]; if (run.box !== o || run === main.run || run.alone) continue;
        const at = over(run, o.at); if (at.length === 1 && !at[0].wide) add({ ...at[0], box: o, run, read: run.read });
      }
      for (const d of seen.dots) if (d.box === o && d !== main.dot && Math.abs(d.at - o.at) <= SAME) add({ Y: d.Y, color: d.color, box: o, dot: d, read: d.read });
    }
    const none = () => '';
    for (const one of list) { const o = one.box, r = one.read; one.words = typeof r === 'function' ? r(valueOf(o, one.Y), o.y || none) : o.y ? o.y(typeof r === 'number' ? r : valueOf(o, one.Y)) : ''; }
    // (two lines that lie on each other there: written once)
    return { boxes, list: list.filter((one, k) => !list.slice(0, k).some((o) => o.box === one.box && o.words === one.words && Math.abs(o.Y - one.Y) < 2.5)), y: valueOf(b, main.Y) };
  }
  function show(g, w, size) {
    const got = atMark(); if (!got) { mark = null; return; }
    mark.y = got.y;   // (the mark follows its line as the picture changes)
    const { boxes, list } = got, b = seen.boxes[mark.box], low = boxes.reduce((p, q) => (q.B > p.B ? q : p)), said = [b.x(mark.x)];
    g.strokeStyle = 'rgba(243, 238, 223, 0.5)'; g.lineWidth = 1;
    if (seen.up) {   // (turned: the line runs across; the place and the values on one plate, at the line or dot)
      g.beginPath(); for (const o of boxes) { g.moveTo(o.T, o.at); g.lineTo(o.B, o.at); } g.stroke();
      for (const o of boxes) {
        const mine = list.filter((one) => one.box === o).slice(0, MOST), told = mine.filter((one) => one.words);
        g.fillStyle = '#f3eedf'; for (const one of mine) { g.beginPath(); g.arc(one.Y, o.at, 3.5, 0, Math.PI * 2); g.fill(); }
        if (told.length) note(g, [...(o === b ? [[said[0]]] : []), ...told.map((one) => (told.length > 1 ? [one.words, one.color] : [one.words]))], told[0].Y, o.at, size, w);
        said.push(...told.map((one) => one.words));
      }
      if (check) canvas.dataset.mark = said.join(' | ');
      return;
    }
    g.beginPath(); for (const o of boxes) { g.moveTo(o.at, o.T); g.lineTo(o.at, o.B); } g.stroke();
    for (const o of boxes) {
      const mine = list.filter((one) => one.box === o).slice(0, MOST).sort((p, q) => p.Y - q.Y), told = mine.filter((one) => one.words);
      g.fillStyle = '#f3eedf'; for (const one of mine) { g.beginPath(); g.arc(o.at, one.Y, 3.5, 0, Math.PI * 2); g.fill(); }
      if (told.length === 1) note(g, told[0].words, o.at, told[0].Y, size, w); else if (told.length) note(g, told.map((one) => [one.words, one.color]), o.at, o.T + size * 1.6, size, w);
      said.push(...told.map((one) => one.words));
    }
    note(g, said[0], low.at, low.B + size * 1.9, size, w);
    if (check) canvas.dataset.mark = said.join(' | ');
  }
  function paint(g, w, h, size) {
    const one = picture(); seen = null;
    if (one) {
      const base = g.getTransform(), font = g.font, noted = g.reading = { boxes: [], runs: [], dots: [] };
      g.save(); one.paint(g, w, h, size); g.restore(); g.reading = null;
      if (check && String(g.getTransform()) !== String(base)) console.warn('a picture left its own save() open', canvas);
      g.setTransform(base); g.font = font; g.textBaseline = 'middle'; g.setLineDash([]); g.globalAlpha = 1;   // (a picture may end with these changed)
      seen = placed(noted, base);
      if (check) {
        g.strokeStyle = g.fillStyle = '#ff3fd0'; g.lineWidth = 1; canvas.dataset.reads = `${seen.boxes.filter((b) => b.x).length}/${seen.runs.length}/${seen.dots.length}`;
        const at = seen.up ? (X, Y) => [Y, X] : (X, Y) => [X, Y];
        for (const b of seen.boxes) if (b.x) g.strokeRect(...at(b.L, b.T), ...at(b.R - b.L, b.B - b.T));
        for (const run of seen.runs) { g.beginPath(); for (const [X, Y] of nodes(run)) { const [x, y] = at(X, Y); g.lineTo(x, y + 3); } g.stroke(); }
        for (const d of seen.dots) { g.beginPath(); g.arc(...at(d.X, d.Y), 6, 0, Math.PI * 2); g.stroke(); }
        delete canvas.dataset.mark;
      }
      if (mark) show(g, w, size);
    }
    canvas.style.cursor = seen && (seen.runs.length || seen.dots.length) ? '' : 'default';   // (nothing to read: not the cross of css/sim.css)
  }
  const kept = keepDrawn(canvas, () => { const one = picture(); return one ? `${one.key()}/${presses}` : ''; }, paint);

  let pressed = null, dragged = false, onMark = false, from = null;   // pressed: which axes the press began in
  const spot = (e) => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return seen && seen.up ? [y, x] : [x, y]; };
  function put(hit) {
    const b = hit.box;
    // (beside a dot: at the nearest dot, so that its value is not written under another place; a line drawn a little past the axes: read at their end)
    let beside = null; for (const d of seen.dots) if (d.box === b && Math.abs(d.at - hit.X) <= BESIDE && (!beside || Math.abs(d.at - hit.X) < Math.abs(beside.at - hit.X))) beside = d;
    const X = beside ? beside.at : Math.max(b.L, Math.min(b.R, hit.X));
    mark = { box: seen.boxes.indexOf(b), name: b.xName, x: b.x0 + (X - b.L) / (b.R - b.L) * (b.x1 - b.x0), y: valueOf(b, hit.Y) }; presses++;
  }
  function down(e) {
    if (!seen) return;
    const [cx, cy] = spot(e), hit = nearest(cx, cy, null, REACH);
    if (!hit) { if (mark) { mark = null; presses++; } return; }
    onMark = !!mark && seen.boxes[mark.box] === hit.box && Math.abs(hit.X - xOf(hit.box, mark.x)) < Math.max(6, (hit.box.R - hit.box.L) * 0.03);
    pressed = seen.boxes.indexOf(hit.box); dragged = false; from = [cx, cy]; put(hit);
    try { canvas.setPointerCapture(e.pointerId); } catch (error) { /* works without capture too */ }
  }
  // (dragging: the mark goes along under the pointer, on the line or dot nearest to it there; where nothing stands under it, to the nearest of all)
  function move(e) {
    const b = pressed !== null && seen && seen.boxes[pressed]; if (!b || !b.x) return;
    const [cx, cy] = spot(e); if (!dragged && Math.hypot(cx - from[0], cy - from[1]) < 3) return;
    const X = Math.max(b.L, Math.min(b.R, cx)), under = nearestAt(b, X, cy), hit = under ? { box: b, X, Y: under.Y } : nearest(cx, cy, b, Infinity);
    dragged = true; if (hit) put(hit);
  }
  function up() { if (pressed !== null && onMark && !dragged) { mark = null; presses++; } pressed = null; }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { pressed = null; });   // (a press the system took away: the mark stays)
  return kept;
}

// A bar chart: the groups stand side by side, each with one bar for every name. The value is written at the end of each bar.
// charts: one chart, or several drawn one above the other to the same scale.
export function createBars(canvas, charts) {
  const list = [].concat(charts);
  function paint(g, w, h, size) {
    let most = 0;
    for (const chart of list) for (const numbers of chart.values) if (numbers) for (const value of numbers) most = Math.max(most, Math.abs(value));
    const range = roomFor(most, list[0].range), each = h / list.length, left = size * 0.9, right = w - 4;
    let nameX = 0;   // the names of the bars, each in its own colour; set closer together when there are too many for the line
    g.textAlign = 'left';
    const written = list[0].names.reduce((sum, name) => sum + g.measureText(name).width, 0), between = Math.min(size * 0.8, Math.max(size * 0.25, (w - written) / Math.max(1, list[0].names.length - 1)));
    list[0].names.forEach((name, i) => { g.fillStyle = list[0].colors[i]; g.fillText(name, nameX, size * 0.75); nameX += g.measureText(name).width + between; });
    list.forEach((chart, n) => {
      const top = each * n + size * 2.6, bottom = each * (n + 1) - size * 1.9;
      const zero = chart.signed ? (top + bottom) / 2 : bottom, reach = (chart.signed ? (bottom - top) / 2 : bottom - top) - size * 1.2;
      g.fillStyle = INK; g.textAlign = 'right'; g.fillText(chart.title, right, each * n + size * 0.75);
      g.strokeStyle = AXIS; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(left, top - size); g.lineTo(left, bottom); g.moveTo(left, zero); g.lineTo(right, zero); g.stroke();
      const room = (right - left) / chart.groups.length, bar = Math.min(size * 2.6, room * 0.8 / chart.names.length);
      chart.groups.forEach((group, k) => {
        const mid = left + room * (k + 0.5), numbers = chart.values[k];
        g.fillStyle = INK; g.textAlign = 'center'; g.fillText(group, mid, each * (n + 1) - size * 0.75);
        if (!numbers) return;
        // the bars stand a little apart, and further where the numbers written over them would run together
        const wide = Math.max(...numbers.map((value) => g.measureText(chart.read(value)).width));
        const step = Math.min(room / numbers.length, Math.max(bar * 1.12, wide + size * 0.35));
        numbers.forEach((value, i) => {
          const x = mid + (i - (numbers.length - 1) / 2) * step, tall = value / range * reach;
          g.fillStyle = chart.colors[i]; g.fillRect(x - bar / 2, Math.min(zero, zero - tall), bar, Math.max(1.5, Math.abs(tall)));
          g.fillStyle = '#f3eedf'; g.fillText(chart.read(value), x, zero - tall + (tall < 0 ? size * 0.8 : -size * 0.7));
        });
      });
    });
  }
  return keepDrawn(canvas, () => list.map((chart) => chart.stamp).join(), paint);
}
