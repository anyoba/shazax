// Only resource/module IDs cross the network. The resume target stays on this device.
export function validId(id) {
  return typeof id === 'string' && id.length <= 180 && /^[^/\s\x00-\x1f]+$/u.test(id);
}

export function validBatch(changes) {
  return Array.isArray(changes) && changes.length > 0 && changes.length <= 60 &&
    changes.every(c => validId(c?.resourceId) && typeof c.active === 'boolean' &&
      (c.kind === 'done' || (c.kind === 'saved' && validId(c.moduleId))) &&
      Object.keys(c).every(key => ['kind', 'active', 'resourceId', 'moduleId'].includes(key)) &&
      (c.kind !== 'done' || !('moduleId' in c)));
}

export function applyChanges(data, changes) {
  const done = new Set(data?.done || []);
  const saved = new Map([...(data?.saved || [])].reverse().map(item => [item.resourceId, item]));
  for (const { kind, active, resourceId, moduleId } of changes) {
    if (kind === 'done') {
      if (active) done.add(resourceId);
      else done.delete(resourceId);
    } else if (!active) {
      saved.delete(resourceId);
    } else if (saved.get(resourceId)?.moduleId !== moduleId) {
      saved.delete(resourceId);
      saved.set(resourceId, { moduleId, resourceId });
    }
  }
  return { done: [...done], saved: [...saved.values()].reverse() };
}
