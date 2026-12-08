/** Words for the pause pre-check (CAL-005), English and Arabic. Own file, not the shared catalog. */
export type PauseRejectionKey = 'invalid-day' | 'end-before-start' | 'overlaps-existing'

export const PAUSE_PRECHECK_COPY: Record<'en' | 'ar', Record<PauseRejectionKey, string>> = {
  en: {
    'invalid-day': 'Pick real calendar days for the start and the end.',
    'end-before-start': 'The last day cannot come before the first day.',
    'overlaps-existing': 'This pause overlaps one you already have.',
  },
  ar: {
    'invalid-day': 'اختر أياماً صحيحة في التقويم لليوم الأول والأخير.',
    'end-before-start': 'لا يمكن أن يسبق اليوم الأخير اليوم الأول.',
    'overlaps-existing': 'هذه الإجازة تتداخل مع إجازة لديك بالفعل.',
  },
}

export function pauseRejectionText(key: PauseRejectionKey, locale: string): string {
  return PAUSE_PRECHECK_COPY[locale === 'ar' ? 'ar' : 'en'][key]
}
