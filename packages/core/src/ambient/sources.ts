/**
 * Content sources for the ambient screen (AMB-1100).
 *
 * The screen draws from a fixed list of eight sources and nothing else. At most
 * four are on at once so the screen stays quiet, and when two compete for the
 * same slot a fixed priority decides. An empty source is skipped rather than
 * rendered as a placeholder or a zero, and a value from a closed session is
 * shown with its age until it is a day old.
 */

/** The only sources the ambient screen may draw from (rule 1). */
export const AMBIENT_SOURCES = [
  'clock',
  'timer',
  'task',
  'next-block',
  'streak',
  'note',
  'image',
  'breathing',
] as const

export type AmbientSource = (typeof AMBIENT_SOURCES)[number]

/** At most this many sources are on at once (rule 2). */
export const MAX_ACTIVE_SOURCES = 4

/** Slot priority, highest first (rule 3). Clock, image and breathing are not in the race. */
export const SOURCE_PRIORITY = ['timer', 'task', 'next-block', 'streak', 'note', 'image'] as const

/** A value older than this from a closed session is not shown (rule 7). */
export const SOURCE_MAX_AGE_MS = 24 * 60 * 60 * 1_000

export interface SourceState {
  source: AmbientSource
  enabled: boolean
  /** What the source would draw, or null/undefined when it has nothing. */
  text?: string | null
  /** Age of that text, for values carried over from a closed session. */
  ageMs?: number
}

/**
 * Position in the priority order. The clock anchors the screen and always sorts
 * first; sources outside the race sort last.
 */
export function priorityRank(source: AmbientSource): number {
  if (source === 'clock') return -1
  const rank = (SOURCE_PRIORITY as readonly string[]).indexOf(source)
  return rank === -1 ? SOURCE_PRIORITY.length : rank
}

/**
 * The sources that are on, in priority order, capped at four.
 *
 * The cap is applied after ordering, so turning a fifth source on drops the
 * lowest-priority one rather than the newest.
 */
export function selectSources(states: readonly SourceState[]): AmbientSource[] {
  const enabled = states.filter((s) => s.enabled).map((s) => s.source)
  const unique = [...new Set(enabled)]
  unique.sort((a, b) => priorityRank(a) - priorityRank(b))
  return unique.slice(0, MAX_ACTIVE_SOURCES)
}

/** True when a source has something worth drawing: text, and not a day old. */
export function hasContent(state: SourceState): boolean {
  if (typeof state.text !== 'string' || state.text.trim() === '') return false
  return (state.ageMs ?? 0) <= SOURCE_MAX_AGE_MS
}

export interface RenderedSource {
  source: AmbientSource
  text: string
  ageMs?: number
}

/**
 * What the screen actually draws: the selected sources that have content.
 *
 * Empty and stale sources are dropped here, so nothing downstream can render a
 * placeholder or a zero for them.
 */
export function renderableSources(states: readonly SourceState[]): RenderedSource[] {
  const selected = new Set(selectSources(states))
  const out: RenderedSource[] = []
  for (const state of states) {
    if (!selected.has(state.source) || !hasContent(state)) continue
    const text = (state.text as string).trim()
    if (out.some((r) => r.source === state.source)) continue
    out.push(
      state.ageMs === undefined
        ? { source: state.source, text }
        : { source: state.source, text, ageMs: state.ageMs },
    )
  }
  out.sort((a, b) => priorityRank(a.source) - priorityRank(b.source))
  return out
}

/** What the screen falls back to when nothing else has content (rule 5). */
export type ScreenFallback = 'clock-only' | 'plain'

export function fallbackFor(selected: readonly AmbientSource[]): ScreenFallback | null {
  if (selected.length === 0) return 'plain'
  if (selected.length === 1 && selected[0] === 'clock') return 'clock-only'
  return null
}
