'use client'
import React, { useEffect, useState } from 'react'
import { apiGet } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'

const FALLBACK: Record<string, string> = {
  's6aj.anchors.title': 'Heading links',
  's6aj.anchors.empty': 'This page has no headings yet.',
  's6aj.anchors.failed': 'The heading links could not be read.',
  's6aj.anchors.copied': 'Copied',
  'anchor.copyLink': 'Copy link to heading',
  'anchor.refused': 'This note has reached its anchor limit.',
}
const t0: Translate = (key) => FALLBACK[key] ?? key

export interface HeadingAnchorView {
  blockId: string
  anchorId: string
  slug: string
  text: string
  level: number
  href: string
}
export interface HeadingAnchorsPayload {
  anchors: HeadingAnchorView[]
  refused: string[]
  limit: number
}

/** The page's heading anchors as they render: one copy button per heading. */
export function HeadingAnchorsView({
  anchors,
  refused,
  onCopy,
  copiedId,
  t = t0,
}: {
  anchors: HeadingAnchorView[]
  refused: number
  onCopy?: (anchor: HeadingAnchorView) => void
  copiedId?: string | null
  t?: Translate
}) {
  return (
    <section
      data-testid="heading-anchors-panel"
      aria-label={t('s6aj.anchors.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('s6aj.anchors.title')}
      </h2>
      {anchors.length === 0 ? (
        <p className="mt-2 text-xs opacity-70">{t('s6aj.anchors.empty')}</p>
      ) : (
        <ul className="mt-2 space-y-1 text-xs">
          {anchors.map((anchor) => (
            <li key={anchor.anchorId} className="flex items-center gap-2">
              <span style={{ marginInlineStart: `${(anchor.level - 1) * 12}px` }}>
                {anchor.text}
              </span>
              <code className="opacity-50">{anchor.anchorId}</code>
              {onCopy && (
                <button
                  type="button"
                  aria-label={t('anchor.copyLink')}
                  className="min-h-9 shrink-0 whitespace-nowrap rounded border border-neutral-300 px-1.5 py-0.5 hover:bg-neutral-100 dark:border-neutral-600 dark:hover:bg-neutral-800"
                  onClick={() => onCopy(anchor)}
                >
                  {copiedId === anchor.anchorId ? t('s6aj.anchors.copied') : t('anchor.copyLink')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {refused > 0 && <p className="mt-2 text-xs text-status-warning-text">{t('anchor.refused')}</p>}
    </section>
  )
}

/** The panel as the app mounts it: one read of the heading anchors route. */
export function HeadingAnchorsPanel({
  workspaceId,
  pageId,
  t = t0,
}: {
  workspaceId: string
  pageId: string
  t?: Translate
}) {
  const [data, setData] = useState<HeadingAnchorsPayload | null>(null)
  const [failed, setFailed] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    setData(null)
    setFailed(false)
    apiGet<HeadingAnchorsPayload>(`/api/pages/${pageId}/heading-anchors`, { workspaceId })
      .then((res) => live && setData(res))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [workspaceId, pageId])
  const copy = (anchor: HeadingAnchorView) => {
    // The link text is the heading text (KNW-680 rule 4); the target is the stable anchor id.
    const link = `[[#${anchor.anchorId}|${anchor.text}]]`
    void navigator.clipboard?.writeText(link).then(() => {
      setCopiedId(anchor.anchorId)
      setTimeout(() => setCopiedId(null), 1500)
    })
  }
  if (failed)
    return (
      <p
        role="alert"
        data-testid="heading-anchors-failed"
        className="mt-4 text-xs text-danger-text"
      >
        {t('s6aj.anchors.failed')}
      </p>
    )
  if (!data) return null
  return (
    <HeadingAnchorsView
      anchors={data.anchors}
      refused={data.refused.length}
      onCopy={copy}
      copiedId={copiedId}
      t={t}
    />
  )
}
