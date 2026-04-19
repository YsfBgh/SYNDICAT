const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/roles', require('./routes/roles'));
app.use('/api/syndicats', require('./routes/syndicats'));
app.use('/api/utilisateurs', require('./routes/utilisateurs'));
app.use('/api/lots', require('./routes/lots'));
app.use('/api/cotisations', require('./routes/cotisations'));
app.use('/api/exercices', require('./routes/exercices'));
app.use('/api/appels', require('./routes/appels'));
app.use('/api/paiements', require('./routes/paiements'));
app.use('/api/finance', require('./routes/finance'));
app.use('/api/fournisseurs', require('./routes/fournisseurs'));
app.use('/api/depenses', require('./routes/depenses'));
app.use('/api/achats', require('./routes/achats'));
app.use('/api/dashboard', require('./routes/dashboard'));

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
