import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { Loading } from './components/Shared';
import { useAuth } from './context/AuthContext';
import ArchitectureSysteme from './pages/ArchitectureSysteme';
import Login from './pages/Login';
import {
  Appels,
  CoproprietairesList,
  Dashboard,
  Depenses,
  Documents,
  Finance,
  Invitations,
  Paiements,
  Parametres,
  Residences,
  SuperAdminConsole,
} from './pages/SyndicProUI';

function PrivateRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/architecture-systeme" element={<ArchitectureSysteme />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/signup" element={user ? <Navigate to="/dashboard" replace /> : <Login mode="signup" />} />
      <Route path="/forgot-password" element={user ? <Navigate to="/dashboard" replace /> : <Login mode="forgot" />} />
      <Route path="/invitation/:token" element={user ? <Navigate to="/dashboard" replace /> : <Login mode="invitation" />} />

      <Route
        path="/"
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="residences" element={<Residences />} />
        <Route path="coproprietaires" element={<CoproprietairesList />} />
        <Route path="appels" element={<Appels />} />
        <Route path="paiements" element={<Paiements />} />
        <Route path="finance" element={<Finance />} />
        <Route path="depenses" element={<Depenses />} />
        <Route path="documents" element={<Documents />} />
        <Route path="invitations" element={<Invitations />} />
        <Route path="parametres" element={<Parametres />} />
        <Route
          path="admin"
          element={
            <PrivateRoute roles={['SUPER_ADMIN']}>
              <SuperAdminConsole />
            </PrivateRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
