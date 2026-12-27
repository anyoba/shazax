import { readStudy, updateStudy } from './studentSpace.mjs';
import { applyChanges, validBatch, validId } from './studyChanges.mjs';

export function readCache(raw) {
  const state = readStudy(raw);
  let data;
  try { data = JSON.parse(raw); } catch { data = null; }
  const done = Array.isArray(data?.done) ? data.done.filter(validId) : [];
  const pending = Array.isArray(data?.pending)
    ? data.pending.filter(op => typeof op?.id === 'string' && validBatch([op.change]))
    : state.saved.filter(ref => validId(ref.resourceId) && validId(ref.moduleId)).reverse()
      .map(({ resourceId, moduleId }) => ({
        id: 'initial:' + resourceId, change: { kind: 'saved', resourceId, moduleId, active: true },
      }));
  return { ...state, done, pending, preferences: data?.preferences || {} };
}

export function enqueue(state, changes, id = () => crypto.randomUUID()) {
  const pending = [...state.pending];
  for (const change of changes) {
    if (!validBatch([change])) throw new Error('Invalid resource ID');
    pending.push({ id: id(), change });
  }
  return { ...state, ...applyChanges(state, changes), pending };
}

export function studyAction(state, action) {
  if (action.type === 'settings') {
    return enqueue(state, Object.entries(action.patch).map(([key, value]) => ({ kind: 'preference', key, value })));
  }
  const { resourceId, moduleId } = action;
  if (action.type === 'done') {
    return enqueue(state, [{ kind: 'done', resourceId, active: !state.done.includes(resourceId) }]);
  }
  if (action.type === 'toggle') {
    const active = !state.saved.some(ref => ref.resourceId === resourceId);
    return enqueue(state, [{ kind: 'saved', resourceId, moduleId, active }]);
  }
  return updateStudy(state, action);
}

// A click made while a request is in flight must survive its response.
export function reconcile(latest, remote, sent) {
  if (!Array.isArray(remote?.saved) || !Array.isArray(remote?.done)) throw new Error('Invalid response');
  const acknowledged = new Set(sent.map(op => op.id));
  const pending = latest.pending.filter(op => !acknowledged.has(op.id));
  return { ...latest, ...applyChanges(remote, pending.map(op => op.change)), pending };
}
