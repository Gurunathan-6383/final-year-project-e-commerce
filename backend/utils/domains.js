/**
 * Single source of truth for project domains.
 *
 * A project belongs to exactly ONE domain. The assignment is stored on the
 * project itself (`projects.domain_slug`) and is resolved from:
 *   1. the stored domain assignment (preferred),
 *   2. an explicit curated assignment for seeded projects,
 *   3. the project's category (one category -> one domain).
 *
 * Titles, descriptions, technologies and keywords are NEVER used to decide a
 * project's domain or to filter the catalogue.
 */

const DOMAINS = [
  {
    id: 1,
    slug: 'ai-machine-learning',
    name: 'Artificial Intelligence & Machine Learning',
    short: 'AI & ML',
    icon: 'Brain',
    description: 'Predictive modelling, intelligent automation, NLP and applied machine learning.'
  },
  {
    id: 2,
    slug: 'deep-learning',
    name: 'Deep Learning',
    short: 'Deep Learning',
    icon: 'Cpu',
    description: 'Neural networks, computer vision, speech and multimodal intelligence.'
  },
  {
    id: 3,
    slug: 'iot-projects',
    name: 'Internet of Things (IoT)',
    short: 'IoT',
    icon: 'Wifi',
    description: 'Connected devices, sensor networks, embedded gateways and real-time telemetry.'
  },
  {
    id: 4,
    slug: 'web-development',
    name: 'Web Development',
    short: 'Web Development',
    icon: 'Globe',
    description: 'Full-stack web applications, APIs, portals and modern frontend systems.'
  },
  {
    id: 5,
    slug: 'android-projects',
    name: 'Android Development',
    short: 'Android',
    icon: 'Smartphone',
    description: 'Native and cross-platform mobile applications with cloud-connected backends.'
  },
  {
    id: 6,
    slug: 'cloud-computing',
    name: 'Cloud Computing',
    short: 'Cloud',
    icon: 'Cloud',
    description: 'Cloud-native storage, deployment, DevOps and distributed service architectures.'
  },
  {
    id: 7,
    slug: 'cyber-security',
    name: 'Cyber Security',
    short: 'Cyber Security',
    icon: 'ShieldCheck',
    description: 'Threat detection, vulnerability assessment, secure systems and digital forensics.'
  },
  {
    id: 8,
    slug: 'data-science',
    name: 'Data Science',
    short: 'Data Science',
    icon: 'BarChart3',
    description: 'Data analytics, visualisation, predictive modelling and decision support.'
  },
  {
    id: 9,
    slug: 'vlsi-embedded',
    name: 'VLSI & Embedded Systems',
    short: 'VLSI & Embedded',
    icon: 'Microchip',
    description: 'FPGA design, RTL synthesis, microcontrollers and resource-constrained systems.'
  },
  {
    id: 10,
    slug: 'matlab-power',
    name: 'MATLAB & Power Electronics',
    short: 'MATLAB & Power',
    icon: 'Zap',
    description: 'Simulation, control systems, power electronics and renewable energy models.'
  },
  {
    id: 11,
    slug: 'networking',
    name: 'Networking',
    short: 'Networking',
    icon: 'Network',
    description: 'Network simulation, protocols, routing, QoS and communication systems.'
  },
  {
    id: 12,
    slug: 'blockchain-technology',
    name: 'Blockchain Technology',
    short: 'Blockchain',
    icon: 'Layers',
    description: 'Distributed ledgers, smart contracts, decentralised applications and verifiable data.'
  }
];

const DOMAIN_BY_SLUG = new Map(DOMAINS.map((domain) => [domain.slug, domain]));
const DOMAIN_BY_ID = new Map(DOMAINS.map((domain) => [String(domain.id), domain]));

// Each category resolves to exactly one domain, so categories can never spill
// projects into another domain's results.
const CATEGORY_DOMAIN = {
  'ai-machine-learning': 'ai-machine-learning',
  'deep-learning': 'deep-learning',
  'iot-projects': 'iot-projects',
  'android-projects': 'android-projects',
  'java-projects': 'web-development',
  'python-projects': 'web-development',
  'dotnet-projects': 'web-development',
  'php-projects': 'web-development',
  'matlab-projects': 'matlab-power',
  'eee-projects': 'matlab-power',
  'vlsi-projects': 'vlsi-embedded',
  'hardware-projects': 'vlsi-embedded',
  'ns2-projects': 'networking',
  'ns3-projects': 'networking',
  'blockchain-technology': 'blockchain-technology'
};

const CATEGORY_ID_DOMAIN = {
  1: 'web-development',
  2: 'web-development',
  3: 'ai-machine-learning',
  4: 'deep-learning',
  5: 'iot-projects',
  6: 'android-projects',
  7: 'web-development',
  8: 'matlab-power',
  9: 'vlsi-embedded',
  10: 'networking',
  11: 'web-development',
  12: 'matlab-power',
  13: 'vlsi-embedded',
  15: 'networking',
  16: 'blockchain-technology'
};

// Curated assignments for the seeded catalogue. Java/.NET/NS2 categories are
// shared by several domains, so their domain is fixed explicitly here instead
// of being guessed from text. This is real assignment data, not keyword search.
const PROJECT_DOMAIN_ASSIGNMENTS = {
  JV01: 'cyber-security',
  PY01: 'ai-machine-learning',
  DL01: 'deep-learning',
  IOT01: 'iot-projects',
  AND01: 'android-projects',
  ML01: 'ai-machine-learning',
  NET01: 'cyber-security',
  MAT01: 'matlab-power',
  VLSI01: 'vlsi-embedded',
  NS01: 'networking',
  PHP01: 'web-development',
  EEE01: 'matlab-power',
  CLOUD01: 'cloud-computing',
  DS01: 'data-science',
  NS301: 'networking'
};

/** Accept a domain slug or numeric domain id; return the canonical slug. */
const normalizeDomain = (value) => {
  if (value === undefined || value === null) return null;
  const raw = String(value).trim().toLowerCase();
  if (!raw || raw === 'all') return null;
  return DOMAIN_BY_SLUG.get(raw)?.slug || DOMAIN_BY_ID.get(raw)?.slug || null;
};

/** Resolve the single domain assigned to a project. */
const domainForProject = (project = {}) => {
  const stored = normalizeDomain(project.domain_slug) || normalizeDomain(project.domain_id);
  if (stored) return stored;

  const code = String(project.project_code || '').toUpperCase();
  if (PROJECT_DOMAIN_ASSIGNMENTS[code]) return PROJECT_DOMAIN_ASSIGNMENTS[code];

  return CATEGORY_DOMAIN[project.category_slug] || CATEGORY_ID_DOMAIN[project.category_id] || null;
};

/**
 * Public domain catalogue. Categories are derived from the category->domain
 * map so the frontend never keeps its own duplicate list of domain metadata.
 */
const publicDomains = () => DOMAINS.map((domain) => ({
  ...domain,
  categories: Object.keys(CATEGORY_DOMAIN).filter(
    (categorySlug) => CATEGORY_DOMAIN[categorySlug] === domain.slug
  )
}));

module.exports = {
  DOMAINS,
  CATEGORY_DOMAIN,
  CATEGORY_ID_DOMAIN,
  PROJECT_DOMAIN_ASSIGNMENTS,
  normalizeDomain,
  domainForProject,
  publicDomains
};
