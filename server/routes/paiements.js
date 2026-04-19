const express = require('express');
const pool = require('../db/pool');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/paiements
router.get('/', async (req, res) => {
    try {
        let query = `
          SELECT p.*, u.nom as nom_utilisateur, u.prenom as prenom_utilisateur,
                 afd.id_lot, l.numero_lot,
                 afd.montant as montant_detail, afd.statut as statut_detail
          FROM paiement p
          JOIN utilisateur u ON p.id_utilisateur = u.id_utilisateur
          JOIN appel_fonds_detail afd ON p.id_detail = afd.id_detail
          JOIN lot l ON afd.id_lot = l.id_lot
        `;
        const params = [];

        if (req.user.role === 'COPROPRIETAIRE') {
            // COPROPRIETAIRE: only their own payments
            params.push(req.user.id);
            query += ` WHERE p.id_utilisateur = $${params.length}`;
        } else if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            // SYNDIC: only payments for lots in their syndicat
            params.push(req.user.id_syndicat);
            query += ` WHERE l.id_syndicat = $${params.length}`;
        }

        query += ' ORDER BY p.date_paiement DESC';
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/paiements — ADMIN or SYNDIC
router.post('/', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const { id_detail, id_utilisateur, mode_paiement, montant } = req.body;

        if (!id_detail || !id_utilisateur || !montant) {
            return res.status(400).json({ error: 'Champs requis manquants' });
        }

        // SYNDIC: verify the detail belongs to their syndicat
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const detailCheck = await client.query(
                `SELECT afd.id_detail FROM appel_fonds_detail afd
                 JOIN lot l ON afd.id_lot = l.id_lot
                 WHERE afd.id_detail = $1 AND l.id_syndicat = $2`,
                [id_detail, req.user.id_syndicat]
            );
            if (detailCheck.rows.length === 0) {
                return res.status(403).json({ error: 'Accès refusé: ce lot ne fait pas partie de votre syndicat' });
            }
        }

        const result = await client.query(
            `INSERT INTO paiement (id_detail, id_utilisateur, mode_paiement, montant)
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [id_detail, id_utilisateur, mode_paiement, montant]
        );

        // Update detail status
        const totalPaid = await client.query(
            `SELECT COALESCE(SUM(montant),0) as total FROM paiement WHERE id_detail = $1 AND statut = 'VALIDE'`,
            [id_detail]
        );
        const detailRow = await client.query('SELECT montant FROM appel_fonds_detail WHERE id_detail = $1', [id_detail]);
        const newStatus = parseFloat(totalPaid.rows[0].total) >= parseFloat(detailRow.rows[0].montant) ? 'PAYE' : 'PARTIEL';
        await client.query('UPDATE appel_fonds_detail SET statut = $1 WHERE id_detail = $2', [newStatus, id_detail]);

        await client.query('COMMIT');
        res.status(201).json(result.rows[0]);
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

// PUT /api/paiements/:id/annuler — ADMIN or SYNDIC
router.put('/:id/annuler', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE paiement SET statut = 'ANNULE' WHERE id_paiement = $1 RETURNING *`,
            [req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Paiement non trouvé' });

        // Recalculate detail status
        const paiement = result.rows[0];
        const totalPaid = await pool.query(
            `SELECT COALESCE(SUM(montant),0) as total FROM paiement WHERE id_detail = $1 AND statut = 'VALIDE'`,
            [paiement.id_detail]
        );
        const detailRow = await pool.query('SELECT montant FROM appel_fonds_detail WHERE id_detail = $1', [paiement.id_detail]);
        const total = parseFloat(totalPaid.rows[0].total);
        const newStatus = total <= 0 ? 'EN_ATTENTE' : (total >= parseFloat(detailRow.rows[0].montant) ? 'PAYE' : 'PARTIEL');
        await pool.query('UPDATE appel_fonds_detail SET statut = $1 WHERE id_detail = $2', [newStatus, paiement.id_detail]);

        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
