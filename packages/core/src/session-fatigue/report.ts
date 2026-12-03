/** Plain-language reading of a session-fatigue audit. */
import type { FatAudit } from './audit'
import { splitQueue } from './plan'

export interface FatReport {
  headline: string
  advice: string[]
  caveats: string[]
}

export function summarizeFatigue(a: FatAudit): FatReport {
  const caveats = [
    'This is a pattern in your own reviews, not an experiment. If you save harder or newer cards for late in a session, that can look like tiredness.',
    'Accuracy is corrected for how often each card is usually answered correctly, but not for everything else (time of day, sleep, topic).',
    'The drop is measured on reviews that were not used to find where it starts, so it is not inflated by picking the worst spot.',
  ]
  if (a.truncated) caveats.push('Too many reviews or sessions in scope: only the newest were used.')
  if (a.skipped > 0)
    caveats.push(`${a.skipped} review(s) with an invalid time or rating were skipped.`)
  const advice: string[] = []
  const k = a.knee
  let headline: string
  if (a.usableSessions < 6) {
    headline = `Only ${a.usableSessions} session${a.usableSessions === 1 ? '' : 's'} of 15 or more reviews in the last ${a.windowDays} days. Too few to say anything about fatigue.`
  } else if (k.verdict === 'fatigue' && k.at !== null && k.drop !== null) {
    headline = `Accuracy falls by about ${Math.round(k.drop * 100)} points after roughly ${k.at} reviews in a session.`
    advice.push(a.advice.why)
    if (a.advice.minutes !== null)
      advice.push(
        `That is about ${a.advice.minutes} minutes at your pace. Break for ${a.advice.breakMinutes} minutes or switch activity.`,
      )
  } else if (k.verdict === 'steady') {
    headline = 'No sign that accuracy falls inside your review sessions.'
    advice.push(a.advice.why)
  } else {
    headline = `Accuracy differs by ${Math.round((k.drop ?? 0) * 100)} points after the best-looking cut-off, but the data cannot separate that from chance yet.`
    advice.push(a.advice.why)
  }
  if (a.warmup.slowStart)
    advice.push(
      'The first few reviews of a session are weaker than the next ones. A short warm-up of easy cards may help.',
    )
  return { headline, advice, caveats }
}

/** One sitting of a review queue, as `/schedule` shows it. */
export interface NextSession {
  /** Card ids for the first sitting, in queue order. */
  cards: number[]
  /** How many more sittings the queue needs at this size (0 when one sitting covers it). */
  furtherSessions: number
  /** The advised size of a sitting, or null when the data does not support one. */
  perSession: number | null
  /** Rough minutes for the first sitting, at the learner's own pace, or null when unknown. */
  minutes: number | null
  breakMinutes: number
  /** Where accuracy starts to fall, when the audit found it. */
  kneeAt: number | null
  /** One line the person reads on the schedule. */
  headline: string
  why: string
}

/**
 * Turn a due queue plus a fatigue audit into the next sitting.
 *
 * The point is that the schedule says something the plain due count cannot: "these 42 cards, about
 * 18 minutes, stop near 30 reviews and break for 5" instead of "42 due". When the audit has no
 * evidence the queue is left whole and the headline says so rather than inventing a limit.
 */
export function planNextSession(queue: readonly number[], audit: FatAudit): NextSession {
  const ids = queue.filter((id, index) => queue.indexOf(id) === index)
  const advised = audit.advice.maxReviews
  const kneeAt = audit.knee.verdict === 'fatigue' ? audit.knee.at : null
  if (advised === null || advised <= 0) {
    return {
      cards: ids,
      furtherSessions: 0,
      perSession: null,
      minutes: audit.advice.minutes,
      breakMinutes: audit.advice.breakMinutes,
      kneeAt,
      headline:
        ids.length === 0
          ? 'Nothing is due right now. The next session is yours to choose.'
          : `${ids.length} card${ids.length === 1 ? '' : 's'} due. ${summarizeFatigue(audit).headline}`,
      why: audit.advice.why,
    }
  }
  const sittings = splitQueue(ids, advised)
  const first = sittings[0] ?? []
  const headline =
    first.length === 0
      ? 'Nothing is due right now. The next session is yours to choose.'
      : `Next session: ${first.length} card${first.length === 1 ? '' : 's'}${
          audit.advice.minutes !== null ? `, about ${audit.advice.minutes} minutes` : ''
        }, then a ${audit.advice.breakMinutes}-minute break.`
  return {
    cards: first,
    furtherSessions: Math.max(0, sittings.length - 1),
    perSession: advised,
    minutes: audit.advice.minutes,
    breakMinutes: audit.advice.breakMinutes,
    kneeAt,
    headline,
    why: audit.advice.why,
  }
}
