/**
 * Message keys owned by the first-run lane (the welcome list on Today).
 *
 * Add this lane's keys here, in both locales, and nowhere else: no other lane edits this file, so
 * parallel PRs never conflict on the catalog. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts). Every string is a key, never a literal in the component (SET-003).
 *
 * Counts are plural templates, not numbers dropped into a sentence. Arabic picks the noun form
 * from the number, so "{target} بطاقة" cannot serve for ten; the Arabic side writes out every
 * category (zero, one, two, few, many, other) for each count it shows.
 *
 * Register: MSA, matching the existing product catalog (measured: the shipped Arabic copy is
 * overwhelmingly MSA). No Egyptian markers, no borrowed colloquial nouns.
 */
export const en: Record<string, string> = {
  'firstRun.title': 'Start here',
  'firstRun.hint':
    'Five things, in the order they help most. This list hides itself once they are done.',
  'firstRun.progress': '{done} of {total} done',
  'firstRun.next': 'Next',
  'firstRun.stepDone': 'Done',
  'firstRun.hide': 'Hide this list',

  'firstRun.step.deck.title': 'Add a deck',
  'firstRun.step.deck.body':
    'A deck holds the cards you review. Pick a starter deck or import your own.',
  'firstRun.step.cards.title': 'Get {target, plural, one {# card} other {# cards}} in',
  'firstRun.step.cards.body':
    '{have} of {target, plural, one {# card} other {# cards}}. Ten is enough for the spacing to mean something.',
  'firstRun.step.review.title': 'Review your first card',
  'firstRun.step.review.body': 'One honest rating is all the schedule needs to start.',
  'firstRun.step.session.title': 'Finish one focus session',
  'firstRun.step.session.body': 'A single timed block, then it is over.',
  'firstRun.step.course.title': 'Follow a course',
  'firstRun.step.course.body': 'Lessons in order, with your progress kept.',
}

export const ar: Record<string, string> = {
  'firstRun.title': 'ابدأ من هنا',
  'firstRun.hint': 'خمسة أمور، بالترتيب الأكثر فائدة. تختفي هذه القائمة تلقائياً عند إتمامها.',
  'firstRun.progress':
    '{done, plural, zero {لم تُنجز أي خطوة من {total}} one {خطوة واحدة من {total}} two {خطوتان من {total}} few {# خطوات من {total}} many {# خطوة من {total}} other {# خطوة من {total}}}',
  'firstRun.next': 'التالي',
  'firstRun.stepDone': 'تم',
  'firstRun.hide': 'إخفاء هذه القائمة',

  'firstRun.step.deck.title': 'أضف مجموعة بطاقات',
  'firstRun.step.deck.body':
    'تحتوي المجموعة على البطاقات التي تراجعها. اختر مجموعة جاهزة أو استورد مجموعتك.',
  'firstRun.step.cards.title':
    'أكمل {target, plural, zero {صفر بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}}',
  'firstRun.step.cards.body':
    '{have} من {target, plural, zero {صفر بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}}. عشر بطاقات كافية ليكون للتباعد معنى.',
  'firstRun.step.review.title': 'راجع أول بطاقة',
  'firstRun.step.review.body': 'تقييم واحد صادق يكفي لبدء الجدول.',
  'firstRun.step.session.title': 'أكمل جلسة تركيز واحدة',
  'firstRun.step.session.body': 'فترة واحدة محددة بوقت، ثم تنتهي.',
  'firstRun.step.course.title': 'تابع دورة',
  'firstRun.step.course.body': 'دروس بالترتيب، مع حفظ تقدمك.',
}
