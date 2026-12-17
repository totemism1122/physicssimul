// Tries out what js/frame/flow.js decides, with a frame played by hand (the same order of events as js/frame/frame.js).
// Run: node tools/check-flow.mjs
import assert from 'node:assert/strict';
import { createJudge } from '../js/frame/flow.js';

const spec = { menus: {
  vars: [{ id: 'scene', kind: 'choice', value: 'a' }, { id: 'size', kind: 'slider', value: 1 }, { id: 'far', kind: 'slider', value: 5, when: (v) => v.scene === 'b' }],
  layers: [{ id: 'arrows', kind: 'toggle', when: (v) => v.scene === 'a' }, { id: 'lines', kind: 'toggle', value: true, when: (v) => v.scene === 'a' }, { id: 'deep', kind: 'toggle', advanced: true }],
} };
function start(advanced = false, forget) {
  const items = Object.values(spec.menus).flat(), seen = [];
  const ctx = { spec, advanced, values: Object.fromEntries(items.map((i) => [i.id, i.kind === 'toggle' ? i.value === true : i.value])) };
  const J = createJudge(ctx, forget); ctx.set = (id, value) => set(id, value); const offered = (i) => (!i.advanced || ctx.advanced) && (!i.when || i.when(ctx.values));
  const putAway = () => { for (const i of items) if (!offered(i) && i.kind === 'toggle' && ctx.values[i.id]) set(i.id, false); };
  const set = (id, value) => { ctx.values[id] = value; putAway(); seen.push([id, J.judge(id)]); };   // (the frame's own listener comes first)
  const restore = () => { for (const id of J.toRestore()) J.quietly(() => set(id, J.left[id])); };
  const mode = (adv) => { ctx.advanced = adv; putAway(); return J.modeChanged(); };
  return { ctx, J, set, restore, mode, seen };
}

let f = start();
f.set('size', 2); f.set('size', 2);
assert.deepEqual(f.seen, [['size', 'user'], ['size', 'same']], 'the same value again does nothing');

f = start(); f.set('arrows', true); f.seen.length = 0; f.set('scene', 'b');
assert.deepEqual([...f.seen].sort(), [['arrows', 'hidden'], ['lines', 'hidden'], ['scene', 'scene']], 'switches put away by the frame are not the user\'s');
assert.equal(f.ctx.values.lines, false); f.set('scene', 'a'); f.restore();
assert.ok(f.ctx.values.arrows && f.ctx.values.lines, 'they come back as they were left');

f = start(); f.set('lines', false); f.set('scene', 'b'); f.set('scene', 'a');
assert.deepEqual(f.J.toRestore(), [], 'a switch the user turned off stays off');

f = start(); f.set('far', 7);
assert.deepEqual(f.seen, [['far', 'hidden']], 'an item of another scene is not acted on');

f = start(); f.J.quietly(() => f.set('size', 3));
assert.deepEqual(f.seen, [['size', 'own']], 'what the simulation sets itself is not acted on');

f = start(false, ['arrows']); f.set('arrows', true); f.set('scene', 'b'); f.set('scene', 'a');
assert.deepEqual(f.J.toRestore(), ['lines'], 'a switch to be forgotten stays off');

f = start(true);
assert.equal(f.mode(true), false, '수업·탐구: the mode has not changed');
f.set('deep', true); assert.equal(f.mode(false), true); assert.equal(f.ctx.values.deep, false);
assert.deepEqual(f.J.toRestore(), []); f.mode(true); assert.deepEqual(f.J.toRestore(), ['deep'], 'an advanced switch comes back with the mode');
f = start(); f.set('arrows', true); f.set('scene', 'b'); f.J.put('arrows', false); f.set('scene', 'a');
assert.deepEqual(f.J.toRestore(), ['lines'], 'a switch the simulation turns off while it is put away stays off');

f = start(); f.seen.length = 0; f.J.put('size', 4); f.J.put('size', 4);
assert.deepEqual(f.seen, [['size', 'own']], 'put: set once, and not taken for the user');
console.log('flow.js: all as expected');
