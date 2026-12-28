import { updatePageMetadata } from './pageMetadata.js';
import { Suspense, lazy, useEffect, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react'
import { useAuth, useUser } from '@clerk/clerk-react';
import { createResource, deleteResource, updateResource } from './services/resourcesApi';
import { syncCurrentUser } from './services/userApi.js';

import HomePage from './pages/HomePage';

import Layout from './components/Layout';
import PrivacyChoices from './components/PrivacyChoices';
import { useAnalyticsChoice } from './privacyConsent';
import ProtectedRoute from './components/ProtectedRoute';
import RoleProtectedRoute from './components/RoleProtectedRoute';
import { USER_ROLES } from './constants/roles';

const LearnRoute = lazy(() => import('./LearnRoute'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));

const ConcoursLayout = lazy(() => import('./layouts/ConcoursLayout.jsx'));
const ConcoursDashboardPage = lazy(() => import('./pages/concours/ConcoursDashboardPage.jsx'));
const ContestsPage = lazy(() => import('./pages/concours/ContestsPage.jsx'));
const TrainingSetupPage = lazy(() => import('./pages/concours/TrainingSetupPage.jsx'));
const QuizSessionPage = lazy(() => import('./pages/concours/QuizSessionPage.jsx'));
const QuizResultsPage = lazy(() => import('./pages/concours/QuizResultsPage.jsx'));
const ProgressPage = lazy(() => import('./pages/concours/ProgressPage.jsx'));
const RankingPage = lazy(() => import('./pages/concours/RankingPage.jsx'));
const FavoritesPage = lazy(() => import('./pages/concours/FavoritesPage.jsx'));
const MistakesPage = lazy(() => import('./pages/concours/MistakesPage.jsx'));
const ConcoursProfilePage = lazy(() => import('./pages/concours/ConcoursProfilePage.jsx'));
const ActivationPage = lazy(() => import('./pages/concours/ActivationPage.jsx'));
const SettingsPage = lazy(() => import('./pages/concours/SettingsPage.jsx'));
const ConcoursAdminPage = lazy(() => import('./pages/admin/concours/ConcoursAdminPage.jsx'));

function LoadingRoute() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-slate-700">
      <div className="rounded-3xl border border-slate-200 bg-white px-6 py-4 text-sm font-bold shadow-soft">
        Chargement...
      </div>
    </div>
  );
}

function concoursRoute(page) {
  return (
    <ProtectedRoute
      element={
        <>
          <ConcoursLayout>
            {page}
          </ConcoursLayout>
        </>
      }
    />
  );
}

