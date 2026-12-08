export const ar: Record<string, string> = {
  'l8e.perf.title': 'الأداء',
  'l8e.perf.intro':
    'ما نزّله هذا المسار، وما ميزانيته، وما يحمّله التطبيق قبل أن يطلبه أحد. الميزانية معلنة لكل نوع شاشة لا لكل مسار: الشاشة الجديدة ترث ميزانية نوعها.',
  'l8e.perf.budget.heading': 'الميزانية حسب نوع الشاشة',
  'l8e.perf.budget.column.screen': 'الشاشة',
  'l8e.perf.budget.column.budget': 'الميزانية',
  'l8e.perf.budget.column.routes': 'المسارات',
  'l8e.perf.budget.column.why': 'لماذا هذا الرقم',
  'l8e.perf.thisPage.heading': 'هذه الصفحة',
  'l8e.perf.thisPage.measured':
    'نزّلت هذه الصفحة {kb} من جافاسكربت، مقابل ميزانية {budget} لنوع «{surface}».',
  'l8e.perf.thisPage.requests':
    '{count, plural, zero {لا ملفات سكربت} one {ملف سكربت واحد} two {ملفا سكربت} few {# ملفات سكربت} many {# ملف سكربت} other {# ملف سكربت}} - قياس هذا المتصفح الآن.',
  'l8e.perf.thisPage.unmeasured':
    'هذه الصفحة غير مقيسة. ميزانيتها {budget} لنوع «{surface}»، والرقم لا يأتي إلا من متصفح يبلّغ بما نزّله.',
  'l8e.perf.thisPage.noTiming':
    'لم يبلّغ المتصفح عن حجم النقل لسكربتات هذه الصفحة، فلا يوجد ما يُعرض بصدق. يحدث ذلك حين تأتي الاستجابة من ذاكرة التخزين المؤقت أو من أصل آخر بلا ترويسات توقيت.',
  'l8e.perf.thisPage.devBuild':
    'هذه نسخة تطوير: الملفات غير مصغّرة ولا مضغوطة، فالرقم لا يُقارن بالميزانية.',
  'l8e.perf.debt.heading': 'ما يُحمَّل قبل أن يُحتاج',
  'l8e.perf.debt.empty': 'لا حزمة ثقيلة تصل إلى أي مسار قبل أن يطلبها أحد.',
  'l8e.perf.debt.note':
    'الحزمة المستوردة مباشرة لا يستطيع المُجمِّع حذفها. أما التي تصل عبر ملف تجميع فيمكن حذفها، فتُعرض منفصلة ولا تُحسب بايتات نازلة.',
  'l8e.perf.debt.direct': 'مباشرة',
  'l8e.perf.debt.indirect': 'عبر ملف تجميع',
  'l8e.perf.debt.routes':
    '{count, plural, zero {لا مسارات} one {مسار واحد} two {مساران} few {# مسارات} many {# مسارًا} other {# مسار}}',
  'l8e.perf.debt.via': 'عبر {file}',
  'l8e.perf.debt.viaLabel': 'عبر',
  'l8e.perf.heavy.heading': 'الحزم الثقيلة وأين يُسمح بتحميلها',
  'l8e.perf.heavy.column.package': 'الحزمة',
  'l8e.perf.heavy.column.weight': 'الحجم المنشور',
  'l8e.perf.heavy.column.rule': 'القاعدة',
  'l8e.perf.heavy.onDemand': 'عند الطلب فقط',
  'l8e.perf.heavy.always': 'مسموحة دائمًا',
  'l8e.perf.heavy.allowedOn': 'مسموحة على {routes}',
  'l8e.perf.heavy.weightNote':
    'الحجم المنشور هو كامل حزمة npm، للترتيب فقط. الميزانية تُقارن ببايتات مقيسة في المتصفح، ولا تُقارن بهذا العمود أبدًا.',
  'l8e.perf.scan.taken': 'مُسح في {date} على الالتزام {commit}، {pages, plural, zero {صفر صفحات} one {صفحة واحدة} two {صفحتان} few {# صفحات} many {# صفحة} other {# صفحة}}.',
  'l8e.perf.scan.unknownCommit': 'مُسح في {date}، {pages, plural, zero {صفر صفحات} one {صفحة واحدة} two {صفحتان} few {# صفحات} many {# صفحة} other {# صفحة}}.',
  'l8e.perf.scan.missing': 'لا يوجد مسح محفوظ بعد. شغّل npm run check:perf لكتابة واحد.',
  'l8e.perf.record.note': 'سجل واحد لكل إصدار، بالجهاز وطريقة القياس، في docs/perf.',
  'l8e.perf.surface.study': 'المراجعة اليومية',
  'l8e.perf.surface.reader': 'القراءة',
  'l8e.perf.surface.studio': 'الاستوديو',
  'l8e.perf.surface.scene': 'مشهد ثلاثي الأبعاد',
  'l8e.perf.surface.settings': 'الإعدادات',
  'l8e.perf.surface.admin': 'الإدارة',
  'l8e.perf.surface.auth': 'الدخول والروابط المشتركة',
  'l8e.perf.surface.other': 'غير مصنّفة',
  'l8e.perf.status.under': 'داخل الميزانية',
  'l8e.perf.status.over': 'فوق الميزانية',
  'l8e.perf.status.unmeasured': 'غير مقيسة',
  'l8e.perf.status.invalid': 'رقم غير صالح',
  'l8e.perf.verdict.under': '{kb} من أصل {budget}، والمتبقي {diff}.',
  'l8e.perf.verdict.over': '{kb} من أصل {budget}، والتجاوز {diff}.',
  'l8e.perf.budget.why.study':
    'الحلقة اليومية. يفتحها المتعلّم عدة مرات في اليوم على الهاتف، وغالبًا على بيانات الجوال.',
  'l8e.perf.budget.why.reader': 'القراءة أخف سطح في المنتج: نص وطبقة تظليل ولا شيء آخر.',
  'l8e.perf.budget.why.studio':
    'الاستوديو سطح عمل فيه لوحة رسم أو رسم بياني أو مشهد ثلاثي الأبعاد.',
  'l8e.perf.budget.why.scene':
    'مسار مشهد ثلاثي الأبعاد يرسم لوحة WebGL كمحتواه: المحرّك هو الصفحة نفسها.',
  'l8e.perf.budget.why.settings':
    'الإعدادات تُزار نادرًا وتُقرأ ببطء. تحميل أولي كبير هنا لا يقدّم شيئًا.',
  'l8e.perf.budget.why.admin': 'سطوح المالك ومساحة العمل تُستخدم على مكتبي بواسطة مسؤول.',
  'l8e.perf.budget.why.auth':
    'صفحة الدخول أو المشاركة العامة هي أول ما يراه الشخص، فلا مساحة فيها لتحميل ثقيل.',
  'l8e.perf.budget.why.other': 'الافتراضي لأي مسار لا تسمّيه قاعدة.',
  'l8e.perf.debt.why.three': 'محرّك WebGL. لا يحتاجه إلا مسار ثلاثي الأبعاد.',
  'l8e.perf.debt.why.dnd-kit-core': 'السحب والإفلات. لا يحتاجه إلا سطح يسحب شيئًا فعليًا.',
  'l8e.perf.debt.why.react-markdown':
    'مُصيّر Markdown مع خط أنابيب remark وrehype، يُوصل عبر ملف إعادة التصدير `@/ui`.',
  'l8e.perf.debt.why.katex': 'تنضيد المعادلات، يُوصل عبر سجل مُصيّرات المحرر.',
  'l8e.perf.debt.why.rehype-katex':
    'جزء من خط أنابيب Markdown في src/ui/Markdown.tsx، يُوصل عبر `@/ui`.',
  'l8e.perf.debt.why.remark-math': 'إضافة الرياضيات في خط الأنابيب نفسه، تُوصل عبر `@/ui`.',
}
