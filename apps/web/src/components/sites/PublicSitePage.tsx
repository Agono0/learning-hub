'use client'

/**
 * /s/:publicId/:slug — one page of a published site, as a visitor sees it (spec 14.4 SIT-001,
 * SIT-002, SIT-008, SIT-009). Public: the address is the capability. The footer states the access
 * mode, because a visitor should never have to guess whether an interaction was saved.
 *
 * The page also prints and saves. Printing drops the navigation, the banner and the controls and
 * adds the site title and the canonical URL; saving keeps a dated copy in this browser, which is
 * why a saved copy still opens after the site is unpublished.
 */
import React, { useEffect, useRef, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { useParams } from 'next/navigation'
import { type Translator } from '@learning-hub/core/i18n/index'
import { filterUrl } from '@learning-hub/core/sites'
import { Button, Callout, Skeleton, TextField } from '@/ui'
import { Markdown } from '@/ui/Markdown'
import {
  sitesApi,
  type PublicMissView,
  type PublicSiteTable,
  type PublicSiteView,
} from '@/lib/sites-api'
import { SiteNotFound } from './SiteNotFound'
import { SiteSearch } from './SiteSearch'
import { readSnapshot, saveSnapshot, type SiteSnapshot } from '@/lib/site-snapshots'
import { MotionSurface } from '@/motion'
import '../../../app/s/[publicId]/print.css'
import { useAppTranslator } from '@/lib/use-app-translator'
import './sites-lane-catalogs'

export function PublicSitePage() {
  const params = useParams<{ publicId: string; path?: string[] }>()
  const publicId = String(params?.publicId ?? '')
  const slug = Array.isArray(params?.path) ? params.path.join('/') : undefined
  const { t, dir } = useAppTranslator()
  const [data, setData] = useState<(PublicSiteView & { search?: { enabled: boolean } }) | null>(
    null,
  )
  const [miss, setMiss] = useState<PublicMissView | null>(null)
  const [missing, setMissing] = useState(false)
  const [saved, setSaved] = useState<SiteSnapshot | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const article = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!publicId) return
    // A saved copy is read first, so a page that is gone still shows what the reader kept.
    setSaved(readSnapshot(publicId, slug ?? null))
    sitesApi.publicPageOrMiss(publicId, slug).then(
      (result) => {
        if ('page' in result) setData(result.page)
        else if ('miss' in result) setMiss(result.miss)
        else setMissing(true)
      },
      () => setMissing(true),
    )
  }, [publicId, slug])

  if (miss && !saved)
    return (
      <div className="mx-auto max-w-3xl p-6">
        <SiteNotFound t={t} publicId={publicId} text={miss.text} menu={miss.menu} />
      </div>
    )
  if (missing && !saved)
    return (
      <div className="mx-auto max-w-3xl p-6">
        <Callout tone="danger">{t('l7.sites.not.found')}</Callout>
      </div>
    )
  if (!data && !saved)
    return (
      <>
        {/* With scripts off this first render is all a visitor ever sees, so it
            points at the server-rendered page that needs none (NJS-002). */}
        <noscript>
          <p className="m-6">
            <a href={`/api/s/${publicId}/plain${slug ? `?path=${encodeURIComponent(slug)}` : ''}`}>
              {t('l7.noscript.link')}
            </a>
          </p>
        </noscript>
        <Skeleton className="m-6 h-64" />
      </>
    )

  // A page that no longer loads renders its saved copy, marked as a snapshot with its date.
  if (!data && saved)
    return (
      <div className="site-page mx-auto max-w-3xl space-y-6 p-6">
        <p className="site-saved-badge rounded border border-subtle p-3 text-xs text-tertiary">
          {t('l7.sites.snapshot.badge')} —{' '}
          {formatMoment(new Date(saved.savedAt), currentAppLocale(), 'date') ?? ''}.{' '}
          {t('l7.sites.snapshot.note')}
        </p>
        <article className="space-y-3" dangerouslySetInnerHTML={{ __html: saved.html }} />
      </div>
    )

  const site = data!.site
  const banner =
    site.mode === 'play'
      ? t('l7.sites.mode.play.banner')
      : site.mode === 'view'
        ? t('l7.sites.mode.view.banner')
        : t('l7.sites.mode.edit.banner')
  const canonical =
    typeof window === 'undefined'
      ? `/s/${site.publicId}${slug ? `/${slug}` : ''}`
      : `${window.location.origin}/s/${site.publicId}${slug ? `/${slug}` : ''}`

  const onSave = () => {
    const html = article.current?.innerHTML ?? ''
    const stored = saveSnapshot({
      publicId: site.publicId,
      slug: slug ?? null,
      siteTitle: site.title,
      pageTitle: site.page.title,
      html,
      savedAt: new Date().toISOString(),
      language: site.language === 'ar' ? 'ar' : 'en',
    })
    setSaveFailed(stored === null)
    setSaved(stored)
  }

  return (
    <div
      dir={site.language === 'ar' ? 'rtl' : dir}
      className="site-page mx-auto max-w-3xl space-y-6 p-6"
    >
      <div className="site-print-only hidden">
        {site.title}
        <br />
        {canonical}
      </div>
      <nav aria-label={site.title} className="site-nav flex flex-wrap gap-3 text-sm">
        {site.nav.map((item) => (
          <a
            key={item.pageId}
            className="text-secondary hover:underline"
            href={`/s/${site.publicId}/${item.slug}`}
          >
            {item.title}
          </a>
        ))}
      </nav>
      {/* The switcher offers only what this page really has (spec 14.121): a
          language with a counterpart leads to it, and one without is shown as
          not available instead of sending the visitor somewhere else. */}
      {site.languages.length > 1 && (
        <div
          aria-label={t('l7.sites.lang.switcher')}
          className="site-langs flex flex-wrap items-center gap-2 text-sm"
        >
          {site.languages.map((option) =>
            option.state === 'current' ? (
              <span
                key={option.language}
                aria-current="true"
                className="rounded border border-subtle px-2 py-1 font-medium"
              >
                {option.name}
              </span>
            ) : option.state === 'available' && option.slug ? (
              <a
                key={option.language}
                className="rounded px-2 py-1 text-secondary hover:underline"
                href={`/s/${site.publicId}/${option.slug}`}
                lang={option.language}
              >
                {option.name}
              </a>
            ) : (
              <span
                key={option.language}
                className="rounded px-2 py-1 text-tertiary"
                lang={option.language}
              >
                {option.name} ({t('l7.sites.lang.unavailable')})
              </span>
            ),
          )}
        </div>
      )}
      {site.languageFallback && (
        <Callout tone="warning">
          {t('l7.sites.lang.fallback', {
            language: site.languages.find((option) => option.state === 'current')?.name ?? '',
          })}
        </Callout>
      )}
      {data!.search?.enabled && (
        <SiteSearch
          t={t}
          publicId={site.publicId}
          menu={site.nav.map((item) => ({
            id: item.pageId,
            kind: 'page' as const,
            label: item.title,
            href: item.slug,
            hidden: false,
            children: [],
          }))}
        />
      )}
      <div className="site-actions flex flex-wrap gap-2">
        <Button variant="ghost" onClick={() => window.print()}>
          {t('l7.sites.print')}
        </Button>
        <Button variant="ghost" onClick={onSave}>
          {t('l7.sites.save')}
        </Button>
      </div>
      {saved && (
        <p className="site-saved-badge text-xs text-tertiary">
          {t('l7.sites.saved')} —{' '}
          {formatMoment(new Date(saved.savedAt), currentAppLocale(), 'date') ?? ''}.{' '}
          {t('l7.sites.snapshot.note')}
        </p>
      )}
      {saveFailed && <Callout tone="warning">{t('l7.sites.save.failed')}</Callout>}
      <article ref={article} className="space-y-3">
        <h1 dir="auto" className="text-2xl font-semibold">
          {site.page.title}
        </h1>
        {site.wiki && (
          <p className="text-xs text-tertiary">
            {site.page.review.state === 'verified'
              ? t('l7.sites.verified.at')
              : site.page.review.state === 'needs_review'
                ? t('l7.sites.needs.review')
                : site.page.review.state === 'stale'
                  ? t('l7.sites.stale')
                  : t('l7.sites.unverified')}
          </p>
        )}
        <Markdown>{site.page.markdown}</Markdown>
        {site.database && (
          <PublicDatabaseTable
            t={t}
            publicId={site.publicId}
            mode={site.mode}
            database={site.database}
          />
        )}
      </article>
      <footer className="site-banner border-t border-subtle pt-3 text-xs text-tertiary">
        {banner}
      </footer>
      <p className="site-banner text-xs text-tertiary">{t('l7.sites.print.note')}</p>
    </div>
  )
}

