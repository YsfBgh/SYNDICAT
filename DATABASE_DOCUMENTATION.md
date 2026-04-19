# 📄 Documentation Technique & Guide de la Base de Données (SYNDICAT)

Ce document explique l'architecture, les choix techniques et la structure de la base de données pour l'application de gestion de syndic.

---

## 1. Pourquoi utilisons-nous ces contraintes SQL ?

Pour garantir une base de données **robuste**, **rapide** et **sans erreurs**, nous utilisons quatre piliers fondamentaux :

### 🚀 INDEX (Efficacité)
*   **C'est quoi ?** C'est comme l'index à la fin d'un livre. Au lieu de lire tout le livre pour trouver un mot, vous allez à l'index.
*   **Pourquoi ?** Sans index, pour trouver les lots d'un syndicat, SQL doit scanner chaque ligne de la table `lot`. Avec un index sur `id_syndicat`, SQL trouve le résultat instantanément.
*   **Où ?** Nous les mettons sur les **Clés Étrangères** et les colonnes souvent utilisées dans les recherches (`WHERE`) ou les jointures (`JOIN`).

### 🛑 NOT NULL (Fiabilité)
*   **C'est quoi ?** Une règle qui interdit de laisser une colonne vide.
*   **Pourquoi ?** Cela évite d'avoir des données "cassées". Par exemple, une `cotisation` sans `montant` n'a aucun sens. En mettant `NOT NULL`, on oblige l'application à fournir une valeur.
*   **Bénéfice :** Vous n'aurez jamais d'erreurs d'affichage inattendues à cause de données manquantes critiques.

### ✅ CHECK (Logique Métier)
*   **C'est quoi ?** Une validation directe au cœur de la base de données.
*   **Pourquoi ?** Pour empêcher les données impossibles. 
    *   Exemple : `CHECK (montant > 0)` empêche de créer par erreur une facture négative.
    *   Exemple : `CHECK (statut IN ('ACTIF', 'INACTIF'))` garantit que personne ne pourra insérer un statut bizarre comme "EN_PAUSE" si ce n'est pas prévu.
*   **Bénéfice :** Même si un bug survient dans le code Javascript, la base de données reste "propre" et refuse les mauvaises données.

### 🔗 FOREIGN KEY & CASCADE (Cohérence)
*   **C'est quoi ?** Le lien sacré entre les tables.
*   **Pourquoi ?** Pour garantir qu'un `lot` appartient toujours à un `syndicat` réel. 
*   **ON DELETE CASCADE :** Si on supprime un Syndicat (la résidence), le système supprime automatiquement tous les lots, factures et paiements liés. Cela évite les "données orphelines" qui polluent la base.

---

## 2. Dictionnaire des Tables

| Table | Rôle Principal | Pourquoi l'utiliser ? |
| :--- | :--- | :--- |
| **role** | Droits d'accès | Définir qui est Admin, Syndic ou Copropriétaire. |
| **syndicat** | La Résidence | Centraliser toutes les infos d'une copropriété (adresse, nom). |
| **utilisateur** | Les Personnes | Gérer les comptes, les emails et la sécurité (mots de passe). |
| **lot** | Les Biens | Référencer les appartements, parkings et leurs tantièmes (quote-part). |
| **lot_utilisateur** | Propriété | Savoir quel utilisateur possède quel appartement (lien N-N). |
| **cotisation** | Modèle de Frais | Définir comment une charge (ex: ascenseur) est répartie. |
| **exercice_comptable**| Année Fiscale | Isoler les comptes année par année pour le bilan annuel. |
| **appel_fonds** | Le Projet | Le montant total décidé lors d'une assemblée pour une charge. |
| **appel_fonds_detail**| La Facture | Le montant spécifique que chaque copropriétaire doit payer. |
| **paiement** | L'Encaissement | Tracer l'argent reçu, le mode de paiement et la date. |
| **banque / caisse** | Trésorerie | Suivre les soldes réels d'argent disponibles. |
| **mouvement_financier**| Journal | Historique de chaque centime qui entre ou sort (Audit). |
| **fournisseur** | Partenaires | Liste des entreprises (maintenance, électricité, etc.). |
| **depense / achat** | Sorties d'argent | Enregistrer les factures payées aux fournisseurs. |

---

## 3. Le Script SQL Complet

