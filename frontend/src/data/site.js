export const BRAND = {
  name: 'S3-PRZ Research & Publications',
  shortName: 'S3-PRZ',
  tagline: 'Research. Innovation. Publication.',
  description:
    'A research and academic technology practice delivering verified IEEE engineering projects, publication support, software development and career-focused training.',
  email: 'info@s3przresearch.com',
  supportEmail: 'support@s3przresearch.com',
  phone: '97893-39435',
  whatsapp: '919789339435',
  address: '109, Vakkil New Street, Opposite Bus Stop, Simmakkal, Madurai, Tamil Nadu - 625001',
  upiId: '9789339435@upi',
};
export const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About Us', to: '/about' },
  { label: 'Services', to: '/services' },
  { label: 'Projects', to: '/projects' },
  { label: 'Publications', to: '/publications' },
  { label: 'Contact Us', to: '/contact' },
];
export const getStats = (domainCount = 0) => [
  { value: '15+', label: 'Years of research guidance' },
  { value: '5,000+', label: 'Students mentored' },
  { value: '1,500+', label: 'IEEE projects delivered' },
  { value: domainCount > 0 ? String(domainCount) : '—', label: 'Engineering domains' },
];
