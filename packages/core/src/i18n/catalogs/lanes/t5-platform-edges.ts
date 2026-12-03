/**
 * Message keys owned by lane T5 (platform edges and device matrix): the designer focus manager
 * (DSG-300) and the focus clock (AMB-3005). Add this lane's keys here, in both locales, and
 * nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'designer.focus.skipToWidgets': 'Skip to widgets',
  'designer.focus.moved': 'Focus moved to {title}',
  'focus.clock.label': 'Time remaining {time}',
}

export const ar: Record<string, string> = {
  'designer.focus.skipToWidgets': 'تخطَّ إلى الودجات',
  'designer.focus.moved': 'انتقل التركيز إلى {title}',
  'focus.clock.label': 'الوقت المتبقي {time}',
}
