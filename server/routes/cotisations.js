const express = require('express');
const pool = require('../db/pool');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/cotisations
router.get('/', async (req, res) => {
    try {
        let query = `SELECT c.*, s.nom as nom_syndicat
      FROM cotisation c JOIN syndicat s ON c.id_syndicat = s.id_syndicat`;
        const params = [];

        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            params.push(req.user.id_syndicat);
            query += ` WHERE c.id_syndicat = $${params.length}`;
        }

        query += ' ORDER BY c.type';
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/cotisations
router.post('/', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        const { type, montant, description, mode_repartition } = req.body;
        const id_syndicat = req.user.role === 'SYNDIC' ? req.user.id_syndicat : req.body.id_syndicat;
        if (!id_syndicat || !montant || !mode_repartition) return res.status(400).json({ error: 'Champs requis manquants' });

        const result = await pool.query(
            'INSERT INTO cotisation (id_syndicat, type, montant, description, mode_repartition) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [id_syndicat, type, montant, description, mode_repartition]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/cotisations/:id
router.put('/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const check = await pool.query('SELECT id_cotisation FROM cotisation WHERE id_cotisation = $1 AND id_syndicat = $2', [req.params.id, req.user.id_syndicat]);
            if (check.rows.length === 0) return res.status(403).json({ error: 'Accès refusé' });
        }
        const { type, montant, description, mode_repartition } = req.body;
        const result = await pool.query(
            'UPDATE cotisation SET type=$1, montant=$2, description=$3, mode_repartition=$4 WHERE id_cotisation=$5 RETURNING *',
            [type, montant, description, mode_repartition, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Cotisation non trouvée' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/cotisations/:id
router.delete('/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const check = await pool.query('SELECT id_cotisation FROM cotisation WHERE id_cotisation = $1 AND id_syndicat = $2', [req.params.id, req.user.id_syndicat]);
            if (check.rows.length === 0) return res.status(403).json({ error: 'Accès refusé' });
        }
        await pool.query('DELETE FROM cotisation WHERE id_cotisation = $1', [req.params.id]);
        res.json({ message: 'Cotisation supprimée' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
