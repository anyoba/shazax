import { Filter } from 'firebase-admin/firestore';

async function count(query) {
  return (await query.count().get()).data().count;
}

// This view needs totals, never individual user, role or contact records.
export async function readOverview(db) {
  const resources = db.collection('resources');
  const trash = Filter.or(Filter.where('status', '==', 'archived'), Filter.where('isDeleted', '==', true));
  const excluded = Filter.or(trash, Filter.where('status', '==', 'draft'), Filter.where('visibility', '==', 'private'));
  const attempts = db.collection('concours_attempts');
  const [
    totalUsers, totalInstitutions, publishedInstitutions, totalPrograms, totalModules,
    totalResources, hidden, trashedResources, totalConcours, totalQuestions, totalAttempts, finished,
  ] = await Promise.all([
    count(db.collection('users')),
    count(db.collection('institutions')),
    count(db.collection('institutions').where('status', '==', 'published')),
    count(db.collection('programs')),
    count(db.collection('modules')),
    count(resources),
    count(resources.where(excluded)),
    count(resources.where(trash)),
    count(db.collection('concours')),
    count(db.collection('concours_questions')),
    count(attempts),
    attempts.where('status', 'in', ['COMPLETED', 'EXPIRED']).select('percentage').get(),
  ]);
  const sum = finished.docs.reduce((n, doc) => n + Number(doc.data().percentage || 0), 0);
  return {
    totalUsers, totalInstitutions, publishedInstitutions, totalPrograms, totalModules,
    publishedResources: Math.max(0, totalResources - hidden), trashedResources,
    totalConcours, totalQuestions, totalAttempts, averageScore: finished.size ? Math.round(sum / finished.size) : 0,
  };
}
