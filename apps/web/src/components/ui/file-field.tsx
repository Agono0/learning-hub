'use client'
/**
 * FileField: a styled replacement for the browser's native file input.
 *
 * Why it exists: the native control renders a grey "Choose File" button and a
 * "No file chosen" string in the browser's own font and language, which ignores the Atelier
 * look, the dark theme and the interface locale. This keeps the real `<input type="file">`
 * (so assistive tech, form semantics and Playwright's `setInputFiles` all still work) but
 * hides it visually and draws our own surface on top:
 *
 * - a `.btn-secondary` look-alike with the localized "choose" wording,
 * - a visible chosen-filename state ("No file chosen" until something is picked, then the
 *   name, or "name and N more" for several files),
 * - keyboard access: the input stays in the tab order, Enter/Space open the picker as they
 *   do natively, and a focus ring is drawn on the whole surface when it has keyboard focus.
 *
 * Wording comes in as props (like `Field` in `@/ui`), so this file has no locale dependency.
 * Logical CSS only (gap, `ps-`/`pe-`, `truncate`), so it mirrors correctly in Arabic.
 *
 * The input's value is cleared after each pick: the parent gets the files as an array, and
 * picking the same file twice in a row still fires a change.
 */
import React, { useId, useState, type Ref } from 'react'
import { cx } from '@/ui/cx'

export interface FileFieldProps {
  label: React.ReactNode
  /** Text on the button part, for example "Choose file". */
  chooseLabel: string
  /** Text shown while nothing is chosen, for example "No file chosen". */
  emptyLabel: string
  /** Builds "name and 2 more" for a multi-file pick; receives the first name and the rest. */
  moreLabel?: (first: string, rest: number) => string
  accept?: string
  multiple?: boolean
  disabled?: boolean
  /** Called with the picked files (never empty). */
  onFiles: (files: File[]) => void
  /** Controlled names: when given, they replace the internal "last pick" state. */
  names?: string[]
  hint?: React.ReactNode
  className?: string
  inputRef?: Ref<HTMLInputElement>
}

export function FileField({
  label,
  chooseLabel,
  emptyLabel,
  moreLabel,
  accept,
  multiple,
  disabled,
  onFiles,
  names,
  hint,
  className,
  inputRef,
}: FileFieldProps) {
  const uid = useId()
  const labelId = `${uid}-label`
  const nameId = `${uid}-name`
  const hintId = `${uid}-hint`
  const [picked, setPicked] = useState<string[]>([])
  const shown = names ?? picked
  const text =
    shown.length === 0
      ? emptyLabel
      : shown.length > 1 && moreLabel
        ? moreLabel(shown[0], shown.length - 1)
        : shown.join(', ')
  return (
    <div className={cx('min-w-0 space-y-1', className)}>
      <span id={labelId} className="label block">
        {label}
      </span>
      {/* One <label> around everything: a click anywhere on the surface opens the picker. */}
      <label
        className={cx(
          'flex min-h-11 min-w-0 cursor-pointer items-center gap-3 border border-dashed px-3 py-2 text-sm',
          'border-neutral-300 bg-white/70 hover:border-neutral-400',
          'dark:border-(--hub-border) dark:bg-(--hub-sunken) dark:hover:border-(--hub-border-strong)',
          'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--ac-text)',
          disabled && 'cursor-not-allowed opacity-50',
        )}
        style={{ borderRadius: 'var(--clay-radius-sm)' }}
      >
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          aria-labelledby={labelId}
          aria-describedby={cx(nameId, hint ? hintId : '')}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? [])
            // Clear so the same file can be picked again; the File objects stay valid.
            e.target.value = ''
            if (files.length === 0) return
            setPicked(files.map((f) => f.name))
            onFiles(files)
          }}
        />
        <span className="btn-secondary pointer-events-none shrink-0">{chooseLabel}</span>
        <span
          id={nameId}
          dir="auto"
          className={cx('min-w-0 flex-1', shown.length === 0 ? 'text-tertiary' : 'truncate')}
        >
          {text}
        </span>
      </label>
      {hint ? (
        <p id={hintId} dir="auto" className="text-xs text-tertiary">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
