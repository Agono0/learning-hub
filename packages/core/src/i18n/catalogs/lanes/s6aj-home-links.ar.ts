/**
 * Slice S6-AJ, the page-shell readers: the Arabic map. Plural categories and placeholders match
 * the English file; sentence order is the Arabic one, not a word-for-word copy.
 */
export const ar: Record<string, string> = {
  's6aj.home.customize': 'ترتيب الرئيسية',
  's6aj.home.done': 'تم',
  's6aj.home.up': 'تحريك لأعلى',
  's6aj.home.down': 'تحريك لأسفل',
  's6aj.home.show': 'إظهار',
  's6aj.home.hide': 'إخفاء',
  's6aj.home.cards': 'المثبَّتة',
  's6aj.home.cardsEmpty': 'ثبّت صفحات لتظهر هنا.',
  's6aj.home.cardsRemoved':
    '{count, plural, zero {لا صفحات مثبتة غير مقروءة} one {صفحة مثبتة واحدة غير مقروءة فأُسقطت} two {صفحتان مثبتتان غير مقروءتين فأُسقطتا} few {# صفحات مثبتة غير مقروءة فأُسقطت} many {# صفحة مثبتة غير مقروءة فأُسقطت} other {# صفحة مثبتة غير مقروءة فأُسقطت}}',
  's6aj.home.note.dismiss': 'إخفاء',
  's6aj.home.landing': 'من أين يفتح التطبيق',
  's6aj.home.landing.home': 'الرئيسية',
  's6aj.home.landing.last': 'آخر صفحة كانت مفتوحة',
  's6aj.home.landing.daily': 'صفحة اليوم',
  's6aj.home.landing.saved': 'حُفظ',
  's6aj.home.failed': 'تعذّر حفظ ترتيب الرئيسية.',

  's6aj.deadEnds.title': 'صفحات بلا روابط',
  's6aj.deadEnds.empty': 'كل صفحة تربط إلى مكان ما.',
  's6aj.deadEnds.failed': 'تعذّرت قراءة الصفحات بلا روابط.',
  's6aj.deadEnds.incoming':
    '{count, plural, zero {لا شيء يربط هنا} one {صفحة واحدة تربط هنا} two {صفحتان تربطان هنا} few {# صفحات تربط هنا} many {# صفحة تربط هنا} other {# صفحة تربط هنا}}',
  's6aj.deadEnds.suggest': 'تذكر بالفعل',
  's6aj.deadEnds.exempt': 'مستبعَدة',
  's6aj.deadEnds.reason.stub': 'أقصر من أن تُحسب',
  's6aj.deadEnds.reason.trashed': 'في المهملات',
  's6aj.deadEnds.reason.unreadable': 'لا يمكنك فتحها',

  's6aj.external.title': 'روابط خارجية',
  's6aj.external.empty': 'هذه الصفحة لا تربط إلى خارج مساحة العمل.',
  's6aj.external.failed': 'تعذّرت قراءة الروابط الخارجية.',
  's6aj.external.check': 'تحقق الآن',
  's6aj.external.checking': 'جارٍ التحقق…',
  's6aj.external.due': 'حان وقت التحقق',
  's6aj.external.never': 'لم يُتحقق منه بعد',
  's6aj.external.crossHost': 'ينتقل إلى موقع آخر',
  's6aj.external.refused.private': 'العنوان الخاص لا يُتحقق منه أبدًا.',
  's6aj.external.refused.loopback': 'عنوان الاسترجاع لا يُتحقق منه أبدًا.',
  's6aj.external.refused.scheme': 'تُفحص عناوين http وhttps فقط.',
  's6aj.external.refused.malformed': 'لا يمكن قراءة هذا العنوان.',

  's6aj.anchors.title': 'روابط العناوين',
  's6aj.anchors.empty': 'لا عناوين في هذه الصفحة بعد.',
  's6aj.anchors.failed': 'تعذّرت قراءة روابط العناوين.',
  's6aj.anchors.copied': 'نُسخ',

  's6aj.humanId.title': 'معرّف الصفحة',
  's6aj.humanId.thisPage': 'معرّف هذه الصفحة',
  's6aj.humanId.noId': 'لا معرّف مقروء لهذه الصفحة بعد.',
  's6aj.humanId.format': 'صيغة المعرّف للصفحات الجديدة',
  's6aj.humanId.prefix': 'بادئة ورقم (ZK-0042)',
  's6aj.humanId.timestamp': 'طابع زمني (12 رقمًا)',
  's6aj.humanId.prefixLabel':
    'البادئة، من حرف إلى {max, plural, zero {صفر أحرف} one {حرف واحد} two {حرفين} few {# أحرف} many {# حرفًا} other {# حرف}}',
  's6aj.humanId.save': 'حفظ',
  's6aj.humanId.saved': 'حُفظ',
  's6aj.humanId.next': 'المعرّف التالي: {id}',
  's6aj.humanId.mixed': 'تحمل مساحة العمل هاتين الصيغتين معًا؛ تحتفظ المعرّفات الحالية بصيغتها.',
  's6aj.humanId.none': 'لم تُختر صيغة بعد، لذا تحتفظ الصفحات بمعرّفاتها الطويلة.',
  's6aj.humanId.failed': 'تعذّر حفظ صيغة المعرّف.',
}
