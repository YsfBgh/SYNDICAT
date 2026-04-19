import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
    const { login } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await login(email, password);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-card">
                <div className="logo-section">
                    <div className="logo-icon">SP</div>
                    <h2>SyndicPro</h2>
                    <p>Gestion de Syndic & Copropriété</p>
                </div>
                {error && <div className="error-message">{error}</div>}
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Email</label>
                        <input id="login-email" type="email" className="form-input" value={email}
                            onChange={(e) => setEmail(e.target.value)} placeholder="admin@syndicat.com" required />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Mot de passe</label>
                        <input id="login-password" type="password" className="form-input" value={password}
                            onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
                    </div>
                    <button id="login-submit" type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? '⏳ Connexion...' : '🔐 Se connecter'}
                    </button>
                </form>
            </div>
        </div>
    );
}