```sql
-- ===============================
-- ROLE
-- ===============================
CREATE TABLE role (
  id_role INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nom_role VARCHAR(100) UNIQUE NOT NULL
);

-- ===============================
-- SYNDICAT
-- ===============================
CREATE TABLE syndicat (
  id_syndicat INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nom VARCHAR(255) NOT NULL,
  adresse VARCHAR(255),
  ville VARCHAR(100),
  date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===============================
-- UTILISATEUR
-- ===============================
CREATE TABLE utilisateur (
  id_utilisateur INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nom VARCHAR(100),
  prenom VARCHAR(100),
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  id_role INT NOT NULL,
  id_syndicat INT,
  created_by INT,
  statut_compte VARCHAR(50) DEFAULT 'ACTIF'
    CHECK (statut_compte IN ('ACTIF','INACTIF','SUSPENDU')),
  premiere_connexion BOOLEAN DEFAULT TRUE,
  date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (id_role) REFERENCES role(id_role),
  FOREIGN KEY (id_syndicat) REFERENCES syndicat(id_syndicat) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES utilisateur(id_utilisateur)
);

CREATE INDEX idx_utilisateur_role ON utilisateur(id_role);
CREATE INDEX idx_utilisateur_syndicat ON utilisateur(id_syndicat);

-- ===============================
-- LOT
-- ===============================
CREATE TABLE lot (
  id_lot INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_syndicat INT NOT NULL,
  numero_lot VARCHAR(50),
  type_lot VARCHAR(50),
  superficie DOUBLE PRECISION,
  quote_part DECIMAL(10,5) NOT NULL CHECK (quote_part > 0),

  FOREIGN KEY (id_syndicat) REFERENCES syndicat(id_syndicat) ON DELETE CASCADE
);

CREATE INDEX idx_lot_syndicat ON lot(id_syndicat);

-- ===============================
-- LOT UTILISATEUR
-- ===============================
CREATE TABLE lot_utilisateur (
  id_affectation INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_lot INT NOT NULL,
  id_utilisateur INT NOT NULL,
  date_affectation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  UNIQUE (id_lot, id_utilisateur),
  FOREIGN KEY (id_lot) REFERENCES lot(id_lot) ON DELETE CASCADE,
  FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE
);

-- ===============================
-- COTISATION
-- ===============================
CREATE TABLE cotisation (
  id_cotisation INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_syndicat INT NOT NULL,
  type VARCHAR(100),
  montant DECIMAL(12,2) NOT NULL CHECK (montant > 0),
  description TEXT,
  mode_repartition VARCHAR(20) NOT NULL
    CHECK (mode_repartition IN ('EGALITAIRE','QUOTE_PART')),

  FOREIGN KEY (id_syndicat) REFERENCES syndicat(id_syndicat) ON DELETE CASCADE
);

-- ===============================
-- EXERCICE COMPTABLE
-- ===============================
CREATE TABLE exercice_comptable (
  id_exercice INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  annee INT NOT NULL UNIQUE,
  date_debut DATE NOT NULL,
  date_fin DATE NOT NULL
);

-- ===============================
-- APPEL DE FONDS
-- ===============================
CREATE TABLE appel_fonds (
  id_appel INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_cotisation INT NOT NULL,
  id_exercice INT NOT NULL,
  montant_total DECIMAL(12,2) NOT NULL CHECK (montant_total > 0),
  date_emission DATE DEFAULT CURRENT_DATE,
  date_limite DATE,
  description TEXT,

  FOREIGN KEY (id_cotisation) REFERENCES cotisation(id_cotisation) ON DELETE CASCADE,
  FOREIGN KEY (id_exercice) REFERENCES exercice_comptable(id_exercice)
);

-- ===============================
-- APPEL DETAIL
-- ===============================
CREATE TABLE appel_fonds_detail (
  id_detail INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_appel INT NOT NULL,
  id_lot INT NOT NULL,
  montant DECIMAL(12,2) NOT NULL CHECK (montant > 0),
  statut VARCHAR(50) DEFAULT 'EN_ATTENTE'
    CHECK (statut IN ('EN_ATTENTE','PAYE','PARTIEL')),

  UNIQUE (id_appel, id_lot),
  FOREIGN KEY (id_appel) REFERENCES appel_fonds(id_appel) ON DELETE CASCADE,
  FOREIGN KEY (id_lot) REFERENCES lot(id_lot) ON DELETE CASCADE
);

-- ===============================
-- PAIEMENT
-- ===============================
CREATE TABLE paiement (
  id_paiement INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_detail INT NOT NULL,
  id_utilisateur INT NOT NULL,
  mode_paiement VARCHAR(50),
  montant DECIMAL(12,2) NOT NULL CHECK (montant > 0),
  statut VARCHAR(50) DEFAULT 'VALIDE'
    CHECK (statut IN ('VALIDE','ANNULE')),
  date_paiement TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (id_detail) REFERENCES appel_fonds_detail(id_detail) ON DELETE CASCADE,
  FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id_utilisateur)
);

-- ===============================
-- BANQUE / CAISSE / MOUVEMENTS
-- ===============================
CREATE TABLE banque (
  id_banque INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_syndicat INT NOT NULL,
  nom_banque VARCHAR(255),
  rib VARCHAR(100),
  solde DECIMAL(15,2) NOT NULL DEFAULT 0,
  FOREIGN KEY (id_syndicat) REFERENCES syndicat(id_syndicat) ON DELETE CASCADE
);

CREATE TABLE caisse (
  id_caisse INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_syndicat INT NOT NULL,
  type_caisse VARCHAR(100),
  solde DECIMAL(15,2) NOT NULL DEFAULT 0,
  FOREIGN KEY (id_syndicat) REFERENCES syndicat(id_syndicat) ON DELETE CASCADE
);

CREATE TABLE mouvement_financier (
  id_mouvement INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_syndicat INT NOT NULL,
  id_exercice INT NOT NULL,
  id_banque INT,
  id_caisse INT,
  type VARCHAR(50) NOT NULL CHECK (type IN ('ENTREE','SORTIE')),
  montant DECIMAL(15,2) NOT NULL CHECK (montant > 0),
  origine VARCHAR(100),
  date_mouvement TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CHECK ((id_banque IS NOT NULL AND id_caisse IS NULL) OR (id_banque IS NULL AND id_caisse IS NOT NULL)),
  FOREIGN KEY (id_syndicat) REFERENCES syndicat(id_syndicat) ON DELETE CASCADE,
  FOREIGN KEY (id_exercice) REFERENCES exercice_comptable(id_exercice),
  FOREIGN KEY (id_banque) REFERENCES banque(id_banque),
  FOREIGN KEY (id_caisse) REFERENCES caisse(id_caisse)
);
```
