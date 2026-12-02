/**
 * A decision is recorded with its reason, not just its outcome (spec 22.21, REL-2304).
 *
 * The reason set is fixed: a new reason is added to the set rather than written as free text (rule 1).
 * A record holds the outcome and the reason as two separate fields (rule 2), and a suppression with no
 * reason is refused, so "not delivered" is never unexplained (rule 3). Reason codes are stable and are
 * shown to support in words (rule 4), and those words exist in both app languages (rule 5). A reason
 * never guesses at a person and none implies intent (rule 6).
 */

export const DELIVERY_OUTCOMES = ['delivered', 'suppressed', 'failed'] as const
export type DeliveryOutcome = (typeof DELIVERY_OUTCOMES)[number]

export const DELIVERY_REASONS = [
  'quiet-hours',
  'daily-cap-reached',
  'duplicate-within-window',
  'channel-unavailable',
  'no-pending-work',
  'user-disabled-channel',
  'delivery-error',
] as const
export type DeliveryReason = (typeof DELIVERY_REASONS)[number]

/** Rule 5: the words support reads out, in English and Arabic. */
export const REASON_WORDS: Readonly<Record<DeliveryReason, { en: string; ar: string }>> = {
  'quiet-hours': {
    en: 'It was inside the quiet hours you set.',
    ar: 'كان ذلك داخل ساعات الهدوء التي حددتها.',
  },
  'daily-cap-reached': {
    en: 'The daily limit for notifications was reached.',
    ar: 'تم الوصول إلى الحد اليومي للإشعارات.',
  },
  'duplicate-within-window': {
    en: 'A similar notification was already sent a short time before.',
    ar: 'أُرسل إشعار مشابه قبل ذلك بوقت قصير.',
  },
  'channel-unavailable': {
    en: 'The channel was not available on this device.',
    ar: 'لم تكن القناة متاحة على هذا الجهاز.',
  },
  'no-pending-work': {
    en: 'There was nothing due to remind you about.',
    ar: 'لم يكن هناك ما يستحق التذكير به.',
  },
  'user-disabled-channel': {
    en: 'You had turned this channel off.',
    ar: 'كنت قد أوقفت هذه القناة.',
  },
  'delivery-error': {
    en: 'The delivery failed before it reached the device.',
    ar: 'فشل الإرسال قبل أن يصل إلى الجهاز.',
  },
}

export interface DeliveryRecord {
  readonly deliveryId: string
  readonly outcome: DeliveryOutcome
  readonly reason: DeliveryReason
}

/** Rules 2 and 3: outcome and reason are separate, and a suppression always names a reason. */
export function recordDelivery(input: {
  readonly deliveryId: string
  readonly outcome: DeliveryOutcome
  readonly reason?: string
}): DeliveryRecord {
  if (!(DELIVERY_OUTCOMES as readonly string[]).includes(input.outcome)) {
    throw new Error('an unknown delivery outcome')
  }
  const reason = input.reason
  if (!reason || !(DELIVERY_REASONS as readonly string[]).includes(reason)) {
    throw new Error('a delivery record carries a reason from the fixed set')
  }
  return {
    deliveryId: input.deliveryId,
    outcome: input.outcome,
    reason: reason as DeliveryReason,
  }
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

/** Rule 4: the words support reads out for a record, in the reader's language. */
export function reasonWords(record: DeliveryRecord, language: 'en' | 'ar'): string {
  return REASON_WORDS[record.reason][language]
}
