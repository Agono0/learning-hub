/**
 * The highlight legend and palette editor (spec 18.03, ANN-004).
 *
 * Four swatches with their names, an editable meaning each, and the contrast check that stops a reader
 * picking a colour their own text would disappear into. Presentational: the palette and the two callbacks
 * come in as props, so the legend renders in a test without a store, and the copy stays in one place.
 *
 * The editor is deliberately not a colour picker. A picker invites a colour the reader cannot read on; the
 * honest interaction is a small set of light colours plus a meaning, which is what the legend is for. A
 * custom colour is still possible through `withColor`, and its refusal reason is shown where the swatch is.
 */
import React from 'react'
import { MotionSurface } from '@/motion/MotionSurface'
import type { HighlightColor, HighlightSlot } from '@learning-hub/core/annotations/palette'
import { MAX_MEANING_CHARS, swatchLabel } from '@learning-hub/core/annotations/palette'

export interface HighlightPaletteProps {
  colors: readonly HighlightColor[]
  /** The visible name of each slot, translated by the caller ("Yellow", "أصفر"). */
  names: Record<HighlightSlot, string>
  onMeaning: (slot: HighlightSlot, meaning: string) => void
  /** Called when a reader asks for a colour the contrast check refused. */
  refusal?: string | null
  className?: string
}

export function HighlightPalette({
  colors,
  names,
  onMeaning,
  refusal,
  className,
}: HighlightPaletteProps) {
  return (
    <MotionSurface id="highlight.palette" className={className}>
      {/* The one string this component owns stays in English (slice S15, READ-2): it is
          presentational by design and takes no translator - its visible names arrive in `names`,
          translated by the caller. A hook here would make the legend client-only for one word. */}
      <section
        className="rounded-2xl border border-neutral-200 bg-white/70 p-3 dark:border-(--hub-border) dark:bg-(--hub-panel)/60"
        aria-label="Highlight colours"
      >
        <p className="text-xs text-tertiary">
          Each colour can mean something of your own. The meaning is shown beside the swatch, so
          colour is never the only thing carrying it.
        </p>
        <ul className="mt-2 space-y-2">
          {colors.map((color) => (
            <li key={color.slot} className="flex items-center gap-2">
              <span
                aria-hidden
                className="h-5 w-5 shrink-0 rounded-full border border-neutral-300 dark:border-(--hub-border)"
                style={{ backgroundColor: color.hex }}
              />
              <label className="min-w-0 flex-1 text-sm">
                {/* The name is the label, so a screen reader hears the colour and then the meaning. */}
                <span className="sr-only">{swatchLabel(color, names[color.slot])}</span>
                <input
                  type="text"
                  value={color.meaning}
                  maxLength={MAX_MEANING_CHARS}
                  placeholder={`${names[color.slot]}: what does it mean?`}
                  onChange={(e) => onMeaning(color.slot, e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-neutral-300 bg-transparent px-2 text-sm dark:border-neutral-600"
                />
              </label>
            </li>
          ))}
        </ul>
        {refusal && <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">{refusal}</p>}
      </section>
    </MotionSurface>
  )
}
