'use client'

/**
 * The reader's chrome: the turn controls, the contents sheet and the settings sheet (18/30 RDM-005, 18/37 VRT-001).
 *
 * Every piece here takes what to draw as props and reports what a person did as a callback. None of them reads a query,
 * runs a mutation or looks up a translation on its own, so each can be rendered with nothing around it and looked at.
 * That is not tidiness: the turn controls were putting the forward control on the wrong side of an RTL page while the
 * comment above them said left, and a screen that can only be checked by hand is a screen nobody checks.
 */
import React from 'react'
import { formatAppNumber } from '@/lib/format'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { turnEdge, type TurnAction } from '@learning-hub/core/reading/reader-paging'
import {
  type BookDirection,
  type DirectionPreference,
} from '@learning-hub/core/reading/reader-direction'
import { type ReaderSettings } from '@learning-hub/core/reading/reader-settings'
import {
  ARABIC_SIZES,
  LATIN_SIZES,
  LINE_HEIGHT_MAX,
  LINE_HEIGHT_MIN,
} from '@learning-hub/core/reading/arabic-fonts'
import { scriptFor } from '@learning-hub/core/reading/reader-typography'
import { Sheet } from '@/ui/Sheet'

export interface ReaderTurnLabels {
  next: string
  previous: string
}

/**
 * The two turn controls. The forward control sits on the edge the book turns toward: the left in an RTL book, the right
 * in an LTR one. This sits inside the element that carries the book's direction, so its first child lands on the START
 * edge (right in RTL, left in LTR). Source order is therefore previous then next in both directions, which puts the
 * forward control at the end edge without either screen choosing a side, and each arrow points outward at its own edge.
 */
export function ReaderTurnControls({
  direction,
  canPrevious,
  canNext,
  labels,
  onTurn,
}: {
  direction: BookDirection
  canPrevious: boolean
  canNext: boolean
  labels: ReaderTurnLabels
  onTurn: (action: TurnAction) => void
}) {
  const previousEdge = turnEdge(direction, 'prev')
  const nextEdge = turnEdge(direction, 'next')

  const button = (action: TurnAction) => {
    const disabled = action === 'next' ? !canNext : !canPrevious
    const label = action === 'next' ? labels.next : labels.previous
    const Icon = (action === 'next' ? nextEdge : previousEdge) === 'left' ? ArrowLeft : ArrowRight
    return (
      <button
        type="button"
        className="btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-sm disabled:opacity-40"
        onClick={() => onTurn(action)}
        disabled={disabled}
        aria-label={label}
      >
        {action === 'prev' ? <Icon className="h-4 w-4" /> : null}
        <span className="hidden sm:inline">{label}</span>
        {action === 'next' ? <Icon className="h-4 w-4" /> : null}
      </button>
    )
  }

  return (
    <div
      className="mt-6 flex items-center justify-between border-t border-black/5 pt-3 dark:border-white/10"
      data-prev-edge={previousEdge}
      data-next-edge={nextEdge}
    >
      {button('prev')}
      {button('next')}
    </div>
  )
}

export interface ContentsEntry {
  ordinal: number
  title: string
  /** How deep the entry sits under its parent heading, from 0. */
  depth: number
  /**
   * Where the entry starts inside its chapter, in characters from the chapter's first character. Absent or 0 is the
   * chapter itself; a section carries the offset of its own heading, so the jump lands on the heading and not at the
   * top of the chapter above it.
   */
  offset?: number
  /** The chapter id or section id, stable across a re-import; the list's key, since two rows can share an ordinal. */
  id?: string
}

/** Where a contents row sends the reader: a chapter, a place inside it, and the row's own words for the notice. */
export interface ContentsTarget {
  ordinal: number
  offset: number
  title: string
}

/** The contents sheet: the book's own tree, the current chapter marked. */
export function ReaderContentsSheet({
  open,
  onClose,
  direction,
  entries,
  currentOrdinal,
  onJump,
  labels,
  note = null,
}: {
  open: boolean
  onClose: () => void
  direction: BookDirection
  entries: readonly ContentsEntry[]
  currentOrdinal: number
  onJump: (target: ContentsTarget) => void
  labels: { title: string }
  /** One line under the title, e.g. how many sections the book has. Null draws nothing. */
  note?: string | null
}) {
  return (
    <Sheet open={open} onClose={onClose} title={labels.title} dir={direction}>
      {note !== null && <p className="mb-2 text-xs text-tertiary">{note}</p>}
      <ol className="space-y-1">
        {entries.map((entry, index) => (
          <li
            key={entry.id ?? `${entry.ordinal}-${entry.offset ?? 0}-${index}`}
            style={{ paddingInlineStart: `${entry.depth * 12}px` }}
          >
            <button
              type="button"
              className={`w-full rounded px-2 py-1.5 text-start text-sm ${
                entry.ordinal === currentOrdinal && (entry.offset ?? 0) === 0
                  ? 'bg-black/5 font-semibold dark:bg-white/10'
                  : ''
              }`}
              onClick={() =>
                onJump({ ordinal: entry.ordinal, offset: entry.offset ?? 0, title: entry.title })
              }
              data-contents-entry={entry.depth === 0 ? 'chapter' : 'section'}
            >
              {entry.title}
            </button>
          </li>
        ))}
      </ol>
    </Sheet>
  )
}

