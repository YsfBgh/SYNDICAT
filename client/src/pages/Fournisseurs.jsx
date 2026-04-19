import { useState, useEffect } from 'react';
import api from '../services/api';
import { Modal, Loading, EmptyState } from '../components/Shared';

export default function Fournisseurs() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [editId, setEditId] = useState(null);
    const [form, setForm] = useState({ nom: '', tel: '', email: '', adresse: '' });

    const load = () => { setLoading(true); api.getFournisseurs().then(setData).catch(console.error).finally(() => setLoading(false)); };
    useEffect(load, []);

    const handleSubmit = async () => {
        try {
            if (editId) await api.updateFournisseur(editId, form);
            else await api.createFournisseur(form);
            setModal(false); setEditId(null); load();
        } catch (err) { alert(err.message); }
    };

    if (loading) return <Loading />;

    return (
        <div>
            <div className="page-header">
                <h2>🚚 Fournisseurs</h2>
                <button className="btn btn-primary" onClick={() => { setForm({ nom: '', tel: '', email: '', adresse: '' }); setEditId(null); setModal(true); }}>➕ Nouveau Fournisseur</button>
            </div>
            <div className="table-container">
                {data.length === 0 ? <EmptyState icon="🚚" message="Aucun fournisseur" /> : (
                    <table>
                        <thead><tr><th>Nom</th><th>Téléphone</th><th>Email</th><th>Adresse</th><th>Actions</th></tr></thead>
                        <tbody>
                            {data.map((f) => (
                                <tr key={f.id_fournisseur}>
                                    <td><strong>{f.nom}</strong></td><td>{f.tel}</td><td>{f.email}</td><td>{f.adresse}</td>
                                    <td>
                                        <div className="btn-group">
                                            <button className="btn btn-sm btn-secondary" onClick={() => { setForm(f); setEditId(f.id_fournisseur); setModal(true); }}>✏️</button>
                                            <button className="btn btn-sm btn-danger" onClick={async () => { if (confirm('Supprimer ?')) { await api.deleteFournisseur(f.id_fournisseur); load(); } }}>🗑️</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
            {modal && (
                <Modal title={editId ? 'Modifier Fournisseur' : 'Nouveau Fournisseur'} onClose={() => setModal(false)}
                    footer={<><button className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button>
                        <button className="btn btn-primary" onClick={handleSubmit}>💾 Enregistrer</button></>}>
                    <div className="form-group"><label className="form-label">Nom *</label>
                        <input className="form-input" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} /></div>
                    <div className="form-row">
                        <div className="form-group"><label className="form-label">Téléphone</label>
                            <input className="form-input" value={form.tel} onChange={(e) => setForm({ ...form, tel: e.target.value })} /></div>
                        <div className="form-group"><label className="form-label">Email</label>
                            <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                    </div>
                    <div className="form-group"><label className="form-label">Adresse</label>
                        <input className="form-input" value={form.adresse} onChange={(e) => setForm({ ...form, adresse: e.target.value })} /></div>
                </Modal>
            )}
        </div>
    );
}
