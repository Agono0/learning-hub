/** Arabic (Modern Standard) for the schedule sitting card. See t1-schedule-sitting.ts for scope. */
export const ar: Record<string, string> = {
  'sched.fatigue.caveat.pattern':
    'هذا نمط في مراجعاتك أنت، وليس تجربة. إن أجّلت البطاقات الأصعب أو الأحدث إلى آخر الجلسة فقد يبدو ذلك إجهادًا.',
  'sched.fatigue.caveat.corrected':
    'تُصحَّح الدقة بحسب معدل الإجابة الصحيحة المعتاد لكل بطاقة، لكن ليس بحسب كل شيء آخر (وقت اليوم، النوم، الموضوع).',
  'sched.fatigue.caveat.heldout':
    'يُقاس الانخفاض على مراجعات لم تُستخدم لتحديد موضعه، لذا لا يتضخم باختيار أسوأ نقطة.',
  'sched.fatigue.caveat.truncated':
    'المراجعات أو الجلسات في النطاق أكثر من اللازم: استُخدمت الأحدث فقط.',
  'sched.fatigue.caveat.skipped':
    '{count, plural, zero {لم يُتجاهل أي مراجعة ذات وقت أو تقييم غير صالح.} one {تم تجاهل مراجعة واحدة ذات وقت أو تقييم غير صالح.} two {تم تجاهل مراجعتين ذواتي وقت أو تقييم غير صالح.} few {تم تجاهل # مراجعات ذات وقت أو تقييم غير صالح.} many {تم تجاهل # مراجعة ذات وقت أو تقييم غير صالح.} other {تم تجاهل # مراجعة ذات وقت أو تقييم غير صالح.}}',
  'sched.fatigue.headline.tooFew':
    '{count, plural, zero {لا جلسات} one {جلسة واحدة فقط} two {جلستان فقط} few {# جلسات فقط} many {# جلسة فقط} other {# جلسة فقط}} فيها خمس عشرة مراجعة أو أكثر خلال {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} السابقة. القليل جدًا لقول أي شيء عن الإجهاد.',
  'sched.fatigue.headline.fatigue':
    'تنخفض الدقة بنحو {drop, plural, zero {صفر نقطة} one {نقطة واحدة} two {نقطتين} few {# نقاط} many {# نقطة} other {# نقطة}} بعد نحو {at, plural, zero {صفر مراجعة} one {مراجعة واحدة} two {مراجعتين} few {# مراجعات} many {# مراجعة} other {# مراجعة}} داخل الجلسة.',
  'sched.fatigue.headline.steady': 'لا مؤشر على انخفاض الدقة داخل جلسات المراجعة.',
  'sched.fatigue.headline.chance':
    'تختلف الدقة بنحو {drop, plural, zero {صفر نقطة} one {نقطة واحدة} two {نقطتين} few {# نقاط} many {# نقطة} other {# نقطة}} بعد أفضل حدّ ظاهر، لكن البيانات لا تفصل ذلك عن الصدفة بعد.',
  'sched.fatigue.advice.minutes':
    'هذا نحو {minutes, plural, zero {صفر دقيقة} one {دقيقة واحدة} two {دقيقتين} few {# دقائق} many {# دقيقة} other {# دقيقة}} بوتيرتك. خذ استراحة {breakMinutes, plural, zero {صفر دقيقة} one {دقيقة واحدة} two {دقيقتين} few {# دقائق} many {# دقيقة} other {# دقيقة}} أو بدّل النشاط.',
  'sched.fatigue.advice.warmup':
    'المراجعات الأولى في الجلسة أضعف من التي تليها. قد تساعد تهيئة قصيرة ببطاقات سهلة.',
  'sched.fatigue.why.fatigue':
    'الدقة على مراجعات محجوزة أقل بعد نحو {at, plural, zero {صفر مراجعة} one {مراجعة واحدة} two {مراجعتين} few {# مراجعات} many {# مراجعة} other {# مراجعة}} في الجلسة. توقف قرب ذلك، خذ استراحة، ثم ابدأ جلسة جديدة.',
  'sched.fatigue.why.steady': 'لا مؤشر على انخفاض الدقة داخل جلساتك. أبقِ طول جلستك الحالي.',
  'sched.fatigue.why.insufficient': 'لا توجد جلسات كافية بعد لقول أي شيء عن الإجهاد.',
  'sched.fatigue.why.unclear':
    'لا تستطيع البيانات التمييز بين وجود انخفاض وعدمه بعد. واصل المراجعة وتحقق لاحقًا.',
  'sched.nextSession.unreadable':
    'جاء جواب الجلسة القادمة ولم نستطع قراءته، فلا تستطيع هذه البطاقة تحديد جلستك القادمة.',
  'sched.nextSession.lookAgain': 'انظر مرة أخرى',
}
