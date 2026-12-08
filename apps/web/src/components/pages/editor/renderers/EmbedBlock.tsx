'use client'

/**
 * Inactive-rendering of an embed block in the live preview (BLK-053.2, BLK-267).
 *
 * An allowlisted address draws as a sandboxed frame: the minimum `sandbox` tokens for its
 * provider, no referrer, lazy loading, and no top navigation. An address whose host is not on the
 * list never becomes a frame: it draws as a plain link card with the address (BLK-053 acceptance).
 * A block with no address yet shows a field to paste one; the field writes the carrier back
 * through `setSource`, as an embed when the host is allowed and as a bookmark when it is not.
 */
import React, { useEffect, useRef, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { embedAspectCss, embedOrBookmarkMarkdown } from '@learning-hub/core/blocks/embeds'
import { useStoredSetting } from '@/lib/settings-store'
import type { BlockRenderProps } from '../contract'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../pages-lane-catalogs'

/**
 * How close the reader has to get before the frame mounts. One screen of margin: the frame is in the
 * DOM before the reader can see its box, so the placeholder is almost never on screen.
 */
const EMBED_MOUNT_MARGIN = '200px'

/**
 * How long a mounted frame may take before it is treated as failed (BLK-267 rule 4). An iframe
 * reports `error` for a refused document and nothing at all for a host that never answers, so a
 * watchdog is the only signal available for the second case. Eight seconds is longer than any of the
 * allowlisted players takes to paint and short enough that a dead embed is not a hole in the page.
 */
const EMBED_LOAD_TIMEOUT_MS = 8_000

/** The link card an embed falls back to: an address that is not allowed, or a frame that failed. */
function EmbedLinkCard({
  dir,
  url,
  title,
  body,
}: {
  dir: 'ltr' | 'rtl'
  url: string
  title: string
  body: string
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      dir={dir}
      onMouseDown={(e) => e.stopPropagation()}
      className="block rounded-xl border border-neutral-300 px-3 py-2 no-underline dark:border-(--hub-border)"
    >
      <span className="flex items-center gap-1.5 text-sm font-semibold">
        <span className="min-w-0 flex-1 truncate">{title}</span>
        <ExternalLink aria-hidden className="size-4 shrink-0 rtl:-scale-x-100" />
      </span>
      <span className="block text-xs text-secondary">{body}</span>
      <bdi dir="ltr" className="block truncate text-xs text-secondary">
        {url}
      </bdi>
    </a>
  )
}

export function EmbedBlock({ dir, meta, readOnly, setSource }: BlockRenderProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [draft, setDraft] = useState('')
  const [refused, setRefused] = useState(false)
  /** The frame mounts only once its box is near the viewport (BLK-267 rule 2). */
  const [mounted, setMounted] = useState(false)
  const [loaded, setLoaded] = useState(false)
  /** A frame that refused or never answered draws the link card instead (BLK-267 rule 4). */
  const [failed, setFailed] = useState(false)
  const frameBox = useRef<HTMLElement>(null)
  const frameRef = useRef<HTMLIFrameElement | null>(null)

  useEffect(() => {
    if (mounted) return
    const element = frameBox.current
    if (!element) return
    // A box with no observer - a server render, an old browser, a test that draws one block - mounts
    // the frame at once. Lazy mounting is a saving, never a requirement for the frame to appear.
    if (typeof IntersectionObserver === 'undefined') {
      setMounted(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setMounted(true)
      },
      { rootMargin: EMBED_MOUNT_MARGIN },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [mounted])

  useEffect(() => {
    if (!mounted || failed) return
    const frame = frameRef.current
    if (!frame) return
    // A refused document fires `error` on the element and does not bubble, so it is listened for
    // here rather than through React's synthetic handler.
    const onError = () => setFailed(true)
    frame.addEventListener('error', onError)
    return () => frame.removeEventListener('error', onError)
  }, [mounted, failed])

  useEffect(() => {
    if (!mounted || loaded || failed) return
    const timer = window.setTimeout(() => setFailed(true), EMBED_LOAD_TIMEOUT_MS)
    return () => window.clearTimeout(timer)
  }, [mounted, loaded, failed])

  if (meta.kind !== 'embed') return null

  if (meta.url === '') {
    if (readOnly) {
      return <p className="text-sm text-secondary">{t('editor.render.embed.empty')}</p>
    }
    return (
      <form
        dir={dir}
        className="flex flex-wrap items-center gap-2"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          const next = embedOrBookmarkMarkdown(draft)
          if (next === null) {
            setRefused(true)
            return
          }
          setRefused(false)
          setSource?.(next)
        }}
      >
        <input
          dir="ltr"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label={t('editor.render.embed.field')}
          aria-invalid={refused}
          placeholder="https://"
          className="min-w-0 flex-1 rounded-lg border border-neutral-300 px-2 py-1 text-sm dark:border-(--hub-border)"
        />
        <button type="submit" className="rounded-lg border border-neutral-300 px-3 py-1 text-sm">
          {t('editor.render.embed.submit')}
        </button>
        {refused && (
          <span role="alert" className="w-full text-xs text-danger-text">
            {t('editor.render.embed.invalid')}
          </span>
        )}
      </form>
    )
  }

  const target = meta.target
  if (!target) {
    return (
      <EmbedLinkCard
        dir={dir}
        url={meta.url}
        title={t('editor.render.embed.plainTitle')}
        body={t('editor.render.embed.plain')}
      />
    )
  }

  if (failed) {
    return (
      <EmbedLinkCard
        dir={dir}
        url={target.url}
        title={t('editor.render.embed.plainTitle')}
        body={t('editor.render.embed.failed')}
      />
    )
  }
  const boxStyle =
    meta.height !== null
      ? { height: meta.height, width: '100%' }
      : { aspectRatio: embedAspectCss(target.aspect), width: '100%' }

  return (
    <figure
      ref={frameBox as React.RefObject<HTMLElement>}
      dir={dir}
      className="m-0"
      onMouseDown={(e) => e.stopPropagation()}
    >
      {mounted ? (
        <iframe
          src={target.src}
          title={t('editor.render.embed.frame', { provider: target.provider })}
          sandbox={target.sandbox}
          referrerPolicy="no-referrer"
          loading="lazy"
          allowFullScreen
          style={boxStyle}
          className="block rounded-xl border border-neutral-300 dark:border-(--hub-border)"
          ref={frameRef}
          onLoad={() => setLoaded(true)}
        />
      ) : (
        <div
          data-embed-placeholder=""
          aria-hidden
          style={boxStyle}
          className="rounded-xl border border-dashed border-neutral-300 dark:border-(--hub-border)"
        />
      )}
      <figcaption className="mt-1 text-xs text-secondary">
        <a href={target.url} target="_blank" rel="noopener noreferrer nofollow">
          {t('editor.render.embed.open', { provider: target.provider })}
        </a>
      </figcaption>
    </figure>
  )
}

export default EmbedBlock
