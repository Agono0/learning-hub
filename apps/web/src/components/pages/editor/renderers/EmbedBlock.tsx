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
import React, { useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { embedAspectCss, embedOrBookmarkMarkdown } from '@learning-hub/core/blocks/embeds'
import { useStoredSetting } from '@/lib/settings-store'
import type { BlockRenderProps } from '../contract'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../pages-lane-catalogs'

export function EmbedBlock({ dir, meta, readOnly, setSource }: BlockRenderProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [draft, setDraft] = useState('')
  const [refused, setRefused] = useState(false)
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
  return (
    <figure dir={dir} className="m-0" onMouseDown={(e) => e.stopPropagation()}>
      <iframe
        src={target.src}
        title={t('editor.render.embed.frame', { provider: target.provider })}
        sandbox={target.sandbox}
        referrerPolicy="no-referrer"
        loading="lazy"
        allowFullScreen
        style={
          meta.height !== null
            ? { height: meta.height, width: '100%' }
            : { aspectRatio: embedAspectCss(target.aspect), width: '100%' }
        }
        className="block rounded-xl border border-neutral-300 dark:border-(--hub-border)"
      />
      <figcaption className="mt-1 text-xs text-secondary">
        <a href={target.url} target="_blank" rel="noopener noreferrer nofollow">
          {t('editor.render.embed.open', { provider: target.provider })}
        </a>
      </figcaption>
    </figure>
  )
}

export default EmbedBlock
