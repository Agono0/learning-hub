/**
 * Message keys owned by lane a16 for settings discoverability (spec 16.72, DPT-001 to DPT-008).
 * Add this lane's keys here, in both locales, and nowhere else: no other lane edits this file, so
 * parallel PRs never conflict on the catalog. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'a11y.home.title': 'Accessibility settings',
  'a11y.home.intro': 'Every setting that changes how the app looks, moves, sounds or reads.',
  'a11y.home.search': 'Search settings',
  'a11y.home.resetGroup': 'Reset this group',
  'a11y.home.noMatch': 'No setting matches that word. Try a shorter word, or browse the groups.',
  'a11y.group.vision': 'Vision',
  'a11y.group.motion': 'Motion',
  'a11y.group.hearing': 'Hearing',
  'a11y.group.input': 'Input',
  'a11y.group.reading': 'Reading',
  'a11y.state.on': 'On',
  'a11y.state.off': 'Off',
  'a11y.state.choice': 'Chosen value',
  'a11y.state.value': 'Current value',
  'a11y.default': 'Default: {value}',
  'a11y.resetOne': 'Reset this setting',
  'a11y.follow.on': 'Following the system',
  'a11y.follow.off': 'Set here, not following the system',
  'a11y.follow.systemChanged': 'The system setting changed, and this setting follows it.',
  'a11y.summary.one': 'One setting changed. Undo for a few seconds.',
  'a11y.summary.many': '{count} settings changed. Undo for a few seconds.',
  'a11y.summary.undo': 'Undo',
  'a11y.summary.expired': 'The undo window has passed.',
}

export const ar: Record<string, string> = {
  'a11y.home.title': 'إعدادات الوصول',
  'a11y.home.intro': 'كل إعداد يغيّر شكل التطبيق أو حركته أو صوته أو طريقة قراءته.',
  'a11y.home.search': 'ابحث في الإعدادات',
  'a11y.home.resetGroup': 'إعادة ضبط هذه المجموعة',
  'a11y.home.noMatch': 'لا يوجد إعداد يطابق هذه الكلمة. جرّب كلمة أقصر، أو تصفّح المجموعات.',
  'a11y.group.vision': 'الرؤية',
  'a11y.group.motion': 'الحركة',
  'a11y.group.hearing': 'السمع',
  'a11y.group.input': 'الإدخال',
  'a11y.group.reading': 'القراءة',
  'a11y.state.on': 'مُشغَّل',
  'a11y.state.off': 'متوقف',
  'a11y.state.choice': 'قيمة مختارة',
  'a11y.state.value': 'القيمة الحالية',
  'a11y.default': 'الافتراضي: {value}',
  'a11y.resetOne': 'إعادة ضبط هذا الإعداد',
  'a11y.follow.on': 'يتبع إعداد النظام',
  'a11y.follow.off': 'مضبوط هنا، ولا يتبع النظام',
  'a11y.follow.systemChanged': 'تغيّر إعداد النظام، وهذا الإعداد يتبعه.',
  'a11y.summary.one': 'تغيّر إعداد واحد. يمكنك التراجع لثوانٍ.',
  'a11y.summary.many': 'تغيّرت {count} إعدادات. يمكنك التراجع لثوانٍ.',
  'a11y.summary.undo': 'تراجع',
  'a11y.summary.expired': 'انتهت مدة التراجع.',
}
