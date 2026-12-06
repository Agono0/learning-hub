/**
 * Home-screen widget configuration — what a widget shows and how it looks.
 *
 * One model, three readers: the settings page edits it, the Tauri bridge hands it to the
 * Android widget, and the widget paints from the copy it keeps in its own preferences. Every
 * field is a closed set, so an id this build does not know (an older shell, a newer config)
 * falls back to the default instead of drawing a row nobody asked for.
 *
 * Why the config lives on the device and not in `user_settings`: a home-screen widget belongs
 * to one phone's launcher. Two phones with different home screens want different widgets, and
 * a single account row would have them overwrite each other. The app reads its copy back from
 * the shell (`readHomeWidgetStatus`), so the shell stays the only source of truth and there is
 * no second cache to reconcile.
 */

import { z } from 'zod'

/** The things a widget can show, in the order the settings page lists them. */
export const WIDGET_CONTENT_IDS = ['due', 'streak', 'next', 'focus'] as const
export type WidgetContentId = (typeof WIDGET_CONTENT_IDS)[number]

/** Accent presets. Each maps to one ARGB constant in the Android renderer. */
export const WIDGET_ACCENTS = ['indigo', 'violet', 'emerald', 'amber', 'rose'] as const
export type WidgetAccent = (typeof WIDGET_ACCENTS)[number]

/** `system` follows the launcher's dark mode; the other two pin it. */
export const WIDGET_THEMES = ['system', 'dark', 'light'] as const
export type WidgetTheme = (typeof WIDGET_THEMES)[number]

/** `compact` drops the per-row detail line and tightens the type. */
export const WIDGET_DENSITIES = ['compact', 'comfortable'] as const
export type WidgetDensity = (typeof WIDGET_DENSITIES)[number]

/**
 * The refresh cadences a widget may ask for, in minutes. 15 is the floor Android's AlarmManager
 * batching makes worth asking for; anything under that is a battery cost with no visible gain on
 * a home screen. 30 is the default because it is the shortest cadence that still leaves a phone
 * idle between refreshes.
 */
export const WIDGET_REFRESH_MINUTES = [15, 30, 60, 180] as const

/**
 * The most rows one widget draws. A 4x2 cell holds three comfortably; a fourth makes every row
 * too short to read at arm's length, which is the distance a widget is actually used from.
 */
export const MAX_WIDGET_ROWS = 3

/** The saved shape. Every field is required once normalized. */
export interface WidgetConfig {
  /** Which rows to show, in the app's own order (never the order they were tapped). */
  content: WidgetContentId[]
  accent: WidgetAccent
  theme: WidgetTheme
  density: WidgetDensity
  /** Refresh cadence in minutes; one of {@link WIDGET_REFRESH_MINUTES}. */
  refreshMinutes: number
}

/** What a widget shows before anyone opens the settings page: the two rows a learner acts on. */
export const DEFAULT_WIDGET_CONFIG: WidgetConfig = {
  content: ['due', 'next'],
  accent: 'indigo',
  theme: 'system',
  density: 'comfortable',
  refreshMinutes: 30,
}

/**
 * The wire shape. Defaults on every field so a config written by an older build (missing
 * `density`, say) still loads; `.catch()` at the call site turns a corrupt blob into the default
 * config rather than an error the settings page has to explain.
 */
export const widgetConfigSchema = z.object({
  content: z.array(z.enum(WIDGET_CONTENT_IDS)).default(DEFAULT_WIDGET_CONFIG.content),
  accent: z.enum(WIDGET_ACCENTS).default(DEFAULT_WIDGET_CONFIG.accent),
  theme: z.enum(WIDGET_THEMES).default(DEFAULT_WIDGET_CONFIG.theme),
  density: z.enum(WIDGET_DENSITIES).default(DEFAULT_WIDGET_CONFIG.density),
  refreshMinutes: z.number().int().default(DEFAULT_WIDGET_CONFIG.refreshMinutes),
})

/**
 * Coerce anything into a usable config: unknown ids dropped, duplicates removed, rows put back in
 * the app's order and capped at {@link MAX_WIDGET_ROWS}, and the cadence snapped to the nearest
 * offered value. An empty `content` list is kept as empty on purpose — a widget with nothing
 * selected is a real choice, and the renderer says so in words instead of drawing a blank card.
 */
export function normalizeWidgetConfig(raw: unknown): WidgetConfig {
  // Filter the content list BEFORE the schema sees it: zod's enum rejects the whole array for one
  // unknown id, which would silently reset a learner's three chosen rows to the defaults. A corrupt
  // `content` (not an array at all) is dropped instead, so the field's own default applies.
  const candidate: Record<string, unknown> =
    typeof raw === 'object' && raw !== null ? { ...(raw as Record<string, unknown>) } : {}
  if ('content' in candidate) {
    const list = candidate.content
    if (!Array.isArray(list)) {
      delete candidate.content
    } else {
      candidate.content = list.filter(
        (id): id is WidgetContentId =>
          typeof id === 'string' && (WIDGET_CONTENT_IDS as readonly string[]).includes(id),
      )
    }
  }
  const parsed = widgetConfigSchema.safeParse(candidate)
  const value = parsed.success ? parsed.data : DEFAULT_WIDGET_CONFIG
  const chosen = new Set(value.content)
  const content = WIDGET_CONTENT_IDS.filter((id) => chosen.has(id)).slice(0, MAX_WIDGET_ROWS)
  return {
    content,
    accent: value.accent,
    theme: value.theme,
    density: value.density,
    refreshMinutes: nearestRefreshMinutes(value.refreshMinutes),
  }
}

/** The offered cadence closest to `minutes`, so a stored 45 from a hand-edited file still works. */
export function nearestRefreshMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) return DEFAULT_WIDGET_CONFIG.refreshMinutes
  return WIDGET_REFRESH_MINUTES.reduce((best, candidate) =>
    Math.abs(candidate - minutes) < Math.abs(best - minutes) ? candidate : best,
  )
}

/** True when two configs would draw the same widget — used to enable/disable the Save button. */
export function widgetConfigsEqual(a: WidgetConfig, b: WidgetConfig): boolean {
  return (
    a.accent === b.accent &&
    a.theme === b.theme &&
    a.density === b.density &&
    a.refreshMinutes === b.refreshMinutes &&
    a.content.length === b.content.length &&
    a.content.every((id, i) => id === b.content[i])
  )
}

/**
 * The order the renderer draws rows in, given a config. Exported so the settings preview and the
 * Android renderer cannot disagree about it: both ask this function's twin in Kotlin, and the
 * test asserts the two lists match `WIDGET_CONTENT_IDS` order.
 */
export function orderedWidgetRows(content: readonly WidgetContentId[]): WidgetContentId[] {
  const chosen = new Set(content)
  return WIDGET_CONTENT_IDS.filter((id) => chosen.has(id)).slice(0, MAX_WIDGET_ROWS)
}
