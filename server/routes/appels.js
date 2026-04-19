const express = require('express');
const pool = require('../db/pool');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/appels
router.get('/', async (req, res) => {
    try {
        let query, params = [];

        if (req.user.role === 'COPROPRIETAIRE') {
            // COPROPRIETAIRE: only see appels that have details for their assigned lots
            query = `
              SELECT DISTINCT af.*, c.type as cotisation_type, s.nom as nom_syndicat, ec.annee
              FROM appel_fonds af
              JOIN cotisation c ON af.id_cotisation = c.id_cotisation
              JOIN syndicat s ON c.id_syndicat = s.id_syndicat
              JOIN exercice_comptable ec ON af.id_exercice = ec.id_exercice
              JOIN appel_fonds_detail afd ON af.id_appel = afd.id_appel
              JOIN lot_utilisateur lu ON afd.id_lot = lu.id_lot
              WHERE lu.id_utilisateur = $1
              ORDER BY af.date_emission DESC`;
            params = [req.user.id];
        } else {
            query = `
              SELECT af.*, c.type as cotisation_type, s.nom as nom_syndicat, ec.annee
              FROM appel_fonds af
              JOIN cotisation c ON af.id_cotisation = c.id_cotisation
              JOIN syndicat s ON c.id_syndicat = s.id_syndicat
              JOIN exercice_comptable ec ON af.id_exercice = ec.id_exercice`;

            if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
                params.push(req.user.id_syndicat);
                query += ` WHERE c.id_syndicat = $${params.length}`;
            }

            query += ' ORDER BY af.date_emission DESC';
        }

        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/appels/:id/details
router.get('/:id/details', async (req, res) => {
    try {
        let query = `
          SELECT afd.*, l.numero_lot, l.type_lot, l.quote_part, l.id_syndicat
          FROM appel_fonds_detail afd
          JOIN lot l ON afd.id_lot = l.id_lot
          WHERE afd.id_appel = $1`;
        const params = [req.params.id];

        // COPROPRIETAIRE: only see details for their own lots
        if (req.user.role === 'COPROPRIETAIRE') {
            query += ` AND l.id_lot IN (SELECT id_lot FROM lot_utilisateur WHERE id_utilisateur = $2)`;
            params.push(req.user.id);
        } else if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            query += ` AND l.id_syndicat = $2`;
            params.push(req.user.id_syndicat);
        }

        query += ' ORDER BY l.numero_lot';
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/appels — ADMIN or SYNDIC
router.post('/', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const { id_cotisation, id_exercice, montant_total, date_limite, description } = req.body;

        if (!id_cotisation || !id_exercice || !montant_total) {
            return res.status(400).json({ error: 'Cotisation, exercice et montant requis' });
        }

        // Verify cotisation belongs to SYNDIC's syndicat
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const cotisCheck = await client.query('SELECT id_cotisation FROM cotisation WHERE id_cotisation = $1 AND id_syndicat = $2', [id_cotisation, req.user.id_syndicat]);
            if (cotisCheck.rows.length === 0) return res.status(403).json({ error: 'Accès refusé: cotisation hors de votre syndicat' });
        }

        // Get the syndicat from the cotisation
        const cotisResult = await client.query('SELECT id_syndicat, mode_repartition FROM cotisation WHERE id_cotisation = $1', [id_cotisation]);
        if (cotisResult.rows.length === 0) return res.status(404).json({ error: 'Cotisation non trouvée' });
        const { id_syndicat, mode_repartition } = cotisResult.rows[0];

        // Create the appel
        const appelResult = await client.query(
            'INSERT INTO appel_fonds (id_cotisation, id_exercice, montant_total, date_limite, description) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [id_cotisation, id_exercice, montant_total, date_limite || null, description]
        );
        const appel = appelResult.rows[0];

        // Get lots for this syndicat
        const lotsResult = await client.query('SELECT * FROM lot WHERE id_syndicat = $1', [id_syndicat]);

        if (lotsResult.rows.length > 0) {
            for (const lot of lotsResult.rows) {
                let montant;
                if (mode_repartition === 'QUOTE_PART') {
                    montant = (parseFloat(montant_total) * parseFloat(lot.quote_part)).toFixed(2);
                } else {
                    montant = (parseFloat(montant_total) / lotsResult.rows.length).toFixed(2);
                }
                await client.query(
                    'INSERT INTO appel_fonds_detail (id_appel, id_lot, montant) VALUES ($1, $2, $3)',
                    [appel.id_appel, lot.id_lot, montant]
                );
            }
        }

        await client.query('COMMIT');
        res.status(201).json(appel);
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

// DELETE /api/appels/:id — ADMIN or SYNDIC
router.delete('/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        // SYNDIC: verify the appel belongs to their syndicat
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const check = await pool.query(
                `SELECT af.id_appel FROM appel_fonds af
                 JOIN cotisation c ON af.id_cotisation = c.id_cotisation
                 WHERE af.id_appel = $1 AND c.id_syndicat = $2`,
                [req.params.id, req.user.id_syndicat]
            );
            if (check.rows.length === 0) return res.status(403).json({ error: 'Accès refusé' });
        }
        await pool.query('DELETE FROM appel_fonds WHERE id_appel = $1', [req.params.id]);
        res.json({ message: 'Appel supprimé' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
