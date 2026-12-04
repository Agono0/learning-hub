/**
 * PLN-153 — the suggestions the weekly review may make, from the planner's own numbers.
 *
 * A fixed rule set (capacity repeatedly exceeded, sessions shorter than planned, a rest day that never happened).
 * Each suggestion carries the figure that produced it and one action, at most three are shown, ordered by the size
 * of the gap and not by severity words, and one the learner dismissed is not shown again for that week. Nothing
 * here changes a plan: a suggestion is advice with a button that opens a screen. No rule mentions a streak, a rank
 * or another person, and the result holds numbers only, so every sentence is a translated string in the surface.
 *
 * Rules that need data this module does not take (reviews missed, a course untouched for two weeks) are not
 * approximated here; they are not part of this set until their inputs exist.
 */
export type WeekSuggestionRule = 'capacity' | 'shorter' | 'no-rest'

export interface WeekDayFigures {
  /** `YYYY-MM-DD` in the learner's zone. */
  date: string
  plannedMinutes: number
  doneMinutes: number
  /** Study minutes the learner had that day; null when it was not measured, which switches the capacity rule off. */
  availableMinutes: number | null
}

export interface WeekSuggestion {
  rule: WeekSuggestionRule
  /** The numbers the sentence shows. */
  figure: Record<string, number>
  /** The screen the one button opens. */
  action: 'open-planner' | 'open-settings'
  /** 0..1, how far the week was from the rule's limit. Orders the list. */
  gap: number
}

export const MAX_WEEK_SUGGESTIONS = 3
/** Capacity must be exceeded on at least this many days of the week to count as repeated. */
export const CAPACITY_MIN_DAYS = 2
/** Done below this share of planned, over at least {@link SHORTER_MIN_PLANNED_DAYS} planned days, is "shorter". */
export const SHORTER_SHARE = 0.7
export const SHORTER_MIN_PLANNED_DAYS = 3

const nn = (n: number) => (Number.isFinite(n) && n > 0 ? Math.round(n) : 0)

/** Every suggestion the week trips, unordered, before the limit and the dismissals. */
export function weekSuggestionCandidates(days: readonly WeekDayFigures[]): WeekSuggestion[] {
  const out: WeekSuggestion[] = []

  const over = days.filter(
    (d) => d.availableMinutes !== null && nn(d.plannedMinutes) > nn(d.availableMinutes),
  )
  if (over.length >= CAPACITY_MIN_DAYS) {
    const overBy = over.reduce((n, d) => n + nn(d.plannedMinutes) - nn(d.availableMinutes ?? 0), 0)
    const avail = over.reduce((n, d) => n + nn(d.availableMinutes ?? 0), 0)
    out.push({
      rule: 'capacity',
      figure: { days: over.length, overByMinutes: overBy },
      action: 'open-settings',
      gap: Math.min(1, avail > 0 ? overBy / avail : 1),
    })
  }

  const plannedDays = days.filter((d) => nn(d.plannedMinutes) > 0)
  const planned = plannedDays.reduce((n, d) => n + nn(d.plannedMinutes), 0)
  const done = plannedDays.reduce(
    (n, d) => n + Math.min(nn(d.doneMinutes), nn(d.plannedMinutes)),
    0,
  )
  if (
    plannedDays.length >= SHORTER_MIN_PLANNED_DAYS &&
    planned > 0 &&
    done < SHORTER_SHARE * planned
  ) {
    out.push({
      rule: 'shorter',
      figure: { plannedMinutes: planned, doneMinutes: done },
      action: 'open-planner',
      gap: 1 - done / planned,
    })
  }

  if (days.length === 7 && days.every((d) => nn(d.plannedMinutes) > 0 || nn(d.doneMinutes) > 0)) {
    out.push({ rule: 'no-rest', figure: { days: 7 }, action: 'open-planner', gap: 0.3 })
  }
  return out
}

/** The key a dismissal is stored under: one rule, one week. */
export function dismissalKey(weekStart: string, rule: WeekSuggestionRule): string {
  return `${weekStart}:${rule}`
}

/**
 * The suggestions to show: the candidates minus this week's dismissals, largest gap first (ties by rule name so
 * the order is stable), at most three.
 */
export function weekSuggestions(
  weekStart: string,
  days: readonly WeekDayFigures[],
  dismissed: ReadonlySet<string> = new Set(),
): WeekSuggestion[] {
  return weekSuggestionCandidates(days)
    .filter((s) => !dismissed.has(dismissalKey(weekStart, s.rule)))
    .sort((a, b) => b.gap - a.gap || a.rule.localeCompare(b.rule))
    .slice(0, MAX_WEEK_SUGGESTIONS)
}
