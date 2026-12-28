import { getAuthHeaders, parseApiResponse } from './apiClient.js';

export async function reportsRequest(getToken, { method = 'GET', body, status, cursor, signal } = {}) {
  const query = new URLSearchParams();
  if (status) query.set('status', status);
  if (cursor) query.set('cursor', cursor);
  const response = await fetch('/api/reports' + (status ? '?' + query : ''), {
    method, signal, cache: 'no-store', credentials: 'omit',
    headers: { ...await getAuthHeaders(getToken), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return parseApiResponse(response);
}

export function reportMessage(error) {
  if (error.status === 401) return 'Reconnecte-toi pour continuer.';
  if (error.status === 403) return 'Accès refusé.';
  if (error.status === 409) return 'Ce signalement a changé. Actualise la liste.';
  if (error.status === 404) return 'Ressource indisponible. Recharge la page.';
  if (error.status === 429 && error.code !== 'FIRESTORE_QUOTA_EXCEEDED') return 'Limite atteinte. Réessaie plus tard.';
  return 'Service indisponible. Réessaie dans quelques instants.';
}
