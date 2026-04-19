const express = require('express');
const pool = require('../db/pool');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// ============ FOURNISSEURS ============

// GET /api/fournisseurs
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM fournisseur ORDER BY nom');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/fournisseurs/:id
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM fournisseur WHERE id_fournisseur = $1', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Fournisseur non trouvé' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/fournisseurs
router.post('/', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        const { nom, tel, email, adresse } = req.body;
        if (!nom) return res.status(400).json({ error: 'Le nom est requis' });

        const result = await pool.query(
            'INSERT INTO fournisseur (nom, tel, email, adresse) VALUES ($1, $2, $3, $4) RETURNING *',
            [nom, tel, email, adresse]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/fournisseurs/:id
router.put('/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        const { nom, tel, email, adresse } = req.body;
        const result = await pool.query(
            'UPDATE fournisseur SET nom = $1, tel = $2, email = $3, adresse = $4 WHERE id_fournisseur = $5 RETURNING *',
            [nom, tel, email, adresse, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Fournisseur non trouvé' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/fournisseurs/:id
router.delete('/:id', roleMiddleware('ADMIN'), async (req, res) => {
    try {
        await pool.query('DELETE FROM fournisseur WHERE id_fournisseur = $1', [req.params.id]);
        res.json({ message: 'Fournisseur supprimé' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
