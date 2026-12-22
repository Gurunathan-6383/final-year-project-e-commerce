/**
 * Admin-managed public site taxonomy.
 *
 * These definitions are only used as the first seed for an installation. Once
 * a row exists, admin changes are preserved because the seed uses INSERT IGNORE.
 * Project data is never modified here — only the separate, additive mapping
 * table `project_catalogue` is rebuilt from the existing projects.
 */

const DEGREE_SEEDS = [
  ['engineering', 'Engineering Projects', 'Final-year B.E., B.Tech and M.Tech projects across core and emerging branches.', 'Cpu', 1],
  ['arts-science', 'Arts & Science', 'Interdisciplinary computing, science, commerce and humanities project work.', 'GraduationCap', 2],
  ['medical', 'Medical Projects', 'Healthcare technology, clinical research and biomedical project guidance.', 'HeartPulse', 3],
];

// slug, name, degree, icon, order, matchers, fallback
const DEPARTMENT_SEEDS = [
  ['computer-science-engineering', 'Computer Science Engineering', 'engineering', 'Code2', 1,
    { domains: ['web-development', 'ai-machine-learning', 'deep-learning', 'cyber-security', 'cloud-computing', 'data-science', 'blockchain-technology'], categories: ['java-projects', 'python-projects', 'dotnet-projects', 'php-projects'] }, 0],
  ['electronics-communication-engineering', 'Electronics & Communication Engineering', 'engineering', 'Microchip', 2,
    { domains: ['iot-projects', 'vlsi-embedded', 'networking'], categories: ['vlsi-projects', 'hardware-projects', 'ns2-projects', 'ns3-projects'] }, 0],
  ['electrical-electronics-engineering', 'Electrical & Electronics Engineering', 'engineering', 'Zap', 3,
    { domains: ['matlab-power'], categories: ['eee-projects', 'matlab-projects'] }, 0],
  ['mechanical-engineering', 'Mechanical Engineering', 'engineering', 'Settings2', 4, { domains: [], categories: [] }, 0],
  ['civil-engineering', 'Civil Engineering', 'engineering', 'Building2', 5, { domains: [], categories: [] }, 0],
  ['information-technology', 'Information Technology', 'engineering', 'Network', 6,
    { domains: ['web-development', 'cloud-computing', 'cyber-security'], categories: ['java-projects', 'python-projects', 'php-projects', 'dotnet-projects'] }, 0],
  ['artificial-intelligence-machine-learning', 'Artificial Intelligence & Machine Learning', 'engineering', 'Brain', 7,
    { domains: ['ai-machine-learning', 'deep-learning', 'data-science'], categories: ['ai-machine-learning', 'deep-learning'] }, 0],
  ['data-science-engineering', 'Data Science Engineering', 'engineering', 'BarChart3', 8,
    { domains: ['data-science'], categories: ['python-projects'] }, 0],
  ['cyber-security-engineering', 'Cyber Security Engineering', 'engineering', 'ShieldCheck', 9,
    { domains: ['cyber-security'], categories: [] }, 0],
  ['vlsi-embedded-systems', 'VLSI & Embedded Systems', 'engineering', 'Microchip', 10,
    { domains: ['vlsi-embedded'], categories: ['vlsi-projects', 'hardware-projects'] }, 0],
  ['internet-of-things', 'Internet of Things', 'engineering', 'Wifi', 11,
    { domains: ['iot-projects'], categories: ['iot-projects'] }, 0],
  ['cloud-computing-engineering', 'Cloud Computing Engineering', 'engineering', 'Cloud', 12,
    { domains: ['cloud-computing'], categories: [] }, 0],
  ['blockchain-technology-engineering', 'Blockchain Technology', 'engineering', 'Layers', 13,
    { domains: ['blockchain-technology'], categories: ['blockchain-technology'] }, 0],
  ['other-engineering-departments', 'Other Engineering Departments', 'engineering', 'Layers', 14, { domains: [], categories: [] }, 1],
];

