/**
 * PLN-156 — what the planner learns from the user's own history, and what it refuses to learn
 * (spec 19.6). Pure: the caller passes the completed items it already has.
 *
 * The rules:
 *  - A learned input is the median time a task of that kind actually took (rule 1).
 *  - It replaces a default only after the learner accepts it, and the accepted value stays visible
 *    on the task (rule 2).
 *  - Nothing is learned below five completed items of that kind; the default simply stands, with no
 *    note about it (rule 3).
 *  - Nothing comes from another account, a cohort or a league, and no model is trained on shared
 *    data (rule 4). This module only ever reads the samples it is handed.
 *  - No grade or exam-result prediction is produced here or offered as a field (rule 5).
 *  - One reset returns every default (rule 6).
 */

/** Completed items of a kind are needed before anything is learned from them (rule 3). */
export const LEARNED_MIN_SAMPLES = 5

/** One completed item, as the caller reads it from history. */
export interface CompletedItem {
  /** What kind of work it was, e.g. a task list id or `lesson`. */
  kind: string
  /** How long it actually took, in minutes. Zero and negative values are ignored. */
  minutes: number
}

export interface LearnedEstimate {
  kind: string
  /** Median of the completed durations, in minutes. */
  medianMinutes: number
  sampleCount: number
}

const median = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}

/**
 * Learned estimates per kind. A kind with fewer than {@link LEARNED_MIN_SAMPLES} usable samples is
 * left out entirely, so the caller keeps its default without a note (rule 3).
 */
export function learnedEstimates(
  items: readonly CompletedItem[],
  minSamples: number = LEARNED_MIN_SAMPLES,
): LearnedEstimate[] {
  const byKind = new Map<string, number[]>()
  for (const item of items) {
    if (!Number.isFinite(item.minutes) || item.minutes <= 0) continue
    const list = byKind.get(item.kind) ?? []
    list.push(item.minutes)
    byKind.set(item.kind, list)
  }
  const out: LearnedEstimate[] = []
  for (const [kind, minutes] of byKind) {
    if (minutes.length < Math.max(1, Math.floor(minSamples))) continue
    out.push({ kind, medianMinutes: median(minutes), sampleCount: minutes.length })
  }
  return out.sort((a, b) => a.kind.localeCompare(b.kind))
}

export interface EstimateSuggestion {
  kind: string
  /** The default the planner would use without learning. */
  defaultValue: number
  /** What the history suggests. */
  suggested: number
  sampleCount: number
  /** The line the screen shows next to the accept button. */
  message: string
}

/**
 * A suggestion for one kind, or null when the default stands (rule 3). Accepting is the caller's
 * action: nothing here changes a stored estimate (rule 2).
 */
export function suggestEstimate(
  kind: string,
  defaultValue: number,
  learned: readonly LearnedEstimate[],
): EstimateSuggestion | null {
  const hit = learned.find((l) => l.kind === kind)
  if (hit === undefined) return null
  return {
    kind,
    defaultValue,
    suggested: Math.round(hit.medianMinutes),
    sampleCount: hit.sampleCount,
    message: `Your last ${hit.sampleCount} ${kind} items took about ${Math.round(hit.medianMinutes)} minutes each. Use that instead of ${defaultValue} minutes?`,
  }
}

/** What the learning panel states, in two short lines (rule 8). */
export const LEARNING_STATEMENT = {
  uses: 'Uses your own finished tasks: how long they took, and how often you finished a block in its length.',
  refuses:
    'Never uses another account, a group, a league or shared data, and never predicts a grade or an exam result.',
} as const

/** The planner may offer these fields; a grade prediction is not one of them (rule 5). */
export const ALLOWED_LEARNED_FIELDS = ['medianMinutes', 'sampleCount', 'suggested'] as const

/** True when a response carries a field the planner must never produce (rule 5). */
export function hasPredictionField(payload: Record<string, unknown>): boolean {
  const forbidden = /grade|score|predictedMark|passChance|examResult/i
  return Object.keys(payload).some((key) => forbidden.test(key))
}

export interface LearnedState {
  estimates: LearnedEstimate[]
  /** Every value the learner accepted, by kind. */
  accepted: Record<string, number>
}

/** Reset returns every default in one action (rule 6). */
export function resetLearned(): LearnedState {
  return { estimates: [], accepted: {} }
}
