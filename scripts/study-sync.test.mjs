import assert from 'node:assert/strict';
import test from 'node:test';
import { applyChanges, validBatch } from '../src/utils/studyChanges.mjs';
import { enqueue, readCache, reconcile, studyAction } from '../src/utils/studyCache.mjs';

const course = { kind: 'done', resourceId: 'a', active: true };
const saved = { kind: 'saved', resourceId: 'b', moduleId: 'm', active: true };
const empty = readCache(null);

test('a stale laptop can add a favourite without clearing phone progress', () => {
  const phone = enqueue(empty, [course]);
  const laptop = enqueue(empty, [saved]);
  let remote = applyChanges(null, phone.pending.map(op => op.change));
  remote = applyChanges(remote, laptop.pending.map(op => op.change));
  const refreshed = reconcile(phone, remote, phone.pending);
  assert.deepEqual(refreshed.done, ['a']);
  assert.deepEqual(refreshed.saved, [{ moduleId: 'm', resourceId: 'b' }]);
  assert.deepEqual(refreshed.pending, []);
  assert.deepEqual(applyChanges(remote, [saved]), remote);
});

test('offline removal survives reload and a late response', () => {
  const before = enqueue(empty, [saved, course]);
  const newer = studyAction(before, { type: 'done', resourceId: 'a' });
  const reloaded = readCache(JSON.stringify(newer));
  const next = reconcile(reloaded, applyChanges(null, [saved, course]), before.pending);
  assert.equal(next.pending.length, 1);
  assert.equal(next.pending[0].change.active, false);
  assert.deepEqual(next.done, []);
  assert.equal(next.saved.length, 1);
  assert.deepEqual(studyAction(next, { type: 'toggle', resourceId: 'b', moduleId: 'm' }).saved, []);
});

test('existing favourites migrate once in order, resume stays local', () => {
  const old = { saved: ['z','a'].map(resourceId => ({ moduleId: 'm', resourceId })), last: { moduleId: 'x' } };
  const cache = readCache(JSON.stringify(old));
  assert.equal(cache.pending.length, 2);
  const remote = applyChanges(null, cache.pending.map(op => op.change));
  assert.deepEqual(remote.saved, old.saved);
  assert.equal(remote.last, undefined);
  const after = readCache(JSON.stringify(reconcile(cache, remote, cache.pending)));
  assert.deepEqual(after.pending, []);
  assert.deepEqual(after.last, old.last);
});

test('only bounded lists of explicit changes are accepted', () => {
  assert.equal(validBatch([course, saved]), true);
  for (const input of [null, [], [null], [course, {}], Array(61).fill(course),
    [{ ...course, userId: 'other' }], [{ ...saved, moduleId: '/' }],
    [{ ...course, active: 'true' }], [{ ...saved, resourceId: 'z'.repeat(181) }]]) {
    assert.equal(validBatch(input), false);
  }
});