export interface ReaderSettingsLabels {
  title: string
  font: string
  size: string
  /** The current line spacing as a number; the label decides how many decimals it shows. */
  lineHeight: (value: number) => string
  direction: string
  directionChoices: Record<DirectionPreference, string>
  directionNote: string
  savedEverywhere: string
}

/**
 * The settings sheet: font, size, line height and direction, each one reporting the change instead of making it.
 *
 * It carries the book's direction like the contents sheet does, because it is a sheet about this book opened over this
 * book: it reads the way the book reads even when the page around it does not. Without it, an LTR page showing an RTL
 * book put two sheets of the same reader in opposite directions.
 */
export function ReaderSettingsSheet({
  open,
  onClose,
  direction,
  settings,
  directionPreference,
  fonts,
  onFont,
  onSize,
  onLineHeight,
  onDirection,
  typeControls = true,
  note,
  savedNote,
  fontNotice = null,
  previewText,
  previewStyle,
  labels,
}: {
  open: boolean
  onClose: () => void
  direction: BookDirection
  settings: ReaderSettings
  directionPreference: DirectionPreference
  /**
   * False for a fixed-layout book: its pages are finished, so font, size and spacing change nothing on screen and the
   * panel says so instead of offering controls that do not work.
   */
  typeControls?: boolean
  note?: string
  /** The footer line; a fixed book has less to save, and says only what it saves. */
  savedNote?: string
  /**
   * The faces to offer, each saying whether it can set this book's script: a Latin-only face is
   * listed but not selectable for Arabic text, because choosing it only moves the reader to a face
   * they did not pick.
   */
  fonts: readonly { id: string; label: string; usable?: boolean }[]
  /** The applied face could not be used and moved: the reason, in the reader's words. */
  fontNotice?: string | null
  /** A sentence set in the face the page will use, so the choice is seen rather than guessed. */
  previewText?: string
  previewStyle?: { fontFamily: string; fontSize: string; lineHeight: string }
  onFont: (fontId: string) => void
  onSize: (sizeLevel: number) => void
  onLineHeight: (lineHeight: number) => void
  onDirection: (preference: DirectionPreference) => void
  labels: ReaderSettingsLabels
}) {
  // The steps are the script's own scale, not six identical numbers: Arabic at the size that suits
  // Latin is small, so the same level is a larger size for Arabic text.
  const sizes = scriptFor(direction) === 'arabic' ? ARABIC_SIZES : LATIN_SIZES
  return (
    <Sheet open={open} onClose={onClose} title={labels.title} dir={direction}>
      <div className="space-y-4 text-sm">
        {!typeControls && note && (
          <p className="text-xs text-secondary" role="note">
            {note}
          </p>
        )}

        {typeControls && (
          <div>
            <label className="block">
              {labels.font}
              <select
                className="input mt-1 w-full"
                value={settings.fontId}
                onChange={(event) => onFont(event.target.value)}
              >
                {fonts.map((font) => (
                  <option key={font.id} value={font.id} disabled={font.usable === false}>
                    {font.label}
                  </option>
                ))}
              </select>
            </label>
            {fontNotice ? (
              <p className="mt-1 text-xs text-secondary" role="note" data-font-notice>
                {fontNotice}
              </p>
            ) : null}
            {previewText ? (
              <p
                className="mt-2 rounded border border-black/10 p-2 text-secondary"
                style={previewStyle}
                dir={direction}
                data-font-preview
              >
                {previewText}
              </p>
            ) : null}
          </div>
        )}

        {typeControls && (
          <>
            <div>
              <div className="label mb-1">{labels.size}</div>
              <div className="flex flex-wrap gap-1">
                {sizes.map((size, step) => (
                  <button
                    key={step}
                    type="button"
                    className={`btn-ghost px-3 py-1 text-sm ${settings.sizeLevel === step ? 'font-bold underline' : ''}`}
                    onClick={() => onSize(step)}
                    aria-pressed={settings.sizeLevel === step}
                    data-size-level={step}
                    data-size-px={size}
                  >
                    {formatAppNumber(size)}
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              {labels.lineHeight(settings.lineHeight)}
              <input
                className="mt-1 w-full"
                type="range"
                min={LINE_HEIGHT_MIN}
                max={LINE_HEIGHT_MAX}
                step={0.1}
                value={settings.lineHeight}
                onChange={(event) => onLineHeight(Number(event.target.value))}
              />
            </label>
          </>
        )}

        <div>
          <div className="label mb-1">{labels.direction}</div>
          <div className="flex flex-wrap gap-1">
            {(['auto', 'rtl', 'ltr'] as const).map((preference) => (
              <button
                key={preference}
                type="button"
                className={`btn-ghost px-3 py-1 text-sm ${
                  directionPreference === preference ? 'font-bold underline' : ''
                }`}
                aria-pressed={directionPreference === preference}
                onClick={() => onDirection(preference)}
              >
                {labels.directionChoices[preference]}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-secondary">{labels.directionNote}</p>
        </div>

        <p className="text-xs text-secondary">{savedNote ?? labels.savedEverywhere}</p>
      </div>
    </Sheet>
  )
}
