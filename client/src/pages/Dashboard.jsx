import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Loading } from '../components/Shared';

export default function Dashboard() {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let isMounted = true;
        setLoading(true);
        // Corrected: use api.getStats() instead of api.getDashboardStats()
        api.getStats()
            .then(data => {
                if (isMounted) {
                    setStats(data);
                    setError(null);
                }
            })
            .catch(err => {
                if (isMounted) {
                    console.error('Error fetching stats:', err);
                    setError('Erreur de chargement des données. Veuillez réessayer.');
                }
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });

        return () => { isMounted = false; };
    }, []);

    if (loading) return <Loading />;
    if (error) return <div className="error-message" style={{ margin: '2rem' }}>{error}</div>;
    if (!stats) return <div className="text-center" style={{ margin: '2rem' }}>Aucune donnée disponible.</div>;

    const isCopro = user?.role === 'COPROPRIETAIRE';

    return (
        <div>
            <div className="page-header">
                <h2>👋 Bonjour, {user?.prenom} {user?.nom} !</h2>
                <p>Bienvenue sur votre tableau de bord SyndicPro.</p>
            </div>

            <div className="stat-grid">
                {isCopro ? (
                    <>
                        <div className="stat-card">
                            <div className="stat-icon purple">🏠</div>
                            <div className="stat-info">
                                <div className="stat-label">Mes Lots</div>
                                <div className="stat-value">{stats.lots || 0}</div>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon green">💳</div>
                            <div className="stat-info">
                                <div className="stat-label">Total Payé</div>
                                <div className="stat-value">{parseFloat(stats.total_paye || 0).toLocaleString('fr-FR')} DH</div>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon red">🔔</div>
                            <div className="stat-info">
                                <div className="stat-label">Appels en attente</div>
                                <div className="stat-value" style={{ color: stats.appels_en_attente > 0 ? 'var(--danger-400)' : 'var(--accent-400)' }}>
                                    {stats.appels_en_attente || 0}
                                </div>
                            </div>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="stat-card">
                            <div className="stat-icon purple">🏢</div>
                            <div className="stat-info">
                                <div className="stat-label">Syndicats</div>
                                <div className="stat-value">{stats.syndicats || 0}</div>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon purple">👥</div>
                            <div className="stat-info">
                                <div className="stat-label">Utilisateurs</div>
                                <div className="stat-value">{stats.utilisateurs || 0}</div>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon purple">🏠</div>
                            <div className="stat-info">
                                <div className="stat-label">Total Lots</div>
                                <div className="stat-value">{stats.lots || 0}</div>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon green">🏦</div>
                            <div className="stat-info">
                                <div className="stat-label">Banque</div>
                                <div className="stat-value">{parseFloat(stats.solde_banque || 0).toLocaleString('fr-FR')} DH</div>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon violet">🗃️</div>
                            <div className="stat-info">
                                <div className="stat-label">Caisse</div>
                                <div className="stat-value">{parseFloat(stats.solde_caisse || 0).toLocaleString('fr-FR')} DH</div>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon orange">📉</div>
                            <div className="stat-info">
                                <div className="stat-label">Dépenses</div>
                                <div className="stat-value">{parseFloat(stats.total_depenses || 0).toLocaleString('fr-FR')} DH</div>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon red">🔔</div>
                            <div className="stat-info">
                                <div className="stat-label">Appels en attente</div>
                                <div className="stat-value">{stats.appels_en_attente || 0}</div>
                            </div>
                        </div>
                    </>
                )}
            </div>

            <div className="card mt-2">
                <h3>📢 Dernières annonces</h3>
                <p className="text-muted mt-1">Aucune annonce pour le moment. Votre syndic vous informera ici des nouveautés.</p>
            </div>
        </div>
    );
}
