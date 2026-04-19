import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal, Loading, EmptyState } from '../components/Shared';

export default function Caisses() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const isSyndic = user?.role === 'SYNDIC';

    const [data, setData] = useState([]);
    const [syndicats, setSyndicats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [editId, setEditId] = useState(null);
    const [form, setForm] = useState({ id_syndicat: '', type_caisse: '', solde: 0 });

    const load = async () => {
        setLoading(true);
        try {
            const [c, s] = await Promise.all([api.getCaisses(), api.getSyndicats()]);
            setData(c); setSyndicats(s);
        } catch (err) { console.error(err); }
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const resetForm = () => setForm({
        id_syndicat: isSyndic ? user.id_syndicat : '',
        type_caisse: '',
        solde: 0
    });

    const handleSubmit = async () => {
        try {
            if (editId) await api.updateCaisse(editId, form);
            else await api.createCaisse(form);
            setModal(false); setEditId(null); load();
        } catch (err) { alert(err.message); }
    };

    if (loading) return <Loading />;

    return (
        <div>
            <div className="page-header">
                <h2>🗃️ Caisses</h2>
                <button className="btn btn-primary" onClick={() => { resetForm(); setEditId(null); setModal(true); }}>➕ Nouvelle Caisse</button>
            </div>
            <div className="table-container">
                {data.length === 0 ? <EmptyState icon="🗃️" message="Aucune caisse" /> : (
                    <table>
                        <thead><tr><th>Syndicat</th><th>Type de Caisse</th><th>Solde Actuel</th><th>Actions</th></tr></thead>
                        <tbody>
                            {data.map((c) => (
                                <tr key={c.id_caisse}>
                                    <td><strong>{c.nom_syndicat}</strong></td>
                                    <td>{c.type_caisse}</td>
                                    <td><span className="stat-value" style={{ fontSize: '1rem' }}>{parseFloat(c.solde).toLocaleString('fr-FR')} DH</span></td>
                                    <td>
                                        <div className="btn-group">
                                            <button className="btn btn-sm btn-secondary" onClick={() => { setForm(c); setEditId(c.id_caisse); setModal(true); }}>✏️</button>
                                            <button className="btn btn-sm btn-danger" onClick={async () => { if (confirm('Supprimer ?')) { await api.deleteCaisse(c.id_caisse); load(); } }}>🗑️</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
            {modal && (
                <Modal title={editId ? 'Modifier Caisse' : 'Nouvelle Caisse'} onClose={() => setModal(false)}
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

                    <div className="form-group"><label className="form-label">Type de Caisse *</label>
                        <input className="form-input" value={form.type_caisse} onChange={(e) => setForm({ ...form, type_caisse: e.target.value })} placeholder="Ex: Petite Caisse, Caisse Menus Travaux" /></div>
                    <div className="form-group"><label className="form-label">Solde Initial (DH)</label>
                        <input type="number" step="0.01" className="form-input" value={form.solde} onChange={(e) => setForm({ ...form, solde: e.target.value })} /></div>
                </Modal>
            )}
        </div>
    );
}
