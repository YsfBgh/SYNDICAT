import {
  ArrowDown,
  Braces,
  CheckCircle2,
  Database,
  KeyRound,
  Layers3,
  LockKeyhole,
  Mail,
  Route,
  Server,
  ShieldCheck,
  Workflow,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

const flowSteps = [
  {
    title: 'Interface React',
    text: 'User kaydkhel email/password f /login. React kayvalidi required fields w kay3ayet l AuthContext.',
    api: 'Login.jsx -> AuthContext.login()',
  },
  {
    title: 'Client HTTP',
    text: 'authService kaysift JSON b fetch. Ila route public, token ma kaytzadch.',
    api: 'POST /api/auth/login',
  },
  {
    title: 'Proxy Vite',
    text: 'F dev, Vite kayproxy /api vers backend JEE 3la port 5000.',
    api: 'localhost:5173/api -> localhost:5000/api',
  },
  {
    title: 'Resource JAX-RS',
    text: 'AuthResource kaystقبل request JSON w kaydelegui l AuthService.',
    api: 'AuthResource.login(LoginRequest)',
  },
  {
    title: 'Service metier',
    text: 'AuthService kaycheck status, password BCrypt, verification OTP, puis kaycreayi JWT.',
    api: 'AuthService.login()',
  },
  {
    title: 'Repository JDBC',
    text: 'UserRepository kaykhdem b PreparedStatement باش query تكون safe.',
    api: 'SELECT * FROM users WHERE LOWER(email) = ?',
  },
  {
    title: 'PostgreSQL',
    text: 'DB katrje3 user, password_hash, role, verified, status. Backend kayrje3 token + user.',
    api: 'users, otp_challenges, invitations',
  },
];

const layers = [
  ['Browser', 'React + Vite SPA', 'Pages, forms, routing, localStorage session.'],
  ['API client', 'apiClient.js', 'JSON fetch, errors, Authorization Bearer token.'],
  ['Security', 'AuthFilter + JwtService', 'Public paths, JWT verification, user injection.'],
  ['Controller', 'JAX-RS Resources', '1 endpoint HTTP kaydelegui l service.'],
  ['Service', 'Business rules', 'Login, OTP, invitations, paiements, appels de fonds.'],
  ['Repository', 'JDBC repositories', 'Prepared statements, mapping ResultSet -> model.'],
  ['Database', 'PostgreSQL', 'Tables users, residences, lots, appels, paiements, finances.'],
];

const authApis = [
  ['POST', '/api/auth/login', 'Connexion email/password. Retourne JWT ou requiresVerification.'],
  ['POST', '/api/auth/register', 'Creation compte SYNDIC puis OTP REGISTER.'],
  ['POST', '/api/auth/verify-otp', 'Valide OTP REGISTER/LOGIN et active verified=true.'],
  ['POST', '/api/auth/resend-otp', 'Renvoie OTP REGISTER.'],
  ['POST', '/api/auth/request-password-reset', 'Cree OTP RESET_PASSWORD.'],
  ['POST', '/api/auth/reset-password', 'Consomme OTP et change password_hash.'],
  ['POST', '/api/auth/activate-invitation', 'Cree compte COPROPRIETAIRE depuis token invitation.'],
  ['GET', '/api/auth/me', 'Route privee: retourne user courant depuis JWT.'],
];

const dataApis = [
  ['/api/app-data', 'Charge dashboard complet apres authentification.'],
  ['/api/residences', 'Liste/creation residences.'],
  ['/api/lots', 'Liste/creation lots.'],
  ['/api/appels', 'Liste/creation appels de fonds.'],
  ['/api/paiements', 'Liste/enregistrement paiements.'],
  ['/api/invitations', 'Liste/creation invitations coproprietaires.'],
];

const databaseTables = [
  ['users', 'Comptes: email, role, password_hash, verified, status.'],
  ['otp_challenges', 'Codes OTP hashes, purpose, expiration, used.'],
  ['residences', 'Residences gerees par syndic.'],
  ['lots', 'Lots, surface, quote_part, proprietaire.'],
  ['appels', 'Appels de fonds globaux.'],
  ['paiements', 'Paiements coproprietaires.'],
  ['banques / caisses', 'Tresorerie par residence.'],
  ['invitations', 'Token pour activation coproprietaire.'],
  ['audit_logs', 'Historique actions importantes.'],
];

function FlowRail({ active }) {
  return (
    <div className="architecture-flow" aria-label="Flux anime systeme">
      <span className="flow-pulse" style={{ left: `calc(5% + ${active * 15}%)` }} />
      {flowSteps.map((step, index) => (
        <article className={`flow-node ${active === index ? 'active' : ''}`} key={step.title}>
          <span className="flow-index">{index + 1}</span>
          <strong>{step.title}</strong>
          <p>{step.text}</p>
          <code>{step.api}</code>
        </article>
      ))}
    </div>
  );
}

function StackLayer({ layer, index, active }) {
  const [name, title, body] = layer;
  return (
    <article className={`stack-layer ${active ? 'active' : ''}`} style={{ '--delay': `${index * 80}ms` }}>
      <span>{name}</span>
      <div>
        <strong>{title}</strong>
        <p>{body}</p>
      </div>
    </article>
  );
}

export default function ArchitectureSysteme() {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveStep((current) => (current + 1) % flowSteps.length);
    }, 1900);
    return () => window.clearInterval(timer);
  }, []);

  const activeInfo = useMemo(() => flowSteps[activeStep], [activeStep]);

  return (
    <main className="architecture-page">
      <section className="architecture-hero">
        <nav className="architecture-nav">
          <Link className="brand" to="/login">
            <span className="brand-mark">SP</span>
            <span>
              <strong>SyndicPro</strong>
              <small>Architecture systeme</small>
            </span>
          </Link>
          <div>
            <a href="#apis">APIs</a>
            <a href="#database">Database</a>
            <Link to="/login">Login</Link>
          </div>
        </nav>

        <div className="architecture-hero-grid">
          <div>
            <span className="kicker">A a Z technique</span>
            <h1>Comment SyndicPro fonctionne, du navigateur jusqu'a PostgreSQL.</h1>
            <p>
              Cette vue montre le vrai flux de l'application actuelle: React/Vite,
              backend JEE/Jakarta REST, JWT, OTP, repositories JDBC et PostgreSQL.
            </p>
            <div className="architecture-hero-actions">
              <a className="btn btn-primary" href="#flow">
                <Workflow size={18} />
                Voir le flux anime
              </a>
              <a className="btn btn-secondary" href="#security">
                <ShieldCheck size={18} />
                Security & OTP
              </a>
            </div>
          </div>

          <div className="architecture-live-panel" aria-live="polite">
            <span className="live-label">Etape active</span>
            <strong>{activeStep + 1}. {activeInfo.title}</strong>
            <p>{activeInfo.text}</p>
            <code>{activeInfo.api}</code>
          </div>
        </div>
      </section>

      <section className="architecture-section" id="flow">
        <div className="architecture-section-head">
          <span className="kicker">Animation requete</span>
          <h2>Flux complet: login, API, service, DB, session</h2>
          <p>
            Le point bleu represente une requete qui part du formulaire, traverse
            les couches backend, puis revient avec une reponse JSON.
          </p>
        </div>
        <FlowRail active={activeStep} />
      </section>

      <section className="architecture-section architecture-split">
        <div>
          <span className="kicker">Architecture logique</span>
          <h2>Les couches du systeme</h2>
          <p>
            Le projet suit une separation simple: UI, client HTTP, security,
            controller, service, repository, database. Les controllers ne parlent
            pas directement a la DB.
          </p>
          <div className="stack-legend">
            <span><CheckCircle2 size={16} /> Frontend public</span>
            <span><CheckCircle2 size={16} /> Backend protege par JWT</span>
            <span><CheckCircle2 size={16} /> PostgreSQL comme source de verite</span>
          </div>
        </div>
        <div className="stack-map">
          {layers.map((layer, index) => (
            <StackLayer key={layer[0]} layer={layer} index={index} active={index === Math.min(activeStep, layers.length - 1)} />
          ))}
        </div>
      </section>

      <section className="architecture-section" id="apis">
        <div className="architecture-section-head">
          <span className="kicker">Contrats HTTP</span>
          <h2>APIs qui font tourner la page login et l'application</h2>
        </div>
        <div className="api-grid">
          <article>
            <div className="api-title"><LockKeyhole size={20} /><strong>Auth APIs</strong></div>
            <div className="api-list">
              {authApis.map(([method, path, desc]) => (
                <div className="api-row" key={path}>
                  <code>{method}</code>
                  <span>{path}</span>
                  <p>{desc}</p>
                </div>
              ))}
            </div>
          </article>
          <article>
            <div className="api-title"><Route size={20} /><strong>Application APIs</strong></div>
            <div className="api-list">
              {dataApis.map(([path, desc]) => (
                <div className="api-row" key={path}>
                  <code>GET/POST</code>
                  <span>{path}</span>
                  <p>{desc}</p>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>

      <section className="architecture-section architecture-three" id="security">
        <article>
          <ShieldCheck size={25} />
          <h3>JWT security</h3>
          <p>
            Apres login success, backend cree un JWT signe par `JWT_SECRET`.
            Frontend le garde dans localStorage et l'envoie dans Authorization.
          </p>
        </article>
        <article>
          <KeyRound size={25} />
          <h3>OTP</h3>
          <p>
            OTP = 6 chiffres, hash BCrypt dans `otp_challenges`, expiration 10
            minutes, usage unique via `used=true`.
          </p>
        </article>
        <article>
          <Mail size={25} />
          <h3>Email</h3>
          <p>
            Les OTP sont envoyes par SMTP. Si SMTP n'est pas configure,
            inscription/reset/OTP bloquent volontairement.
          </p>
        </article>
      </section>

      <section className="architecture-section architecture-split" id="database">
        <div>
          <span className="kicker">PostgreSQL</span>
          <h2>Tables principales utilisees maintenant</h2>
          <p>
            Le backend JEE actuel cree et utilise des tables orientees MVP. La
            connexion DB vient de `backend-jee/.env` ou des variables systeme.
          </p>
          <div className="database-chip">
            <Database size={18} />
            jdbc:postgresql://localhost:5433/postgres
          </div>
        </div>
        <div className="table-map">
          {databaseTables.map(([table, desc]) => (
            <article key={table}>
              <strong>{table}</strong>
              <p>{desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="architecture-section journey-section">
        <div className="architecture-section-head">
          <span className="kicker">A a Z</span>
          <h2>Scenario login exact</h2>
        </div>
        <ol className="journey-list">
          <li>User ouvre `/login`, React affiche `LoginForm`.</li>
          <li>User submit email/password, `AuthContext.login` appelle `authService.login`.</li>
          <li>`apiClient` envoie JSON vers `POST /api/auth/login` via proxy Vite.</li>
          <li>`AuthResource` recoit `LoginRequest` et appelle `AuthService.login`.</li>
          <li>`UserRepository.findByEmail` execute query SQL sur table `users`.</li>
          <li>Backend verifie `status`, puis compare password avec `BCrypt.checkpw`.</li>
          <li>Si `verified=false`, backend cree OTP et retourne `requiresVerification=true`.</li>
          <li>Si `verified=true`, backend cree JWT et retourne <code>{'{ token, user }'}</code>.</li>
          <li>Frontend sauvegarde session dans `localStorage` et navigue vers `/dashboard`.</li>
          <li>Les prochaines APIs privees envoient `Authorization: Bearer token`.</li>
        </ol>
      </section>

      <section className="architecture-footer">
        <Layers3 size={22} />
        <strong>Resume technique</strong>
        <p>
          React gere l'experience utilisateur, JAX-RS expose les endpoints,
          AuthService applique les regles metier, repositories JDBC parlent a
          PostgreSQL, et JWT garde la session securisee.
        </p>
        <div className="footer-icons">
          <Braces size={18} />
          <ArrowDown size={18} />
          <Server size={18} />
          <ArrowDown size={18} />
          <Database size={18} />
        </div>
      </section>
    </main>
  );
}
