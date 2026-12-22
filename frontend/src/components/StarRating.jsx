import React, { useState } from 'react';
import { Star } from 'lucide-react';
const SIZES = {
  xs: 'h-3 w-3',
  sm: 'h-3.5 w-3.5',
  md: 'h-5 w-5',
  lg: 'h-7 w-7',
};
const StarRating = ({
  value = 0,
  onChange,
  interactive = false,
  size = 'md',
  showValue = false,
  count,
  className = '',
  label,
}) => {
  const [hovered, setHovered] = useState(0);
  const active = hovered || Number(value) || 0;
  const starSize = SIZES[size] || SIZES.md;
  return (
    <div className={`inline-flex flex-wrap items-center gap-1.5 ${className}`}>
      <div
        className="inline-flex items-center gap-0.5"
        onMouseLeave={() => setHovered(0)}
        role={interactive ? 'radiogroup' : 'img'}
        aria-label={label || `Rating: ${Number(value) || 0} out of 5 stars`}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.round(active);
          if (!interactive) {
            return (
              <Star
                key={star}
                className={`${starSize} ${filled ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-300'}`}
                strokeWidth={1.8}
              />
            );
          }
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={Number(value) === star}
              aria-label={`${star} star${star > 1 ? 's' : ''}`}
              onMouseEnter={() => setHovered(star)}
              onFocus={() => setHovered(star)}
              onBlur={() => setHovered(0)}
              onClick={() => onChange?.(star)}
              className="rounded p-0.5 transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
            >
              <Star
                className={`${starSize} ${filled ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-300'}`}
                strokeWidth={1.8}
              />
            </button>
          );
        })}
      </div>
      {showValue && (
        <span className="text-xs font-black text-brand-900">
          {Number(value) ? Number(value).toFixed(1) : '—'}
        </span>
      )}
      {typeof count === 'number' && (
        <span className="text-[11px] font-semibold text-slate-500">
          ({count} {count === 1 ? 'review' : 'reviews'})
        </span>
      )}
    </div>
  );
};
export default StarRating;