// The Computer Science area exposes fourteen practical specialisations. Each
// entry links to real domain/category filters on the existing project catalogue.
const CSE_DOMAIN_SEEDS = [
  ['web-development-cse', 'Web Development', 'computer-science-engineering', 'Globe', 1, { domains: ['web-development'], categories: [] }],
  ['artificial-intelligence-cse', 'Artificial Intelligence', 'computer-science-engineering', 'Brain', 2, { domains: ['ai-machine-learning'], categories: [] }],
  ['machine-learning-cse', 'Machine Learning', 'computer-science-engineering', 'Cpu', 3, { domains: ['ai-machine-learning'], categories: ['python-projects'] }],
  ['data-science-cse', 'Data Science', 'computer-science-engineering', 'BarChart3', 4, { domains: ['data-science'], categories: [] }],
  ['deep-learning-cse', 'Deep Learning', 'computer-science-engineering', 'Brain', 5, { domains: ['deep-learning'], categories: [] }],
  ['cyber-security-cse', 'Cyber Security', 'computer-science-engineering', 'ShieldCheck', 6, { domains: ['cyber-security'], categories: [] }],
  ['cloud-computing-cse', 'Cloud Computing', 'computer-science-engineering', 'Cloud', 7, { domains: ['cloud-computing'], categories: [] }],
  ['internet-of-things-cse', 'Internet of Things', 'computer-science-engineering', 'Wifi', 8, { domains: ['iot-projects'], categories: [] }],
  ['android-development-cse', 'Android Development', 'computer-science-engineering', 'Smartphone', 9, { domains: ['android-projects'], categories: [] }],
  ['networking-cse', 'Networking', 'computer-science-engineering', 'Network', 10, { domains: ['networking'], categories: [] }],
  ['blockchain-cse', 'Blockchain Technology', 'computer-science-engineering', 'Layers', 11, { domains: ['blockchain-technology'], categories: [] }],
  ['java-projects-cse', 'Java Projects', 'computer-science-engineering', 'Coffee', 12, { domains: [], categories: ['java-projects'] }],
  ['python-projects-cse', 'Python Projects', 'computer-science-engineering', 'Code', 13, { domains: [], categories: ['python-projects'] }],
  ['php-dotnet-projects-cse', 'PHP & Dotnet Projects', 'computer-science-engineering', 'Globe', 14, { domains: [], categories: ['php-projects', 'dotnet-projects'] }],
];

const ARTS_CATEGORY_SEEDS = [
  ['computer-science-arts', 'Computer Science', 'arts-science', 'Code2', 1, { domains: ['web-development'], categories: [] }],
  ['information-technology-arts', 'Information Technology', 'arts-science', 'Network', 2, { domains: ['cloud-computing'], categories: [] }],
  ['mathematics', 'Mathematics', 'arts-science', 'Sigma', 3, { domains: [], categories: [] }],
  ['statistics', 'Statistics', 'arts-science', 'BarChart3', 4, { domains: ['data-science'], categories: [] }],
  ['physics', 'Physics', 'arts-science', 'Atom', 5, { domains: [], categories: [] }],
  ['chemistry', 'Chemistry', 'arts-science', 'FlaskConical', 6, { domains: [], categories: [] }],
  ['biology', 'Biology', 'arts-science', 'Leaf', 7, { domains: [], categories: [] }],
  ['biochemistry', 'Biochemistry', 'arts-science', 'Dna', 8, { domains: [], categories: [] }],
  ['microbiology', 'Microbiology', 'arts-science', 'Bug', 9, { domains: [], categories: [] }],
  ['environmental-science', 'Environmental Science', 'arts-science', 'Leaf', 10, { domains: [], categories: [] }],
  ['commerce', 'Commerce', 'arts-science', 'Briefcase', 11, { domains: [], categories: [] }],
  ['economics', 'Economics', 'arts-science', 'TrendingUp', 12, { domains: [], categories: [] }],
  ['english', 'English', 'arts-science', 'BookOpen', 13, { domains: [], categories: [] }],
  ['psychology', 'Psychology', 'arts-science', 'Brain', 14, { domains: [], categories: [] }],
];

const MEDICAL_CATEGORY_SEEDS = [
  ['medicine', 'Medicine', 'medical', 'Stethoscope', 1, { domains: [], categories: [] }],
  ['nursing', 'Nursing', 'medical', 'HeartPulse', 2, { domains: [], categories: [] }],
  ['pharmacy', 'Pharmacy', 'medical', 'Pill', 3, { domains: [], categories: [] }],
  ['dental', 'Dental', 'medical', 'Smile', 4, { domains: [], categories: [] }],
  ['biomedical-engineering', 'Biomedical Engineering', 'medical', 'Activity', 5, { domains: [], categories: [] }],
  ['physiology', 'Physiology', 'medical', 'Activity', 6, { domains: [], categories: [] }],
  ['anatomy', 'Anatomy', 'medical', 'Bone', 7, { domains: [], categories: [] }],
  ['pathology', 'Pathology', 'medical', 'Microscope', 8, { domains: [], categories: [] }],
  ['public-health', 'Public Health', 'medical', 'ShieldCheck', 9, { domains: [], categories: [] }],
];

