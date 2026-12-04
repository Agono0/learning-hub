export const ar: Record<string, string> = {
  'interference.title': 'التداخل والبطاقات المتشابهة',
  'interference.subtitle':
    'البطاقات المتشابهة في الشكل تتنافس عند استرجاعها. اعثر عليها، ثم اجعل كل واحدة منها مميزة.',
  'interference.loading': 'جارٍ التحميل…',
  'interference.loadWhat': 'تدقيق التداخل',
  'interference.saveFailed': 'تعذّر حفظ الإجراء. حاول مرة أخرى.',

  'interference.drill.heading': 'التدريب، العنصر {step} من {total}',
  'interference.drill.show': 'أظهر الإجابة',
  'interference.drill.hadIt': 'كنت أعرفها',
  'interference.drill.mixedUp': 'اختلطت عليّ',

  'interference.summary.scanned':
    '{n, plural, zero {لم تُقارَن أي بطاقة} one {قورنت بطاقة واحدة} two {قورنت بطاقتان} few {قورنت # بطاقات} many {قورنت # بطاقة} other {قورنت # بطاقة}}.',
  'interference.summary.dismissed':
    '{n, plural, zero {لم يُستبعد أي زوج} one {استُبعد زوج واحد} two {استُبعد زوجان} few {استُبعدت # أزواج} many {استُبعد # زوجًا} other {استُبعد # زوج}}.',
  'interference.summary.confirmed':
    '{n, plural, zero {لم يُؤكَّد أي زوج} one {أُكِّد زوج واحد} two {أُكِّد زوجان} few {أُكِّدت # أزواج} many {أُكِّد # زوجًا} other {أُكِّد # زوج}}.',

  'interference.empty.title': 'لا أزواج متشابهة',
  'interference.empty.body':
    'لا توجد بطاقتان صالحتان متقاربتان في الصياغة بما يكفي للإشارة إليهما.',

  'interference.pair.heading': 'البطاقتان #{a} و#{b}: {kind}',
  'interference.pair.band': '({band}، {severity})',
  'interference.band.high': 'مرتفعة',
  'interference.band.watch': 'تحت المراقبة',
  'interference.band.low': 'منخفضة',
  'interference.status.confirmed': 'مؤكَّد',
  'interference.status.dismissed': 'مستبعَد',
  'interference.pair.similarity': 'تشابه السؤالين {cue}، وتشابه الإجابتين {target}. {evidence}',
  'interference.pair.drill': 'درّب على هذا الزوج',
  'interference.pair.confirm': 'نعم، تختلط عليّ',
  'interference.pair.dismiss': 'ليست مشكلة',
  'interference.pair.clear': 'تراجع عن الاختيار',

  'interference.drills.heading':
    'التدريبات في آخر {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}',
  'interference.drills.row':
    '#{a} و#{b}: {correct} من {total} صحيحة ({accuracy}) خلال {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}',

  'interference.kind.same-cue-different-target': 'السؤال نفسه، إجابات مختلفة',
  'interference.kind.same-target-different-cue': 'أسئلة مختلفة، الإجابة نفسها',
  'interference.kind.lookalike': 'متشابهتان في الجانبين',
  'interference.kind.near-duplicate': 'شبه مكررتين',
  'interference.similarity.na': 'غير متاح',
  'interference.similarity.pct': '{n}٪',
  'interference.evidence.interfering':
    'تفشل بنسبة {exposed} بعد ظهور البطاقة الأخرى مباشرة، مقابل {other} في غير ذلك.',
  'interference.evidence.noSignal': 'لا يُظهر سجل المراجعة إخفاقات إضافية بعد البطاقة المتشابهة.',
  'interference.evidence.insufficient': 'لا يوجد سجل مراجعة كافٍ بعد.',
}
