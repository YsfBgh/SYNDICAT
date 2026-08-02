import {
  ArrowRight,
  Banknote,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Download,
  FileCheck2,
  FileArchive,
  FileText,
  Filter,
  Landmark,
  MailPlus,
  Megaphone,
  Plus,
  Power,
  ReceiptText,
  RefreshCw,
  Send,
  Settings2,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Badge,
  MetricCard,
  QuickActionCard,
  SearchBox,
  SectionHeader,
  StatusBadge,
} from "../components/Shared";
import { useAppData } from "../context/AppDataContext";
import { apiFetch, downloadFile } from "../services/apiClient";
import { formatMad } from "../utils/format";

function sum(list, key) {
  return list.reduce((total, item) => total + Number(item[key] || 0), 0);
}

function dateAfter(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function Progress({ value, label }) {
  return (
    <div className="progress-block">
      <div>
        <span>{label}</span>
        <strong>{value}%</strong>
      </div>
      <div className="progress-track">
        <span style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
    </div>
  );
}

function DataTable({
  columns,
  rows,
  emptyTitle = "Aucune donnee disponible",
  emptyBody = "Les informations apparaitront ici apres creation.",
}) {
  return (
    <div className="table-card">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key}>{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="empty-cell">
                <strong>{emptyTitle}</strong>
                <span>{emptyBody}</span>
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={row.id || row.email || row.nom || index}>
                {columns.map((column) => (
                  <td key={column.key}>
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function WorkflowStep({ number, title, body, active }) {
  return (
    <article className={`workflow-step ${active ? "active" : ""}`}>
      <span>{number}</span>
      <div>
        <strong>{title}</strong>
        <p>{body}</p>
      </div>
    </article>
  );
}

export function Dashboard() {
  const { data, refresh } = useAppData();
  const { appels, notifications, organisation, residences } = data;
  const totalBank = sum(residences, "soldeBanque");
  const totalCash = sum(residences, "soldeCaisse");
  const totalDue = sum(residences, "impayes");
  const avgRecovery = residences.length
    ? Math.round(sum(residences, "tauxRecouvrement") / residences.length)
    : 0;
  const topResidences = [...residences]
    .filter((residence) => Number(residence.impayes || 0) > 0)
    .sort((a, b) => Number(b.impayes || 0) - Number(a.impayes || 0))
    .slice(0, 3);
  const upcomingCalls = appels
    .filter(
      (appel) => appel.dateLimite && new Date(appel.dateLimite) >= new Date(),
    )
    .sort((a, b) => new Date(a.dateLimite) - new Date(b.dateLimite))
    .slice(0, 3);

  return (
    <div className="page-stack">
      <SectionHeader
        kicker="Pilotage quotidien"
        title="Portefeuille syndic professionnel"
        actions={
          <button className="btn btn-primary" onClick={refresh}>
            <RefreshCw size={17} /> Actualiser
          </button>
        }
      >
        Conçu pour un cabinet gérant plusieurs copropriétés à Tanger:
        recouvrement, trésorerie, échéances et conformité.
      </SectionHeader>

      <div className="dashboard-hero">
        <div className="hero-copy">
          <span className="kicker">Bonjour, syndic</span>
          <h3>Voici votre tableau de bord synthétique</h3>
          <p>
            Un aperçu immédiat de la trésorerie, des relances à traiter et des
            prochains appels de fonds.
          </p>
        </div>
        <div className="hero-actions">
          <QuickActionCard
            icon={Building2}
            title="Ajouter résidence"
            description="Ouvrez un nouveau dossier résidentiel"
            to="/residences"
          />
          <QuickActionCard
            icon={ClipboardList}
            title="Créer appel"
            description="Préparez un nouvel appel de fonds"
            to="/appels"
          />
          <QuickActionCard
            icon={CreditCard}
            title="Enregistrer paiement"
            description="Consignez un règlement reçu"
            to="/paiements"
          />
          <QuickActionCard
            icon={MailPlus}
            title="Inviter copropriétaire"
            description="Envoyez une invitation par email"
            to="/invitations"
          />
        </div>
      </div>

      <div className="metric-grid">
        <MetricCard
          icon={Building2}
          label="Résidences actives"
          value={residences.length}
          meta={`${organisation.residencesActives}/${organisation.maxResidences} gerees`}
        />
        <MetricCard
          icon={Users}
          label="Lots gérés"
          value={organisation.lotsGeres}
          meta="Copropriétés multi-lots"
          tone="green"
        />
        <MetricCard
          icon={Landmark}
          label="Trésorerie banque"
          value={formatMad(totalBank)}
          meta={`Caisse: ${formatMad(totalCash)}`}
          tone="teal"
        />
        <MetricCard
          icon={Megaphone}
          label="Impayés à relancer"
          value={formatMad(totalDue)}
          meta={`${avgRecovery}% recouvrement moyen`}
          tone="amber"
        />
      </div>

      <div className="dashboard-insights">
        <section className="insight-card">
          <div className="insight-header">
            <div>
              <span className="kicker">Relances urgentes</span>
              <h3>Top 3 résidences en impayé</h3>
            </div>
            <Badge tone="danger">Critique</Badge>
          </div>

          {topResidences.length === 0 ? (
            <div className="panel-empty">
              <strong>Aucune impayé critique</strong>
              <span>Le portefeuille est stable pour le moment.</span>
            </div>
          ) : (
            topResidences.map((residence) => (
              <article className="insight-item" key={residence.id}>
                <div>
                  <strong>{residence.nom}</strong>
                  <span>{residence.quartier || "Quartier non renseigné"}</span>
                </div>
                <div>
                  <strong>{formatMad(residence.impayes)}</strong>
                  <span>{residence.lots} lots</span>
                </div>
              </article>
            ))
          )}
        </section>

        <section className="insight-card">
          <div className="insight-header">
            <div>
              <span className="kicker">Échéances</span>
              <h3>Appels à venir</h3>
            </div>
            <Badge tone="info">Nouveaux</Badge>
          </div>

          {upcomingCalls.length === 0 ? (
            <div className="panel-empty">
              <strong>Aucun appel imminent</strong>
              <span>
                Aucun appel de fonds à venir dans les prochains jours.
              </span>
            </div>
          ) : (
            upcomingCalls.map((appel) => (
              <article className="insight-item" key={appel.id}>
                <div>
                  <strong>{appel.cotisation}</strong>
                  <span>{appel.residence || "Résidence inconnue"}</span>
                </div>
                <div>
                  <strong>
                    {new Date(appel.dateLimite).toLocaleDateString("fr-FR")}
                  </strong>
                  <span>{formatMad(appel.montant)}</span>
                </div>
              </article>
            ))
          )}
        </section>
      </div>

      <div className="dashboard-grid">
        <section className="panel panel-wide">
          <div className="panel-header">
            <div>
              <span className="kicker">Santé financière</span>
              <h3>Recouvrement par résidence</h3>
            </div>
            <button className="btn btn-ghost">
              <Filter size={16} /> Juin 2026
            </button>
          </div>
          <div className="recovery-list">
            {residences.length === 0 ? (
              <div className="panel-empty">
                <strong>Aucune residence suivie</strong>
                <span>
                  Ajoutez une residence, puis ses lots et quote-parts pour
                  activer le suivi.
                </span>
              </div>
            ) : (
              residences.map((residence) => (
                <div className="recovery-row" key={residence.id}>
                  <div>
                    <strong>{residence.nom}</strong>
                    <span>
                      {residence.quartier} · {residence.lots} lots · impayés{" "}
                      {formatMad(residence.impayes)}
                    </span>
                  </div>
                  <Progress
                    value={residence.tauxRecouvrement}
                    label="Recouvré"
                  />
                </div>
              ))
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <span className="kicker">Alertes</span>
              <h3>Actions prioritaires</h3>
            </div>
          </div>
          <div className="notification-list">
            {notifications.map((notification) => (
              <article key={notification}>
                <CheckCircle2 size={18} />
                <span>{notification}</span>
              </article>
            ))}
          </div>
        </section>
      </div>

      <DataTable
        rows={appels}
        columns={[
          { key: "cotisation", label: "Appel" },
          { key: "residence", label: "Résidence" },
          {
            key: "montant",
            label: "Montant",
            render: (row) => formatMad(row.montant),
          },
          { key: "dateLimite", label: "Échéance" },
          {
            key: "progress",
            label: "Payé",
            render: (row) => `${Math.round((row.paye / row.montant) * 100)}%`,
          },
          {
            key: "statut",
            label: "Statut",
            render: (row) => <StatusBadge status={row.statut} />,
          },
        ]}
      />
    </div>
  );
}

export function Residences() {
  const { createLot, createResidence, data } = useAppData();
  const { lots, residences } = data;
  const [query, setQuery] = useState("");
  const [residenceForm, setResidenceForm] = useState({
    nom: "",
    quartier: "",
    adresse: "",
  });
  const [lotForm, setLotForm] = useState({
    residence: "",
    numero: "",
    type: "Appartement",
    surface: "",
    quotePart: "",
    proprietaire: "",
  });
  const filtered = residences.filter((item) =>
    `${item.nom} ${item.quartier}`.toLowerCase().includes(query.toLowerCase()),
  );
  const canCreateResidence = Boolean(residenceForm.nom.trim());
  const updateResidenceForm = (key, value) =>
    setResidenceForm((current) => ({ ...current, [key]: value }));
  const handleCreateResidence = async () => {
    if (!canCreateResidence) return;
    const created = await createResidence({
      nom: residenceForm.nom.trim(),
      quartier: residenceForm.quartier,
      adresse: residenceForm.adresse,
      lots: 0,
      coproprietaires: 0,
      soldeBanque: 0,
      soldeCaisse: 0,
    });
    if (created) setResidenceForm({ nom: "", quartier: "", adresse: "" });
  };
  const selectedLotResidence = lotForm.residence || residences[0]?.nom || "";
  const canCreateLot = Boolean(
    selectedLotResidence &&
    lotForm.numero.trim() &&
    Number(lotForm.quotePart || 0) > 0,
  );
  const updateLotForm = (key, value) =>
    setLotForm((current) => ({ ...current, [key]: value }));
  const handleCreateLot = async () => {
    if (!canCreateLot) return;
    const created = await createLot({
      residence: selectedLotResidence,
      numero: lotForm.numero.trim(),
      type: lotForm.type,
      surface: Number(lotForm.surface || 0),
      quotePart: Number(lotForm.quotePart),
      proprietaire: lotForm.proprietaire,
    });
    if (created)
      setLotForm((current) => ({
        ...current,
        numero: "",
        surface: "",
        quotePart: "",
        proprietaire: "",
      }));
  };

  return (
    <div className="page-stack">
      <SectionHeader
        kicker="Multi-résidences"
        title="Résidences et lots"
        actions={
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder="Chercher une résidence"
          />
        }
      >
        Crée tes résidences, ajoute les lots, puis invite les copropriétaires.
      </SectionHeader>

      <div className="residence-workspace">
        <section className="panel residence-list-panel">
          <div className="panel-header">
            <div>
              <span className="kicker">Portefeuille</span>
              <h3>Mes résidences</h3>
            </div>
            <Badge tone="info">{filtered.length}</Badge>
          </div>
          <div className="residence-list">
            {filtered.length === 0 ? (
              <div className="panel-empty">
                <strong>Aucune résidence trouvée</strong>
                <span>
                  Crée une résidence avec son nom, quartier et adresse.
                </span>
              </div>
            ) : (
              filtered.map((residence) => (
                <article className="residence-row-card" key={residence.id}>
                  <div className="residence-row-main">
                    <Building2 size={20} />
                    <div>
                      <strong>{residence.nom}</strong>
                      <span>
                        {residence.quartier || "Quartier non renseigné"} ·{" "}
                        {residence.adresse || "Adresse non renseignée"}
                      </span>
                    </div>
                  </div>
                  <div className="inline-stats">
                    <span>{residence.lots} lots</span>
                    <span>{residence.coproprietaires} copros</span>
                    <StatusBadge status={residence.statut} />
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        <section className="panel compact-form">
          <div className="panel-header">
            <div>
              <span className="kicker">Création</span>
              <h3>Nouvelle résidence</h3>
            </div>
            <button
              className="btn btn-primary"
              onClick={handleCreateResidence}
              disabled={!canCreateResidence}
            >
              <Plus size={17} /> Ajouter
            </button>
          </div>
          <div className="form-grid">
            <label>
              Nom
              <input
                value={residenceForm.nom}
                onChange={(event) =>
                  updateResidenceForm("nom", event.target.value)
                }
                placeholder="Ex: Résidence Amal"
              />
            </label>
            <label>
              Quartier
              <input
                value={residenceForm.quartier}
                onChange={(event) =>
                  updateResidenceForm("quartier", event.target.value)
                }
                placeholder="Quartier"
              />
            </label>
            <label>
              Adresse
              <input
                value={residenceForm.adresse}
                onChange={(event) =>
                  updateResidenceForm("adresse", event.target.value)
                }
                placeholder="Adresse"
              />
            </label>
          </div>
        </section>
      </div>

      <section className="panel compact-form">
        <div className="panel-header">
          <div>
            <span className="kicker">Lots</span>
            <h3>Ajouter un lot à une résidence</h3>
          </div>
          <button
            className="btn btn-secondary"
            onClick={handleCreateLot}
            disabled={!canCreateLot}
          >
            <Plus size={17} /> Ajouter
          </button>
        </div>
        <div className="quick-form-grid">
          <label>
            Résidence
            <select
              value={selectedLotResidence}
              onChange={(event) =>
                updateLotForm("residence", event.target.value)
              }
            >
              {residences.length === 0 ? (
                <option value="">Aucune résidence</option>
              ) : (
                residences.map((residence) => (
                  <option key={residence.id} value={residence.nom}>
                    {residence.nom}
                  </option>
                ))
              )}
            </select>
          </label>
          <label>
            Numero lot
            <input
              value={lotForm.numero}
              onChange={(event) => updateLotForm("numero", event.target.value)}
              placeholder="A-01"
            />
          </label>
          <label>
            Quote-part
            <input
              type="number"
              min="0.00001"
              step="0.00001"
              value={lotForm.quotePart}
              onChange={(event) =>
                updateLotForm("quotePart", event.target.value)
              }
              placeholder="0.01000"
            />
          </label>
          <label>
            Propriétaire
            <input
              value={lotForm.proprietaire}
              onChange={(event) =>
                updateLotForm("proprietaire", event.target.value)
              }
              placeholder="Nom coproprietaire"
            />
          </label>
        </div>
      </section>

      <DataTable
        rows={lots}
        emptyTitle="Aucun lot créé"
        emptyBody="Ajoute les lots de chaque résidence pour préparer les invitations et les appels de fonds."
        columns={[
          { key: "numero", label: "Lot" },
          { key: "residence", label: "Résidence" },
          {
            key: "quotePart",
            label: "Quote-part",
            render: (row) => row.quotePart.toFixed(5),
          },
          { key: "proprietaire", label: "Propriétaire" },
        ]}
      />
    </div>
  );
}

export function Coproprietaires() {
  const { data } = useAppData();
  const { coproprietaires, lots, residences } = data;
  const firstLot = lots[0];
  const firstResidence = residences[0];
  return (
    <div className="page-stack">
      <SectionHeader
        kicker="Portail copropriétaire"
        title="Comptes, lots et accès lecture seule"
        actions={
          <button className="btn btn-primary">
            <MailPlus size={17} /> Inviter
          </button>
        }
      >
        Les copropriétaires consultent leurs lots, appels, paiements et reçus
        sans accès aux données des autres résidences.
      </SectionHeader>

      <div className="split-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <span className="kicker">Expérience mobile</span>
              <h3>Vue copropriétaire</h3>
            </div>
            <Smartphone size={22} />
          </div>
          <div className="phone-preview">
            <div className="phone-bar" />
            <strong>Mes charges</strong>
            <p>
              {firstLot
                ? `Lot ${firstLot.numero} · ${firstLot.residence}`
                : firstResidence?.nom || "Aucun lot affecte"}
            </p>
            <div className="phone-amount">{formatMad(0)}</div>
            <button className="btn btn-primary">Payer par CMI</button>
            <span>Historique, reçus PDF et notifications disponibles.</span>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <span className="kicker">Relances</span>
              <h3>Soldes à suivre</h3>
            </div>
          </div>
          <div className="owner-balance-list">
            {coproprietaires.map((owner) => (
              <article key={owner.id}>
                <div>
                  <strong>{owner.nom}</strong>
                  <span>
                    {owner.residence} · Lot {owner.lots}
                  </span>
                </div>
                <strong>{formatMad(owner.solde)}</strong>
              </article>
            ))}
          </div>
        </section>
      </div>

      <DataTable
        rows={coproprietaires}
        columns={[
          { key: "nom", label: "Nom" },
          { key: "telephone", label: "Téléphone" },
          { key: "email", label: "Email" },
          { key: "lots", label: "Lots" },
          {
            key: "solde",
            label: "Solde",
            render: (row) => formatMad(row.solde),
          },
          {
            key: "statut",
            label: "Statut",
            render: (row) => <StatusBadge status={row.statut} />,
          },
        ]}
      />
    </div>
  );
}

export function CoproprietairesList() {
  const { data } = useAppData();
  const { coproprietaires, lots, paiements } = data;
  const totalSolde = sum(coproprietaires, "solde");
  const activeOwners = coproprietaires.filter(
    (owner) => owner.statut === "ACTIF",
  ).length;
  const ownersWithLots = coproprietaires.filter((owner) =>
    String(owner.lots || "").trim(),
  ).length;
  const paidTotal = sum(paiements, "montant");

  return (
    <div className="page-stack">
      <SectionHeader
        kicker="Portail coproprietaire"
        title="Liste des coproprietaires"
        actions={
          <Link className="btn btn-primary" to="/invitations">
            <MailPlus size={17} /> Inviter
          </Link>
        }
      >
        Le syndic gere ici les coproprietaires de son espace: comptes, lots
        affectes, soldes et statuts.
      </SectionHeader>

      <div className="metric-grid">
        <MetricCard
          icon={Users}
          label="Coproprietaires"
          value={coproprietaires.length}
          meta={`${activeOwners} comptes actifs`}
        />
        <MetricCard
          icon={Building2}
          label="Lots affectes"
          value={ownersWithLots}
          meta={`${lots.length} lots au total`}
          tone="teal"
        />
        <MetricCard
          icon={Wallet}
          label="Solde a suivre"
          value={formatMad(totalSolde)}
          meta="Reste coproprietaires"
          tone="amber"
        />
        <MetricCard
          icon={CreditCard}
          label="Paiements recus"
          value={formatMad(paidTotal)}
          meta="Historique valide"
          tone="green"
        />
      </div>

      <DataTable
        rows={coproprietaires}
        emptyTitle="Aucun coproprietaire"
        emptyBody="Invitez un coproprietaire depuis la page Invitations, puis son compte apparaitra ici."
        columns={[
          { key: "nom", label: "Nom" },
          { key: "telephone", label: "Telephone" },
          { key: "email", label: "Email" },
          { key: "residence", label: "Residence" },
          { key: "lots", label: "Lots" },
          {
            key: "solde",
            label: "Solde",
            render: (row) => formatMad(row.solde),
          },
          {
            key: "statut",
            label: "Statut",
            render: (row) => <StatusBadge status={row.statut} />,
          },
        ]}
      />
    </div>
  );
}

export function Appels() {
  const { createAppel, data } = useAppData();
  const { appels, repartitionPreview, residences } = data;
  const [mode, setMode] = useState("QUOTE_PART");
  const [appelForm, setAppelForm] = useState({
    residence: "",
    cotisation: "",
    montant: "",
    dateLimite: dateAfter(30),
    exercice: new Date().getFullYear(),
  });
  const selectedResidence = appelForm.residence || residences[0]?.nom || "";
  const total = Number(appelForm.montant || 0);
  const canCreateAppel = Boolean(
    selectedResidence && appelForm.cotisation.trim() && total > 0,
  );
  const updateAppelForm = (key, value) =>
    setAppelForm((current) => ({ ...current, [key]: value }));
  const handleCreateAppel = async () => {
    if (!canCreateAppel) return;
    const created = await createAppel({
      residence: selectedResidence,
      cotisation: appelForm.cotisation,
      repartition: mode,
      exercice: Number(appelForm.exercice) || new Date().getFullYear(),
      montant: total,
      dateLimite: appelForm.dateLimite,
    });
    if (created)
      setAppelForm((current) => ({ ...current, cotisation: "", montant: "" }));
  };

  return (
    <div className="page-stack">
      <SectionHeader
        kicker="Appels de fonds"
        title="Génération automatique des lignes par lot"
        actions={
          <button
            className="btn btn-primary"
            onClick={handleCreateAppel}
            disabled={!canCreateAppel}
          >
            <Plus size={17} /> Nouvel appel
          </button>
        }
      >
        Le service JEE pourra exécuter la transaction: créer l'appel, calculer
        les détails par lot, puis notifier les copropriétaires.
      </SectionHeader>

      <section className="panel">
        <div className="panel-header">
          <div>
            <span className="kicker">Wizard métier</span>
            <h3>Préparer un appel de fonds</h3>
          </div>
          <div className="segmented">
            <button
              className={mode === "EGALITAIRE" ? "active" : ""}
              onClick={() => setMode("EGALITAIRE")}
            >
              Égalitaire
            </button>
            <button
              className={mode === "QUOTE_PART" ? "active" : ""}
              onClick={() => setMode("QUOTE_PART")}
            >
              Quote-part
            </button>
          </div>
        </div>
        <div className="form-grid">
          <label>
            Résidence
            <select
              value={selectedResidence}
              onChange={(event) =>
                updateAppelForm("residence", event.target.value)
              }
            >
              {residences.length === 0 ? (
                <option value="">Aucune résidence</option>
              ) : (
                residences.map((residence) => (
                  <option key={residence.id} value={residence.nom}>
                    {residence.nom}
                  </option>
                ))
              )}
            </select>
          </label>
          <label>
            Cotisation
            <input
              value={appelForm.cotisation}
              onChange={(event) =>
                updateAppelForm("cotisation", event.target.value)
              }
              placeholder="Charges communes"
            />
          </label>
          <label>
            Montant total
            <input
              type="number"
              min="1"
              value={appelForm.montant}
              onChange={(event) =>
                updateAppelForm("montant", event.target.value)
              }
              placeholder="0"
            />
          </label>
          <label>
            Date limite
            <input
              type="date"
              value={appelForm.dateLimite}
              onChange={(event) =>
                updateAppelForm("dateLimite", event.target.value)
              }
            />
          </label>
        </div>
      </section>

      <DataTable
        rows={repartitionPreview}
        columns={[
          { key: "lot", label: "Lot" },
          { key: "proprietaire", label: "Propriétaire" },
          {
            key: "quotePart",
            label: "Quote-part",
            render: (row) => row.quotePart.toFixed(5),
          },
          {
            key: "montant",
            label:
              mode === "EGALITAIRE"
                ? "Montant égalitaire"
                : "Montant quote-part",
            render: (row) =>
              formatMad(
                mode === "EGALITAIRE" ? row.egalitaire : row.quotePartMontant,
              ),
          },
        ]}
      />

      <DataTable
        rows={appels}
        columns={[
          { key: "cotisation", label: "Appel" },
          { key: "residence", label: "Résidence" },
          {
            key: "repartition",
            label: "Répartition",
            render: (row) => <Badge tone="info">{row.repartition}</Badge>,
          },
          { key: "lignes", label: "Lignes" },
          {
            key: "montant",
            label: "Total",
            render: (row) => formatMad(row.montant),
          },
          {
            key: "statut",
            label: "Statut",
            render: (row) => <StatusBadge status={row.statut} />,
          },
        ]}
      />
    </div>
  );
}

export function Paiements() {
  const { data, recordPayment } = useAppData();
  const { appels, coproprietaires, paiements } = data;
  const firstAppel = appels[0];
  const appelKey = (appel) => `${appel.residence}|||${appel.cotisation}`;
  const [paymentForm, setPaymentForm] = useState({
    appel: "",
    coproprietaire: "",
    montant: "",
    mode: "Virement",
  });
  const selectedAppelKey =
    paymentForm.appel || (firstAppel ? appelKey(firstAppel) : "");
  const selectedAppel = appels.find(
    (appel) => appelKey(appel) === selectedAppelKey,
  );
  const selectedCoproprietaire =
    paymentForm.coproprietaire || coproprietaires[0]?.nom || "";
  const paymentAmount = Number(paymentForm.montant || 0);
  const canRecordPayment = Boolean(
    selectedAppel && selectedCoproprietaire && paymentAmount > 0,
  );
  const updatePaymentForm = (key, value) =>
    setPaymentForm((current) => ({ ...current, [key]: value }));
  const handleRecordPayment = async () => {
    if (!canRecordPayment) return;
    const recorded = await recordPayment({
      coproprietaire: selectedCoproprietaire,
      residence: selectedAppel.residence,
      appel: selectedAppel.cotisation,
      montant: paymentAmount,
      mode: paymentForm.mode,
    });
    if (recorded) setPaymentForm((current) => ({ ...current, montant: "" }));
  };
  const downloadReceipt = (paiement) => {
    downloadFile(
      `/api/paiements/${paiement.id}/receipt.pdf`,
      `recu-paiement-${paiement.id}.pdf`,
    );
  };
  const startStripePayment = async () => {
    if (!canRecordPayment) return;
    const session = await apiFetch("/api/payments/stripe/checkout-session", {
      method: "POST",
      body: {
        coproprietaire: selectedCoproprietaire,
        residence: selectedAppel.residence,
        appel: selectedAppel.cotisation,
        montant: paymentAmount,
      },
    });
    if (session.url) window.location.href = session.url;
  };
  const paidTotal = sum(paiements, "montant");
  const partialCount = paiements.filter(
    (paiement) => paiement.statut === "PARTIEL",
  ).length;
  const openAppels = appels.filter(
    (appel) => Number(appel.paye || 0) < Number(appel.montant || 0),
  ).length;
  return (
    <div className="page-stack">
      <SectionHeader
        kicker="Encaissements"
        title="Paiements manuels, CMI et reçus"
        actions={
          <>
            <button
              className="btn btn-secondary"
              onClick={startStripePayment}
              disabled={!canRecordPayment}
            >
              <CreditCard size={17} /> Payer Stripe
            </button>
            <button
              className="btn btn-primary"
              onClick={handleRecordPayment}
              disabled={!canRecordPayment}
            >
              <CreditCard size={17} /> Enregistrer paiement
            </button>
          </>
        }
      >
        Chaque paiement mettra à jour le statut du détail d'appel: en attente,
        partiel ou payé.
      </SectionHeader>

      <div className="metric-grid">
        <MetricCard
          icon={CreditCard}
          label="Payé ce mois"
          value={formatMad(paidTotal)}
          meta="Paiements valides"
          tone="green"
        />
        <MetricCard
          icon={Wallet}
          label="Partiels"
          value={partialCount}
          meta="Paiements a completer"
          tone="amber"
        />
        <MetricCard
          icon={Send}
          label="Relances prêtes"
          value={openAppels}
          meta="Appels non soldes"
          tone="blue"
        />
        <MetricCard
          icon={Download}
          label="Reçus PDF"
          value={paiements.length}
          meta="Generes depuis les paiements"
          tone="teal"
        />
      </div>

      <section className="panel">
        <div className="form-grid">
          <label>
            Copropriétaire
            <select
              value={selectedCoproprietaire}
              onChange={(event) =>
                updatePaymentForm("coproprietaire", event.target.value)
              }
            >
              {coproprietaires.length === 0 ? (
                <option value="">Aucun copropriétaire</option>
              ) : (
                coproprietaires.map((coproprietaire) => (
                  <option key={coproprietaire.id} value={coproprietaire.nom}>
                    {coproprietaire.nom}
                  </option>
                ))
              )}
            </select>
          </label>
          <label>
            Appel
            <select
              value={selectedAppelKey}
              onChange={(event) =>
                updatePaymentForm("appel", event.target.value)
              }
            >
              {appels.length === 0 ? (
                <option value="">Aucun appel</option>
              ) : (
                appels.map((appel) => (
                  <option key={appel.id} value={appelKey(appel)}>
                    {appel.cotisation} - {appel.residence}
                  </option>
                ))
              )}
            </select>
          </label>
          <label>
            Montant
            <input
              type="number"
              min="1"
              value={paymentForm.montant}
              onChange={(event) =>
                updatePaymentForm("montant", event.target.value)
              }
              placeholder="0"
            />
          </label>
          <label>
            Mode
            <select
              value={paymentForm.mode}
              onChange={(event) =>
                updatePaymentForm("mode", event.target.value)
              }
            >
              <option>Virement</option>
              <option>Carte</option>
              <option>Especes</option>
              <option>Cheque</option>
            </select>
          </label>
        </div>
      </section>

      <DataTable
        rows={paiements}
        columns={[
          { key: "coproprietaire", label: "Copropriétaire" },
          { key: "residence", label: "Résidence" },
          { key: "appel", label: "Appel" },
          { key: "mode", label: "Mode" },
          {
            key: "montant",
            label: "Montant",
            render: (row) => formatMad(row.montant),
          },
          {
            key: "statut",
            label: "Statut",
            render: (row) => <StatusBadge status={row.statut} />,
          },
          {
            key: "pdf",
            label: "PDF",
            render: (row) => (
              <button
                className="btn btn-secondary"
                onClick={() => downloadReceipt(row)}
              >
                <Download size={16} /> Recu
              </button>
            ),
          },
        ]}
      />
    </div>
  );
}

export function Finance() {
  const { data } = useAppData();
  const { finances } = data;
  const exportReport = () =>
    downloadFile("/api/reports/exercice/2026.pdf", "rapport-exercice-2026.pdf");
  return (
    <div className="page-stack">
      <SectionHeader
        kicker="Comptabilité obligatoire"
        title="Banque, caisse, mouvements et exercice"
        actions={
          <button className="btn btn-primary">
            <FileCheck2 size={17} /> Générer rapport
          </button>
        }
      >
        Le journal respecte la règle métier banque XOR caisse et prépare
        l'export comptable annuel.
      </SectionHeader>

      <section className="panel">
        <button className="btn btn-primary" onClick={exportReport}>
          <Download size={17} /> Telecharger rapport PDF 2026
        </button>
      </section>

      <div className="split-grid">
        <DataTable
          rows={finances.banques}
          columns={[
            { key: "nom", label: "Banque" },
            { key: "residence", label: "Résidence" },
            { key: "rib", label: "RIB" },
            {
              key: "solde",
              label: "Solde",
              render: (row) => formatMad(row.solde),
            },
          ]}
        />
        <DataTable
          rows={finances.caisses}
          columns={[
            { key: "type", label: "Caisse" },
            { key: "residence", label: "Résidence" },
            {
              key: "solde",
              label: "Solde",
              render: (row) => formatMad(row.solde),
            },
          ]}
        />
      </div>

      <DataTable
        rows={finances.mouvements}
        columns={[
          { key: "date", label: "Date" },
          {
            key: "type",
            label: "Type",
            render: (row) => (
              <Badge tone={row.type === "ENTREE" ? "success" : "danger"}>
                {row.type}
              </Badge>
            ),
          },
          { key: "origine", label: "Origine" },
          { key: "residence", label: "Résidence" },
          {
            key: "montant",
            label: "Montant",
            render: (row) => formatMad(row.montant),
          },
        ]}
      />
    </div>
  );
}

export function Depenses() {
  const { data } = useAppData();
  const { depenses, fournisseurs } = data;
  return (
    <div className="page-stack">
      <SectionHeader
        kicker="Achats & fournisseurs"
        title="Dépenses, fournisseurs et sorties de trésorerie"
        actions={
          <button className="btn btn-primary">
            <ReceiptText size={17} /> Nouvelle dépense
          </button>
        }
      >
        Les dépenses sont rattachées à un syndicat et à un exercice comptable
        pour les exports.
      </SectionHeader>

      <div className="split-grid">
        <DataTable
          rows={fournisseurs}
          columns={[
            { key: "nom", label: "Fournisseur" },
            { key: "categorie", label: "Catégorie" },
            { key: "telephone", label: "Téléphone" },
            {
              key: "solde",
              label: "Solde dû",
              render: (row) => formatMad(row.solde),
            },
          ]}
        />
        <DataTable
          rows={depenses}
          columns={[
            { key: "date", label: "Date" },
            { key: "categorie", label: "Catégorie" },
            { key: "fournisseur", label: "Fournisseur" },
            {
              key: "montant",
              label: "Montant",
              render: (row) => formatMad(row.montant),
            },
            {
              key: "statut",
              label: "Statut",
              render: (row) => <StatusBadge status={row.statut} />,
            },
          ]}
        />
      </div>
    </div>
  );
}

export function Documents() {
  const { data } = useAppData();
  const { auditLogs } = data;
  const exportReport = () =>
    downloadFile("/api/reports/exercice/2026.pdf", "rapport-exercice-2026.pdf");
  return (
    <div className="page-stack">
      <SectionHeader
        kicker="Conformité & traçabilité"
        title="Exports PDF, documents et audit log"
        actions={
          <button className="btn btn-primary">
            <Download size={17} /> Exporter
          </button>
        }
      >
        Prévu pour les appels de fonds, reçus, listes d'impayés, PV d'AG et
        rapport comptable annuel.
      </SectionHeader>

      <section className="panel">
        <button className="btn btn-primary" onClick={exportReport}>
          <Download size={17} /> Telecharger rapport PDF 2026
        </button>
      </section>

      <div className="document-grid">
        {[
          [
            "Rapport comptable 2026",
            "Exercice, mouvements, banque/caisse",
            FileText,
          ],
          [
            "Liste des impayés",
            "Relance et suivi par résidence",
            ClipboardCheck,
          ],
          ["Reçus de paiement", "PDF par copropriétaire", CreditCard],
          [
            "PV Assemblée Générale",
            "Documents partagés au portail",
            FileArchive,
          ],
        ].map(([title, body, Icon]) => (
          <article className="document-tile" key={title}>
            <Icon size={24} />
            <strong>{title}</strong>
            <span>{body}</span>
            <button className="btn btn-secondary" onClick={exportReport}>
              <Download size={16} /> PDF
            </button>
          </article>
        ))}
      </div>

      <DataTable
        rows={auditLogs}
        columns={[
          { key: "date", label: "Date" },
          { key: "acteur", label: "Acteur" },
          { key: "action", label: "Action" },
          { key: "cible", label: "Cible" },
        ]}
      />
    </div>
  );
}

export function Invitations() {
  const { createInvitation, data } = useAppData();
  const { invitations, lots } = data;
  const [invitationForm, setInvitationForm] = useState({
    email: "",
    lot: "",
    canal: "Email",
  });
  const selectedLot = invitationForm.lot || lots[0]?.numero || "";
  const canInvite = Boolean(invitationForm.email.trim() && selectedLot);
  const updateInvitationForm = (key, value) =>
    setInvitationForm((current) => ({ ...current, [key]: value }));
  const handleCreateInvitation = async () => {
    if (!canInvite) return;
    const created = await createInvitation({
      email: invitationForm.email.trim(),
      lot: selectedLot,
      canal: invitationForm.canal,
    });
    if (created) setInvitationForm((current) => ({ ...current, email: "" }));
  };
  return (
    <div className="page-stack">
      <SectionHeader
        kicker="Activation copropriétaires"
        title="Invitations token UUID, TTL 7 jours"
        actions={
          <button
            className="btn btn-primary"
            onClick={handleCreateInvitation}
            disabled={!canInvite}
          >
            <Send size={17} /> Envoyer lot
          </button>
        }
      >
        Le syndic invite les copropriétaires par WhatsApp ou email; aucun
        self-register copropriétaire.
      </SectionHeader>

      <section className="panel">
        <div className="workflow-grid">
          <WorkflowStep
            number="01"
            title="Choisir le lot"
            body="Associer invitation à id_lot, id_syndicat et organisation."
            active
          />
          <WorkflowStep
            number="02"
            title="Générer token"
            body="UUID unique, usage unique, expiration après 7 jours."
            active
          />
          <WorkflowStep
            number="03"
            title="Envoyer"
            body="Email, WhatsApp ou SMS selon le canal du syndic."
          />
          <WorkflowStep
            number="04"
            title="Activer"
            body="Le copropriétaire définit son mot de passe et arrive sur son portail."
          />
        </div>
      </section>

      <section className="panel">
        <div className="form-grid">
          <label>
            Email
            <input
              type="email"
              value={invitationForm.email}
              onChange={(event) =>
                updateInvitationForm("email", event.target.value)
              }
              placeholder="coproprietaire@exemple.ma"
            />
          </label>
          <label>
            Lot
            <select
              value={selectedLot}
              onChange={(event) =>
                updateInvitationForm("lot", event.target.value)
              }
            >
              {lots.length === 0 ? (
                <option value="">Aucun lot</option>
              ) : (
                lots.map((lot) => (
                  <option key={lot.id} value={lot.numero}>
                    {lot.numero} - {lot.residence}
                  </option>
                ))
              )}
            </select>
          </label>
          <label>
            Canal
            <select
              value={invitationForm.canal}
              onChange={(event) =>
                updateInvitationForm("canal", event.target.value)
              }
            >
              <option>Email</option>
              <option>WhatsApp</option>
              <option>SMS</option>
            </select>
          </label>
        </div>
      </section>

      <DataTable
        rows={invitations}
        columns={[
          { key: "email", label: "Destinataire" },
          { key: "lot", label: "Lot" },
          { key: "canal", label: "Canal" },
          { key: "expiry", label: "Expire le" },
          {
            key: "statut",
            label: "Statut",
            render: (row) => <StatusBadge status={row.statut} />,
          },
        ]}
      />
    </div>
  );
}

export function Parametres() {
  const { data } = useAppData();
  const { organisation } = data;
  return (
    <div className="page-stack">
      <SectionHeader
        kicker="Configuration"
        title="Parametres systeme et endpoints JEE"
        actions={
          <button className="btn btn-primary">
            <Settings2 size={17} /> Modifier
          </button>
        }
      >
        Cette UI est prête à consommer une API JEE / Jakarta EE via DTOs: jamais
        d'accès direct DAO côté controller.
      </SectionHeader>

      <div className="metric-grid">
        <MetricCard
          icon={ShieldCheck}
          label="Mode"
          value="JEE sécurisé"
          meta="JWT + OTP email"
        />
        <MetricCard
          icon={Users}
          label="Rôles"
          value="3"
          meta="Super admin, syndic, copropriétaire"
          tone="green"
        />
        <MetricCard
          icon={Building2}
          label="Résidences"
          value={organisation.residencesActives}
          meta={`${organisation.lotsGeres} lots suivis`}
          tone="amber"
        />
        <MetricCard
          icon={CalendarDays}
          label="Base de données"
          value="PostgreSQL"
          meta="Données réelles uniquement"
          tone="teal"
        />
      </div>

      <section className="panel">
        <div className="panel-header">
          <div>
            <span className="kicker">Contrats API à prévoir</span>
            <h3>Endpoints backend JEE recommandés</h3>
          </div>
        </div>
        <div className="endpoint-grid">
          {[
            "POST /api/auth/login",
            "GET /api/dashboard/portfolio",
            "POST /api/appels-fonds",
            "POST /api/paiements",
            "POST /api/invitations",
            "GET /api/reports/exercice/{id}.pdf",
          ].map((endpoint) => (
            <code key={endpoint}>{endpoint}</code>
          ))}
        </div>
      </section>
    </div>
  );
}

export function AdminPlateforme() {
  const { data } = useAppData();
  const { platformTenants } = data;
  const totalUsers = useMemo(
    () => sum(platformTenants, "users"),
    [platformTenants],
  );

  return (
    <div className="page-stack">
      <SectionHeader
        kicker="Super admin"
        title="Utilisateurs, syndics et contrôle global"
        actions={
          <button className="btn btn-primary">
            <Plus size={17} /> Nouveau syndic
          </button>
        }
      >
        Console du super admin pour contrôler les comptes syndic et suivre
        l'activité globale.
      </SectionHeader>

      <div className="metric-grid">
        <MetricCard
          icon={Users}
          label="Utilisateurs"
          value={totalUsers}
          meta="Tous rôles confondus"
        />
        <MetricCard
          icon={ShieldCheck}
          label="Rôles système"
          value="3"
          meta="SUPER_ADMIN, SYNDIC, COPROPRIETAIRE"
          tone="green"
        />
        <MetricCard
          icon={BarChart3}
          label="Résidences"
          value={sum(platformTenants, "residences")}
          meta="Portefeuille suivi"
          tone="teal"
        />
        <MetricCard
          icon={Banknote}
          label="Sécurité"
          value="JWT"
          meta="OTP email obligatoire"
          tone="amber"
        />
      </div>

      <DataTable
        rows={platformTenants}
        columns={[
          { key: "organisation", label: "Espace" },
          { key: "ville", label: "Ville" },
          { key: "residences", label: "Résidences" },
          { key: "users", label: "Utilisateurs" },
          {
            key: "statut",
            label: "Statut",
            render: (row) => <StatusBadge status={row.statut} />,
          },
        ]}
      />
    </div>
  );
}

export function SuperAdminConsole() {
  const [syndics, setSyndics] = useState([]);
  const [coproprietaires, setCoproprietaires] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    organisation: "",
    city: "Tanger",
    plan: "STARTER",
  });

  const loadAdminData = async () => {
    setLoading(true);
    setMessage("");
    try {
      const [nextSyndics, nextCoproprietaires] = await Promise.all([
        apiFetch("/api/admin/syndics"),
        apiFetch("/api/admin/coproprietaires"),
      ]);
      setSyndics(nextSyndics);
      setCoproprietaires(nextCoproprietaires);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const updateForm = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const createSyndic = async () => {
    setMessage("");
    try {
      await apiFetch("/api/admin/syndics", { method: "POST", body: form });
      setForm({
        fullName: "",
        email: "",
        phone: "",
        password: "",
        organisation: "",
        city: "Tanger",
        plan: "STARTER",
      });
      setMessage("Syndic cree avec succes.");
      await loadAdminData();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const updateStatus = async (id, status) => {
    setMessage("");
    try {
      await apiFetch(`/api/admin/syndics/${id}/status`, {
        method: "POST",
        body: { status },
      });
      await loadAdminData();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const deleteSyndic = async (id) => {
    setMessage("");
    try {
      await apiFetch(`/api/admin/syndics/${id}`, { method: "DELETE" });
      await loadAdminData();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const totalUsers = syndics.length + coproprietaires.length + 1;
  const activeSyndics = syndics.filter(
    (syndic) => syndic.status === "ACTIF",
  ).length;
  const totalResidences = useMemo(() => sum(syndics, "residences"), [syndics]);

  return (
    <div className="page-stack">
      <SectionHeader
        kicker="Super admin"
        title="Gestion globale des syndics et coproprietaires"
        actions={
          <button
            className="btn btn-secondary"
            onClick={loadAdminData}
            disabled={loading}
          >
            <RefreshCw size={17} /> Actualiser
          </button>
        }
      >
        Console proprietaire de la plateforme: creation, suspension, suppression
        et vue globale des tenants.
      </SectionHeader>

      <div className="metric-grid">
        <MetricCard
          icon={Users}
          label="Utilisateurs"
          value={totalUsers}
          meta={`${syndics.length} syndics, ${coproprietaires.length} coproprietaires`}
        />
        <MetricCard
          icon={ShieldCheck}
          label="Syndics actifs"
          value={activeSyndics}
          meta="Comptes ACTIF"
          tone="green"
        />
        <MetricCard
          icon={BarChart3}
          label="Residences"
          value={totalResidences}
          meta="Tous tenants"
          tone="teal"
        />
        <MetricCard
          icon={Banknote}
          label="Securite"
          value="JWT"
          meta="RBAC + tenant isolation"
          tone="amber"
        />
      </div>

      <section className="panel">
        <div className="panel-header">
          <div>
            <span className="kicker">Creation syndic</span>
            <h3>Nouveau compte syndic</h3>
          </div>
          <button
            className="btn btn-primary"
            onClick={createSyndic}
            disabled={!form.fullName || !form.email || form.password.length < 8}
          >
            <UserPlus size={17} /> Creer syndic
          </button>
        </div>
        <div className="quick-form-grid">
          <label>
            Nom complet
            <input
              value={form.fullName}
              onChange={(event) => updateForm("fullName", event.target.value)}
              placeholder="Nom du syndic"
            />
          </label>
          <label>
            Email
            <input
              value={form.email}
              onChange={(event) => updateForm("email", event.target.value)}
              type="email"
              placeholder="syndic@example.com"
            />
          </label>
          <label>
            Telephone
            <input
              value={form.phone}
              onChange={(event) => updateForm("phone", event.target.value)}
              placeholder="+212..."
            />
          </label>
          <label>
            Mot de passe
            <input
              value={form.password}
              onChange={(event) => updateForm("password", event.target.value)}
              type="password"
              placeholder="Minimum 8 caracteres"
            />
          </label>
          <label>
            Organisation
            <input
              value={form.organisation}
              onChange={(event) =>
                updateForm("organisation", event.target.value)
              }
              placeholder="Cabinet / residence"
            />
          </label>
          <label>
            Ville
            <select
              value={form.city}
              onChange={(event) => updateForm("city", event.target.value)}
            >
              <option>Tanger</option>
              <option>Casablanca</option>
              <option>Rabat</option>
              <option>Marrakech</option>
              <option>Fes</option>
            </select>
          </label>
          <label>
            Plan
            <select
              value={form.plan}
              onChange={(event) => updateForm("plan", event.target.value)}
            >
              <option>STARTER</option>
              <option>PRO</option>
              <option>BUSINESS</option>
              <option>ENTERPRISE</option>
            </select>
          </label>
        </div>
        {message && (
          <div
            className={
              message.includes("succes") ? "form-success" : "form-error"
            }
          >
            {message}
          </div>
        )}
      </section>

      <DataTable
        rows={syndics}
        emptyTitle="Aucun syndic"
        emptyBody="Creez un syndic pour demarrer un tenant."
        columns={[
          { key: "nom", label: "Syndic" },
          { key: "email", label: "Email" },
          { key: "organisation", label: "Organisation" },
          { key: "ville", label: "Ville" },
          { key: "residences", label: "Residences" },
          { key: "coproprietaires", label: "Copros" },
          {
            key: "status",
            label: "Statut",
            render: (row) => <StatusBadge status={row.status} />,
          },
          {
            key: "actions",
            label: "Actions",
            render: (row) => (
              <div className="table-actions">
                {row.status === "ACTIF" ? (
                  <button
                    className="icon-button"
                    title="Suspendre"
                    onClick={() => updateStatus(row.id, "SUSPENDU")}
                  >
                    <Power size={16} />
                  </button>
                ) : (
                  <button
                    className="icon-button"
                    title="Activer"
                    onClick={() => updateStatus(row.id, "ACTIF")}
                  >
                    <ShieldCheck size={16} />
                  </button>
                )}
                <button
                  className="icon-button danger"
                  title="Supprimer"
                  onClick={() => deleteSyndic(row.id)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ),
          },
        ]}
      />

      <section className="panel">
        <div className="panel-header">
          <div>
            <span className="kicker">Vue globale</span>
            <h3>Coproprietaires de toute la plateforme</h3>
          </div>
        </div>
        <DataTable
          rows={coproprietaires}
          emptyTitle="Aucun coproprietaire"
          emptyBody="Les coproprietaires apparaitront apres activation d'invitation."
          columns={[
            { key: "nom", label: "Nom" },
            { key: "email", label: "Email" },
            { key: "organisation", label: "Tenant" },
            { key: "ville", label: "Ville" },
            {
              key: "status",
              label: "Statut",
              render: (row) => <StatusBadge status={row.status} />,
            },
          ]}
        />
      </section>
    </div>
  );
}
