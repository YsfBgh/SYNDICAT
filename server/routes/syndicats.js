const express = require('express');
const pool = require('../db/pool');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/syndicats
router.get('/', async (req, res) => {
    try {
        let query = 'SELECT * FROM syndicat';
        const params = [];

        // SYNDIC: only see their own syndicat
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            query += ' WHERE id_syndicat = $1';
            params.push(req.user.id_syndicat);
        }

        query += ' ORDER BY nom';
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/syndicats — ADMIN only
router.post('/', roleMiddleware('ADMIN'), async (req, res) => {
    try {
        const { nom, adresse, ville } = req.body;
        if (!nom) return res.status(400).json({ error: 'Le nom est requis' });
        const result = await pool.query(
            'INSERT INTO syndicat (nom, adresse, ville) VALUES ($1, $2, $3) RETURNING *',
            [nom, adresse, ville]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/syndicats/:id — ADMIN or SYNDIC (own syndicat only)
router.put('/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        // SYNDIC can only edit their own syndicat
        if (req.user.role === 'SYNDIC' && parseInt(req.params.id) !== req.user.id_syndicat) {
            return res.status(403).json({ error: 'Accès refusé' });
        }
        const { nom, adresse, ville } = req.body;
        const result = await pool.query(
            'UPDATE syndicat SET nom = $1, adresse = $2, ville = $3 WHERE id_syndicat = $4 RETURNING *',
            [nom, adresse, ville, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Syndicat non trouvé' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/syndicats/:id — ADMIN only
router.delete('/:id', roleMiddleware('ADMIN'), async (req, res) => {
    try {
        await pool.query('DELETE FROM syndicat WHERE id_syndicat = $1', [req.params.id]);
        res.json({ message: 'Syndicat supprimé' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
