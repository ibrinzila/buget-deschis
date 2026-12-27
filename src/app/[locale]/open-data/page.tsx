import { getTranslations } from 'next-intl/server';
import CatalogueClient from '@/components/open-data/CatalogueClient';
import { getOpenDataCatalogue } from '@/lib/open-data';

export default async function OpenDataPage({
  params,
}: {
  params: { locale: string };
}) {
  const t = await getTranslations({ locale: params.locale, namespace: 'openData' });
  const catalogue = getOpenDataCatalogue();

  return (
    <div style={{ background: 'var(--paper)' }}>
      <section style={{ borderBottom: '1px solid var(--ink)', padding: '40px 0 32px' }}>
        <div className="wrap">
          <div
            className="mono"
            style={{
              fontSize: '11px',
              color: 'var(--ink-3)',
              marginBottom: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.14em',
            }}
          >
            {t('kicker')}
          </div>
          <h1
            className="serif"
            style={{
              fontSize: 'var(--fs-d2)',
              lineHeight: 0.95,
              fontWeight: 400,
              letterSpacing: '-0.03em',
              margin: '0 0 16px',
            }}
          >
            {t('titlePre')} <em style={{ color: 'var(--forest)' }}>{t('titleEm')}</em> {t('titlePost')}
          </h1>
          <p style={{ fontSize: '17px', lineHeight: 1.55, color: 'var(--ink-2)', margin: 0, maxWidth: '720px' }}>
            {t('subtitle', {
              datasets: catalogue.shelf.datasetCount,
              resources: catalogue.shelf.resourceCount,
            })}
          </p>
        </div>
      </section>

      <section style={{ borderBottom: '1px solid var(--ink)', background: 'var(--paper-2)' }}>
        <div
          className="wrap bd-stats-row"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0 }}
        >
          {[
            { l: t('stats.datasets'), v: String(catalogue.shelf.datasetCount), sub: t('stats.datasetsSub') },
            { l: t('stats.resources'), v: String(catalogue.shelf.resourceCount), sub: t('stats.resourcesSub') },
            { l: t('stats.desk'), v: catalogue.shelf.primaryDesk, sub: t('stats.deskSub') },
            {
              l: t('stats.registry'),
              v: String(catalogue.registry.totalSources),
              sub: t('stats.registrySub'),
            },
          ].map((s, i) => (
            <div
              key={s.l}
              style={{ padding: '24px 20px', borderRight: i < 3 ? '1px solid var(--ink)' : 'none' }}
            >
              <div className="eyebrow" style={{ marginBottom: '8px' }}>
                {s.l}
              </div>
              <div
                className="serif"
                style={{ fontSize: '24px', lineHeight: 1, fontWeight: 500, letterSpacing: '-0.02em' }}
              >
                {s.v}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--ink-3)', marginTop: '4px' }}>{s.sub}</div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ padding: '40px 0 64px' }}>
        <div className="wrap">
          <CatalogueClient datasets={catalogue.datasets} />
          <p
            className="mono"
            style={{ fontSize: '11px', color: 'var(--ink-3)', marginTop: '24px', lineHeight: 1.6 }}
          >
            {t('provenance', {
              shelf: catalogue.shelf.hfUrl,
              registry: catalogue.registry.hfUrl,
              generated: catalogue.generatedAt.slice(0, 10),
            })}
          </p>
        </div>
      </section>
    </div>
  );
}
