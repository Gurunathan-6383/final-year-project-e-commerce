const asKey = (value) =>
  value === undefined || value === null ? '' : String(value).trim().toLowerCase();
export const getDomainSlug = (domain) => domain?.slug || domain?.id || '';
export const getDomainById = (value, domains = []) => {
  const key = asKey(value);
  if (!key) return null;
  return (Array.isArray(domains) ? domains : []).find((domain) =>
    asKey(domain?.slug) === key || asKey(domain?.id) === key
  ) || null;
};
export const getDomainForSlug = (slug, domains = []) => {
  const key = asKey(slug);
  if (!key) return null;
  return (Array.isArray(domains) ? domains : []).find(
    (domain) => asKey(domain?.slug) === key
  ) || null;
};
export const getDomainIconName = (domain) => domain?.icon || 'Layers';
export const getDomainsForProject = (project = {}, domains = []) => {
  const catalogue = Array.isArray(domains) ? domains : [];
  const assigned = project?.domain_slug || project?.domain_id || project?.domain;
  const domain = getDomainById(assigned, catalogue);
  if (domain) return [domain];
  const categoryKeys = [project?.category_slug, project?.category_name]
    .map(asKey)
    .filter(Boolean);
  if (!categoryKeys.length) return [];
  const fallback = catalogue.find((candidate) => [candidate?.slug, candidate?.name, candidate?.short]
    .map(asKey)
    .some((key) => categoryKeys.includes(key)));
  return fallback ? [fallback] : [];
};
export const getPrimaryDomain = (project, domains = []) =>
  getDomainsForProject(project, domains)[0] || null;
export const projectsInDomain = (projects = [], domainValue, domains = []) => {
  const list = Array.isArray(projects) ? projects : [];
  const domain = getDomainById(domainValue, domains);
  if (!domain) return list;
  const key = asKey(getDomainSlug(domain));
  return list.filter((project) =>
    asKey(getDomainSlug(getPrimaryDomain(project, domains))) === key
  );
};
