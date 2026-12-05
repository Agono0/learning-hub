/**
 * Message keys with the prefix diagnostics, split out of l3-designer-settings so a surface
 * that paints one of these families does not carry the other eleven. Keys are unchanged and keep
 * their original text; the split is proven by packages/core/tests/i18n-lane-split.test.ts, which
 * asserts that the union of the split lanes is exactly the old key set, with no key in two lanes.
 */
export const ar: Record<string, string> = {
  'diagnostics.hub.title': 'التشخيص',
  'diagnostics.common.measured': 'قيس {at} UTC',
  'diagnostics.common.at': 'عند {commit}',
  'diagnostics.common.showingFirst': 'أول {shown} من {total}.',
  'diagnostics.common.bytes.gb': 'غيغابايت',
  'diagnostics.common.bytes.mb': 'ميغابايت',
  'diagnostics.common.bytes.kb': 'كيلوبايت',
  'diagnostics.common.bytes.bytes': 'بايت',
  'diagnostics.verify.title': 'تحقّق من التغييرات',
  'diagnostics.verify.subtitle':
    'فحص الأنواع والاختبارات التي تغطي الملفات التي غيّرها الفرع، في أمر واحد.',
  'diagnostics.verify.unmeasured':
    'لا يوجد تقرير تحقّق في هذه النسخة. شغّل npm run verify:changed لكتابة تقرير.',
  'diagnostics.verify.verified': 'تم التحقّق',
  'diagnostics.verify.notVerified': 'لم يتم التحقّق',
  'diagnostics.verify.notVerifiedHint':
    'لم يكتمل أحد الفحوص، فلا يُعرف شيء عن تلك الملفات. الفحص الذي أوقفه الجهاز ليس نجاحًا، وليس عيبًا في الشيفرة.',
  'diagnostics.verify.verdict.pass': 'نجح',
  'diagnostics.verify.verdict.fail': 'فشل',
  'diagnostics.verify.verdict.didNotFit': 'لم يتّسع له الجهاز',
  'diagnostics.verify.verdict.timedOut': 'انتهت المدة',
  'diagnostics.verify.verdict.notRun': 'لم يُشغّل',
  'diagnostics.verify.column.file': 'الملف',
  'diagnostics.verify.column.partition': 'المجموعة',
  'diagnostics.verify.column.exit': 'رمز الخروج',
  'diagnostics.verify.column.peak': 'الذروة',
  'diagnostics.verify.column.verdict': 'النتيجة',
  'diagnostics.verify.peak': '{megabytes} ميغابايت',
  'diagnostics.verify.summary': '{passed} ناجح، {failed} فاشل، {unverified} لم يكتمل',
  'diagnostics.verify.tests.title': 'الاختبارات',
  'diagnostics.verify.tests.notRun': 'لم يُشغّل في {workspace}: {why}',
  'diagnostics.verify.union':
    'غُطّي {covered} من {project} ملفًا في المشروع، وبقي {missing} خارج هذا الفحص بحكم التصميم. أعلى ذروة {peak} ميغابايت على جهاز بسعة {box}.',
  'diagnostics.verify.limits.title': 'ما لا يعنيه النجاح هنا',
  'diagnostics.verify.skipped.title': 'مستبعد',
  'diagnostics.verify.skipped.row': '{file} - {why}',
  'diagnostics.verify.empty.title': 'لا شيء للتحقّق منه',
  'diagnostics.verify.empty.body':
    'لا يوجد ملف متغيّر يدخل في فحص الأنواع: التغيير في التوثيق أو الإعدادات أو ملف مخفي.',
  'diagnostics.spec.title': 'صدق المواصفة',
  'diagnostics.spec.subtitle': 'ما تستشهده المواصفة، وما تعرّفه، وأين يختلف الاثنان.',
  'diagnostics.spec.unmeasured':
    'لم يكتب الفحص نتيجته بعد. شغّله بـ UPDATE_SPEC_HONESTY=1 ثم أعد التحميل.',
  'diagnostics.spec.counts':
    '{files, plural, zero {لا ملفات} one {ملف واحد} two {ملفان} few {# ملفات} many {# ملفا} other {# ملف}}، {definitions, plural, zero {لا معرّفات} one {معرّف واحد} two {معرّفان} few {# معرّفات} many {# معرّفا} other {# معرّف}}، {citations, plural, zero {لا إحالات} one {إحالة واحدة} two {إحالتان} few {# إحالات} many {# إحالة} other {# إحالة}}',
  'diagnostics.spec.listsFromCheck':
    'قوائم الملفات تأتي من تشغيل الفحص؛ هذا البناء يحمل الأعداد فقط.',
  'diagnostics.spec.dangling.title': 'الإحالات المعلقة',
  'diagnostics.spec.dangling.hint': 'مستشهدة ولا يعرّفها شيء. أي زيادة تفشل الفحص.',
  'diagnostics.spec.dangling.emptyTitle': 'لا إحالات معلقة',
  'diagnostics.spec.dangling.emptyBody': 'كل معرّف تستشهده هذه الشجرة معرّف فيها. لا شيء لإصلاحه.',
  'diagnostics.spec.duplicates.title': 'معرّفات معرّفة مرتين',
  'diagnostics.spec.duplicates.hint': 'التكرار يفشل الفحص حتى لو تطابقت النصوص.',
  'diagnostics.spec.duplicates.emptyTitle': 'لا معرّف معرّف مرتين',
  'diagnostics.spec.duplicates.emptyBody': 'لكل معرّف في هذه الشجرة تعريف واحد.',
  'diagnostics.spec.unpinned.title': 'عناوين بلا تثبيت',
  'diagnostics.spec.unpinned.hint': 'فحص صياغة لا فحص سلامة: التثبيت المكتوب بصيغة أخرى يُحسب هنا.',
  'diagnostics.spec.unpinned.section': 'عناوين بلا تثبيت بالصيغة المطلوبة',
  'diagnostics.spec.unpinned.emptyTitle': 'كل عنوان يحمل تثبيته',
  'diagnostics.spec.unpinned.emptyBody': 'كل ملف يذكر الالتزام الذي فُحصت ادعاءاته عنده.',
  'diagnostics.capacity.title': 'السعة',
  'diagnostics.capacity.subtitle':
    'حجم قاعدة البيانات، وما ينمو بسرعة، والحدود التي يعمل تحتها العامل.',
  'diagnostics.capacity.unmeasured': 'لا يوجد قياس مكتوب بعد. شغّل فحص السعة ليكتب واحدا.',
  'diagnostics.capacity.source.fixture': 'أرقام تجريبية',
  'diagnostics.capacity.source.statistics': 'إحصاءات قاعدة البيانات',
  'diagnostics.capacity.retention':
    'يُحفظ السجل {days, plural, zero {صفر يوم} one {يوما واحدا} two {يومين} few {# أيام} many {# يوما} other {# يوم}}',
  'diagnostics.capacity.contract.title': 'عقد الرصد',
  'diagnostics.capacity.contract.families': 'عائلات السجلات',
  'diagnostics.capacity.contract.dimensions': 'ما تُجمَّع به الأعداد',
  'diagnostics.capacity.contract.refused': 'مرفوض كبُعد',
  'diagnostics.capacity.contract.notRecorded': 'ما لا يُسجَّل',
  'diagnostics.capacity.contract.kept':
    '{days, plural, zero {غير محفوظ} one {يوم واحد} two {يومين} few {# أيام} many {# يوما} other {# يوم}}',
  'diagnostics.capacity.contract.values':
    '{count, plural, zero {# قيم} one {قيمة واحدة} two {قيمتان} few {# قيم} many {# قيمة} other {# قيمة}}',
  'diagnostics.capacity.contract.source.configuration': 'يضبطه هذا التطبيق',
  'diagnostics.capacity.contract.source.platform': 'من المنصة',
  'diagnostics.capacity.contract.source.personHistory': 'من سجل الشخص نفسه',
  'diagnostics.capacity.contract.why.privacy': 'الخصوصية',
  'diagnostics.capacity.contract.why.cost': 'الكلفة',
  'diagnostics.capacity.contract.why.personRecord': 'يُجاب من سجل الشخص',
  'diagnostics.capacity.tablesMeasured': 'جداول مقاسة',
  'diagnostics.capacity.growing': 'تنمو فوق 20 بالمئة',
  'diagnostics.capacity.notReported': 'لا تبلغ عنها الإحصاءات',
  'diagnostics.capacity.flags.title': 'رايات النمو',
  'diagnostics.capacity.flags.row': '{table} نما {percent} بالمئة أسبوعا بأسبوع',
  'diagnostics.capacity.flags.emptyTitle': 'لم ينم شيء فوق الحصة',
  'diagnostics.capacity.flags.emptyBody': 'كل جدول بقي داخل 20 بالمئة أسبوعا بأسبوع.',
  'diagnostics.capacity.tables.title': 'الجداول',
  'diagnostics.capacity.tables.header.table': 'الجدول',
  'diagnostics.capacity.tables.header.rows': 'الصفوف (تقدير)',
  'diagnostics.capacity.tables.header.size': 'الحجم',
  'diagnostics.capacity.tables.missing': 'لا تُبلغ: {tables}. الجدول الغائب غائب، لا ثابت.',
  'diagnostics.capacity.limits.title': 'الحدود والميزانيات',
  'diagnostics.capacity.budgets.title': 'ميزانيات التخزين',
  'diagnostics.capacity.budgets.perCourse': '{size} لكل مقرر',
  'diagnostics.capacity.budgets.perAccount': '{size} لكل حساب',
  'diagnostics.capacity.backlog.title': 'تنبيه التراكم',
  'diagnostics.capacity.backlog.over': 'أكثر من {depth} لتشغيلين',
  'diagnostics.capacity.jobs.header.job': 'المهمة',
  'diagnostics.capacity.jobs.header.concurrency': 'التزامن',
  'diagnostics.capacity.jobs.header.batch': 'الدفعة',
  'diagnostics.capacity.jobs.header.timeout': 'المهلة',
  'diagnostics.capacity.jobs.seconds': '{seconds} ث',
  'diagnostics.hub.subtitle': 'ما يعرفه التطبيق عن نفسه: فحوص المواصفة، وحجمه.',
  'diagnostics.hub.specHonesty.title': 'صدق المواصفة',
  'diagnostics.hub.specHonesty.body':
    'إحالات في المواصفة لا يعرّفها شيء، ومعرّفات معرّفة مرتين، وعناوين بلا تثبيت.',
  'diagnostics.hub.capacity.title': 'السعة',
  'diagnostics.hub.capacity.body':
    'حجم قاعدة البيانات، والجداول التي تجاوزت حصتها، والحدود التي يعمل تحتها العامل.',
  'diagnostics.hub.open': 'افتح',
  'diagnostics.hub.note':
    'الشاشتان الأوليان تقرآن قياسا مكتوبا ولا تحسبانه، فالرقم مربوط بالتشغيل الذي أنتجه، وفتح الشاشة يكلف قراءة ملف. شاشة الروابط تجري فحصها المحدود عند الفتح وتقول متى.',
  'diagnostics.hub.unmeasured': 'لا يوجد قياس مكتوب بعد',
  'diagnostics.hub.reading': 'جار قراءة آخر قياس',
  'diagnostics.hub.summary.specHonesty':
    '{dangling, plural, zero {لا إحالات معلقة} one {إحالة واحدة معلقة} two {إحالتان معلقتان} few {# إحالات معلقة} many {# إحالة معلقة} other {# إحالة معلقة}}، {duplicates, plural, zero {لا معرّفات مكررة} one {معرّف واحد مكرر} two {معرّفان مكرران} few {# معرّفات مكررة} many {# معرّفا مكررا} other {# معرّف مكرر}}، {when} عند {commit}',
  'diagnostics.hub.summary.capacity':
    '{tables, plural, zero {لا جداول} one {جدول واحد} two {جدولان} few {# جداول} many {# جدولا} other {# جدول}}، {growing, plural, zero {لا شيء في نمو} one {واحد في نمو} two {اثنان في نمو} few {# في نمو} many {# في نمو} other {# في نمو}}، {when}',
  'diagnostics.hub.summary.fixture': '، أرقام تجريبية',
  'diagnostics.hub.when.justNow': 'قيس الآن',
  'diagnostics.hub.when.minutes':
    'قيس قبل {count, plural, zero {أقل من دقيقة} one {دقيقة واحدة} two {دقيقتين} few {# دقائق} many {# دقيقة} other {# دقيقة}}',
  'diagnostics.hub.when.hours':
    'قيس قبل {count, plural, zero {أقل من ساعة} one {ساعة واحدة} two {ساعتين} few {# ساعات} many {# ساعة} other {# ساعة}}',
  'diagnostics.hub.when.days':
    'قيس قبل {count, plural, zero {أقل من يوم} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}',
  'diagnostics.hub.when.never': 'لم يقس قط',
  'diagnostics.hub.links.title': 'روابط الملاحظات والبطاقات',
  'diagnostics.hub.links.body':
    'بطاقات تشير إلى ملاحظة حذفتها، ونقاط ملاحظات تشير إلى بطاقة حذفتها.',
  'diagnostics.hub.summary.links':
    '{cards, plural, zero {لا بطاقة تشير إلى ملاحظة محذوفة} one {بطاقة واحدة تشير إلى ملاحظة محذوفة} two {بطاقتان تشيران إلى ملاحظة محذوفة} few {# بطاقات تشير إلى ملاحظة محذوفة} many {# بطاقة تشير إلى ملاحظة محذوفة} other {# بطاقة تشير إلى ملاحظة محذوفة}}، {bullets, plural, zero {لا نقطة تشير إلى بطاقة محذوفة} one {نقطة واحدة تشير إلى بطاقة محذوفة} two {نقطتان تشيران إلى بطاقة محذوفة} few {# نقاط تشير إلى بطاقة محذوفة} many {# نقطة تشير إلى بطاقة محذوفة} other {# نقطة تشير إلى بطاقة محذوفة}}',
  'diagnostics.links.title': 'روابط الملاحظات والبطاقات',
  'diagnostics.links.subtitle':
    'بطاقات ونقاط ملاحظات ما زالت تشير إلى صف حذفته. مسح الرابط يبقي الصف ويزيل المؤشر وحده.',
  'diagnostics.links.state.clean': 'لا شيء يحتاج إصلاحا',
  'diagnostics.links.state.dirty': 'روابط تحتاج إصلاحا',
  'diagnostics.links.checkedAt': 'فُحص {when}',
  'diagnostics.links.limit':
    'حتى {count, plural, zero {لا صفوف} one {صف واحد} two {صفان} few {# صفوف} many {# صفا} other {# صف}} في التشغيل الواحد',
  'diagnostics.links.reachedLimit':
    'توقف الفحص عند الحد، فالأعداد حد أدنى. امسح ما هو مدرج ثم افحص مرة أخرى.',
  'diagnostics.links.cards': 'بطاقات تشير إلى ملاحظة محذوفة',
  'diagnostics.links.cards.body':
    'البطاقة تحتفظ بنصها وجدولها. الملاحظة التي جاءت منها فقط هي التي ذهبت.',
  'diagnostics.links.bullets': 'نقاط ملاحظات تشير إلى بطاقة محذوفة',
  'diagnostics.links.bullets.body': 'النقطة تعرض رقم بطاقة لا يفتح شيئا.',
  'diagnostics.links.why':
    'مسح الرابط لا يحذف بطاقة ولا ملاحظة. يزيل المؤشر فقط، فيتوقف الصف عن ادعاء شيء غير موجود. حذف ملاحظة أو بطاقة أو مجموعة صار يمسح الجهة الأخرى بنفسه؛ هذه الشاشة للصفوف التي بقيت من قبل ذلك.',
  'diagnostics.links.fix': 'امسح الروابط الميتة',
  'diagnostics.links.fixing': 'جار المسح',
  'diagnostics.links.recheck': 'افحص مرة أخرى',
  'diagnostics.links.fixed': 'ما فعله الإصلاح',
  'diagnostics.links.fixed.body':
    'مُسح {cards, plural, zero {لا رابط بطاقة} one {رابط بطاقة واحد} two {رابطا بطاقة} few {# روابط بطاقة} many {# رابط بطاقة} other {# رابط بطاقة}} و{bullets, plural, zero {لا رابط نقطة} one {رابط نقطة واحد} two {رابطا نقطة} few {# روابط نقطة} many {# رابط نقطة} other {# رابط نقطة}}. {left, plural, zero {لم يبق شيء.} one {بقي صف واحد.} two {بقي صفان.} few {بقيت # صفوف.} many {بقي # صفا.} other {بقي # صف.}}',
  'diagnostics.links.deferred':
    'بقي {count, plural, zero {لا صفوف} one {صف واحد} two {صفان} few {# صفوف} many {# صفا} other {# صف}} للتشغيل التالي، لأن التشغيل الواحد محدود.',
  'diagnostics.links.clean.title': 'لا شيء يشير إلى صف محذوف',
  'diagnostics.links.clean.body':
    'كل بطاقة تسمي ملاحظة تسمي واحدة موجودة، وكل نقطة ملاحظة تسمي بطاقة تسمي واحدة موجودة.',
  'diagnostics.links.error': 'تعذر تشغيل الفحص، فهذه الشاشة لا تعرف شيئا بعد.',
  'diagnostics.links.failed': 'لم يعمل الإصلاح. لم يتغير شيء.',
  'diagnostics.hub.integrity.title': 'سلامة البيانات',
  'diagnostics.hub.integrity.body':
    'ما اختل بصمت في بياناتك: بايتات لا يسميها شيء، وإحالات إلى أشياء ذهبت، وإصلاحات محدودة.',
  'diagnostics.hub.summary.integrity':
    '{problems, plural, zero {لا شيء لإصلاحه} one {صف واحد} two {صفان} few {# صفوف} many {# صفا} other {# صف}}، {repairable, plural, zero {لا شيء قابل للإصلاح} one {واحد قابل للإصلاح} two {اثنان قابلان للإصلاح} few {# قابلة للإصلاح} many {# قابلا للإصلاح} other {# قابل للإصلاح}}، {bytes}',
  'diagnostics.integrity.title': 'سلامة البيانات',
  'diagnostics.integrity.subtitle':
    'بقايا في بياناتك لا يخبرك بها شيء: بايتات مرفقات لا يسميها شيء، وصفوف فهرس لأشياء ذهبت، وإحالات إلى ما ليس موجودا.',
  'diagnostics.integrity.state.clean': 'لم يوجد شيء',
  'diagnostics.integrity.state.dirty': 'توجد بقايا',
  'diagnostics.integrity.error': 'تعذر تشغيل الفحص، فهذه الشاشة لا تعرف شيئا بعد.',
  'diagnostics.integrity.checkedAt': 'فُحص {when}',
  'diagnostics.integrity.limit':
    'حتى {count, plural, zero {لا صفوف} one {صف واحد} two {صفان} few {# صفوف} many {# صفا} other {# صف}} في الإصلاح الواحد',
  'diagnostics.integrity.scanIncomplete':
    'قراءة واحدة بلغت حد الصفوف، فإصلاح المرفقات مرفوض: لم تر كل ملف ما زال مستخدما. لم يُحذف شيء.',
  'diagnostics.integrity.problems': 'صفوف وجدت',
  'diagnostics.integrity.repairable': 'قابلة للإصلاح',
  'diagnostics.integrity.reported': 'تُعرض فقط',
  'diagnostics.integrity.bytes': 'المساحة التي تشغلها',
  'diagnostics.integrity.fix': 'أصلح',
  'diagnostics.integrity.fixing': 'جار الإصلاح',
  'diagnostics.integrity.fixAll': 'أصلح كل ما يمكن إصلاحه',
  'diagnostics.integrity.recheck': 'افحص مرة أخرى',
  'diagnostics.integrity.failed': 'لم يعمل الإصلاح. لم يتغير شيء.',
  'diagnostics.integrity.fixed': 'ما فعله الإصلاح',
  'diagnostics.integrity.fixed.body':
    'تغيّر {rows, plural, zero {لا صفوف} one {صف واحد} two {صفان} few {# صفوف} many {# صفا} other {# صف}} وتحررت {bytes}. {left, plural, zero {لم يبق شيء.} one {بقي صف واحد.} two {بقي صفان.} few {بقيت # صفوف.} many {بقي # صفا.} other {بقي # صف.}}',
  'diagnostics.integrity.reportOnly': 'يُعرض ولا يُصلح',
  'diagnostics.integrity.check.count':
    '{count, plural, zero {لا شيء} one {صف واحد} two {صفان} few {# صفوف} many {# صفا} other {# صف}}',
  'diagnostics.integrity.check.orphanBytes.title': 'بايتات مرفقات لا يسميها شيء',
  'diagnostics.integrity.check.orphanBytes.body':
    'حذف ملف من الخزنة يبقي بايتاته، ولا شيء يحذف الكتلة أبدا. هذه بايتات لا يسميها صف ملف حي: الصفحة التي تعرض ملفا تحتاج صفا حيا، فأخذ هذه لا يكسر تضمينا يعمل.',
  'diagnostics.integrity.check.brokenEmbed.title': 'صور صفحات ذهب ملفها',
  'diagnostics.integrity.check.brokenEmbed.body':
    'صفحة تسمي ملفا بلا صف، أو ملفا حذفته من الخزنة. تُعرض فقط: الصفحة صفحتك، وحذف الكتلة ليس الإصلاح الصحيح.',
  'diagnostics.integrity.check.staleSearchRows.title': 'صفوف بحث تخالف صفحتها',
  'diagnostics.integrity.check.staleSearchRows.body':
    'صف بحث يقول إن الصفحة حية وهي في المهملات، أو العكس، فيظهر في البحث ما حذفته. الإصلاح يكتب ما تقوله الصفحة، ويحذف صفوف صفحة ليست موجودة.',
  'diagnostics.integrity.check.orphanEmbeddings.title': 'متجهات لصفوف ذهبت',
  'diagnostics.integrity.check.orphanEmbeddings.body':
    'فهرس المحتوى المرتبط بلا مفتاح أجنبي وهو ذاكرة مؤقتة، فملاحظة أو بطاقة محذوفة تترك متجهها. الإصلاح يحذفها، وتُبنى من جديد حين يعود المحتوى.',
  'diagnostics.integrity.check.orphanBullets.title': 'نقاط تحت ملاحظة ذهبت',
  'diagnostics.integrity.check.orphanBullets.body':
    'نقطة تشير إلى ملاحظة ليست موجودة. حذف الملاحظة ينظف هذه، ولا شيء في المخطط يفرضه، فهذا حارس بقدر ما هو إصلاح.',
  'diagnostics.integrity.check.danglingNoteLinks.title': 'روابط ويكي إلى ملاحظة ذهبت',
  'diagnostics.integrity.check.danglingNoteLinks.body':
    'رابط يشير إلى ملاحظة ليست موجودة، أو يصدر منها. حذف الملاحظة ينظف هذه، ولا شيء في المخطط يفرضه، فهذا حارس بقدر ما هو إصلاح.',
  'diagnostics.integrity.check.brokenRelationCell.title': 'خلايا ارتباط تشير إلى صف ذهب',
  'diagnostics.integrity.check.brokenRelationCell.body':
    'خلية ارتباط تسمي صفا لم يبق. تُعرض فقط هنا: الإصلاح يخص مسار ارتباطات قواعد البيانات، الذي يكتب الخلية كما تكتبها الشبكة، بتحققها وسجلها.',
  'diagnostics.integrity.reason.noLiveFileRow': 'لا صف ملف حي يسميها',
  'diagnostics.integrity.reason.noFileRow': 'لا ملف بهذا المعرّف',
  'diagnostics.integrity.reason.fileDeleted': 'الملف حُذف من الخزنة',
  'diagnostics.integrity.reason.noPage': 'الصفحة ليست موجودة',
  'diagnostics.integrity.reason.trashFlag': 'علامة المهملات خاطئة',
  'diagnostics.integrity.reason.rowGone': 'الصف ذهب',
  'diagnostics.integrity.reason.noteGone': 'الملاحظة ذهبت',
  'diagnostics.integrity.reason.targetGone': 'الصف الهدف ذهب',
  'diagnostics.integrity.reason.unknown': 'سبب آخر',
  'diagnostics.integrity.outcome.cleared':
    '{count, plural, zero {لم يتغير شيء} one {تغيّر صف واحد} two {تغيّر صفان} few {تغيرت # صفوف} many {تغيّر # صفا} other {تغيّر # صف}}',
  'diagnostics.integrity.outcome.deferred':
    'بقي {count, plural, zero {لا صفوف} one {صف واحد} two {صفان} few {# صفوف} many {# صفا} other {# صف}} للتشغيل التالي',
  'diagnostics.integrity.outcome.refused': 'مرفوض، القراءة كانت مقتطعة',
  'diagnostics.integrity.outcome.reportOnly': 'يُعرض فقط، لا يُصلح شيء',
  'diagnostics.duplicates.title': 'صفوف مكررة',
  'diagnostics.duplicates.subtitle':
    'صفوف تخالف قاعدة تفرد يعتمد عليها التطبيق: شهادتان لمقرر واحد، وتسجيلان لمتعلم واحد، وقائدان لنقابة واحدة. وتقول أيضا هل الفهرس الذي كان يجب أن يمنع ذلك ما زال موجودا.',
  'diagnostics.duplicates.state.clean': 'لا تكرار',
  'diagnostics.duplicates.state.dirty': 'توجد صفوف مكررة',
  'diagnostics.duplicates.error': 'تعذر تشغيل الفحص، فهذه الشاشة لا تعرف شيئا بعد.',
  'diagnostics.duplicates.checkedAt': 'فُحص {when}',
  'diagnostics.duplicates.clean.title': 'لا مفتاح يتكرر',
  'diagnostics.duplicates.clean.body':
    'كل قاعدة تفرد تفحصها هذه الشاشة سليمة في البيانات، والفهارس التي تفرضها موجودة.',
  'diagnostics.duplicates.set.certificate.title': 'شهادة واحدة لكل مقرر',
  'diagnostics.duplicates.set.certificate.body':
    'الشهادة ادعاء أمام طرف ثالث، فشهادتان لمقرر واحد مشكلة ادعاء قبل أن تكون مشكلة بيانات.',
  'diagnostics.duplicates.set.enrolment.title': 'تسجيل واحد لكل متعلم في كل مقرر',
  'diagnostics.duplicates.set.enrolment.body':
    'صفا تسجيل لمتعلم واحد في مقرر واحد، أيا كانت حالتهما.',
  'diagnostics.duplicates.set.guild.title': 'قائد واحد لكل نقابة',
  'diagnostics.duplicates.set.guild.body':
    'النقابة بقائدين لا تستطيع أن تحدد من يتحدث باسمها. ولا شيء في المخطط يمنع ذلك.',
  'diagnostics.duplicates.group':
    '{count, plural, zero {لا صفوف} one {صف واحد} two {صفان} few {# صفوف} many {# صفا} other {# صف}}',
  'diagnostics.duplicates.severity.s2': 'مشكلة ادعاء',
  'diagnostics.duplicates.severity.ticket': 'للإصلاح',
  'diagnostics.duplicates.constraint.present': 'الفهرس موجود',
  'diagnostics.duplicates.constraint.absent': 'الفهرس غير موجود',
  'diagnostics.duplicates.constraint.none': 'لا شيء يفرض ذلك',
  'diagnostics.duplicates.liveIndex': 'يفرضه هنا {index}',
  'diagnostics.duplicates.age': 'الأول {earliest}، والأخير {latest}',
  'diagnostics.duplicates.unchecked.title': 'لم يُفحص',
  'diagnostics.duplicates.unchecked.body':
    'ما لم تستطع هذه الشاشة فحصه، ولماذا. لا شيء هنا يعني النجاح.',
  'diagnostics.duplicates.unchecked.index': 'فهرس تفرد بلا فحص خلفه: {index}',
  'diagnostics.duplicates.reachedLimit':
    'قراءة وصلت إلى حد الصفوف، فالعدد في هذه الشاشة حد أدنى لا مجموع.',
  'diagnostics.duplicates.why': 'لا شيء هنا يحذف شيئا: أي صف هو الصحيح قرار، وليس إصلاحا.',
  'diagnostics.duplicates.recheck': 'افحص مرة أخرى',
  'diagnostics.hub.duplicates.title': 'صفوف مكررة',
  'diagnostics.hub.duplicates.body': 'صفوف تخالف قاعدة تفرد، وهل الفهرس الذي يفرضها ما زال موجودا.',
  'diagnostics.hub.outbound.title': 'الطلبات الصادرة',
  'diagnostics.hub.outbound.body':
    'الفحوص التي يجتازها أي طلب يخرج من التطبيق: عناوين مرفوضة، وإعادة توجيه لا تُتبع، ولا رجوع إلى مسار بديل.',
}
