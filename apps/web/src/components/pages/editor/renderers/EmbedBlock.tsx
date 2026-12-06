'use client'

/**
 * Inactive-rendering of an embed block in the live preview (BLK-053.2, BLK-267).
 *
 * An allowlisted address draws as a sandboxed frame: the minimum `sandbox` tokens for its
 * provider, no referrer, lazy loading, and no top navigation. An address whose host is not on the
 * list never becomes a frame: it draws as a plain link card with the address (BLK-053 acceptance).
 * A block with no address yet shows a field to paste one; the field writes the carrier back
 * through `setSource`, as an embed when the host is allowed and as a bookmark when it is not.
 *
 * Two states sit around the frame (BLK-267 rules 2 and 4). A frame whose box is still far below
 * the viewport is not created at all: the block holds its own space and the frame mounts once the
 * box comes within `EMBED_MOUNT_MARGIN_PX`, so a page of embeds does not open a dozen third-party
 * documents at once. A frame that never loads - a provider that refuses framing, a blocked host, a
 * dead player - leaves a blank box with no explanation, because an iframe exposes no error event.
 * So the frame arms a timer: if its load has not fired by `EMBED_FRAME_TIMEOUT_MS`, the block falls
 * back to the link card the bookmark block draws, which names the provider and the address and
 * opens in a new tab. The timer is cleared by the load, so a slow but working frame is unaffected.
 */
import React, { useEffect, useRef, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { embedAspectCss, embedOrBookmarkMarkdown } from '@learning-hub/core/blocks/embeds'
import { useStoredSetting } from '@/lib/settings-store'
import type { BlockRenderProps } from '../contract'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../pages-lane-catalogs'

/** How far outside the viewport a frame's box may be and still mount (BLK-267 rule 2). */
export const EMBED_MOUNT_MARGIN_PX = 200

/**
 * How long a mounted frame may stay silent before the block stops waiting for it (BLK-267 rule 4).
 * Long enough for a slow provider on a slow connection, short enough that a refused frame does not
 * sit as an empty box while the reader wonders what is missing.
 */
export const EMBED_FRAME_TIMEOUT_MS = 8000

export function EmbedBlock({ dir, meta, readOnly, setSource }: BlockRenderProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [draft, setDraft] = useState('')
  const [refused, setRefused] = useState(false)
  // Near the viewport, until a measurement says otherwise. The frame draws on the first paint, so a
  // static render (print, export, a test) and a browser with no IntersectionObserver keep the
  // frame; only a block measured far off screen gives it up.
  const [nearViewport, setNearViewport] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const holder = useRef<HTMLDivElement | null>(null)
  const frameSrc = meta.kind === 'embed' && meta.target !== null ? meta.target.src : ''

  useEffect(() => {
    setLoaded(false)
    setFailed(false)
    setNearViewport(true)
  }, [frameSrc])

  useEffect(() => {
    if (frameSrc === '') return
    const box = holder.current
    if (!box || typeof IntersectionObserver === 'undefined') return
    const viewportHeight = window.innerHeight || 0
    const rect = box.getBoundingClientRect()
    const reach = EMBED_MOUNT_MARGIN_PX
    if (rect.top <= viewportHeight + reach && rect.bottom >= -reach) return
    setNearViewport(false)
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          setNearViewport(true)
          observer.disconnect()
        }
      },
      { rootMargin: `${EMBED_MOUNT_MARGIN_PX}px 0px` },
    )
    observer.observe(box)
    return () => observer.disconnect()
  }, [frameSrc])

  useEffect(() => {
    if (frameSrc === '' || !nearViewport || loaded) return
    const timer = window.setTimeout(() => setFailed(true), EMBED_FRAME_TIMEOUT_MS)
    return () => window.clearTimeout(timer)
  }, [frameSrc, nearViewport, loaded])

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
      <a
        href={meta.url}
        target="_blank"
        rel="noopener noreferrer nofollow"
        dir={dir}
        onMouseDown={(e) => e.stopPropagation()}
        className="block rounded-xl border border-neutral-300 px-3 py-2 no-underline dark:border-(--hub-border)"
      >
        <span className="flex items-center gap-1.5 text-sm font-semibold">
          <span className="min-w-0 flex-1 truncate">{t('editor.render.embed.plainTitle')}</span>
          <ExternalLink aria-hidden className="size-4 shrink-0 rtl:-scale-x-100" />
        </span>
        <span className="block text-xs text-secondary">{t('editor.render.embed.plain')}</span>
        <bdi dir="ltr" className="block truncate text-xs text-secondary">
          {meta.url}
        </bdi>
      </a>
    )
  }

  const boxStyle =
    meta.height !== null
      ? { height: meta.height, width: '100%' }
      : { aspectRatio: embedAspectCss(target.aspect), width: '100%' }

  return (
    <figure ref={holder} dir={dir} className="m-0" onMouseDown={(e) => e.stopPropagation()}>
      {failed ? (
        <a
          href={target.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          aria-label={t('editor.render.bookmark.open', { title: target.provider })}
          className="block rounded-xl border border-neutral-300 px-3 py-2 no-underline dark:border-(--hub-border)"
        >
          <span className="flex items-center gap-1.5 text-sm font-semibold">
            <span className="min-w-0 flex-1 truncate">{target.provider}</span>
            <ExternalLink aria-hidden className="size-4 shrink-0 rtl:-scale-x-100" />
          </span>
          <span className="mt-0.5 block text-xs text-secondary">
            {t('editor.render.bookmark.plain')}
          </span>
          <bdi dir="ltr" className="mt-1 block truncate text-xs text-secondary">
            {target.url}
          </bdi>
        </a>
      ) : nearViewport ? (
        <iframe
          src={target.src}
          title={t('editor.render.embed.frame', { provider: target.provider })}
          sandbox={target.sandbox}
          referrerPolicy="no-referrer"
          loading="lazy"
          allowFullScreen
          style={boxStyle}
          className="block rounded-xl border border-neutral-300 dark:border-(--hub-border)"
          onLoad={() => setLoaded(true)}
        />
      ) : (
        // Same box, no frame: the page keeps its layout and the frame waits for the viewport.
        <div
          aria-hidden
          data-embed-placeholder="true"
          style={boxStyle}
          className="block rounded-xl border border-dashed border-neutral-300 bg-neutral-100 dark:border-(--hub-border) dark:bg-(--hub-panel)"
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
