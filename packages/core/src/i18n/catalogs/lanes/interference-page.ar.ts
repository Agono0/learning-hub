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
    '#{a} و#{b}: {correct} من {total, plural, zero {لا إجابات صحيحة} one {إجابة واحدة صحيحة} two {إجابتين صحيحتين} few {# إجابات صحيحة} many {# إجابة صحيحة} other {# إجابة صحيحة}} ({accuracy}) خلال {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}',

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

  'interference.copy.caveat.text':
    'يُقاس التشابه على نص البطاقة وحده. قد يتشابه زوج من البطاقات على الورق ولا يختلط أبدًا، وقد يختلط لأسباب لا يُظهرها النص.',
  'interference.copy.caveat.observational':
    'أدلة المراجعة قائمة على الملاحظة: قد تشترك البطاقات التي تُراجَع في أوقات متقاربة في موضوع صعب واحد. وحدود التشابه المستخدمة تقديرية، وليست حدودًا ثبتت صحتها.',
  'interference.copy.caveat.spelling':
    'تُطابَق الكلمات بحسب الإملاء، ولا تُربط المترادفات. وتُقارَن النصوص الصينية واليابانية والكورية بأزواج الحروف.',
  'interference.copy.caveat.truncated':
    'عدد البطاقات أو الأزواج في النطاق كبير جدًا، لذا فُحص جزء منها فقط. ضيّق التدقيق إلى مجموعة واحدة.',
  'interference.copy.advice.reviewOrder':
    'استخدم خيار ترتيب المراجعة لإبعاد البطاقات المتشابهة عن بعضها داخل الجلسة الواحدة.',
  'interference.copy.headline.tooFew': 'أقل من بطاقتين صالحتين، فلا يوجد ما يُقارَن.',
  'interference.copy.nearDuplicate.headline': 'هاتان البطاقتان تسألان عن الشيء نفسه تقريبًا.',
  'interference.copy.nearDuplicate.step':
    'ادمجهما أو احذف إحداهما. مراجعة الاثنتين تضاعف العمل فقط.',
  'interference.copy.sameCue.headline':
    'سؤال يكاد يكون هو نفسه بإجابات مختلفة. تعلّم إحداهما يجعل الأخرى أصعب.',
  'interference.copy.sameCue.drill':
    'شغّل تدريب التمييز أدناه مرة واحدة، ثم راجع البطاقتين في يومين مختلفين.',
  'interference.copy.sameCue.contrast':
    'أضف إلى كل إجابة سطرًا واحدًا للمقارنة («ليست كذا، لأن ...»).',
  'interference.copy.sameTarget.headline':
    'إشارتان مختلفتان تؤديان إلى الإجابة نفسها. هذا مقبول عادةً، لكن كل إشارة تصبح أضعف.',
  'interference.copy.sameTarget.check':
    'تأكد من أن البطاقتين ضروريتان. أبقِ عليهما إذا كانتا تختبران طريقين مختلفين إلى الإجابة.',
  'interference.copy.sameTarget.merge': 'إذا كانت إحداهما إعادة صياغة للأخرى، فادمجهما.',
  'interference.copy.lookalike.headline':
    'السؤال والإجابة متشابهان في البطاقتين، فمن السهل الخلط بينهما.',
  'interference.copy.lookalike.stable': 'تعلّم إحداهما حتى تثبت، ثم أدخل الأخرى.',
  'interference.copy.lookalike.drill': 'شغّل تدريب التمييز أدناه.',
}
