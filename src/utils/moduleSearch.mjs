function normalize(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function schoolText(school) {
  return normalize([school.name, school.shortName, school.city].join(' '));
}

export function buildCatalog(data) {
  const byId = rows => new Map(rows.map(row => [row.id, row]));
  const schools = byId(data.institutions);
  const programs = byId(data.programs);
  const years = byId(data.programYears);
  const semesters = byId(data.semesters);
  const entries = [];
  for (const item of data.modules) {
    const semester = semesters.get(item.semesterId);
    const year = years.get(semester?.programYearId);
    const program = programs.get(year?.programId);
    const school = schools.get(program?.institutionId);
    if (!year || ![school, program, semester, item].every(row => row?.slug)) continue;
    const path = [school, program, semester, item].map(row => row.slug).join('/');
    const name = normalize(item.name);
    entries.push({
      path: '/learn/' + path, school, program, semester, item, name,
      text: [name, schoolText(school), normalize(semester.name), normalize(program.name)].join(' '),
    });
  }
  return entries;
}

export function searchCatalog(institutions, catalog, search) {
  const query = normalize(search);
  if (!query) return { schools: institutions, results: [] };
  const terms = query.split(/\s+/);
  const matches = text => terms.every(term => text.includes(term));
  const schools = institutions.filter(school => matches(schoolText(school)));
  const results = catalog.filter(entry => matches(entry.text));
  const rank = entry => entry.name === query ? 0 : entry.name.startsWith(query) ? 1 : 2;
  results.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'fr', { numeric: true }));
  return { schools, results };
}
