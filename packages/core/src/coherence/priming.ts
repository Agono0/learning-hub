/**
 * The record a priming session leaves behind, and the summary a screen reads from it.
 *
 * What a session can vouch for is narrow, and the record is exactly that narrow. The pacer knows
 * how long it ran, how many breath cycles it completed at the protocol's own cadence, and how many
 * taps the person entered. It does not know their heart rate, their vagal tone or whether the
 * breathing "worked": there is no pulse signal on this page, so none of that is in the schema and
 * no screen may derive it from these numbers.
 *
 * A row means the pacer reached the planned end of its session. A session that was paused, reset or
 * abandoned writes nothing, so every stored row is a session that finished, and the summary counts
 * finished sessions rather than attempts. `practicedSeconds` is kept next to `plannedSeconds`
 * because they are two different facts: the plan the person chose and the time the pacer actually
 * ran.
 *
 * This module is pure: the schema validates the boundary, and `summarizePrimingSessions` is the
 * only arithmetic. The repository (`packages/db/src/repos/priming.ts`) persists what it returns.
 */
import { z } from 'zod'
import { BREATHING_PROTOCOLS, type BreathingProtocol } from './coherence.schema'

/** Accepted range for each stored value. The handler and the repository both hold to these. */
export const PRIMING_LIMITS = {
  plannedSeconds: { min: 30, max: 3600 },
  practicedSeconds: { min: 0, max: 3600 },
  completedCycles: { min: 0, max: 1000 },
  taps: { min: 0, max: 2000 },
  /** Rows one read may ask for. */
  readLimit: { min: 1, max: 100 },
} as const

/**
 * Where a priming session was started from. It is the surface's own fact, not a claim about the
 * person: /physiology is the page that holds the studio, /review opens it in the pre-review dialog,
 * and /focus is the Focus Time entry that sends the person to the pacer.
 */
export const primingSourceSchema = z.enum(['physiology', 'review', 'focus'])
export type PrimingSource = z.infer<typeof primingSourceSchema>

/**
 * The four protocols, derived from the record so the union and the validator cannot drift apart.
 * `#6291` deleted this file's `breathingProtocolSchema` on the reading that no importer and no
 * runtime parse existed; this module is both, as the request body's `protocol` field below.
 */
export const breathingProtocolSchema = z.enum(
  Object.keys(BREATHING_PROTOCOLS) as [BreathingProtocol, ...BreathingProtocol[]],
)

/**
 * The body of `POST /api/physio/priming`.
 *
 * `completed` is not a field: a row exists only when the pacer reached its planned end, so a
 * caller has nothing to assert about it. `practicedSeconds` may trail `plannedSeconds` by the one
 * frame between the last tick and the check that ends the session, and by nothing else.
 */
export const primingSessionInputSchema = z
  .object({
    protocol: breathingProtocolSchema,
    plannedSeconds: z
      .number()
      .int()
      .min(PRIMING_LIMITS.plannedSeconds.min)
      .max(PRIMING_LIMITS.plannedSeconds.max),
    practicedSeconds: z
      .number()
      .int()
      .min(PRIMING_LIMITS.practicedSeconds.min)
      .max(PRIMING_LIMITS.practicedSeconds.max),
    completedCycles: z
      .number()
      .int()
      .min(PRIMING_LIMITS.completedCycles.min)
      .max(PRIMING_LIMITS.completedCycles.max),
    taps: z.number().int().min(PRIMING_LIMITS.taps.min).max(PRIMING_LIMITS.taps.max),
    startedAt: z.string().datetime(),
    endedAt: z.string().datetime(),
    source: primingSourceSchema.default('physiology'),
    /** The reader's own UTC offset in minutes, for the local calendar day the row belongs to. */
    tzOffset: z.number().int().min(-840).max(840).optional(),
  })
  .superRefine((body, ctx) => {
    const started = Date.parse(body.startedAt)
    const ended = Date.parse(body.endedAt)
    if (Number.isFinite(started) && Number.isFinite(ended) && ended < started) {
      ctx.addIssue({
        code: 'custom',
        path: ['endedAt'],
        message: 'endedAt cannot precede startedAt',
      })
    }
    // The pacer ends a session on the frame it crosses the planned end, so the practiced time is
    // the planned time or one second short of it. A larger gap is a different session wearing this
    // one's plan, and storing it would overstate what the person did.
    if (body.practicedSeconds < body.plannedSeconds - 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['practicedSeconds'],
        message: 'a recorded session reached its planned end',
      })
    }
    if (body.practicedSeconds > body.plannedSeconds + 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['practicedSeconds'],
        message: 'practicedSeconds cannot exceed the planned end',
      })
    }
  })

export type PrimingSessionInput = z.infer<typeof primingSessionInputSchema>

/**
 * What the studio hands its host when the pacer reaches the planned end of a session: the same facts
 * the route stores, without the surface or the reader's offset, which only the host knows.
 */
export interface CompletedPrimingSession {
  protocol: BreathingProtocol
  plannedSeconds: number
  practicedSeconds: number
  completedCycles: number
  taps: number
  startedAt: string
  endedAt: string
}

/** The columns a summary is computed from, so a repo row and a decoded body both fit. */
export interface PrimingSessionLike {
  protocol: string
  plannedSeconds: number
  practicedSeconds: number
  completedCycles: number
  endedAt: string
  localDate: string
}

/** What a list of recorded sessions adds up to. Counts and time only, never a body reading. */
export interface PrimingSummary {
  /** Sessions that reached their planned end. */
  sessions: number
  /** Total time the pacer ran across them, in seconds. */
  pacedSeconds: number
  /** The same total in whole minutes, for a sentence a person reads. */
  pacedMinutes: number
  /** Breath cycles the pacer completed across them. */
  cycles: number
  /** When the most recent session ended, ISO, or null when nothing is recorded. */
  lastEndedAt: string | null
  /** The protocol of that most recent session, or null. */
  lastProtocol: BreathingProtocol | null
  /** How many of the sessions fall on the local day `day`. */
  todayCount: number
}

/**
 * Add up the sessions a read returned.
 *
 * `today` is the reader's local day key (YYYY-MM-DD) so "today" means their calendar, not UTC.
 * The numbers stay descriptions of practice: minutes paced and cycles counted. Nothing here
 * estimates an effect on the body.
 */
export function summarizePrimingSessions(
  rows: readonly PrimingSessionLike[],
  opts: { today?: string } = {},
): PrimingSummary {
  let pacedSeconds = 0
  let cycles = 0
  let lastEndedAt: string | null = null
  let lastProtocol: string | null = null
  let todayCount = 0

  for (const row of rows) {
    pacedSeconds += Math.max(0, row.practicedSeconds)
    cycles += Math.max(0, row.completedCycles)
    if (lastEndedAt === null || Date.parse(row.endedAt) > Date.parse(lastEndedAt)) {
      lastEndedAt = row.endedAt
      lastProtocol = row.protocol
    }
    if (opts.today && row.localDate === opts.today) todayCount += 1
  }

  return {
    sessions: rows.length,
    pacedSeconds,
    pacedMinutes: Math.round(pacedSeconds / 60),
    cycles,
    lastEndedAt,
    lastProtocol: lastProtocol as BreathingProtocol | null,
    todayCount,
  }
}
