import catalogueJson from '@/data/open-data-catalogue.json';

export type OpenDataTopic = 'budget' | 'procurement' | 'budget_procurement';

export interface OpenDataResource {
  id: string | null;
  name: string | null;
  format: string | null;
  url: string | null;
  size: number | null;
  lastModified: string | null;
}

export interface OpenDataDataset {
  id: string;
  name: string;
  title: string;
  notes: string;
  institution: string | null;
  institutionId: string | null;
  topic: OpenDataTopic;
  formats: string[];
  lastUpdated: string | null;
  officialUrl: string | null;
  hfMirrorUrl: string;
  registrySourceIds: string[];
  license: string | null;
  tags: string[];
  resourceCount: number;
  resources: OpenDataResource[];
}

export interface OpenDataSource {
  id: string;
  name: string;
  domain: string | null;
  officialUrl: string | null;
  officialHost: string | null;
  accessStatus: string | null;
  mirrorStatus: string | null;
  updateCadence: string | null;
  license: string | null;
  asOf: string | null;
  hfMirrorUrl: string;
  recordCount: {
    source_count?: string | number | null;
    local_count?: string | number | null;
    unit?: string | null;
  } | null;
}

export interface OpenDataCatalogue {
  generatedAt: string;
  shelf: {
    hfUrl: string;
    catalogFile: string;
    resourcesFile: string;
    catalogUrl: string;
    resourcesUrl: string;
    primaryDesk: string;
    sourcePackageCount: number;
    sourceResourceCount: number;
    datasetCount: number;
    resourceCount: number;
  };
  registry: {
    hfUrl: string;
    registryUrl: string;
    schemaVersion: string | null;
    generatedAt: string | null;
    totalSources: number;
  };
  sources: OpenDataSource[];
  datasets: OpenDataDataset[];
}

export const OPEN_DATA_CATALOGUE = catalogueJson as OpenDataCatalogue;

export function getOpenDataCatalogue(): OpenDataCatalogue {
  return OPEN_DATA_CATALOGUE;
}

export function getOpenDataSources(): OpenDataSource[] {
  return OPEN_DATA_CATALOGUE.sources;
}

export function getOpenDataDatasets(): OpenDataDataset[] {
  return OPEN_DATA_CATALOGUE.datasets;
}
