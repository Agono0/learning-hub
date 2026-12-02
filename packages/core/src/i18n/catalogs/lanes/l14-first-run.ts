/**
 * Message keys owned by the first-run lane (the welcome list on Today).
 *
 * Add this lane's keys here, in both locales, and nowhere else: no other lane edits this file, so
 * parallel PRs never conflict on the catalog. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts). Every string is a key, never a literal in the component (SET-003).
 *
 * Counts are plural templates, not numbers dropped into a sentence. Arabic picks the noun form
 * from the number, so "{target} كارت" printed "10 كارت" where the language wants "10 كروت"; the
 * Arabic side writes out every category (zero, one, two, few, many, other) for each count it shows.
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
  'firstRun.hint': 'خمس حاجات، بالترتيب اللي بيساعد أكتر. القائمة دي بتختفي لوحدها لما تخلص.',
  'firstRun.progress':
    '{done, plural, zero {مافيش خطوات مكتملة من {total}} one {خطوة واحدة من {total}} two {خطوتين من {total}} few {# خطوات من {total}} many {# خطوة من {total}} other {# خطوة من {total}}}',
  'firstRun.next': 'التالي',
  'firstRun.stepDone': 'خلصت',
  'firstRun.hide': 'اخفي القائمة دي',

  'firstRun.step.deck.title': 'أضف دك',
  'firstRun.step.deck.body': 'الدك بيشيل الكروت اللي بتراجعها. اختار دك جاهز أو استورد بتاعك.',
  'firstRun.step.cards.title':
    'وصّل {target, plural, zero {صفر كروت} one {كارت واحد} two {كارتّين} few {# كروت} many {# كارت} other {# كارت}}',
  'firstRun.step.cards.body':
    '{have} من {target, plural, zero {صفر كروت} one {كارت واحد} two {كارتّين} few {# كروت} many {# كارت} other {# كارت}}. عشرة كفاية عشان التباعد يبقى ليه معنى.',
  'firstRun.step.review.title': 'راجع أول كارت',
  'firstRun.step.review.body': 'تقييم واحد صادق كفاية عشان الجدول يبدأ.',
  'firstRun.step.session.title': 'خلّص جلسة تركيز واحدة',
  'firstRun.step.session.body': 'بلوك واحد بوقت، وبعدها خلاص.',
  'firstRun.step.course.title': 'امشي ورا كورس',
  'firstRun.step.course.body': 'دروس بالترتيب، وتقدمك محفوظ.',
}
