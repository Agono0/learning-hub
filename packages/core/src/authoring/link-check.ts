/**
 * Broken link and missing media checks (spec 20.07 LMS-077).
 *
 * Before publishing, every link and every media reference in a lesson is
 * checked and the report names the lesson and the exact item. An internal
 * link is checked against the course tree and must resolve inside the same
 * course. An external link is checked by a request with a short timeout, and
 * a timeout is reported as unverified rather than broken, because a slow host
 * is not a dead one. A media reference is checked against the course media
 * list and a missing one fails with the lesson name. A run checks at most 200
 * external links and reports the count it did not check. A redirect chain
 * over five hops is not followed and a loop is reported as a loop. A failing
 * external link does not block publishing on its own.
 *
 * Pure: the caller does the requests and supplies the results.
 */

export const EXTERNAL_CHECK_CAP = 200
export const MAX_REDIRECT_HOPS = 5

export type RefKind = 'internal' | 'external' | 'media'

export interface Reference {
  kind: RefKind
  /** The target as written: a lesson id, a URL or a media id. */
  target: string
}

export interface ExternalResult {
  target: string
  outcome: 'ok' | 'timeout' | 'broken' | 'loop' | 'too-many-hops'
  hops?: number
}

export type FindingState =
  'ok' | 'broken' | 'unverified' | 'missing-media' | 'outside-course' | 'loop' | 'not-checked'

export interface Finding {
  kind: RefKind
  target: string
  state: FindingState
  /** True when this finding blocks publishing. */
  blocking: boolean
}

export interface CheckInput {
  lessonId: string
  lessonTitle: string
  references: readonly Reference[]
  /** Ids of lessons and units inside the same course. */
  courseNodeIds: readonly string[]
  /** Ids of media attached to the course. */
  courseMediaIds: readonly string[]
  /** Results for the external references the caller chose to check. */
  external: readonly ExternalResult[]
}

export interface CheckReport {
  lesson: string
  findings: Finding[]
  notChecked: number
  blocking: boolean
}

/** Runs the checks and groups the findings under the lesson. */
export function checkLesson(input: CheckInput): CheckReport {
  const nodes = new Set(input.courseNodeIds)
  const media = new Set(input.courseMediaIds)
  const findings: Finding[] = []
  let checked = 0
  let notChecked = 0

  for (const ref of input.references) {
    if (ref.kind === 'internal') {
      const ok = nodes.has(ref.target)
      findings.push({
        kind: 'internal',
        target: ref.target,
        state: ok ? 'ok' : 'outside-course',
        blocking: !ok,
      })
      continue
    }
    if (ref.kind === 'media') {
      const ok = media.has(ref.target)
      findings.push({
        kind: 'media',
        target: ref.target,
        state: ok ? 'ok' : 'missing-media',
        blocking: !ok,
      })
      continue
    }
    const result = input.external.find((r) => r.target === ref.target)
    if (!result) {
      notChecked += 1
      findings.push({ kind: 'external', target: ref.target, state: 'not-checked', blocking: false })
      continue
    }
    if (checked >= EXTERNAL_CHECK_CAP) {
      notChecked += 1
      findings.push({ kind: 'external', target: ref.target, state: 'not-checked', blocking: false })
      continue
    }
    checked += 1
    const state: FindingState =
      result.outcome === 'ok'
        ? 'ok'
        : result.outcome === 'timeout'
          ? 'unverified'
          : result.outcome === 'loop'
            ? 'loop'
            : result.outcome === 'too-many-hops'
              ? 'broken'
              : 'broken'
    // An external failure never blocks publishing on its own.
    findings.push({ kind: 'external', target: ref.target, state, blocking: false })
  }

  return {
    lesson: input.lessonTitle,
    findings,
    notChecked,
    blocking: findings.some((f) => f.blocking),
  }
}
