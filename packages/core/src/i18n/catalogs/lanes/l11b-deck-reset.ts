/**
 * Message keys owned by lane 11b for resetting a deck's settings (spec 10.101 RSD-001).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l11b.reset.label': 'Reset to defaults',
  'l11b.reset.hint':
    'Puts every setting back to the default preset and lists what changes first. Cards, tags and notes are untouched.',
  'l11b.reset.changed':
    '{count, plural, =0 {Nothing differs from the defaults.} one {# setting will change.} other {# settings will change.}}',
  'l11b.reset.row': '{field}: {current} becomes {next}',
  'l11b.reset.undo': 'Undo the reset',
  'l11b.reset.undone': 'Back to the values you had before the reset.',
  'l11b.reset.same': 'This deck already matches the defaults, so there is nothing to reset.',
}

export const ar: Record<string, string> = {
  'l11b.reset.label': 'أعِد إلى الإعدادات الافتراضية',
  'l11b.reset.hint':
    'يُرجع كل إعداد إلى المسبق الافتراضي ويعرض ما سيتغيّر أولًا. البطاقات والوسوم والملاحظات لا تُمسّ.',
  'l11b.reset.changed':
    '{count, plural, zero {لا يختلف شيء عن الافتراضي.} one {سيتغيّر إعداد واحد.} two {سيتغيّران.} few {ستتغيّر # إعدادات.} many {ستتغيّر # إعدادًا.} other {ستتغيّر # إعداد.}}',
  'l11b.reset.row': '{field}: {current} يصبح {next}',
  'l11b.reset.undo': 'تراجع عن الإعادة',
  'l11b.reset.undone': 'عُدت إلى القيم التي كانت قبل الإعادة.',
  'l11b.reset.same': 'هذه المجموعة تطابق الافتراضي أصلًا، فلا شيء لإعادته.',
}
