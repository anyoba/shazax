export const reasons = {
  general: 'Problème sur Learn',
  broken: 'Lien ou PDF inaccessible',
  content: 'Erreur dans le document ou le corrigé',
  category: 'Mauvais module ou classement',
  missing: 'Document manquant',
};

export const statuses = { open: 'À traiter', resolved: 'Résolus', dismissed: 'Classés sans suite' };
export const noteLimit = 500;
export const dailyLimit = 10;
export const pageSize = 15;

function validId(value) {
  return typeof value === 'string' && value.length <= 180 &&
    /^[^/\s\x00-\x1f]+$/u.test(value) && !['.', '..'].includes(value) && !/^__.*__$/.test(value);
}

export function parseIssue(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  if (Object.keys(input).some(key => !['moduleId', 'resourceId', 'reason', 'note'].includes(key))) return null;
  const { moduleId, resourceId, reason, note } = input;
  if (typeof reason !== 'string' || !Object.hasOwn(reasons, reason)) return null;
  if (reason === 'general') {
    if (moduleId !== null || resourceId !== null) return null;
  } else if (!validId(moduleId) || (reason === 'missing' ? resourceId !== null : !validId(resourceId))) return null;
  if (typeof note !== 'string' || note.length > noteLimit || (!note.trim() && reason !== 'broken')) return null;
  return { moduleId, resourceId, reason, note: note.trim() };
}

export function validDecision(input) {
  return !!input && typeof input.id === 'string' && /^[a-f0-9]{64}$/.test(input.id) &&
    typeof input.status === 'string' && Object.hasOwn(statuses, input.status) &&
    Number.isSafeInteger(input.version) && input.version > 0 && Object.keys(input).length === 3;
}
