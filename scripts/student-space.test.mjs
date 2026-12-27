import test from 'node:test';
import assert from 'node:assert/strict';
import { readStudy, resolveStudy, storageKey, updateStudy } from '../src/utils/studentSpace.mjs';

const empty = readStudy(null);
const file = { moduleId: 'm', resourceId: 'a' };
const opened = updateStudy(empty, { type: 'open', ...file });
const saved = updateStudy(opened, { type: 'toggle', ...file });

test('separate account keys and recover from invalid stored data', () => {
  assert.notEqual(storageKey('alpha'), storageKey('beta'));
  assert.equal(storageKey(null), null);
  assert.deepEqual(readStudy('{'), empty);
  assert.deepEqual(readStudy('{"saved":[null,{}],"last":42}'), empty);
});

test('resume the opened file after a reload, then follow a different module', () => {
  const restored = readStudy(JSON.stringify(opened));
  assert.deepEqual(updateStudy(restored, { type: 'visit', moduleId: 'm' }).last, file);
  assert.equal(updateStudy(restored, { type: 'visit', moduleId: 'n' }).last.resourceId, undefined);
});

test('favourites are reversible and independent of the last file', () => {
  assert.deepEqual(saved.saved, [file]);
  assert.deepEqual(updateStudy(saved, { type: 'toggle', ...file }), opened);
  assert.equal(empty.saved.length, 0);
  assert.deepEqual(readStudy(JSON.stringify(saved)), saved);
});

test('use current links only and omit removed or reassigned files', () => {
  const catalog = [{ item: { id: 'm' }, path: '/learn/current' }];
  const files = [{ id: 'a', fileUrl: '/new' }];
  const live = resolveStudy(saved, catalog, files, () => true);
  assert.equal(live.last.path, '/learn/current');
  assert.equal(live.saved[0].resource.fileUrl, '/new');
  assert.equal(resolveStudy(saved, catalog, [], () => true).last.resource, null);
  assert.equal(resolveStudy(saved, catalog, files, () => false).saved.length, 0);
  assert.deepEqual(resolveStudy(saved, [], files, () => true), empty);
});
