import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState
} from 'react';
import { useAuth } from './AuthContext';
import { wishlistAPI } from '../services/api';
const WishlistContext = createContext(null);
export const WishlistProvider = ({ children }) => {
  const { user, token, loading: authLoading } = useAuth();
  const userId = user?.id;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pendingIds, setPendingIds] = useState(() => new Set());
  const itemsRef = useRef([]);
  const savedIdsRef = useRef(new Set());
  const busyRef = useRef(new Set());
  const commit = useCallback((list) => {
  const next = Array.isArray(list) ? list : [];
    itemsRef.current = next;
    savedIdsRef.current = new Set(next.map((item) => String(item.id)));
    setItems(next);
  }, []);
  const refresh = useCallback(async () => {
    if (!token || !userId) {
      commit([]);
      return [];
    }
    const response = await wishlistAPI.get();
    const list = Array.isArray(response.data?.projects) ? response.data.projects : [];
    commit(list);
    return list;
  }, [token, userId, commit]);
  useEffect(() => {
    let active = true;
    if (authLoading) return undefined;
    if (!token || !userId) {
      commit([]);
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    wishlistAPI.get()
      .then((response) => {
        if (active) commit(response.data?.projects);
      })
      .catch((error) => {
        if (active && error?.response?.status === 401) commit([]);
        console.warn('Could not load wishlist:', error?.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [authLoading, token, userId, commit]);
  const savedIds = useMemo(() => new Set(items.map((item) => String(item.id))), [items]);
  const isSaved = useCallback(
    (projectId) => projectId != null && savedIds.has(String(projectId)),
    [savedIds]
  );
  const isPending = useCallback(
    (projectId) => projectId != null && pendingIds.has(String(projectId)),
    [pendingIds]
  );
  const mutate = useCallback(async (project, action) => {
    const projectId = project?.id ?? project;
    if (!projectId || !token || !userId) return { ok: false, saved: false };
    const key = String(projectId);
    if (busyRef.current.has(key)) return { ok: false, ignored: true };
    const wasSaved = savedIdsRef.current.has(key);
    if (action === 'add' && wasSaved) return { ok: true, saved: true, alreadySaved: true };
    if (action === 'remove' && !wasSaved) return { ok: true, saved: false };
    busyRef.current.add(key);
    setPendingIds((previous) => new Set(previous).add(key));
    const previous = itemsRef.current;
    const optimistic = wasSaved
      ? previous.filter((item) => String(item.id) !== key)
      : [project, ...previous.filter((item) => String(item.id) !== key)];
    commit(optimistic);
    try {
      const response = action === 'remove'
        ? await wishlistAPI.remove(projectId)
        : await wishlistAPI.add(projectId);
      if (Array.isArray(response.data?.projects)) commit(response.data.projects);
      return { ok: true, saved: action === 'add' };
    } catch (error) {
      try {
        await refresh();
      } catch {
        commit(previous);
      }
      throw error;
    } finally {
      busyRef.current.delete(key);
      setPendingIds((previous) => {
        const next = new Set(previous);
        next.delete(key);
        return next;
      });
    }
  }, [token, userId, commit, refresh]);
  const toggle = useCallback((project) => {
    const key = String(project?.id ?? project);
    return mutate(project, savedIdsRef.current.has(key) ? 'remove' : 'add');
  }, [mutate]);
  const add = useCallback((project) => mutate(project, 'add'), [mutate]);
  const remove = useCallback((project) => mutate(project, 'remove'), [mutate]);
  const value = useMemo(() => ({
    items,
    count: items.length,
    savedIds,
    isSaved,
    isPending,
    loading,
    refresh,
    toggle,
    add,
    remove,
  }), [items, savedIds, isSaved, isPending, loading, refresh, toggle, add, remove]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};
export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) throw new Error('useWishlist must be used inside a WishlistProvider');
  return context;
};
export default WishlistContext;
