import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
    {
        section: 'Principal', items: [
            { to: '/dashboard', icon: '📊', label: 'Tableau de bord' },
        ]
    },
    {
        section: 'Gestion', items: [
            { to: '/syndicats', icon: '🏢', label: 'Syndicats', roles: ['ADMIN'] },
            { to: '/utilisateurs', icon: '👥', label: 'Utilisateurs', roles: ['ADMIN', 'SYNDIC'] },
            { to: '/lots', icon: '🏠', label: 'Lots', roles: ['ADMIN', 'SYNDIC', 'COPROPRIETAIRE'] },
            { to: '/exercices', icon: '📅', label: 'Exercices', roles: ['ADMIN', 'SYNDIC'] },
        ]
    },
    {
        section: 'Finances', items: [
            { to: '/cotisations', icon: '💰', label: 'Cotisations', roles: ['ADMIN', 'SYNDIC'] },
            { to: '/appels', icon: '📋', label: 'Appels de Fonds', roles: ['ADMIN', 'SYNDIC', 'COPROPRIETAIRE'] },
            { to: '/paiements', icon: '💳', label: 'Paiements', roles: ['ADMIN', 'SYNDIC', 'COPROPRIETAIRE'] },
            { to: '/banques', icon: '🏦', label: 'Banques', roles: ['ADMIN', 'SYNDIC'] },
            { to: '/caisses', icon: '🗃️', label: 'Caisses', roles: ['ADMIN', 'SYNDIC'] },
            { to: '/mouvements', icon: '🔄', label: 'Mouvements', roles: ['ADMIN', 'SYNDIC'] },
        ]
    },
    {
        section: 'Achats & Dépenses', items: [
            { to: '/fournisseurs', icon: '🚚', label: 'Fournisseurs', roles: ['ADMIN', 'SYNDIC'] },
            { to: '/depenses', icon: '📉', label: 'Dépenses', roles: ['ADMIN', 'SYNDIC'] },
            { to: '/achats', icon: '🛒', label: 'Achats', roles: ['ADMIN', 'SYNDIC'] },
        ]
    },
];

export default function Layout() {
    const { user, logout } = useAuth();

    return (
        <div className="app-layout">
            <aside className="sidebar">
                <div className="sidebar-logo">
                    <div className="logo-icon">SP</div>
                    <h1>SyndicPro</h1>
                </div>
                <nav className="sidebar-nav">
                    {navItems.map((section) => {
                        const visibleItems = section.items.filter(
                            item => !item.roles || item.roles.includes(user?.role)
                        );
                        if (visibleItems.length === 0) return null;
                        return (
                            <div className="nav-section" key={section.section}>
                                <div className="nav-section-title">{section.section}</div>
                                {visibleItems.map((item) => (
                                    <NavLink key={item.to} to={item.to}
                                        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                                        <span className="icon">{item.icon}</span>
                                        {item.label}
                                    </NavLink>
                                ))}
                            </div>
                        );
                    })}
                </nav>
                <div className="sidebar-footer">
                    <div className="sidebar-user">
                        <div className="avatar">
                            {user?.prenom?.[0]}{user?.nom?.[0]}
                        </div>
                        <div className="user-info">
                            <div className="user-name">{user?.prenom} {user?.nom}</div>
                            <div className="user-role">{user?.role}</div>
                        </div>
                        <button className="btn btn-sm btn-secondary" onClick={logout} title="Déconnexion">
                            🚪
                        </button>
                    </div>
                </div>
            </aside>
            <main className="main-content">
                <Outlet />
            </main>
        </div>
    );
}
