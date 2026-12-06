/**
 * Arabic map for lane l23-original-ideas. One value per English key; see
 * l23-original-ideas.ts for the contract.
 */
export const ar: Record<string, string> = {
  'l23.page.title': 'عرض النص',
  'l23.page.intro':
    'أسطح قراءة النص العربي: مقدار التشكيل الذي تظهره البطاقة، وحجم الحركات، وما يستطيع هذا الجهاز عرضه.',

  'l23.vocalization.title': 'كثافة التشكيل',
  'l23.vocalization.intro':
    'الكثافة خاصية تربطك أنت بهذه البطاقة، وليست إعدادًا للرزمة كلها. يسجَّل في سجلّك مقدارُ التشكيل الذي راجعتَ عنده.',
  'l23.vocalization.full': 'تشكيل كامل',
  'l23.vocalization.core': 'الحركات الأساسية فقط',
  'l23.vocalization.none': 'بدون تشكيل',
  'l23.vocalization.sampleCaption': 'بطاقة تجريبية بالكثافة المختارة',
  'l23.vocalization.coreNote': 'الوضع الأساسي يُبقي فقط الحركات التي تغيّر القراءة.',
  'l23.vocalization.provisional': 'مقترح',

  'l23.marks.title': 'حركات أكبر',
  'l23.marks.intro':
    'كبّر الحركات دون تكبير الصفحة كلها. يزيد ارتفاع السطر ليتسع لها، فلا يُقتطع شيء.',
  'l23.marks.scale': 'حجم الحركات',
  'l23.marks.preview': 'عاين أصعب الحالات',
  'l23.marks.contrastOk': 'لون الحركات واضح على هذه الخلفية.',
  'l23.marks.contrastFail': 'لون الحركات صعب القراءة على هذه الخلفية. اختر لونًا أغمق.',
  'l23.marks.clamped': 'هذا الخط لا يستطيع رسم الحركات بهذا الحجم، فقُلِّل الحجم.',
  'l23.marks.lineHeight': 'يزيد ارتفاع السطر ليتسع للحركات',

  'l23.probe.title': 'ما يستطيع هذا الجهاز عرضه',
  'l23.probe.intro':
    'فحص لمرة واحدة لقدرات النص على هذا الجهاز. إن غابت قدرة منها، ينتقل التطبيق إلى بديل موثّق.',
  'l23.probe.rerun': 'أعد الفحص',
  'l23.probe.runtime': 'بيئة التشغيل',
  'l23.probe.state.supported': 'مدعومة',
  'l23.probe.state.missing': 'غائبة',
  'l23.probe.state.unknown': 'لا يمكن قياسها هنا',
  'l23.probe.fallback': 'البديل المستخدَم',
  'l23.probe.capability.bidi-isolates': 'عزل النص ثنائي الاتجاه',
  'l23.probe.capability.font-mark-positioning': 'تموضع الحركات في الخط',
  'l23.probe.capability.input-composition-events': 'أحداث تركيب الإدخال',
}