// Technology aliases are matched against the existing free-text technology
// column so the filter works without changing a single stored project row.
const TECHNOLOGY_SEEDS = [
  ['python', 'Python', ['python']],
  ['java', 'Java', ['java', 'j2ee']],
  ['javascript', 'JavaScript', ['javascript']],
  ['react', 'React', ['react']],
  ['node-js', 'Node.js', ['node.js', 'node js']],
  ['php', 'PHP', ['php']],
  ['asp-net', 'ASP.NET', ['asp.net']],
  ['c-sharp', 'C#', ['c#']],
  ['mysql', 'MySQL', ['mysql']],
  ['sql-database', 'SQL Database', ['sql server', 'sqlite', 'database']],
  ['spring-boot', 'Spring Boot', ['spring boot']],
  ['tensorflow', 'TensorFlow', ['tensorflow']],
  ['pytorch', 'PyTorch', ['pytorch']],
  ['keras', 'Keras', ['keras']],
  ['scikit-learn', 'Scikit-learn', ['scikit-learn', 'sklearn']],
  ['pandas', 'Pandas', ['pandas']],
  ['opencv', 'OpenCV', ['opencv']],
  ['nlp', 'NLP', ['nlp', 'natural language']],
  ['machine-learning', 'Machine Learning', ['machine learning']],
  ['deep-learning-tech', 'Deep Learning', ['deep learning', 'cnn', 'keras']],
  ['flutter', 'Flutter', ['flutter']],
  ['android-tech', 'Android', ['android', 'kotlin']],
  ['kotlin', 'Kotlin', ['kotlin']],
  ['firebase', 'Firebase', ['firebase']],
  ['esp32', 'ESP32', ['esp32', 'esp8266']],
  ['arduino', 'Arduino', ['arduino']],
  ['mqtt', 'MQTT', ['mqtt']],
  ['sensors', 'Sensors', ['sensor']],
  ['iot-dashboard', 'IoT Dashboard', ['iot dashboard', 'cloud dashboard']],
  ['verilog', 'Verilog', ['verilog']],
  ['vhdl', 'VHDL', ['vhdl']],
  ['fpga', 'FPGA', ['fpga', 'artix']],
  ['vivado', 'Xilinx Vivado', ['vivado']],
  ['embedded-c', 'Embedded C', ['embedded c']],
  ['arm-cortex', 'ARM Cortex', ['arm cortex']],
  ['matlab', 'MATLAB', ['matlab']],
  ['simulink', 'Simulink', ['simulink']],
  ['power-electronics', 'Power Electronics', ['power electronics']],
  ['renewable-energy', 'Renewable Energy', ['renewable energy', 'solar', 'wind energy']],
  ['ns2', 'NS2', ['ns2']],
  ['ns3', 'NS3', ['ns3']],
  ['network-simulation', 'Network Simulation', ['network simulator', 'simulation']],
  ['wireshark', 'Wireshark', ['wireshark']],
  ['aws', 'AWS', ['aws', 's3 sdk']],
  ['docker', 'Docker', ['docker']],
  ['lambda', 'AWS Lambda', ['lambda']],
  ['blockchain-tech', 'Blockchain', ['blockchain']],
  ['solidity', 'Solidity', ['solidity']],
  ['ethereum', 'Ethereum', ['ethereum']],
  ['web3', 'Web3', ['web3']],
  ['ipfs', 'IPFS', ['ipfs']],
];

const parseMatchers = (value) => {
  if (!value) return { domains: [], categories: [], technologies: [] };
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    return {
      domains: Array.isArray(parsed.domains) ? parsed.domains : [],
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      technologies: Array.isArray(parsed.technologies) ? parsed.technologies : [],
    };
  } catch {
    return { domains: [], categories: [], technologies: [] };
  }
};

const insertGroup = async (pool, row) => {
  const [type, slug, name, degreeSlug, parentSlug, icon, order, matchers, fallback = 0] = row;
  await pool.execute(`
    INSERT IGNORE INTO catalogue_groups
      (type, slug, name, degree_slug, parent_slug, icon, display_order, matchers, is_fallback, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `, [type, slug, name, degreeSlug, parentSlug, icon, order, JSON.stringify(matchers), fallback]);
};

