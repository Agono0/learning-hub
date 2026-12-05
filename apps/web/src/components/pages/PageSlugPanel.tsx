'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

const FALLBACK: Record<string, string> = {
  'slug.title': 'Address',
  'slug.none': 'This page has no address yet. It still opens by its id.',
  'slug.current': 'Opens at {path}',
  'slug.placeholder': 'address-for-this-page',
  'slug.set': 'Save the address',
  'slug.use-title': 'Use the title',
  'slug.redirects': 'Older addresses that still land here',
  'slug.redirect-row': '{slug} redirects here',
  'slug.saved': 'The address is now {path}.',
  'slug.retired': '{slug} now redirects here.',
  'slug.failed': 'The address could not be saved.',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

export interface SlugRow {
  slug: string
  createdAt: number
  retiredAt: number | null
}

export function pagePath(slug: string | null, pageId: string): string {
  return slug === null ? `/p/${pageId}` : `/p/${slug}`
}

export interface PageSlugViewProps {
  slugs: readonly SlugRow[]
  pageId: string
  draft: string
  onDraftChange: (value: string) => void
  onSave: () => void
  onUseTitle: () => void
  notice: string | null
  t?: Translate
}

/** The page address and the redirects behind it (spec 04 PGS-364 to PGS-366). */
export function PageSlugView({
  slugs,
  pageId,
  draft,
  onDraftChange,
  onSave,
  onUseTitle,
  notice,
  t = t0,
}: PageSlugViewProps) {
  const live = slugs.find((s) => s.retiredAt === null) ?? null
  const retired = slugs.filter((s) => s.retiredAt !== null)
  return (
    <section
      data-testid="page-slug-panel"
      aria-label={t('slug.title')}
      className="mt-4 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('slug.title')}
      </h2>
      <p className="mt-2 text-xs opacity-70">
        {live === null ? t('slug.none') : t('slug.current', { path: pagePath(live.slug, pageId) })}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          placeholder={t('slug.placeholder')}
          aria-label={t('slug.title')}
          className="min-h-11 rounded-xl border border-neutral-200/80 bg-white/80 px-3 text-sm dark:border-neutral-700/70 dark:bg-neutral-900/70"
        />
        <button
          type="button"
          onClick={onSave}
          className="min-h-11 rounded-xl bg-neutral-900 px-3 text-sm text-white dark:bg-white dark:text-neutral-900"
        >
          {t('slug.set')}
        </button>
        <button type="button" onClick={onUseTitle} className="min-h-11 text-sm underline">
          {t('slug.use-title')}
        </button>
      </div>
      {notice === null ? null : (
        <p role="status" className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">
          {notice}
        </p>
      )}
      {retired.length > 0 && (
        <>
          <h3 className="mt-3 text-xs font-medium">{t('slug.redirects')}</h3>
          <ul className="mt-1 space-y-1 text-xs">
            {retired.map((row) => (
              <li key={row.slug}>{t('slug.redirect-row', { slug: row.slug })}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/** The panel as the app mounts it: the stored slugs, and one write when the address changes. */
export function PageSlugPanel({
  workspaceId = '',
  pageId = '',
  t,
}: {
  workspaceId?: string
  pageId?: string
  t?: Translate
}) {
  const translate = t ?? t0
  const [slugs, setSlugs] = useState<SlugRow[]>([])
  const [draft, setDraft] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    if (!workspaceId || !pageId) return
    try {
      const body = await apiGet<{ slugs: SlugRow[] }>(
        `/api/pages/${encodeURIComponent(pageId)}/slug`,
        { workspaceId },
      )
      setSlugs(body.slugs)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [pageId, workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const save = useCallback(
    async (wanted: string | null) => {
      if (!workspaceId || !pageId) return
      try {
        const body = await apiSend<{ slug: string; retired: string | null; slugs: SlugRow[] }>(
          `/api/pages/${encodeURIComponent(pageId)}/slug`,
          'PUT',
          { slug: wanted },
        )
        setSlugs(body.slugs)
        setDraft(body.slug)
        setNotice(
          body.retired === null
            ? translate('slug.saved', { path: pagePath(body.slug, pageId) })
            : translate('slug.retired', { slug: body.retired }),
        )
        setFailed(false)
      } catch {
        setFailed(true)
      }
    },
    [pageId, translate, workspaceId],
  )

  if (failed)
    return (
      <p role="alert" className="mt-4 text-xs text-rose-600 dark:text-rose-400">
        {translate('slug.failed')}
      </p>
    )
  return (
    <PageSlugView
      slugs={slugs}
      pageId={pageId}
      draft={draft}
      onDraftChange={setDraft}
      onSave={() => void save(draft === '' ? null : draft)}
      onUseTitle={() => void save(null)}
      notice={notice}
      t={translate}
    />
  )
}
