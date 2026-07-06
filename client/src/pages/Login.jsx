import {
  ArrowRight,
  Building2,
  CheckCircle2,
  CircleCheck,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const initialSignup = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  city: 'Tanger',
  role: 'SYNDIC',
  acceptTerms: false,
};

function Field({ label, icon: Icon, children, hint }) {
  return (
    <label className="auth-field">
      <span>{label}</span>
      <span className="input-shell">
        {Icon && <Icon size={18} />}
        {children}
      </span>
      {hint && <small>{hint}</small>}
    </label>
  );
}

function AuthStepper({ steps, current }) {
  return (
    <div className="auth-stepper">
      {steps.map((step, index) => (
        <div className={index <= current ? 'active' : ''} key={step}>
          <span>{index < current ? <CircleCheck size={15} /> : index + 1}</span>
          <strong>{step}</strong>
        </div>
      ))}
    </div>
  );
}

function PasswordInput({ value, onChange, placeholder = 'Mot de passe' }) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        minLength={6}
      />
      <button className="inline-icon" type="button" onClick={() => setVisible((next) => !next)} aria-label="Afficher le mot de passe">
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </>
  );
}

function AuthShell({ children, mode }) {
  const proof = [
    'Espace syndic securise',
    'Coproprietaires crees par invitation du syndic',
    'Pret pour JWT et endpoints JEE',
  ];

  return (
    <main className="login-screen auth-screen">
      <section className="login-hero auth-hero">
        <div className="brand brand-large">
          <span className="brand-mark">SP</span>
          <span>
            <strong>SyndicPro</strong>
            <small>Gestion de copropriete Maroc</small>
          </span>
        </div>
        <h1>Acces securise pour syndics et coproprietaires.</h1>
        <p>
          Connexion syndic, invitation coproprietaire et
          recuperation de compte sont branches sur le backend JEE.
        </p>
        <div className="login-proof-grid">
          {proof.map((item) => (
            <span key={item}><CheckCircle2 size={18} /> {item}</span>
          ))}
        </div>
        <div className="auth-api-card">
          <span className="kicker">Contrats API prevus</span>
          <code>POST /api/auth/login</code>
          <code>POST /api/auth/register</code>
          <code>POST /api/auth/verify-otp</code>
          <code>POST /api/auth/reset-password</code>
          <Link className="auth-architecture-link" to="/architecture-systeme">Voir architecture animee</Link>
        </div>
      </section>

      <section className="login-panel auth-panel">
        <nav className="auth-tabs" aria-label="Navigation authentification">
          <Link className={mode === 'login' ? 'active' : ''} to="/login">Connexion</Link>
          <Link className={mode === 'signup' ? 'active' : ''} to="/signup">Inscription</Link>
          <Link className={mode === 'forgot' ? 'active' : ''} to="/forgot-password">Recuperation</Link>
        </nav>
        {children}
      </section>
    </main>
  );
}