function AnalyticsTracker() {
  const location = useLocation();
  const choice = useAnalyticsChoice();

  useEffect(() => {
    if (location.pathname.startsWith('/concours') || location.pathname.startsWith('/admin/concours')) {
      return;
    }

    if (choice !== 'accepted') return;
    import('./analytics').then(({ trackPageVisit }) => trackPageVisit(`${location.pathname}${location.search}`)).catch((error) => {
      console.error('Failed to track analytics visit', error);
    });
  }, [location.pathname, location.search, choice]);

  return null;
}

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { updatePageMetadata(pathname); }, [pathname]);
  const choice = useAnalyticsChoice();
  return (
    <>
      <AnalyticsTracker />
      <UserSync />
      {choice === 'accepted' && <Analytics />}
      <PrivacyChoices />
      <Layout>
        <Suspense fallback={<LoadingRoute />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/learn" element={<LearnRoute />} />
            <Route path="/learn/:institutionSlug" element={<LearnRoute />} />
            <Route path="/learn/:institutionSlug/:programSlug" element={<LearnRoute />} />
            <Route path="/learn/:institutionSlug/:programSlug/:semesterSlug" element={<LearnRoute />} />
            <Route path="/learn/:institutionSlug/:programSlug/:semesterSlug/:moduleSlug" element={<LearnRoute />} />
            <Route path="/concours" element={concoursRoute(<ConcoursDashboardPage />)} />
            <Route path="/concours/concours" element={concoursRoute(<ContestsPage />)} />
            <Route path="/concours/concours/:contestSlug" element={concoursRoute(<ContestsPage />)} />
            <Route path="/concours/training" element={concoursRoute(<TrainingSetupPage />)} />
            <Route path="/concours/session/:sessionId" element={<ProtectedRoute element={<QuizSessionPage />} />} />
            <Route path="/concours/:contestSlug/exam/:attemptId" element={<ProtectedRoute element={<QuizSessionPage />} />} />
            <Route path="/concours/results/:sessionId" element={concoursRoute(<QuizResultsPage />)} />
            <Route path="/concours/:contestSlug/results/:attemptId" element={concoursRoute(<QuizResultsPage />)} />
            <Route path="/concours/progress" element={concoursRoute(<ProgressPage />)} />
            <Route path="/concours/ranking" element={concoursRoute(<RankingPage />)} />
            <Route path="/concours/favorites" element={concoursRoute(<FavoritesPage />)} />
            <Route path="/concours/mistakes" element={concoursRoute(<MistakesPage />)} />
            <Route path="/concours/profile" element={concoursRoute(<ConcoursProfilePage />)} />
            <Route path="/concours/activation" element={concoursRoute(<ActivationPage />)} />
            <Route path="/concours/settings" element={concoursRoute(<SettingsPage />)} />
            <Route path="/concours/:contestSlug" element={concoursRoute(<ContestsPage />)} />
            <Route
              path="/admin/concours/*"
              element={
                <RoleProtectedRoute allowedRoles={[USER_ROLES.ADMIN, USER_ROLES.OWNER]}>
                  <ConcoursAdminPage />
                </RoleProtectedRoute>
              }
            />
            <Route path="/admin" element={<AdminRoute />} />
          </Routes>
        </Suspense>
      </Layout>
    </>
  );
}

function UserSync() {
  const lastVisit = useRef(null);
  const quotaPause = useRef(null);
  const { user } = useUser();
  const { getToken } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!user?.id) return;

    let pending = false;
    const sync = async (heartbeat = false) => {
      if (document.visibilityState !== 'visible' || pending) return;
      const page = user.id + ':' + location.pathname;
      if (quotaPause.current?.id === user.id && quotaPause.current.until > Date.now()) return;
      if (lastVisit.current?.page === page && Date.now() - lastVisit.current.at < 20000) return;
      pending = true;
      try {
        await syncCurrentUser(user, getToken, { heartbeat: heartbeat && lastVisit.current?.page === page });
        lastVisit.current = { page, at: Date.now() };
      } catch (error) {
        if (error?.code === 'FIRESTORE_QUOTA_EXCEEDED') {
          quotaPause.current = { id: user.id, until: Date.now() + 300000 };
        }
        console.error('Unable to sync Clerk user to Firestore', error?.message || error);
      } finally {
        pending = false;
      }
    };
    const first = window.setTimeout(sync, 80);
    const interval = window.setInterval(() => sync(true), 60000);
    const onReturn = () => sync();
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('focus', onReturn);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('focus', onReturn);
    };
  }, [getToken, location.pathname, location.search, user]);

  return null;
}

function AdminRoute() {
  const { getToken } = useAuth();

  async function addAdminResource(resource) {
    return createResource(resource, getToken);
  }

  async function deleteAdminResource(resourceId) {
    return deleteResource(resourceId, getToken);
  }

  async function updateAdminResource(resourceId, updates) {
    return updateResource(resourceId, updates, getToken);
  }

  async function restoreAdminResource(resource) {
    const previousStatus =
      resource?.previousStatus && resource.previousStatus !== 'archived'
        ? resource.previousStatus
        : 'published';
    return updateResource(resource.id, { status: previousStatus }, getToken);
  }

  return (
    <>
      <RoleProtectedRoute
        allowedRoles={[
          USER_ROLES.MODERATOR,
          USER_ROLES.EDITOR,
          USER_ROLES.ADMIN,
          USER_ROLES.OWNER,
        ]}
      >
        <AdminPage
          onAddResource={addAdminResource}
          onDeleteResource={deleteAdminResource}
          onRestoreResource={restoreAdminResource}
          onUpdateResource={updateAdminResource}
        />
      </RoleProtectedRoute>
    </>
  );
}
