/** Shared CKAN shelf + Civic Commons registry helpers for the build-time loader. */

export const CKAN_SHELF_HF = 'https://huggingface.co/datasets/icohesionlab/moldova-ckan-shelf';
export const CIVIC_REGISTRY_HF =
  'https://huggingface.co/datasets/icohesionlab/moldova-civic-commons-registry';

export const CKAN_CATALOG_URL = `${CKAN_SHELF_HF}/resolve/main/ckan_catalog.parquet`;
export const CKAN_RESOURCES_URL = `${CKAN_SHELF_HF}/resolve/main/ckan_resources.parquet`;
export const REGISTRY_URL = `${CIVIC_REGISTRY_HF}/resolve/main/registry.json`;

export const PRIMARY_DESK = 'budget_finance_civic';

/** Registry sources that document provenance for Buget Deschis. OSC is excluded. */
export const ABOUT_SOURCE_IDS = [
  'ckan-shelf',
  'dataset-gov',
  'budget',
  'procurement',
  'ccrm',
];

export const BLOCKED_REGISTRY_IDS = new Set(['osc', 'rson']);

const BUDGET_RE =
  /buget|budget|boost|aloca[tț]i(?:i|ilor)?\s+bugetar|indicatorilor bugetar|cheltuielilor publice|cheltuieli(?:le)? planificate|institu[tț]ii bugetare|institutii bugetare|fondul rutier|\bgfs\b|\bsdds\b|raport financiar consolidat|executarea cheltuielilor|veniturile buget/i;

const PROCUREMENT_RE =
  /achizi[tț]|procure|mtender|\btender\b|licita[tț]|contracte atribuite/i;

const OSC_RE =
  /\bosc\b|organiza[tț]i(?:i|ilor)\s+(?:ale\s+)?societ[aă][tț]ii civile|2\s*%\s*(?:osc|ong)|desemnare procentual/i;

const MOF_ORG = 'Ministerul Finanțelor';
const PROCUREMENT_ORG = 'Agenția Achiziții Publice';

export function asStringList(value) {
  if (value == null) return [];
  if (Array.isArray(value)) return value.map((v) => String(v)).filter(Boolean);
  if (typeof value === 'string') return value ? [value] : [];
  if (typeof value[Symbol.iterator] === 'function') {
    return Array.from(value, (v) => String(v)).filter(Boolean);
  }
  return [];
}

export function haystack(pkg) {
  const tags = asStringList(pkg.tags).join(' ');
  return [pkg.title, pkg.name, pkg.organization_title, tags]
    .map((v) => (v == null ? '' : String(v)))
    .join(' ');
}

export function isOscFinancial(pkg) {
  return OSC_RE.test(haystack(pkg));
}

export function classifyTopic(pkg) {
  const hay = haystack(pkg);
  const org = pkg.organization_title == null ? '' : String(pkg.organization_title);
  const procurement = PROCUREMENT_RE.test(hay) || org === PROCUREMENT_ORG;
  const budget = BUDGET_RE.test(hay) || org === MOF_ORG;
  if (procurement && budget) return 'budget_procurement';
  if (procurement) return 'procurement';
  if (budget) return 'budget';
  return null;
}

export function isBudgetProcurementDataset(pkg) {
  if (!pkg || pkg.primary_desk !== PRIMARY_DESK) return false;
  if (isOscFinancial(pkg)) return false;
  return classifyTopic(pkg) != null;
}

export function isoDate(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number' && Number.isFinite(value)) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
  }
  const text = String(value);
  if (text === 'NaN' || text === 'null' || text === 'undefined') return null;
  const match = text.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : text.slice(0, 10);
}

export function registrySourceIdsFor(pkg, topic) {
  const ids = ['ckan-shelf', 'dataset-gov'];
  const hay = haystack(pkg).toLowerCase();
  if (topic === 'budget' || topic === 'budget_procurement') ids.push('budget');
  if (topic === 'procurement' || topic === 'budget_procurement') ids.push('procurement');
  if (hay.includes('tva') || hay.includes('vat')) ids.push('vat');
  if (hay.includes('ccrm') || hay.includes('curtea de conturi') || hay.includes('court of accounts')) {
    ids.push('ccrm');
  }
  return ids.filter((id) => !BLOCKED_REGISTRY_IDS.has(id));
}

export function hfMirrorForSource(sourceId) {
  if (sourceId === 'ckan-shelf' || sourceId === 'dataset-gov') return CKAN_SHELF_HF;
  return CIVIC_REGISTRY_HF;
}

export function officialHost(url) {
  if (!url) return null;
  try {
    return new URL(url).host.replace(/^www\./, '');
  } catch {
    return url;
  }
}

const FORMAT_EXTENSIONS = new Set([
  'CSV',
  'DOC',
  'DOCX',
  'HTML',
  'JSON',
  'PDF',
  'PPT',
  'PPTX',
  'RAR',
  'TXT',
  'XLS',
  'XLSX',
  'XML',
  'ZIP',
]);