function LoginForm() {
  const navigate = useNavigate();
  const { login, verifyOtp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(0);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await login({ email, password });
      if (result.requiresVerification) {
        setPendingEmail(result.email);
        setStep(1);
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const verifyExisting = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await verifyOtp({ email: pendingEmail, code: otp });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-flow">
      <div>
        <span className="kicker">Workspace securise</span>
        <h2>Se connecter</h2>
        <p>Utilise ton email professionnel et ton mot de passe.</p>
      </div>

      {step === 0 ? (
        <form onSubmit={submit}>
          <Field label="Email" icon={Mail}>
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
          </Field>
          <Field label="Mot de passe" icon={LockKeyhole}>
            <PasswordInput value={password} onChange={setPassword} />
          </Field>
          <div className="auth-row">
            <label className="check-line"><input type="checkbox" defaultChecked /> Garder la session</label>
            <Link to="/forgot-password">Mot de passe oublie ?</Link>
          </div>
          {error && <div className="form-error">{error}</div>}
          <button className="btn btn-primary btn-full" type="submit" disabled={loading}>
            {loading ? 'Verification...' : 'Connexion'}
            <ArrowRight size={18} />
          </button>
        </form>
      ) : (
        <form onSubmit={verifyExisting}>
          <div className="otp-card">
            <ShieldCheck size={22} />
            <div>
              <strong>Verification requise</strong>
              <span>Un code de verification a ete envoye a {pendingEmail}.</span>
            </div>
          </div>
          <Field label="Code OTP" icon={KeyRound}>
            <input value={otp} onChange={(event) => setOtp(event.target.value)} inputMode="numeric" placeholder="000000" />
          </Field>
          {error && <div className="form-error">{error}</div>}
          <button className="btn btn-primary btn-full" type="submit" disabled={loading}>
            {loading ? 'Verification...' : 'Valider le code'}
            <ArrowRight size={18} />
          </button>
          <button className="btn btn-secondary btn-full" type="button" onClick={() => setStep(0)}>
            Retour
          </button>
        </form>
      )}
    </div>
  );
}

function SignupForm() {
  const navigate = useNavigate();
  const { register, verifyOtp, resendOtp } = useAuth();
  const [data, setData] = useState(initialSignup);
  const [step, setStep] = useState(0);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const update = (key, value) => setData((current) => ({ ...current, [key]: value }));

  const submitSignup = async (event) => {
    event.preventDefault();
    setError('');
    if (!data.fullName || !data.email || data.password.length < 8) {
      setError('Complete le nom, email et un mot de passe de 8 caracteres minimum.');
      return;
    }
    if (!data.acceptTerms) {
      setError("Accepte les conditions d'utilisation pour continuer.");
      return;
    }
    setLoading(true);
    try {
      const { acceptTerms, ...registerPayload } = data;
      await register(registerPayload);
      setStep(1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const submitOtp = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await verifyOtp({ email: data.email, code: otp });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-flow">
      <div>
        <span className="kicker">Creation compte</span>
        <h2>Creer mon compte syndic</h2>
        <p>Le syndic gere ses residences, lots, appels de fonds et invitations coproprietaires.</p>
      </div>

      <AuthStepper steps={['Compte syndic', 'Verification OTP']} current={step} />

      {step === 0 && (
        <form onSubmit={submitSignup}>
          <Field label="Nom complet" icon={UserRound}>
            <input value={data.fullName} onChange={(event) => update('fullName', event.target.value)} required />
          </Field>
          <Field label="Email professionnel" icon={Mail}>
            <input value={data.email} onChange={(event) => update('email', event.target.value)} type="email" required />
          </Field>
          <Field label="Telephone" icon={Phone}>
            <input value={data.phone} onChange={(event) => update('phone', event.target.value)} required />
          </Field>
          <Field label="Ville" icon={Building2}>
            <select value={data.city} onChange={(event) => update('city', event.target.value)}>
              <option>Tanger</option>
              <option>Casablanca</option>
              <option>Rabat</option>
              <option>Fes</option>
              <option>Marrakech</option>
            </select>
          </Field>
          <Field label="Mot de passe" icon={LockKeyhole} hint="Minimum 8 caracteres pour la version finale.">
            <PasswordInput value={data.password} onChange={(value) => update('password', value)} />
          </Field>
          <div className="otp-card">
            <ShieldCheck size={22} />
            <div>
              <strong>Important</strong>
              <span>Un coproprietaire ne cree pas son compte ici. Le syndic l'invite depuis son espace.</span>
            </div>
          </div>
          <label className="check-line">
            <input checked={data.acceptTerms} onChange={(event) => update('acceptTerms', event.target.checked)} type="checkbox" />
            J'accepte les conditions d'utilisation SyndicPro.
          </label>
          {error && <div className="form-error">{error}</div>}
          <button className="btn btn-primary btn-full" type="submit" disabled={loading}>
            {loading ? 'Creation...' : 'Creer le compte syndic'}
            <ArrowRight size={18} />
          </button>
        </form>
      )}

      {step === 1 && (
        <form onSubmit={submitOtp}>
          <div className="otp-card">
            <ShieldCheck size={22} />
            <div>
              <strong>Verification email et telephone</strong>
              <span>Code envoye a {data.email}. Verifie ta boite email.</span>
            </div>
          </div>
          <Field label="Code de verification" icon={KeyRound}>
            <input value={otp} onChange={(event) => setOtp(event.target.value)} inputMode="numeric" placeholder="000000" required />
          </Field>
          {error && <div className="form-error">{error}</div>}
          <div className="auth-actions">
            <button className="btn btn-secondary" type="button" onClick={() => resendOtp({ email: data.email })}>Renvoyer</button>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Activation...' : 'Activer workspace'}
              <ArrowRight size={18} />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function ForgotPasswordForm() {
  const navigate = useNavigate();
  const { requestPasswordReset, resetPassword } = useAuth();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const request = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await requestPasswordReset(email);
      setStep(1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const reset = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await resetPassword({ email, code, password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-flow">
      <div>
        <span className="kicker">Recuperation</span>
        <h2>Mot de passe oublie</h2>
        <p>Un code de verification est demande avant de definir un nouveau mot de passe.</p>
      </div>
      <AuthStepper steps={['Email', 'Code OTP', 'Nouveau mot de passe']} current={step === 0 ? 0 : 2} />
      {step === 0 ? (
        <form onSubmit={request}>
          <Field label="Email du compte" icon={Mail}>
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
          </Field>
          {error && <div className="form-error">{error}</div>}
          <button className="btn btn-primary btn-full" disabled={loading} type="submit">
            {loading ? 'Envoi...' : 'Envoyer le code'}
            <ArrowRight size={18} />
          </button>
        </form>
      ) : (
        <form onSubmit={reset}>
          <div className="otp-card">
            <KeyRound size={22} />
            <div>
              <strong>Code de securite</strong>
              <span>Consulte ta boite email pour recuperer le code.</span>
            </div>
          </div>
          <Field label="Code OTP" icon={KeyRound}>
            <input value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" placeholder="000000" required />
          </Field>
          <Field label="Nouveau mot de passe" icon={LockKeyhole}>
            <PasswordInput value={password} onChange={setPassword} />
          </Field>
          {error && <div className="form-error">{error}</div>}
          <button className="btn btn-primary btn-full" disabled={loading} type="submit">
            {loading ? 'Mise a jour...' : 'Reinitialiser et entrer'}
            <ArrowRight size={18} />
          </button>
        </form>
      )}
    </div>
  );
}

function InvitationForm() {
  const navigate = useNavigate();
  const { token = '' } = useParams();
  const { activateInvitation } = useAuth();
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await activateInvitation({ token, fullName, password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-flow">
      <div>
        <span className="kicker">Invitation coproprietaire</span>
        <h2>Activer mon acces</h2>
        <p>Le lien d'invitation rattache le compte au lot et a la residence definis par le syndic.</p>
      </div>
      <div className="otp-card">
        <Mail size={22} />
        <div>
          <strong>Lien detecte</strong>
          <span>Token invitation: {token}</span>
        </div>
      </div>
      <form onSubmit={submit}>
        <Field label="Nom complet" icon={UserRound}>
          <input value={fullName} onChange={(event) => setFullName(event.target.value)} required />
        </Field>
        <Field label="Mot de passe" icon={LockKeyhole}>
          <PasswordInput value={password} onChange={setPassword} />
        </Field>
        {error && <div className="form-error">{error}</div>}
        <button className="btn btn-primary btn-full" disabled={loading} type="submit">
          {loading ? 'Activation...' : 'Activer mon portail'}
          <ArrowRight size={18} />
        </button>
      </form>
    </div>
  );
}

export default function Login({ mode = 'login' }) {
  const content = useMemo(() => {
    if (mode === 'signup') return <SignupForm />;
    if (mode === 'forgot') return <ForgotPasswordForm />;
    if (mode === 'invitation') return <InvitationForm />;
    return <LoginForm />;
  }, [mode]);

  return <AuthShell mode={mode}>{content}</AuthShell>;
}
