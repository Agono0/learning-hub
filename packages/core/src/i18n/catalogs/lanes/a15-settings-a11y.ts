/**
 * Message keys owned by lane A15 (spec 13 settings and i18n, spec 16 mobile and accessibility). Add
 * this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'ui.toggle.on': 'On',
  'ui.toggle.off': 'Off',
}

export const ar: Record<string, string> = {
  'ui.toggle.on': 'مفعّل',
  'ui.toggle.off': 'متوقف',
}
