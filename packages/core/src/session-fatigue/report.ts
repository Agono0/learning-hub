/** Plain-language reading of a session-fatigue audit. */
import type { FatAudit } from './audit'
import { splitQueue } from './plan'

/**
 * One sentence core chose, in the words core wrote and under the key that carries them in a
 * reader's language (#4012).
 *
 * `text` is not a convenience: MCP, the CLI and the headless server have no catalog, and a surface
 * whose lane has not landed yet must print the sentence rather than a raw key. `params` are the
 * numbers the sentence names, so a translation can write them in its own order and its own plural
 * category instead of receiving a sentence already assembled in English.
 */
export interface FatLine {
  text: string
  key: string
  params?: Record<string, number | string>
}

export interface FatReport {
  headline: string
  advice: string[]
  caveats: string[]
  /** The same three groups as keys, in the same order as the words above. */
  headlineLine: FatLine
  adviceLines: FatLine[]
  caveatLines: FatLine[]
}

/** A line with its key, and its params only when it names a number. */
function line(key: string, text: string, params?: Record<string, number | string>): FatLine {
  return params ? { key, text, params } : { key, text }
}

export function summarizeFatigue(a: FatAudit): FatReport {
  const caveats = [
    'This is a pattern in your own reviews, not an experiment. If you save harder or newer cards for late in a session, that can look like tiredness.',
    'The good-or-better rate is corrected for how often each card is usually answered correctly, but not for everything else (time of day, sleep, topic).',
    'The drop is measured on reviews that were not used to find where it starts, so it is not inflated by picking the worst spot.',
  ]
  const caveatLines = [
    line('sched.fatigue.caveat.pattern', caveats[0]!),
    line('sched.fatigue.caveat.corrected', caveats[1]!),
    line('sched.fatigue.caveat.heldout', caveats[2]!),
  ]
  if (a.truncated) {
    const text = 'Too many reviews or sessions in scope: only the newest were used.'
    caveats.push(text)
    caveatLines.push(line('sched.fatigue.caveat.truncated', text))
  }
  if (a.skipped > 0) {
    const text = `${a.skipped} review(s) with an invalid time or rating were skipped.`
    caveats.push(text)
    caveatLines.push(line('sched.fatigue.caveat.skipped', text, { count: a.skipped }))
  }
  const advice: string[] = []
  const adviceLines: FatLine[] = []
  const k = a.knee
  let headline: string
  let headlineLine: FatLine
  if (a.usableSessions < 6) {
    headline = `Only ${a.usableSessions} session${a.usableSessions === 1 ? '' : 's'} of 15 or more reviews in the last ${a.windowDays} days. Too few to say anything about fatigue.`
    headlineLine = line('sched.fatigue.headline.tooFew', headline, {
      count: a.usableSessions,
      days: a.windowDays,
    })
  } else if (k.verdict === 'fatigue' && k.at !== null && k.drop !== null) {
    headline = `Good-or-better rate falls by about ${Math.round(k.drop * 100)} points after roughly ${k.at} reviews in a session.`
    headlineLine = line('sched.fatigue.headline.fatigue', headline, {
      drop: Math.round(k.drop * 100),
      at: k.at,
    })
    advice.push(a.advice.why)
    adviceLines.push(line(a.advice.whyKey, a.advice.why, a.advice.whyParams))
    if (a.advice.minutes !== null) {
      const text = `That is about ${a.advice.minutes} minutes at your pace. Break for ${a.advice.breakMinutes} minutes or switch activity.`
      advice.push(text)
      adviceLines.push(
        line('sched.fatigue.advice.minutes', text, {
          minutes: a.advice.minutes,
          breakMinutes: a.advice.breakMinutes,
        }),
      )
    }
  } else if (k.verdict === 'steady') {
    headline = 'No sign that your good-or-better rate falls inside your review sessions.'
    headlineLine = line('sched.fatigue.headline.steady', headline)
    advice.push(a.advice.why)
    adviceLines.push(line(a.advice.whyKey, a.advice.why, a.advice.whyParams))
  } else {
    headline = `Good-or-better rate differs by ${Math.round((k.drop ?? 0) * 100)} points after the best-looking cut-off, but the data cannot separate that from chance yet.`
    headlineLine = line('sched.fatigue.headline.chance', headline, {
      drop: Math.round((k.drop ?? 0) * 100),
    })
    advice.push(a.advice.why)
    adviceLines.push(line(a.advice.whyKey, a.advice.why, a.advice.whyParams))
  }
  if (a.warmup.slowStart) {
    const text =
      'The first few reviews of a session are weaker than the next ones. A short warm-up of easy cards may help.'
    advice.push(text)
    adviceLines.push(line('sched.fatigue.advice.warmup', text))
  }
  return { headline, advice, caveats, headlineLine, adviceLines, caveatLines }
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
  /** The key that carries `why` in a reader's language, and the numbers it names. */
  whyKey: string
  whyParams?: Record<string, number>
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
      whyKey: audit.advice.whyKey,
      whyParams: audit.advice.whyParams,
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
    whyKey: audit.advice.whyKey,
    whyParams: audit.advice.whyParams,
  }
}
