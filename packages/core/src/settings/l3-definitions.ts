/**
 * Settings added by lane L3 (spec 13): calendar and region (CAL-001 to
 * CAL-004, SET-036, SET-037) and appearance (SET-021 to SET-027).
 *
 * Declared here and spread onto the registry at its tail so the registry
 * file stays a one-line edit for this lane. Everything the UI shows comes
 * from these declarations: label and description keys, option lists, the
 * default and the scope.
 *
 * Choices worth knowing:
 * - "auto" is a real value for week start, weekend, date and time format. It
 *   means "follow the locale", so a fresh install never needs a hard-coded
 *   Arabic or English default.
 * - Account scope for things a person would want on every device (time zone
 *   is the one exception that is device-flavoured, but the spec keeps it
 *   with the account and asks before moving it on travel).
 * - Device scope for what depends on the screen in front of you: editor
 *   width, motion, transparency and contrast (SET-004).
 * - The theme (SET-020) and accent (SET-023) already live in the palette
 *   system (`ThemeSync`, `lh-palette`) and are not duplicated here.
 */
import type { SettingDef } from './registry'

/** Option catalog key: `<label key without .label>.option.<value>`. */
export function optionKey(def: Pick<SettingDef, 'labelKey'>, option: string): string {
  return `${def.labelKey.replace(/\.label$/, '')}.option.${option}`
}

