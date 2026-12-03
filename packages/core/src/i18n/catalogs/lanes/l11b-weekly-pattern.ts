/**
 * Message keys owned by lane 11b for a deck's weekly pattern of lighter and rest days (spec 10.84
 * LWD-001 to LWD-003). Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'lwd.title': 'Lighter and rest days',
  'lwd.intro':
    'Pick a kind for each weekday. A lighter day aims at half your daily limit. A rest day aims at nothing and never blocks a review.',
  'lwd.groupLabel': 'Day kind for each weekday',
  'lwd.mark.normal': 'Normal',
  'lwd.mark.lighter': 'Lighter',
  'lwd.mark.rest': 'Rest',
  'lwd.dayAria': '{weekday}: {mark}',
  'lwd.target': '{target, plural, =0 {Nothing} one {# review} other {# reviews}}',
  'lwd.metEarly': 'Met from the start',
  'lwd.noNumber': 'No number',
  'lwd.noLimit':
    'This deck has no daily limit, so there is no number to lower. Your days are kept, and the targets show no number.',
  'lwd.weekTotal': 'Week total: {total}',
  'lwd.planTitle': 'Next two weeks',
  'lwd.change': '{from} becomes {to}',
  'lwd.previewCount':
    '{days, plural, =0 {Nothing changes in the next two weeks} one {# day changes in the next two weeks} other {# days change in the next two weeks}}',
  'lwd.cardsSafe': 'No card moves. Due dates stay where they are.',
  'lwd.preview': 'See the next two weeks',
  'lwd.hidePreview': 'Hide the preview',
  'lwd.save': 'Save pattern',
  'lwd.reset': 'Every day normal',
  'lwd.saved': 'Pattern saved.',
  'lwd.default': 'Every day is normal for now.',
  'lwd.loading': 'Loading your week…',
  'lwd.retry': 'Try again',
  'lwd.err': 'The pattern was not saved. Nothing changed.',
  'lwd.refused': 'Keep at least one day normal or lighter, so there is a day to study on.',
}

export const ar: Record<string, string> = {
  'lwd.title': 'أيام أخف وأيام راحة',
  'lwd.intro':
    'اختر نوع كل يوم في الأسبوع. اليوم الأخف يستهدف نصف حدّك اليومي. يوم الراحة لا يستهدف شيئًا ولا يمنع أي مراجعة.',
  'lwd.groupLabel': 'نوع اليوم لكل يوم في الأسبوع',
  'lwd.mark.normal': 'عادي',
  'lwd.mark.lighter': 'أخف',
  'lwd.mark.rest': 'راحة',
  'lwd.dayAria': '{weekday}: {mark}',
  'lwd.target':
    '{target, plural, zero {لا شيء} one {مراجعة واحدة} two {مراجعتان} few {# مراجعات} many {# مراجعة} other {# مراجعة}}',
  'lwd.metEarly': 'مكتمل من البداية',
  'lwd.noNumber': 'بلا رقم',
  'lwd.noLimit': 'لا حدّ يوميًا لهذه المجموعة، فلا رقم نخفّضه. أيامك محفوظة، والأهداف تعرض بلا رقم.',
  'lwd.weekTotal': 'مجموع الأسبوع: {total}',
  'lwd.planTitle': 'الأسبوعان القادمان',
  'lwd.change': '{from} يصبح {to}',
  'lwd.previewCount':
    '{days, plural, zero {لا يتغيّر شيء في الأسبوعين القادمين} one {يتغيّر يوم واحد في الأسبوعين القادمين} two {يتغيّر يومان في الأسبوعين القادمين} few {يتغيّر # أيام في الأسبوعين القادمين} many {يتغيّر # يومًا في الأسبوعين القادمين} other {يتغيّر # يوم في الأسبوعين القادمين}}',
  'lwd.cardsSafe': 'لا تتحرك أي بطاقة. تبقى مواعيد المراجعة كما هي.',
  'lwd.preview': 'اعرض الأسبوعين القادمين',
  'lwd.hidePreview': 'أخفِ المعاينة',
  'lwd.save': 'احفظ النمط',
  'lwd.reset': 'كل الأيام عادية',
  'lwd.saved': 'حُفظ النمط.',
  'lwd.default': 'كل الأيام عادية الآن.',
  'lwd.loading': 'جارٍ تحميل أسبوعك…',
  'lwd.retry': 'حاول مرة أخرى',
  'lwd.err': 'لم يُحفظ النمط. لم يتغيّر شيء.',
  'lwd.refused': 'أبقِ يومًا واحدًا على الأقل عاديًا أو أخف، ليكون هناك يوم للدراسة.',
}
