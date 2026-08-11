# SyndicPro - Application de Gestion de Syndic & Copropriété

Une solution complète de gestion SaaS pour les syndicats de copropriété, basée sur votre schéma de base de données spécifique.

## 🚀 Fonctionnalités
- **Gestion Multi-Syndicat**: Administration centralisée des résidences.
- **RBAC (Role-Based Access Control)**: Accès différencié pour ADMIN, SYNDIC, et COPROPRIETAIRE.
- **Gestion Financière**:
  - Algorithme automatique d'appel de fonds (Égalitaire ou par Quote-part).
  - Suivi des paiements et régularisation automatique du statut des appels.
  - Gestion des banques et caisses avec mouvements automatiques.
- **Dépenses & Achats**: Suivi rigoureux des flux de sortie avec gestion des fournisseurs.
- **Tableau de Bord**: Statistiques en temps réel sur la santé financière et l'occupation.

## 🛠️ Installation

### 1. Prérequis
- Node.js (v18+)
- PostgreSQL installé et en cours d'exécution.

### 2. Configuration de la Base de Données
Créez une base de données vide (ex: \`syndicat_db\`) dans PostgreSQL.

### 3. Installation des Dépendances
Dans le dossier racine, exécutez :
\`\`\`bash
npm run install:all
\`\`\`

### 4. Configuration
Modifiez le fichier \`server/.env\` avec vos identifiants PostgreSQL :
\`\`\`env
DB_HOST=localhost
DB_PORT=5432
DB_USER=votre_utilisateur
DB_PASSWORD=votre_mot_de_passe
DB_NAME=syndicat_db
JWT_SECRET=votre_cle_secrete
PORT=5000
\`\`\`

### 5. Initialisation du Schéma
Exécutez le script de configuration pour créer les tables et les rôles initiaux :
\`\`\`bash
npm run setup:db
\`\`\`
*Compte Admin par défaut : \`admin@syndicat.com\` / \`admin123\`*

## 🏃 Lancement du Développement
Pour lancer le backend et le frontend simultanément :
\`\`\`bash
npm run dev
\`\`\`

- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:5000

## 🗃️ Architecture Logicielle
- **Frontend**: React, Vite, React Router, Vanilla CSS (Premium Dark Theme).
- **Backend**: Node.js, Express, PostgreSQL (Pool management), JWT Auth.
- **Logic**: Strict respect du schéma SQL fourni avec calculs de répartition et transactions DB.
