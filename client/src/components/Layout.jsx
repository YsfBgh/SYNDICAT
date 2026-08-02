import {
  Bell,
  Building2,
  ClipboardList,
  CreditCard,
  FileArchive,
  Gauge,
  Landmark,
  LogOut,
  Menu,
  Moon,
  ReceiptText,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useAppData } from "../context/AppDataContext";

const navGroups = [
  {
    title: "Pilotage",
    items: [
      { to: "/dashboard", icon: Gauge, label: "Vue portefeuille" },
      { to: "/residences", icon: Building2, label: "Résidences" },
      { to: "/coproprietaires", icon: Users, label: "Copropriétaires" },
    ],
  },
  {
    title: "Recouvrement",
    items: [
      { to: "/appels", icon: ClipboardList, label: "Appels de fonds" },
      { to: "/paiements", icon: CreditCard, label: "Paiements" },
      { to: "/finance", icon: Landmark, label: "Comptabilité" },
    ],
  },
  {
    title: "Opérations",
    items: [
      { to: "/depenses", icon: ReceiptText, label: "Dépenses & achats" },
      { to: "/documents", icon: FileArchive, label: "Documents & audits" },
      { to: "/invitations", icon: Bell, label: "Invitations" },
    ],
  },
  {
    title: "Administration",
    items: [
      { to: "/parametres", icon: Settings, label: "Parametres" },
      {
        to: "/admin",
        icon: ShieldCheck,
        label: "Super admin",
        roles: ["SUPER_ADMIN"],
      },
    ],
  },
];

function canSee(item, role) {
  return !item.roles || item.roles.includes(role);
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { action, error, loading, refresh } = useAppData();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const storedTheme = localStorage.getItem("syndicpro_theme");
    const nextTheme = storedTheme === "dark" ? "dark" : "light";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    localStorage.setItem("syndicpro_theme", nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  };

  const syncTone =
    error || action.status === "error"
      ? "error"
      : action.status === "success"
        ? "success"
        : loading || action.status === "loading"
          ? "loading"
          : "idle";
  const syncMessage = error || action.message || "PostgreSQL connecte";

  return (
    <div className="app-shell">
      <button
        className="mobile-menu"
        onClick={() => setOpen(true)}
        aria-label="Ouvrir le menu"
      >
        <Menu size={20} />
      </button>

      <aside className={`sidebar ${open ? "is-open" : ""}`}>
        <div className="brand-row">
          <NavLink
            className="brand"
            to="/dashboard"
            onClick={() => setOpen(false)}
          >
            <span className="brand-mark">SP</span>
            <span>
              <strong>SyndicPro</strong>
              <small>Syndic Maroc</small>
            </span>
          </NavLink>
          <button
            className="icon-button sidebar-close"
            onClick={() => setOpen(false)}
            aria-label="Fermer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="tenant-card">
          <span className="tenant-eyebrow">Compte actif</span>
          <strong>{user?.role}</strong>
          <span>
            {user?.ville || "Tanger"} · {user?.email}
          </span>
        </div>

        <nav className="sidebar-nav">
          {navGroups.map((group) => {
            const items = group.items.filter((item) =>
              canSee(item, user?.role),
            );
            if (!items.length) return null;
            return (
              <section key={group.title}>
                <p>{group.title}</p>
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setOpen(false)}
                      className={({ isActive }) =>
                        `nav-link ${isActive ? "active" : ""}`
                      }
                    >
                      <Icon size={18} />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </section>
            );
          })}
        </nav>

        <div className="sidebar-user">
          <div className="avatar">
            {user?.prenom?.[0]}
            {user?.nom?.[0]}
          </div>
          <div>
            <strong>
              {user?.prenom} {user?.nom}
            </strong>
            <span>{user?.email}</span>
          </div>
          <button
            className="icon-button"
            onClick={logout}
            aria-label="Déconnexion"
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {open && (
        <button
          className="scrim"
          aria-label="Fermer le menu"
          onClick={() => setOpen(false)}
        />
      )}

      <main className="main-content">
        <header className="topbar" aria-label="Actions application">
          <div className="topbar-actions">
            <button className="icon-button" title="Notifications">
              <Bell size={18} />
            </button>
            <button
              className="icon-button"
              title={`Mode ${theme === "dark" ? "clair" : "sombre"}`}
              onClick={toggleTheme}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className={`sync-status sync-${syncTone}`}
              onClick={refresh}
              title={syncMessage}
            >
              <RefreshCw size={16} />
              <span>{syncMessage}</span>
            </button>
            <button className="btn btn-secondary">
              <WalletCards size={17} />
              Backend JEE actif
            </button>
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  );
}
