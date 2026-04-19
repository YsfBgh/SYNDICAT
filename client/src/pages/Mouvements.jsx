import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal, Loading, EmptyState, StatusBadge } from '../components/Shared';

export default function Mouvements() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const isSyndic = user?.role === 'SYNDIC';

    const [data, setData] = useState([]);
    const [syndicats, setSyndicats] = useState([]);
    const [exercices, setExercices] = useState([]);
    const [banques, setBanques] = useState([]);
    const [caisses, setCaisses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [targetType, setTargetType] = useState('BANQUE'); // 'BANQUE' or 'CAISSE'
    const [form, setForm] = useState({ id_syndicat: '', id_exercice: '', id_banque: '', id_caisse: '', type: 'ENTREE', montant: '', origine: '' });

    const load = async () => {
        setLoading(true);
        try {
            const [m, s, e, b, c] = await Promise.all([
                api.getMouvements(), api.getSyndicats(), api.getExercices(), api.getBanques(), api.getCaisses()
            ]);
            setData(m); setSyndicats(s); setExercices(e); setBanques(b); setCaisses(c);
        } catch (err) { console.error(err); }
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const resetForm = () => setForm({
        id_syndicat: isSyndic ? user.id_syndicat : '',
        id_exercice: '',
        id_banque: '',
        id_caisse: '',
        type: 'ENTREE',
        montant: '',
        origine: ''
    });

    const handleSubmit = async () => {
        try {
            const payload = { ...form };
            if (targetType === 'BANQUE') payload.id_caisse = null;
            else payload.id_banque = null;

            await api.createMouvement(payload);
            setModal(false); resetForm(); load();
        } catch (err) { alert(err.message); }
    };

    if (loading) return <Loading />;

    return (
        <div>
            <div className="page-header">
                <h2>🔄 Mouvements Financiers</h2>
                <button className="btn btn-primary" onClick={() => { resetForm(); setModal(true); }}>➕ Nouveau Mouvement</button>
            </div>
            <div className="table-container">
                {data.length === 0 ? <EmptyState icon="🔄" message="Aucun mouvement" /> : (
                    <table>
                        <thead><tr><th>Date</th><th>Syndicat</th><th>Source</th><th>Type</th><th>Montant</th><th>Origine</th></tr></thead>
                        <tbody>
                            {data.map((m) => (
                                <tr key={m.id_mouvement}>
                                    <td>{new Date(m.date_mouvement).toLocaleDateString('fr-FR')}</td>
                                    <td>{m.nom_syndicat}</td>
                                    <td><strong>{m.nom_banque || m.type_caisse}</strong> <small className="text-muted">({m.id_banque ? 'Banque' : 'Caisse'})</small></td>
                                    <td><StatusBadge status={m.type} /></td>
                                    <td>{parseFloat(m.montant).toLocaleString('fr-FR')} DH</td>
                                    <td>{m.origine}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {modal && (
                <Modal title="Nouveau Mouvement Financier" onClose={() => setModal(false)}
                    footer={<><button className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button>
                        <button className="btn btn-primary" onClick={handleSubmit}>💾 Enregistrer</button></>}>
                    <div className="form-row">
                        {isAdmin && (
                            <div className="form-group"><label className="form-label">Syndicat *</label>
                                <select className="form-select" value={form.id_syndicat} onChange={(e) => setForm({ ...form, id_syndicat: e.target.value })}>
                                    <option value="">-- Choisir --</option>
                                    {syndicats.map(s => <option key={s.id_syndicat} value={s.id_syndicat}>{s.nom}</option>)}
                                </select></div>
                        )}
                        {isSyndic && (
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
                    <div className="form-group"><label className="form-label">Type de mouvement *</label>
                        <select className="form-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                            <option value="ENTREE">Entrée (+) </option><option value="SORTIE">Sortie (-)</option>
                        </select></div>
                    <div className="form-group"><label className="form-label">Cible *</label>
                        <div className="btn-group mb-1">
                            <button className={`btn btn-sm ${targetType === 'BANQUE' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTargetType('BANQUE')}>🏦 Banque</button>
                            <button className={`btn btn-sm ${targetType === 'CAISSE' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTargetType('CAISSE')}>🗃️ Caisse</button>
                        </div>
                        {targetType === 'BANQUE' ? (
                            <select className="form-select" value={form.id_banque} onChange={(e) => setForm({ ...form, id_banque: e.target.value })}>
                                <option value="">-- Choisir la banque --</option>
                                {banques.filter(b => b.id_syndicat == form.id_syndicat).map(b => <option key={b.id_banque} value={b.id_banque}>{b.nom_banque} ({b.rib})</option>)}
                            </select>
                        ) : (
                            <select className="form-select" value={form.id_caisse} onChange={(e) => setForm({ ...form, id_caisse: e.target.value })}>
                                <option value="">-- Choisir la caisse --</option>
                                {caisses.filter(c => c.id_syndicat == form.id_syndicat).map(c => <option key={c.id_caisse} value={c.id_caisse}>{c.type_caisse}</option>)}
                            </select>
                        )}
                    </div>
                    <div className="form-row">
                        <div className="form-group"><label className="form-label">Montant (DH) *</label>
                            <input type="number" step="0.01" className="form-input" value={form.montant} onChange={(e) => setForm({ ...form, montant: e.target.value })} /></div>
                        <div className="form-group"><label className="form-label">Origine / Justificatif</label>
                            <input className="form-input" value={form.origine} onChange={(e) => setForm({ ...form, origine: e.target.value })} placeholder="Ex: Paiement Cotisation, Achat matériel..." /></div>
                    </div>
                </Modal>
            )}
        </div>
    );
}
