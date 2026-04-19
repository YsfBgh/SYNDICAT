import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal, Loading, EmptyState } from '../components/Shared';

export default function Achats() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const isSyndic = user?.role === 'SYNDIC';

    const [data, setData] = useState([]);
    const [syndicats, setSyndicats] = useState([]);
    const [exercices, setExercices] = useState([]);
    const [fournisseurs, setFournisseurs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [editId, setEditId] = useState(null);
    const [form, setForm] = useState({ id_syndicat: '', id_fournisseur: '', id_exercice: '', montant: '', date_achat: new Date().toISOString().split('T')[0] });

    const load = async () => {
        setLoading(true);
        try {
            const [a, s, e, f] = await Promise.all([api.getAchats(), api.getSyndicats(), api.getExercices(), api.getFournisseurs()]);
            setData(a); setSyndicats(s); setExercices(e); setFournisseurs(f);
        } catch (err) { console.error(err); }
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const resetForm = () => setForm({
        id_syndicat: isSyndic ? user.id_syndicat : '',
        id_fournisseur: '',
        id_exercice: '',
        montant: '',
        date_achat: new Date().toISOString().split('T')[0]
    });

    const handleSubmit = async () => {
        try {
            if (editId) await api.updateAchat(editId, form);
            else await api.createAchat(form);
            setModal(false); setEditId(null); load();
        } catch (err) { alert(err.message); }
    };

    if (loading) return <Loading />;

    return (
        <div>
            <div className="page-header">
                <h2>🛍️ Achats</h2>
                <button className="btn btn-primary" onClick={() => { resetForm(); setEditId(null); setModal(true); }}>➕ Nouvel Achat</button>
            </div>
            <div className="table-container">
                {data.length === 0 ? <EmptyState icon="🛍️" message="Aucun achat enregistré" /> : (
                    <table>
                        <thead><tr><th>Date</th><th>Syndicat</th><th>Fournisseur</th><th>Montant</th><th>Année</th><th>Actions</th></tr></thead>
                        <tbody>
                            {data.map((a) => (
                                <tr key={a.id_achat}>
                                    <td>{new Date(a.date_achat).toLocaleDateString('fr-FR')}</td>
                                    <td>{a.nom_syndicat}</td>
                                    <td><strong>{a.nom_fournisseur}</strong></td>
                                    <td>{parseFloat(a.montant).toLocaleString('fr-FR')} DH</td>
                                    <td>{a.annee}</td>
                                    <td>
                                        <div className="btn-group">
                                            <button className="btn btn-sm btn-secondary" onClick={() => { setForm({ ...a, date_achat: a.date_achat.split('T')[0] }); setEditId(a.id_achat); setModal(true); }}>✏️</button>
                                            <button className="btn btn-sm btn-danger" onClick={async () => { if (confirm('Supprimer ?')) { await api.deleteAchat(a.id_achat); load(); } }}>🗑️</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
            {modal && (
                <Modal title={editId ? 'Modifier Achat' : 'Nouvel Achat'} onClose={() => setModal(false)}
                    footer={<><button className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button>
                        <button className="btn btn-primary" onClick={handleSubmit}>💾 Enregistrer</button></>}>
                    <div className="form-row">
                        {isAdmin && !editId && (
                            <div className="form-group"><label className="form-label">Syndicat *</label>
                                <select className="form-select" value={form.id_syndicat} onChange={(e) => setForm({ ...form, id_syndicat: e.target.value })}>
                                    <option value="">-- Choisir --</option>
                                    {syndicats.map(s => <option key={s.id_syndicat} value={s.id_syndicat}>{s.nom}</option>)}
                                </select></div>
                        )}
                        {isSyndic && !editId && (
                            <div className="form-group"><label className="form-label">Syndicat *</label>
                                <input className="form-input" value={syndicats.find(s => s.id_syndicat === user.id_syndicat)?.nom || ''} disabled />
                            </div>
                        )}
                        <div className="form-group"><label className="form-label">Exercice *</label>
                            <select className="form-select" value={form.id_exercice} onChange={(e) => setForm({ ...form, id_exercice: e.target.value })}>
                                <option value="">-- Choisir --</option>
                                {exercices.map(e => <option key={e.id_exercice} value={e.id_exercice}>{e.annee}</option>)}
                            </select></div>
                    </div>
                    <div className="form-group"><label className="form-label">Fournisseur *</label>
                        <select className="form-select" value={form.id_fournisseur} onChange={(e) => setForm({ ...form, id_fournisseur: e.target.value })}>
                            <option value="">-- Choisir --</option>
                            {fournisseurs.map(f => <option key={f.id_fournisseur} value={f.id_fournisseur}>{f.nom}</option>)}
                        </select></div>
                    <div className="form-row">
                        <div className="form-group"><label className="form-label">Montant (DH) *</label>
                            <input type="number" step="0.01" className="form-input" value={form.montant} onChange={(e) => setForm({ ...form, montant: e.target.value })} /></div>
                        <div className="form-group"><label className="form-label">Date *</label>
                            <input type="date" className="form-input" value={form.date_achat} onChange={(e) => setForm({ ...form, date_achat: e.target.value })} /></div>
                    </div>
                </Modal>
            )}
        </div>
    );
}
