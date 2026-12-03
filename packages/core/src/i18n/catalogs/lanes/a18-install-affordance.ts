/**
 * Message keys owned by PLAT-080 rule 3: the app shows its own gentle install
 * affordance at most once per device, and never forces it. Add this lane's keys
 * here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (packages/core/tests/i18n-lanes.test.ts).
 *
 * The offer only appears where the browser offers a real install (the
 * `beforeinstallprompt` event), so the copy never promises a button the phone
 * cannot show.
 */
export const en: Record<string, string> = {
  'install.title': 'Keep Learning HUB on this phone',
  'install.body': 'Opens without the browser bar, and the pages you already saved stay with it.',
  'install.action': 'Add to home screen',
  'install.dismiss': 'Not now',
}

export const ar: Record<string, string> = {
  'install.title': 'احتفظ بـ Learning HUB على هذا الهاتف',
  'install.body': 'يُفتح دون شريط المتصفح، وتبقى الصفحات التي حفظتها معه.',
  'install.action': 'أضف إلى الشاشة الرئيسية',
  'install.dismiss': 'ليس الآن',
}
