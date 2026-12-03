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
  'l11b.print.pagesheet.empty': 'This page has no text, so the sheet carries only its name.',
  'l11b.print.print': 'Print or save as PDF',
  'l11b.print.empty': 'Nothing matches this selection, so there is nothing to print.',
  'l11b.print.err': 'The cards could not be read, so nothing was laid out for printing.',
  'l11b.print.menu': 'Print cards',
  'l11b.print.page': 'page {page} of {total}',
  'l11b.print.side.fronts': 'fronts · page {page} of {total}',
  'l11b.print.side.backs': 'backs · page {page} of {total}',
  'l11b.print.sheet': '{pages, plural, one {# sheet} other {# sheets}} · {paper}',
  'l11b.print.partial':
    'the first {shown} of {total} cards; the rest of the deck is not on this sheet',
  'l11b.print.longcard':
    '{count, plural, one {one card is longer than a sheet and prints on a sheet of its own} other {# cards are longer than a sheet and print on sheets of their own}}',
  'l11b.print.image': 'image',
  'l11b.print.range.from': 'from sheet',
  'l11b.print.range.to': 'to sheet',
  'l11b.print.range.number': 'Sheet numbers are whole numbers.',
  'l11b.print.range.empty-document': 'This document has no sheets, so there is nothing to print.',
  'l11b.print.range.invalid':
    'The document has {pages, plural, one {# sheet} other {# sheets}}; that range is not on it.',
  'l11b.print.range.passes':
    '{sheets, plural, one {# sheet} other {# sheets}} in {passes, plural, one {# pass} other {# passes}} of up to {perPass} sheets each.',
}

export const ar: Record<string, string> = {
  'l11b.print.deck': '{name}',
  'l11b.print.filter': 'بمرشّح: {filter}',
  'l11b.print.count':
    '{count, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}}',
  'l11b.print.date': 'طُبعت في {date}',
  'l11b.print.layout.pairs': 'الوجه والظهر جنبًا إلى جنب',
  'l11b.print.layout.duplex': 'الوجوه ثم الظهور (للطباعة المزدوجة)',
  'l11b.print.pagesheet.empty': 'لا نص في هذه الصفحة، فالورقة تحمل اسمها وحده.',
  'l11b.print.print': 'اطبع أو احفظ PDF',
  'l11b.print.empty': 'لا شيء يطابق هذا الاختيار، فلا شيء للطباعة.',
  'l11b.print.err': 'تعذّرت قراءة البطاقات، فلم يُهيَّأ شيء للطباعة.',
  'l11b.print.menu': 'اطبع البطاقات',
  'l11b.print.page': 'صفحة {page} من {total}',
  'l11b.print.side.fronts': 'الوجوه · صفحة {page} من {total}',
  'l11b.print.side.backs': 'الظهور · صفحة {page} من {total}',
  'l11b.print.sheet':
    '{pages, plural, zero {بلا صفحات} one {صفحة واحدة} two {صفحتان} few {# صفحات} many {# صفحة} other {# صفحة}} · {paper}',
  'l11b.print.partial': 'أول {shown} من {total} بطاقة؛ بقية المجموعة ليست على هذه الورقة',
  'l11b.print.longcard':
    '{count, plural, zero {لا بطاقات أطول من صفحة} one {بطاقة واحدة أطول من صفحة وتُطبع على صفحة خاصة} two {بطاقتان أطول من صفحة وتُطبعان على صفحتين خاصتين} few {# بطاقات أطول من صفحة وتُطبع كل واحدة على صفحة خاصة} many {# بطاقة أطول من صفحة وتُطبع كل واحدة على صفحة خاصة} other {# بطاقة أطول من صفحة وتُطبع كل واحدة على صفحة خاصة}}',
  'l11b.print.image': 'صورة',
  'l11b.print.range.from': 'من الورقة',
  'l11b.print.range.to': 'إلى الورقة',
  'l11b.print.range.number': 'أرقام الأوراق أعداد صحيحة.',
  'l11b.print.range.empty-document': 'هذا المستند بلا أوراق، فلا شيء للطباعة.',
  'l11b.print.range.invalid':
    'المستند يحمل {pages, plural, zero {لا أوراق} one {ورقة واحدة} two {ورقتين} few {# أوراق} many {# ورقة} other {# ورقة}}؛ هذا النطاق ليس عليه.',
  'l11b.print.range.passes':
    '{sheets, plural, zero {لا أوراق} one {ورقة واحدة} two {ورقتان} few {# أوراق} many {# ورقة} other {# ورقة}} في {passes} دفعات، في كل دفعة {perPass} ورقة كحد أقصى.',
}
