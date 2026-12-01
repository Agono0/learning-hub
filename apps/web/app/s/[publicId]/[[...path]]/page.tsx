'use client'

/**
 * /s/:publicId/:slug — one page of a published site, as a visitor sees it (spec 14.4 SIT-001,
 * SIT-002, SIT-008). Public: the address is the capability. The footer states the access mode,
 * because a visitor should never have to guess whether an interaction was saved.
 */
import React, { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { Callout, Markdown, Skeleton } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { sitesApi, type PublicSiteView } from '@/lib/sites-api'

export default function PublicSitePage() {
  const params = useParams<{ publicId: string; path?: string[] }>()
  const publicId = String(params?.publicId ?? '')
  const slug = Array.isArray(params?.path) ? params.path.join('/') : undefined
  const { t, dir } = createTranslator(useStoredSetting<string>('language.locale'))
  const [data, setData] = useState<PublicSiteView | null>(null)
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    if (!publicId) return
    sitesApi.publicPage(publicId, slug).then(setData, () => setMissing(true))
  }, [publicId, slug])

  if (missing)
    return (
      <main className="mx-auto max-w-3xl p-6">
        <Callout tone="danger">{t('l7.sites.not.found')}</Callout>
      </main>
    )
  if (!data) return <Skeleton className="m-6 h-64" />

  const { site } = data
  const banner =
    site.mode === 'play'
      ? t('l7.sites.mode.play.banner')
      : site.mode === 'view'
        ? t('l7.sites.mode.view.banner')
        : t('l7.sites.mode.edit.banner')

  return (
    <div dir={site.language === 'ar' ? 'rtl' : dir} className="mx-auto max-w-3xl space-y-6 p-6">
      <nav aria-label={site.title} className="flex flex-wrap gap-3 text-sm">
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
      <article className="space-y-3">
        <h1 className="text-2xl font-semibold">{site.page.title}</h1>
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
      </article>
      <footer className="border-t border-subtle pt-3 text-xs text-tertiary">{banner}</footer>
    </div>
  )
}
