import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const jumpToTop = () => window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    jumpToTop();
    const frame = requestAnimationFrame(jumpToTop);
    return () => cancelAnimationFrame(frame);
  }, [pathname]);
  return null;
};
export default ScrollToTop;
