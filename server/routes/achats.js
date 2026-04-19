const express = require('express');
const pool = require('../db/pool');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/achats
router.get('/', async (req, res) => {
    try {
        let query = `SELECT a.*, s.nom as nom_syndicat, f.nom as nom_fournisseur, ec.annee
      FROM achat a JOIN syndicat s ON a.id_syndicat = s.id_syndicat
      JOIN fournisseur f ON a.id_fournisseur = f.id_fournisseur
      JOIN exercice_comptable ec ON a.id_exercice = ec.id_exercice`;
        const params = [];

        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            params.push(req.user.id_syndicat);
            query += ` WHERE a.id_syndicat = $${params.length}`;
        } else if (req.query.id_syndicat) {
            params.push(req.query.id_syndicat);
            query += ` WHERE a.id_syndicat = $${params.length}`;
        }

        query += ' ORDER BY a.date_achat DESC';
        res.json((await pool.query(query, params)).rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/achats
router.post('/', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        const { id_fournisseur, id_exercice, montant, date_achat } = req.body;
        const id_syndicat = req.user.role === 'SYNDIC' ? req.user.id_syndicat : req.body.id_syndicat;
        if (!id_syndicat || !id_fournisseur || !id_exercice || !montant)
            return res.status(400).json({ error: 'Champs requis manquants' });
        const result = await pool.query(
            `INSERT INTO achat (id_syndicat,id_fournisseur,id_exercice,montant,date_achat) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
            [id_syndicat, id_fournisseur, id_exercice, montant, date_achat || new Date()]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/achats/:id
router.put('/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const check = await pool.query('SELECT id_achat FROM achat WHERE id_achat = $1 AND id_syndicat = $2', [req.params.id, req.user.id_syndicat]);
            if (check.rows.length === 0) return res.status(403).json({ error: 'Accès refusé' });
        }
        const { id_fournisseur, montant, date_achat } = req.body;
        const result = await pool.query(
            `UPDATE achat SET id_fournisseur=$1,montant=$2,date_achat=$3 WHERE id_achat=$4 RETURNING *`,
            [id_fournisseur, montant, date_achat, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Non trouvé' });
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/achats/:id
router.delete('/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const check = await pool.query('SELECT id_achat FROM achat WHERE id_achat = $1 AND id_syndicat = $2', [req.params.id, req.user.id_syndicat]);
            if (check.rows.length === 0) return res.status(403).json({ error: 'Accès refusé' });
        }
        await pool.query('DELETE FROM achat WHERE id_achat = $1', [req.params.id]);
        res.json({ message: 'Supprimé' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
