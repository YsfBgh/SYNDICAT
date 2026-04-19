const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
require('dotenv').config();

const router = express.Router();

// POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'Email et mot de passe requis' });
        }

        const result = await pool.query(
            `SELECT u.*, r.nom_role 
       FROM utilisateur u 
       JOIN role r ON u.id_role = r.id_role 
       WHERE u.email = $1`,
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
        }

        const user = result.rows[0];

        if (user.statut_compte !== 'ACTIF') {
            return res.status(403).json({ error: 'Compte inactif ou suspendu' });
        }

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) {
            return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
        }

        const token = jwt.sign(
            {
                id: user.id_utilisateur,
                email: user.email,
                role: user.nom_role,
                id_syndicat: user.id_syndicat,
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            token,
            user: {
                id: user.id_utilisateur,
                nom: user.nom,
                prenom: user.prenom,
                email: user.email,
                role: user.nom_role,
                id_syndicat: user.id_syndicat,
                premiere_connexion: user.premiere_connexion,
                statut_compte: user.statut_compte,
            },
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// POST /api/auth/change-password
router.post('/change-password', async (req, res) => {
    try {
        const { email, oldPassword, newPassword } = req.body;

        const result = await pool.query('SELECT * FROM utilisateur WHERE email = $1', [email]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }

        const user = result.rows[0];
        const valid = await bcrypt.compare(oldPassword, user.password);
        if (!valid) {
            return res.status(401).json({ error: 'Ancien mot de passe incorrect' });
        }

        const hashed = await bcrypt.hash(newPassword, 10);
        await pool.query(
            'UPDATE utilisateur SET password = $1, premiere_connexion = FALSE WHERE id_utilisateur = $2',
            [hashed, user.id_utilisateur]
        );

        res.json({ message: 'Mot de passe changé avec succès' });
    } catch (err) {
        console.error('Change password error:', err);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

module.exports = router;
