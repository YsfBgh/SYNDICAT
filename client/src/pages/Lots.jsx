import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal, Loading, EmptyState } from '../components/Shared';

export default function Lots() {
    const { user } = useAuth();
    const canManage = ['ADMIN', 'SYNDIC'].includes(user?.role);
    const [data, setData] = useState([]);
    const [syndicats, setSyndicats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [editId, setEditId] = useState(null);
    const [form, setForm] = useState({ id_syndicat: '', numero_lot: '', type_lot: '', superficie: '', quote_part: '' });

    const load = async () => {
        setLoading(true);
        try {
            const [l, s] = await Promise.all([api.getLots(), api.getSyndicats()]);
            setData(l); setSyndicats(s);
        } catch (err) { console.error(err); }
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const resetForm = () => setForm({ id_syndicat: '', numero_lot: '', type_lot: '', superficie: '', quote_part: '' });

    const handleSubmit = async () => {
        try {
            if (editId) await api.updateLot(editId, form);
            else await api.createLot(form);
            setModal(false); resetForm(); setEditId(null); load();
        } catch (err) { alert(err.message); }
    };

    const handleEdit = (l) => {
        setForm({ id_syndicat: l.id_syndicat, numero_lot: l.numero_lot || '', type_lot: l.type_lot || '', superficie: l.superficie || '', quote_part: l.quote_part });
        setEditId(l.id_lot); setModal(true);
    };

    const handleDelete = async (id) => {
        if (!confirm('Supprimer ce lot ?')) return;
        try { await api.deleteLot(id); load(); } catch (err) { alert(err.message); }
    };

    if (loading) return <Loading />;

    return (
        <div>
            <div className="page-header">
                <h2>🏠 Lots</h2>
                {canManage && (
                    <button className="btn btn-primary" onClick={() => { resetForm(); setEditId(null); setModal(true); }}>➕ Nouveau Lot</button>
                )}
            </div>
            <div className="table-container">
                {data.length === 0 ? <EmptyState icon="🏠" message="Aucun lot" /> : (
                    <table>
                        <thead><tr><th>N° Lot</th><th>Type</th><th>Syndicat</th><th>Superficie</th><th>Quote-part</th>{canManage && <th>Actions</th>}</tr></thead>
                        <tbody>
                            {data.map((l) => (
                                <tr key={l.id_lot}>
                                    <td><strong>{l.numero_lot}</strong></td><td>{l.type_lot}</td><td>{l.nom_syndicat}</td>
                                    <td>{l.superficie ? `${l.superficie} m²` : '—'}</td><td>{l.quote_part}</td>
                                    {canManage && (
                                        <td>
                                            <div className="btn-group">
                                                <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(l)}>✏️</button>
                                                <button className="btn btn-sm btn-danger" onClick={() => handleDelete(l.id_lot)}>🗑️</button>
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
            {modal && canManage && (
                <Modal title={editId ? 'Modifier Lot' : 'Nouveau Lot'} onClose={() => setModal(false)}
                    footer={<><button className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button>
                        <button className="btn btn-primary" onClick={handleSubmit}>💾 Enregistrer</button></>}>
                    {!editId && <div className="form-group"><label className="form-label">Syndicat *</label>
                        <select className="form-select" value={form.id_syndicat} onChange={(e) => setForm({ ...form, id_syndicat: e.target.value })}>
                            <option value="">-- Choisir --</option>
                            {syndicats.map(s => <option key={s.id_syndicat} value={s.id_syndicat}>{s.nom}</option>)}
                        </select></div>}
                    <div className="form-row">
                        <div className="form-group"><label className="form-label">N° Lot</label>
                            <input className="form-input" value={form.numero_lot} onChange={(e) => setForm({ ...form, numero_lot: e.target.value })} /></div>
                        <div className="form-group"><label className="form-label">Type</label>
                            <select className="form-select" value={form.type_lot} onChange={(e) => setForm({ ...form, type_lot: e.target.value })}>
                                <option value="">-- Choisir --</option>
                                <option value="Appartement">Appartement</option><option value="Commerce">Commerce</option>
                                <option value="Parking">Parking</option><option value="Cave">Cave</option><option value="Bureau">Bureau</option>
                            </select></div>
                    </div>
                    <div className="form-row">
                        <div className="form-group"><label className="form-label">Superficie (m²)</label>
                            <input type="number" className="form-input" value={form.superficie} onChange={(e) => setForm({ ...form, superficie: e.target.value })} /></div>
                        <div className="form-group"><label className="form-label">Quote-part *</label>
                            <input type="number" step="0.00001" className="form-input" value={form.quote_part} onChange={(e) => setForm({ ...form, quote_part: e.target.value })} /></div>
                    </div>
                </Modal>
            )}
        </div>
    );
}
