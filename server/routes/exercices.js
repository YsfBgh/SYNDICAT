const express = require('express');
const pool = require('../db/pool');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/exercices
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM exercice_comptable ORDER BY annee DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/exercices
router.post('/', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        const { annee, date_debut, date_fin } = req.body;
        if (!annee || !date_debut || !date_fin) {
            return res.status(400).json({ error: 'Année, date début et date fin requis' });
        }
        const result = await pool.query(
            'INSERT INTO exercice_comptable (annee, date_debut, date_fin) VALUES ($1, $2, $3) RETURNING *',
            [annee, date_debut, date_fin]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        if (err.code === '23505') return res.status(400).json({ error: 'Cet exercice existe déjà' });
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/exercices/:id
router.put('/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        const { annee, date_debut, date_fin } = req.body;
        const result = await pool.query(
            'UPDATE exercice_comptable SET annee = $1, date_debut = $2, date_fin = $3 WHERE id_exercice = $4 RETURNING *',
            [annee, date_debut, date_fin, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Exercice non trouvé' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/exercices/:id
router.delete('/:id', roleMiddleware('ADMIN'), async (req, res) => {
    try {
        const result = await pool.query('DELETE FROM exercice_comptable WHERE id_exercice = $1 RETURNING *', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Exercice non trouvé' });
        res.json({ message: 'Exercice supprimé' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
