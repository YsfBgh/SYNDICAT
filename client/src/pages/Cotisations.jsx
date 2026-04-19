import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal, Loading, EmptyState } from '../components/Shared';

export default function Cotisations() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const isSyndic = user?.role === 'SYNDIC';

    const [data, setData] = useState([]);
    const [syndicats, setSyndicats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [editId, setEditId] = useState(null);
    const [form, setForm] = useState({ id_syndicat: '', type: '', montant: '', description: '', mode_repartition: 'EGALITAIRE' });

    const load = async () => {
        setLoading(true);
        try {
            const [c, s] = await Promise.all([api.getCotisations(), api.getSyndicats()]);
            setData(c);
            setSyndicats(s);
        }
        catch (err) { console.error(err); }
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const resetForm = () => setForm({
        id_syndicat: isSyndic ? user.id_syndicat : '',
        type: '',
        montant: '',
        description: '',
        mode_repartition: 'EGALITAIRE'
    });

    const handleSubmit = async () => {
        try {
            if (editId) await api.updateCotisation(editId, form);
            else await api.createCotisation(form);
            setModal(false); resetForm(); setEditId(null); load();
        } catch (err) { alert(err.message); }
    };

    const handleEdit = (c) => {
        setForm({
            id_syndicat: c.id_syndicat,
            type: c.type || '',
            montant: c.montant,
            description: c.description || '',
            mode_repartition: c.mode_repartition
        });
        setEditId(c.id_cotisation); setModal(true);
    };

    if (loading) return <Loading />;

    return (
        <div>
            <div className="page-header">
                <h2>💰 Cotisations</h2>
                <button className="btn btn-primary" onClick={() => { resetForm(); setEditId(null); setModal(true); }}>➕ Nouvelle Cotisation</button>
            </div>
            <div className="table-container">
                {data.length === 0 ? <EmptyState icon="💰" message="Aucune cotisation" /> : (
                    <table>
                        <thead><tr><th>Type</th><th>Syndicat</th><th>Montant</th><th>Répartition</th><th>Description</th><th>Actions</th></tr></thead>
                        <tbody>
                            {data.map((c) => (
                                <tr key={c.id_cotisation}>
                                    <td><strong>{c.type}</strong></td><td>{c.nom_syndicat}</td>
                                    <td>{parseFloat(c.montant).toLocaleString('fr-FR')} DH</td>
                                    <td><span className={`badge ${c.mode_repartition === 'EGALITAIRE' ? 'badge-info' : 'badge-warning'}`}>{c.mode_repartition}</span></td>
                                    <td>{c.description?.substring(0, 40)}</td>
                                    <td>
                                        <div className="btn-group">
                                            <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(c)}>✏️</button>
                                            <button className="btn btn-sm btn-danger" onClick={async () => { if (confirm('Supprimer ?')) { await api.deleteCotisation(c.id_cotisation); load(); } }}>🗑️</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
            {modal && (
                <Modal title={editId ? 'Modifier Cotisation' : 'Nouvelle Cotisation'} onClose={() => setModal(false)}
                    footer={<><button className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button>
                        <button className="btn btn-primary" onClick={handleSubmit}>💾 Enregistrer</button></>}>

                    {isAdmin && !editId && (
                        <div className="form-group"><label className="form-label">Syndicat *</label>
                            <select className="form-select" value={form.id_syndicat} onChange={(e) => setForm({ ...form, id_syndicat: e.target.value })}>
                                <option value="">-- Choisir --</option>
                                {syndicats.map(s => <option key={s.id_syndicat} value={s.id_syndicat}>{s.nom}</option>)}
                            </select></div>
                    )}

                    {isSyndic && !editId && (
                        <div className="form-group">
                            <label className="form-label">Syndicat (Résidence)</label>
                            <input className="form-input" value={syndicats.find(s => s.id_syndicat === user.id_syndicat)?.nom || ''} disabled />
                        </div>
                    )}

                    <div className="form-row">
                        <div className="form-group"><label className="form-label">Type</label>
                            <input className="form-input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} placeholder="Ex: Charges communes" /></div>
                        <div className="form-group"><label className="form-label">Montant (DH) *</label>
                            <input type="number" step="0.01" className="form-input" value={form.montant} onChange={(e) => setForm({ ...form, montant: e.target.value })} /></div>
                    </div>
                    <div className="form-group"><label className="form-label">Mode de répartition *</label>
                        <select className="form-select" value={form.mode_repartition} onChange={(e) => setForm({ ...form, mode_repartition: e.target.value })}>
                            <option value="EGALITAIRE">Égalitaire</option><option value="QUOTE_PART">Quote-part</option>
                        </select></div>
                    <div className="form-group"><label className="form-label">Description</label>
                        <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                </Modal>
            )}
        </div>
    );
}
