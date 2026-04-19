const express = require('express');
const pool = require('../db/pool');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// ============ BANQUE ============

// GET /api/finance/banques
router.get('/banques', async (req, res) => {
    try {
        let query = 'SELECT b.*, s.nom as nom_syndicat FROM banque b JOIN syndicat s ON b.id_syndicat = s.id_syndicat';
        const params = [];

        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            params.push(req.user.id_syndicat);
            query += ` WHERE b.id_syndicat = $${params.length}`;
        } else if (req.query.id_syndicat) {
            params.push(req.query.id_syndicat);
            query += ` WHERE b.id_syndicat = $${params.length}`;
        }

        query += ' ORDER BY b.nom_banque';
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/finance/banques
router.post('/banques', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        const { nom_banque, rib, solde } = req.body;
        // SYNDIC: force their own syndicat
        const id_syndicat = req.user.role === 'SYNDIC' ? req.user.id_syndicat : req.body.id_syndicat;
        if (!id_syndicat) return res.status(400).json({ error: 'Syndicat requis' });

        const result = await pool.query(
            'INSERT INTO banque (id_syndicat, nom_banque, rib, solde) VALUES ($1, $2, $3, $4) RETURNING *',
            [id_syndicat, nom_banque, rib, solde || 0]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/finance/banques/:id
router.put('/banques/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        // SYNDIC: verify the banque belongs to their syndicat
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const check = await pool.query('SELECT id_banque FROM banque WHERE id_banque = $1 AND id_syndicat = $2', [req.params.id, req.user.id_syndicat]);
            if (check.rows.length === 0) return res.status(403).json({ error: 'Accès refusé' });
        }
        const { nom_banque, rib, solde } = req.body;
        const result = await pool.query(
            'UPDATE banque SET nom_banque = $1, rib = $2, solde = $3 WHERE id_banque = $4 RETURNING *',
            [nom_banque, rib, solde, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Banque non trouvée' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/finance/banques/:id
router.delete('/banques/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const check = await pool.query('SELECT id_banque FROM banque WHERE id_banque = $1 AND id_syndicat = $2', [req.params.id, req.user.id_syndicat]);
            if (check.rows.length === 0) return res.status(403).json({ error: 'Accès refusé' });
        }
        await pool.query('DELETE FROM banque WHERE id_banque = $1', [req.params.id]);
        res.json({ message: 'Banque supprimée' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ============ CAISSE ============

// GET /api/finance/caisses
router.get('/caisses', async (req, res) => {
    try {
        let query = 'SELECT c.*, s.nom as nom_syndicat FROM caisse c JOIN syndicat s ON c.id_syndicat = s.id_syndicat';
        const params = [];

        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            params.push(req.user.id_syndicat);
            query += ` WHERE c.id_syndicat = $${params.length}`;
        } else if (req.query.id_syndicat) {
            params.push(req.query.id_syndicat);
            query += ` WHERE c.id_syndicat = $${params.length}`;
        }

        query += ' ORDER BY c.type_caisse';
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/finance/caisses
router.post('/caisses', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        const { type_caisse, solde } = req.body;
        const id_syndicat = req.user.role === 'SYNDIC' ? req.user.id_syndicat : req.body.id_syndicat;
        if (!id_syndicat) return res.status(400).json({ error: 'Syndicat requis' });

        const result = await pool.query(
            'INSERT INTO caisse (id_syndicat, type_caisse, solde) VALUES ($1, $2, $3) RETURNING *',
            [id_syndicat, type_caisse, solde || 0]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/finance/caisses/:id
router.put('/caisses/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const check = await pool.query('SELECT id_caisse FROM caisse WHERE id_caisse = $1 AND id_syndicat = $2', [req.params.id, req.user.id_syndicat]);
            if (check.rows.length === 0) return res.status(403).json({ error: 'Accès refusé' });
        }
        const { type_caisse, solde } = req.body;
        const result = await pool.query(
            'UPDATE caisse SET type_caisse = $1, solde = $2 WHERE id_caisse = $3 RETURNING *',
            [type_caisse, solde, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Caisse non trouvée' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/finance/caisses/:id
router.delete('/caisses/:id', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    try {
        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            const check = await pool.query('SELECT id_caisse FROM caisse WHERE id_caisse = $1 AND id_syndicat = $2', [req.params.id, req.user.id_syndicat]);
            if (check.rows.length === 0) return res.status(403).json({ error: 'Accès refusé' });
        }
        await pool.query('DELETE FROM caisse WHERE id_caisse = $1', [req.params.id]);
        res.json({ message: 'Caisse supprimée' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ============ MOUVEMENTS FINANCIERS ============

// GET /api/finance/mouvements
router.get('/mouvements', async (req, res) => {
    try {
        let query = `
      SELECT mf.*, s.nom as nom_syndicat, ec.annee,
             b.nom_banque, c.type_caisse
      FROM mouvement_financier mf
      JOIN syndicat s ON mf.id_syndicat = s.id_syndicat
      JOIN exercice_comptable ec ON mf.id_exercice = ec.id_exercice
      LEFT JOIN banque b ON mf.id_banque = b.id_banque
      LEFT JOIN caisse c ON mf.id_caisse = c.id_caisse
    `;
        const params = [];
        const conditions = [];

        if (req.user.role === 'SYNDIC' && req.user.id_syndicat) {
            params.push(req.user.id_syndicat);
            conditions.push(`mf.id_syndicat = $${params.length}`);
        } else if (req.query.id_syndicat) {
            params.push(req.query.id_syndicat);
            conditions.push(`mf.id_syndicat = $${params.length}`);
        }

        if (req.query.id_exercice) {
            params.push(req.query.id_exercice);
            conditions.push(`mf.id_exercice = $${params.length}`);
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        query += ' ORDER BY mf.date_mouvement DESC';
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/finance/mouvements
router.post('/mouvements', roleMiddleware('ADMIN', 'SYNDIC'), async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const { id_exercice, id_banque, id_caisse, type, montant, origine } = req.body;
        // SYNDIC: force their own syndicat
        const id_syndicat = req.user.role === 'SYNDIC' ? req.user.id_syndicat : req.body.id_syndicat;

        if (!id_syndicat || !id_exercice || !type || !montant) {
            return res.status(400).json({ error: 'Champs requis manquants' });
        }

        if ((!id_banque && !id_caisse) || (id_banque && id_caisse)) {
            return res.status(400).json({ error: 'Spécifiez soit une banque soit une caisse, pas les deux' });
        }

        const result = await client.query(
            `INSERT INTO mouvement_financier (id_syndicat, id_exercice, id_banque, id_caisse, type, montant, origine)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
            [id_syndicat, id_exercice, id_banque || null, id_caisse || null, type, montant, origine]
        );

        const adjustAmount = type === 'ENTREE' ? parseFloat(montant) : -parseFloat(montant);
        if (id_banque) {
            await client.query('UPDATE banque SET solde = solde + $1 WHERE id_banque = $2', [adjustAmount, id_banque]);
        } else {
            await client.query('UPDATE caisse SET solde = solde + $1 WHERE id_caisse = $2', [adjustAmount, id_caisse]);
        }

        await client.query('COMMIT');
        res.status(201).json(result.rows[0]);
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

module.exports = router;
