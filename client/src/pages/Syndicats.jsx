import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal, Loading, EmptyState } from '../components/Shared';

export default function Syndicats() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const isSyndic = user?.role === 'SYNDIC';

    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [editId, setEditId] = useState(null);
    const [form, setForm] = useState({ nom: '', adresse: '', ville: '' });

    const load = () => { setLoading(true); api.getSyndicats().then(setData).catch(console.error).finally(() => setLoading(false)); };
    useEffect(load, []);

    const handleSubmit = async () => {
        try {
            if (editId) await api.updateSyndicat(editId, form);
            else await api.createSyndicat(form);
            setModal(false); setEditId(null); load();
        } catch (err) { alert(err.message); }
    };

    if (loading) return <Loading />;

    return (
        <div>
            <div className="page-header">
                <h2>🏢 Syndicats (Résidences)</h2>
                {isAdmin && (
                    <button className="btn btn-primary" onClick={() => { setForm({ nom: '', adresse: '', ville: '' }); setEditId(null); setModal(true); }}>➕ Nouveau Syndicat</button>
                )}
            </div>
            <div className="table-container">
                {data.length === 0 ? <EmptyState icon="🏢" message="Aucune résidence configurée" /> : (
                    <table>
                        <thead><tr><th>ID</th><th>Nom</th><th>Ville</th><th>Adresse</th><th>Actions</th></tr></thead>
                        <tbody>
                            {data.map((s) => (
                                <tr key={s.id_syndicat}>
                                    <td>{s.id_syndicat}</td>
                                    <td><strong>{s.nom}</strong></td>
                                    <td>{s.ville}</td>
                                    <td>{s.adresse}</td>
                                    <td>
                                        <div className="btn-group">
                                            {(isAdmin || (isSyndic && s.id_syndicat === user.id_syndicat)) && (
                                                <button className="btn btn-sm btn-secondary" onClick={() => { setForm(s); setEditId(s.id_syndicat); setModal(true); }}>✏️</button>
                                            )}
                                            {isAdmin && (
                                                <button className="btn btn-sm btn-danger" onClick={async () => { if (confirm('Supprimer ?')) { await api.deleteSyndicat(s.id_syndicat); load(); } }}>🗑️</button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {modal && (isAdmin || isSyndic) && (
                <Modal title={editId ? 'Modifier Syndicat' : 'Nouveau Syndicat'} onClose={() => setModal(false)}
                    footer={<><button className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button>
                        <button className="btn btn-primary" onClick={handleSubmit}>💾 Enregistrer</button></>}>
                    <div className="form-group">
                        <label className="form-label">Nom de la résidence *</label>
                        <input className="form-input" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Ville</label>
                        <input className="form-input" value={form.ville} onChange={(e) => setForm({ ...form, ville: e.target.value })} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Adresse</label>
                        <textarea className="form-textarea" value={form.adresse} onChange={(e) => setForm({ ...form, adresse: e.target.value })} />
                    </div>
                </Modal>
            )}
        </div>
    );
}
