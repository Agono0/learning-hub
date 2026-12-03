/**
 * Message keys owned by the retrieval forgetting page (spec 55, RFG-101 rule 4: a failed deck list is
 * visible to the user). Add this lane's keys here, in both locales, and nowhere else. Keys must be unique
 * across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'rfg.decks.error': 'The deck list could not be loaded, so only All decks is available.',
  'rfg.decks.retry': 'Try the deck list again',
}

export const ar: Record<string, string> = {
  'rfg.decks.error': 'تعذّر تحميل قائمة الأطقم، لذلك الخيار المتاح الآن هو كل الأطقم.',
  'rfg.decks.retry': 'أعد المحاولة مع قائمة الأطقم',
}
