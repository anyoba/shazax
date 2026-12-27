import { useResources } from './hooks/useResources';
import LearnPage from './pages/LearnPage';
import SiteFooter from './components/SiteFooter';
import ProtectedRoute from './components/ProtectedRoute';

export default function LearnRoute() {
  const { resources } = useResources();

  return (
    <>
      <ProtectedRoute element={<LearnPage resources={resources} />} />
      <SiteFooter />
    </>
  );
}
