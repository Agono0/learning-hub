export const ar: Record<string, string> = {
  'l11d.publish.title': 'راجع قبل أن تنشر',
  'l11d.publish.intro':
    'لا يُنشر شيء حتى تضغط الزر أدناه. يمكنك سحب الإصدار لاحقًا، وتبقى النسخ المثبّتة كما هي.',
  'l11d.publish.open': 'مراجعة ونشر',
  'l11d.publish.running': 'جارٍ إجراء الفحوصات',
  'l11d.publish.ready': 'جاهز للنشر',
  'l11d.publish.blocked':
    '{count, plural, zero {لا أخطاء.} one {أصلح خطأً واحدًا قبل النشر.} two {أصلح خطأين قبل النشر.} few {أصلح # أخطاء قبل النشر.} many {أصلح # خطأً قبل النشر.} other {أصلح # خطأ قبل النشر.}}',
  'l11d.publish.warnings':
    '{count, plural, zero {لا تحذيرات.} one {تحذير واحد. يمكنك النشر مع ذلك.} two {تحذيران. يمكنك النشر مع ذلك.} few {# تحذيرات. يمكنك النشر مع ذلك.} many {# تحذيرًا. يمكنك النشر مع ذلك.} other {# تحذير. يمكنك النشر مع ذلك.}}',
  'l11d.publish.summary': 'ما الذي سيُنشر',
  'l11d.publish.version': 'الإصدار',
  'l11d.publish.size': 'الحجم',
  'l11d.publish.sizeValue':
    '{kb} ك.ب في {files, plural, zero {لا ملفات} one {ملف واحد} two {ملفين} few {# ملفات} many {# ملفًا} other {# ملف}}',
  'l11d.publish.languages': 'اللغات',
  'l11d.publish.noteLabel': 'ما الذي تغيّر',
  'l11d.publish.noteHint': '{count} من {limit} حرفًا. يقرأ المتعلّمون هذا في سجل التغييرات.',
  'l11d.publish.handle': 'معرّفك',
  'l11d.publish.visibility': 'من يستطيع التثبيت',
  'l11d.publish.visibility.invite': 'يستطيع التثبيت من لديه دعوة فقط.',
  'l11d.publish.visibility.link': 'يستطيع التثبيت أي شخص لديه الرابط.',
  'l11d.publish.visibility.fixed': 'لهذا القالب قناة بالفعل. تبقى رؤيتها كما هي: {words}',
  'l11d.publish.linkWarning':
    'الرابط يعمل مثل المفتاح. من يحصل عليه يستطيع تثبيت هذا القالب ونسخه، ولا يمكنك سحب الرابط ممن حصلوا عليه.',
  'l11d.publish.linkConfirm': 'أفهم أن أي شخص لديه الرابط يستطيع تثبيت هذا القالب.',
  'l11d.publish.rights':
    'أنا صاحب هذا القالب أو أملك حق استخدام كل ما فيه، ولا يحتوي على بيانات شخصية.',
  'l11d.publish.dryRun': 'افحص الحزمة',
  'l11d.publish.dryRunOk': 'تم التحقق من الحزمة: {kb} ك.ب، البصمة {hash}. سيثبّتها الجهاز كما هي.',
  'l11d.publish.dryRunUpdate':
    'تم التحقق من الحزمة، لكن هذا التطبيق يحتاج إلى تحديث قبل أن يثبّتها.',
  'l11d.publish.dryRunFailed': 'فشل فحص الحزمة عند {stage}: {message}',
  'l11d.publish.confirm': 'انشر الإصدار',
  'l11d.publish.publishing': 'جارٍ النشر',
  'l11d.publish.retry': 'حاول مجددًا',
  'l11d.publish.cancel': 'إلغاء',
  'l11d.publish.published': 'نُشر الإصدار {version} في القناة {channel}.',
  'l11d.publish.failed': 'تعذّر النشر: {reason}',
  'l11d.check.document-error': 'مشكلة في القالب: {message}',
  'l11d.check.document-warning': 'ملاحظة على القالب: {message}',
  'l11d.check.asset': 'مشكلة في أحد الملفات: {message}',
  'l11d.check.dynamic-ref':
    'يختار ربط على {deckId} مجموعته أثناء التشغيل، ولا يستطيع المتعلّم تحديدها. استخدم اسم مجموعة ثابتًا.',
  'l11d.check.incomplete-language':
    'بعض النصوص بلا ترجمة إلى {language}. ستظهر هناك باللغة الافتراضية.',
  'l11d.check.no-rtl-variant':
    'لا توجد لغة تُكتب من اليمين إلى اليسار. سيرى قرّاء العربية الصفحة معكوسة لكن غير مضبوطة.',
  'l11d.check.rights-unconfirmed': 'أكّد أنك تملك الحقوق وأنه لا توجد بيانات شخصية بداخله.',
  'l11d.check.note-too-long': 'ملاحظة التغيير {chars} حرفًا والحد {limit}.',
  'l11d.check.no-change-note': 'لا توجد ملاحظة تغيير. سيرى المتعلّمون إصدارًا بلا شرح.',
  'l11d.check.not-installable': 'لا يستطيع هذا التطبيق رسم هذه العناصر: {widgets}.',
  'l11d.needs.title': 'ما يحتاجه هذا القالب',
  'l11d.needs.none': 'لا شيء غير التطبيق نفسه.',
  'l11d.needs.appVersion': 'الإصدار {version} من التطبيق أو أحدث',
  'l11d.needs.widgets':
    '{count, plural, zero {لا أنواع من العناصر} one {نوع واحد من العناصر} two {نوعان من العناصر} few {# أنواع من العناصر} many {# نوعًا من العناصر} other {# نوع من العناصر}}',
  'l11d.needs.sources':
    '{count, plural, zero {لا يقرأ أي قيمة من بيانات دراستك} one {يقرأ قيمة واحدة من بيانات دراستك} two {يقرأ قيمتين من بيانات دراستك} few {يقرأ # قيم من بيانات دراستك} many {يقرأ # قيمة من بيانات دراستك} other {يقرأ # قيمة من بيانات دراستك}}',
  'l11d.needs.content': 'المجموعات والخطط التي يتوقعها',
  'l11d.needs.capabilities': 'ما يُسمح له بفعله',
  'l11d.cap.readLearnerData': 'قراءة أعداد ومتوسطات من بيانات دراستك على هذا الجهاز.',
  'l11d.cap.storeLearnerInput': 'حفظ ما تكتبه أو تحدده فيه.',
  'l11d.cap.openExternalLink': 'فتح صفحة ويب، بعد تأكيدك فقط.',
  'l11d.cap.startStudy': 'بدء مراجعة أو مؤقت تركيز أو خطة.',
  'l11d.map.title': 'اختر مجموعاتك',
  'l11d.map.hint':
    'يذكر القالب هذه الأسماء. اختر واحدة من مجموعاتك لكل اسم أو تخطَّ. ما تتخطاه يظهر فارغًا.',
  'l11d.map.deck': 'المجموعة "{name}"',
  'l11d.map.blueprint': 'الخطة "{name}"',
  'l11d.map.skip': 'تخطَّ',
  'l11d.map.choose': 'اختر إحدى مجموعاتك',
  'l11d.map.noDecks': 'لا توجد لديك مجموعات بعد، لذلك ستبدأ هذه فارغة.',
  'l11d.install.updateApp':
    'يحتاج هذا القالب إلى إصدار أحدث من التطبيق، لذلك لم يُثبَّت. حدّث التطبيق وحاول مجددًا.',
  'l11d.install.updateAppMissing': 'الناقص: {missing}',
}
