import assert from 'node:assert/strict';
import { buildCatalog, searchCatalog } from '../src/utils/moduleSearch.mjs';

const institutions = [{ id: 'i', name: 'FST', city: 'Settat', slug: 'fst-settat' }];
const catalog = buildCatalog({
  institutions,
  programs: [{ id: 'p', institutionId: 'i', name: 'Mathématiques', slug: 'maths' }],
  programYears: [{ id: 'y', programId: 'p' }],
  semesters: [{ id: 's', programYearId: 'y', slug: 's1', name: 'S1' }],
  modules: [
    { semesterId: 's', name: 'Algèbre 10', slug: 'algebre-10' },
    { semesterId: 's', name: 'Algébre 1', slug: 'algebre-1' },
    { semesterId: 's', name: 'Analyse', slug: 'analyse' },
    { semesterId: 'missing', name: 'Orphan', slug: 'orphan' },
    { semesterId: 's', name: 'No slug' },
  ],
});
const find = text => searchCatalog(institutions, catalog, text);
assert.equal(catalog.length, 3);
assert.deepEqual(find('  '), { schools: institutions, results: [] });
assert.deepEqual(find('SETTAT').schools, institutions);
assert.equal(find('FST s1').results.length, 3);
assert.equal(find('mathematiques').results.length, 3);
assert.equal(find('algèbre').results.length, 2);
assert.equal(find('  ALGEBRE   1 ').results[0].path, '/learn/fst-settat/maths/s1/algebre-1');
assert.equal(find('S1 settat analyse').results.length, 1);
assert.deepEqual(find('absent'), { schools: [], results: [] });
