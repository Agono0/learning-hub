/**
 * Arabic half of the `settings-updates` lane. Same keys as `settings-updates.ts`, every one.
 * القيم اللاتينية داخل جملة عربية تُحاط بـ U+2068/U+2069 في القيمة نفسها حول الحقل
 * (`facts.channels.value`)، وكل كتلة تحتاج `other`، والجمع العربي يحتاج الفئات الست.
 */
export const ar: Record<string, string> = {
  'settingsUpdates.number.runningVersion': 'النسخة الحالية',
  'settingsUpdates.number.offeredVersion': 'النسخة المعروضة',
  'settingsUpdates.number.refetchesSoFar': 'مرات إعادة جلب التنزيل التالف',
  'settingsUpdates.number.failuresInARow': 'الإخفاقات المتتالية',
  'settingsUpdates.number.deferralAgeDays': 'مدة التأجيل (بالأيام)',
  'settingsUpdates.number.certDaysRemaining': 'شهادة التوقيع (الأيام المتبقية)',
  'settingsUpdates.check.manifestSignatureOk': 'تم التحقق من توقيع قائمة الملفات',
  'settingsUpdates.check.fileHashesOk': 'تطابقت بصمة كل ملف',
  'settingsUpdates.check.sessionActive': 'توجد جلسة مفتوحة فيها عمل غير محفوظ',
  'settingsUpdates.check.metered': 'الاتصال محدود الباقة',
  'settingsUpdates.check.deltaApplies': 'التحديث الجزئي ينطبق',
  'settingsUpdates.check.enterpriseDisablesDeferral': 'سياسة إدارية تمنع التأجيل',
  'settingsUpdates.copy.title': 'التحديثات',
  'settingsUpdates.copy.copy': 'نسخ الملخص',
  'settingsUpdates.copy.intro': 'ماذا تفعل طبقة المنصة بالتحديث، والقاعدة وراء كل إجابة. اضبط الحالة أدناه. لا شيء هنا يثبّت أي شيء أو يحفظه أو يغادر الجهاز.',
  'settingsUpdates.copy.channel': 'القناة',
  'settingsUpdates.copy.stable': 'مستقرة',
  'settingsUpdates.copy.nightly': 'ليلية',
  'settingsUpdates.copy.kind': 'نوع التحديث',
  'settingsUpdates.copy.always': 'أيًّا كانت الحالة',
  'settingsUpdates.copy.copied': 'تم نسخ الملخص.',
  'settingsUpdates.copy.clipboard': 'الحافظة غير متاحة هنا. حدّد الأسطر أعلاه ونسخها بنفسك.',
  'settingsUpdates.kind.regular': 'عادي',
  'settingsUpdates.kind.security': 'أمني',
  'settingsUpdates.kind.critical-security': 'أمني حرج',
  'settingsUpdates.group.verify': 'ما يتحقق منه',
  'settingsUpdates.group.apply': 'متى يجوز تطبيقه',
  'settingsUpdates.group.install': 'ما قد يمسّه التثبيت أو إلغاؤه',
  'settingsUpdates.group.release': 'ما يجب أن يستوفيه الإصدار',
  // سطور الوقائع نفسها (#7556): لكل واقعة عنوان ولكل قيمة مفتاح، والأرقام بصيغة ICU
  // `{n, number}` لتتبع تفضيل أرقام القارئ بدلًا من تثبيت لغة داخل الوحدة.
  'settingsUpdates.facts.verify.label': 'التوقيع وبصمات الملفات',
  'settingsUpdates.facts.verify.verified':
    'تم التحقق: بصمة {algorithm} لكل ملف، وتوقيع قائمة الملفات. يتابع التحديث.',
  'settingsUpdates.facts.verify.aborts': 'يتوقف ويُبقي النسخة الحالية. لا يُطبَّق شيء.',
  'settingsUpdates.facts.signatureRetry.label': 'توقيع لا يتحقق',
  'settingsUpdates.facts.signatureRetry.retried': 'تُعاد المحاولة بالملف نفسه.',
  'settingsUpdates.facts.signatureRetry.never': 'لا تُعاد المحاولة بالملف نفسه أبدًا.',
  'settingsUpdates.facts.downgrade.label': 'عرض النسخة {offered, number} فوق النسخة {running, number}',
  'settingsUpdates.facts.downgrade.accepted': 'مقبول: النسخة نفسها أو أحدث منها.',
  'settingsUpdates.facts.downgrade.rejected':
    'مرفوض: العبوة الأقدم لا تُثبَّت أبدًا، ولا شيء يعود إلى نسخة أقدم تلقائيًا.',
  // سطور مجموعة «apply» (#7556): مفتاح لكل عنوان ولكل قيمة، والأرقام بصيغة ICU.
  'settingsUpdates.facts.session.labelOpen':
    'توجد جلسة مفتوحة',
  'settingsUpdates.facts.session.labelNone':
    'لا توجد جلسة مفتوحة',
  'settingsUpdates.facts.session.now':
    'يُطبَّق الآن.',
  'settingsUpdates.facts.session.waits':
    'ينتظر: يُطبَّق عند انتهاء الجلسة دون تنزيل جديد ({second, select, needed {يلزم تنزيل ثانٍ} none {لا يلزم تنزيل ثانٍ} other {يلزم تنزيل ثانٍ}})، ويمكن أن يستمر التنزيل نفسه ({continues, select, yes {نعم} no {لا} other {لا}}).',
  'settingsUpdates.facts.metered.labelMetered':
    'اتصال محدود الباقة',
  'settingsUpdates.facts.metered.labelUnmetered':
    'اتصال غير محدود الباقة',
  'settingsUpdates.facts.metered.runs':
    'يعمل التنزيل في الخلفية.',
  'settingsUpdates.facts.metered.held':
    'يتوقف ما دام الاتصال محدود الباقة.',
  'settingsUpdates.facts.delta.label':
    'تحديث جزئي لا ينطبق',
  'settingsUpdates.facts.delta.applied':
    'يُطبَّق.',
  'settingsUpdates.facts.delta.fallsBack':
    'يعود تلقائيًا إلى التنزيل الكامل.',
  'settingsUpdates.facts.corruptDownload.label':
    'تنزيل تالف، عدد مرات إعادة الجلب حتى الآن: {count, number}',
  'settingsUpdates.facts.corruptDownload.discarded':
    'يُتجاهل ويُجلب مرة أخرى.',
  'settingsUpdates.facts.corruptDownload.surfaces':
    'يُظهر الخطأ بدل أن يجلب من جديد.',
  'settingsUpdates.facts.retryPause.label':
    'عدد الإخفاقات المتتالية: {count, number}',
  'settingsUpdates.facts.retryPause.pauses':
    'تتوقف إعادة المحاولة التلقائية بعد {threshold, number} إخفاقات متتالية، ويُسمّى الإخفاق باسمه لا بعبارة عامة ({named, number} حالة مسمّاة).',
  'settingsUpdates.facts.retryPause.continues':
    'تستمر إعادة المحاولة التلقائية، وتتوقف بعد {threshold, number} إخفاقات متتالية.',
  'settingsUpdates.facts.forced.label':
    'تحديث {kindLabel}',
  'settingsUpdates.facts.forced.now':
    'يُطبَّق عند {pointLabel} مع شرح بسيط.',
  'settingsUpdates.facts.forced.offered':
    'لا يُفرض أبدًا، بل يُعرض. التأجيل {deferral, select, allowed {مسموح} refused {مرفوض} other {مرفوض}}.',
  'settingsUpdates.facts.forced.offeredSecurity':
    'لا يُفرض أبدًا، بل يُعرض. التأجيل {deferral, select, allowed {مسموح} refused {مرفوض} other {مرفوض}} (تتصاعد التحديثات الأمنية بعد {days, plural, zero {# يومًا} one {يوم واحد} two {يومان} few {# أيام} many {# يومًا} other {# يومًا}}).',
  'settingsUpdates.facts.checkInterval.label':
    'متى يبحث عن تحديث',
  'settingsUpdates.facts.checkInterval.value':
    'عند التشغيل، ثم كل {hours, number} ساعة، ولا يبحث أبدًا مع كل ضغطة مفتاح.',
  'settingsUpdates.facts.notification.label':
    'إشعار الجاهزية',
  'settingsUpdates.facts.notification.sentOnce':
    'يُرسل مرة واحدة لهذه النسخة، ولا يتكرر.',
  'settingsUpdates.facts.notification.alreadySent':
    'أُرسل من قبل لهذه النسخة.',
  // سطور مجموعة «install» (#7556)، على الشكل نفسه.
  'settingsUpdates.facts.dataSafety.label':
    'تحديث فاشل وبياناتك',
  'settingsUpdates.facts.dataSafety.lost':
    'تضيع البيانات.',
  'settingsUpdates.facts.dataSafety.safe':
    'لا يضيع شيء: قاعدة البيانات والإعدادات خارج خانتي التحديث.',
  'settingsUpdates.facts.channels.label':
    'قناة {channel, select, nightly {الإصدار الليلي} other {الإصدار المستقر}}',
  'settingsUpdates.facts.channels.value':
    'جذر البيانات ⁨{root}⁩؛ {share, select, yes {القنوات تتشارك البيانات} no {القنوات لا تتشارك البيانات} other {القنوات لا تتشارك البيانات}}؛ ومحدّثها يعرض {offers, select, own {إصداراته وحدها} every {كل الإصدارات} other {كل الإصدارات}}.',
  'settingsUpdates.facts.uninstall.label':
    'إلغاء التثبيت',
  'settingsUpdates.facts.uninstall.value':
    'تُحذف بيانات التطبيق والذاكرة المؤقتة والتسجيلات والمهام المجدولة؛ والملفات المُصدَّرة {exports, select, yes {تُحذف أيضًا} no {لا تُمَس أبدًا} other {لا تُمَس أبدًا}}؛ و{survey, select, yes {يُفتح استبيان} no {لا يُفتح أي استبيان من تلقاء نفسه} other {لا يُفتح أي استبيان من تلقاء نفسه}}.',
  'settingsUpdates.facts.firstRun.label':
    'التشغيل الأول',
  'settingsUpdates.facts.firstRun.value':
    '{ask, select, yes {تُطلب الأذونات} no {لا تُطلب أي أذونات} other {لا تُطلب أي أذونات}}، وتسجيل الدخول {signIn, select, yes {يمكن تخطيه} no {مطلوب} other {مطلوب}}، و{carousel, select, yes {تظهر شاشات تعريفية} no {لا شاشات تعريفية} other {لا شاشات تعريفية}}؛ والهدف أن يبدأ أول تفاعل خلال {seconds, number} ثوانٍ.',
  'settingsUpdates.facts.size.label':
    'حجم التثبيت',
  'settingsUpdates.facts.size.value':
    'الحدود: {bundle, number} ميغابايت لحزمة الجوال، و{desktop, number} ميغابايت لمثبّت سطح المكتب، و{web, number} كيلوبايت لواجهة الويب المضغوطة. أي إصدار يزيد حجمه على الذي قبله بأكثر من {percent, number}٪ {result, select, fails {يفشل في خط البناء} passes {يمر} other {يفشل في خط البناء}}.',
  'settingsUpdates.facts.partialInstall.label':
    'تثبيت انقطع',
  'settingsUpdates.facts.partialInstall.value':
    'عند الانقطاع: {onInterruptLabel}؛ وإذا وُجدت حالة ناقصة عند التشغيل التالي فيُعرض: {onLaunchLabel}.',
  'settingsUpdates.facts.integrity.label':
    'تثبيت جرى العبث به',
  'settingsUpdates.facts.integrity.value':
    '{verdictLabel}: يرفض التشغيل مع سبب محدد النوع بدل رسالة عامة.',
  'settingsUpdates.facts.goingBack.label':
    'الرجوع إلى نسخة أقدم',
  'settingsUpdates.facts.goingBack.value':
    'يُحذَّر قبل أن يكتمل حيث تسمح البيانات ({allowedLabel})، ويُمنع حيث لا تسمح ({blockedLabel})؛ ولا تتلف البيانات بصمت أبدًا.',
  'settingsUpdates.facts.reinstall.label':
    'إعادة التثبيت بعد تنظيف كامل',
  'settingsUpdates.facts.reinstall.value':
    '{actionLabel}: {firstRun, select, skip {يجوز للتثبيت المُدار أن يتخطى التشغيل الأول الخاص بالأفراد بحسب السياسة} always {يظهر التشغيل الأول دائمًا} other {يظهر التشغيل الأول دائمًا}}.',
  // مجموعة «release» والقواعد الثابتة (#7556)، آخر ما بقي من نسج الوحدة.
  'settingsUpdates.facts.cert.label':
    'المتبقي من شهادة التوقيع: {days, plural, zero {# يومًا} one {يوم واحد} two {يومان} few {# أيام} many {# يومًا} other {# يومًا}}',
  'settingsUpdates.facts.cert.alerts':
    'يُنبَّه عند بقاء {at} (بالأيام)؛ والتجديد لا يغيّر هوية التطبيق أبدًا ({identity, select, yes {يغيّرها} no {لا يغيّرها} other {لا يغيّرها}}).',
  'settingsUpdates.facts.cert.noAlert':
    'لا تنبيه بعد؛ يبدأ التنبيه عند بقاء {first, plural, zero {# يومًا} one {يوم واحد} two {يومان} few {# أيام} many {# يومًا} other {# يومًا}}.',
  'settingsUpdates.facts.cert.dayCount':
    '{days, number}',
  'settingsUpdates.facts.cert.listSeparator':
    ' و',
  'settingsUpdates.facts.slots.label':
    'أين يُوضع التحديث',
  'settingsUpdates.facts.slots.value':
    'في الخانة غير النشطة (⁨{slotLabel}⁩ بينما تعمل ⁨{runningLabel}⁩)؛ والترقية تبدّل المؤشر، وأي إقلاع غير مؤكَّد يعود إلى الخانة التي كانت تعمل.',
  'settingsUpdates.facts.androidVariant.label':
    'جهاز بلا حزمة أندرويد مطابقة',
  'settingsUpdates.facts.androidVariant.namedFailure':
    'إخفاق مسمّى، ولا يُثبَّت أبدًا ما بُني لمعمارية معالج أخرى.',
  'settingsUpdates.facts.androidVariant.installs':
    'تُثبَّت الحزمة المطابقة.',
  'settingsUpdates.facts.notarization.label':
    'التوثيق والبيانات الوصفية',
  'settingsUpdates.facts.notarization.value':
    'التوثيق {notarization, select, skippable {يمكن تخطيه} never {لا يُتخطى أبدًا كحل بديل} other {لا يُتخطى أبدًا كحل بديل}}؛ ورفض البيانات الوصفية {metadata, select, build {يستلزم بناءً جديدًا} fix {يُصلح دون بناء جديد حيث يسمح المتجر} other {يستلزم بناءً جديدًا}}.',
  'settingsUpdates.facts.sideload.label':
    'نسخة مثبّتة خارج المتجر',
  'settingsUpdates.facts.sideload.value':
    '{signing, select, unsigned {غير موقّعة} signed {موقّعة ومعها بصمة تحقق مثل نسخة المتجر} other {موقّعة ومعها بصمة تحقق مثل نسخة المتجر}}، وتختلف فقط في {differs}.',
  'settingsUpdates.facts.sideload.listSeparator':
    '، ',
  'settingsUpdates.facts.keyRotation.label':
    'تدوير مفتاح التوقيع',
  'settingsUpdates.facts.keyRotation.value':
    '{rehearsalLabel}: يُجرَّب قبل أن يمس أي قناة منشورة.',
  'settingsUpdates.facts.beta.label':
    'نسخة تجريبية',
  'settingsUpdates.facts.beta.value':
    '{reports, select, yes {تذكر قناتها} no {تُخفي قناتها} other {تُخفي قناتها}} في التشخيص، وتُوزَّع عبر {channelLabel} للتثبيتات المُدارة.',
  'settingsUpdates.facts.notices.label':
    'إشعارات الأطراف الثالثة',
  'settingsUpdates.facts.notices.value':
    'تُولَّد من جديد {sourceLabel}، من قائمة الاعتمادات لا يدويًا.',
  'settingsUpdates.facts.summary.heading':
    'ما تقرره طبقة المنصة بشأن التحديث',
}
