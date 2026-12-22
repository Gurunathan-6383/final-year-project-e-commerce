import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { normalizeAnnouncementSettings } from '../utils/announcement';
import { Phone, Mail, MessageCircle, ShieldCheck } from 'lucide-react';
const AnnouncementSegment = ({ text, fontSize }) => (
  <div className="announcement-segment" aria-hidden="true">
    {[0, 1].map((copy) => (
      <span key={copy} className="announcement-item" style={{ fontSize: `${fontSize}px` }}>
        {text}
      </span>
    ))}
  </div>
);
export const AnnouncementBarView = ({
  settings = {},
  showMeta = false,
  isAdmin = false,
  preview = false,
  className = '',
}) => {
  const config = normalizeAnnouncementSettings(settings);
  if (!config.enabled) {
    if (!preview) return null;
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center text-xs font-semibold text-slate-500">
        Announcement bar is disabled — it will not appear on the public website.
      </div>
    );
  }
  const shellStyle = {
    backgroundColor: config.background,
    color: config.textColor,
    '--announcement-duration': `${config.speed}s`,
  };
  const contact = settings || {};
  const phone = contact.contact_phone || '97893-39435';
  const whatsapp = contact.whatsapp_number || '919789339435';
  const email = contact.contact_email || 'info@s3przresearch.com';
  return (
    <div className={`announcement-shell ${className}`} style={shellStyle}>
      {showMeta && (
        <div className="announcement-meta">
          <div className="announcement-meta-inner">
            <div className="announcement-meta-group">
              <a href={`tel:${phone}`}>
                <Phone className="announcement-meta-icon" /> <span className="font-semibold">{phone}</span>
              </a>
              <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">
                <MessageCircle className="announcement-meta-icon" /> WhatsApp
              </a>
              <a href={`mailto:${email}`} className="announcement-meta-email">
                <Mail className="announcement-meta-icon" /> {email}
              </a>
            </div>
            {isAdmin && (
              <div className="announcement-meta-group">
                <Link to="/admin/dashboard" className="announcement-admin-link">
                  <ShieldCheck className="announcement-meta-icon" /> Admin
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
      <div className="announcement-viewport" aria-label="Announcement">
        <div className={`announcement-track ${config.direction === 'ltr' ? 'announcement-ltr' : 'announcement-rtl'}`}>
          <AnnouncementSegment text={config.text} fontSize={config.fontSize} />
          <AnnouncementSegment text={config.text} fontSize={config.fontSize} />
        </div>
        <span className="sr-only">{config.text}</span>
      </div>
    </div>
  );
};
const AnnouncementBar = () => {
  const { settings, isAdmin } = useAuth();
  return <AnnouncementBarView settings={settings} showMeta isAdmin={isAdmin} />;
};
export default AnnouncementBar;
