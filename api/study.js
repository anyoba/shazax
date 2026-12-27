import { requireAuthenticatedUser, sendError, sendJson, HttpError } from '../server/_lib/auth.js';
import { getAdminDb } from '../server/_lib/firebaseAdmin.js';
import { readJsonBody } from '../server/_lib/request.js';
import { applyChanges, validBatch } from '../src/utils/studyChanges.mjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    if (!['GET', 'POST'].includes(req.method)) {
      res.setHeader('Allow', 'GET, POST');
      throw new HttpError(405, 'Method not allowed');
    }
    if (!/^Bearer \S+$/i.test(req.headers.authorization || '')) {
      throw new HttpError(401, 'Authentication required');
    }
    const { userId } = await requireAuthenticatedUser(req);
    // Prevent a stale tab flushing another account's pending changes after sign-in.
    if (req.headers['x-study-account'] !== userId) throw new HttpError(403, 'Account changed');
    const db = getAdminDb();
    const ref = db.collection('student_study').doc(userId);
    if (req.method === 'GET') {
      const snapshot = await ref.get();
      return sendJson(res, 200, applyChanges(snapshot.data(), []));
    }

    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) {
      throw new HttpError(415, 'JSON required');
    }
    const changes = await readJsonBody(req);
    if (!validBatch(changes)) throw new HttpError(400, 'Invalid study changes');
    const result = await db.runTransaction(async tx => {
      const snapshot = await tx.get(ref);
      const next = applyChanges(snapshot.data(), changes);
      if (Buffer.byteLength(JSON.stringify(next)) > 400000) {
        throw new HttpError(413, 'Study storage limit reached');
      }
      tx.set(ref, next);
      return next;
    });
    return sendJson(res, 200, result);
  } catch (error) {
    return sendError(res, error);
  }
}
