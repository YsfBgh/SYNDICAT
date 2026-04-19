const pool = require('./pool');
const bcrypt = require('bcryptjs');

const schema = `
-- ============================================================
-- 🏆 SYNDICAT DATABASE SCHEMA - VERSION 10/10 (ULTRA-OPTIMIZED)
-- ============================================================

CREATE TABLE IF NOT EXISTS role (
  id_role INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nom_role VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS syndicat (
  id_syndicat INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nom VARCHAR(255) NOT NULL,
  adresse VARCHAR(255),
  ville VARCHAR(100),
  date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS utilisateur (
  id_utilisateur INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nom VARCHAR(100),
  prenom VARCHAR(100),
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  id_role INT NOT NULL,
  id_syndicat INT,
  created_by INT,
  statut_compte VARCHAR(50) DEFAULT 'ACTIF'
    CONSTRAINT ck_user_statut CHECK (statut_compte IN ('ACTIF','INACTIF','SUSPENDU')),
  premiere_connexion BOOLEAN DEFAULT TRUE,
  date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_user_role FOREIGN KEY (id_role) REFERENCES role(id_role),
  CONSTRAINT fk_user_syndicat FOREIGN KEY (id_syndicat) REFERENCES syndicat(id_syndicat) ON DELETE CASCADE,
  CONSTRAINT fk_user_creator FOREIGN KEY (created_by) REFERENCES utilisateur(id_utilisateur) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_user_email ON utilisateur(email);
CREATE INDEX IF NOT EXISTS idx_user_syndicat ON utilisateur(id_syndicat);

CREATE TABLE IF NOT EXISTS lot (
  id_lot INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_syndicat INT NOT NULL,
  numero_lot VARCHAR(50),
  type_lot VARCHAR(50),
  superficie DOUBLE PRECISION,
  quote_part DECIMAL(10,5) NOT NULL CONSTRAINT ck_lot_quote CHECK (quote_part > 0),
  CONSTRAINT fk_lot_syndicat FOREIGN KEY (id_syndicat) REFERENCES syndicat(id_syndicat) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_lot_syndicat ON lot(id_syndicat);

CREATE TABLE IF NOT EXISTS lot_utilisateur (
  id_affectation INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_lot INT NOT NULL,
  id_utilisateur INT NOT NULL,
  date_affectation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (id_lot, id_utilisateur),
  CONSTRAINT fk_lu_lot FOREIGN KEY (id_lot) REFERENCES lot(id_lot) ON DELETE CASCADE,
  CONSTRAINT fk_lu_user FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exercice_comptable (
  id_exercice INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  annee INT NOT NULL UNIQUE,
  date_debut DATE NOT NULL,
  date_fin DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS cotisation (
  id_cotisation INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_syndicat INT NOT NULL,
  type VARCHAR(100),
  montant DECIMAL(12,2) NOT NULL CONSTRAINT ck_cotis_montant CHECK (montant > 0),
  description TEXT,
  mode_repartition VARCHAR(20) NOT NULL
    CONSTRAINT ck_cotis_mode CHECK (mode_repartition IN ('EGALITAIRE','QUOTE_PART')),
  CONSTRAINT fk_cotis_syndicat FOREIGN KEY (id_syndicat) REFERENCES syndicat(id_syndicat) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS appel_fonds (
  id_appel INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_cotisation INT NOT NULL,
  id_exercice INT NOT NULL,
  montant_total DECIMAL(12,2) NOT NULL CONSTRAINT ck_appel_total CHECK (montant_total > 0),
  date_emission DATE DEFAULT CURRENT_DATE,
  date_limite DATE,
  description TEXT,
  CONSTRAINT fk_appel_cotis FOREIGN KEY (id_cotisation) REFERENCES cotisation(id_cotisation) ON DELETE CASCADE,
  CONSTRAINT fk_appel_exercice FOREIGN KEY (id_exercice) REFERENCES exercice_comptable(id_exercice)
);

CREATE TABLE IF NOT EXISTS appel_fonds_detail (
  id_detail INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_appel INT NOT NULL,
  id_lot INT NOT NULL,
  montant DECIMAL(12,2) NOT NULL CONSTRAINT ck_detail_montant CHECK (montant > 0),
  statut VARCHAR(50) DEFAULT 'EN_ATTENTE'
    CONSTRAINT ck_detail_statut CHECK (statut IN ('EN_ATTENTE','PAYE','PARTIEL')),
  UNIQUE (id_appel, id_lot),
  CONSTRAINT fk_detail_appel FOREIGN KEY (id_appel) REFERENCES appel_fonds(id_appel) ON DELETE CASCADE,
  CONSTRAINT fk_detail_lot FOREIGN KEY (id_lot) REFERENCES lot(id_lot) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_detail_search ON appel_fonds_detail(id_appel, statut);

CREATE TABLE IF NOT EXISTS paiement (
  id_paiement INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_detail INT NOT NULL,
  id_utilisateur INT NOT NULL,
  mode_paiement VARCHAR(50),
  montant DECIMAL(12,2) NOT NULL CONSTRAINT ck_paie_montant CHECK (montant > 0),
  statut VARCHAR(50) DEFAULT 'VALIDE'
    CONSTRAINT ck_paie_statut CHECK (statut IN ('VALIDE','ANNULE')),
  date_paiement TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_paie_detail FOREIGN KEY (id_detail) REFERENCES appel_fonds_detail(id_detail) ON DELETE CASCADE,
  CONSTRAINT fk_paie_user FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id_utilisateur)
);

CREATE TABLE IF NOT EXISTS banque (
  id_banque INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_syndicat INT NOT NULL,
  nom_banque VARCHAR(255),
  rib VARCHAR(100),
  solde DECIMAL(15,2) NOT NULL DEFAULT 0,
  CONSTRAINT fk_banque_syndicat FOREIGN KEY (id_syndicat) REFERENCES syndicat(id_syndicat) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS caisse (
  id_caisse INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_syndicat INT NOT NULL,
  type_caisse VARCHAR(100),
  solde DECIMAL(15,2) NOT NULL DEFAULT 0,
  CONSTRAINT fk_caisse_syndicat FOREIGN KEY (id_syndicat) REFERENCES syndicat(id_syndicat) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS mouvement_financier (
  id_mouvement INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_syndicat INT NOT NULL,
  id_exercice INT NOT NULL,
  id_banque INT,
  id_caisse INT,
  type VARCHAR(50) NOT NULL CONSTRAINT ck_mouv_type CHECK (type IN ('ENTREE','SORTIE')),
  montant DECIMAL(15,2) NOT NULL CONSTRAINT ck_mouv_montant CHECK (montant > 0),
  origine VARCHAR(100),
  date_mouvement TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ck_mouv_target CHECK ( (id_banque IS NOT NULL AND id_caisse IS NULL) OR (id_banque IS NULL AND id_caisse IS NOT NULL) ),
  CONSTRAINT fk_mouv_syndicat FOREIGN KEY (id_syndicat) REFERENCES syndicat(id_syndicat) ON DELETE CASCADE,
  CONSTRAINT fk_mouv_exercice FOREIGN KEY (id_exercice) REFERENCES exercice_comptable(id_exercice),
  CONSTRAINT fk_mouv_banque FOREIGN KEY (id_banque) REFERENCES banque(id_banque),
  CONSTRAINT fk_mouv_caisse FOREIGN KEY (id_caisse) REFERENCES caisse(id_caisse)
);

CREATE INDEX IF NOT EXISTS idx_mouv_reporting ON mouvement_financier(id_syndicat, id_exercice, date_mouvement);

CREATE TABLE IF NOT EXISTS fournisseur (
  id_fournisseur INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nom VARCHAR(255) NOT NULL,
  tel VARCHAR(50),
  email VARCHAR(255),
  adresse VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS depense (
  id_depense INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_syndicat INT NOT NULL,
  id_exercice INT NOT NULL,
  montant DECIMAL(12,2) NOT NULL CONSTRAINT ck_dep_montant CHECK (montant > 0),
  categorie VARCHAR(100),
  description TEXT,
  date_depense DATE DEFAULT CURRENT_DATE,
  CONSTRAINT fk_dep_syndicat FOREIGN KEY (id_syndicat) REFERENCES syndicat(id_syndicat) ON DELETE CASCADE,
  CONSTRAINT fk_dep_exercice FOREIGN KEY (id_exercice) REFERENCES exercice_comptable(id_exercice)
);

CREATE INDEX IF NOT EXISTS idx_depense_reporting ON depense(id_syndicat, id_exercice);

CREATE TABLE IF NOT EXISTS achat (
  id_achat INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_syndicat INT NOT NULL,
  id_fournisseur INT NOT NULL,
  id_exercice INT NOT NULL,
  montant DECIMAL(12,2) NOT NULL CONSTRAINT ck_achat_montant CHECK (montant > 0),
  date_achat DATE DEFAULT CURRENT_DATE,
  CONSTRAINT fk_achat_syndicat FOREIGN KEY (id_syndicat) REFERENCES syndicat(id_syndicat) ON DELETE CASCADE,
  CONSTRAINT fk_achat_fournisseur FOREIGN KEY (id_fournisseur) REFERENCES fournisseur(id_fournisseur),
  CONSTRAINT fk_achat_exercice FOREIGN KEY (id_exercice) REFERENCES exercice_comptable(id_exercice)
);

CREATE INDEX IF NOT EXISTS idx_achat_reporting ON achat(id_syndicat, id_fournisseur, id_exercice);
`;

