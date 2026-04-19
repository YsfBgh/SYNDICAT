const API_BASE = '/api';

function getToken() {
    return localStorage.getItem('token');
}

function headers(extra = {}) {
    const h = { 'Content-Type': 'application/json', ...extra };
    const token = getToken();
    if (token) h['Authorization'] = `Bearer ${token}`;
    return h;
}

async function request(method, path, body = null) {
    const opts = { method, headers: headers() };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(`${API_BASE}${path}`, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur serveur');
    return data;
}

const api = {
    // Auth
    login: (email, password) => request('POST', '/auth/login', { email, password }),
    changePassword: (email, oldPassword, newPassword) =>
        request('POST', '/auth/change-password', { email, oldPassword, newPassword }),

    // Roles
    getRoles: () => request('GET', '/roles'),

    // Syndicats
    getSyndicats: () => request('GET', '/syndicats'),
    getSyndicat: (id) => request('GET', `/syndicats/${id}`),
    createSyndicat: (data) => request('POST', '/syndicats', data),
    updateSyndicat: (id, data) => request('PUT', `/syndicats/${id}`, data),
    deleteSyndicat: (id) => request('DELETE', `/syndicats/${id}`),

    // Utilisateurs
    getUtilisateurs: (params = '') => request('GET', `/utilisateurs${params}`),
    getUtilisateur: (id) => request('GET', `/utilisateurs/${id}`),
    createUtilisateur: (data) => request('POST', '/utilisateurs', data),
    updateUtilisateur: (id, data) => request('PUT', `/utilisateurs/${id}`, data),
    deleteUtilisateur: (id) => request('DELETE', `/utilisateurs/${id}`),

    // Lots
    getLots: (params = '') => request('GET', `/lots${params}`),
    getLot: (id) => request('GET', `/lots/${id}`),
    createLot: (data) => request('POST', '/lots', data),
    updateLot: (id, data) => request('PUT', `/lots/${id}`, data),
    deleteLot: (id) => request('DELETE', `/lots/${id}`),
    getLotUtilisateurs: (id) => request('GET', `/lots/${id}/utilisateurs`),
    affecterLot: (id, id_utilisateur) => request('POST', `/lots/${id}/affecter`, { id_utilisateur }),
    deleteAffectation: (id) => request('DELETE', `/lots/affectation/${id}`),

    // Cotisations
    getCotisations: (params = '') => request('GET', `/cotisations${params}`),
    createCotisation: (data) => request('POST', '/cotisations', data),
    updateCotisation: (id, data) => request('PUT', `/cotisations/${id}`, data),
    deleteCotisation: (id) => request('DELETE', `/cotisations/${id}`),

    // Exercices
    getExercices: () => request('GET', '/exercices'),
    createExercice: (data) => request('POST', '/exercices', data),
    deleteExercice: (id) => request('DELETE', `/exercices/${id}`),

    // Appels de fonds
    getAppels: (params = '') => request('GET', `/appels${params}`),
    getAppel: (id) => request('GET', `/appels/${id}`),
    getAppelDetails: (id) => request('GET', `/appels/${id}/details`),
    createAppel: (data) => request('POST', '/appels', data),
    deleteAppel: (id) => request('DELETE', `/appels/${id}`),

    // Paiements
    getPaiements: (params = '') => request('GET', `/paiements${params}`),
    createPaiement: (data) => request('POST', '/paiements', data),
    annulerPaiement: (id) => request('PUT', `/paiements/${id}/annuler`),

    // Finance
    getBanques: (params = '') => request('GET', `/finance/banques${params}`),
    createBanque: (data) => request('POST', '/finance/banques', data),
    updateBanque: (id, data) => request('PUT', `/finance/banques/${id}`, data),
    deleteBanque: (id) => request('DELETE', `/finance/banques/${id}`),
    getCaisses: (params = '') => request('GET', `/finance/caisses${params}`),
    createCaisse: (data) => request('POST', '/finance/caisses', data),
    updateCaisse: (id, data) => request('PUT', `/finance/caisses/${id}`, data),
    deleteCaisse: (id) => request('DELETE', `/finance/caisses/${id}`),
    getMouvements: (params = '') => request('GET', `/finance/mouvements${params}`),
    createMouvement: (data) => request('POST', '/finance/mouvements', data),

    // Fournisseurs
    getFournisseurs: () => request('GET', '/fournisseurs'),
    createFournisseur: (data) => request('POST', '/fournisseurs', data),
    updateFournisseur: (id, data) => request('PUT', `/fournisseurs/${id}`, data),
    deleteFournisseur: (id) => request('DELETE', `/fournisseurs/${id}`),

    // Depenses
    getDepenses: (params = '') => request('GET', `/depenses${params}`),
    createDepense: (data) => request('POST', '/depenses', data),
    updateDepense: (id, data) => request('PUT', `/depenses/${id}`, data),
    deleteDepense: (id) => request('DELETE', `/depenses/${id}`),

    // Achats
    getAchats: (params = '') => request('GET', `/achats${params}`),
    createAchat: (data) => request('POST', '/achats', data),
    deleteAchat: (id) => request('DELETE', `/achats/${id}`),

    // Dashboard
    getStats: () => request('GET', '/dashboard/stats'),
};

export default api;
