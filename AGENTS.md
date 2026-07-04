# AGENTS.md — SyndicPro

Fichier de contexte complet pour reprendre le projet depuis zéro.
Dernière mise à jour : 2026-05-08

---

## 1. PROJET : SyndicPro

Application SaaS de gestion de copropriété (syndic) ciblant le marché marocain,
avec focus initial sur **Tanger**. Monorepo Express.js + React/Vite + PostgreSQL.

### Commandes

```bash
npm run install:all      # installe server + client
npm run setup:db         # crée le schéma DB et le compte admin
npm run dev              # lance frontend + backend en parallèle
npm run dev:backend      # backend seul  → http://localhost:5000
npm run dev:frontend     # frontend seul → http://localhost:5173
```

Compte admin par défaut : `admin@syndicat.com` / `admin123`

---

## 2. ARCHITECTURE ACTUELLE (v1.0 — Express.js)

```
/
├── server/                   — Express.js REST API (CommonJS)
│   ├── index.js              — point d'entrée, monte toutes les routes /api/*
│   ├── db/pool.js            — pool pg partagé (credentials dans server/.env)
│   ├── db/setup.js           — à lancer une fois pour créer le schéma + admin
│   ├── middleware/auth.js    — authMiddleware (JWT) + roleMiddleware(...roles)
│   └── routes/               — 1 fichier par ressource
└── client/                   — React + Vite SPA (ESM)
    ├── src/services/api.js   — client HTTP central, attache le JWT depuis localStorage
    ├── src/context/AuthContext.jsx — état auth (user + token) dans localStorage
    ├── src/App.jsx           — routes + PrivateRoute (auth + rôle)
    └── src/pages/            — 1 page par entité métier
```

Vite proxie `/api` → `http://localhost:5000`.

### Rôles actuels (v1.0)

| Rôle            | Accès                                              |
|-----------------|----------------------------------------------------|
| ADMIN           | Tout, y compris multi-syndicat                     |
| SYNDIC          | Scopé à son propre `id_syndicat`                   |
| COPROPRIETAIRE  | Lecture seule — lots/appels/paiements de ses lots  |

---

## 3. BASE DE DONNÉES RÉELLE (16 tables — MySQL/PostgreSQL)

Fichier source : `syndic_management_db.sql` (uploadé le 2026-05-08)

| Table                | Description                                      | Clés FK principales                          |
|----------------------|--------------------------------------------------|----------------------------------------------|
| `role`               | Rôles système (nom_role UNIQUE)                 | —                                            |
| `utilisateur`        | Comptes utilisateurs                             | id_role, id_syndicat, created_by (self-ref)  |
| `syndicat`           | Résidences/copropriétés                          | —                                            |
| `lot`                | Lots dans un syndicat                            | id_syndicat                                  |
| `lot_utilisateur`    | Affectation lot ↔ propriétaire                  | id_lot, id_utilisateur                       |
| `cotisation`         | Type de charge (EGALITAIRE ou QUOTE_PART)        | id_syndicat                                  |
| `exercice_comptable` | Exercice annuel comptable                        | —                                            |
| `appel_fonds`        | Appel de fonds global                            | id_cotisation, id_exercice                   |
| `appel_fonds_detail` | Ligne par lot (UNIQUE id_appel+id_lot)           | id_appel, id_lot                             |
| `paiement`           | Paiement d'un détail                             | id_detail, id_utilisateur                    |
| `banque`             | Compte bancaire du syndicat                      | id_syndicat                                  |
| `caisse`             | Caisse du syndicat                               | id_syndicat                                  |
| `mouvement_financier`| Flux financier (banque XOR caisse)               | id_syndicat, id_exercice, id_banque, id_caisse|
| `fournisseur`        | Fournisseur externe                              | —                                            |
| `depense`            | Dépense du syndicat                              | id_syndicat, id_exercice                     |
| `achat`              | Achat auprès d'un fournisseur                    | id_syndicat, id_fournisseur, id_exercice     |

### Logique métier clé

- **Appels de fonds** : créer un appel génère automatiquement une ligne `appel_fonds_detail`
  par lot, selon `mode_repartition` de la cotisation (EGALITAIRE = parts égales,
  QUOTE_PART = proportionnel à `quote_part`). Tout dans une transaction DB.
- **Paiements** : enregistrer un paiement met à jour automatiquement le statut
  du `appel_fonds_detail` lié.
- **Finance** : `mouvement_financier` est lié soit à `banque` soit à `caisse` (jamais les deux — contrainte CHECK).

---

## 4. STRATÉGIE PRODUIT & MARCHÉ

### Cible MVP : Syndic Pro Indépendant

Un syndic professionnel gérant 3–15 résidences, seul ou en petite équipe.
**Pas** un bénévole, **pas** encore une grande SGI.

| Segment          | Description                              | Phase  |
|------------------|------------------------------------------|--------|
| Syndic Pro Indép.| 3-15 résidences, tarif 300-600 MAD/mois  | MVP    |
| Cabinet Syndic   | 15-50 résidences, multi-users            | Phase 2|
| SGI Enterprise   | 50+ résidences, API + white-label        | Phase 3|

### Catalyseur clé
**Décret 2.23.700 (mars 2025)** — obligation de comptabilité pour toutes les
copropriétés au Maroc. Crée une urgence réglementaire = fenêtre d'opportunité.

### Concurrents identifiés (Tanger/Maroc)
- **Syndic Connect** — principal concurrent direct
- **Syndic24**, **Syndic Skoury**, **SyndiClic** — acteurs locaux

