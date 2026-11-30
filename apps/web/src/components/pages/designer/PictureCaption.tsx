'use client'

/**
 * A caption under a picture (DSG-15500..15504). It sits under the picture at every width, keeps the
 * line breaks the person typed, and takes its own direction from its first strong letter so an
 * Arabic caption inside a Latin page is never flipped. Editing stops at the caption's limit with no
 * message and no counter, and nothing is ever written for the person.
 */
import React, { useEffect, useMemo, useRef } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CAPTION_LABEL_KEY,
  CAPTION_MAX_CHARS,
  captionView,
  clampCaption,
} from '@learning-hub/core/blocks/caption'
import { cx } from '@/ui/cx'

export function PictureCaption({
  caption,
  hasPicture,
  pictureHidden = false,
  editable = false,
  locale,
  onChange,
}: {
  caption: string | null
  /** The block holds a picture; a caption typed before one was chosen shows only to the editor. */
  hasPicture: boolean
  pictureHidden?: boolean
  /** The person editing the page, who sees a caption even before a picture is chosen. */
  editable?: boolean
  /** The page's own language, used only when the caption has no strong letter of its own. */
  locale: string
  onChange?: (caption: string) => void
}) {
  const { t } = useMemo(() => createTranslator(locale), [locale])
  const view = captionView({ caption, hasPicture, pictureHidden, editor: editable, locale })
  const field = useRef<HTMLTextAreaElement | null>(null)

  // The field grows with its own line breaks so a caption is never hidden inside a fixed box.
  useEffect(() => {
    const node = field.current
    if (!node) return
    node.style.height = 'auto'
    node.style.height = `${node.scrollHeight}px`
  }, [caption, editable])

  if (editable) {
    return (
      <textarea
        ref={field}
        value={caption ?? ''}
        dir={view.dir}
        rows={1}
        aria-label={t(CAPTION_LABEL_KEY)}
        onChange={(event) => onChange?.(clampCaption(event.target.value))}
        data-caption-field
        className={cx(
          'mt-1.5 block min-h-[1.75rem] w-full resize-none rounded-lg bg-transparent px-1 py-0.5 text-xs leading-relaxed text-secondary hover:bg-neutral-900/[0.03] dark:hover:bg-white/[0.04]',
          'placeholder:text-tertiary focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none',
        )}
      />
    )
  }

  if (!view.shown || view.text === null) return null
  return (
    <figcaption
      dir={view.dir}
      data-caption
      className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-tertiary"
    >
      {view.text}
    </figcaption>
  )
}

export { CAPTION_MAX_CHARS }
