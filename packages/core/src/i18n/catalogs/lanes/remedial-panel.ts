/**
 * Message keys for the prerequisite-check panel on /curriculum (RemedialPanel, spec 16.89 RMP-002
 * and RMP-003) and the search page's tips strip. Add this file's keys here, in both locales, and
 * nowhere else. The panel is what a learner meets after getting something wrong, so it speaks the
 * interface language like everything around it.
 *
 * Count messages carry all six Arabic plural categories (zero, one, two, few, many, other).
 */
export const en: Record<string, string> = {
  'curriculum.remedial.title': 'Prerequisite check',
  'curriculum.remedial.intro':
    'The knowledge graph can pause a concept whose prerequisites are still weak — better 3 days on a foundation than 3 weeks re-learning a collapsed floor.',
  'curriculum.remedial.conceptLabel': 'Concept to check',
  'curriculum.remedial.choose': 'Choose a concept…',
  'curriculum.remedial.empty':
    'Import a curriculum to enable prerequisite checks — the graph builds from course units.',
  'curriculum.remedial.failed': 'Check failed.',
  'curriculum.remedial.retry': 'Retry',
  'curriculum.remedial.continue': 'Continue anyway',
  'curriculum.remedial.chose': 'You chose to continue anyway.',
  'curriculum.remedial.weak': 'Weak prerequisite: {name} ({mastery}).',
  'curriculum.remedial.undo': 'Undo',
  'curriculum.remedial.announce':
    'Continuing anyway. The pause is hidden for this concept for {hours, plural, one {# hour} other {# hours}}.',
  'curriculum.remedial.noData': 'no data',
  'curriculum.remedial.pause': 'Pause recommended',
  'curriculum.remedial.clear': 'Clear to proceed',
  'curriculum.remedial.partial':
    'Clear on {withData} of {total} ({noData, plural, one {# has no data} other {# have no data}})',
  'curriculum.remedial.attempts': '{count, plural, one {# attempt} other {# attempts}}',
  'curriculum.remedial.hidden':
    '{hours, plural, one {Hidden for another hour.} other {Hidden for another # hours.}}',
  'search.tips.heading': 'Search tips — {title}',
}

export const ar: Record<string, string> = {
  'curriculum.remedial.title': 'فحص المتطلبات السابقة',
  'curriculum.remedial.intro':
    'يمكن للرسم البياني للمعرفة إيقاف مفهوم مؤقتًا إذا كانت متطلباته السابقة ما زالت ضعيفة. ثلاثة أيام لترسيخ الأساس خير من ثلاثة أسابيع لإعادة بناء ما انهار.',
  'curriculum.remedial.conceptLabel': 'المفهوم المراد فحصه',
  'curriculum.remedial.choose': 'اختر مفهومًا…',
  'curriculum.remedial.empty':
    'استورد منهجًا لتفعيل فحص المتطلبات السابقة، فالرسم البياني يُبنى من وحدات المقررات.',
  'curriculum.remedial.failed': 'تعذّر الفحص.',
  'curriculum.remedial.retry': 'أعد المحاولة',
  'curriculum.remedial.continue': 'تابع على أي حال',
  'curriculum.remedial.chose': 'اخترت المتابعة على أي حال.',
  'curriculum.remedial.weak': 'متطلب سابق ضعيف: {name} ({mastery}).',
  'curriculum.remedial.undo': 'تراجع',
  'curriculum.remedial.announce':
    'تمت المتابعة على أي حال. تم إخفاء التوقف المؤقت لهذا المفهوم لمدة {hours, plural, zero {# ساعة} one {ساعة واحدة} two {ساعتين} few {# ساعات} many {# ساعة} other {# ساعة}}.',
  'curriculum.remedial.noData': 'لا بيانات',
  'curriculum.remedial.pause': 'يُنصح بالتوقف مؤقتًا',
  'curriculum.remedial.clear': 'يمكنك المتابعة',
  'curriculum.remedial.partial':
    'لا مانع في {withData} من {total} ({noData, plural, zero {كلها لها بيانات} one {واحد بلا بيانات} two {اثنان بلا بيانات} few {# بلا بيانات} many {# بلا بيانات} other {# بلا بيانات}})',
  'curriculum.remedial.attempts':
    '{count, plural, zero {لا محاولات} one {محاولة واحدة} two {محاولتان} few {# محاولات} many {# محاولة} other {# محاولة}}',
  'curriculum.remedial.hidden':
    '{hours, plural, zero {يبقى مخفيًا أقل من ساعة.} one {يبقى مخفيًا ساعة أخرى.} two {يبقى مخفيًا ساعتين أخريين.} few {يبقى مخفيًا # ساعات أخرى.} many {يبقى مخفيًا # ساعة أخرى.} other {يبقى مخفيًا # ساعة أخرى.}}',
  'search.tips.heading': 'نصائح البحث — {title}',
}
