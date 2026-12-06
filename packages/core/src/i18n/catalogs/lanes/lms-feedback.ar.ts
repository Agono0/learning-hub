export const ar: Record<string, string> = {
  'lmsfb.title': 'ملاحظات إلى مؤلفي الدورات',
  'lmsfb.intro': 'أخبر مؤلف الوحدة بما لم تفهمه. لا يراها غيره، وليست تقييمًا، ولا تصل إلى أحد آخر.',
  'lmsfb.course': 'معرّف الدورة',
  'lmsfb.unit': 'معرّف الوحدة',
  'lmsfb.edition': 'الإصدار، مثل 2026-autumn',
  'lmsfb.kind': 'نوع الملاحظة',
  'lmsfb.kind.unclear': 'غير واضح',
  'lmsfb.kind.error': 'يبدو خطأ',
  'lmsfb.kind.suggestion': 'اقتراح',
  'lmsfb.body': 'ملاحظتك',
  'lmsfb.shareName': 'أظهر اسمي للمؤلف (مجهول ما لم تحدد هذا)',
  'lmsfb.chars':
    '{count, plural, zero {# حرف من {max}} one {حرف واحد من {max}} two {حرفان من {max}} few {# أحرف من {max}} many {# حرفًا من {max}} other {# حرف من {max}}}',
  'lmsfb.save': 'احفظ الملاحظة',
  'lmsfb.saved': 'حُفظت على هذا الجهاز، وتُرسل عند اتصالك بالإنترنت.',
  'lmsfb.sentNow': 'أُرسلت إلى المؤلف.',
  'lmsfb.refused.empty': 'الملاحظة فارغة.',
  'lmsfb.refused.too-long':
    '{max, plural, zero {الملاحظة أطول من # حرف.} one {الملاحظة أطول من حرف واحد.} two {الملاحظة أطول من حرفين.} few {الملاحظة أطول من # أحرف.} many {الملاحظة أطول من # حرفًا.} other {الملاحظة أطول من # حرف.}}',
  'lmsfb.refused.unknown-kind': 'اختر واحدًا من الأنواع الثلاثة.',
  'lmsfb.refused.bad-id': 'لا يوجد معرّف صالح لهذه الملاحظة.',
  'lmsfb.refused.duplicate-id': 'هذه الملاحظة محفوظة بالفعل.',
  'lmsfb.queue.title': 'بانتظار الإرسال',
  'lmsfb.queue.count':
    '{count, plural, zero {لا ملاحظات بانتظار الإرسال} one {ملاحظة واحدة بانتظار الإرسال} two {ملاحظتان بانتظار الإرسال} few {# ملاحظات بانتظار الإرسال} many {# ملاحظة بانتظار الإرسال} other {# ملاحظة بانتظار الإرسال}}',
  'lmsfb.queue.empty':
    'لا شيء بانتظار الإرسال. الملاحظات التي تكتبها دون اتصال تظهر هنا إلى أن تُرسل.',
  'lmsfb.queue.pending': 'معلّقة: لم تُرسل بعد',
  'lmsfb.queue.refused': 'أُعيدت: {reason}',
  'lmsfb.queue.stale':
    '{days, plural, zero {بانتظار الإرسال أكثر من # يوم. هي محفوظة وستُرسل.} one {بانتظار الإرسال أكثر من يوم. هي محفوظة وستُرسل.} two {بانتظار الإرسال أكثر من يومين. هي محفوظة وستُرسل.} few {بانتظار الإرسال أكثر من # أيام. هي محفوظة وستُرسل.} many {بانتظار الإرسال أكثر من # يومًا. هي محفوظة وستُرسل.} other {بانتظار الإرسال أكثر من # يوم. هي محفوظة وستُرسل.}}',
  'lmsfb.queue.sendNow': 'أرسل الآن',
  'lmsfb.queue.edit': 'عدّل',
  'lmsfb.queue.withdraw': 'اسحبها',
  'lmsfb.queue.update': 'احفظ التعديلات',
  'lmsfb.queue.cancel': 'إلغاء',
  'lmsfb.queue.damaged':
    '{count, plural, zero {لم تُتخطَّ أي ملاحظة محفوظة.} one {تعذّرت قراءة ملاحظة محفوظة واحدة وتم تخطيها.} two {تعذّرت قراءة ملاحظتين محفوظتين وتم تخطيهما.} few {تعذّرت قراءة # ملاحظات محفوظة وتم تخطيها.} many {تعذّرت قراءة # ملاحظة محفوظة وتم تخطيها.} other {تعذّرت قراءة # ملاحظة محفوظة وتم تخطيها.}}',
  'lmsfb.mine.title': 'ملاحظاتك',
  'lmsfb.mine.count':
    '{count, plural, zero {لم تُرسل أي ملاحظة} one {أُرسلت ملاحظة واحدة} two {أُرسلت ملاحظتان} few {أُرسلت # ملاحظات} many {أُرسلت # ملاحظة} other {أُرسلت # ملاحظة}}',
  'lmsfb.mine.empty': 'لم ترسل أي ملاحظة بعد.',
  'lmsfb.mine.state.pending': 'أُرسلت ولم تُقرأ بعد',
  'lmsfb.mine.state.sent': 'أُرسلت ولم تُقرأ بعد',
  'lmsfb.mine.state.read': 'قرأها المؤلف',
  'lmsfb.mine.state.withdrawn': 'مسحوبة',
  'lmsfb.mine.withdraw': 'اسحبها',
  'lmsfb.mine.cannotWithdraw': 'قرأ المؤلف هذه الملاحظة، فلا يمكن سحبها.',
  'lmsfb.load.error': 'تعذّرت قراءة ملاحظاتك.',
  'lmsfb.retry': 'حاول مرة أخرى',
  'lmsfb.unit.action': 'ملاحظات إلى مؤلف هذه الوحدة',
  'lmsfb.unit.hint': 'هل أضاعك شيء هنا؟ أخبر مؤلفه. لا يراها إلا هو، وهي ليست تقييمًا أبدًا.',
  'lmsfb.unit.needEdition': 'اذكر النسخة التي تقرأها، مثل 2026-autumn.',
  'lmsfb.insight.title': 'ما قاله المتعلمون عن كل وحدة',
  'lmsfb.insight.window':
    '{days, plural, zero {ملاحظات آخر # يوم} one {ملاحظات آخر يوم} two {ملاحظات آخر يومين} few {ملاحظات آخر # أيام} many {ملاحظات آخر # يومًا} other {ملاحظات آخر # يوم}}. المقارنة مع وحداتك أنت فقط.',
  'lmsfb.insight.unit': 'الوحدة {unit}',
  'lmsfb.insight.notes':
    '{count, plural, zero {لا ملاحظات} one {ملاحظة واحدة} two {ملاحظتان} few {# ملاحظات} many {# ملاحظة} other {# ملاحظة}}',
  'lmsfb.insight.high': 'ملاحظاتها أكثر من وحدتك الوسطى ({median}).',
  'lmsfb.insight.median': 'الوسيط بين وحداتك: {median}',
  'lmsfb.insight.check.wording': 'يمكنك مراجعة صياغة الشرح وترتيبه.',
  'lmsfb.insight.check.answer-key': 'يمكنك مراجعة الإجابة المصححة والحقائق في هذه الوحدة.',
  'lmsfb.insight.check.example-or-order':
    'يمكنك النظر في أن مثالًا أو ترتيب الدروس يناسب ما اقترحه المتعلمون.',
  'lmsfb.insight.notes.title': 'الملاحظات حسب الوحدة',
  'lmsfb.insight.medianBasis':
    '{units, plural, zero {لم تُحسب على أي وحدة،} one {الوسيط على وحدة واحدة،} two {الوسيط على وحدتين،} few {الوسيط على # وحدات،} many {الوسيط على # وحدة،} other {الوسيط على # وحدة،}} و{withNotes} منها فيها ملاحظة واحدة على الأقل.',
  'lmsfb.insight.medianZero': 'معظم وحداتك بلا ملاحظات، فأي ملاحظة تُعدّ فوق الوسيط.',
  'lmsfb.insight.items.title': 'تحليل عناصر الاختبار',
  'lmsfb.insight.items.connected':
    'الأرقام من محاولات اختبار مصححة على نسخة البنك المثبتة لهذه الدورة الآن.',
  'lmsfb.insight.items.empty': 'لا محاولة مصححة على البنك المثبت بعد.',
  'lmsfb.insight.items.otherVersion':
    '{count, plural, zero {لم تُستبعد أي محاولة.} one {استُبعدت محاولة واحدة صُححت على نسخة سابقة من البنك.} two {استُبعدت محاولتان صُححتا على نسخة سابقة من البنك.} few {استُبعدت # محاولات صُححت على نسخة سابقة من البنك.} many {استُبعدت # محاولة صُححت على نسخة سابقة من البنك.} other {استُبعدت # محاولة صُححت على نسخة سابقة من البنك.}}',
  'lmsfb.insight.items.none': 'هذه الدورة لا تثبّت بنك أسئلة، فلا تظهر نسبة لعناصر اختبارها هنا.',
  'lmsfb.insight.item.notEnough': 'العنصر {item}: بيانات غير كافية ({attempts} من {floor} محاولات)',
  'lmsfb.insight.item.figure':
    'العنصر {item}: {percent}٪ صُحّح خطأً من {attempts, plural, zero {# محاولة} one {محاولة واحدة} two {محاولتين} few {# محاولات} many {# محاولة} other {# محاولة}}',
  'lmsfb.insight.empty': 'لا ملاحظات في هذه الفترة.',
  'lmsfb.insight.export': 'انسخ كنص عادي',
}
