import { createHash } from 'node:crypto';
import { HttpError, requireAuthenticatedUser, requireRole, sendError, sendJson } from '../server/_lib/auth.js';
import { getAdminDb } from '../server/_lib/firebaseAdmin.js';
import { readJsonBody } from '../server/_lib/request.js';
import { USER_ROLES, ACADEMIC_STATUSES } from '../server/_lib/serverConstants.js';
import { isPublicResource } from '../server/_lib/resourcesValidation.js';
import { isResourceLinkedToModule } from '../src/utils/learnCompatibility.js';
import { parseIssue, validDecision, statuses, dailyLimit, pageSize } from '../src/utils/resourceReports.mjs';

const digest = values => createHash('sha256').update(JSON.stringify(values)).digest('hex');
const queueKey = (status, time, id) => status + ':' + time + ':' + id;
const queue = db => db.collection('resource_reports');

async function submit(db, userId, issue) {
  const { resourceId, moduleId, reason, note } = issue;
  const id = digest([userId, moduleId, resourceId, reason, note]);
  const ref = queue(db).doc(id);
  const limit = db.collection('report_limits').doc(digest([userId]));
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  return db.runTransaction(async tx => {
    const quota = (await tx.get(limit)).data();
    const used = quota?.day === day ? quota.count : 0;
    if (used >= dailyLimit) throw new HttpError(429, 'Limite quotidienne atteinte. Réessaie demain.');
    const previous = (await tx.get(ref)).data();
    if (previous?.status === 'open') return { duplicate: true };
    const module = reason === 'general' ? null : (await tx.get(db.collection('modules').doc(moduleId))).data();
    if (reason !== 'general' && (module?.status !== ACADEMIC_STATUSES.PUBLISHED || module.isDeleted)) {
      throw new HttpError(404, 'Ce module est indisponible.');
    }
    let title = '';
    if (resourceId) {
      const file = (await tx.get(db.collection('resources').doc(resourceId))).data();
      if (!file || !isPublicResource(file) || !isResourceLinkedToModule(file, { ...module, id: moduleId })) {
        throw new HttpError(404, 'Ce fichier n’est plus disponible dans ce module.');
      }
      title = String(file.title || file.fileName || resourceId).slice(0, 240);
    }
    tx.set(ref, {
      ...issue, title, moduleName: String(module?.name || moduleId || 'Shyrmex Learn').slice(0, 160),
      status: 'open', createdAt: now, version: (previous?.version || 0) + 1,
      queueKey: queueKey('open', now, id),
    });
    tx.set(limit, { day, count: used + 1 });
    return { duplicate: false };
  });
}

async function list(db, { status = 'open', cursor } = {}) {
  if (typeof status !== 'string' || !Object.hasOwn(statuses, status) ||
    (cursor !== undefined && (typeof cursor !== 'string' || !cursor.startsWith(status + ':') ||
      !/^[a-z]+:\d{13}:[a-f0-9]{64}$/.test(cursor)))) {
    throw new HttpError(400, 'Filtre invalide.');
  }
  let query = queue(db).where('queueKey', '>=', status + ':')
    .where('queueKey', '<', status + ':~').orderBy('queueKey', 'desc');
  if (cursor) query = query.startAfter(cursor);
  const { docs } = await query.limit(pageSize + 1).get();
  const rows = docs.slice(0, pageSize).map(doc => ({ ...doc.data(), id: doc.id }));
  return { rows, next: docs.length > pageSize ? rows.at(-1).queueKey : null };
}

async function decide(db, { id, status, version }) {
  const ref = queue(db).doc(id);
  await db.runTransaction(async tx => {
    const current = (await tx.get(ref)).data();
    if (!current || current.version !== version) {
      throw new HttpError(409, 'Signalement déjà modifié. Actualise la liste.');
    }
    const time = Date.now();
    tx.update(ref, { status, version: version + 1, updatedAt: time, queueKey: queueKey(status, time, id) });
  });
  return { success: true };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Allow', 'GET, POST, PATCH');
  try {
    if (!['GET', 'POST', 'PATCH'].includes(req.method)) throw new HttpError(405, 'Méthode invalide.');
    if (!/^Bearer \S+$/i.test(req.headers.authorization || '')) throw new HttpError(401, 'Connexion requise.');
    if (req.method !== 'GET' && !/^application\/json\b/i.test(req.headers['content-type'] || '')) {
      throw new HttpError(415, 'Format invalide.');
    }
    if (req.method === 'POST') {
      const { userId } = await requireAuthenticatedUser(req);
      const issue = parseIssue(await readJsonBody(req));
      if (!issue) throw new HttpError(400, 'Vérifie le motif et les détails.');
      return sendJson(res, 200, await submit(getAdminDb(), userId, issue));
    }
    await requireRole(req, [USER_ROLES.OWNER, USER_ROLES.ADMIN]);
    if (req.method === 'GET') return sendJson(res, 200, await list(getAdminDb(), req.query));
    const input = await readJsonBody(req);
    if (!validDecision(input)) throw new HttpError(400, 'Décision invalide.');
    return sendJson(res, 200, await decide(getAdminDb(), input));
  } catch (error) {
    return sendError(res, error);
  }
}
