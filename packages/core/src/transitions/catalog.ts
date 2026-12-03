/**
 * @file catalog.ts
 * @description Every transition, its duration and its reduced motion version (spec 16.70 TRN-001).
 *
 * Motion is the part of an interface that people notice when it is wrong and cannot describe when it is
 * right: a screen change that takes half a second makes the app feel slow on every tap, and the same
 * animation makes some readers sick. A catalog fixes the durations in one place and gives every entry a
 * version that still works when motion is reduced.
 *
 * This module is the table and the two checks over it: nothing may run longer than the budget, and a
 * reduced version exists for every entry. No parallax is a rule of the app rather than a per entry
 * choice, so it is recorded once.
 */

/** No transition runs longer than this (rule 1). */
export const MAX_TRANSITION_MS = 300

/** What a transition becomes when the reader asked for less motion (rule 2). */
export type ReducedVersion = 'fade' | 'none'

export interface Transition {
  id: string
  /** How long it runs when motion is allowed. */
  ms: number
  /** What it becomes when motion is reduced. */
  reduced: ReducedVersion
}

/** The transitions the app has, with a reduced version for each (rule 3). */
export const TRANSITIONS: Readonly<Record<string, Transition>> = {
  screen: { id: 'screen', ms: 220, reduced: 'fade' },
  sheet: { id: 'sheet', ms: 260, reduced: 'fade' },
  page: { id: 'page', ms: 180, reduced: 'none' },
  toast: { id: 'toast', ms: 160, reduced: 'fade' },
  reorder: { id: 'reorder', ms: 200, reduced: 'none' },
}

/** The app never uses parallax, on any screen (rule 4). */
export const NO_PARALLAX = true

/** The entry for a transition, or null when nobody wrote it down. */
export function transitionFor(id: string): Transition | null {
  return TRANSITIONS[id] ?? null
}

/** The entries that break the duration budget, so a test fails on the table rather than on a memory. */
export function overBudgetIds(): string[] {
  return Object.values(TRANSITIONS)
    .filter((transition) => transition.ms > MAX_TRANSITION_MS)
    .map((transition) => transition.id)
    .sort()
}

/**
 * How long a transition actually runs (rule 2): its own duration, or the reduced version's. A fade is
 * short and a `none` is nothing at all, so a reader who asked for less motion gets less motion rather
 * than the same animation slightly faster.
 */
export function durationFor(transition: Transition, reducedMotion: boolean): number {
  if (!reducedMotion) return transition.ms
  return transition.reduced === 'none' ? 0 : Math.min(120, transition.ms)
}

/** True when every entry has a reduced version, which is the check the acceptance asks for. */
export function everyEntryReduced(): boolean {
  return Object.values(TRANSITIONS).every(
    (transition) => transition.reduced === 'fade' || transition.reduced === 'none',
  )
}
