import assert from 'node:assert/strict';
import test from 'node:test';
import { readOverview } from '../server/_lib/readOverview.js';
import { cachePublicCatalog, learnResource } from '../server/_lib/publicCatalog.js';
import { isPublicResource } from '../server/_lib/resourcesValidation.js';
import { sendError } from '../server/_lib/auth.js';

test('admin totals use count queries and only read finished scores', async () => {
  const counts = [];
  const reads = [];
  const db = { collection(name) {
    return {
      where(...args) { return { ...this, criteria: args }; },
      select(field) { return { ...this, field }; },
      count() { return { get: async () => {
        counts.push(name);
        return {data: () => ({count: this.criteria ? 2 : 9})};
      }}; },
      async get() {
        reads.push([name, this.field, this.criteria]);
        return {size:2, docs:[60, 90].map(percentage => ({ data: () => ({ percentage }) }))};
      },
    };
  }};
  const stats = await readOverview(db);
  assert.equal(stats.totalUsers, 9);
  assert.equal(stats.publishedResources, 7);
  assert.equal(stats.trashedResources, 2);
  assert.equal(stats.averageScore, 75);
  assert.equal(counts.length, 11);
  assert.deepEqual(reads, [['concours_attempts','percentage',['status','in',['COMPLETED','EXPIRED']]]]);
});

test('student catalog excludes unpublished rows and projects only student fields', () => {
  const base = { id:'a', title:'Algebra', fileUrl:'https://example.org/a', category:'td',
    createdBy:'private', academic:{institutionId:'i', email:'private'}, moduleIds:['m'] };
  const rows = [{}, {visibility:'private'}, {status:'draft'}, {status:'archived'}, {isDeleted:true}]
    .map(attrs => ({...base, ...attrs})).filter(isPublicResource).map(learnResource);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].academic.institutionId, 'i');
  assert.deepEqual(rows[0].moduleIds, ['m']);
  assert.ok(!JSON.stringify(rows).includes('private'));
  const headers = {};
  cachePublicCatalog({setHeader: (name, value) => {headers[name]=value;}});
  assert.match(headers['Cache-Control'], /s-maxage=120/);
});

test('quota failures produce retryable errors without exposing internal details', () => {
  const res = { status(value) {this.value = value;return this;}, json(body) {this.body=body;} };
  sendError(res, { code:8, message:'internal details' });
  assert.equal(res.value, 503);
  assert.equal(res.body.code, 'FIRESTORE_QUOTA_EXCEEDED');
  assert.equal(res.body.retryable, true);
  assert.ok(!res.body.error.includes('internal details'));
});
