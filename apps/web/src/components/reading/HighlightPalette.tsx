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
  /**
   * The legend's own words, translated by the caller like the names are (AMB-4: the section's
   * `aria-label` used to be the English literal "Highlight colours", so an Arabic reader heard an
   * English landmark name). Required, so a caller cannot bring back an untranslated label by
   * forgetting to pass one.
   */
  sectionLabel: string
  /** The line under the label, and the hint inside each meaning field. */
  description: string
  meaningHint: string
  onMeaning: (slot: HighlightSlot, meaning: string) => void
  /** Called when a reader asks for a colour the contrast check refused. */
  refusal?: string | null
  className?: string
}

export function HighlightPalette({
  colors,
  names,
  sectionLabel,
  description,
  meaningHint,
  onMeaning,
  refusal,
  className,
}: HighlightPaletteProps) {
  return (
    <MotionSurface id="highlight.palette" className={className}>
      {/* Presentational by design and no translator hook: every word it paints arrives as a prop,
          already translated by the caller, so the legend renders on the server and in a test. */}
      <section
        className="rounded-2xl border border-neutral-200 bg-white/70 p-3 dark:border-(--hub-border) dark:bg-(--hub-panel)/60"
        aria-label={sectionLabel}
      >
        <p className="text-xs text-tertiary">{description}</p>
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
                  placeholder={`${names[color.slot]}: ${meaningHint}`}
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
