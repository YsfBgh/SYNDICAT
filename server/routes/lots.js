const express = require('express');
const pool = require('../db/pool');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/lots
router.get('/', async (req, res) => {
    try {
        let query, params = [];

        if (req.user.role === 'COPROPRIETAIRE') {
            // COPROPRIETAIRE: only see lots assigned to them
            query = `
              SELECT l.*, s.nom as nom_syndicat 
              FROM lot l 
              JOIN syndicat s ON l.id_syndicat = s.id_syndicat
              JOIN lot_utilisateur lu ON l.id_lot = lu.id_lot
              WHERE lu.id_utilisateur = $1
              ORDER BY l.numero_lot`;
            params = [req.user.id];
        } else {
            query = `
              SELECT l.*, s.nom as nom_syndicat 
              FROM lot l 
              JOIN syndicat s ON l.id_syndicat = s.id_syndicat`;

            if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
                params.push(req.user.id_syndicat);
                query += ` WHERE l.id_syndicat = $${params.length}`;
            } else if (req.query.id_syndicat) {
                params.push(req.query.id_syndicat);
                query += ` WHERE l.id_syndicat = $${params.length}`;
            }

            query += ' ORDER BY l.numero_lot';
        }

        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/lots/:id
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT l.*, s.nom as nom_syndicat FROM lot l JOIN syndicat s ON l.id_syndicat = s.id_syndicat WHERE l.id_lot = $1`,
            [req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Lot non trouvé' });

        // Security check for SYNDIC
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat && result.rows[0].id_syndicat !== req.user.id_syndicat) {
            return res.status(403).json({ error: 'Accès refusé' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/lots
router.post('/', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        const { numero_lot, type_lot, superficie, quote_part } = req.body;
        // SYNDIC: force their own syndicat
        const id_syndicat = req.user.role === 'SYNDIC' ? req.user.id_syndicat : req.body.id_syndicat;
        if (!id_syndicat || !quote_part) return res.status(400).json({ error: 'Syndicat et quote-part requis' });

        const result = await pool.query(
            'INSERT INTO lot (id_syndicat, numero_lot, type_lot, superficie, quote_part) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [id_syndicat, numero_lot, type_lot, superficie, quote_part]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/lots/:id
router.put('/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        // SYNDIC: verify lot belongs to their syndicat
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const check = await pool.query('SELECT id_lot FROM lot WHERE id_lot = $1 AND id_syndicat = $2', [req.params.id, req.user.id_syndicat]);
            if (check.rows.length === 0) return res.status(403).json({ error: 'Accès refusé' });
        }
        const { numero_lot, type_lot, superficie, quote_part } = req.body;
        const result = await pool.query(
            'UPDATE lot SET numero_lot=$1, type_lot=$2, superficie=$3, quote_part=$4 WHERE id_lot=$5 RETURNING *',
            [numero_lot, type_lot, superficie, quote_part, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Lot non trouvé' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/lots/:id
router.delete('/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const check = await pool.query('SELECT id_lot FROM lot WHERE id_lot = $1 AND id_syndicat = $2', [req.params.id, req.user.id_syndicat]);
            if (check.rows.length === 0) return res.status(403).json({ error: 'Accès refusé' });
        }
        await pool.query('DELETE FROM lot WHERE id_lot = $1', [req.params.id]);
        res.json({ message: 'Lot supprimé' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
