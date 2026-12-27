#!/usr/bin/env node
/**
 * Build-time loader: pull the public CKAN shelf parquet files and Civic Commons
 * registry from Hugging Face, filter to budget/procurement datasets, and write
 * src/data/open-data-catalogue.json for the Next.js app.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parquetReadObjects } from 'hyparquet';
import { compressors } from 'hyparquet-compressors';
import {
  CKAN_CATALOG_URL,
  CKAN_RESOURCES_URL,
  REGISTRY_URL,
  buildCatalogue,
} from './ckan-shelf-lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_PATH = join(ROOT, 'src/data/open-data-catalogue.json');

async function fetchBuffer(url) {
  const res = await fetch(url, {
    headers: { Accept: 'application/octet-stream,*/*' },
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${res.status}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

async function readParquetBuffer(buf) {
  const file = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return parquetReadObjects({ file, compressors });
}

async function loadFromNetwork() {
  const [catalogBuf, resourcesBuf, registryBuf] = await Promise.all([
    fetchBuffer(CKAN_CATALOG_URL),
    fetchBuffer(CKAN_RESOURCES_URL),
    fetchBuffer(REGISTRY_URL),
  ]);
  const [catalogRows, resourceRows] = await Promise.all([
    readParquetBuffer(catalogBuf),
    readParquetBuffer(resourcesBuf),
  ]);
  const registry = JSON.parse(registryBuf.toString('utf8'));
  return buildCatalogue({
    catalogRows,
    resourceRows,
    registry,
    pulledAt: new Date().toISOString(),
  });
}

async function readExistingSnapshot() {
  try {
    const raw = await readFile(OUT_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function main() {
  await mkdir(dirname(OUT_PATH), { recursive: true });
  try {
    const catalogue = await loadFromNetwork();
    if (!catalogue.datasets.length) {
      throw new Error('CKAN shelf filter produced zero budget/procurement datasets');
    }
    if (!catalogue.sources.length) {
      throw new Error('Civic Commons registry produced zero about-page sources');
    }
    await writeFile(OUT_PATH, `${JSON.stringify(catalogue, null, 2)}\n`, 'utf8');
    console.log(
      `Wrote ${catalogue.datasets.length} datasets / ${catalogue.shelf.resourceCount} resources to ${OUT_PATH}`
    );
  } catch (err) {
    const existing = await readExistingSnapshot();
    if (existing?.datasets?.length) {
      console.warn(
        `CKAN shelf refresh failed (${err instanceof Error ? err.message : err}). Using committed snapshot with ${existing.datasets.length} datasets.`
      );
      return;
    }
    throw err;
  }
}

await main();
