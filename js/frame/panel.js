// A control panel for one item of a detailed menu: a slider, a choice, a graph, a record table or a short note.
// Every panel can be pinned (kept on screen); sliders and choices can also be locked (value held).
import { createGraph, createBars, createPicture } from './graph.js';

// (1e-9: a value such as 0.0735 is kept a little below itself, and would be rounded down where the scene's writing rounds it up)
// (a slider may write its value itself: show(value), e.g. a slider moved on a scale of powers of ten — M-06)
const text = (item, value, digits) => (item.show ? item.show(value) : (digits ? (value + Math.sign(value) * 1e-9).toFixed(digits) : String(value)) + (item.unit || ''));
// The name of an item: a text, or label(values, advanced) for one that depends on the arrangement
// (one switch that is "put the hot plate" or "put the cold plate" by the plate in use).
export const labelOf = (item, ctx) => (typeof item.label === 'function' ? item.label(ctx.values, ctx.advanced) : item.label);

// ctx: the frame's shared state (values, locked, advanced, set, traces, tables).  on: { pin(), close() }.
export function buildPanel(item, ctx, on) {
  const el = document.createElement('section');
  el.className = `panel panel-${item.kind}${(item.plots && item.plots.length > 1) || Array.isArray(item.bars) || item.tall ? ' stacked' : ''}${item.wide ? ' wide' : ''}`;
  const canLock = item.kind === 'slider' || item.kind === 'choice';
  el.innerHTML = `
    <header><h3>${labelOf(item, ctx)}</h3>${item.kind === 'slider' ? '<output></output>' : ''}</header>
    <div class="panel-body"></div>
    <footer class="chips">
      ${canLock ? '<button class="chip lock" type="button" aria-pressed="false">잠금</button>' : ''}
      ${item.kind === 'table' ? '<button class="chip wipe" type="button">지우기</button>' : ''}
      <button class="chip pin" type="button" aria-pressed="false">고정</button>
      <button class="chip close" type="button">닫기</button>
    </footer>`;
  const body = el.querySelector('.panel-body'), lock = el.querySelector('.lock'), pin = el.querySelector('.pin');
  let refresh = () => {}, stop = () => {};

  if (item.kind === 'slider') {
    const out = el.querySelector('output');
    const now = (one) => (typeof one === 'function' ? one(ctx.values, ctx.advanced) : one);   // min, max, step and digits may be (values, advanced) => number
    body.innerHTML = `<input type="range" min="${now(item.min)}" max="${now(item.max)}" step="${now(item.step)}" aria-label="${labelOf(item, ctx).replace(/<[^>]+>/g, '')}">`;
    const input = body.firstChild;
    refresh = () => {
      const min = now(item.min), max = now(item.max);
      input.min = min; input.max = max; input.step = now(item.step);
      input.value = ctx.values[item.id]; input.disabled = ctx.locked.has(item.id);
      input.style.setProperty('--p', (ctx.values[item.id] - min) / (max - min));
      out.textContent = text(item, ctx.values[item.id], now(item.digits));
    };
    input.addEventListener('input', () => { ctx.set(item.id, Number(input.value)); refresh(); });
  } else if (item.kind === 'choice') {
    body.classList.add('chips');
    refresh = () => {
      body.innerHTML = item.options.filter((option) => !option.advanced || ctx.advanced).map((option) => `
        <button class="chip option" type="button" data-id="${option.id}" aria-pressed="${ctx.values[item.id] === option.id}"
          ${ctx.locked.has(item.id) ? 'disabled' : ''}>${option.label}</button>`).join('');
    };
    body.addEventListener('click', (e) => {
      const option = e.target.closest('.option');
      // (the one already chosen does nothing; again: true on an item whose choice sets the scene up anew when pressed again)
      if (!option || option.disabled || (option.dataset.id === ctx.values[item.id] && !item.again)) return;
      ctx.set(item.id, option.dataset.id); refresh();
    });
  } else if (item.kind === 'graph') {
    body.innerHTML = '<canvas></canvas>';
    // (a graph item may name a picture that the simulation draws itself: picture: an id in ctx.pictures; tall: true gives it the height of two plots)
    stop = (item.bars ? createBars(body.firstChild, [].concat(item.bars).map((id) => ctx.charts[id])) : item.picture ? createPicture(body.firstChild, () => ctx.pictures[item.picture]) : createGraph(body.firstChild, item, ctx.traces)).stop;
  } else if (item.kind === 'table') {
    // rows are added by the simulation (ctx.tables[id].rows); a cell that differs from the row above is marked
    const table = ctx.tables[item.id];
    let newest = null;   // the last row shown: when another comes, the rows slide to the bottom so that it is in sight (also when the card opens)
    refresh = () => {
      const columns = item.columns.map((column, i) => [column, i]).filter(([column]) => !column.advanced || ctx.advanced);
      body.innerHTML = table.rows.length ? `<table><thead><tr>${columns.map(([column]) => `<th>${column.label}<small>${column.unit || ''}</small></th>`).join('')}</tr></thead><tbody>${
        table.rows.map((row, r) => `<tr>${columns.map(([column, i]) =>
          `<td${r && !column.result && table.rows[r - 1][i] !== row[i] ? ' class="changed"' : ''}>${row[i]}</td>`).join('')}</tr>`).join('')}</tbody></table>`
        : `<p>${item.text || ''}</p>`;
      const last = table.rows.at(-1) || null;
      if (last && last !== newest) requestAnimationFrame(() => { body.scrollTop = body.scrollHeight; });   // (then 'scroll' asks more())
      newest = last;
    };
    el.querySelector('.wipe').addEventListener('click', () => { table.clear(); ctx.emit('wipe', item.id); });   // ('wipe': for a simulation that keeps more than the rows)
  } else {
    body.innerHTML = `<p>${item.text || ''}</p>`;
  }

  if (lock) lock.addEventListener('click', () => {
    const locked = !ctx.locked.has(item.id);
    if (locked) ctx.locked.add(item.id); else ctx.locked.delete(item.id);
    lock.setAttribute('aria-pressed', locked);
    refresh();
  });
  pin.addEventListener('click', on.pin);
  el.querySelector('.close').addEventListener('click', on.close);
  if (lock) lock.setAttribute('aria-pressed', ctx.locked.has(item.id));
  if (typeof item.label === 'function') {   // the name is kept in step with the arrangement as well
    const heading = el.querySelector('h3'), values = refresh;
    refresh = () => { const name = labelOf(item, ctx); if (heading.innerHTML !== name) heading.innerHTML = name; values(); };
  }
  refresh();
  // A card higher than its room keeps its name and buttons and slides its writing between them (css/sim.css). While there is
  // more below, the last line fades (class "more"). Asked by the frame's place() and whenever the writing is slid.
  const more = () => {
    const hidden = body.scrollHeight - body.clientHeight;
    el.style.setProperty('--own', `${el.offsetHeight + hidden - 1}px`);   // (- 1: these are whole pixels, the card may be a little less)
    el.classList.toggle('more', hidden - body.scrollTop > 2);
  };
  body.addEventListener('scroll', more, { passive: true });

  return { el, item, refresh, stop, more, setPinned(pinned) { pin.setAttribute('aria-pressed', pinned); el.classList.toggle('pinned', pinned); } };
}
