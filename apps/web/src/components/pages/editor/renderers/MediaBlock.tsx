'use client'

/**
 * Inactive-rendering of image, video, audio, PDF and file blocks (BLK-050, BLK-052, BLK-054).
 *
 * Privacy default: an image from another site stays behind a one-time per-host choice. The
 * choice is kept on this device only. Images use the stored alt text; one with none gets a
 * hidden marker so it can be found. Links open in a new tab without the opener.
 */
import React, { useEffect, useRef, useState } from 'react'
import { FileText, Paperclip } from 'lucide-react'
import { allowHost, hostAllowed, mediaCarrierWithSrc } from '@learning-hub/core/blocks/media'
import { formatSize } from '@learning-hub/core/i18n/format-options'
import { AddressForm } from './AddressForm'
import { useStoredSetting } from '@/lib/settings-store'
import {
  PLAYBACK_SAVE_INTERVAL_MS,
  playbackResumePoint,
  rememberPlayback,
} from '@/lib/playback-memory'
import { cx } from '@/ui/cx'
import type { BlockRenderProps } from '../contract'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../pages-lane-catalogs'

const IMAGE_HOSTS_STORAGE_KEY = 'lh.editor.image-hosts'

function readHosts(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(IMAGE_HOSTS_STORAGE_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((h): h is string => typeof h === 'string') : []
  } catch {
    return []
  }
}

const ALIGN: Record<'start' | 'center' | 'end', string> = {
  start: 'me-auto',
  center: 'mx-auto',
  end: 'ms-auto',
}

export function MediaBlock({ dir, meta, source, readOnly, setSource }: BlockRenderProps) {
  const locale = useStoredSetting<string>('language.locale')
  const numerals = useStoredSetting<string>('language.numerals')
  const { t } = useAppTranslator(locale)
  const [hosts, setHosts] = useState<string[] | null>(null)
  useEffect(() => setHosts(readHosts()), [])
  /** When the playing video last wrote its position, so a timeupdate does not write every frame. */
  const lastSaved = useRef(0)
  if (meta.kind !== 'media') return null
  const m = meta
  if (m.src === '') {
    if (readOnly) return <p className="text-sm text-secondary">{t('editor.render.card.empty')}</p>
    return (
      <AddressForm
        dir={dir}
        onSubmit={(raw) => {
          const next = mediaCarrierWithSrc(source, raw)
          if (next === null) return false
          setSource?.(next)
          return true
        }}
      />
    )
  }
  const style: React.CSSProperties =
    m.width === 'full' ? { width: '100%' } : m.width !== null ? { maxWidth: m.width } : {}
  const caption = m.caption !== '' && (
    <figcaption className="mt-1 text-center text-xs text-secondary">{m.caption}</figcaption>
  )
  const stop = (e: React.MouseEvent) => e.stopPropagation()

  if (m.mediaKind === 'image') {
    const allowed = !m.external || (hosts !== null && hostAllowed(hosts, m.host))
    const img = allowed ? (
      // A plain img: the source is user content from any host, so next/image cannot serve it.
      <img
        src={m.src}
        alt={m.alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        data-missing-alt={m.alt === '' ? 'true' : undefined}
        className={cx('block h-auto max-w-full rounded-lg', ALIGN[m.align])}
        style={style}
      />
    ) : (
      <div
        className="rounded-lg border border-dashed border-neutral-300 p-3 text-sm dark:border-(--hub-border)"
        style={style}
      >
        <p>{t('editor.render.media.consent', { host: m.host })}</p>
        <button
          type="button"
          className="mt-2 rounded-md border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
          onMouseDown={stop}
          onClick={(e) => {
            e.stopPropagation()
            const next = allowHost(readHosts(), m.host)
            try {
              window.localStorage.setItem(IMAGE_HOSTS_STORAGE_KEY, JSON.stringify(next))
            } catch {
              // Storage may be blocked; the image still shows for this view.
            }
            setHosts(next)
          }}
        >
          {t('editor.render.media.consentAllow')}
        </button>
      </div>
    )
    return (
      <figure dir={dir} className="my-1">
        {m.href !== null && allowed ? (
          <a href={m.href} target="_blank" rel="noopener noreferrer nofollow" onMouseDown={stop}>
            {img}
          </a>
        ) : (
          img
        )}
        {caption}
      </figure>
    )
  }
  if (m.mediaKind === 'video') {
    const src = m.startAt !== null ? `${m.src}#t=${m.startAt}` : m.src
    return (
      <figure dir={dir} className="my-1">
        <video
          src={src}
          controls
          preload="metadata"
          aria-label={m.caption || t('editor.render.media.video')}
          className="max-w-full rounded-lg"
          style={style}
          onMouseDown={stop}
          // BLK-052.4: the video comes back where this device left it. The block's own start time
          // is the floor, so a remembered position never rewinds past where the block begins.
          onLoadedMetadata={(e) => {
            const el = e.currentTarget
            const at = playbackResumePoint(m.src, Date.now(), m.startAt ?? 0)
            if (at === null || !Number.isFinite(el.duration) || at >= el.duration) return
            el.currentTime = at
          }}
          onTimeUpdate={(e) => {
            const el = e.currentTarget
            const now = Date.now()
            if (now - lastSaved.current < PLAYBACK_SAVE_INTERVAL_MS) return
            lastSaved.current = now
            rememberPlayback(m.src, el.currentTime, el.duration, now)
          }}
          // A pause is where a reader leaves, and it is also where a video that played to its end
          // lands: the memory drops an entry that far in, so the next open starts at the top.
          onPause={(e) => {
            lastSaved.current = Date.now()
            rememberPlayback(m.src, e.currentTarget.currentTime, e.currentTarget.duration)
          }}
        />
        {caption}
      </figure>
    )
  }
  if (m.mediaKind === 'audio') {
    return (
      <figure dir={dir} className="my-1">
        <audio
          src={m.src}
          controls
          preload="metadata"
          aria-label={m.caption || t('editor.render.media.audio')}
          className="w-full"
          onMouseDown={stop}
        />
        {caption}
      </figure>
    )
  }
  const isPdf = m.mediaKind === 'pdf'
  const href = isPdf && m.page !== null ? `${m.src}#page=${m.page}` : m.src
  const Icon = isPdf ? FileText : Paperclip
  return (
    <a
      dir={dir}
      href={href}
      target={isPdf ? '_blank' : undefined}
      rel="noopener noreferrer nofollow"
      download={isPdf ? undefined : m.name}
      aria-label={t(isPdf ? 'editor.render.media.pdf' : 'editor.render.media.file', {
        name: m.name,
      })}
      onMouseDown={stop}
      className="flex items-center gap-2 rounded-xl border border-neutral-300 px-3 py-2 text-sm no-underline hover:bg-neutral-50 dark:border-(--hub-border) dark:hover:bg-(--hub-panel)"
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 truncate">{m.name}</span>
      {m.size !== null && (
        <bdi dir="ltr" className="text-xs text-secondary">
          {formatSize(m.size, locale, numerals)}
        </bdi>
      )}
    </a>
  )
}

export default MediaBlock
