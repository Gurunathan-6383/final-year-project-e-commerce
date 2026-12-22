import { useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { savePurchaseIntent } from '../utils/purchaseIntent';
export const usePurchaseFlow = () => {
  const { isAuthenticated, token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const startCheckout = useCallback((project) => {
    if (!project) return;
    const identifier = String(project.slug || project.project_code || project.id);
    const intent = {
      identifier,
      projectId: project.id,
      name: project.title,
      price: project.price,
      action: 'buy',
    };
    savePurchaseIntent(intent);
    const checkoutPath = `/checkout/${encodeURIComponent(identifier)}`;
    if (isAuthenticated || token) {
      navigate(checkoutPath);
      return;
    }
    navigate('/login', {
      state: { from: location, purchaseIntent: intent },
    });
  }, [isAuthenticated, token, navigate, location]);
  return { startCheckout };
};
export default usePurchaseFlow;
