export const FALLBACK_SERVICES = [
  {
    id: 1,
    slug: 's3-development',
    icon: 'Code',
    title: 'S3 Development',
    tagline: 'End-to-end enterprise software & digital solutions',
    short_description: 'Web platforms, custom software, native and hybrid mobile applications built with industry-standard architectures.',
    features: [
      'Website & web application development',
      'Custom software systems',
      'Android & iOS mobile applications',
      'Cloud, DevOps & API integrations',
    ],
  },
  {
    id: 2,
    slug: 's3-academy',
    icon: 'GraduationCap',
    title: 'S3 Academy',
    tagline: 'Career-defining technology training & mentorship',
    short_description: 'Job-oriented training, hardware labs, programming masterclasses and real-time corporate project experience.',
    features: [
      'Job-oriented training programmes',
      'Full-stack software training',
      'Embedded & IoT hardware labs',
      'Mock interviews and placement support',
    ],
  },
  {
    id: 3,
    slug: 's3-project-assistance',
    icon: 'FolderGit2',
    title: 'S3 Project Assistance',
    tagline: 'Guidance for IEEE & academic final-year projects',
    short_description: 'Complete executable code, IEEE base papers, installation assistance and viva preparation for engineering scholars.',
    features: [
      'IEEE 2024–2025 project catalogue',
      'Source code, reports and presentations',
      'AnyDesk / TeamViewer installation support',
      'Viva-voce questions and defence guidance',
    ],
  },
];
export const findFallbackService = (identifier) =>
  FALLBACK_SERVICES.find(
    (service) => service.slug === identifier || String(service.id) === String(identifier)
  ) || null;
export const normalizeService = (service) => {
  if (!service) return service;
  const clean = (value) =>
    typeof value === 'string'
      ? value
          .replace(/S3 Technologies/g, 'S3-PRZ Research & Publications')
          .replace(/Your Trusted Partner for Innovation, Projects & Career Development/g, 'Research. Innovation. Publication.')
      : value;
  return Object.fromEntries(
    Object.entries(service).map(([key, value]) => [key, clean(value)])
  );
};
