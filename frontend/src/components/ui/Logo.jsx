import React from 'react';
import logo from '../../assets/brand/s3prz-logo.png';
const Logo = ({ height = 44, plate = false, className = '', title = 'S3-PRZ Research & Publications' }) => {
  const image = (
    <img
      src={logo}
      alt="S3-PRZ Research and Publications official logo"
      title={title}
      style={{ height }}
      className={`w-auto max-w-full object-contain ${className}`}
      loading="eager"
    />
  );
  if (!plate) return image;

  return (
    <span className="inline-flex items-center rounded-lg bg-white px-2.5 py-1.5 shadow-sm ring-1 ring-white/20">
      {image}
    </span>
  );
};
export default Logo;
