/**
 * Arabic (Modern Standard) for the S43 lane. See s4-english-leftovers.ts for scope and the bidi
 * convention: Latin machine runs stay wrapped in FSI/PDI so terminal punctuation keeps its side.
 * Plural messages carry every Arabic category (zero/one/two/few/many/other).
 */
export const ar: Record<string, string> = {
  // ---- shared ----
  's4.el.shared.loadFailure.tryAgain': 'حاول مجددًا',

  // ---- /analytics ----
  's4.el.analytics.title': 'التحليلات',
  's4.el.analytics.subtitle': 'كل شيء محسوب من سجل مراجعاتك وبيانات تركيزك وجسدك الفعلية.',
  's4.el.analytics.loading': 'جارٍ تحميل التحليلات',
  's4.el.analytics.today.reviews': 'مراجعات اليوم',
  's4.el.analytics.today.correctPct': '٪ الصواب اليوم',
  's4.el.analytics.today.avg': 'المتوسط لكل مراجعة',
  's4.el.analytics.today.empty': 'لا مراجعات اليوم بعد — تظهر الإحصاءات بعد جلستك الأولى.',
  's4.el.analytics.hour.none': '⁨{hour}:00⁩ — لا مراجعات بعد',
  's4.el.analytics.hour.sparse':
    '⁨{hour}:00⁩ — بيانات غير كافية ({count, plural, zero {# مراجعات} one {مراجعة واحدة} two {مراجعتان} few {# مراجعات} many {# مراجعة} other {# مراجعة}})',
  's4.el.analytics.hour.rate':
    '⁨{hour}:00⁩ — {pct}٪ صواب ({count, plural, zero {# مراجعات} one {مراجعة واحدة} two {مراجعتان} few {# مراجعات} many {# مراجعة} other {# مراجعة}})',
  's4.el.analytics.bestHours.insufficient':
    'لا بيانات كافية بعد — تظهر دقة الساعة بعد {n, plural, zero {صفر مراجعات} one {مراجعة واحدة} two {مراجعتين} few {# مراجعات} many {# مراجعة} other {# مراجعة}} فيها.',
  's4.el.analytics.bestHours.single':
    'حتى الآن ⁨{window}⁩ وحدها لديها مراجعات كافية ({pct}٪ صواب).',
  's4.el.analytics.bestHours.steady': 'استدعاؤك ثابت عبر ساعات نشاطك (نحو {pct}٪ صواب).',
  's4.el.analytics.bestHours.spread':
    'تستدعي بأفضل صورة نحو ⁨{bestWindow}⁩ ({bestPct}٪ صواب) وبأسوأ صورة نحو ⁨{worstWindow}⁩ ({worstPct}٪).',
  's4.el.analytics.retention.label': 'الاستبقاء الحقيقي (المراجعات التي اجتزتها)',
  's4.el.analytics.retention.footnote':
    '{count, plural, zero {لا مراجعات ناضجة} one {مراجعة ناضجة واحدة} two {مراجعتان ناضجتان} few {# مراجعات ناضجة} many {# مراجعة ناضجة} other {# مراجعة ناضجة}} · الهدف {target}٪',
  's4.el.analytics.score.label': 'درجة التعلم (هذا الأسبوع)',
  's4.el.analytics.score.retention': 'الاستبقاء {n}٪',
  's4.el.analytics.score.focus': 'التركيز {n}٪',
  's4.el.analytics.score.volume': 'الحجم {n}٪',
  's4.el.analytics.forecast.label': 'التوقع — البطاقات المستحقة في الثلاثين يومًا القادمة',
  's4.el.analytics.forecast.axisToday': 'اليوم',
  's4.el.analytics.forecast.axisLater': 'لاحقًا ←',
  's4.el.analytics.heatmap.cell':
    '⁨{date}⁩: {count, plural, zero {# مراجعات} one {مراجعة واحدة} two {مراجعتان} few {# مراجعات} many {# مراجعة} other {# مراجعة}}',

  // ---- /analytics review heatmap, year / month / week (RH-001) ----
  's4.el.rh.title': 'نشاط المراجعة',
  's4.el.rh.subtitle': 'كل يوم راجعت فيه، مظلل بقدر ما راجعت — أعداد حقيقية من سجل المراجعات.',
  's4.el.rh.range.label': 'نطاق الخريطة',
  's4.el.rh.range.year': 'سنة',
  's4.el.rh.range.month': 'شهر',
  's4.el.rh.range.week': 'أسبوع',
  's4.el.rh.count': '{count}',
  's4.el.rh.cell':
    '⁨{date}⁩: {count, plural, zero {لا مراجعات} one {مراجعة واحدة} two {مراجعتان} few {# مراجعات} many {# مراجعة} other {# مراجعة}}',
  's4.el.rh.summary.total':
    '{count, plural, zero {لا مراجعات في هذا النطاق} one {مراجعة واحدة في هذا النطاق} two {مراجعتان في هذا النطاق} few {# مراجعات في هذا النطاق} many {# مراجعة في هذا النطاق} other {# مراجعة في هذا النطاق}}',
  's4.el.rh.summary.activeDays':
    '{count, plural, zero {لا أيام فيها مراجعات} one {يوم واحد فيه مراجعات} two {يومان فيهما مراجعات} few {# أيام فيها مراجعات} many {# يومًا فيه مراجعات} other {# يوم فيه مراجعات}}',
  's4.el.rh.summary.longestRun':
    '{count, plural, zero {لا سلسلة بعد} one {أطول سلسلة يوم واحد} two {أطول سلسلة يومان} few {أطول سلسلة # أيام} many {أطول سلسلة # يومًا} other {أطول سلسلة # يوم}}',
  's4.el.rh.summary.busiest':
    'أكثر يوم ازدحامًا ⁨{date}⁩ — {count, plural, zero {لا مراجعات} one {مراجعة واحدة} two {مراجعتان} few {# مراجعات} many {# مراجعة} other {# مراجعة}}',
  's4.el.rh.summary.busiestNone': 'لا يوم مزدحم بعد',
  's4.el.rh.legend.less': 'أقل',
  's4.el.rh.legend.more': 'أكثر',
  's4.el.rh.empty': 'لا مراجعات في هذا النطاق بعد. تبقى الخلايا فارغة بدل تظليل نشاط لم يحدث.',
  's4.el.rh.aria.year':
    'نشاط المراجعة في آخر {count, plural, zero {لا أسابيع} one {أسبوع واحد} two {أسبوعان} few {# أسابيع} many {# أسبوعًا} other {# أسبوع}}، عمود لكل أسبوع، من ⁨{from}⁩ إلى ⁨{to}⁩',
  's4.el.rh.aria.month': 'نشاط المراجعة في الشهر، من ⁨{from}⁩ إلى ⁨{to}⁩',
  's4.el.rh.aria.week': 'نشاط المراجعة في الأسبوع، من ⁨{from}⁩ إلى ⁨{to}⁩',
  's4.el.rh.scrollHint': 'مرّر جانبًا لرؤية أسابيع أقدم.',
  's4.el.analytics.calibration.title': 'المعايرة فوق المعرفية ومخطط الموثوقية',
  's4.el.analytics.calibration.subtitle':
    'ميرفي (1973) وليختنشتاين (1982): يقيس مدى تطابق توقعك لاستبقاء ذاكرتك مع الواقع.',
  's4.el.analytics.calibration.brier': 'درجة براير:',
  's4.el.analytics.calibration.bias': '{bias}٪ انحياز',
  's4.el.analytics.calibration.curve': 'منحنى الموثوقية (الخط المتقطع = المعايرة المثالية y=x)',
  's4.el.analytics.calibration.axes': 'س: المتوقع | ص: الفعلي',
  's4.el.analytics.calibration.th.predicted': 'المتوقع',
  's4.el.analytics.calibration.th.actual': 'الفعلي',
  's4.el.analytics.calibration.th.n': 'العدد',
  's4.el.analytics.calibration.th.read': 'القراءة',
  's4.el.analytics.calibration.read.noData': 'لا بيانات',
  's4.el.analytics.calibration.read.calibrated': 'معايَر (تعرف ما تعرفه)',
  's4.el.analytics.calibration.read.overconfident': 'ثقة زائدة — التوقعات فوق الواقع',
  's4.el.analytics.trainer.label': 'مدرّب المعايرة — واثق لكن مخطئ',
  's4.el.analytics.trainer.summary':
    '{count, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}} ميّزتها «واثق» ثم أخفقت فيها. تُصحَّح الأخطاء الواثقة بإعادة اختبار فورية — تدرّب عليها الآن (جلسة المراجعة تعيد البطاقات الواثقة الخاطئة أولًا).',
  's4.el.analytics.trainer.drill': 'تدرّب عليها في المراجعة',
  's4.el.analytics.trainer.healthy': 'لا إجابات واثقة خاطئة مؤخرًا — المعايرة تبدو سليمة.',
  's4.el.analytics.trainer.empty':
    'أجب عن بعض المراجعات (مع علامة واثق/غير واثق) وتمتلئ قائمة التدريب هنا.',
  's4.el.analytics.timeOfDay.label': 'الأداء حسب وقت اليوم',
  's4.el.analytics.timeOfDay.cell':
    '⁨{hour}:00⁩ — {count, plural, zero {# مراجعات} one {مراجعة واحدة} two {مراجعتان} few {# مراجعات} many {# مراجعة} other {# مراجعة}}، {pct} صواب',
  's4.el.analytics.timeOfDay.legend': 'ارتفاع العمود = معدل الصواب · الأخضر = ساعات ذروتك (≥90٪)',
  's4.el.analytics.bestHours.label': 'أفضل ساعاتك — دقة الاستدعاء حسب الساعة المحلية',
  's4.el.analytics.bestHours.grey':
    'الخانات الرمادية فيها أقل من {n, plural, zero {صفر مراجعات} one {مراجعة واحدة} two {مراجعتين} few {# مراجعات} many {# مراجعة} other {# مراجعة}} — بيانات غير كافية',
  's4.el.analytics.leaks.label': 'تسريبات التركيز — تبديلات التبويب يوميًا (الصراحة أولًا)',
  's4.el.analytics.leaks.empty': 'لا جلسات تركيز بعد.',
  's4.el.analytics.leaks.cell':
    '⁨{date}⁩: {leaks, plural, zero {صفر تسريبة} one {تسريبة واحدة} two {تسريبتان} few {# تسريبات} many {# تسريبة} other {# تسريبة}} في {sessions, plural, zero {صفر جلسة} one {جلسة واحدة} two {جلستين} few {# جلسات} many {# جلسة} other {# جلسة}}',
  's4.el.analytics.leaks.row':
    '⁨{date}⁩: {leaks} تسريبة / {sessions, plural, zero {لا جلسات} one {جلسة واحدة} two {جلستان} few {# جلسات} many {# جلسة} other {# جلسة}}',
  's4.el.analytics.leaks.rowAvg': '· متوسط {avg}',

  // ---- /forms ----
  's4.el.forms.title': 'النماذج',
  's4.el.forms.workspace': 'مساحة العمل',
  's4.el.forms.database': 'قاعدة البيانات',
  's4.el.forms.form': 'النموذج',
  's4.el.forms.empty': 'لا نماذج في قاعدة البيانات هذه بعد.',
  's4.el.forms.missing': 'هذا النموذج غير موجود: {id}. ربما حُذف أو هو في مساحة عمل أخرى.',
  's4.el.forms.tabsLabel': 'أدوات النموذج',
  's4.el.forms.tab.fields': 'الحقول',
  's4.el.forms.tab.responses': 'الردود',
  's4.el.forms.tab.versions': 'الإصدارات',
  's4.el.forms.tab.abuse': 'إساءة الاستخدام والتخزين',
  's4.el.forms.tab.settings': 'الإعدادات',
  's4.el.forms.tab.embed': 'التضمين',

  // ---- /diagnostics/platform-server ----
  's4.el.platformServer.title': 'خادم المنصة',
  's4.el.platformServer.subtitle':
    'ما سيفعله هذا الخادم بالإعدادات التي لديه فعلًا: من يصله الملخص، وماذا يحدث عند فشل التسليم، وما الذي يرفضه الحارس.',
  's4.el.platformServer.measured': 'قِيس في {when}.',
  's4.el.platformServer.pending': 'جارٍ قراءة إعدادات هذا الجهاز…',
  's4.el.platformServer.error': 'تعذّر على هذه الشاشة قراءة إعدادات الخادم.',
  's4.el.platformServer.boundary.section':
    'تعذّرت قراءة هذا القسم من إعدادات هذا الجهاز. بقية الصفحة تعرض ما أمكن قراءته.',
  's4.el.platformServer.boundary.report':
    'تعذّرت قراءة التقرير بما يكفي لرسم أقسامه. الترويسة أعلاه هي ما أمكن لهذه الصفحة تأكيده.',
  's4.el.platformServer.boundary.probe': 'تعذّر رسم المسبار. التقرير أعلاه غير متأثر.',
  's4.el.platformServer.measured.unknown': 'في وقت لم يذكره التقرير',
  's4.el.platformServer.server.title': 'الخادم',
  's4.el.platformServer.server.note':
    'يُحسم المضيف والمنفذ بالطريقة نفسها التي يحسمهما الخادم بلا واجهة، لذلك يبيّن عمود المصدر أي المدخلات الثلاثة فاز.',
  's4.el.platformServer.server.nameVersion': 'الاسم والإصدار',
  's4.el.platformServer.server.bind': 'الربط',
  's4.el.platformServer.server.hostSource': 'مصدر المضيف',
  's4.el.platformServer.server.portSource': 'مصدر المنفذ',
  's4.el.platformServer.server.baseUrl': 'الرابط الأساسي',
  's4.el.platformServer.server.loopback': 'محلي فقط',
  's4.el.platformServer.server.loopback.yes': 'نعم',
  's4.el.platformServer.server.loopback.no': 'لا — الربط موسَّع',
  's4.el.platformServer.server.dbPath': 'مسار قاعدة البيانات',
  's4.el.platformServer.server.dbPath.unknown': '(غير معروف)',
  's4.el.platformServer.digest.title': 'الملخص',
  's4.el.platformServer.digest.note':
    'خطة الملخص الأسبوعي القادم على المشتركين المهيأين في هذا الجهاز. لا تتصل هذه الشاشة بأي خطاف ولا ترسل أي ملخص.',
  's4.el.platformServer.digest.window': 'النافذة',
  's4.el.platformServer.digest.subscribers': 'المشتركون',
  's4.el.platformServer.digest.targets': 'الأهداف',
  's4.el.platformServer.digest.skipped': 'المتخطَّون',
  's4.el.platformServer.digest.none': 'لا شيء',
  's4.el.platformServer.digest.fatal': 'الفشل قاتل',
  's4.el.platformServer.digest.fatal.yes': 'نعم — مشترك حرج من الأهداف',
  's4.el.platformServer.digest.fatal.no': 'لا — بذل قصارى',
  's4.el.platformServer.delivery.title': 'التسليم وإعادة المحاولة',
  's4.el.platformServer.delivery.note':
    'ما تفعله السياسة بعد محاولة واحدة، لردٍّ قابل لإعادة المحاولة ولردٍّ غير قابل. تسليم الخادم نفسه محاولة واحدة بمهلة، لذا هذه هي القاعدة لا السلوك الساري.',
  's4.el.platformServer.delivery.timeout': 'المهلة',
  's4.el.platformServer.delivery.timeout.value': '{ms} م.ث',
  's4.el.platformServer.delivery.policy': 'السياسة',
  's4.el.platformServer.delivery.policy.value':
    '{attempts, plural, zero {صفر محاولة} one {محاولة واحدة} two {محاولتان} few {# محاولات} many {# محاولة} other {# محاولة}}، أساس {baseMs} م.ث، سقف {maxMs} م.ث',
  's4.el.platformServer.delivery.schedule': 'الجدول',
  's4.el.platformServer.delivery.totalWait': 'إجمالي الانتظار',
  's4.el.platformServer.delivery.totalWait.value': '{s} ث',
  's4.el.platformServer.delivery.endpoint': 'نقطة نهاية تجيب بـ {status}',
  's4.el.platformServer.delivery.delivered': 'سُلّم',
  's4.el.platformServer.delivery.retry': 'إعادة محاولة بعد {ms} م.ث',
  's4.el.platformServer.delivery.giveUp': 'توقّف ({reason})',
  's4.el.platformServer.delivery.redirect': 'يُحسب 3xx تسليمًا',
  's4.el.platformServer.delivery.redirect.yes': 'نعم',
  's4.el.platformServer.delivery.redirect.no': 'لا — إعادة التوجيه ليست تسليمًا',
  's4.el.platformServer.push.title': 'الدفع',
  's4.el.platformServer.push.note': 'هل يملك مسار دفع الويب الاختياري زوج VAPID على هذا الجهاز.',
  's4.el.platformServer.push.configured': 'مهيأ',
  's4.el.platformServer.push.configured.yes': 'نعم',
  's4.el.platformServer.push.configured.no': 'لا — الملخص عبر الخطافات فقط',
  's4.el.platformServer.push.subject': 'موضوع VAPID',
  's4.el.platformServer.push.defaultSubject': 'الموضوع الافتراضي',
  's4.el.platformServer.guard.title': 'أحكام الحارس',
  's4.el.platformServer.guard.note':
    'سلّم الأحكام مطبَّق على ثلاثة طلبات تمثيلية مقابل إعدادات حارس هذا الجهاز، بترتيب إطلاق الفحوص.',
  's4.el.platformServer.guard.token': 'الرمز مهيأ',
  's4.el.platformServer.guard.yes': 'نعم',
  's4.el.platformServer.guard.no': 'لا',
  's4.el.platformServer.guard.allowedHosts': 'المضيفون المسموحون',
  's4.el.platformServer.guard.allowedHosts.default': 'المحلي والعناوين الرقمية فقط',
  's4.el.platformServer.guard.allowedOrigins': 'المصادر المسموحة',
  's4.el.platformServer.guard.allowedOrigins.none': 'لا شيء',
  's4.el.platformServer.guard.allowed': 'مسموح',
  's4.el.platformServer.guard.refused': 'مرفوض {status} ({reason})',
  's4.el.platformServer.routes.title': 'المسارات',
  's4.el.platformServer.routes.note':
    'سطح النظام كما يعلنه الخادم، محوَّلًا إلى بيان. مسارات المطابقة تُعدّ ولا تُدرج، لذا هذا وصف للسطح لا قائمة كاملة به.',
  's4.el.platformServer.routes.system': 'مسارات النظام',
  's4.el.platformServer.routes.public': 'العامة',
  's4.el.platformServer.routes.entries': 'مدخلات البيان',
  's4.el.platformServer.routes.matcher': 'مسارات المطابقة',
  's4.el.platformServer.routes.duplicates': 'المفاتيح المكررة',
  's4.el.platformServer.routes.duplicates.none': 'لا شيء',
  's4.el.platformServer.routes.notFound': 'إجابة المسار المجهول',
  's4.el.platformServer.http.title': 'غلاف HTTP',
  's4.el.platformServer.http.note': 'شكل الفشل على السلك، وأكبر جسم يقبله الخادم.',
  's4.el.platformServer.http.maxBody': 'أقصى جسم',
  's4.el.platformServer.http.maxBody.value': '{kib} ك.ب',
  's4.el.platformServer.http.exampleError': 'مثال خطأ',
  's4.el.platformServer.secrets.title': 'الأسرار',
  's4.el.platformServer.secrets.note':
    'قد تحمل روابط الخطافات رمزًا في المسار أو الاستعلام، لذا تعرض هذه الشاشة بادئة السجل ولا تعرض الرابط أبدًا.',
  's4.el.platformServer.secrets.rule': 'القاعدة',
  's4.el.platformServer.secrets.fragments': 'الأجزاء المحجوبة لكل مشترك',
  's4.el.platformServer.secrets.fragments.none': 'لا مشتركين مهيأين',

  // ---- platform probe panel ----
  's4.el.probe.title': 'اسأل القواعد',
  's4.el.probe.intro':
    'هذه المدخلات بحث في جدول، لا طلب. لا يُستدعى شيء ولا يُرسَل شيء: يُقارَن المسار بملفات المسارات التي يشحنها هذا البناء، ويُمرَّر الرمز والمصدر عبر القواعد نفسها التي يقرر بها الخادم.',
  's4.el.probe.field.path': 'المسار',
  's4.el.probe.field.method': 'الطريقة',
  's4.el.probe.field.status': 'خطاف يجيب بالرمز',
  's4.el.probe.field.origin': 'المصدر للمقارنة',
  's4.el.probe.exposure.q': 'هل يمكن الوصول إلى هذا الخادم من خارج هذا الجهاز؟',
  's4.el.probe.exposure.bound': 'مرتبط بـ ⁨{host}:{port}⁩',
  's4.el.probe.exposure.exposed': 'ما وراء المحلي، فيمكن لجهاز آخر بلوغ هذا المنفذ',
  's4.el.probe.exposure.loopback': 'محلي فقط، لذا لا يمكن لتحذير الربط المكشوف أن ينطلق هنا',
  's4.el.probe.exposure.warning': 'التحذير الذي يطبعه هذا الربط',
  's4.el.probe.exposure.noWarning': 'لا تحذير: الرمز مضبوط، فيجب أن يحمله كل طلب',
  's4.el.probe.boot.q': 'أي قاعدة بيانات فتح؟',
  's4.el.probe.boot.line': 'السطر الذي تطبعه هذه العملية عند الإقلاع',
  's4.el.probe.route.q': 'أي مسار سيجيب عن هذا المسار؟',
  's4.el.probe.route.noTable': 'لا ملفات مسارات في هذا البناء لقراءتها، فلا يمكن إجابة السؤال هنا.',
  's4.el.probe.route.pattern': 'مسار نمطي في الموضع {index}',
  's4.el.probe.route.plain': '⁨{path}⁩ في الموضع {index}',
  's4.el.probe.route.why': 'لماذا هذا',
  's4.el.probe.route.why.value': 'أول مدخل تطابق طريقته، وهو ترتيب فحص الموزِّع',
  's4.el.probe.route.system': 'هل هو من مسارات النظام في الخادم؟',
  's4.el.probe.route.system.public': 'نعم، ويجيب دون رمز',
  's4.el.probe.route.system.token': 'نعم، ويحتاج إلى رمز',
  's4.el.probe.route.system.no': 'لا، فيمر بالحارس العادي',
  's4.el.probe.route.table': 'الجدول',
  's4.el.probe.route.table.value':
    '{entries, plural, zero {صفر مدخل} one {مدخل واحد} two {مدخلان} few {# مدخلات} many {# مدخلًا} other {# مدخل}} من {files, plural, zero {صفر ملف مسارات} one {ملف مسارات واحد} two {ملفَي مسارات} few {# ملفات مسارات} many {# ملف مسارات} other {# ملف مسارات}}، {dynamic} منها ديناميكية',
  's4.el.probe.token.q': 'هل يجيب هذا الطلب دون رمز؟',
  's4.el.probe.token.body': 'جسم قد يعيده المسبار',
  's4.el.probe.token.body.exact': 'إجابة المسبار تمامًا',
  's4.el.probe.token.body.more': 'أكثر مما يجيب به المسبار، فليس هو',
  's4.el.probe.origin.q': 'لماذا رُفض هذا المصدر أم لا؟',
  's4.el.probe.origin.same': 'المصدر نفسه لهذا المضيف',
  's4.el.probe.origin.different': 'ليس المصدر نفسه',
  's4.el.probe.origin.why': 'لماذا',
  's4.el.probe.retry.q': 'هل يُعاد هذا الفشل، ومتى المحاولة التالية؟',
  's4.el.probe.retry.endpoint': 'نقطة نهاية تجيب بـ {status}',
  's4.el.probe.retry.yes': 'نعم، تُعاد',
  's4.el.probe.retry.no': 'لا، لا تُعاد',
  's4.el.probe.retry.afterFirst': 'بعد المحاولة الأولى',
  's4.el.probe.retry.retry': 'إعادة محاولة بعد {ms} م.ث',
  's4.el.probe.retry.giveUp': 'توقّف ({reason})',
  's4.el.probe.retry.timeline': 'التأخيرات محاولةً محاولة',
  's4.el.probe.retry.totalWait': 'إجمالي الانتظار',
  's4.el.probe.retry.totalWait.value': '{s} ث',
  's4.el.probe.refusals.q': 'ماذا يعود إلى الطلب المرفوض؟',
  's4.el.probe.push.q': 'هل يُحذف اشتراك الدفع الفاشل أم يُبقى؟',
  's4.el.probe.push.answers': 'خدمة الدفع تجيب بـ {status}',
  's4.el.probe.push.payload': 'الحمولة التي يحملها الدفع',
  's4.el.probe.push.mixed': 'جولة من ثلاثة: واحد مُرسَل وواحد محذوف وواحد فشل',
  's4.el.probe.push.mixed.value': '{sent} مُرسَل، {pruned} محذوف، {kept} مُبقى بعد فشل',
  's4.el.probe.push.logLine': 'السطر الذي تكتبه تلك الجولة في السجل',
  's4.el.probe.push.unconfigured': 'جولة بلا زوج VAPID',
  's4.el.probe.push.unconfigured.value': '{sent} مُرسَل، {pruned} محذوف — لا محاولة',
  's4.el.probe.digest.q': 'لماذا قد يُستبعد مشترك من ملخص؟',
  's4.el.probe.digest.typeMismatch.label': 'نوع الحدث ليس ما يريده',
  's4.el.probe.digest.typeMismatch.value': 'متخطًّى لعدم تطابق النوع',
  's4.el.probe.digest.filterFallback': 'مشترك له مرشح حقول خاص',
  's4.el.probe.digest.rejected': 'متخطًّى كـ {reason}: مرشحه الخاص رفض هذا الحدث',
  's4.el.probe.digest.hears': 'سيسمع هذا الحدث',
  's4.el.probe.policy.q': 'بماذا تتحلل حمولة السياسة المُدارة هذه؟',
  's4.el.probe.policy.accepted': 'القيم التي تضبطها',
  's4.el.probe.policy.rejected': 'القيم التي أخطأتها، فيبقى آخر قيمة سليمة',
  's4.el.probe.policy.none': 'لا شيء',
  's4.el.probe.policy.knownKeys': 'المفاتيح التي يجوز للتثبيت ضبطها',
  's4.el.probe.policy.conflict': 'جهاز يقول لا وسحابة تقول نعم',
  's4.el.probe.policy.conflict.value': 'تتحلل إلى {value}{conflictSuffix} — {rule}',
  's4.el.probe.policy.conflict.suffix': '، مع إبلاغ عن تعارض',
  's4.el.probe.policy.existingData': 'بيانات أُنشئت أثناء تشغيل ميزة',
  's4.el.probe.policy.existingData.readable': 'تبقى مقروءة',
  's4.el.probe.policy.existingData.unreadable': 'غير مقروءة',
  's4.el.probe.policy.orgCalls': 'نداءات الشبكة المقيدة بالمؤسسة',
  's4.el.probe.policy.orgCalls.allowed': 'مسموحة',
  's4.el.probe.policy.orgCalls.none': 'لا وجود لها في v1',
  's4.el.probe.policy.eventFields': 'ما يجوز لحدث السياسة تسجيله',

  // ---- /backup ----
  's4.el.backup.title': 'النسخ الاحتياطي والمزامنة والاستيراد/التصدير',
  's4.el.backup.subtitle':
    'مزامنة سحابية مجانية متعددة الأجهزة، ودمج ذكي غير إتلافي، واستيراد Anki، ولقطات كاملة',
  's4.el.backup.download.preparing': 'جارٍ التحضير…',
  's4.el.backup.download': 'تنزيل النسخة الاحتياطية',
  's4.el.backup.vault.note': 'خزنتك الخاصة ليست في هذا الملف. نسختها المشفّرة تُنزَّل من صفحة الخزنة.',
  's4.el.backup.sync.title': 'المزامنة السحابية المجانية',
  's4.el.backup.sync.lastSynced': 'آخر مزامنة {when}',
  's4.el.backup.sync.notSynced': 'لم تُزامَن بعد — اختر مزودًا مجانيًا أدناه',
  's4.el.backup.sync.devices': 'الأجهزة على هذا الهدف ({count})',
  's4.el.backup.sync.thisDevice': 'هذا الجهاز',
  's4.el.backup.sync.pushed': 'دُفع {when}',
  's4.el.backup.sync.pulled': 'سُحب {when}',
  's4.el.backup.sync.registered': 'مسجَّل',
  's4.el.backup.sync.provider': 'المزود السحابي (بلا خادم 100٪)',
  's4.el.backup.sync.provider.none': 'معطَّل (ملفات محلية فقط)',
  's4.el.backup.sync.provider.github': 'GitHub — Gist سري مجاني أو مستودع خاص',
  's4.el.backup.sync.provider.dropbox': 'Dropbox — مزامنة مجانية {gb} ج.ب',
  's4.el.backup.sync.provider.gdrive': 'Google Drive — مساحة مجانية {gb} ج.ب',
  's4.el.backup.sync.provider.webdav': '\u2068WebDAV — Nextcloud / Koofr / Fastmail / NAS\u2069',
  's4.el.backup.sync.encrypt': 'تشفير اللقطة من الطرف إلى الطرف (⁨AES-256-GCM⁩)',
  's4.el.backup.sync.passphrase.saved': '•••• عبارة المرور محفوظة محليًا (أدخلها للتغيير)',
  's4.el.backup.sync.passphrase.new': 'عبارة مرور التشفير (لا تغادر أجهزتك أبدًا)',
  's4.el.backup.github.token': 'رمز الوصول الشخصي (نطاق ⁨gist⁩ أو ⁨repo⁩)',
  's4.el.backup.github.token.placeholder': '⁨ghp_...⁩ أو ⁨github_pat_...⁩',
  's4.el.backup.github.target': 'هدف التخزين',
  's4.el.backup.github.target.gist': 'Gist سري (يُنشأ تلقائيًا عند أول دفع)',
  's4.el.backup.github.target.repo': 'ملف مستودع خاص',
  's4.el.backup.github.gistId': 'معرّف Gist (اتركه فارغًا في الجهاز الأول — انسخه إلى الثاني)',
  's4.el.backup.github.gistId.placeholder': 'يُنشأ تلقائيًا عند أول مزامنة/دفع',
  's4.el.backup.github.filename': 'اسم الملف',
  's4.el.backup.github.repo': 'مستودع خاص (⁨owner/name⁩)',
  's4.el.backup.github.path': 'مسار الملف في المستودع',
  's4.el.backup.dropbox.token': 'رمز وصول Dropbox',
  's4.el.backup.dropbox.path': 'مسار ملف Dropbox',
  's4.el.backup.dropbox.appKey': 'مفتاح تطبيق اختياري (لرمز تحديث طويل الأمد)',
  's4.el.backup.dropbox.appKey.placeholder': 'مفتاح تطبيق Dropbox (اختياري)',
  's4.el.backup.dropbox.refresh': 'رمز تحديث اختياري',
  's4.el.backup.dropbox.refresh.placeholder': 'رمز التحديث (اختياري)',
  's4.el.backup.gdrive.token': 'رمز وصول Google OAuth',
  's4.el.backup.gdrive.space': 'مساحة Drive',
  's4.el.backup.gdrive.space.appdata': 'appDataFolder مخفي (⁨drive.appdata⁩)',
  's4.el.backup.gdrive.space.drive': 'مساحة My Drive (⁨drive.file⁩)',
  's4.el.backup.gdrive.clientId': 'معرّف عميل OAuth اختياري (للتحديث التلقائي)',
  's4.el.backup.gdrive.refresh': 'رمز تحديث OAuth اختياري',
  's4.el.backup.webdav.url': 'رابط ملف WebDAV الهدف',
  's4.el.backup.webdav.username': 'اسم المستخدم',
  's4.el.backup.webdav.username.placeholder': 'اسم المستخدم',
  's4.el.backup.webdav.password': 'كلمة مرور التطبيق',
  's4.el.backup.webdav.password.placeholder': 'كلمة مرور خاصة بالتطبيق',
  's4.el.backup.sync.now.pending': 'جارٍ المزامنة…',
  's4.el.backup.sync.now': 'زامن الآن (سحب + دمج + دفع)',
  's4.el.backup.sync.save.pending': 'جارٍ الحفظ…',
  's4.el.backup.sync.save': 'احفظ الإعدادات',
  's4.el.backup.sync.test': 'اختبر الاتصال',
  's4.el.backup.sync.pull': 'اسحب وادمج',
  's4.el.backup.sync.push': 'ادفع فقط',
  's4.el.backup.sync.footnote':
    'رموز المزامنة وعبارات المرور ومفاتيح واجهات الذكاء الاصطناعي تبقى على هذا الجهاز حصرًا وتُنتزع من كل نسخة احتياطية ولقطة سحابية. سجلات المراجعة الإلحاقية تندمج باتحاد دون فقدان بيانات.',
  's4.el.backup.feedback.saved.enabled': 'حُفظت إعدادات المزامنة السحابية ({provider}).',
  's4.el.backup.feedback.saved.disabled': 'حُفظت إعدادات المزامنة السحابية (معطَّلة).',
  's4.el.backup.feedback.failed': 'فشلت المزامنة السحابية',
  's4.el.backup.feedback.test.found': 'تأكّد الاتصال ({provider}) — وُجدت لقطة بعيدة قائمة.',
  's4.el.backup.feedback.test.ready': 'تأكّد الاتصال ({provider}) — جاهز لأول دفع.',
  // «صف» is taken from the neighbouring backup strings (restore.done and dialog.plain.post count rows
  // across tables) and from the merge result itself: packages/db/src/sync.ts MergeResult carries
  // inserted/updated beside tablesProcessed and a per-table breakdown, so these are row counts.
  's4.el.backup.feedback.mergeSummary':
    'دُمج +{inserted, plural, zero {صفر صف جديد} one {صف جديد واحد} two {صفين جديدين} few {# صفوف جديدة} many {# صفًا جديدًا} other {# صف جديد}}، {updated, plural, zero {صفر صف محدَّث} one {صف محدَّث واحد} two {صفين محدَّثين} few {# صفوف محدَّثة} many {# صفًا محدَّثًا} other {# صف محدَّث}}{rescheduledSuffix}',
  's4.el.backup.feedback.mergeSummary.rescheduled':
    '، {count, plural, zero {لم يُعَد تشغيل أي بطاقة FSRS} one {أُعيد تشغيل بطاقة FSRS واحدة} two {أُعيد تشغيل بطاقتي FSRS} few {أُعيد تشغيل # بطاقات FSRS} many {أُعيد تشغيل # بطاقة FSRS} other {أُعيد تشغيل # بطاقة FSRS}}',
  's4.el.backup.feedback.noSnapshot': 'لا لقطة بعيدة بعد',
  's4.el.backup.feedback.synced': 'زُومن ({mergeSummary} ← دُفع{encryptedSuffix})',
  's4.el.backup.feedback.synced.e2ee': ' بتشفير طرف-لطرف',
  's4.el.backup.feedback.pulled': 'سُحب ({mergeSummary})',
  's4.el.backup.feedback.pushed': 'دُفعت اللقطة{encryptedSuffix}',
  's4.el.backup.feedback.pushed.e2ee': ' (بتشفير AES-256-GCM من الطرف إلى الطرف)',
  's4.el.backup.import.title': 'الاستيراد',
  's4.el.backup.import.deckName.placeholder': 'تجاوز اسم المجموعة (اختياري)',
  's4.el.backup.import.drop.lead': 'أسقط',
  's4.el.backup.import.drop.or': 'أو',
  's4.el.backup.import.drop.tail': 'هنا',
  's4.el.backup.import.drop.hint':
    'ملفات مجموعات Anki (≤50 م.ب)، وتصديرات Anki النصية، وتصديرات JSON للمجموعات — نسخة ⁨.json⁩ لكامل قاعدة البيانات تتيح اختيار الدمج الذكي أو الاستبدال الكامل',
  's4.el.backup.import.choose.pending': 'جارٍ الاستيراد…',
  's4.el.backup.import.choose': 'اختر ملفًا',
  's4.el.backup.import.newDeck': 'مجموعة جديدة',
  's4.el.backup.import.reading': 'جارٍ قراءة الملف…',
  's4.el.backup.import.confirm': 'استورد',
  's4.el.backup.import.cancel': 'إلغاء',
  's4.el.backup.import.apkgTooLarge': '⁨{name}⁩ يتجاوز حد ⁨.apkg⁩ البالغ {mb} م.ب',
  's4.el.backup.import.tooLarge': 'الملف يتجاوز حد النسخة الاحتياطية البالغ {mb} م.ب',
  's4.el.backup.import.notJson': '⁨{name}⁩ ليس JSON صالحًا',
  's4.el.backup.import.failed': 'فشل الاستيراد',
  's4.el.backup.import.log': '{headline} في «{deck}».{warningSuffix}',
  's4.el.backup.export.title': 'تصدير المجموعات',
  's4.el.backup.export.count':
    '{count, plural, zero {لا مجموعات} one {مجموعة واحدة} two {مجموعتان} few {# مجموعات} many {# مجموعة} other {# مجموعة}}',
  's4.el.backup.export.decks':
    '{count, plural, zero {لا مجموعات} one {مجموعة} two {مجموعتان} few {مجموعات} many {مجموعة} other {مجموعة}}',
  's4.el.backup.export.loadError': 'تعذّر تحميل المجموعات',
  's4.el.backup.export.cards':
    '{count, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}}',
  's4.el.backup.export.ankiTxt': 'Anki نصي',
  's4.el.backup.export.empty.title': 'لا مجموعات بعد',
  's4.el.backup.export.empty.pre': 'استورد واحدة أعلاه أو أنشئها في ',
  's4.el.backup.export.empty.link': 'المجموعات والبطاقات',
  's4.el.backup.export.empty.post': '.',
  's4.el.backup.restore.title': 'دمج ذكي أو استعادة نسخة كامل قاعدة البيانات',
  's4.el.backup.link.safety': 'فتح نسخ الأمان الاحتياطية',
  's4.el.backup.link.legacy': 'فحص ملف نسخة احتياطية أقدم',
  's4.el.backup.restore.body.pre': 'اختر أي نسخة احتياطية ',
  's4.el.backup.restore.body.mid':
    ' (صريحة أو مشفرة طرف-لطرف). الدمج الذكي يوحّد مراجعاتك دون اتصال ونقاط XP وملاحظاتك ومجموعاتك دون مسح التقدم المحلي؛ أما «استبدال الكل» فيجري استعادة إتلافية نظيفة.',
  's4.el.backup.restore.choose': 'اختر نسخة ⁨.json⁩',
  's4.el.backup.restore.processing': 'جارٍ المعالجة…',
  's4.el.backup.restore.failed': 'فشلت الاستعادة',
  // Same noun and the same evidence as mergeSummary above.
  's4.el.backup.restore.passphraseNeeded':
    'هذه النسخة الاحتياطية مشفّرة. أدخل عبارة المرور لاستعادتها.',
  's4.el.backup.restore.wrongPassphrase':
    'عبارة المرور هذه لم تفتح النسخة الاحتياطية. تحقّق منها، أو استعد نسخة احتياطية غير مشفّرة.',
  's4.el.backup.restore.mergeDone':
    'اكتمل الدمج الذكي — +{inserted, plural, zero {صفر صف مُدرج} one {صف مُدرج واحد} two {صفين مُدرجين} few {# صفوف مُدرجة} many {# صفًا مُدرجًا} other {# صف مُدرج}}، {updated, plural, zero {صفر صف محدَّث} one {صف محدَّث واحد} two {صفين محدَّثين} few {# صفوف محدَّثة} many {# صفًا محدَّثًا} other {# صف محدَّث}}{rescheduledSuffix}',
  's4.el.backup.restore.mergeDone.rescheduled':
    '، {count, plural, zero {لم تُعَد جدولة أي بطاقة} one {أُعيد جدولة بطاقة واحدة} two {أُعيد جدولة بطاقتين} few {أُعيد جدولة # بطاقات} many {أُعيد جدولة # بطاقة} other {أُعيد جدولة # بطاقة}}',
  's4.el.backup.restore.done':
    'استُعيدت النسخة — {rows, plural, zero {صفر صف} one {صف واحد} two {صفان} few {# صفوف} many {# صفًّا} other {# صف}} في {tables, plural, zero {صفر جدول} one {جدول واحد} two {جدولين} few {# جداول} many {# جدولًا} other {# جدول}}',
  's4.el.backup.dialog.title': 'استيراد لقطة النسخة الاحتياطية',
  's4.el.backup.dialog.encrypted.pre': ' محميّة بـ ',
  's4.el.backup.dialog.encrypted.post': '. أدخل عبارة مرور التشفير لفتحها أدناه.',
  's4.el.backup.dialog.plain.mid': ' تحوي ',
  's4.el.backup.dialog.plain.post':
    ' صفًّا في {tables, plural, zero {صفر جدول} one {جدول واحد} two {جدولين} few {# جداول} many {# جدولًا} other {# جدول}} (غير متحقق منها). افحصها قبل اختيار طريقة تطبيقها.',
  's4.el.backup.dialog.passphrase.placeholder': 'أدخل عبارة مرور التشفير للفتح',
  's4.el.backup.dialog.passphrase.aria': 'عبارة مرور تشفير النسخة الاحتياطية',
  's4.el.backup.dialog.cancel': 'إلغاء',

  // ---- child panels (SyncActivityCard, BackupInspectionPanel, ImportPreview) ----
  's4.el.sync.title': 'نشاط المزامنة',
  's4.el.sync.intro':
    'ما غيّرته عمليات الدمج الأخيرة على هذا الجهاز. أعداد وأسماء حقول فقط، ولا يُعرض محتواك أبدًا.',
  's4.el.sync.loading': 'جارٍ تحميل نشاط المزامنة',
  's4.el.sync.loadError': 'تعذّر تحميل سجل الدمج.',
  's4.el.sync.empty': 'لم يُدمج شيء بعد. ستظهر هنا عمليات السحب من السحابة ودمج الملفات.',
  's4.el.sync.source.restore-merge': 'دمج ملف',
  's4.el.sync.source.local-session': 'دمج جلسة',
  's4.el.sync.source.cloud-pull': 'سحب من السحابة',
  's4.el.sync.source.cloud-sync': 'مزامنة سحابية',
  's4.el.sync.report.mergeFailed': 'فشل الدمج',
  's4.el.sync.report.refusedPayload':
    'هذه النسخة الاحتياطية ليست مما يستطيع التطبيق قراءته. لم يتغيّر شيء.',
  's4.el.sync.report.refusedStorage':
    'تعذّر على الجهاز كتابة البيانات المدموجة. لم يتغيّر شيء.',
  's4.el.sync.report.technical': 'تفصيل تقني',
  's4.el.sync.report.refused': 'رُفض الدمج: ⁨{error}⁩. لم يتغيّر شيء.',
  's4.el.sync.report.sep': '، ',
  's4.el.sync.report.added': 'أُضيف {n}',
  's4.el.sync.report.updated': 'حُدّث {n}',
  's4.el.sync.report.removed': 'حُذف {n} بسبب عملية حذف',
  's4.el.sync.report.rescheduled':
    '{count, plural, zero {لا بطاقات أُعيدت جدولتها} one {أُعيدت جدولة بطاقة واحدة} two {أُعيدت جدولة بطاقتين} few {أُعيدت جدولة # بطاقات} many {أُعيدت جدولة # بطاقة} other {أُعيدت جدولة # بطاقة}}',
  's4.el.sync.report.tables':
    '{count, plural, zero {لا جداول} one {جدول واحد} two {جدولين} few {# جداول} many {# جدولًا} other {# جدول}}',
  's4.el.sync.report.inSync': 'متزامن بالفعل (فُحص: ⁨{tables}⁩)',
  's4.el.sync.report.across': '{parts} عبر ⁨{tables}⁩',
  's4.el.sync.conflicts.summary':
    '{count, plural, zero {لا تعارضات} one {تعارض واحد} two {تعارضان} few {# تعارضات} many {# تعارضًا} other {# تعارض}} سُوّيت بحسب أحدث تعديل',
  's4.el.sync.conflicts.explain':
    'عدّل الجهازان السجل نفسه وغلب التعديل الأحدث. لم تُحفظ النسخة الأقدم.',
  's4.el.sync.conflicts.count':
    '{count, plural, zero {لا تعارضات} one {تعارض واحد} two {تعارضان} few {# تعارضات} many {# تعارضًا} other {# تعارض}}',
  // The verb agrees with «نسخة», so it takes the feminine form; the count sits inside the block.
  's4.el.sync.conflicts.both':
    'أخذت {incoming, plural, zero {صفر نسخة} one {نسخة واحدة} two {نسختان} few {# نسخ} many {# نسخة} other {# نسخة}} الجهاز الآخر، وأبقت {local, plural, zero {صفر نسخة} one {نسخة واحدة} two {نسختان} few {# نسخ} many {# نسخة} other {# نسخة}} هذا الجهاز',
  's4.el.sync.conflicts.incoming': 'غلبت نسخة الجهاز الآخر',
  's4.el.sync.conflicts.local': 'غلبت نسخة هذا الجهاز',
  's4.el.sync.conflicts.group': '{n}، {won}. الحقول: ⁨{fields}⁩',
  's4.el.inspect.intro':
    'افحص أولًا لمقارنة أعداد الجداول. الفحص لا يغيّر بياناتك أبدًا. هذه الأعداد ليست توقعًا لما سيُضاف أو يُحدَّث أو يُحذف عند الدمج، ولا تثبت سلامة الصفوف أو المفاتيح الأجنبية.',
  's4.el.inspect.inspecting': 'جارٍ الفحص…',
  's4.el.inspect.button': 'افحص النسخة الاحتياطية',
  's4.el.inspect.failed': 'فشل الفحص: ⁨{error}⁩',
  's4.el.inspect.summary':
    'الإصدار ⁨{version}⁩. وقت التصدير (من الملف): ⁨{exportedAt}⁩. {count, plural, zero {لا صفوف واردة} one {صف واحد وارد} two {صفان واردان} few {# صفوف واردة} many {# صفًا واردًا} other {# صف وارد}}.',
  's4.el.inspect.notProvided': 'غير متوفر',
  's4.el.inspect.none': 'لا شيء',
  's4.el.inspect.replaceWarn':
    'الاستبدال الكامل يمسح البيانات المحلية، بما فيها الجداول المحذوفة من الملف.',
  's4.el.inspect.omitted':
    'الجداول غير المحلية للجهاز المحذوفة من الملف: ⁨{tables}⁩. سيمسح الاستبدال الكامل صفوفها المحلية حتى لو غابت عن الملف.',
  's4.el.inspect.mismatch':
    'فشل هذا الملف في فحص السلامة. الجداول التالفة أو المعدّلة: ⁨{tables}⁩. الاستعادة معطّلة. صدّر نسخة احتياطية جديدة وحاول مجددًا.',
  's4.el.inspect.verified':
    'اجتاز {count, plural, zero {لا جداول} one {جدول واحد} two {جدولان} few {# جداول} many {# جدولًا} other {# جدول}} فحص السلامة.',
  's4.el.inspect.unavailable':
    'جداول تحتوي على صفوف غير متاحة في هذا التثبيت: ⁨{tables}⁩. الاستعادة معطّلة هنا. حدّث التثبيت قبل المحاولة مجددًا.',
  's4.el.inspect.localOnly':
    'تبقى الجداول المحلية للجهاز على هذا الجهاز، ويُتجاهل ما يرد لها من صفوف. كما تبقى إعدادات نقطة الذكاء الاصطناعي المحلية وبيانات اعتمادها محلية. لا يُعرض هنا أي محتوى للصفوف.',
  's4.el.inspect.caption': 'أعداد الجداول، وليست محاكاة للاستعادة',
  's4.el.inspect.col.table': 'الجدول',
  's4.el.inspect.col.incoming': 'الوارد',
  's4.el.inspect.col.local': 'المحلي الآن',
  's4.el.inspect.tag.protected': '(محلي للجهاز، يُحفظ)',
  's4.el.inspect.tag.omitted': '(محذوف من الملف)',
  's4.el.inspect.cell.unavailable': 'غير متاح',
  's4.el.inspect.note': 'قد تتغير الأعداد المحلية بعد الفحص. تعيد الاستعادة التحقق من الملف.',
  's4.el.inspect.processing': 'جارٍ المعالجة…',
  's4.el.inspect.merge': 'دمج ذكي',
  's4.el.inspect.replace': 'استبدال كامل…',
  's4.el.inspect.destructive':
    'الاستبدال الكامل مدمّر. يمسح الجداول غير المحلية للجهاز قبل تحميل هذا الملف.',
  's4.el.inspect.typeConfirm': 'اكتب ⁨REPLACE⁩ للتأكيد',
  's4.el.inspect.replaceAll': 'استبدال كل البيانات (مدمّر)',
  's4.el.inspect.keepLocal': 'إبقاء البيانات المحلية',
  's4.el.preview.aria': 'معاينة الاستيراد',
  's4.el.preview.newDeck': 'ستُنشأ مجموعة جديدة: ⁨{name}⁩',
  's4.el.preview.firstCards': 'أول البطاقات',
  's4.el.preview.typeCard': 'بطاقة من نوع ⁨{type}⁩',
  's4.el.preview.whyRefused': 'سبب رفض بعض البطاقات',
  's4.el.preview.importing': 'جارٍ الاستيراد…',

  // ---- localized load/write failure sentences ----
  's4.el.failure.loadTitle': 'تعذّر تحميل {what}.',
  's4.el.failure.writeTitle': 'تعذّر حفظ {what}.',
  's4.el.failure.what.this': 'هذا',
  's4.el.failure.what.change': 'هذا التغيير',
  's4.el.failure.what.decks': 'مجموعاتك',
  's4.el.failure.recovery.offline':
    'نعرض ما جرى تحميله سابقًا. أعد الاتصال ثم أعد المحاولة، فلم يضِع شيء.',
  's4.el.failure.recovery.server': 'استنى لحظة.',
  's4.el.failure.recovery.not_found':
    'ارجع وحدّث القائمة. لو استمرت المشكلة، يمكن العنصر يكون اتشال.',
  's4.failure.remedy.motivation': 'لم يتغيّر شيء في هذه الصفحة، ولم يُرسل ما كتبته.',
  's4.failure.remedy.projects': 'لم تتغيّر مشاريعك: لم يُنشأ أو يُعَدَّل أو يُحذف شيء.',
  's4.failure.remedy.difficulty': 'لا تُعرض أرقام قبل أن يكتمل التحميل، ولم يتغيّر شيء.',
  's4.failure.remedy.physiology': 'لم يتغيّر شيء في سجلك ولم يضِع منه شيء.',
  's4.el.failure.recovery.validation': 'راجع الحقول المحدَّدة ثم أعد المحاولة.',
  's4.el.failure.recovery.unauthorized': 'سجّل الدخول من جديد ثم تابع من حيث توقفت.',
  's4.el.failure.recovery.timeout': 'أعد المحاولة، فالمحاولة الثانية عادةً أسرع من الأولى.',
  's4.el.failure.recovery.storage':
    'أخلِ مساحة تخزين أو أغلق علامات التبويب الأخرى ثم أعد المحاولة. عملك في الجلسة الحالية بأمان.',
  's4.el.failure.recovery.rate_limited':
    'انتظر قليلًا ثم أعد المحاولة. ستُعاد المحاولة تلقائيًا بعد المهلة.',
  's4.el.failure.recovery.conflict': 'حدّث الصفحة لترى أحدث نسخة ثم أعد إجراء تغييرك.',
  's4.el.failure.recovery.too_large':
    'صغّره أو قسّمه ثم أعد المحاولة. لن تفيد إعادة المحاولة كما هو.',
  's4.el.failure.recovery.unknown': 'لو اتكرر، انسخ التفاصيل اللي تحت وبلّغ عنه.',

  // ---- عناوين الأخطاء نفسها: تنبيه العطل يسمّي الفشل لا الإجراء ----
  's4.el.failure.title.offline': 'أنت غير متصل بالإنترنت',
  's4.el.failure.title.server': 'حدثت مشكلة في الخادم',
  's4.el.failure.title.not_found': 'هذا العنصر غير موجود (أو حُذف)',
  's4.el.failure.title.validation': 'هذا الإدخال يحتاج تصحيحًا بسيطًا',
  's4.el.failure.title.unauthorized': 'تحتاج إلى تسجيل الدخول لهذا',
  's4.el.failure.title.timeout': 'استغرق هذا وقتًا طويلًا',
  's4.el.failure.title.storage': 'تعذّر الحفظ على هذا الجهاز',
  's4.el.failure.title.rate_limited': 'طلبات كثيرة في الوقت الحالي',
  's4.el.failure.title.conflict': 'تغيّر هذا في مكان آخر',
  's4.el.failure.title.too_large': 'هذا أكبر من أن يُرسَل',
  's4.el.failure.title.unknown': 'حدث أمر غير متوقع',
  's4.el.failure.reload': 'أعد تحميل الصفحة',
  's4.el.failure.retry': 'حاول مرة أخرى',
  's4.el.failure.problemCode': 'رمز المشكلة: ⁨{code}⁩',
  's4.el.failure.reportIfRepeats': 'أبلغ عن هذا إن تكرر.',

  // ---- analytics units and the insights section ----
  's4.el.analytics.unit.seconds': '⁨{n}⁩ ث',
  's4.el.analytics.forecast.axisDays':
    'بعد {count, plural, zero {لا أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}',
  's4.el.insights.title': 'ما الذي يساعدك على التعلّم',
  's4.el.insights.subtitle': 'الارتباطات بين نومك وتمارينك ومزاجك وتركيزك المسجَّلة ونتائجك.',
  's4.el.insights.fewDays':
    'لا توجد حتى الآن إلا بيانات مراجعة لـ{count, plural, zero {لا أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}.',
  's4.el.insights.crunching': 'جارٍ تحليل سجلاتك…',
  's4.el.insights.updating': 'جارٍ التحديث…',
  's4.el.insights.loadError': 'تعذّر تحميل الرؤى.',
  's4.el.insights.retry': 'أعد المحاولة',
  's4.el.insights.empty': 'سجّل النوم أو التمرين أو المزاج لترى الروابط.',
  's4.el.insights.pairsOther': 'أزواج أخرى متتبَّعة',
  's4.el.insights.pairs': 'الأزواج المتتبَّعة',

  // ---- server-reported labels and reasons ----
  's4.el.platformServer.sample.sameOrigin': 'طلب GET من التطبيق نفسه (المصدر ذاته)',
  's4.el.platformServer.sample.crossSite': 'طلب POST من موقع آخر مع رمز',
  's4.el.platformServer.sample.wrongType': 'طلب POST بصيغة JSON لكن بنوع محتوى خاطئ',
  's4.el.platformServer.reason.not-retryable': 'غير قابل لإعادة المحاولة',
  's4.el.platformServer.reason.attempts-exhausted': 'استُنفدت المحاولات',
  's4.el.platformServer.reason.host-not-allowed': 'المضيف غير مسموح',
  's4.el.platformServer.reason.token-not-configured': 'لم يُضبط رمز',
  's4.el.platformServer.reason.token-required': 'الرمز مطلوب',
  's4.el.platformServer.reason.json-required': 'يلزم JSON',
  's4.el.platformServer.reason.cross-site-write': 'كتابة من موقع آخر',
  's4.el.platformServer.reason.origin-null': 'مصدر فارغ',
  's4.el.platformServer.reason.cross-origin-write': 'كتابة من مصدر آخر',
  's4.el.platformServer.redactionRule': 'يُستبدل كل جزء تذكره قائمة الأسرار بـ{token}',
  's4.el.platformServer.unit.ms': '{ms} م.ث',
  's4.el.platformServer.reason.type-mismatch': 'نوع الحدث غير مشترك فيه',
  's4.el.platformServer.reason.rejected-by-filter': 'رفضه المرشح الخاص به',
  's4.el.probe.push.reason.prune': 'خدمة الدفع تقول إن نقطة الاتصال هذه لم تعد موجودة',
  's4.el.probe.push.reason.keep': 'فشل قد يزول، فيبقى الاشتراك',

  // ---- /forms settings and fields editor ----
  's4.el.forms.settings.notifications': 'الإشعارات والملفات',
  's4.el.forms.settings.whenResponse': 'عند وصول رد',
  's4.el.forms.settings.digest': 'في ملخّص يومي',
  's4.el.forms.settings.asArrives': 'مع كل رد يصل',
  's4.el.forms.settings.deliveryNote':
    'يتبع التسليم إعدادات مركز الإشعارات لديك (القناة: ردود النماذج): تنطبق ساعات الهدوء وعدم الإزعاج والحد اليومي.',
  's4.el.forms.settings.uploads': 'رفع الملفات',
  's4.el.forms.settings.save': 'احفظ الإعدادات',
  's4.el.forms.settings.digestHint':
    'الملخّص رسالة واحدة يوميًا بالعدد. لا تحتوي الرسائل على إجابات أبدًا.',
  's4.el.forms.settings.digestHour': 'ساعة الملخّص (من ٠ إلى ٢٣، بساعتك)',
  's4.el.forms.settings.acceptFiles': 'اقبل الملفات',
  's4.el.forms.settings.filesPerResponse': 'الملفات لكل رد',
  's4.el.forms.settings.largestFile': 'أكبر ملف (ميغابايت)',
  's4.el.forms.settings.dailyCap': 'الحد اليومي للتخزين لهذا النموذج (ميغابايت)',
  's4.el.forms.fields.none': 'لا حقول بعد. أضف حقلًا أدناه.',
  's4.el.forms.fields.save': 'احفظ الحقل',
  's4.el.forms.fields.addOne': 'أضف حقلًا',
  's4.el.forms.fields.allOnForm':
    'كل خاصية قابلة للكتابة في قاعدة البيانات هذه موجودة على النموذج بالفعل.',
  's4.el.forms.fields.add': 'أضف حقلًا',
  's4.el.forms.fields.helpLabel': 'نص المساعدة',
  's4.el.forms.fields.longest': 'أطول إجابة (أحرف)',
  's4.el.forms.fields.smallest': 'أصغر قيمة',
  's4.el.forms.fields.largest': 'أكبر قيمة',
  's4.el.forms.fields.mostOptions': 'أقصى عدد خيارات يمكن اختياره',
  's4.el.forms.fields.nameHint': 'اتركه فارغًا لاستخدام اسم الخاصية.',

  // ---- /metrics ----
  's4.el.metrics.lineChart': 'مخطط خطي للقيم اليومية',
  's4.el.metrics.loading': 'جارٍ تحميل مقاييسك…',
  's4.el.metrics.tracked.aria': 'مقاييس الوقت المتتبع',
  's4.el.metrics.tracked.title': 'الوقت المتتبع',
  's4.el.metrics.window.weeks':
    'آخر {count, plural, zero {لا أسابيع} one {أسبوع واحد} two {أسبوعين} few {{count} أسابيع} many {{count} أسبوعًا} other {{count} أسبوع}}',
  's4.el.metrics.tracked.emptyTitle': 'لا وقت متتبع بعد',
  's4.el.metrics.tracked.emptyBody':
    'تبّع جلسة من مهمة أو من تشغيل تركيز — ستُرسم الإجماليات اليومية هنا بنفسها.',
  's4.el.metrics.stat.total': 'الإجمالي',
  's4.el.metrics.stat.activeDays': 'الأيام النشطة',
  's4.el.metrics.stat.avgPerDay': 'المتوسط / اليوم النشط',
  's4.el.metrics.stat.bestDay': 'أفضل يوم',
  's4.el.metrics.tracked.dailyTitle':
    'الوقت المتتبع يوميًا (آخر {count, plural, zero {لا أيام} one {يوم واحد} two {يومين} few {{count} أيام} many {{count} يومًا} other {{count} يوم}})',
  's4.el.metrics.tracked.heatmap': 'خريطة النشاط الحرارية',
  's4.el.metrics.tracked.heatmapAria': 'خريطة حرارية لنشاط الوقت المتتبع، عمود لكل أسبوع',
  's4.el.metrics.tracked.cell': '{day}: {value}',
  's4.el.metrics.tracked.windowEmpty': 'النافذة فارغة — لا شيء لتظليله بعد.',
  's4.el.metrics.streak':
    'التتابع: {current, plural, zero {لا أيام} one {يوم واحد} two {يومين} few {{current} أيام} many {{current} يومًا} other {{current} يوم}} · الأطول {longest, plural, zero {لا أيام} one {يوم واحد} two {يومين} few {{longest} أيام} many {{longest} يومًا} other {{longest} يوم}}',
  's4.el.metrics.reviews.aria': 'مقاييس المراجعة',
  's4.el.metrics.reviews.title': 'المراجعات',
  's4.el.metrics.reviews.emptyTitle': 'لا مراجعات مسجلة بعد',
  's4.el.metrics.reviews.emptyBody':
    'ابدأ جلسة مراجعة — سيظهر الحجم اليومي هنا بنفس المخططات الأمينة.',
  's4.el.metrics.reviews.dailyTitle':
    'المراجعات اليومية (آخر {count, plural, zero {لا أيام} one {يوم واحد} two {يومين} few {{count} أيام} many {{count} يومًا} other {{count} يوم}})',
  's4.el.metrics.reviews.heatmap': 'خريطة المراجعة الحرارية',
  's4.el.metrics.reviews.heatmapAria': 'خريطة حرارية لنشاط المراجعة، عمود لكل أسبوع',
  's4.el.metrics.reviews.cell':
    '{day}: {count, plural, zero {لا مراجعات} one {مراجعة واحدة} two {مراجعتان} few {{count} مراجعات} many {{count} مراجعة} other {{count} مراجعة}}',
  's4.el.metrics.evaluation.aria': 'التقييم اليومي',
  's4.el.metrics.evaluation.title': 'التقييم اليومي',
  's4.el.metrics.evaluation.hint': 'قيّم يومًا أدناه وستظهر النجوم هنا.',
  's4.el.metrics.consistency.aria': 'الاستمرارية',
  's4.el.metrics.consistency.title': 'الاستمرارية',
  's4.el.metrics.consistency.body': 'كل يوم احتُسب فيه تتابعك، وكل يوم غطّاه تجميد أو إيقاف.',
  's4.el.metrics.consistency.open': 'افتح الاستمرارية',
  's4.el.metrics.duration.minutes':
    '{count, plural, zero {لا دقائق} one {دقيقة واحدة} two {دقيقتان} few {{count} دقائق} many {{count} دقيقة} other {{count} دقيقة}}',
  's4.el.metrics.duration.hours':
    '{count, plural, zero {لا ساعات} one {ساعة واحدة} two {ساعتان} few {{count} ساعات} many {{count} ساعة} other {{count} ساعة}}',
  's4.el.metrics.duration.hoursMinutes':
    '{hours, plural, zero {لا ساعات} one {ساعة واحدة} two {ساعتان} few {{hours} ساعات} many {{hours} ساعة} other {{hours} ساعة}} {minutes, plural, zero {لا دقائق} one {دقيقة واحدة} two {دقيقتان} few {{minutes} دقائق} many {{minutes} دقيقة} other {{minutes} دقيقة}}',

  // ---- /exam-profiles, /srl, /skills, /triage, /world/coins ----
  's4.el.examProfiles.created': 'أُنشئ الملف. عدّله قبل أن تجلس لورقة اختبار عليه.',
  's4.el.examProfiles.importedCopy': 'استُورد كنسخة من نقطة البداية المرفقة ⁨{preset}⁩.',
  's4.el.examProfiles.imported': 'تم استيراد الملف.',
  's4.el.examProfiles.reportTitle': 'لم يُستورد شيء. الملف يخالف هذه القواعد:',
  's4.el.examProfiles.reportUnreadable': 'تعذّرت قراءة الملف كمستند ملف اختبار.',
  's4.el.examProfiles.yourProfiles': 'ملفاتك',
  's4.el.examProfiles.loadFailed': 'تعذّر تحميل الملفات.',
  's4.el.examProfiles.empty': 'لا ملفات بعد. ابدأ من أحد الأشكال المرفقة أدناه.',
  's4.el.examProfiles.meta': '⁨{region}⁩ - النسخة ⁨{version}⁩',
  's4.el.examProfiles.metaFrom': ' - من ⁨{preset}⁩',
  's4.el.examProfiles.export': 'تصدير',
  's4.el.examProfiles.exportAria': 'نزّل ⁨{name}⁩ كملف اختبار',
  's4.el.examProfiles.bundledTitle': 'ابدأ من شكل مرفق',
  's4.el.examProfiles.bundledBody':
    'كل واحد منها نقطة بداية قابلة للتعديل، وليس صيغة اختبار رسمية. تحقق من القواعد المنشورة الحالية لهيئة الاختبار قبل الاعتماد على أرقامه.',
  's4.el.examProfiles.useThis': 'استخدم هذا',
  's4.el.examProfiles.createAria': 'أنشئ ملف اختبار من ⁨{name}⁩',
  's4.el.examProfiles.importTitle': 'استورد ملف اختبار',
  's4.el.examProfiles.importBody': 'ملف صُدّر من مساحة عمل أخرى، أو نشره زميل.',
  's4.el.examProfiles.importAria': 'استورد ملف اختبار',
  's4.el.srl.badge.zimmerman': 'زيمرمان (2000)',
  's4.el.srl.badge.copes': 'بنية COPES',
  's4.el.srl.badge.volition': 'التحكم الإرادي',
  's4.el.srl.badge.weiner': 'إسناد وينر',
  's4.el.srl.badge.fsrs': 'مجموعة FSRS التنظيمية',
  's4.el.skills.badge.pocock': 'مات بوكوك /skills',
  's4.el.skills.badge.linter': 'مدقق AGENTS.md',
  's4.el.skills.badge.ericsson': 'إريكسون (1993)',
  's4.el.skills.foundations.title': 'أسس هندسة الوكلاء المستقلة وعلم التعلّم',
  's4.el.skills.foundations.spine.title': 'عمود الفكرة-إلى-الإطلاق (Pocock 2024)',
  's4.el.skills.foundations.spine.body':
    'بدلًا من توليد كود غير منظم، تتبع سير عمل الهندسة النخبوية خطًا منضبطًا: استجوب شجرة التصميم حتى ينعدم الغموض (/grill-me)، وصُغ القيود في مواصفة (/to-spec)، وفكّك إلى تذاكر ذرية بتغيير واحد (/to-tickets)، وفرض الثوابت المعمارية (/code-review).',
  's4.el.skills.foundations.practice.title': 'الممارسة المتعمدة عند الحد (Ericsson 1993)',
  's4.el.skills.foundations.practice.body':
    'التكرار السلبي يعزّز مناطق الراحة القائمة. إتقان المهارة الحقيقي يتطلب ممارسة متعمدة: عزل الاختناقات الجوهرية، وبناء تدريبات صغيرة عند حد منطقة النمو القريبة (ZPD)، وتلقّي تغذية راجعة تشخيصية فورية قبل التحزيم في تمثيلات ذهنية عالية المستوى.',
  's4.el.skills.foundations.gates.title': 'بوابات الثوابت الصارمة ضد الانحدار (AGENTS.md)',
  's4.el.skills.foundations.gates.body':
    'تتطلب الأنظمة المستقلة فرضًا صارمًا للثوابت: حياد تام في زمن التشغيل بين الويب وأندرويد وسطح المكتب، وكتابات معاملاتية في قاعدة البيانات، وتصحيح FSRS بمسار واحد (القاعدة 7)، وسجلات مراجعة تُضاف فقط، وانعدام نداءات الجلب المباشر في مكوّنات العرض.',
  's4.el.triage.highlights': 'الاقتباسات',
  's4.el.triage.emptyTitle': 'لا شيء متبقٍ للفرز',
  's4.el.triage.emptyDecided':
    '{count, plural, zero {لم يُحسم شيء.} one {حُسم اقتباس واحد.} two {حُسم اقتباسان.} few {حُسمت {count} اقتباسات.} many {حُسم {count} اقتباسًا.} other {حُسم {count} اقتباس.}} تظهر الاقتباسات الجديدة هنا أثناء قراءتك.',
  's4.el.triage.empty': 'تظهر الاقتباسات الجديدة هنا أثناء قراءتك.',
  's4.el.triage.position': '{current} من {total}',
  's4.el.triage.remaining':
    ' · بقي {count, plural, zero {لا شيء} one {واحد} two {اثنان} few {{count} اقتباسات} many {{count} اقتباسًا} other {{count} اقتباس}}',
  's4.el.triage.percentDecided': '{percent}٪ محسوم',
  's4.el.triage.action.keep': 'أبقِ',
  's4.el.triage.action.skip': 'تجاوز',
  's4.el.triage.action.discard': 'تجاهل',
  's4.el.triage.action.back': 'رجوع',
  's4.el.triage.discardNote': 'يمكن استرجاع ما تجاهلته من مرشّح «تم تجاهله» في صفحة الاقتباسات.',
  's4.el.triage.toastFailed': 'لم تُحفظ هذه الخطوة',
  's4.el.worldCoins.reason.verifiedReview': 'مراجعة موثّقة',
  's4.el.worldCoins.reason.verifiedFocusBlock': 'جلسة تركيز موثّقة',
  's4.el.worldCoins.reason.marketPurchase': 'شراء من السوق',
  's4.el.worldCoins.reason.dailyStudyGoal': 'هدف الدراسة اليومي',
  's4.el.worldCoins.reason.welcomeBonus': 'مكافأة الترحيب',
  's4.el.worldCoins.reason.arenaSession': 'جلسة في الحلبة',
  's4.el.worldCoins.reason.studyQuestReward': 'مكافأة مهمة دراسية',
  's4.el.worldCoins.loadMoreFailed': 'تعذّر تحميل المزيد',
  's4.el.worldCoins.loadMoreFailedBody': 'السجل المحمّل ما زال هنا — أعد المحاولة بعد قليل.',
  's4.el.worldCoins.backToWorld': 'رجوع إلى العالم',
  's4.el.worldCoins.unavailable': 'سجل العملات غير متاح',
  's4.el.worldCoins.unavailableBody': 'تعذّر تحميل السجل الموقّع. تحقق من الاتصال وأعد المحاولة.',
  's4.el.worldCoins.retry': 'أعد المحاولة',
  's4.el.worldCoins.emptyTitle': 'لا حركات عملات بعد',
  's4.el.worldCoins.emptyBody':
    'المراجعات الموثّقة وجلسات التركيز تكسب عملات الدراسة — ستظهر هنا موقّعة ومرتّبة.',
  's4.el.worldCoins.amount.positive': '+{amount}',
  's4.el.worldCoins.amount.negative': '-{amount}',
  's4.el.worldCoins.balance': 'الرصيد: {balance}',
  's4.el.worldCoins.loadingMore': 'جارٍ التحميل…',
  's4.el.worldCoins.loadMore': 'حمّل المزيد',

  // ---- /cognitive-load, /free-recall, /interactivity, /threshold, /pretest, /successive-relearning, /exam-prep, /readiness ----
  's4.el.cognitiveLoad.badge.sweller': 'الحمل الثلاثي عند سويلر',
  's4.el.cognitiveLoad.badge.flow': 'التدفق عند Csikszentmihalyi',
  's4.el.cognitiveLoad.badge.paas': 'كفاءة Paas ثنائية الأبعاد',
  's4.el.cognitiveLoad.foundations.title': 'أسس نظرية الحمل المعرفي والقياس النفسي',
  's4.el.cognitiveLoad.foundations.sweller.title': '1. الحمل الثلاثي عند سويلر (1988، 2011)',
  's4.el.cognitiveLoad.foundations.sweller.body':
    'الذاكرة العاملة محدودة بحدّ نيلسون كوان البالغ أربع حزم (W ≤ 4 ± 1). وتُوزّع الذاكرة العاملة على الحمل الداخلي (تفاعل العناصر)، والحمل الخارجي (فوضى العرض)، والحمل الجرماني (تجريد المخططات). وعندما تتجاوز الحزم السعة، يحدث الاهتزاز المعرفي.',
  's4.el.cognitiveLoad.foundations.paas.title':
    '2. الكفاءة ثنائية الأبعاد عند Paas وVan Merriënboer (1993)',
  's4.el.cognitiveLoad.foundations.paas.body':
    'لا تُقاس الكفاءة التعليمية بالدقة وحدها. المقياس ثنائي الأبعاد E = (z(الأداء) - z(الجهد الذهني)) / √2 يقارن أداء الاستدعاء المعياري بالجهد الذهني الذاتي. والأداء العالي بجهد منخفض يعبّر عن طلاقة مخططات آلية.',
  's4.el.cognitiveLoad.foundations.pollock.title': '3. تدعيم العناصر المعزولة عند بولوك',
  's4.el.cognitiveLoad.foundations.pollock.body':
    'عندما يتجاوز تفاعل العناصر سعة كوان، فإن محاولة تركيب المسألة كاملة تضمن الانهيار المعرفي. وقد أثبت Pollock وChandler وSweller (2002) أن تدريج التعلّم عبر العناصر المعزولة → الاقتران الثنائي → التركيب النظامي يتيح للذاكرة العاملة بناء مخططات وسيطة دون حمل زائد.',
  's4.el.freeRecall.passageLabel':
    'المقطع المراد تعلّمه (‏{count, plural, zero {لا أحرف} one {حرف واحد} two {حرفان} few {{count} أحرف} many {{count} حرفًا} other {{count} حرف}} على الأقل)',
  's4.el.freeRecall.start': 'ابدأ الدراسة',
  's4.el.freeRecall.hide': 'أخفِه واستدعِ',
  's4.el.freeRecall.recallLabel': 'اكتب كل ما تتذكره',
  's4.el.freeRecall.check': 'تحقق من استدعائي',
  's4.el.freeRecall.round':
    'الجولة {round}: {score}/100 ({band}). {recalled, plural, zero {لا مستدعى} one {مستدعى واحد} two {مستدعيان} few {{recalled} مستدعى} many {{recalled} مستدعى} other {{recalled} مستدعى}}، {partial, plural, zero {لا جزئي} one {جزئي واحد} two {جزئيان} few {{partial} جزئي} many {{partial} جزئيًا} other {{partial} جزئي}}، {missed, plural, zero {لا فائت} one {فائت واحد} two {فائتان} few {{missed} فائتة} many {{missed} فائتًا} other {{missed} فائت}}.',
  's4.el.freeRecall.checkSentences': 'راجع هذه الجمل',
  's4.el.freeRecall.next': 'التالي: {action}. {reason} الانتظار المقترح: {wait}.',
  's4.el.freeRecall.reread': 'أعد القراءة وحاول مجددًا',
  's4.el.freeRecall.emptyTitle': 'الصق مقطعًا للبدء',
  's4.el.freeRecall.handoff.add':
    'اشرح {count, plural, zero {لا فجوات} one {الفجوة الواحدة} two {الفجوتين} few {{count} فجوات} many {{count} فجوة} other {{count} فجوة}} (أضفها إلى الاستجواب التفسيري)',
  's4.el.freeRecall.handoff.sent': 'أُضيفت إلى الاستجواب التفسيري',
  's4.el.freeRecall.wait.hours':
    '{count, plural, zero {لا ساعات} one {ساعة} two {ساعتان} few {{count} ساعات} many {{count} ساعة} other {{count} ساعة}}',
  's4.el.freeRecall.wait.minutes':
    '{count, plural, zero {لا دقائق} one {دقيقة} two {دقيقتان} few {{count} دقائق} many {{count} دقيقة} other {{count} دقيقة}}',
  's4.el.interactivity.badge.sweller': 'نظرية الحمل المعرفي عند سويلر (1988، 2011)',
  's4.el.interactivity.badge.pollock': 'تدعيم بولوك (2002)',
  's4.el.interactivity.badge.paas': 'كفاءة Paas (1992)',
  's4.el.interactivity.card.interactivity.title': 'تفاعل العناصر',
  's4.el.interactivity.card.interactivity.body':
    'المادة عالية تفاعل العناصر تتطلب إبقاء عدة عناصر متفاعلة في الذاكرة العاملة في الوقت نفسه. وبدون تحزيم المخططات، يتجاوز الحمل المعرفي الكلي حد سعة كوان (أربع حزم)، فيحدث الشلل المعرفي.',
  's4.el.interactivity.card.isolated.title': 'تأثير العناصر المعزولة',
  's4.el.interactivity.card.isolated.body':
    'أثبت Pollock وآخرون (2002) أن عرض العناصر المكوّنة معزولة أولًا، ثم اقترانها الثنائي ودمجها النظامي، يمكّن المبتدئين من اكتساب مخططات معقدة كان يستحيل معالجتها في الوقت نفسه.',
  's4.el.interactivity.card.paas.title': 'مقياس كفاءة Paas',
  's4.el.interactivity.card.paas.body':
    'الكفاءة التعليمية E = (Z_P - Z_R) / √2 توازن بين أداء الاختبار الموضوعي والجهد الذهني الذاتي. والأداء العالي بجهد منخفض يدل على أتمتة مثلى للمخططات.',
  's4.el.threshold.badge.gateways': 'بوابات Meyer وLand (2003)',
  's4.el.threshold.badge.oscillation': 'متتبع التذبذب اللمّي',
  's4.el.threshold.badge.mimicry': 'مسابر حدود المحاكاة',
  's4.el.threshold.foundations.title': 'أسس المفاهيم العتبية والمعرفة العسيرة',
  's4.el.threshold.foundations.portal.title': 'استعارة البوابة',
  's4.el.threshold.foundations.portal.body':
    'المفاهيم العتبية أبواب تحويلية. وبعد عبورها لا يستطيع المتعلّم أن يرى العالم بالطريقة نفسها مرة أخرى (لا رجعة)، وتتبلور الأفكار المتناثرة سابقًا فجأة في بنية متماسكة (تكاملية).',
  's4.el.threshold.foundations.liminal.title': 'الفضاء اللمّي',
  's4.el.threshold.foundations.liminal.body':
    'الممر الانتقالي غير المستقر الذي يتذبذب فيه المتعلّمون بين حدوس الفطرة الساذجة والعدسات التخصصية الجديدة. وكثيرًا ما «يعلق» المتعلّمون هنا ويحتاجون إلى تدعيم أنطولوجي موجّه.',
  's4.el.threshold.foundations.mimicry.title': 'المحاكاة الطقسية (Perkins 1999)',
  's4.el.threshold.foundations.mimicry.body':
    'ينسخ المبتدئون الترميز الرياضي السطحي أو العبارات الرنّانة دون فهم الواقع الكامن. واختبارها بمسائل حدودية مضطربة يكسر المحاكاة ويستلزم تركيبًا مفاهيميًا حقيقيًا.',
  's4.el.pretest.loadFailed': 'تعذّر تحميل مرشحي الاختبار المسبق',
  's4.el.pretest.loadFailedBody': 'لم تستجب نقطة الترتيب. أعد المحاولة بعد قليل.',
  's4.el.pretest.emptyTitle': 'لا بطاقات حديثة للاختبار المسبق بعد',
  's4.el.pretest.emptyBody':
    'يستهدف البروتوكول المادة الجديدة (الثبات < 3 أيام). استورد بطاقات أو أنشئها ثم عد.',
  's4.el.pretest.protocolLabel': 'البروتوكول:',
  's4.el.successiveRelearning.badge.rawson': 'Rawson وDunlosky (2012)',
  's4.el.successiveRelearning.badge.utility': 'فائدة d > 1.5',
  's4.el.successiveRelearning.badge.savings': 'طريقة وفورات Ebbinghaus',
  's4.el.successiveRelearning.foundations.title': 'علم إعادة التعلّم المتتالية ومتانة الذاكرة',
  's4.el.successiveRelearning.foundations.criterion.title': '1. قاعدة الإسقاط عند المعيار:',
  's4.el.successiveRelearning.foundations.criterion.body':
    'بدلًا من تكرارات ثابتة، تُختبر العناصر حتى تُستدعى بشكل صحيح إلى المعيار (مثلًا نجاحان متتاليان)، بما يضمن تساوي الإتقان المعرفي قبل التباعد.',
  's4.el.successiveRelearning.foundations.deceleration.title': '2. تباطؤ معدل النسيان:',
  's4.el.successiveRelearning.foundations.deceleration.body':
    'كل موجة إعادة تعلّم متباعدة ناجحة تسطّح مسار النسيان: λₙ = λ₀ · (1 + 0.45n)⁻⁰·⁸⁵، فترفع الثبات من أيام إلى أشهر.',
  's4.el.successiveRelearning.foundations.savings.title': '3. طريقة الوفورات التجريبية:',
  's4.el.successiveRelearning.foundations.savings.body':
    'مقياس Hermann Ebbinghaus (1885) القانوني يتتبع المحاولات الموفورة: فإعادة التعلّم تتطلب محاولات أقل بكثير مع تعزيز اندماج المخططات العميق.',
  's4.el.modelEstimate': 'تقدير النموذج',

  // ---- /interleaving, /self-explanation, /world ----
  's4.el.interleaving.badge.rohrer': 'روهرر (2007)',
  's4.el.interleaving.badge.kornell': 'كورنيل-بيورك (2008)',
  's4.el.interleaving.badge.matrix': 'مصفوفة التباين',
  's4.el.interleaving.foundations.title': 'أسس علم التعلّم: لماذا يتفوق الخلط على التجميع',
  's4.el.interleaving.foundations.interleaving.title': 'التشابك والتمييز (Rohrer وTaylor 2007)',
  's4.el.interleaving.foundations.interleaving.body':
    'التدريب المرتّب (AAA-BBB-CCC) يتيح للمتعلّمين الاعتماد على قوالب سطحية — فوصفة الحل مفروضة من القصة. أما التدريب المخلوط (ABC-CAB-BCA) فيفرض اختيار الفئة في كل بند، فيتعلم المتعلّمون أي مبدأ يناسب، لا مجرد كيفية تنفيذه. وقد تضاعفت نتائج الاختبار تقريبًا رغم دقة أقل في مرحلة التدريب.',
  's4.el.interleaving.foundations.induction.title':
    'التعلّم الاستقرائي للفئات (Kornell وBjork 2008)',
  's4.el.interleaving.foundations.induction.body':
    'يتفوق التشابك على التجميع حتى في الاستقراء الخالص — تعلّم أساليب الفنانين أو الصيغ البنيوية أو أنواع المسائل — بينما يتوقع المتعلّمون العكس باستمرار. والوهم ما وراء المعرفي الذي يكشفه هذا الاستوديو: التدريب المخلوط الذي يبدو صعبًا هو الشرط الذي ينتقل أثره.',
  's4.el.interleaving.foundations.surface.title':
    'السمات السطحية مقابل البنيوية (Gick وHolyoak 1983)',
  's4.el.interleaving.foundations.surface.body':
    'يتطلب النقل التناظري استنباط مخطط على سمات علائقية بنيوية لا على سمات سطحية. وهذا المنهج يوازن ثلاث عائلات قصصية عبر أربع بنى عميقة، فلا يمكن للسطح أن يتنبأ بالحل — على غرار تصميم Rohrer وآخرين (2014) المتشابه سطحيًا.',
  's4.el.selfExplanation.badge.chi': 'Chi وآخرون (1989)',
  's4.el.selfExplanation.badge.aleven': 'أليفن (2002)',
  's4.el.selfExplanation.badge.renkl': 'عكس المخطط عند Renkl',
  's4.el.selfExplanation.foundations.title': 'أسس علم التعلّم: البناء التوليدي للمخططات',
  's4.el.selfExplanation.foundations.chi.title': 'أثر الشرح الذاتي (Chi وآخرون 1989)',
  's4.el.selfExplanation.foundations.chi.body':
    'المتعلّمون الذين يولّدون تبريرات تربط خطوات حل المسألة بمبادئ المجال يبنون نماذج مفاهيمية أعمق بكثير ويحققون نقلًا أفضل ممن يكتفون بإعادة قراءة الحلول المحلولة.',
  's4.el.selfExplanation.foundations.aleven.title':
    'تسمية القواعد والتدريس المعرفي (Aleven وKoedinger 2002)',
  's4.el.selfExplanation.foundations.aleven.body':
    'إلزام الطلاب بذكر النظرية الرياضية أو البديهية أو الثابت الحاكم لكل خطوة اشتقاق يفرض استدعاءً متعمدًا ويكبح التخمين السطحي القائم على الاستدلال السريع.',
  's4.el.selfExplanation.foundations.renkl.title': 'عكس المخطط واختبار الحدود (Renkl 2002)',
  's4.el.selfExplanation.foundations.renkl.body':
    'سؤال «ماذا لو لم يتحقق هذا الشرط؟ ما الذي سينهار؟» يحوّل القبول السلبي إلى تحقق بنيوي فعّال، ويرسّخ الشروط المسبقة الضرورية والكافية للمعرفة.',
  's4.el.world.loading': 'جارٍ تحميل العالم…',
  's4.el.world.canvas.label':
    'جزيرة الدراسة التفاعلية. استخدم لوحة استكشاف الجزيرة للتنقل بلوحة المفاتيح.',
  's4.el.world.category.all': 'الكل',
  's4.el.world.category.character': 'الدارسون',
  's4.el.world.category.companion': 'الرفاق',
  's4.el.world.category.accessory': 'العُدّة',
  's4.el.world.category.tree': 'الأشجار',
  's4.el.world.category.decor': 'الزينة',
  's4.el.world.category.timerTheme': 'المؤقتات',
  's4.el.world.toast.saveBlockFailed': 'تعذّر حفظ جلسة التركيز هذه',
  's4.el.world.toast.purchaseFailed': 'فشل الشراء',
  's4.el.world.toast.equipFailed': 'تعذّر التجهيز',
  's4.el.world.toast.saveSettingFailed': 'تعذّر حفظ {setting}',
  's4.el.world.toast.saveSettingRollback': 'عاد اختيارك السابق.',
  's4.el.world.toast.saveSettingSession': 'يُطبَّق لهذه الجلسة فقط.',
  's4.el.world.setting.leafColor': 'لون الورق',
  's4.el.world.setting.timerTheme': 'سمة المؤقت',
  's4.el.world.setting.viewMode': 'وضع العرض',
  's4.el.world.setting.soundscape': 'المشهد الصوتي',
  's4.el.world.equipNoSlot': 'لا يوجد لـ⁨{name}⁩ موضع لارتدائه',
  's4.el.world.coins': 'عملات',
  's4.el.world.unavailable': 'بيانات العالم غير متاحة',
  's4.el.world.unavailableBoth': 'تعذّر تحميل حالة الغابة والسوق.',
  's4.el.world.unavailableState': 'تعذّر تحميل حالة الغابة. والسوق محمّل.',
  's4.el.world.unavailableMarket': 'تعذّر تحميل السوق. وحالة غابتك محمّلة.',
  's4.el.world.tryAgain': 'أعد المحاولة',
  's4.el.world.tabs.label': 'تنقل العالم ثلاثي الأبعاد',
  's4.el.world.tabs.world': 'الغابة ثلاثية الأبعاد والمؤقتات',
  's4.el.world.tabs.market': 'السوق',
  's4.el.world.tabs.plots': 'الغابة المزروعة ({count})',
  's4.el.world.stillWorld':
    'في غابتك {trees, plural, zero {لا أشجار مزروعة} one {شجرة مزروعة واحدة} two {شجرتان مزروعتان} few {{trees} أشجار مزروعة} many {{trees} شجرة مزروعة} other {{trees} شجرة مزروعة}} و{coins, plural, zero {لا عملات دراسة} one {عملة دراسة واحدة} two {عملتا دراسة} few {{coins} عملات دراسة} many {{coins} عملة دراسة} other {{coins} عملة دراسة}}. المشهد ثلاثي الأبعاد متوقف على هذه الشاشة.',
  's4.el.world.show3d': 'أظهر العالم ثلاثي الأبعاد',
  's4.el.world.viewMode.third_person': 'الشخص الثالث',
  's4.el.world.viewMode.diorama': 'الديوراما',
  's4.el.world.viewMode.hybrid': 'مختلط',
  's4.el.world.viewModeLabel': 'وضع {mode}',
  's4.el.world.thirdPerson': 'الشخص الثالث (WASD)',
  's4.el.world.orbit': 'ديوراما مدارية',
  's4.el.world.enableSound': 'شغّل المشهد الصوتي',
  's4.el.world.muteSound': 'اكتم المشهد الصوتي',
  's4.el.world.start': 'ابدأ',
  's4.el.world.pause': 'إيقاف مؤقت',
  's4.el.world.resetTimer': 'أعد ضبط مؤقت التركيز',
  's4.el.world.panel.timerTheme': 'سمة المؤقت ثلاثي الأبعاد',
  's4.el.world.chip.timerThemeLabel': 'سمة المؤقت ثلاثي الأبعاد',
  's4.el.world.theme.tree': 'شجرة نامية',
  's4.el.world.theme.hourglass': 'ساعة رملية',
  's4.el.world.theme.campfire': 'نار المخيّم',
  's4.el.world.theme.clockwork': 'تروس الساعة',
  's4.el.world.theme.crystal': 'بلورة صوفية',
  's4.el.world.panel.sprints': 'جلسات الدراسة',
  's4.el.world.chip.sprintLabel': 'مدة جلسة التركيز',
  's4.el.world.sprint.pomodoro': 'بومودورو (25 د)',
  's4.el.world.sprint.deep': 'تركيز عميق (50 د)',
  's4.el.world.sprint.sprint': 'جلسة قصيرة (15 د)',
  's4.el.world.sprint.power': 'ساعة كاملة (60 د)',
  's4.el.world.chip.treeForBlock': 'شجرة الجلسة القادمة',
  's4.el.world.sprints.note':
    'إكمال جلسة دراسة موثّقة يكسبك {coins, plural, zero {لا عملات دراسة} one {عملة دراسة واحدة} two {عملتا دراسة} few {{coins} عملات دراسة} many {{coins} عملة دراسة} other {{coins} عملة دراسة}} ويزرع شجرة دائمة في ملاذك ثلاثي الأبعاد.',
  's4.el.world.panel.scholar': 'الدارس النشط',
  's4.el.world.field.character': 'الشخصية:',
  's4.el.world.field.headwear': 'غطاء الرأس:',
  's4.el.world.field.handheld': 'ما في اليد:',
  's4.el.world.field.companion': 'الرفيق:',
  's4.el.world.none': 'لا شيء',
  's4.el.world.dismissCompanion': 'اصرف الرفيق',
  's4.el.world.openMarket': 'افتح السوق',
  's4.el.world.chip.marketCategory': 'فئة السوق',
  's4.el.world.marketEmptyTitle': 'لا شيء في هذا الممر',
  's4.el.world.marketEmptyBody': 'لا توجد عناصر في هذه الفئة في السوق بعد.',
  's4.el.world.previewAria': 'عاين ⁨{name}⁩ ثلاثي الأبعاد',
  's4.el.world.free': 'مجاني',
  's4.el.world.preview': 'معاينة',
  's4.el.world.equipped': 'مجهّز',
  's4.el.world.equip': 'جهّز',
  's4.el.world.owned': 'مملوك',
  's4.el.world.buy': 'اشترِ',
  's4.el.world.needMore':
    'تحتاج {count, plural, zero {لا شيء إضافي} one {واحدًا إضافيًا} two {اثنين إضافيين} few {{count} إضافية} many {{count} إضافيًا} other {{count} إضافي}}',
  's4.el.world.plotsEmptyTitle': 'لا أشجار مزروعة بعد',
  's4.el.world.plotsEmptyBody': 'أكمل جلسات تركيز موثّقة في العالم ثلاثي الأبعاد لتنمّي ملاذ غابتك.',
  's4.el.world.plot.duration':
    'المدة: {count, plural, zero {لا دقائق} one {دقيقة واحدة} two {دقيقتان} few {{count} دقائق} many {{count} دقيقة} other {{count} دقيقة}}',
  's4.el.world.plot.planted': 'زُرعت: {date}',
  's4.el.world.rarity.common': 'عادي',
  's4.el.world.rarity.rare': 'نادر',
  's4.el.world.rarity.epic': 'ملحمي',
  's4.el.world.rarity.legendary': 'أسطوري',
  's4.el.metrics.value': '{value}',

  // ---- /elaborative-interrogation: the four refusals its own handlers raise ----
  's4.el.interrogation.noFacts': 'لم يُعثر على حقائق بطول جملة. استخدم جملًا كاملة من {min} إلى {max} كلمة.',
  's4.el.interrogation.extractionFailed': 'تعذّر الاستخراج. حاول مجددًا.',
  's4.el.interrogation.gradingFailed': 'تعذّر التصحيح. حاول مجددًا.',
  's4.el.interrogation.exportFailed': 'تعذّر التصدير. حاول مجددًا.',
  's4.el.interrogation.title':
    'الاستفهام التفسيري',
  's4.el.interrogation.subtitle':
    'اشرح لماذا كل معلومة صحيحة. الشرح يتفوق على إعادة القراءة.',
  's4.el.interrogation.calibration':
    'المعايرة عبر {count, plural, zero {لا محاولات} one {محاولة واحدة} two {محاولتان} few {# محاولات} many {# محاولة} other {# محاولة}}',
  's4.el.interrogation.bias.mean':
    'متوسط الانحياز',
  's4.el.interrogation.bias.points':
    'نقاط',
  's4.el.interrogation.bias.averageError':
    'متوسط الخطأ',
  's4.el.interrogation.checks':
    'فحوص بنك المعلومات',
  's4.el.interrogation.empty.none':
    'أضف نصًا للدراسة لتبدأ',
  's4.el.interrogation.empty.due':
    'لا شيء مستحق الآن. عُد لاحقًا.',
  's4.graph.title':
    'خريطة المعرفة',
  's4.graph.subtitle':
    'الملاحظات والمهارات والمتطلبات السابقة التكيفية في شبكة واحدة قابلة للتنقل.',
  's4.graph.nav.constellation':
    'كوكبة ثلاثية الأبعاد',
  's4.graph.nav.mindmap':
    'استوديو خريطة الأفكار',
  's4.graph.view.label':
    'عرض الخريطة',
  's4.graph.view.web':
    'شبكة القوى',
  's4.graph.view.prereq':
    'شبكة المتطلبات السابقة والمعالجة',
  's4.graph.view.schema':
    'استوديو مخطط أوسوبل',
  's4.graph.filters.hint':
    'انقر على عقدة لفحصها',
  's4.graph.kind.note':
    'عقد الملاحظات',
  's4.graph.kind.idea':
    'عقد الأفكار',
  's4.graph.kind.skill':
    'عقد المهارات',
  's4.graph.kind.card':
    'عقد البطاقات',
  's4.graph.empty.nodes.title':
    'لا توجد عقد بعد',
  's4.graph.empty.nodes.body':
    'التقط ملاحظات أو مهارات منهج أولًا، وستظهر هنا تلقائيًا.',
  's4.graph.prereq.heading':
    'تدفق المتطلبات السابقة التكيفي',
  's4.graph.prereq.body':
    'اعتماد المفاهيم يضمن إتقانك للأساس قبل الوحدات المتقدمة. وعندما يضعف استدعاء المتطلبات السابقة، تحمي وقفات المعالجة التعلّم الأعمق.',
  's4.graph.prereq.placeholder.source':
    'المتطلب السابق (مثل الجبر الخطي)',
  's4.graph.prereq.placeholder.target':
    'الهدف (مثل الشبكات العصبية)',
  's4.graph.prereq.add':
    'أضف متطلبًا سابقًا',
  's4.graph.prereq.error.title':
    'تعذّرت إضافة الاعتماد',
  's4.graph.prereq.list':
    'سلاسل المتطلبات السابقة المسجلة',
  's4.graph.prereq.empty.title':
    'لا توجد سلاسل متطلبات بعد',
  's4.graph.prereq.empty.body':
    'أضف اعتمادات أعلاه لتمكين وقفات المعالجة.',
  's4.graph.prereq.remove.title':
    'أزل الاعتماد',
  's4.graph.prereq.what':
    'سلاسل المتطلبات السابقة',
  's4.graph.what.graph':
    'خريطة المعرفة',
  's4.graph.dialog.title':
    'أأزيل سلسلة المتطلبات هذه؟',
  's4.graph.dialog.gates':
    'لن يعد يحكم',
  's4.graph.dialog.pause':
    'وتختفي معه وقفة المعالجة.',
  's4.graph.dialog.keep':
    'أبقِ السلسلة',
  's4.graph.dialog.remove':
    'أزل السلسلة',
  's4.graph.remedial.heading':
    'فحص المعالجة',
  's4.graph.remedial.below':
    'أقل من',
  's4.graph.remedial.body':
    'إتقان في متطلب سابق يمنع الهدف حتى تحدّث الأساس.',
  's4.graph.remedial.pick':
    'اختر مفهومًا…',
  's4.graph.remedial.check':
    'نفّذ هذا الفحص',
  's4.graph.remedial.noChains':
    'لا توجد سلاسل متطلبات مسجلة بعد؛ أضف اعتمادات أعلاه لتمكين فحوص المعالجة.',
  's4.graph.remedial.checking':
    'جارٍ فحص المتطلبات السابقة…',
  's4.graph.remedial.failed':
    'تعذّر على الفحص أن يجيب، ولم يتغيّر شيء. حاول مرة أخرى.',
  's4.graph.remedial.refresh':
    'حدّث الأساس',
  's4.graph.remedial.openCourses':
    'افتح المقررات',
  's4.graph.remedial.prereqs':
    'المتطلبات السابقة:',
  's4.graph.remedial.noData':
    '(لا بيانات)',
  's4.palace3d.title':
    'قصر الذاكرة ثلاثي الأبعاد',
  's4.palace3d.subtitle':
    'امشِ بين مواضع قصور ذاكرتك في ثلاثة أبعاد. كل منصة هي أحد مواضع قصرك.',
  's4.palace3d.viewMode.label':
    'نمط عرض القصر',
  's4.palace3d.viewMode.studio':
    'ورشة الاستوديو',
  's4.palace3d.viewMode.classic':
    'الماشي الكلاسيكي',
  's4.palace3d.loading.scene':
    'جارٍ تحميل المشهد ثلاثي الأبعاد…',
  's4.palace3d.placeholder.list':
    'نعرض قائمة القصور من زيارتك الأخيرة حتى تُحدَّث.',
  's4.palace3d.what.palaces':
    'قصورك',
  's4.palace3d.what.scene':
    'مشهد هذا القصر',
  's4.palace3d.defaultTitle':
    'قصر الذاكرة',
  's4.palace3d.empty.palaces.title':
    'لا توجد قصور ذاكرة بعد',
  's4.palace3d.empty.palaces.body':
    'أنشئ قصرًا وضع فيه بضعة مواضع، ثم امشِ فيه هنا ثلاثي الأبعاد.',
  's4.palace3d.empty.palaces.action':
    'ابنِ قصرًا',
  's4.palace3d.select.palace':
    'القصر المطلوب',
  's4.palace3d.select.room':
    'نمط الغرفة',
  's4.palace3d.save':
    'احفظ التخطيط',
  's4.palace3d.save.error.title':
    'لم يُحفظ التخطيط',
  's4.palace3d.save.ok':
    'حُفظ التخطيط، بما في ذلك موضعك الحالي كنقطة بداية.',
  's4.palace3d.save.preview':
    'معاينة، لم تُحفظ بعد.',
  's4.palace3d.archetype.roman':
    'فيلا رومانية',
  's4.palace3d.archetype.gallery':
    'صالة حديثة',
  's4.palace3d.archetype.cyber':
    'محراب سيبراني',
  's4.palace3d.archetype.library':
    'مكتبة عصر النهضة',
  's4.palace3d.archetype.zen':
    'دير زن',
  's4.palace3d.meter.gain':
    'الكسب',
  's4.palace3d.meter.pan':
    'التوزيع',
  's4.palace3d.controls.turnLeft':
    'استدر يسارًا (Q)',
  's4.palace3d.controls.forward':
    'خطوة للأمام (W)',
  's4.palace3d.controls.turnRight':
    'استدر يمينًا (E)',
  's4.palace3d.controls.left':
    'خطوة لليسار (A)',
  's4.palace3d.controls.back':
    'خطوة للخلف (S)',
  's4.palace3d.controls.right':
    'خطوة لليمين (D)',
  's4.palace3d.loci.empty.title':
    'لا توجد مواضع في هذا القصر بعد',
  's4.palace3d.loci.empty.before':
    'أضف مواضع إليه من',
  's4.palace3d.loci.empty.link':
    'صفحة القصر.',
  's4.palace3d.loci.panel':
    'المواضع',
  's4.palace3d.loci.card':
    'بطاقة مرتبطة',
  's4.palace3d.loci.noCard':
    'لا توجد بطاقة مرتبطة',
}