const seedCatalogueGroups = async (pool) => {
  for (const [slug, name, description, icon, order] of DEGREE_SEEDS) {
    await insertGroup(pool, ['degree', slug, name, null, null, icon, order, { description }]);
  }
  for (const [slug, name, degree, icon, order, matchers, fallback] of DEPARTMENT_SEEDS) {
    await insertGroup(pool, ['department', slug, name, degree, degree, icon, order, matchers, fallback]);
  }
  for (const [slug, name, parent, icon, order, matchers] of CSE_DOMAIN_SEEDS) {
    await insertGroup(pool, ['domain', slug, name, 'engineering', parent, icon, order, matchers]);
  }
  for (const [slug, name, degree, icon, order, matchers] of ARTS_CATEGORY_SEEDS) {
    await insertGroup(pool, ['category', slug, name, degree, degree, icon, order, matchers]);
  }
  for (const [slug, name, degree, icon, order, matchers] of MEDICAL_CATEGORY_SEEDS) {
    await insertGroup(pool, ['category', slug, name, degree, degree, icon, order, matchers]);
  }
  let techOrder = 1;
  for (const [slug, name, aliases] of TECHNOLOGY_SEEDS) {
    await insertGroup(pool, ['technology', slug, name, null, null, 'Tag', techOrder++, { technologies: aliases }]);
  }
};

/**
 * Rebuild only the additive project↔taxonomy mapping table. No project,
 * user, order, payment, invoice or wishlist row is touched.
 */
const syncProjectTaxonomy = async (pool) => {
  const [groups] = await pool.execute(
    'SELECT id, type, slug, degree_slug, parent_slug, matchers, is_fallback, is_active FROM catalogue_groups ORDER BY display_order, id'
  );
  const [projects] = await pool.execute(
    `SELECT p.id, p.domain_slug, c.slug AS category_slug, p.technology
     FROM projects p LEFT JOIN categories c ON p.category_id = c.id`
  );

  const mappings = new Map();

  const addMapping = (projectId, slug, depth = 0) => {
    if (!projectId || !slug || depth > 6) return;
    if (!mappings.has(projectId)) mappings.set(projectId, new Set());
    mappings.get(projectId).add(slug);
  };

  const addWithAncestors = (projectId, group, depth = 0) => {
    addMapping(projectId, group.slug, depth);
    if (group.parent_slug) {
      const parent = groups.find((item) => item.slug === group.parent_slug);
      if (parent) addWithAncestors(projectId, parent, depth + 1);
    } else if (group.degree_slug) {
      addMapping(projectId, group.degree_slug, depth + 1);
    }
  };

  for (const group of groups) {
    if (!group.is_active) continue;
    const matchers = parseMatchers(group.matchers);
    for (const project of projects) {
      const technology = String(project.technology || '').toLowerCase();
      const domainMatch = matchers.domains.some((slug) => slug === project.domain_slug);
      const categoryMatch = matchers.categories.some((slug) => slug === project.category_slug);
      const technologyMatch = matchers.technologies.some((alias) => technology.includes(String(alias).toLowerCase()));
      if (domainMatch || categoryMatch || technologyMatch) addWithAncestors(project, group);
    }
  }

  // The "Other Engineering Departments" card catches any engineering project
  // that no other department matched, so browsing it is never a dead end.
  const fallbackGroup = groups.find((item) => item.is_fallback && item.is_active);
  if (fallbackGroup) {
    const engineeringDepartmentSlugs = new Set(
      groups.filter((item) => item.type === 'department' && item.slug !== fallbackGroup.slug).map((item) => item.slug)
    );
    for (const project of projects) {
      const assigned = mappings.get(project.id) || new Set();
      const hasEngineeringDepartment = [...assigned].some((slug) => engineeringDepartmentSlugs.has(slug));
      if (!hasEngineeringDepartment) addWithAncestors(project, fallbackGroup);
    }
  }

  await pool.execute('DELETE FROM project_catalogue');
  const rows = [];
  for (const [projectId, slugs] of mappings.entries()) {
    slugs.forEach((slug) => rows.push([projectId, slug]));
  }
  if (rows.length > 0) {
    // Chunk inserts so a very large catalogue cannot exceed the packet limit.
    const chunkSize = 500;
    for (let index = 0; index < rows.length; index += chunkSize) {
      const chunk = rows.slice(index, index + chunkSize);
      const placeholders = chunk.map(() => '(?, ?)').join(', ');
      await pool.execute(
        `INSERT IGNORE INTO project_catalogue (project_id, group_slug) VALUES ${placeholders}`,
        chunk.flat()
      );
    }
  }
};

module.exports = {
  seedCatalogueGroups,
  syncProjectTaxonomy,
  parseMatchers,
};
