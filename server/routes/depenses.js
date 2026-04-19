const express = require('express');
const pool = require('../db/pool');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/depenses
router.get('/', async (req, res) => {
    try {
        let query = `SELECT d.*, s.nom as nom_syndicat, ec.annee
      FROM depense d
      JOIN syndicat s ON d.id_syndicat = s.id_syndicat
      JOIN exercice_comptable ec ON d.id_exercice = ec.id_exercice`;
        const params = [];
        const conditions = [];

        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            params.push(req.user.id_syndicat);
            conditions.push(`d.id_syndicat = $${params.length}`);
        } else if (req.query.id_syndicat) {
            params.push(req.query.id_syndicat);
            conditions.push(`d.id_syndicat = $${params.length}`);
        }

        if (req.query.id_exercice) {
            params.push(req.query.id_exercice);
            conditions.push(`d.id_exercice = $${params.length}`);
        }

        if (conditions.length > 0) query += ' WHERE ' + conditions.join(' AND ');
        query += ' ORDER BY d.date_depense DESC';
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/depenses
router.post('/', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        const { id_exercice, montant, categorie, description, date_depense } = req.body;
        const id_syndicat = req.user.role === 'SYNDIC' ? req.user.id_syndicat : req.body.id_syndicat;
        if (!id_syndicat || !id_exercice || !montant) return res.status(400).json({ error: 'Champs requis manquants' });

        const result = await pool.query(
            `INSERT INTO depense (id_syndicat, id_exercice, montant, categorie, description, date_depense) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
            [id_syndicat, id_exercice, montant, categorie, description, date_depense || new Date()]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/depenses/:id
router.put('/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const check = await pool.query('SELECT id_depense FROM depense WHERE id_depense = $1 AND id_syndicat = $2', [req.params.id, req.user.id_syndicat]);
            if (check.rows.length === 0) return res.status(403).json({ error: 'Accès refusé' });
        }
        const { montant, categorie, description, date_depense } = req.body;
        const result = await pool.query(
            `UPDATE depense SET montant=$1, categorie=$2, description=$3, date_depense=$4 WHERE id_depense=$5 RETURNING *`,
            [montant, categorie, description, date_depense, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Dépense non trouvée' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/depenses/:id
router.delete('/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const check = await pool.query('SELECT id_depense FROM depense WHERE id_depense = $1 AND id_syndicat = $2', [req.params.id, req.user.id_syndicat]);
            if (check.rows.length === 0) return res.status(403).json({ error: 'Accès refusé' });
        }
        await pool.query('DELETE FROM depense WHERE id_depense = $1', [req.params.id]);
        res.json({ message: 'Dépense supprimée' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
