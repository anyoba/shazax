// Persist identifiers only. Display names and links always come from the live catalog.
export function storageKey(userId) {
  return userId ? 'shyrmex:study:v1:' + userId : null;
}

export function readStudy(raw) {
  const valid = item => typeof item?.moduleId === 'string' && item.moduleId.length > 0;
  try {
    const data = JSON.parse(raw || '{}');
    return {
      last: valid(data?.last) ? data.last : null,
      saved: Array.isArray(data?.saved)
        ? data.saved.filter(item => valid(item) && typeof item.resourceId === 'string')
        : [],
    };
  } catch {
    return { last: null, saved: [] };
  }
}

export function updateStudy(state, action) {
  const { moduleId, resourceId } = action;
  if (action.type === 'visit' && state.last?.moduleId === moduleId) return state;
  if (action.type === 'toggle') {
    const saved = state.saved.filter(entry => entry.resourceId !== resourceId);
    if (saved.length === state.saved.length) saved.unshift({ moduleId, resourceId });
    return { ...state, saved };
  }
  return { ...state, last: { moduleId, resourceId } };
}

export function resolveStudy(state, catalog, resources, linked) {
  const modules = new Map(catalog.map(entry => [entry.item.id, entry]));
  const files = new Map(resources.map(file => [file.id, file]));
  function resolve(ref) {
    const entry = modules.get(ref?.moduleId);
    if (!entry) return null;
    const resource = files.get(ref.resourceId);
    const { school: institution, program, semester, item } = entry;
    const visible = resource && linked(resource, item, { institution, program, semester });
    return { ...entry, resource: visible ? resource : null };
  }
  return {
    last: resolve(state.last),
    saved: state.saved.map(resolve).filter(entry => entry?.resource),
  };
}
