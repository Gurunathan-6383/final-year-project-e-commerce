import React from 'react';
import { Inbox } from 'lucide-react';
const EmptyState = ({ icon: Icon = Inbox, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
      <Icon className="h-6 w-6" />
    </div>
    <h3 className="text-sm font-bold text-brand-900">{title}</h3>
    {description && <p className="mt-2 max-w-md text-xs leading-6 text-slate-500">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);
export default EmptyState;
