import test from 'node:test';
import assert from 'node:assert/strict';
import { parseIssue, validDecision } from '../src/utils/resourceReports.mjs';

const base = { moduleId: 'algebra', resourceId: 'td1', note: '', reason: 'broken' };

test('file reports validate reason, details and targets', () => {
  assert.deepEqual(parseIssue(base), base);
  for (const reason of ['content', 'category']) {
    assert.equal(parseIssue({ ...base, reason, note: ' ' }), null);
    assert.equal(parseIssue({ ...base, reason, note: ' page 4 ' }).note, 'page 4');
  }
  for (const change of [{ resourceId: null }, { moduleId: '../x' }, { resourceId: 'x/y' },
    { reason: 'constructor' }, { status: 'resolved' }, { userId: 'u' }, { note: 'x'.repeat(501) }]) {
    assert.equal(parseIssue({ ...base, ...change }), null);
  }
});

test('missing documents need a description and no existing file', () => {
  const issue = { ...base, reason: 'missing', note: 'TD 2' };
  assert.equal(parseIssue(issue), null);
  assert.equal(parseIssue({ ...issue, resourceId: null, note: '' }), null);
  assert.equal(parseIssue({ ...issue, resourceId: null }).note, 'TD 2');
});

test('review decisions require a known status and positive version', () => {
  const decision = { id: 'b'.repeat(64), status: 'resolved', version: 1 };
  for (const status of ['open', 'resolved', 'dismissed']) assert.ok(validDecision({ ...decision, status }));
  for (const change of [{ version: 0 }, { version: '1' }, { id: 'bogus' }, { status: 'constructor' }, { note: 'x' }]) {
    assert.equal(validDecision({ ...decision, ...change }), false);
  }
});

test('general Learn reports require details and no resource or module', () => {
  const issue = { moduleId: null, resourceId: null, reason: 'general', note: ' Navigation ' };
  assert.equal(parseIssue(issue).note, 'Navigation');
  for (const change of [{ note: ' ' }, { resourceId: 'file' }, { moduleId: 'm' }, { reason: 'broken' }, { reason: 'missing' }]) {
    assert.equal(parseIssue({ ...issue, ...change }), null);
  }
});
