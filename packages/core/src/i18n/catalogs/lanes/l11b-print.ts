/**
 * Message keys owned by lane 11b for the print view (spec 10.104 PRK-001).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l11b.print.deck': '{name}',
  'l11b.print.filter': 'filtered: {filter}',
  'l11b.print.count': '{count, plural, =0 {no cards} one {# card} other {# cards}}',
  'l11b.print.date': 'printed {date}',
  'l11b.print.layout.pairs': 'Front and back side by side',
  'l11b.print.layout.duplex': 'Fronts, then backs (for duplex)',
  'l11b.print.print': 'Print',
  'l11b.print.empty': 'Nothing matches this selection, so there is nothing to print.',
  'l11b.print.err': 'The cards could not be read, so nothing was laid out for printing.',
  'l11b.print.menu': 'Print cards',
  'l11b.export.label': 'Exporting this deck',
  'l11b.export.hint':
    'While this is off the deck cannot leave as a file and will not print as a sheet to pass on. Your own cards stay yours to study.',
  'l11b.export.allowed': 'Can be exported',
  'l11b.export.refused': 'Cannot be exported',
  'l11b.print.refused':
    'This deck came from a channel that does not allow export, so it cannot be printed as a sheet to pass on. Your own cards print freely.',
}

export const ar: Record<string, string> = {
  'l11b.print.deck': '{name}',
  'l11b.print.filter': 'بمرشّح: {filter}',
  'l11b.print.count':
    '{count, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}}',
  'l11b.print.date': 'طُبعت في {date}',
  'l11b.print.layout.pairs': 'الوجه والظهر جنبًا إلى جنب',
  'l11b.print.layout.duplex': 'الوجوه ثم الظهور (للطباعة المزدوجة)',
  'l11b.print.print': 'اطبع',
  'l11b.print.empty': 'لا شيء يطابق هذا الاختيار، فلا شيء للطباعة.',
  'l11b.print.err': 'تعذّرت قراءة البطاقات، فلم يُهيَّأ شيء للطباعة.',
  'l11b.print.menu': 'اطبع البطاقات',
  'l11b.export.label': 'تصدير هذه المجموعة',
  'l11b.export.hint':
    'ما دام هذا مغلقًا فلا تخرج المجموعة كملف ولا تُطبع كورقة تُمرَّر لغيرك. وبطاقاتك أنت تبقى لك للدراسة.',
  'l11b.export.allowed': 'يمكن تصديرها',
  'l11b.export.refused': 'لا يمكن تصديرها',
  'l11b.print.refused':
    'هذه المجموعة وصلت من قناة لا تسمح بالتصدير، فلا تُطبع كورقة تُمرَّر لغيرك. أما بطاقاتك أنت فتُطبع بحرية.',
}
