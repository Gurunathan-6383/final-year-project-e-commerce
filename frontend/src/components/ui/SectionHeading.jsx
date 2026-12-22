import React from 'react';
const SectionHeading = ({ eyebrow, title, description, align = 'left', action, id }) => (
  <div
    id={id}
    className={`mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between ${
      align === 'center' ? 'sm:flex-col sm:items-center sm:text-center' : ''
    }`}
  >
    <div className={align === 'center' ? 'mx-auto max-w-2xl' : 'max-w-3xl'}>
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2 className="mt-3 text-2xl font-black tracking-tight text-brand-900 sm:text-3xl lg:text-4xl">
        {title}
      </h2>
      {description && <p className="section-lead">{description}</p>}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);
export default SectionHeading;