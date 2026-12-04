/**
 * Message keys owned by the performance lane (spec 16.40, SPD-003 and SPD-008).
 * Add this lane's keys here, in both locales, and nowhere else.
 *
 * The reason strings a reader sees under a budget or a finding are catalog keys, not the English
 * prose stored in `budgets.json` and `scripts/perf-eager-baseline.json`. Those files stay the data
 * source: they are read by the release record and by the gate, which have no locale. The panel asks
 * for the key first and falls back to the stored sentence, so an Arabic screen never shows English
 * because a translation was forgotten, and a new package shows its reason instead of an empty cell.
 */
export const en: Record<string, string> = {
  'l8e.perf.title': 'Performance',
  'l8e.perf.intro':
    'What this page downloaded, what its budget is, and what the app loads before anyone asks for it. A budget is stated per kind of screen, not per route: a new screen inherits the budget of the kind of thing it is.',
  'l8e.perf.budget.heading': 'Budget by kind of screen',
  'l8e.perf.budget.column.screen': 'Screen',
  'l8e.perf.budget.column.budget': 'Budget',
  'l8e.perf.budget.column.routes': 'Routes',
  'l8e.perf.budget.column.why': 'Why this number',
  'l8e.perf.thisPage.heading': 'This page',
  'l8e.perf.thisPage.measured':
    'This page downloaded {kb} of JavaScript against a {budget} budget for a {surface} screen.',
  'l8e.perf.thisPage.requests':
    '{count, plural, one {# script file} other {# script files}}, measured in this browser just now.',
  'l8e.perf.thisPage.unmeasured':
    'This page is not measured. Its budget is {budget} for a {surface} screen, and a number only comes from a browser that reports what it downloaded.',
  'l8e.perf.thisPage.noTiming':
    'The browser reported no transfer size for the scripts on this page, so there is nothing honest to show. That happens when the response came from the cache or from another origin without timing headers.',
  'l8e.perf.thisPage.devBuild':
    'This is a development build: the files are not minified or compressed, so the number is not comparable to the budget.',
  'l8e.perf.thisPage.budgetOnly': 'Budget {budget} for a {surface} screen.',
  'l8e.perf.debt.heading': 'Loaded before it is needed',
  'l8e.perf.debt.empty': 'No heavy package reaches a route before someone asks for it.',
  'l8e.perf.debt.note':
    'A package imported directly cannot be dropped by the bundler. One reached only through a barrel can be, so those are listed separately and are not counted as shipped bytes.',
  'l8e.perf.debt.direct': 'direct',
  'l8e.perf.debt.indirect': 'through a barrel',
  'l8e.perf.debt.routes': '{count, plural, one {# route} other {# routes}}',
  'l8e.perf.debt.via': 'via {file}',
  'l8e.perf.debt.viaLabel': 'via',
  'l8e.perf.heavy.heading': 'Heavy packages and where they may load',
  'l8e.perf.heavy.column.package': 'Package',
  'l8e.perf.heavy.column.weight': 'Published size',
  'l8e.perf.heavy.column.rule': 'Rule',
  'l8e.perf.heavy.onDemand': 'On demand only',
  'l8e.perf.heavy.always': 'Always allowed',
  'l8e.perf.heavy.allowedOn': 'Allowed on {routes}',
  'l8e.perf.heavy.weightNote':
    'Published size is the whole npm tarball, for ranking only. The budget is compared against bytes measured in the browser, never against this column.',
  'l8e.perf.scan.taken': 'Scanned {date} at {commit}, {pages} pages.',
  'l8e.perf.scan.unknownCommit': 'Scanned {date}, {pages} pages.',
  'l8e.perf.scan.missing': 'No saved scan yet. Run npm run check:perf to write one.',
  'l8e.perf.record.note':
    'One record per release, with the device and the method, lives in docs/perf.',
  'l8e.perf.surface.study': 'Study',
  'l8e.perf.surface.reader': 'Reading',
  'l8e.perf.surface.studio': 'Studio',
  'l8e.perf.surface.scene': '3D scene',
  'l8e.perf.surface.settings': 'Settings',
  'l8e.perf.surface.admin': 'Admin',
  'l8e.perf.surface.auth': 'Sign-in and shared links',
  'l8e.perf.surface.other': 'Unclassified',
  'l8e.perf.status.under': 'Under budget',
  'l8e.perf.status.over': 'Over budget',
  'l8e.perf.status.unmeasured': 'Not measured',
  'l8e.perf.status.invalid': 'Not a usable number',
  'l8e.perf.verdict.under': '{kb} of {budget}, {diff} left.',
  'l8e.perf.verdict.over': '{kb} of {budget}, {diff} over.',
  'l8e.perf.budget.why.study':
    'The daily loop. A learner opens it several times a day on a phone, often on mobile data.',
  'l8e.perf.budget.why.reader':
    'Reading is the lightest surface in the product: text, a highlight layer and nothing else.',
  'l8e.perf.budget.why.studio':
    'A studio is a working surface with a canvas, a graph or a 3D scene.',
  'l8e.perf.budget.why.scene':
    'A 3D scene route paints a WebGL canvas as its content: the engine is the page.',
  'l8e.perf.budget.why.settings':
    'Settings is visited rarely and read slowly. A large first load here buys nothing.',
  'l8e.perf.budget.why.admin':
    'Owner and workspace surfaces are used on a desktop by an administrator.',
  'l8e.perf.budget.why.auth':
    'A sign-in or public share page is the first thing a person sees, so it has the least room to be heavy.',
  'l8e.perf.budget.why.other': 'The default for a route no rule names.',
  'l8e.perf.debt.why.three': 'A WebGL engine. Only a 3D route needs it.',
  'l8e.perf.debt.why.dnd-kit-core':
    'Drag and drop. Only a surface that actually drags something needs it.',
  'l8e.perf.debt.why.react-markdown':
    'A markdown renderer with a remark and rehype pipeline, reached through the `@/ui` barrel.',
  'l8e.perf.debt.why.katex': 'Math typesetting, reached through the editor renderer registry.',
  'l8e.perf.debt.why.rehype-katex':
    'Part of the markdown pipeline in src/ui/Markdown.tsx, reached through `@/ui`.',
  'l8e.perf.debt.why.remark-math':
    'The math plugin in the same markdown pipeline, reached through `@/ui`.',
}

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
  'l8e.perf.thisPage.budgetOnly': 'الميزانية {budget} لنوع «{surface}».',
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
  'l8e.perf.scan.taken': 'مُسح في {date} على الالتزام {commit}، {pages} صفحة.',
  'l8e.perf.scan.unknownCommit': 'مُسح في {date}، {pages} صفحة.',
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
