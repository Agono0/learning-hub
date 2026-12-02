/**
 * What is not instrumented, and why (spec 22.21, REL-2308).
 *
 * The list exists so a later reader does not add these back as obvious gaps. Each line pairs the
 * absence with what the team does instead, because a list of disclaimers is not a design (rule 5).
 *
 * No per-person behaviour trail is recorded (rule 1): no screen views, no session recordings, no
 * click paths, no time on screen. No content and no personal identifier is recorded (rule 2). No
 * third-party analytics or advertising SDK is used and no event leaves for an outside service
 * (rule 3). No A/B assignment is recorded per person in this release (rule 4). There is no real-time
 * dashboard of individuals and the counts view is aggregate only (rule 5), which is why support asks
 * for a receipt id rather than searching by account (rule 6).
 */

export type AbsenceReason = 'privacy' | 'cost' | 'answerable-from-the-person-record'

export interface NotInstrumented {
  readonly key: string
  readonly what: string
  readonly why: AbsenceReason
  /** What the team does instead, so the line is a decision rather than a disclaimer. */
  readonly instead: string
}

export const NOT_INSTRUMENTED: readonly NotInstrumented[] = [
  {
    key: 'screen-views',
    what: 'which screens a person opened and for how long',
    why: 'privacy',
    instead:
      'a screen that is broken is found by its own error path and by a report from the person',
  },
  {
    key: 'click-paths',
    what: 'the order of taps that led somewhere',
    why: 'privacy',
    instead: 'the flow is tested end to end, so the path is known before anyone walks it',
  },
  {
    key: 'content',
    what: 'any note, card, message or query text',
    why: 'privacy',
    instead: 'the record holds an id and a count, and the text stays in the person’s own record',
  },
  {
    key: 'third-party-analytics',
    what: 'an outside analytics or advertising service',
    why: 'privacy',
    instead: 'the counts view reads the app’s own tables',
  },
  {
    key: 'ab-assignment',
    what: 'which variant of an experiment a person saw',
    why: 'cost',
    instead: 'a flag is read at the moment it is needed and nothing is stored per person',
  },
  {
    key: 'per-person-dashboard',
    what: 'a live view of what one person is doing',
    why: 'privacy',
    instead:
      'support works from a receipt id the person reads back, which names the record without naming them',
  },
  {
    key: 'time-on-screen',
    what: 'how long a screen stayed open',
    why: 'answerable-from-the-person-record',
    instead: 'the session record the person owns already holds the start and the end',
  },
]

/** Rule 5: every absence is paired with what is done instead. */
export function unpairedAbsences(
  entries: readonly NotInstrumented[] = NOT_INSTRUMENTED,
): readonly string[] {
  return entries.filter((entry) => entry.instead.trim().length < 10).map((entry) => entry.key)
}

/** Rule 8: these field names never appear in an event family. */
export const FORBIDDEN_EVENT_FIELDS = [
  'screen',
  'screen_name',
  'route',
  'route_path',
  'duration',
  'duration_ms',
  'time_on_screen',
] as const
