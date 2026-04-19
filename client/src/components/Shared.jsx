export function Modal({ title, onClose, children, footer }) {
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>{title}</h3>
                    <button className="modal-close" onClick={onClose}>&times;</button>
                </div>
                <div className="modal-body">{children}</div>
                {footer && <div className="modal-footer">{footer}</div>}
            </div>
        </div>
    );
}

export function Loading() {
    return <div className="loading"><div className="spinner"></div></div>;
}

export function EmptyState({ icon = '📭', message = 'Aucune donnée' }) {
    return (
        <div className="empty-state">
            <div className="icon">{icon}</div>
            <p>{message}</p>
        </div>
    );
}

export function Badge({ type = 'neutral', children }) {
    return <span className={`badge badge-${type}`}>{children}</span>;
}

export function StatusBadge({ status }) {
    const map = {
        ACTIF: { type: 'success', label: 'Actif' },
        INACTIF: { type: 'neutral', label: 'Inactif' },
        SUSPENDU: { type: 'danger', label: 'Suspendu' },
        EN_ATTENTE: { type: 'warning', label: 'En attente' },
        PAYE: { type: 'success', label: 'Payé' },
        PARTIEL: { type: 'info', label: 'Partiel' },
        VALIDE: { type: 'success', label: 'Validé' },
        ANNULE: { type: 'danger', label: 'Annulé' },
        ENTREE: { type: 'success', label: 'Entrée' },
        SORTIE: { type: 'danger', label: 'Sortie' },
    };
    const info = map[status] || { type: 'neutral', label: status };
    return <Badge type={info.type}>{info.label}</Badge>;
}
