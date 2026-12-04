'use client'

/**
 * The web reader for links that arrive from outside the app (DPL-001..006).
 *
 * A notification, an email and a share sheet all point at the same thing through one builder, and
 * until now nothing in the app could say where such a link goes. This panel reads one back: it
 * classifies it (ours, foreign, malformed, or ours but pointing at something gone), shows the target
 * the map resolves it to, and shows the link the app itself would send for that target, which is the
 * round trip that keeps the shape honest. A link carrying an email address, a token or a query string
 * is refused out loud, because a link is forwarded, logged and shared.
 */
import React, { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Callout, Panel, TextField } from '@/ui'
import { buildLink, carriesIdentifiers, parseLink } from '@learning-hub/core/deep-links/index'
import { LINK_MAP_VERSION, routeFor } from '@learning-hub/core/deep-links/map'
import { validateLink } from '@learning-hub/core/deep-links/validate'
import type { Translate } from '@/components/ink/InkPenSettings'

function appBase(): string {
  if (typeof window === 'undefined') return 'http://localhost'
  return window.location.origin
}

export function DeepLinkReader({ t }: { t: Translate }) {
  const router = useRouter()
  const [url, setUrl] = useState('')

  const result = useMemo(() => {
    const trimmed = url.trim()
    if (trimmed === '') return null
    const base = appBase()
    const verdict = validateLink(base, trimmed)
    const target = verdict === 'ok' ? parseLink(base, trimmed) : null
    const route = target === null ? null : routeFor(target.kind, target.id)
    return {
      verdict,
      target,
      route,
      // The link this app would build for the same target, so the reader sees the canonical shape.
      canonical: target === null ? null : buildLink(base, target),
      carriesIdentifiers: carriesIdentifiers(trimmed),
    }
  }, [url])

  return (
    <Panel
      title={t('notifications.link.title')}
      description={t('notifications.link.hint')}
      actions={
        <span className="text-xs text-tertiary">
          {t('notifications.link.version', { version: LINK_MAP_VERSION })}
        </span>
      }
    >
      <TextField
        label={t('notifications.link.title')}
        placeholder={t('notifications.link.placeholder')}
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        inputMode="url"
      />
      {result !== null && (
        <div className="space-y-2 text-sm" role="status" aria-live="polite">
          {result.verdict === 'ok' && result.target !== null && (
            <p className="text-secondary">
              {t('notifications.link.verdict.ok', {
                kind: t(`notifications.link.kind.${result.target.kind}`),
              })}
            </p>
          )}
          {result.verdict === 'foreign' && (
            <p className="text-secondary">{t('notifications.link.verdict.foreign')}</p>
          )}
          {result.verdict === 'malformed' && (
            <p className="text-secondary">{t('notifications.link.verdict.malformed')}</p>
          )}
          {result.verdict === 'unknown_target' && (
            <p className="text-secondary">{t('notifications.link.verdict.unknownTarget')}</p>
          )}
          {result.carriesIdentifiers && (
            <Callout tone="warning">{t('notifications.link.carriesIdentifiers')}</Callout>
          )}
          {result.canonical !== null && (
            <p className="text-xs text-tertiary">
              {t('notifications.link.build')}: <bdi dir="ltr">{result.canonical}</bdi>
            </p>
          )}
          {result.route !== null && (
            <Button variant="secondary" onClick={() => router.push(result.route!)}>
              {t('notifications.link.open')}
            </Button>
          )}
        </div>
      )}
    </Panel>
  )
}
