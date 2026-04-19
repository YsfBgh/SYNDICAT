import { useState, useEffect } from 'react';
import api from '../services/api';
import { Modal, Loading, EmptyState } from '../components/Shared';

export default function Exercices() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [form, setForm] = useState({ annee: '', date_debut: '', date_fin: '' });

    const load = () => { setLoading(true); api.getExercices().then(setData).catch(console.error).finally(() => setLoading(false)); };
    useEffect(load, []);

    const handleSubmit = async () => {
        try { await api.createExercice(form); setModal(false); setForm({ annee: '', date_debut: '', date_fin: '' }); load(); }
        catch (err) { alert(err.message); }
    };

    if (loading) return <Loading />;

    return (
        <div>
            <div className="page-header">
                <h2>📅 Exercices Comptables</h2>
                <button className="btn btn-primary" onClick={() => { setForm({ annee: '', date_debut: '', date_fin: '' }); setModal(true); }}>➕ Nouvel Exercice</button>
            </div>
            <div className="table-container">
                {data.length === 0 ? <EmptyState icon="📅" message="Aucun exercice" /> : (
                    <table>
                        <thead><tr><th>Année</th><th>Date début</th><th>Date fin</th><th>Actions</th></tr></thead>
                        <tbody>
                            {data.map((e) => (
                                <tr key={e.id_exercice}>
                                    <td><strong>{e.annee}</strong></td>
                                    <td>{new Date(e.date_debut).toLocaleDateString('fr-FR')}</td>
                                    <td>{new Date(e.date_fin).toLocaleDateString('fr-FR')}</td>
                                    <td><button className="btn btn-sm btn-danger" onClick={async () => { if (confirm('Supprimer ?')) { await api.deleteExercice(e.id_exercice); load(); } }}>🗑️</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
            {modal && (
                <Modal title="Nouvel Exercice" onClose={() => setModal(false)}
                    footer={<><button className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button>
                        <button className="btn btn-primary" onClick={handleSubmit}>💾 Enregistrer</button></>}>
                    <div className="form-group"><label className="form-label">Année *</label>
                        <input type="number" className="form-input" value={form.annee} onChange={(e) => setForm({ ...form, annee: e.target.value })} /></div>
                    <div className="form-row">
                        <div className="form-group"><label className="form-label">Date début *</label>
                            <input type="date" className="form-input" value={form.date_debut} onChange={(e) => setForm({ ...form, date_debut: e.target.value })} /></div>
                        <div className="form-group"><label className="form-label">Date fin *</label>
                            <input type="date" className="form-input" value={form.date_fin} onChange={(e) => setForm({ ...form, date_fin: e.target.value })} /></div>
                    </div>
                </Modal>
            )}
        </div>
    );
}