async function setup() {
  try {
    console.log('🔧 Setting up database schema...');
    await pool.query(schema);
    console.log('✅ Schema created successfully!');

    // Seed roles
    const roles = ['ADMIN', 'SYNDIC', 'COPROPRIETAIRE'];
    for (const role of roles) {
      await pool.query(
        'INSERT INTO role (nom_role) VALUES ($1) ON CONFLICT (nom_role) DO NOTHING',
        [role]
      );
    }
    console.log('✅ Roles seeded!');

    // Seed admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);
    const adminExists = await pool.query("SELECT * FROM utilisateur WHERE email = 'admin@syndicat.com'");
    if (adminExists.rows.length === 0) {
      const roleResult = await pool.query("SELECT id_role FROM role WHERE nom_role = 'ADMIN'");
      await pool.query(
        `INSERT INTO utilisateur (nom, prenom, email, password, id_role, premiere_connexion)
         VALUES ('Admin', 'System', 'admin@syndicat.com', $1, $2, FALSE)`,
        [hashedPassword, roleResult.rows[0].id_role]
      );
      console.log('✅ Admin user created (admin@syndicat.com / admin123)');
    }

    // Seed default exercice comptable
    const exExists = await pool.query("SELECT * FROM exercice_comptable WHERE annee = 2026");
    if (exExists.rows.length === 0) {
      await pool.query(
        `INSERT INTO exercice_comptable (annee, date_debut, date_fin)
         VALUES (2026, '2026-01-01', '2026-12-31')`
      );
      console.log('✅ Default exercice comptable 2026 created');
    }

    console.log('\\n🎉 Database setup complete!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Setup failed:', err.message);
    process.exit(1);
  }
}

setup();