/**
 * SIT-003: the published database renders as a plain table of the ticked columns. Search works
 * when the mode allows reading everything ('play' and 'edit'); 'view' mode hides the box. The
 * "show more" button walks the capped pagination the server offers, so a reader can never pull
 * the full table in one request.
 */
/** The address parameter that carries a visitor's table filter. */
const TABLE_FILTER_PARAM = 'q'

function PublicDatabaseTable({
  t,
  publicId,
  mode,
  database,
}: {
  t: Translator['t']
  publicId: string
  mode: 'view' | 'play' | 'edit'
  database: { databaseId: string; table: PublicSiteTable }
}) {
  const [table, setTable] = useState<PublicSiteTable>(database.table)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const loadPage = (offset: number, term: string) => {
    setLoading(true)
    sitesApi.publicDatabase(publicId, database.databaseId, { offset, search: term }).then(
      (page) => {
        setTable((current) =>
          offset === 0 ? page : { ...page, rows: [...current.rows, ...page.rows] },
        )
        setLoading(false)
      },
      () => setLoading(false),
    )
  }
  // SIT-002 rule 8: the visitor's filter lives in the address, so a shared link shows the same
  // rows. A view-mode site has no filter to restore.
  useEffect(() => {
    if (mode === 'view') return
    const fromUrl = new URL(window.location.href).searchParams.get(TABLE_FILTER_PARAM) ?? ''
    if (fromUrl === '') return
    setSearch(fromUrl)
    loadPage(0, fromUrl)
    // Restore once on mount: the filter is read from the address, not tracked after.
  }, [])
  return (
    <MotionSurface id="sites.public-table" as="section" className="space-y-2">
      {mode !== 'view' && (
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            window.history.replaceState(
              null,
              '',
              filterUrl(`${window.location.pathname}${window.location.search}`, {
                [TABLE_FILTER_PARAM]: search.trim(),
              }),
            )
            loadPage(0, search)
          }}
        >
          <TextField
            label={t('l7.sites.table.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button type="submit" disabled={loading}>
            {t('l7.sites.table.search')}
          </Button>
        </form>
      )}
      {table.rows.length === 0 ? (
        <p className="text-xs text-secondary">{t('l7.sites.table.empty')}</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr>
              {table.columns.map((column) => (
                <th key={column.id} className="py-1 pe-2 text-start font-medium">
                  {column.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className="border-t border-subtle py-1 pe-2 align-top">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {table.capped && (
        <p className="text-xs text-tertiary">
          {t('l7.sites.table.limit', { maxRows: table.maxRows ?? 0 })}
        </p>
      )}
      {table.nextOffset !== null && (
        <Button
          variant="ghost"
          disabled={loading}
          onClick={() => loadPage(table.nextOffset as number, search)}
        >
          {t('l7.sites.table.more')}
        </Button>
      )}
    </MotionSurface>
  )
}
