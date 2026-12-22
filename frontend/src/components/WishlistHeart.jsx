import React, { useEffect, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
const WishlistHeart = ({ project, className = '', withLabel = false }) => {
  const { isAuthenticated } = useAuth();
  const { isSaved, isPending, toggle } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();
  const [popping, setPopping] = useState(false);
  const timerRef = useRef(null);
  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);
  if (!project?.id) return null;
  const saved = isSaved(project.id);
  const pending = isPending(project.id);
  const handleClick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setPopping(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setPopping(false), 420);
    toggle(project).catch((error) => {
      console.warn('Could not update wishlist:', error?.message);
      setPopping(false);
    });
  };
  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      aria-pressed={saved}
      aria-label={saved
        ? `Remove ${project.title} from wishlist`
        : `Save ${project.title} to wishlist`}
      title={!isAuthenticated
        ? 'Log in to save projects'
        : (saved ? 'Remove from wishlist' : 'Save to wishlist')}
      className={`group/heart inline-flex items-center justify-center gap-1.5 transition-all duration-200 disabled:cursor-wait disabled:opacity-70 ${className}`}
    >
      <Heart
        strokeWidth={2}
        className={`h-4 w-4 transition-all duration-200 ${
          saved
            ? 'fill-rose-500 text-rose-500'
            : 'text-slate-500 group-hover/heart:text-rose-500'
        } ${popping ? 'animate-heartPop' : ''}`}
      />
      {withLabel && (
        <span className={`text-[11px] font-bold ${saved ? 'text-rose-600' : 'text-slate-600'}`}>
          {saved ? 'Saved' : 'Save'}
        </span>
      )}
    </button>
  );
};
export default WishlistHeart;