export const L3_SETTING_DEFS: readonly SettingDef[] = [
  {
    id: 'calendar.week-start',
    section: 'language',
    labelKey: 'settings.calendar.weekStart.label',
    descriptionKey: 'settings.calendar.weekStart.description',
    type: 'enum',
    options: ['auto', 'sat', 'sun', 'mon'],
    default: 'auto',
    scope: 'account',
    apply: 'live',
    keywords: { en: ['monday', 'sunday', 'saturday', 'first day'], ar: ['بداية الأسبوع', 'السبت'] },
  },
  {
    id: 'calendar.weekend-auto',
    section: 'language',
    labelKey: 'settings.calendar.weekendAuto.label',
    descriptionKey: 'settings.calendar.weekendAuto.description',
    type: 'boolean',
    default: true,
    scope: 'account',
    apply: 'live',
  },
  {
    id: 'calendar.weekend',
    section: 'language',
    labelKey: 'settings.calendar.weekend.label',
    descriptionKey: 'settings.calendar.weekend.description',
    type: 'string-list',
    default: ['sat', 'sun'],
    scope: 'account',
    apply: 'live',
    keywords: { en: ['rest days', 'friday'], ar: ['عطلة', 'الجمعة'] },
  },
  {
    id: 'calendar.timezone',
    section: 'language',
    labelKey: 'settings.calendar.timezone.label',
    descriptionKey: 'settings.calendar.timezone.description',
    type: 'string',
    // Empty means "follow this device". A stored id that stops being valid also reads as the device zone.
    default: '',
    scope: 'account',
    apply: 'live',
    keywords: { en: ['time zone', 'timezone', 'travel'], ar: ['المنطقة الزمنية', 'سفر'] },
  },
  {
    id: 'calendar.day-start-hour',
    section: 'study',
    labelKey: 'settings.calendar.dayStart.label',
    descriptionKey: 'settings.calendar.dayStart.description',
    type: 'number',
    default: 0,
    min: 0,
    max: 6,
    scope: 'account',
    apply: 'live',
    keywords: { en: ['night owl', 'late night', 'midnight'], ar: ['سهر', 'منتصف الليل'] },
  },
  {
    id: 'calendar.hijri',
    section: 'language',
    labelKey: 'settings.calendar.hijri.label',
    descriptionKey: 'settings.calendar.hijri.description',
    type: 'enum',
    options: ['off', 'umalqura', 'civil', 'tbla'],
    default: 'off',
    scope: 'account',
    apply: 'live',
    keywords: { en: ['islamic', 'umm al-qura', 'ramadan'], ar: ['هجري', 'أم القرى', 'رمضان'] },
  },
  {
    id: 'calendar.date-format',
    section: 'language',
    labelKey: 'settings.calendar.dateFormat.label',
    descriptionKey: 'settings.calendar.dateFormat.description',
    type: 'enum',
    options: ['auto', 'dmy', 'mdy', 'ymd'],
    default: 'auto',
    scope: 'account',
    apply: 'live',
  },
  {
    id: 'calendar.time-format',
    section: 'language',
    labelKey: 'settings.calendar.timeFormat.label',
    descriptionKey: 'settings.calendar.timeFormat.description',
    // The two clock conventions, declared once here: the description and the two option labels
    // name them, and no catalog value carries the digits (LAN-003).
    descriptionParams: { first: 12, second: 24 },
    optionParams: { '12h': { hours: 12 }, '24h': { hours: 24 } },
    type: 'enum',
    options: ['auto', '12h', '24h'],
    default: 'auto',
    scope: 'account',
    apply: 'live',
  },
  {
    id: 'appearance.accent',
    section: 'appearance',
    labelKey: 'settings.appearance.accent.label',
    descriptionKey: 'settings.appearance.accent.description',
    type: 'string',
    default: 'indigo',
    // Account scope: the spec says the choice follows the person (THM-003 rule 4).
    scope: 'account',
    apply: 'live',
    keywords: {
      en: ['accent', 'colour', 'color', 'highlight'],
      ar: ['اللون', 'لون التمييز', 'التمييز'],
    },
  },
  {
    id: 'appearance.contrast-level',
    section: 'appearance',
    labelKey: 'settings.appearance.contrastLevel.label',
    descriptionKey: 'settings.appearance.contrastLevel.description',
    type: 'enum',
    options: ['aa', 'aaa'],
    default: 'aa',
    // Account scope: the spec says the chosen level follows the person, and the
    // OS high-contrast flag still overrides it while it is on (ACC-022 rule 4).
    scope: 'account',
    apply: 'live',
    keywords: {
      en: ['contrast', 'accessibility', 'WCAG', 'AAA'],
      ar: ['التباين', 'إمكانية الوصول', 'AAA'],
    },
  },
  {
    id: 'appearance.font-scale',
    section: 'appearance',
    labelKey: 'settings.appearance.fontScale.label',
    descriptionKey: 'settings.appearance.fontScale.description',
    type: 'enum',
    options: ['small', 'default', 'large', 'xlarge'],
    default: 'default',
    scope: 'account',
    apply: 'live',
    keywords: { en: ['text size', 'zoom', 'bigger'], ar: ['حجم الخط', 'تكبير'] },
  },
  {
    id: 'appearance.arabic-face',
    section: 'appearance',
    labelKey: 'settings.appearance.arabicFace.label',
    descriptionKey: 'settings.appearance.arabicFace.description',
    type: 'enum',
    options: ['plex', 'naskh', 'system'],
    default: 'plex',
    // Per device on purpose: the same choice renders differently on another
    // device, so syncing it would move a rendering decision across machines
    // that cannot honour it (THM-004 rule 2).
    scope: 'device',
    apply: 'live',
    keywords: {
      en: ['arabic font', 'typeface', 'naskh', 'diacritics'],
      ar: ['خط عربي', 'الخط', 'نسخ', 'التشكيل'],
    },
  },
  {
    id: 'appearance.editor-width',
    section: 'appearance',
    labelKey: 'settings.appearance.editorWidth.label',
    descriptionKey: 'settings.appearance.editorWidth.description',
    type: 'enum',
    options: ['narrow', 'default', 'wide', 'full'],
    default: 'default',
    scope: 'device',
    apply: 'live',
    keywords: { en: ['line length', 'page width'], ar: ['عرض المحرر'] },
  },
  {
    id: 'appearance.reduced-motion',
    section: 'appearance',
    labelKey: 'settings.appearance.reducedMotion.label',
    descriptionKey: 'settings.appearance.reducedMotion.description',
    type: 'enum',
    options: ['system', 'reduce', 'allow'],
    default: 'system',
    scope: 'device',
    apply: 'live',
    keywords: { en: ['animation', 'motion sickness'], ar: ['حركة', 'رسوم متحركة'] },
  },
  {
    id: 'appearance.reduced-transparency',
    section: 'appearance',
    labelKey: 'settings.appearance.reducedTransparency.label',
    descriptionKey: 'settings.appearance.reducedTransparency.description',
    type: 'enum',
    options: ['system', 'on', 'off'],
    default: 'system',
    scope: 'device',
    apply: 'live',
    keywords: { en: ['blur', 'glass', 'solid'], ar: ['شفافية', 'ضبابية'] },
  },
  {
    id: 'appearance.increased-contrast',
    section: 'appearance',
    labelKey: 'settings.appearance.increasedContrast.label',
    descriptionKey: 'settings.appearance.increasedContrast.description',
    type: 'enum',
    options: ['system', 'on', 'off'],
    default: 'system',
    scope: 'device',
    apply: 'live',
    keywords: { en: ['high contrast', 'low vision'], ar: ['تباين عالٍ', 'ضعف البصر'] },
  },
  {
    // #5906: the a11y spec's caption toggle, which had no live home. Account scope because a
    // reader who wants captions wants them on every device; `system` carries a reason because no
    // browser exposes a caption preference, so that option cannot read anything.
    id: 'appearance.captions',
    section: 'appearance',
    labelKey: 'settings.appearance.captions.label',
    descriptionKey: 'settings.appearance.captions.description',
    type: 'enum',
    options: ['system', 'on', 'off'],
    default: 'system',
    scope: 'account',
    apply: 'live',
    optionLabelKeys: {
      system: 'settings.appearance.captions.option.system',
      on: 'settings.appearance.captions.option.on',
      off: 'settings.appearance.captions.option.off',
    },
    optionReasons: { system: 'settings.appearance.captions.systemUnavailable' },
    keywords: { en: ['captions', 'subtitles', 'deaf'], ar: ['ترجمة', 'نص', 'صمم'] },
  },
  {
    // #5906: screen-reader hints, also without a live home until now. Device scope: what a reader
    // needs on their own device, not on every device they sign in on.
    id: 'appearance.sr-hints',
    section: 'appearance',
    labelKey: 'settings.appearance.srHints.label',
    descriptionKey: 'settings.appearance.srHints.description',
    type: 'boolean',
    default: true,
    scope: 'device',
    apply: 'live',
    keywords: { en: ['screen reader', 'hints', 'voiceover'], ar: ['قارئ الشاشة', 'تلميحات'] },
  },
  {
    // The Android WebView's rendering path (Settings → Appearance). Device scope
    // because the two levers are per-view on one device, and `apply: 'live'`
    // because both setters take effect on the next frame with no reload.
    id: 'appearance.gpu-acceleration',
    section: 'appearance',
    labelKey: 'settings.appearance.gpuAcceleration.label',
    descriptionKey: 'settings.appearance.gpuAcceleration.description',
    type: 'boolean',
    default: true,
    scope: 'device',
    apply: 'live',
    keywords: {
      en: ['gpu', 'hardware acceleration', 'smooth scrolling', 'webview', 'performance', 'lag'],
      ar: ['تسريع', 'وحدة الرسوميات', 'تمرير', 'أداء', 'تهنيج'],
    },
  },
  {
    id: 'appearance.landing-page',
    section: 'appearance',
    labelKey: 'settings.appearance.landingPage.label',
    descriptionKey: 'settings.appearance.landingPage.description',
    type: 'enum',
    options: ['today', 'planner', 'last_visited'],
    default: 'today',
    scope: 'account',
    apply: 'reload',
    requiresReload: true,
    keywords: { en: ['home', 'start page', 'open on'], ar: ['الصفحة الرئيسية', 'بداية'] },
  },
]
