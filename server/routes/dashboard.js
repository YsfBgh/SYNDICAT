const express = require('express');
const pool = require('../db/pool');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/dashboard/stats
router.get('/stats', async (req, res) => {
    try {
        const syndicatFilter = req.user.id_syndicat ? req.user.id_syndicat : null;
        let stats = {};

        if (req.user.role === 'COPROPRIETAIRE') {
            // Stats for COPROPRIETAIRE
            const lots = await pool.query(
                'SELECT COUNT(*) FROM lot_utilisateur WHERE id_utilisateur = $1',
                [req.user.id]
            );
            const payments = await pool.query(
                'SELECT COALESCE(SUM(montant),0) as total FROM paiement WHERE id_utilisateur = $1 AND statut = \'VALIDE\'',
                [req.user.id]
            );
            const pendingAppels = await pool.query(
                `SELECT COUNT(*) FROM appel_fonds_detail afd
                 JOIN lot_utilisateur lu ON afd.id_lot = lu.id_lot
                 WHERE lu.id_utilisateur = $1 AND afd.statut != 'PAYE'`,
                [req.user.id]
            );

            stats = {
                lots: parseInt(lots.rows[0].count),
                total_paye: parseFloat(payments.rows[0].total),
                appels_en_attente: parseInt(pendingAppels.rows[0].count),
            };
        } else {
            // Stats for ADMIN and SYNDIC
            const syndicatsCount = syndicatFilter
                ? await pool.query('SELECT COUNT(*) FROM syndicat WHERE id_syndicat = $1', [syndicatFilter])
                : await pool.query('SELECT COUNT(*) FROM syndicat');

            const utilisateursCount = syndicatFilter
                ? await pool.query('SELECT COUNT(*) FROM utilisateur WHERE id_syndicat = $1', [syndicatFilter])
                : await pool.query('SELECT COUNT(*) FROM utilisateur');

            const lotsCount = syndicatFilter
                ? await pool.query('SELECT COUNT(*) FROM lot WHERE id_syndicat = $1', [syndicatFilter])
                : await pool.query('SELECT COUNT(*) FROM lot');

            const cotisationsCount = syndicatFilter
                ? await pool.query('SELECT COUNT(*) FROM cotisation WHERE id_syndicat = $1', [syndicatFilter])
                : await pool.query('SELECT COUNT(*) FROM cotisation');

            const totalBanque = syndicatFilter
                ? await pool.query('SELECT COALESCE(SUM(solde),0) as total FROM banque WHERE id_syndicat = $1', [syndicatFilter])
                : await pool.query('SELECT COALESCE(SUM(solde),0) as total FROM banque');

            const totalCaisse = syndicatFilter
                ? await pool.query('SELECT COALESCE(SUM(solde),0) as total FROM caisse WHERE id_syndicat = $1', [syndicatFilter])
                : await pool.query('SELECT COALESCE(SUM(solde),0) as total FROM caisse');

            const appelsEnAttenteCount = syndicatFilter
                ? await pool.query(
                    `SELECT COUNT(*) FROM appel_fonds_detail afd
               JOIN lot l ON afd.id_lot = l.id_lot
               WHERE afd.statut = 'EN_ATTENTE' AND l.id_syndicat = $1`, [syndicatFilter])
                : await pool.query("SELECT COUNT(*) FROM appel_fonds_detail WHERE statut = 'EN_ATTENTE'");

            const totalDepenses = syndicatFilter
                ? await pool.query('SELECT COALESCE(SUM(montant),0) as total FROM depense WHERE id_syndicat = $1', [syndicatFilter])
                : await pool.query('SELECT COALESCE(SUM(montant),0) as total FROM depense');

            stats = {
                syndicats: parseInt(syndicatsCount.rows[0].count),
                utilisateurs: parseInt(utilisateursCount.rows[0].count),
                lots: parseInt(lotsCount.rows[0].count),
                cotisations: parseInt(cotisationsCount.rows[0].count),
                solde_banque: parseFloat(totalBanque.rows[0].total),
                solde_caisse: parseFloat(totalCaisse.rows[0].total),
                appels_en_attente: parseInt(appelsEnAttenteCount.rows[0].count),
                total_depenses: parseFloat(totalDepenses.rows[0].total),
            };
        }

        res.json(stats);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