export function inferFormat(row) {
  const explicit = row.format == null ? '' : String(row.format).trim();
  if (explicit && explicit.toLowerCase() !== 'null') return explicit.toUpperCase();
  const url = row.url == null ? '' : String(row.url);
  const match = url.match(/\.([a-z0-9]{2,5})(?:$|[?#])/i);
  if (!match) return null;
  const ext = match[1].toUpperCase();
  return FORMAT_EXTENSIONS.has(ext) ? ext : null;
}

export function normalizeResource(row) {
  const size = row.size == null || Number.isNaN(Number(row.size)) ? null : Number(row.size);
  return {
    id: row.resource_id ?? null,
    name: row.resource_name ?? null,
    format: inferFormat(row),
    url: row.url ?? null,
    size,
    lastModified: isoDate(row.last_modified) ?? isoDate(row.created),
  };
}

export function buildCatalogue({ catalogRows, resourceRows, registry, pulledAt }) {
  const packages = catalogRows.filter(isBudgetProcurementDataset);
  const packageIds = new Set(packages.map((p) => p.id));

  const resourcesByPackage = new Map();
  for (const row of resourceRows) {
    if (!packageIds.has(row.package_id)) continue;
    const list = resourcesByPackage.get(row.package_id) ?? [];
    list.push(normalizeResource(row));
    resourcesByPackage.set(row.package_id, list);
  }

  const datasets = packages
    .map((pkg) => {
      const topic = classifyTopic(pkg);
      const resources = (resourcesByPackage.get(pkg.id) ?? []).sort((a, b) =>
        String(a.name ?? '').localeCompare(String(b.name ?? ''), 'ro')
      );
      const formats = [
        ...new Set(resources.map((r) => r.format).filter(Boolean)),
      ].sort();
      const resourceDates = resources.map((r) => r.lastModified).filter(Boolean);
      const lastUpdated =
        isoDate(pkg.metadata_modified) ??
        (resourceDates.length ? resourceDates.sort().at(-1) : null) ??
        isoDate(pkg.metadata_created);

      return {
        id: pkg.id,
        name: pkg.name,
        title: pkg.title,
        notes: pkg.notes ? String(pkg.notes).trim() : '',
        institution: pkg.organization_title ? String(pkg.organization_title) : null,
        institutionId: pkg.organization_name ? String(pkg.organization_name) : null,
        topic,
        formats,
        lastUpdated,
        officialUrl: pkg.url ?? (pkg.name ? `https://dataset.gov.md/dataset/${pkg.name}` : null),
        hfMirrorUrl: CKAN_SHELF_HF,
        registrySourceIds: registrySourceIdsFor(pkg, topic),
        license: pkg.license_title ?? pkg.license_id ?? null,
        tags: asStringList(pkg.tags),
        resourceCount: resources.length || Number(pkg.num_resources) || 0,
        resources,
      };
    })
    .sort((a, b) => String(a.title).localeCompare(String(b.title), 'ro'));

  const registrySources = (registry.sources ?? [])
    .filter((s) => ABOUT_SOURCE_IDS.includes(s.id) && !BLOCKED_REGISTRY_IDS.has(s.id))
    .map((s) => ({
      id: s.id,
      name: s.name,
      domain: s.domain ?? null,
      officialUrl: s.gov_source_url ?? null,
      officialHost: officialHost(s.gov_source_url),
      accessStatus: s.native_access_status ?? null,
      mirrorStatus: s.mirror_status ?? null,
      updateCadence: s.update_cadence ?? null,
      license: s.license ?? null,
      asOf: s.as_of ?? null,
      hfMirrorUrl: hfMirrorForSource(s.id),
      recordCount: s.record_count ?? null,
    }));

  // Keep a stable about-page order matching ABOUT_SOURCE_IDS.
  registrySources.sort(
    (a, b) => ABOUT_SOURCE_IDS.indexOf(a.id) - ABOUT_SOURCE_IDS.indexOf(b.id)
  );

  return {
    generatedAt: pulledAt,
    shelf: {
      hfUrl: CKAN_SHELF_HF,
      catalogFile: 'ckan_catalog.parquet',
      resourcesFile: 'ckan_resources.parquet',
      catalogUrl: CKAN_CATALOG_URL,
      resourcesUrl: CKAN_RESOURCES_URL,
      primaryDesk: PRIMARY_DESK,
      sourcePackageCount: catalogRows.length,
      sourceResourceCount: resourceRows.length,
      datasetCount: datasets.length,
      resourceCount: datasets.reduce((n, d) => n + d.resources.length, 0),
    },
    registry: {
      hfUrl: CIVIC_REGISTRY_HF,
      registryUrl: REGISTRY_URL,
      schemaVersion: registry.schema_version ?? null,
      generatedAt: registry.generated_at ?? null,
      totalSources: registry.total_sources ?? (registry.sources ?? []).length,
    },
    sources: registrySources,
    datasets,
  };
}
