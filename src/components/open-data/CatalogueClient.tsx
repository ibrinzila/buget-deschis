'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { OpenDataDataset, OpenDataTopic } from '@/lib/open-data';

type TopicFilter = 'all' | OpenDataTopic;

function formatDate(value: string | null) {
  return value ?? '—';
}

export default function CatalogueClient({ datasets }: { datasets: OpenDataDataset[] }) {
  const t = useTranslations('openData');
  const [q, setQ] = useState('');
  const [topic, setTopic] = useState<TopicFilter>('all');
  const [institution, setInstitution] = useState('all');
  const [format, setFormat] = useState('all');
  const [openId, setOpenId] = useState<string | null>(null);

  const institutions = useMemo(() => {
    return Array.from(
      new Set(datasets.map((d) => d.institution).filter(Boolean) as string[])
    ).sort((a, b) => a.localeCompare(b, 'ro'));
  }, [datasets]);

  const formats = useMemo(() => {
    return Array.from(new Set(datasets.flatMap((d) => d.formats))).sort();
  }, [datasets]);

  const results = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return datasets.filter((d) => {
      const hay = [
        d.title,
        d.institution,
        d.name,
        d.notes,
        d.tags.join(' '),
        d.registrySourceIds.join(' '),
        d.formats.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      const matchesQuery = !qq || hay.includes(qq);
      const matchesTopic =
        topic === 'all' ||
        d.topic === topic ||
        (d.topic === 'budget_procurement' && (topic === 'budget' || topic === 'procurement'));
      const matchesInstitution = institution === 'all' || d.institution === institution;
      const matchesFormat = format === 'all' || d.formats.includes(format);
      return matchesQuery && matchesTopic && matchesInstitution && matchesFormat;
    });
  }, [datasets, q, topic, institution, format]);

  function resetFilters() {
    setQ('');
    setTopic('all');
    setInstitution('all');
    setFormat('all');
  }

  return (
    <div>
      <div
        className="bd-filters"
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr auto auto auto auto',
          gap: '12px',
          marginBottom: '24px',
        }}
      >
        <div style={{ position: 'relative' }}>
          <span
            style={{
              position: 'absolute',
              left: '14px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--ink-3)',
            }}
          >
            ⌕
          </span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('search.placeholder')}
            aria-label={t('search.placeholder')}
            style={{
              width: '100%',
              padding: '14px 16px 14px 40px',
              border: '1px solid var(--ink)',
              background: 'var(--paper)',
              fontFamily: 'var(--sans)',
              fontSize: '14px',
            }}
          />
        </div>
        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value as TopicFilter)}
          aria-label={t('search.allTopics')}
          style={{
            padding: '12px 14px',
            border: '1px solid var(--ink)',
            background: 'var(--paper)',
            fontSize: '13px',
          }}
        >
          <option value="all">{t('search.allTopics')}</option>
          <option value="budget">{t('topic.budget')}</option>
          <option value="procurement">{t('topic.procurement')}</option>
        </select>
        <select
          value={institution}
          onChange={(e) => setInstitution(e.target.value)}
          aria-label={t('search.allInstitutions')}
          style={{
            padding: '12px 14px',
            border: '1px solid var(--ink)',
            background: 'var(--paper)',
            fontSize: '13px',
            maxWidth: '260px',
          }}
        >
          <option value="all">{t('search.allInstitutions')}</option>
          {institutions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <select
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          aria-label={t('search.allFormats')}
          style={{
            padding: '12px 14px',
            border: '1px solid var(--ink)',
            background: 'var(--paper)',
            fontSize: '13px',
          }}
        >
          <option value="all">{t('search.allFormats')}</option>
          {formats.map((fmt) => (
            <option key={fmt} value={fmt}>
              {fmt}
            </option>
          ))}
        </select>
        <button className="btn" type="button" onClick={resetFilters}>
          {t('search.reset')}
        </button>
      </div>

      <div className="mono" style={{ fontSize: '11px', color: 'var(--ink-3)', marginBottom: '12px' }}>
        {t('search.count', { shown: results.length, total: datasets.length })}
      </div>

      {results.length === 0 ? (
        <div style={{ fontSize: '14px', color: 'var(--ink-3)', fontStyle: 'italic', padding: '24px 0' }}>
          {t('search.empty')}
        </div>
      ) : (
        <div style={{ border: '1px solid var(--ink)', background: 'var(--paper)' }}>
          {results.map((dataset, i) => {
            const expanded = openId === dataset.id;
            return (
              <article
                key={dataset.id}
                style={{
                  borderBottom: i < results.length - 1 ? '1px solid var(--rule)' : 'none',
                  padding: '20px 22px',
                }}
              >
                <div
                  className="bd-catalogue-row"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 160px 140px',
                    gap: '16px',
                    alignItems: 'start',
                  }}
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => setOpenId(expanded ? null : dataset.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        textAlign: 'left',
                        cursor: 'pointer',
                        color: 'inherit',
                      }}
                    >
                      <h3
                        className="serif"
                        style={{ fontSize: '20px', fontWeight: 500, margin: '0 0 6px', lineHeight: 1.25 }}
                      >
                        {dataset.title}
                      </h3>
                    </button>
                    <div style={{ fontSize: '13px', color: 'var(--ink-2)', marginBottom: '8px' }}>
                      {dataset.institution ?? t('unknownInstitution')}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      <span className="tag">{t(`topic.${dataset.topic}`)}</span>
                      {dataset.formats.map((fmt) => (
                        <span key={fmt} className="tag">
                          {fmt}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="eyebrow" style={{ marginBottom: '4px' }}>
                      {t('fields.updated')}
                    </div>
                    <div className="mono" style={{ fontSize: '12px' }}>
                      {formatDate(dataset.lastUpdated)}
                    </div>
                    <div className="mono" style={{ fontSize: '11px', color: 'var(--ink-3)', marginTop: '8px' }}>
                      {dataset.resourceCount} {t('fields.resources')}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {dataset.officialUrl && (
                      <a
                        href={dataset.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mono"
                        style={{ fontSize: '11px', color: 'var(--forest)' }}
                      >
                        {t('fields.official')} ↗
                      </a>
                    )}
                    <a
                      href={dataset.hfMirrorUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mono"
                      style={{ fontSize: '11px', color: 'var(--forest)' }}
                    >
                      {t('fields.hfMirror')} ↗
                    </a>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setOpenId(expanded ? null : dataset.id)}
                      style={{ justifyContent: 'flex-start', padding: '4px 0' }}
                    >
                      {expanded ? t('fields.hideProvenance') : t('fields.showProvenance')}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div
                    style={{
                      marginTop: '16px',
                      paddingTop: '16px',
                      borderTop: '1px solid var(--rule)',
                      display: 'grid',
                      gap: '12px',
                    }}
                  >
                    {dataset.notes && (
                      <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.55, color: 'var(--ink-2)' }}>
                        {dataset.notes}
                      </p>
                    )}
                    <div className="mono" style={{ fontSize: '11px', color: 'var(--ink-3)' }}>
                      {t('fields.registryIds')}: {dataset.registrySourceIds.join(' · ')}
                    </div>
                    {dataset.resources.length > 0 && (
                      <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                        {dataset.resources.map((resource) => (
                          <li
                            key={resource.id ?? resource.url ?? resource.name}
                            style={{
                              display: 'grid',
                              gridTemplateColumns: '80px 1fr auto',
                              gap: '12px',
                              padding: '8px 0',
                              borderTop: '1px solid var(--rule)',
                              fontSize: '12px',
                            }}
                          >
                            <span className="mono">{resource.format ?? '—'}</span>
                            <span>{resource.name ?? dataset.title}</span>
                            {resource.url ? (
                              <a href={resource.url} target="_blank" rel="noopener noreferrer">
                                {t('fields.download')} ↗
                              </a>
                            ) : (
                              <span>—</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
