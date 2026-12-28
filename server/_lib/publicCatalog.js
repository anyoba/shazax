// Only published catalog responses may opt into shared caching.
export function cachePublicCatalog(res) {
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=120');
}

const scopeFields = ['institutionId', 'programId', 'programYearId', 'semesterId', 'module'];
function scope(data) {
  return Object.fromEntries(scopeFields.filter(key => typeof data?.[key] === 'string')
    .map(key => [key, data[key]]));
}

export function learnResource(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    fileName: row.fileName,
    fileUrl: row.fileUrl,
    moduleId: row.moduleId,
    moduleIds: row.moduleIds,
    ...scope(row),
    academic: scope(row.academic),
    legacy: scope(row.legacy),
  };
}