---

## 5. DB v2.0 — PLAN D'ÉVOLUTION (pas encore implémenté)

Tables à ajouter pour le modèle SaaS multi-tenant :

| Table nouvelle     | Rôle                                              |
|--------------------|---------------------------------------------------|
| `organisation`     | Tenant root — regroupe tous les syndicats d'un pro|
| `invitation`       | Token UUID, TTL 7j, pour inviter copropriétaires  |
| `abonnement`       | Plan STARTER/PRO/BUSINESS/ENTERPRISE              |
| `audit_log`        | Traçabilité JSONB de toutes les actions           |
| `notification`     | Notifications in-app par utilisateur              |

Nouveaux rôles v2.0 : SUPER_ADMIN, ADMIN_ORG, GESTIONNAIRE, SYNDIC, COPROPRIETAIRE

Migration : via **Flyway** (fichiers V1→V8) plutôt que ALTER TABLE manuels.

---

## 6. ARCHITECTURE CIBLE : SPRING BOOT (migration planifiée)

### Stack technique

| Couche       | Technologie                                      |
|--------------|--------------------------------------------------|
| Runtime      | Java 17 + Spring Boot 3.2                        |
| Sécurité     | Spring Security 6 + jjwt 0.12.x                 |
| Persistance  | JPA/Hibernate + Flyway                           |
| Mapping      | MapStruct + Lombok                               |
| Build        | Maven (pom.xml)                                  |
| Config       | application.yml (profiles: dev/prod)             |
| Container    | Docker + docker-compose                          |

### Structure des packages

```
com.syndicpro/
├── config/          — SecurityConfig, CorsConfig, JwtConfig
├── entity/          — Organisation, Utilisateur, Invitation, ...
├── repository/      — JpaRepository par entité
├── service/         — logique métier (AppelFondsService, etc.)
├── controller/      — @RestController par ressource
├── dto/             — Request/Response DTOs
├── mapper/          — MapStruct interfaces
├── security/        — JwtUtil, JwtFilter, UserDetailsServiceImpl
└── exception/       — GlobalExceptionHandler (@ControllerAdvice)
```

### Convention
`1 Controller → 1 Service → N Repositories`
Les Repositories ne sont **jamais** appelés directement depuis un Controller.

---

## 7. FICHIERS PRODUITS (dans SYNDICAT/)

| Fichier PDF                              | Contenu                                              |
|------------------------------------------|------------------------------------------------------|
| `SyndicPro_Strategic_Plan_2026.pdf`      | Plan stratégique complet : marché, GTM, DB changes, SQL migration, roadmap |
| `SyndicPro_UML_Diagrams.pdf`             | Page 1 : Diagramme de classes (16 tables réelles) — Page 2 : Use Cases complet |
| `SyndicPro_SpringBoot_Architecture.pdf`  | Architecture Spring Boot : code structure, pom.xml, entités JPA, Security, Services, Flyway, Docker, 17 étapes de travail |

### Scripts sources (dans outputs/)

| Script Python                       | Génère                                      |
|-------------------------------------|---------------------------------------------|
| `syndicpro_strategic.py`            | SyndicPro_Strategic_Plan_2026.pdf           |
| `syndicpro_diagrams_v2.py`          | SyndicPro_UML_Diagrams.pdf (**version finale**) |
| `syndicpro_springboot_v2.py`        | SyndicPro_SpringBoot_Architecture.pdf       |

Pour regénérer un PDF :
```bash
cd outputs/
python3 syndicpro_diagrams_v2.py
python3 syndicpro_springboot_v2.py
python3 syndicpro_strategic.py
```

---

## 8. PROBLÈMES RÉSOLUS (à ne pas reproduire)

| Problème                            | Cause                                      | Solution                                               |
|-------------------------------------|--------------------------------------------|--------------------------------------------------------|
| `c.polygon()` → AttributeError      | Canvas reportlab n'a pas cette méthode     | Utiliser `beginPath/moveTo/lineTo/close/drawPath`      |
| Blocs code blancs (fond blanc)      | `Preformatted` + `backColor` peu fiable    | Custom `CodeBlock(Flowable)` avec `c.roundRect()` + `c.drawString()` ligne par ligne |
| CodeBlock trop haut → LayoutError  | Bloc > hauteur page                         | Méthode `split(availWidth, availHeight)` sur le Flowable |
| Diagramme classes incomplet        | Tables réelles non vérifiées vs SQL         | Lire le SQL source, mapper les 16 tables exactes       |

---

## 9. PROCHAINES ÉTAPES SUGGÉRÉES

1. **Implémenter DB v2.0** — ajouter `organisation`, `invitation`, `abonnement`
   en Flyway (V9, V10, V11)
2. **Démarrer migration Spring Boot** — suivre les 17 étapes du PDF architecture
3. **Module invitation** — token UUID, email envoi, expiration 7 jours
4. **Dashboard copropriétaire** — vue lecture seule (appels + paiements de ses lots)
5. **Rapport PDF comptable** — export exercice comptable par syndicat
6. **Intégration paiement** — CMI Maroc (carte bancaire locale)

---

## 10. CONTEXTE UTILISATEUR

- **Nom** : Youssef Boughanem
- **Email** : youssefboughanem55@gmail.com
- **Marché cible** : Tanger, Maroc → extension nationale
- **Stack actuelle** : Express.js + React + PostgreSQL (opérationnel)
- **Stack cible** : Spring Boot + React + PostgreSQL (migration planifiée)
