import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { projectsAPI } from '../services/api';
const DomainContext = createContext({
  domains: [],
  loading: false,
  error: null,
  ready: false,
});
export const DomainProvider = ({ children }) => {
  const [domains, setDomains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await projectsAPI.getDomains();
        if (!active) return;
        setDomains(Array.isArray(response.data?.domains) ? response.data.domains : []);
        setError(null);
      } catch (err) {
        if (!active) return;
        setDomains([]);
        setError(err);
        console.warn('Could not load project domains:', err?.message);
      } finally {
        if (active) {
          setLoading(false);
          setReady(true);
        }
      }
    };
    load();
    return () => { active = false; };
  }, []);
  const value = useMemo(
    () => ({ domains, loading, error, ready }),
    [domains, loading, error, ready]
  );
  return <DomainContext.Provider value={value}>{children}</DomainContext.Provider>;
};
export const useDomains = () => useContext(DomainContext);
export default DomainContext;
