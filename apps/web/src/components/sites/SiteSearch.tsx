'use client'

/**
 * The visitor's search box and results (spec 14.11 NAV-002). It states its scope, marks the words
 * that matched instead of re-running the match in the browser, offers the menu when nothing
 * matches, and shows the stated minimum instead of an empty list when the query is too short.
 */
import React, { useState } from 'react'
import type { Translator } from '@learning-hub/core/i18n/index'
import { MotionSurface } from '@/motion/MotionSurface'
import { Button, Callout, TextField } from '@/ui'
import { sitesApi, type SiteSearchHitView } from '@/lib/sites-api'
import { SiteMenuLinks, type MenuItemView } from './SiteMenuLinks'
import './sites-lane-catalogs'

/** One snippet split at the matched ranges, so the marks come from the server's offsets. */
export function snippetParts(
  snippet: SiteSearchHitView['snippet'],
): { text: string; hit: boolean }[] {
  const parts: { text: string; hit: boolean }[] = []
  let at = 0
  for (const range of snippet.highlights) {
    if (range.start > at) parts.push({ text: snippet.text.slice(at, range.start), hit: false })
    parts.push({ text: snippet.text.slice(range.start, range.end), hit: true })
    at = range.end
  }
  if (at < snippet.text.length) parts.push({ text: snippet.text.slice(at), hit: false })
  return parts
}

export function SiteSearch({
  t,
  publicId,
  menu,
}: {
  t: Translator['t']
  publicId: string
  menu: MenuItemView[]
}) {
  const [query, setQuery] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle')
  const [results, setResults] = useState<SiteSearchHitView[]>([])
  const [refusal, setRefusal] = useState<string | null>(null)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    setRefusal(null)
    setState('busy')
    sitesApi.publicSearch(publicId, query).then(
      (r) => {
        setResults(r.results)
        setState('done')
      },
      (error: { code?: string }) => {
        if (error?.code === 'query_short') {
          setRefusal(t('l7.search.short'))
          setState('idle')
          return
        }
        setState('failed')
      },
    )
  }

  return (
    <MotionSurface id="sites.publicSearch" className="space-y-2">
      <form className="flex flex-wrap items-end gap-2" onSubmit={submit} role="search">
        <TextField
          label={t('l7.search.label')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button type="submit" variant="ghost">
          {t('l7.search.submit')}
        </Button>
      </form>
      {refusal && <Callout tone="warning">{refusal}</Callout>}
      {state === 'failed' && <Callout tone="warning">{t('l7.search.failed')}</Callout>}
      {state === 'done' && (
        <div className="space-y-2">
          <p className="text-xs text-tertiary">{t('l7.search.scope')}</p>
          {results.length === 0 ? (
            <div className="space-y-1">
              <p className="text-sm">{t('l7.search.none')}</p>
              <SiteMenuLinks publicId={publicId} items={menu} />
            </div>
          ) : (
            <ul className="space-y-2">
              {results.map((hit) => (
                <li key={hit.slug} className="rounded border p-2">
                  <a
                    className="text-sm font-medium hover:underline"
                    href={`/s/${publicId}/${hit.slug}`}
                  >
                    {hit.title}
                  </a>
                  <p className="text-xs text-secondary">
                    {snippetParts(hit.snippet).map((part, i) =>
                      part.hit ? (
                        <mark key={i}>{part.text}</mark>
                      ) : (
                        <span key={i}>{part.text}</span>
                      ),
                    )}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </MotionSurface>
  )
}
