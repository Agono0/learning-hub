/**
 * Applying the first reading's choices (spec 18/49 WLC-003, WLC-005).
 *
 * The screens at /reading/welcome store a choice and show a preview. This module is the step after
 * that: it turns the stored choice plus the system's values into the appearance the reading surface
 * paints with, and says which of the app's own appearance settings the choice writes through to, so
 * the reader does not have to make the same decision twice in two places.
 *
 * Two rules decide the answer:
 * - Before the reader has seen the accessibility screen, nothing was chosen, so the reading follows
 *   the system: its theme, its text size, its language (WLC-003 rule 1).
 * - After it, the stored choice wins over the system (WLC-005 rule 3), and the surface says so.
 *
 * The text size is the one value the app's own setting cannot carry exactly: `appearance.font-scale`
 * is four steps (90, 100, 115, 130 percent) and the reader may pick 150. So the exact number travels
 * as `--lh-reading-scale` on the surface, and the app setting takes the nearest step.
 */
import type { ReadingA11y } from './a11y'
import type { ReadingDefaults } from './defaults'

/** How the reading surface takes motion: reduce it itself, or leave the app's own answer alone. */
export type ReaderMotion = 'reduce' | 'inherit'

export interface ReaderAppearance {
  /** What the reading surface paints on: the system's theme until the reader chooses one. */
  theme: 'light' | 'dark'
  /** The exact scale the reading text uses (WLC-005), or the system's when nothing was chosen. */
  textScale: number
  contrast: 'normal' | 'high'
  motion: ReaderMotion
  language: 'en' | 'ar'
  /** True when the person chose this on the accessibility screen, so the surface can say where it came from. */
  chosen: boolean
}

/** Rules 1 and 3: the system's values until the reader chooses, then the choice. */
export function resolveReaderAppearance(
  a11y: ReadingA11y,
  defaults: ReadingDefaults,
): ReaderAppearance {
  if (!a11y.seen) {
    return {
      theme: defaults.theme,
      textScale: defaults.textScale,
      contrast: 'normal',
      motion: 'inherit',
      language: defaults.language,
      chosen: false,
    }
  }
  return {
    theme: defaults.theme,
    textScale: a11y.textScale,
    contrast: a11y.contrast,
    motion: a11y.motion === 'reduced' ? 'reduce' : 'inherit',
    language: defaults.language,
    chosen: true,
  }
}

/** The four steps `appearance.font-scale` offers, nearest to the reader's exact scale. */
export type AppFontScale = 'small' | 'default' | 'large' | 'xlarge'

export function appFontScaleFor(textScale: number): AppFontScale {
  if (!Number.isFinite(textScale) || textScale <= 0.95) return 'small'
  if (textScale < 1.1) return 'default'
  if (textScale < 1.25) return 'large'
  return 'xlarge'
}

/** One write-through: the app setting a WLC choice lands in, and the value it takes. */
export interface WlcSettingWrite {
  id: 'appearance.font-scale' | 'appearance.increased-contrast' | 'appearance.reduced-motion'
  value: string
}

/**
 * The app settings a choice writes through to.
 *
 * Only the settings the choice actually decided are written: an unseen choice writes nothing, so a
 * fresh install keeps the app's own defaults and the operating system's flags. Once the reader has
 * chosen, "normal contrast" and "follow the system" are decisions too, and they are written as such
 * (an explicit choice beats the OS in both directions, `settings/appearance.ts`).
 */
export function wlcSettingWrites(a: ReaderAppearance): WlcSettingWrite[] {
  if (!a.chosen) return []
  return [
    { id: 'appearance.font-scale', value: appFontScaleFor(a.textScale) },
    { id: 'appearance.increased-contrast', value: a.contrast === 'high' ? 'on' : 'off' },
    { id: 'appearance.reduced-motion', value: a.motion === 'reduce' ? 'reduce' : 'system' },
  ]
}

/** The attributes and properties the reading surface writes on the document root. */
export const READING_ROOT_ATTRIBUTES = [
  'data-lh-reading-contrast',
  'data-lh-reading-motion',
] as const

export const READING_ROOT_PROPERTIES = ['--lh-reading-scale'] as const

export interface ReadingRootState {
  attributes: Record<string, string>
  properties: Record<string, string>
}

/**
 * What the document root carries for the reading surface. The scale is a custom property, so the
 * reading text can multiply by the exact number while the rest of the app keeps its own step.
 */
export function readingRootState(a: ReaderAppearance): ReadingRootState {
  return {
    attributes: {
      'data-lh-reading-contrast': a.contrast,
      'data-lh-reading-motion': a.motion === 'reduce' ? 'reduce' : 'full',
    },
    properties: {
      '--lh-reading-scale': String(a.textScale),
    },
  }
}
