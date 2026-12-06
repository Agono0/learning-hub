import type { MessageParams } from '@learning-hub/core/i18n/index'
import '../ui/lane-catalogs/subsets/src-lib--transport-panel'

/**
 * Transport panel feedback (spec 16.87 TRP-002 and TRP-003).
 *
 * A pasted reply that fails the schema comes back as HTTP 400 with `{ ok: false, error }`, where the
 * error names the feature and every schema problem as `path: message`, joined by "; ". The shared
 * client throws that body as a `HubApiError`, so the panel used to fall into its "network error"
 * branch and hide the very sentence the learner needed. These helpers own the split, the cap and
 * the copy wording so the component stays a view.
 */

/** How many schema problems the panel shows before it counts the rest. */
export const MAX_SHOWN_PROBLEMS = 3

/** How long the "Copied" confirmation stays up, matching the Arena button. */
export const COPIED_TEXT_MS = 2500

/** The translator's `t`: the words are catalog keys, so the panel speaks the interface language. */
export type Translate = (key: string, params?: MessageParams) => string

export interface SplitProblems {
  problems: string[]
  /** Problems left over after the cap, counted in the "and N more" line. */
  more: number
}

/**
 * The server joins every schema problem with "; ". Show the first three and count the rest, so a
 * reply with a dozen bad fields does not turn the panel into a wall of text.
 */
export function splitProblems(message: string, max: number = MAX_SHOWN_PROBLEMS): SplitProblems {
  const parts = message
    .split('; ')
    .map((part) => part.trim())
    .filter((part) => part !== '')
  if (parts.length <= max) return { problems: parts, more: 0 }
  return { problems: parts.slice(0, max), more: parts.length - max }
}

/** "and 4 more problems" for the tail of a long list, or an empty string when nothing is left. */
export function moreProblemsText(more: number, t: Translate): string {
  if (more <= 0) return ''
  return t('transport.moreProblems', { count: more })
}

export interface ValidationFailure {
  /** The sentence to show under the box. */
  text: string
  /** True only when the request never reached the server (no HTTP status on the error). */
  network: boolean
}

/**
 * What to tell the learner when validation failed. A `HubApiError` carries the server's own
 * sentence, which names the field and the problem; anything without a status is a real network
 * failure and keeps the honest "network error" wording.
 */
export function validationFailure(error: unknown, t: Translate): ValidationFailure {
  if (!error) return { text: '', network: false }
  const status = (error as { status?: unknown }).status
  const message = error instanceof Error ? error.message.trim() : ''
  if (typeof status === 'number' && message !== '') return { text: message, network: false }
  return { text: t('transport.networkError'), network: true }
}

export type CopyState = 'copied' | 'failed' | null

/** The text the copy button and its live region show for each copy outcome. */
export function copyStatusText(state: CopyState, t: Translate): string {
  if (state === 'copied') return t('transport.copied')
  if (state === 'failed') return t('transport.copyFailed')
  return ''
}
