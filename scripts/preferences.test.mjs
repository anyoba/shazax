import test from 'node:test';
import assert from 'node:assert/strict';
import { applyChanges, validBatch } from '../src/utils/studyChanges.mjs';
import { readCache, reconcile, studyAction } from '../src/utils/studyCache.mjs';

test('study settings survive reload and merge with newer progress', () => {
  const cache = readCache(null);
  const patch = { semesterId: 's1', unfinishedOnly: true, hideResume: false };
  const local = studyAction(cache, { type: 'settings', patch });
  const sent = local.pending.map(op => op.change);
  assert.equal(validBatch(sent), true);
  assert.deepEqual(readCache(JSON.stringify(local)).preferences, patch);
  const remote = applyChanges({ done: ['a'], saved: [{moduleId: 'm', resourceId: 'r'}] }, sent);
  const synced = reconcile(local, remote, local.pending);
  assert.deepEqual(synced.preferences, patch);
  assert.deepEqual(synced.done, ['a']);
  assert.equal(synced.saved.length, 1);
  assert.deepEqual(synced.pending, []);
  const reset = applyChanges(synced, [{ kind: 'preference', key: 'semesterId', value: null }]);
  assert.deepEqual(reset.preferences, { ...patch, semesterId: null });
});

test('reject unknown, malformed and additional preference fields', () => {
  const good = {kind: 'preference', key: 'hideResume', value: true};
  for (const change of [
    { ...good, key: 'role' }, { ...good, userId: 'other' }, { ...good, value: 'true' },
    { ...good, key: 'semesterId', value: '../path' }, { ...good, key: 'unfinishedOnly', value: null },
  ]) assert.equal(validBatch([change]), false);
});
