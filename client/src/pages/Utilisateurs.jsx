import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal, Loading, EmptyState } from '../components/Shared';

export default function Utilisateurs() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const isSyndic = user?.role === 'SYNDIC';

    const [data, setData] = useState([]);
    const [roles, setRoles] = useState([]);
    const [syndicats, setSyndicats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [editId, setEditId] = useState(null);
    const [form, setForm] = useState({ nom: '', prenom: '', email: '', password: '', id_role: '', id_syndicat: '', statut_compte: 'ACTIF' });

    const load = async () => {
        setLoading(true);
        try {
            const [u, r, s] = await Promise.all([api.getUtilisateurs(), api.getRoles(), api.getSyndicats()]);
            setData(u); setRoles(r); setSyndicats(s);
        } catch (err) { console.error(err); }
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const resetForm = () => {
        setForm({
            nom: '', prenom: '', email: '', password: '',
            id_role: '',
            id_syndicat: isSyndic ? user.id_syndicat : '',
            statut_compte: 'ACTIF'
        });
    };

    const handleSubmit = async () => {
        try {
            if (editId) await api.updateUtilisateur(editId, form);
            else await api.createUtilisateur(form);
            setModal(false); resetForm(); setEditId(null); load();
        } catch (err) { alert(err.message); }
    };

    const handleEdit = (u) => {
        setForm({
            nom: u.nom || '',
            prenom: u.prenom || '',
            email: u.email,
            id_role: u.id_role,
            id_syndicat: u.id_syndicat || '',
            statut_compte: u.statut_compte
        });
        setEditId(u.id_utilisateur);
        setModal(true);
    };

    if (loading) return <Loading />;

    return (
        <div>
            <div className="page-header">
                <h2>👥 Utilisateurs</h2>
                <button className="btn btn-primary" onClick={() => { resetForm(); setEditId(null); setModal(true); }}>➕ Nouvel Utilisateur</button>
            </div>
            <div className="table-container">
                {data.length === 0 ? <EmptyState icon="👥" message="Aucun utilisateur" /> : (
                    <table>
                        <thead><tr><th>Nom</th><th>Email</th><th>Rôle</th><th>Syndicat</th><th>Statut</th><th>Actions</th></tr></thead>
                        <tbody>
                            {data.map((u) => (
                                <tr key={u.id_utilisateur}>
                                    <td><strong>{u.prenom} {u.nom}</strong></td><td>{u.email}</td>
                                    <td><span className="badge badge-info">{u.nom_role}</span></td>
                                    <td>{u.nom_syndicat || '—'}</td>
                                    <td><span className={`badge ${u.statut_compte === 'ACTIF' ? 'badge-success' : 'badge-danger'}`}>{u.statut_compte}</span></td>
                                    <td>
                                        <div className="btn-group">
                                            <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(u)}>✏️</button>
                                            {isAdmin && u.id_utilisateur !== user.id && (
                                                <button className="btn btn-sm btn-danger" onClick={async () => { if (confirm('Supprimer ?')) { await api.deleteUtilisateur(u.id_utilisateur); load(); } }}>🗑️</button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {modal && (
                <Modal title={editId ? 'Modifier Utilisateur' : 'Nouvel Utilisateur'} onClose={() => setModal(false)}
                    footer={<><button className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button>
                        <button className="btn btn-primary" onClick={handleSubmit}>💾 Enregistrer</button></>}>

                    <div className="form-row">
                        <div className="form-group"><label className="form-label">Prénom</label>
                            <input className="form-input" value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} /></div>
                        <div className="form-group"><label className="form-label">Nom</label>
                            <input className="form-input" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} /></div>
                    </div>

                    <div className="form-group"><label className="form-label">Email *</label>
                        <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>

                    {!editId && (
                        <div className="form-group"><label className="form-label">Mot de passe *</label>
                            <input type="password" className="form-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
                    )}

                    <div className="form-row">
                        <div className="form-group"><label className="form-label">Rôle *</label>
                            <select className="form-select" value={form.id_role} onChange={(e) => setForm({ ...form, id_role: e.target.value })}>
                                <option value="">-- Choisir --</option>
                                {roles.filter(r => isAdmin || r.nom_role === 'COPROPRIETAIRE').map(r => (
                                    <option key={r.id_role} value={r.id_role}>{r.nom_role}</option>
                                ))}
                            </select></div>

                        <div className="form-group"><label className="form-label">Statut</label>
                            <select className="form-select" value={form.statut_compte} onChange={(e) => setForm({ ...form, statut_compte: e.target.value })}>
                                <option value="ACTIF">Actif</option><option value="INACTIF">Inactif</option><option value="SUSPENDU">Suspendu</option>
                            </select></div>
                    </div>

                    {isAdmin && (
                        <div className="form-group"><label className="form-label">Syndicat (Résidence)</label>
                            <select className="form-select" value={form.id_syndicat} onChange={(e) => setForm({ ...form, id_syndicat: e.target.value })}>
                                <option value="">Global / Aucun</option>
                                {syndicats.map(s => <option key={s.id_syndicat} value={s.id_syndicat}>{s.nom}</option>)}
                            </select></div>
                    )}

                    {isSyndic && !editId && (
                        <div className="form-group">
                            <label className="form-label">Syndicat (Résidence)</label>
                            <input className="form-input" value={syndicats.find(s => s.id_syndicat === user.id_syndicat)?.nom || ''} disabled />
                        </div>
                    )}
                </Modal>
            )}
        </div>
    );
}
