import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  PRIMARY_DESK,
  buildCatalogue,
  classifyTopic,
  inferFormat,
  isBudgetProcurementDataset,
  isOscFinancial,
} from './ckan-shelf-lib.mjs';

const budgetPkg = {
  id: 'pkg-budget',
  name: 'date-executarea-bugetului-de-stat',
  title: 'Date privind executarea bugetului de stat',
  notes: 'Execuția lunară',
  primary_desk: PRIMARY_DESK,
  organization_name: 'mof',
  organization_title: 'Ministerul Finanțelor',
  license_id: 'cc-zero',
  license_title: 'CC0',
  metadata_created: '2018-01-01T00:00:00',
  metadata_modified: '2024-05-01T10:26:29.296589',
  num_resources: 2,
  tags: ['buget', 'buget de stat'],
  url: 'https://dataset.gov.md/dataset/date-executarea-bugetului-de-stat',
};

const procurementPkg = {
  id: 'pkg-proc',
  name: 'contracte-achizitii-2024',
  title: 'Contracte de achizitii publice încheiate in anul 2024',
  notes: '',
  primary_desk: PRIMARY_DESK,
  organization_name: 'aap',
  organization_title: 'Agenția Achiziții Publice',
  metadata_modified: '2025-01-15T00:00:00',
  tags: ['achiziţii publice'],
  url: 'https://dataset.gov.md/dataset/contracte-achizitii-2024',
};

const householdPkg = {
  id: 'pkg-hh',
  name: 'cheltuielile-gospodariilor',
  title: 'Cheltuielile gospodariilor',
  notes: 'Statistica gospodariilor',
  primary_desk: PRIMARY_DESK,
  organization_title: 'Biroul Național de Statistică',
  tags: ['cheltuieli', 'consum', 'gospodării'],
  url: 'https://dataset.gov.md/dataset/cheltuielile-gospodariilor',
};

const otherDeskPkg = {
  ...budgetPkg,
  id: 'pkg-justice',
  primary_desk: 'justice',
};

const oscPkg = {
  id: 'pkg-osc',
  name: 'osc-2-la-suta',
  title: 'Date financiare OSC 2%',
  notes: 'financialDisplayReady=false',
  primary_desk: PRIMARY_DESK,
  organization_title: 'Ministerul Finanțelor',
  tags: ['osc'],
  url: 'https://example.test/osc',
};

describe('CKAN shelf filters', () => {
  it('keeps budget_finance_civic budget datasets', () => {
    assert.equal(isBudgetProcurementDataset(budgetPkg), true);
    assert.equal(classifyTopic(budgetPkg), 'budget');
  });

  it('keeps procurement datasets', () => {
    assert.equal(isBudgetProcurementDataset(procurementPkg), true);
    assert.equal(classifyTopic(procurementPkg), 'procurement');
  });

  it('drops unrelated civic datasets on the same desk', () => {
    assert.equal(isBudgetProcurementDataset(householdPkg), false);
  });

  it('drops packages whose primary_desk is not budget_finance_civic', () => {
    assert.equal(isBudgetProcurementDataset(otherDeskPkg), false);
  });

  it('excludes OSC 2% financial datasets', () => {
    assert.equal(isOscFinancial(oscPkg), true);
    assert.equal(isBudgetProcurementDataset(oscPkg), false);
  });
});

describe('resource formats', () => {
  it('falls back to the file extension when CKAN format is empty', () => {
    assert.equal(inferFormat({ format: null, url: 'https://mf.gov.md/files/boost.zip' }), 'ZIP');
    assert.equal(inferFormat({ format: 'xlsx', url: 'https://example.test/a.csv' }), 'XLSX');
    assert.equal(inferFormat({ format: '', url: 'https://mf.cloud.gov.md/s/abc' }), null);
  });
});

describe('catalogue join', () => {
  it('joins resources, formats, and registry provenance', () => {
    const catalogue = buildCatalogue({
      catalogRows: [budgetPkg, procurementPkg, householdPkg, otherDeskPkg, oscPkg],
      resourceRows: [
        {
          package_id: 'pkg-budget',
          resource_id: 'r1',
          resource_name: 'Executie 2024',
          format: 'xlsx',
          url: 'https://dataset.gov.md/r1.xlsx',
          size: 1200,
          last_modified: '2024-06-01T00:00:00',
        },
        {
          package_id: 'pkg-budget',
          resource_id: 'r2',
          resource_name: 'Executie 2024 CSV',
          format: 'CSV',
          url: 'https://dataset.gov.md/r2.csv',
          size: 800,
          created: '2024-05-01T00:00:00',
        },
        {
          package_id: 'pkg-proc',
          resource_id: 'r3',
          resource_name: 'Contracte',
          format: 'PDF',
          url: 'https://dataset.gov.md/r3.pdf',
        },
      ],
      registry: {
        schema_version: '0.13.0',
        generated_at: '2026-12-27T15:05:21+02:00',
        total_sources: 3,
        sources: [
          {
            id: 'ckan-shelf',
            name: 'Moldova CKAN Shelf',
            domain: 'Open Data Catalog',
            gov_source_url: 'https://dataset.gov.md/api/3/action',
            native_access_status: 'api_open',
            as_of: '2026-10-07',
          },
          {
            id: 'dataset-gov',
            name: 'Open-data catalog',
            gov_source_url: 'https://dataset.gov.md/',
            native_access_status: 'api_open',
          },
          {
            id: 'budget',
            name: 'Budget',
            gov_source_url: 'https://buget-deschis.cohesionlab.org',
          },
          {
            id: 'procurement',
            name: 'Procurement',
            gov_source_url: 'https://data.open-contracting.org/en/publication/85',
          },
          {
            id: 'ccrm',
            name: 'Court of Accounts reports',
            gov_source_url: 'https://ccrm.md/',
          },
          {
            id: 'osc',
            name: 'OSC fiscal board',
            gov_source_url: null,
          },
        ],
      },
      pulledAt: '2026-12-27T16:00:00.000Z',
    });

    assert.equal(catalogue.datasets.length, 2);
    const budget = catalogue.datasets.find((d) => d.id === 'pkg-budget');
    assert.ok(budget);
    assert.deepEqual(budget.formats, ['CSV', 'XLSX']);
    assert.equal(budget.lastUpdated, '2024-05-01');
    assert.equal(budget.institution, 'Ministerul Finanțelor');
    assert.ok(budget.registrySourceIds.includes('ckan-shelf'));
    assert.ok(budget.registrySourceIds.includes('budget'));
    assert.equal(budget.hfMirrorUrl.includes('moldova-ckan-shelf'), true);
    assert.equal(catalogue.sources.some((s) => s.id === 'osc'), false);
    assert.deepEqual(
      catalogue.sources.map((s) => s.id),
      ['ckan-shelf', 'dataset-gov', 'budget', 'procurement', 'ccrm']
    );
  });
});
