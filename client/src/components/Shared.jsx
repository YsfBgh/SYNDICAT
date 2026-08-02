import { Search } from "lucide-react";
import { Link } from "react-router-dom";

export function Badge({ tone = "neutral", children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function QuickActionCard({ icon: Icon, title, description, to }) {
  return (
    <Link className="quick-action-card" to={to}>
      <div className="quick-action-icon">{Icon && <Icon size={20} />}</div>
      <div>
        <strong>{title}</strong>
        <span>{description}</span>
      </div>
    </Link>
  );
}

export function StatusBadge({ status }) {
  const map = {
    ACTIF: ["success", "Actif"],
    ACTIVE: ["success", "Active"],
    INACTIF: ["warning", "Inactif"],
    SUSPENDU: ["danger", "Suspendu"],
    SUPPRIMEE: ["danger", "Supprimee"],
    PENDING: ["warning", "En attente"],
    SUSPENDED: ["danger", "Suspendu"],
    EN_ATTENTE: ["warning", "En attente"],
    PAYE: ["success", "Payé"],
    PARTIEL: ["info", "Partiel"],
    VALIDE: ["success", "Validé"],
    ANNULE: ["danger", "Annulé"],
    BROUILLON: ["neutral", "Brouillon"],
    PLANIFIE: ["info", "Planifié"],
    ENVOYE: ["success", "Envoyé"],
    EXPIRE: ["danger", "Expiré"],
  };
  const [tone, label] = map[status] || ["neutral", status];
  return <Badge tone={tone}>{label}</Badge>;
}

export function MetricCard({ icon: Icon, label, value, meta, tone = "blue" }) {
  return (
    <article className={`metric-card tone-${tone}`}>
      <div className="metric-icon">{Icon && <Icon size={21} />}</div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        {meta && <small>{meta}</small>}
      </div>
    </article>
  );
}

export function SectionHeader({ kicker, title, actions, children }) {
  return (
    <div className="section-header">
      <div>
        {kicker && <span className="kicker">{kicker}</span>}
        <h2>{title}</h2>
        {children && <p>{children}</p>}
      </div>
      {actions && <div className="section-actions">{actions}</div>}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = "Rechercher" }) {
  return (
    <label className="search-box">
      <Search size={17} />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}

export function Loading() {
  return (
    <div className="loading">
      <span />
      Chargement
    </div>
  );
}

export function EmptyState({
  title = "Aucune donnée",
  body = "Ajoutez un élément pour commencer.",
}) {
  return (
    <div className="empty-state">
      <strong>{title}</strong>
      <span>{body}</span>
    </div>
  );
}
