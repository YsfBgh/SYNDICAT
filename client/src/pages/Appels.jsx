import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal, Loading, EmptyState, StatusBadge } from '../components/Shared';

export default function Appels() {
    const { user } = useAuth();
    const canManage = ['ADMIN', 'SYNDIC'].includes(user?.role);
    const [data, setData] = useState([]);
    const [cotisations, setCotisations] = useState([]);
    const [exercices, setExercices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [detailModal, setDetailModal] = useState(null);
    const [details, setDetails] = useState([]);
    const [form, setForm] = useState({ id_cotisation: '', id_exercice: '', montant_total: '', date_limite: '', description: '' });

    const load = async () => {
        setLoading(true);
        try {
            const promises = [api.getAppels()];
            if (canManage) { promises.push(api.getCotisations(), api.getExercices()); }
            const results = await Promise.all(promises);
            setData(results[0]);
            if (canManage) { setCotisations(results[1]); setExercices(results[2]); }
        } catch (err) { console.error(err); }
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const handleSubmit = async () => {
        try { await api.createAppel(form); setModal(false); load(); }
        catch (err) { alert(err.message); }
    };

    const viewDetails = async (id) => {
        try { const d = await api.getAppelDetails(id); setDetails(d); setDetailModal(id); }
        catch (err) { alert(err.message); }
    };

    if (loading) return <Loading />;

    return (
        <div>
            <div className="page-header">
                <h2>📋 Appels de Fonds</h2>
                {canManage && (
                    <button className="btn btn-primary" onClick={() => { setForm({ id_cotisation: '', id_exercice: '', montant_total: '', date_limite: '', description: '' }); setModal(true); }}>➕ Nouvel Appel</button>
                )}
            </div>
            <div className="table-container">
                {data.length === 0 ? <EmptyState icon="📋" message="Aucun appel de fonds" /> : (
                    <table>
                        <thead><tr><th>ID</th><th>Cotisation</th><th>Syndicat</th><th>Année</th><th>Montant Total</th><th>Date Émission</th><th>Date Limite</th><th>Actions</th></tr></thead>
                        <tbody>
                            {data.map((a) => (
                                <tr key={a.id_appel}>
                                    <td>{a.id_appel}</td><td><strong>{a.cotisation_type}</strong></td><td>{a.nom_syndicat}</td><td>{a.annee}</td>
                                    <td>{parseFloat(a.montant_total).toLocaleString('fr-FR')} DH</td>
                                    <td>{a.date_emission ? new Date(a.date_emission).toLocaleDateString('fr-FR') : '—'}</td>
                                    <td>{a.date_limite ? new Date(a.date_limite).toLocaleDateString('fr-FR') : '—'}</td>
                                    <td>
                                        <div className="btn-group">
                                            <button className="btn btn-sm btn-secondary" onClick={() => viewDetails(a.id_appel)}>👁️ Détails</button>
                                            {canManage && (
                                                <button className="btn btn-sm btn-danger" onClick={async () => { if (confirm('Supprimer ?')) { await api.deleteAppel(a.id_appel); load(); } }}>🗑️</button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {modal && canManage && (
                <Modal title="Nouvel Appel de Fonds" onClose={() => setModal(false)}
                    footer={<><button className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button>
                        <button className="btn btn-primary" onClick={handleSubmit}>💾 Créer l'appel</button></>}>
                    <div className="form-group"><label className="form-label">Cotisation *</label>
                        <select className="form-select" value={form.id_cotisation} onChange={(e) => setForm({ ...form, id_cotisation: e.target.value })}>
                            <option value="">-- Choisir --</option>
                            {cotisations.map(c => <option key={c.id_cotisation} value={c.id_cotisation}>{c.type} ({c.nom_syndicat}) - {c.montant} DH</option>)}
                        </select></div>
                    <div className="form-group"><label className="form-label">Exercice *</label>
                        <select className="form-select" value={form.id_exercice} onChange={(e) => setForm({ ...form, id_exercice: e.target.value })}>
                            <option value="">-- Choisir --</option>
                            {exercices.map(e => <option key={e.id_exercice} value={e.id_exercice}>{e.annee}</option>)}
                        </select></div>
                    <div className="form-row">
                        <div className="form-group"><label className="form-label">Montant total (DH) *</label>
                            <input type="number" step="0.01" className="form-input" value={form.montant_total} onChange={(e) => setForm({ ...form, montant_total: e.target.value })} /></div>
                        <div className="form-group"><label className="form-label">Date limite</label>
                            <input type="date" className="form-input" value={form.date_limite} onChange={(e) => setForm({ ...form, date_limite: e.target.value })} /></div>
                    </div>
                    <div className="form-group"><label className="form-label">Description</label>
                        <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                </Modal>
            )}

            {detailModal && (
                <Modal title={`Détails Appel #${detailModal}`} onClose={() => setDetailModal(null)}>
                    {details.length === 0 ? <EmptyState icon="📄" message="Aucun détail" /> : (
                        <table>
                            <thead><tr><th>Lot</th><th>Type</th><th>Quote-part</th><th>Montant</th><th>Statut</th></tr></thead>
                            <tbody>
                                {details.map(d => (
                                    <tr key={d.id_detail}>
                                        <td><strong>{d.numero_lot}</strong></td><td>{d.type_lot}</td><td>{d.quote_part}</td>
                                        <td>{parseFloat(d.montant).toLocaleString('fr-FR')} DH</td>
                                        <td><StatusBadge status={d.statut} /></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </Modal>
            )}
        </div>
    );
}
