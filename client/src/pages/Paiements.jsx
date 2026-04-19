import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal, Loading, EmptyState, StatusBadge } from '../components/Shared';

export default function Paiements() {
    const { user } = useAuth();
    const canManage = ['ADMIN', 'SYNDIC'].includes(user?.role);
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [appels, setAppels] = useState([]);
    const [details, setDetails] = useState([]);
    const [users, setUsers] = useState([]);
    const [form, setForm] = useState({ id_detail: '', id_utilisateur: '', mode_paiement: 'VIREMENT', montant: '' });

    const load = async () => {
        setLoading(true);
        try {
            const promises = [api.getPaiements()];
            if (canManage) { promises.push(api.getAppels(), api.getUtilisateurs()); }
            const results = await Promise.all(promises);
            setData(results[0]);
            if (canManage) { setAppels(results[1]); setUsers(results[2]); }
        } catch (err) { console.error(err); }
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const handleAppelChange = async (idAppel) => {
        if (!idAppel) { setDetails([]); return; }
        try {
            const d = await api.getAppelDetails(idAppel);
            setDetails(d.filter(item => item.statut !== 'PAYE'));
        } catch (err) { console.error(err); }
    };

    const handleSubmit = async () => {
        try {
            await api.createPaiement(form);
            setModal(false); setForm({ id_detail: '', id_utilisateur: '', mode_paiement: 'VIREMENT', montant: '' }); load();
        } catch (err) { alert(err.message); }
    };

    const handleAnnuler = async (id) => {
        if (!confirm('Annuler ce paiement ?')) return;
        try { await api.annulerPaiement(id); load(); } catch (err) { alert(err.message); }
    };

    if (loading) return <Loading />;

    return (
        <div>
            <div className="page-header">
                <h2>💳 Paiements</h2>
                {canManage && (
                    <button className="btn btn-primary" onClick={() => setModal(true)}>➕ Nouveau Paiement</button>
                )}
            </div>
            <div className="table-container">
                {data.length === 0 ? <EmptyState icon="💳" message="Aucun paiement" /> : (
                    <table>
                        <thead><tr><th>Date</th><th>Utilisateur</th><th>Lot</th><th>Mode</th><th>Montant</th><th>Statut</th>{canManage && <th>Actions</th>}</tr></thead>
                        <tbody>
                            {data.map((p) => (
                                <tr key={p.id_paiement}>
                                    <td>{new Date(p.date_paiement).toLocaleDateString('fr-FR')}</td>
                                    <td><strong>{p.prenom_utilisateur} {p.nom_utilisateur}</strong></td>
                                    <td>Lot {p.numero_lot}</td>
                                    <td>{p.mode_paiement}</td>
                                    <td>{parseFloat(p.montant).toLocaleString('fr-FR')} DH</td>
                                    <td><StatusBadge status={p.statut} /></td>
                                    {canManage && (
                                        <td>
                                            {p.statut === 'VALIDE' && (
                                                <button className="btn btn-sm btn-danger" onClick={() => handleAnnuler(p.id_paiement)}>Annuler</button>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {modal && canManage && (
                <Modal title="Enregistrer un Paiement" onClose={() => setModal(false)}
                    footer={<><button className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button>
                        <button className="btn btn-primary" onClick={handleSubmit}>💾 Enregistrer</button></>}>
                    <div className="form-group"><label className="form-label">Appel de fonds</label>
                        <select className="form-select" onChange={(e) => handleAppelChange(e.target.value)}>
                            <option value="">-- Choisir l'appel --</option>
                            {appels.map(a => <option key={a.id_appel} value={a.id_appel}>Appel #{a.id_appel} - {a.cotisation_type} ({a.annee})</option>)}
                        </select></div>
                    <div className="form-group"><label className="form-label">Détail (Lot) *</label>
                        <select className="form-select" value={form.id_detail} onChange={(e) => setForm({ ...form, id_detail: e.target.value })}>
                            <option value="">-- Choisir le lot --</option>
                            {details.map(d => <option key={d.id_detail} value={d.id_detail}>Lot {d.numero_lot} - Reste: {d.montant} DH ({d.statut})</option>)}
                        </select></div>
                    <div className="form-group"><label className="form-label">Payé par *</label>
                        <select className="form-select" value={form.id_utilisateur} onChange={(e) => setForm({ ...form, id_utilisateur: e.target.value })}>
                            <option value="">-- Choisir l'utilisateur --</option>
                            {users.map(u => <option key={u.id_utilisateur} value={u.id_utilisateur}>{u.prenom} {u.nom} ({u.nom_role})</option>)}
                        </select></div>
                    <div className="form-row">
                        <div className="form-group"><label className="form-label">Montant (DH) *</label>
                            <input type="number" step="0.01" className="form-input" value={form.montant} onChange={(e) => setForm({ ...form, montant: e.target.value })} /></div>
                        <div className="form-group"><label className="form-label">Mode de paiement</label>
                            <select className="form-select" value={form.mode_paiement} onChange={(e) => setForm({ ...form, mode_paiement: e.target.value })}>
                                <option value="VIREMENT">Virement</option><option value="CHEQUE">Chèque</option>
                                <option value="ESPECES">Espèces</option><option value="PRELEVEMENT">Prélèvement</option>
                            </select></div>
                    </div>
                </Modal>
            )}
        </div>
    );
}
