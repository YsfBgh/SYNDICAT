const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db/pool');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/utilisateurs
router.get('/', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        let query = `
      SELECT u.id_utilisateur, u.nom, u.prenom, u.email, u.id_role, r.nom_role,
             u.id_syndicat, s.nom as nom_syndicat, u.statut_compte, 
             u.premiere_connexion, u.date_creation, u.created_by
      FROM utilisateur u
      JOIN role r ON u.id_role = r.id_role
      LEFT JOIN syndicat s ON u.id_syndicat = s.id_syndicat
    `;
        const params = [];

        // Filter by syndicat for SYNDIC role
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            query += ' WHERE u.id_syndicat = $1';
            params.push(req.user.id_syndicat);
        } else if (req.query.id_syndicat) {
            params.push(req.query.id_syndicat);
            query += ` WHERE u.id_syndicat = $${params.length}`;
        }

        query += ' ORDER BY u.date_creation DESC';
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/utilisateurs/:id
router.get('/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT u.id_utilisateur, u.nom, u.prenom, u.email, u.id_role, r.nom_role,
              u.id_syndicat, s.nom as nom_syndicat, u.statut_compte,
              u.premiere_connexion, u.date_creation
       FROM utilisateur u
       JOIN role r ON u.id_role = r.id_role
       LEFT JOIN syndicat s ON u.id_syndicat = s.id_syndicat
       WHERE u.id_utilisateur = $1`,
            [req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });

        const user = result.rows[0];
        // Security check for SYNDIC
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat && user.id_syndicat !== req.user.id_syndicat) {
            return res.status(403).json({ error: 'Accès refusé' });
        }

        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/utilisateurs
router.post('/', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        const { nom, prenom, email, password, id_role } = req.body;
        if (!email || !password || !id_role) {
            return res.status(400).json({ error: 'Email, mot de passe et rôle requis' });
        }

        // SYNDIC: force their own syndicat
        const id_syndicat = req.user.role === 'SYNDIC' ? req.user.id_syndicat : req.body.id_syndicat;

        const hashed = await bcrypt.hash(password, 10);
        const result = await pool.query(
            `INSERT INTO utilisateur (nom, prenom, email, password, id_role, id_syndicat, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id_utilisateur, nom, prenom, email, id_role, id_syndicat, statut_compte`,
            [nom, prenom, email, hashed, id_role, id_syndicat || null, req.user.id]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        if (err.code === '23505') {
            return res.status(400).json({ error: 'Cet email est déjà utilisé' });
        }
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/utilisateurs/:id
router.put('/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        const { nom, prenom, email, id_role, statut_compte } = req.body;

        // SYNDIC: verify user belongs to their syndicat
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const check = await pool.query('SELECT id_syndicat FROM utilisateur WHERE id_utilisateur = $1', [req.params.id]);
            if (check.rows.length === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });
            if (check.rows[0].id_syndicat !== req.user.id_syndicat) {
                return res.status(403).json({ error: 'Accès refusé' });
            }
        }

        const id_syndicat = req.user.role === 'SYNDIC' ? req.user.id_syndicat : req.body.id_syndicat;

        const result = await pool.query(
            `UPDATE utilisateur 
       SET nom = $1, prenom = $2, email = $3, id_role = $4, id_syndicat = $5, statut_compte = $6
       WHERE id_utilisateur = $7
       RETURNING id_utilisateur, nom, prenom, email, id_role, id_syndicat, statut_compte`,
            [nom, prenom, email, id_role, id_syndicat || null, statut_compte, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/utilisateurs/:id
router.delete('/:id', roleMiddleware('ADMIN'), async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM utilisateur WHERE id_utilisateur = $1 RETURNING *',
            [req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });
        res.json({ message: 'Utilisateur supprimé' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
