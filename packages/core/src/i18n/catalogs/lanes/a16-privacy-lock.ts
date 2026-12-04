/**
 * Message keys owned by spec 16.28 LKS-001 (app lock) and 16.59 TMP-004 (its delay). Add this lane's
 * keys here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'privacy.lock.title': 'App lock',
  'privacy.lock.neverNote': 'The app stays unlocked until you close it.',
  'privacy.lock.delay.off': 'Off',
  'privacy.lock.delay.immediately': 'Immediately',
  'privacy.lock.delay.1m': 'After 1 minute',
  'privacy.lock.delay.5m': 'After {minutes} minutes',
  'privacy.lock.delay.15m': 'After {minutes} minutes',
  'privacy.lock.delay.never': 'Never',
}

export const ar: Record<string, string> = {
  'privacy.lock.title': 'قفل التطبيق',
  'privacy.lock.neverNote': 'يبقى التطبيق غير مقفل حتى تغلقه.',
  'privacy.lock.delay.off': 'إيقاف',
  'privacy.lock.delay.immediately': 'فورًا',
  'privacy.lock.delay.1m': 'بعد دقيقة',
  'privacy.lock.delay.5m': 'بعد {minutes} دقائق',
  'privacy.lock.delay.15m': 'بعد {minutes} دقيقة',
  'privacy.lock.delay.never': 'أبدًا',
}
