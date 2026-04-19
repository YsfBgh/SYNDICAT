import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal, Loading, EmptyState } from '../components/Shared';

export default function Banques() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const isSyndic = user?.role === 'SYNDIC';

    const [data, setData] = useState([]);
    const [syndicats, setSyndicats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [editId, setEditId] = useState(null);
    const [form, setForm] = useState({ id_syndicat: '', nom_banque: '', rib: '', solde: 0 });

    const load = async () => {
        setLoading(true);
        try {
            const [b, s] = await Promise.all([api.getBanques(), api.getSyndicats()]);
            setData(b); setSyndicats(s);
        } catch (err) { console.error(err); }
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const resetForm = () => setForm({
        id_syndicat: isSyndic ? user.id_syndicat : '',
        nom_banque: '',
        rib: '',
        solde: 0
    });

    const handleSubmit = async () => {
        try {
            if (editId) await api.updateBanque(editId, form);
            else await api.createBanque(form);
            setModal(false); setEditId(null); load();
        } catch (err) { alert(err.message); }
    };

    if (loading) return <Loading />;

    return (
        <div>
            <div className="page-header">
                <h2>🏦 Banques</h2>
                <button className="btn btn-primary" onClick={() => { resetForm(); setEditId(null); setModal(true); }}>➕ Nouvelle Banque</button>
            </div>
            <div className="table-container">
                {data.length === 0 ? <EmptyState icon="🏦" message="Aucune banque" /> : (
                    <table>
                        <thead><tr><th>Syndicat</th><th>Nom Banque</th><th>RIB</th><th>Solde Actuel</th><th>Actions</th></tr></thead>
                        <tbody>
                            {data.map((b) => (
                                <tr key={b.id_banque}>
                                    <td><strong>{b.nom_syndicat}</strong></td>
                                    <td>{b.nom_banque}</td>
                                    <td>{b.rib}</td>
                                    <td><span className="stat-value" style={{ fontSize: '1rem' }}>{parseFloat(b.solde).toLocaleString('fr-FR')} DH</span></td>
                                    <td>
                                        <div className="btn-group">
                                            <button className="btn btn-sm btn-secondary" onClick={() => { setForm(b); setEditId(b.id_banque); setModal(true); }}>✏️</button>
                                            <button className="btn btn-sm btn-danger" onClick={async () => { if (confirm('Supprimer ?')) { await api.deleteBanque(b.id_banque); load(); } }}>🗑️</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
            {modal && (
                <Modal title={editId ? 'Modifier Banque' : 'Nouvelle Banque'} onClose={() => setModal(false)}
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

                    <div className="form-group"><label className="form-label">Nom de la Banque *</label>
                        <input className="form-input" value={form.nom_banque} onChange={(e) => setForm({ ...form, nom_banque: e.target.value })} /></div>
                    <div className="form-group"><label className="form-label">RIB</label>
                        <input className="form-input" value={form.rib} onChange={(e) => setForm({ ...form, rib: e.target.value })} /></div>
                    <div className="form-group"><label className="form-label">Solde Initial (DH)</label>
                        <input type="number" step="0.01" className="form-input" value={form.solde} onChange={(e) => setForm({ ...form, solde: e.target.value })} /></div>
                </Modal>
            )}
        </div>
    );
}
