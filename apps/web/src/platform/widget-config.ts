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
 * The offered value at `value`, or `undefined` when it is not one of them. The coercion is written
 * out rather than done by a schema validator: `zod` is 443 KB minified, this module is reached from
 * the root layout, and the whole of what it needs is four closed sets, a filter and a nearest-value
 * snap (see the zod entry in packages/core/src/perf/heavy-modules.json).
 */
function offered<T extends string>(list: readonly T[], value: unknown): T | undefined {
  return typeof value === 'string' && (list as readonly string[]).includes(value)
    ? (value as T)
    : undefined
}

/**
 * Coerce anything into a usable config: unknown ids dropped, duplicates removed, rows put back in
 * the app's order and capped at {@link MAX_WIDGET_ROWS}, and the cadence snapped to the nearest
 * offered value. An empty `content` list is kept as empty on purpose — a widget with nothing
 * selected is a real choice, and the renderer says so in words instead of drawing a blank card.
 */
export function normalizeWidgetConfig(raw: unknown): WidgetConfig {
  const candidate: Record<string, unknown> =
    typeof raw === 'object' && raw !== null ? { ...(raw as Record<string, unknown>) } : {}
  // An unknown id is dropped rather than rejecting the list: one id this build does not know would
  // otherwise reset a learner's three chosen rows to the defaults. A corrupt `content` (not an array
  // at all) falls back to the field's default the same way a missing one does.
  let content: WidgetContentId[] = DEFAULT_WIDGET_CONFIG.content
  if ('content' in candidate) {
    const list = candidate.content
    content = Array.isArray(list)
      ? list.filter(
          (id): id is WidgetContentId =>
            typeof id === 'string' && (WIDGET_CONTENT_IDS as readonly string[]).includes(id),
        )
      : DEFAULT_WIDGET_CONFIG.content
  }
  const refresh = candidate.refreshMinutes
  return {
    content: orderedWidgetRows(content),
    accent: offered(WIDGET_ACCENTS, candidate.accent) ?? DEFAULT_WIDGET_CONFIG.accent,
    theme: offered(WIDGET_THEMES, candidate.theme) ?? DEFAULT_WIDGET_CONFIG.theme,
    density: offered(WIDGET_DENSITIES, candidate.density) ?? DEFAULT_WIDGET_CONFIG.density,
    refreshMinutes:
      typeof refresh === 'number' && Number.isInteger(refresh)
        ? nearestRefreshMinutes(refresh)
        : DEFAULT_WIDGET_CONFIG.refreshMinutes,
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
