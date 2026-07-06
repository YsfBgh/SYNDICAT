import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { apiFetch } from '../services/apiClient';

const AppDataContext = createContext(null);

function fallbackData() {
  return {
    organisation: {
      nom: 'Administration SyndicPro',
      type: 'SYSTEME',
      plan: '',
      statut: 'ACTIVE',
      maxResidences: 10,
      residencesActives: 0,
      lotsGeres: 0,
      mrr: 0,
      trialEndsAt: '',
    },
    residences: [],
    lots: [],
    coproprietaires: [],
    appels: [],
    repartitionPreview: [],
    paiements: [],
    finances: { banques: [], caisses: [], mouvements: [] },
    fournisseurs: [],
    depenses: [],
    invitations: [],
    auditLogs: [],
    notifications: [],
    platformTenants: [],
  };
}

export function AppDataProvider({ children }) {
  const { token } = useAuth();
  const [data, setData] = useState(fallbackData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [action, setAction] = useState({ status: 'idle', message: '' });

  const refresh = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      setData(await apiFetch('/api/app-data'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const executeMutation = useCallback(async (operation, successMessage) => {
    setAction({ status: 'loading', message: 'Traitement en cours...' });
    try {
      await operation();
      await refresh();
      setAction({ status: 'success', message: successMessage });
      return true;
    } catch (err) {
      setAction({ status: 'error', message: err.message });
      return false;
    }
  }, [refresh]);

  const createResidence = useCallback((payload) => {
    return executeMutation(
      () => apiFetch('/api/residences', { method: 'POST', body: payload }),
      'Residence creee avec succes.',
    );
  }, [executeMutation]);

  const createAppel = useCallback((payload) => {
    return executeMutation(
      () => apiFetch('/api/appels', { method: 'POST', body: payload }),
      'Appel de fonds cree.',
    );
  }, [executeMutation]);

  const createLot = useCallback((payload) => {
    return executeMutation(
      () => apiFetch('/api/lots', { method: 'POST', body: payload }),
      'Lot ajoute a la residence.',
    );
  }, [executeMutation]);

  const recordPayment = useCallback((payload) => {
    return executeMutation(
      () => apiFetch('/api/paiements', { method: 'POST', body: payload }),
      'Paiement enregistre.',
    );
  }, [executeMutation]);

  const createInvitation = useCallback((payload) => {
    return executeMutation(
      () => apiFetch('/api/invitations', { method: 'POST', body: payload }),
      'Invitation coproprietaire creee.',
    );
  }, [executeMutation]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({
      data,
      loading,
      error,
      action,
      refresh,
      createResidence,
      createLot,
      createAppel,
      recordPayment,
      createInvitation,
    }),
    [data, loading, error, action, refresh, createResidence, createLot, createAppel, recordPayment, createInvitation],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const context = useContext(AppDataContext);
  if (!context) throw new Error('useAppData must be used within AppDataProvider');
  return context;
}
