/**
 * Responder rules (spec 26-local-sync-device-discovery: DISC-006, DISC-009, DISC-071).
 *
 * A responder answers only for records it owns, suppresses answers the asker already has, and
 * never multicasts an error.
 *
 * Rules encoded here:
 * - Only authoritative records answer; cached records never do (DISC-006 rule 1).
 * - Matching is name plus type unless the query is ANY, and class unless the query class is ANY
 *   (DISC-006 rule 2).
 * - Known-answer suppression: no answer when the query already carries the record with a TTL at
 *   least half of ours; a stale known answer still gets a reply so the cache refreshes before
 *   expiry (DISC-006 rule 5).
 * - No error response is ever produced here; absence is silence (DISC-006 rules 4 and 6).
 * - Unrelated questions never reach this code path, because the question name is the app service
 *   type or an instance under it (DISC-071 rule 1).
 */
import { SERVICE_TYPE } from './constants'
import type { DnsQuestion, DnsResourceRecord } from './wire'
import {
  questionMatchesClass,
  questionMatchesType,
  recordTypeCode,
  rdataFingerprint,
} from './wire-utils'

/** True when the name belongs to this app's service type (DISC-071 rule 1). */
export function isOwnedName(name: string): boolean {
  const lower = name.toLowerCase()
  return lower === SERVICE_TYPE || lower.endsWith(`.${SERVICE_TYPE}`)
}

/** True when a question asks about a name this device can answer for. */
export function isOwnedQuestion(question: DnsQuestion): boolean {
  return isOwnedName(question.name)
}

/** True when a question's name, type and class match a record (DISC-006 rule 2). */
export function questionMatchesRecord(question: DnsQuestion, record: DnsResourceRecord): boolean {
  if (question.name.toLowerCase() !== record.name.toLowerCase()) return false
  if (!questionMatchesType(question, recordTypeCode(record))) return false
  return questionMatchesClass(question, record.class ?? 1)
}

/**
 * Known-answer suppression (DISC-006 rule 5). The answer is suppressed only when the query
 * carries the same record with a TTL of at least half the true value.
 */
export function suppressedByKnownAnswer(
  record: DnsResourceRecord,
  knownAnswers: DnsResourceRecord[],
): boolean {
  const fingerprint = rdataFingerprint(record)
  return knownAnswers.some((known) => {
    if (known.name.toLowerCase() !== record.name.toLowerCase()) return false
    if (recordTypeCode(known) !== recordTypeCode(record)) return false
    if ((known.class ?? 1) !== (record.class ?? 1)) return false
    if (rdataFingerprint(known) !== fingerprint) return false
    return known.ttl * 2 >= record.ttl
  })
}

/**
 * The answer set for a query: owned records that match, minus anything the asker already holds.
 * A TTL-0 goodbye is never suppressed, because the asker is telling us it is leaving, not asking.
 */
export function answersFor(
  question: DnsQuestion,
  owned: DnsResourceRecord[],
  knownAnswers: DnsResourceRecord[] = [],
): DnsResourceRecord[] {
  if (!isOwnedQuestion(question)) return []
  return owned.filter(
    (record) =>
      questionMatchesRecord(question, record) && !suppressedByKnownAnswer(record, knownAnswers),
  )
}

/** Additionals worth attaching to an SRV answer so a resolve needs no second query. */
export function additionalsFor(
  answer: DnsResourceRecord,
  owned: DnsResourceRecord[],
): DnsResourceRecord[] {
  if (answer.data.type !== 'SRV') return []
  const target = answer.data.target.toLowerCase()
  return owned.filter((record) => record.name.toLowerCase() === target)
}

/**
 * SRV target selection: lower priority wins; equal priority is spread by weight, never by
 * arrival order (DISC-009 rule 3).
 */
export function selectSrvTarget(
  records: DnsResourceRecord[],
  random: () => number = Math.random,
): DnsResourceRecord | undefined {
  const srvs = records.filter((record) => record.data.type === 'SRV')
  if (srvs.length === 0) return undefined
  const bestPriority = Math.min(
    ...srvs.map((record) => (record.data as { priority: number }).priority),
  )
  const candidates = srvs.filter(
    (record) => (record.data as { priority: number }).priority === bestPriority,
  )
  const totalWeight = candidates.reduce(
    (sum, record) => sum + (record.data as { weight: number }).weight,
    0,
  )
  if (totalWeight <= 0) return candidates[0]
  let ticket = random() * totalWeight
  for (const candidate of candidates) {
    ticket -= (candidate.data as { weight: number }).weight
    if (ticket < 0) return candidate
  }
  return candidates[candidates.length - 1]
}
