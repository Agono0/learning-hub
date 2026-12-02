/**
 * A decision is recorded with its reason, not just its outcome (spec 22.21, REL-2304).
 *
 * The reason a notification was not delivered is the delivery decision the policy already made: the
 * ledger at `/api/notifications/log` writes one `DELIVERY_DECISIONS` code per row. This module reads
 * that vocabulary rather than defining a second one, so a suppressed row has exactly one name
 * wherever it is read (rule 1). A record keeps the outcome and the reason as separate fields
 * (rule 2), and a suppression that names no decision is refused, so "not delivered" is never
 * unexplained (rule 3). Reason codes are stable and are shown in words (rule 4), and the words exist
 * in both app languages here, beside the codes rather than inside the module that defines them
 * (rule 5). A reason never guesses at a person and none implies intent (rule 6).
 */
import {
  DELIVERY_DECISION_REASON,
  DELIVERY_DECISIONS,
  type DeliveryDecision,
} from '../notification-center'

export const DELIVERY_OUTCOMES = ['delivered', 'suppressed', 'failed'] as const
export type DeliveryOutcome = (typeof DELIVERY_OUTCOMES)[number]

/** A delivery error is the one reason the ledger cannot express: the row is written before the send. */
export const DELIVERY_ERROR_REASON = 'delivery-error'

/** Rule 1: the reason codes are the ledger's decision codes, plus the failure code above. */
export const DELIVERY_REASONS = [...DELIVERY_DECISIONS, DELIVERY_ERROR_REASON] as const
export type DeliveryReason = (typeof DELIVERY_REASONS)[number]

/** Rule 2: the decision decides the outcome; a caller never states both independently. */
export function decisionOutcome(decision: DeliveryDecision): DeliveryOutcome {
  return decision === 'deliver' ? 'delivered' : 'suppressed'
}

/**
 * Rule 5: the words the reader sees, in English and Arabic, keyed by the ledger's decision codes.
 * The English is the wording the history feed already shows, so the two surfaces cannot drift.
 */
export const REASON_WORDS: Readonly<Record<DeliveryReason, { en: string; ar: string }>> = {
  deliver: { en: DELIVERY_DECISION_REASON.deliver, ar: 'تم التسليم' },
  suppress_master: {
    en: DELIVERY_DECISION_REASON.suppress_master,
    ar: 'الإشعارات موقوفة',
  },
  suppress_dnd: {
    en: DELIVERY_DECISION_REASON.suppress_dnd,
    ar: 'كان وضع عدم الإزعاج مفعّلًا',
  },
  suppress_quiet_hours: {
    en: DELIVERY_DECISION_REASON.suppress_quiet_hours,
    ar: 'ساعات الهدوء (حماية النوم)',
  },
  suppress_channel: {
    en: DELIVERY_DECISION_REASON.suppress_channel,
    ar: 'كنت قد أوقفت هذه القناة',
  },
  suppress_channel_hours: {
    en: DELIVERY_DECISION_REASON.suppress_channel_hours,
    ar: 'خارج ساعات هذه القناة المسموح بها',
  },
  suppress_cap: {
    en: DELIVERY_DECISION_REASON.suppress_cap,
    ar: 'تم الوصول إلى الحد اليومي للإشعارات',
  },
  [DELIVERY_ERROR_REASON]: {
    en: 'The delivery failed before it reached the device.',
    ar: 'فشل الإرسال قبل أن يصل إلى الجهاز.',
  },
}

export interface DeliveryRecord {
  readonly deliveryId: string
  readonly outcome: DeliveryOutcome
  readonly reason: DeliveryReason
}

/**
 * Rules 2 and 3: the record is built from the decision, so a suppression always names its reason and
 * an outcome can never disagree with the decision that produced it.
 */
export function recordDelivery(input: {
  readonly deliveryId: string
  readonly decision: string
  /** The send was attempted and failed after the row was written. */
  readonly failed?: boolean
}): DeliveryRecord {
  const decision = input.decision as DeliveryDecision
  if (!(DELIVERY_DECISIONS as readonly string[]).includes(input.decision)) {
    throw new Error('a delivery record carries a decision from the fixed set')
  }
  if (input.failed === true) {
    if (decision !== 'deliver') throw new Error('only a delivered decision can fail after the fact')
    return { deliveryId: input.deliveryId, outcome: 'failed', reason: DELIVERY_ERROR_REASON }
  }
  return { deliveryId: input.deliveryId, outcome: decisionOutcome(decision), reason: decision }
}

/** Rule 7: every reason code has words, in both languages, so no code renders as nothing. */
export function reasonCoverage(): readonly string[] {
  return DELIVERY_REASONS.filter((reason) => {
    const words = REASON_WORDS[reason]
    return !words || words.en.trim().length === 0 || words.ar.trim().length === 0
  })
}

/** Rule 6: no reason text implies what the person meant or wanted. */
export function reasonsImplyingIntent(): readonly string[] {
  const intentWords = /\b(wanted|ignored|chose not|preferred|decided not)\b/i
  return DELIVERY_REASONS.filter((reason) => intentWords.test(REASON_WORDS[reason].en))
}

/** Rule 4: the words a reader sees for a record, in the reader's language. */
export function reasonWords(record: DeliveryRecord, language: 'en' | 'ar'): string {
  return REASON_WORDS[record.reason][language]
}

/** The words for a raw decision code, for a surface that has not built a record. */
export function decisionWords(decision: DeliveryDecision, language: 'en' | 'ar'): string {
  return REASON_WORDS[decision][language]
}
