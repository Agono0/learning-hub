/**
 * Arabic (Egyptian) for the /schedule route. See t1-schedule-page.ts for scope.
 *
 * Written in the glossary's voice (`docs/arabic-glossary.md`): جلسة for a
 * session, مهمة for a task, النهاردة/بكرة for today/tomorrow. Every count
 * carries all six categories, and every number arrives as a placeholder so the
 * reader's numeral setting decides its shape.
 */
export const ar: Record<string, string> = {
  't1s.page.title': 'الجدول',
  't1s.page.subtitle':
    '{days, plural, zero {من إمبارح والنهاردة، بحجم التقدير} one {من إمبارح وبكرة، بحجم التقدير} two {من إمبارح ويومين جايين، بحجم التقدير} few {من إمبارح و# أيام جايين، بحجم التقدير} many {من إمبارح و# يوم جايين، بحجم التقدير} other {من إمبارح و# يوم جايين، بحجم التقدير}}',
  't1s.meta.dayStart': 'يوم الدراسة بيبدأ {clock}',
  't1s.meta.dueToday':
    '{count, plural, zero {مفيش مهام مستحقة النهاردة} one {مهمة واحدة مستحقة النهاردة} two {مهمتين مستحقتين النهاردة} few {# مهام مستحقة النهاردة} many {# مهمة مستحقة النهاردة} other {# مهمة مستحقة النهاردة}}',
  't1s.meta.missed':
    '{count, plural, zero {مفيش جلسات فاتت} one {جلسة واحدة فاتت} two {جلستين فاتوا} few {# جلسات فاتت} many {# جلسة فاتت} other {# جلسة فاتت}}',
  't1s.meta.overlapping':
    '{count, plural, zero {مفيش تداخل} one {جلسة واحدة متداخلة} two {جلستين متداخلتين} few {# جلسات متداخلة} many {# جلسة متداخلة} other {# جلسة متداخلة}}',
  't1s.tray.toggle': 'مش مجدولة ({count}) — اسحبها على يوم تجدولها',
  't1s.tray.empty': 'كل مهمة مفتوحة ليها يوم.',
  't1s.backlog.moving': 'بينقل…',
  't1s.backlog.move':
    '{count, plural, zero {انقلهم للأيام اللي فيها مكان} one {انقل الواحدة لليوم اللي فيه مكان} two {انقل الاتنين للأيام اللي فيها مكان} few {انقل # للأيام اللي فيها مكان} many {انقل # للأيام اللي فيها مكان} other {انقل # للأيام اللي فيها مكان}}',
  't1s.overdue.title': 'من أيام فاتت ({count})',
  't1s.overdue.late':
    '{count, plural, zero {متأخرة من النهاردة} one {متأخرة يوم} two {متأخرة يومين} few {متأخرة # أيام} many {متأخرة # يوم} other {متأخرة # يوم}}',
  't1s.overdue.moveToday': 'انقلها النهاردة',
  't1s.empty.title': 'مفيش حاجة مجدولة لسه',
  't1s.empty.body':
    'جدول مهمة من القايمة اللي فوق، أو حدّد لها يوم استحقاق من صفحة المهام — بتنزل هنا بحجم تقديرها.',
  't1s.day.today': 'النهاردة',
  't1s.day.open': 'يوم فاضي',
  't1s.badge.due':
    '{count, plural, zero {مفيش مستحق} one {مهمة مستحقة} two {مهمتين مستحقتين} few {# مهام مستحقة} many {# مهمة مستحقة} other {# مهمة مستحقة}}',
  't1s.badge.missed':
    '{count, plural, zero {مفيش فايت} one {جلسة فاتت} two {جلستين فاتوا} few {# جلسات فاتت} many {# جلسة فاتت} other {# جلسة فاتت}}',
  't1s.badge.overlap':
    '{count, plural, zero {مفيش تداخل} one {تداخل واحد} two {تداخلين} few {# تداخلات} many {# تداخل} other {# تداخل}}',
  't1s.badge.tracked': '{minutes} د متتبعة',
  't1s.block.estimate': 'تقدير {minutes} د',
  't1s.block.deadlinePassed': 'الموعد فات',
  't1s.minutes': '{minutes} د',
  't1s.overlap.line': '{minutes} د متداخلة · {title} على جلسة تانية',
  't1s.overlap.moveTomorrow': 'انقلها لبكرة',
  't1s.state.done': 'خلصت',
  't1s.state.running': 'دلوقتي',
  't1s.state.missed': 'فاتت',
  't1s.state.upcoming': 'بعدين',
}
