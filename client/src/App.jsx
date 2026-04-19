import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import { Loading } from './components/Shared';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Syndicats from './pages/Syndicats';
import Utilisateurs from './pages/Utilisateurs';
import Lots from './pages/Lots';
import Exercices from './pages/Exercices';
import Cotisations from './pages/Cotisations';
import Appels from './pages/Appels';
import Paiements from './pages/Paiements';
import Banques from './pages/Banques';
import Caisses from './pages/Caisses';
import Mouvements from './pages/Mouvements';
import Fournisseurs from './pages/Fournisseurs';
import Depenses from './pages/Depenses';
import Achats from './pages/Achats';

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
            <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />

            <Route path="/" element={
                <PrivateRoute>
                    <Layout />
                </PrivateRoute>
            }>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<Dashboard />} />

                {/* Admin only */}
                <Route path="syndicats" element={
                    <PrivateRoute roles={['ADMIN']}>
                        <Syndicats />
                    </PrivateRoute>
                } />

                {/* Admin & Syndic only */}
                <Route path="utilisateurs" element={
                    <PrivateRoute roles={['ADMIN', 'SYNDIC']}>
                        <Utilisateurs />
                    </PrivateRoute>
                } />

                <Route path="exercices" element={
                    <PrivateRoute roles={['ADMIN', 'SYNDIC']}>
                        <Exercices />
                    </PrivateRoute>
                } />

                <Route path="cotisations" element={
                    <PrivateRoute roles={['ADMIN', 'SYNDIC']}>
                        <Cotisations />
                    </PrivateRoute>
                } />

                <Route path="banques" element={
                    <PrivateRoute roles={['ADMIN', 'SYNDIC']}>
                        <Banques />
                    </PrivateRoute>
                } />

                <Route path="caisses" element={
                    <PrivateRoute roles={['ADMIN', 'SYNDIC']}>
                        <Caisses />
                    </PrivateRoute>
                } />

                <Route path="mouvements" element={
                    <PrivateRoute roles={['ADMIN', 'SYNDIC']}>
                        <Mouvements />
                    </PrivateRoute>
                } />

                <Route path="fournisseurs" element={
                    <PrivateRoute roles={['ADMIN', 'SYNDIC']}>
                        <Fournisseurs />
                    </PrivateRoute>
                } />

                <Route path="depenses" element={
                    <PrivateRoute roles={['ADMIN', 'SYNDIC']}>
                        <Depenses />
                    </PrivateRoute>
                } />

                <Route path="achats" element={
                    <PrivateRoute roles={['ADMIN', 'SYNDIC']}>
                        <Achats />
                    </PrivateRoute>
                } />

                {/* All authenticated roles can view (but COPROPRIETAIRE read-only) */}
                <Route path="lots" element={<Lots />} />
                <Route path="appels" element={<Appels />} />
                <Route path="paiements" element={<Paiements />} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
    );
}
