import { useCallback, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { projectsAPI } from '../services/api';
import { getPurchaseIntent, clearPurchaseIntent, isValidIntent } from '../utils/purchaseIntent';
export const usePostAuthRedirect = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const handledRef = useRef(false);
  const [redirecting, setRedirecting] = useState(false);
  const [redirectError, setRedirectError] = useState('');
  const fallbackPath = useCallback(() => {
    const from = location.state?.from;
    if (from?.pathname) {
      return `${from.pathname}${from.search || ''}${from.hash || ''}`;
    }
    return '/student/dashboard';
  }, [location.state]);
  const complete = useCallback(async (incomingIntent) => {
    if (handledRef.current) return;
    handledRef.current = true;
    setRedirectError('');
    const storedIntent = getPurchaseIntent();
    const candidate = isValidIntent(incomingIntent) ? incomingIntent : storedIntent;
    const intent = isValidIntent(candidate) ? candidate : null;
    if (!intent) {
      clearPurchaseIntent();
      navigate(fallbackPath(), { replace: true });
      return;
    }
    setRedirecting(true);
    try {
      const response = await projectsAPI.getDetails(intent.identifier);
      if (response.data?.success && response.data?.project) {
        clearPurchaseIntent();
        navigate(`/checkout/${encodeURIComponent(intent.identifier)}`, { replace: true });
        return;
      }
    } catch (error) {
      console.warn('Could not verify the selected project:', error?.message);
    }
    clearPurchaseIntent();
    setRedirecting(false);
    setRedirectError(
      'The project you selected is no longer available. Please choose another project from the catalogue.'
    );
  }, [navigate, fallbackPath]);

  return { complete, redirecting, redirectError };
};
export default usePostAuthRedirect;