import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal, Loading, EmptyState } from '../components/Shared';

export default function Depenses() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const isSyndic = user?.role === 'SYNDIC';

    const [data, setData] = useState([]);
    const [syndicats, setSyndicats] = useState([]);
    const [exercices, setExercices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [editId, setEditId] = useState(null);
    const [form, setForm] = useState({ id_syndicat: '', id_exercice: '', montant: '', categorie: '', description: '', date_depense: new Date().toISOString().split('T')[0] });

    const load = async () => {
        setLoading(true);
        try {
            const [d, s, e] = await Promise.all([api.getDepenses(), api.getSyndicats(), api.getExercices()]);
            setData(d); setSyndicats(s); setExercices(e);
        } catch (err) { console.error(err); }
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const resetForm = () => setForm({
        id_syndicat: isSyndic ? user.id_syndicat : '',
        id_exercice: '',
        montant: '',
        categorie: '',
        description: '',
        date_depense: new Date().toISOString().split('T')[0]
    });

    const handleSubmit = async () => {
        try {
            if (editId) await api.updateDepense(editId, form);
            else await api.createDepense(form);
            setModal(false); setEditId(null); load();
        } catch (err) { alert(err.message); }
    };

    if (loading) return <Loading />;

    return (
        <div>
            <div className="page-header">
                <h2>📉 Dépenses</h2>
                <button className="btn btn-primary" onClick={() => { resetForm(); setEditId(null); setModal(true); }}>➕ Nouvelle Dépense</button>
            </div>
            <div className="table-container">
                {data.length === 0 ? <EmptyState icon="📉" message="Aucune dépense" /> : (
                    <table>
                        <thead><tr><th>Date</th><th>Syndicat</th><th>Catégorie</th><th>Montant</th><th>Année</th><th>Actions</th></tr></thead>
                        <tbody>
                            {data.map((d) => (
                                <tr key={d.id_depense}>
                                    <td>{new Date(d.date_depense).toLocaleDateString('fr-FR')}</td>
                                    <td>{d.nom_syndicat}</td>
                                    <td><span className="badge badge-warning">{d.categorie}</span></td>
                                    <td><strong>{parseFloat(d.montant).toLocaleString('fr-FR')} DH</strong></td>
                                    <td>{d.annee}</td>
                                    <td>
                                        <div className="btn-group">
                                            <button className="btn btn-sm btn-secondary" onClick={() => { setForm({ ...d, date_depense: d.date_depense.split('T')[0] }); setEditId(d.id_depense); setModal(true); }}>✏️</button>
                                            <button className="btn btn-sm btn-danger" onClick={async () => { if (confirm('Supprimer ?')) { await api.deleteDepense(d.id_depense); load(); } }}>🗑️</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
            {modal && (
                <Modal title={editId ? 'Modifier Dépense' : 'Nouvelle Dépense'} onClose={() => setModal(false)}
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
                    <div className="form-row">
                        <div className="form-group"><label className="form-label">Montant (DH) *</label>
                            <input type="number" step="0.01" className="form-input" value={form.montant} onChange={(e) => setForm({ ...form, montant: e.target.value })} /></div>
                        <div className="form-group"><label className="form-label">Date *</label>
                            <input type="date" className="form-input" value={form.date_depense} onChange={(e) => setForm({ ...form, date_depense: e.target.value })} /></div>
                    </div>
                    <div className="form-group"><label className="form-label">Catégorie</label>
                        <input className="form-input" value={form.categorie} onChange={(e) => setForm({ ...form, categorie: e.target.value })} placeholder="Ex: Maintenance, Électricité..." /></div>
                    <div className="form-group"><label className="form-label">Description</label>
                        <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                </Modal>
            )}
        </div>
    );
}
