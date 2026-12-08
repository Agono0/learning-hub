/** Arabic half of the `settings-updates` lane. Same keys as `settings-updates.ts`, every one. */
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
    'ينتظر: يُطبَّق عند انتهاء الجلسة دون تنزيل جديد ({second, select, needed {يلزم تنزيل ثانٍ} none {لا يلزم تنزيل ثانٍ}})، ويمكن أن يستمر التنزيل نفسه ({continues, select, yes {نعم} no {لا}}).',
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
    'لا يُفرض أبدًا، بل يُعرض. التأجيل {deferral, select, allowed {مسموح} refused {مرفوض}}.',
  'settingsUpdates.facts.forced.offeredSecurity':
    'لا يُفرض أبدًا، بل يُعرض. التأجيل {deferral, select, allowed {مسموح} refused {مرفوض}} (تتصاعد التحديثات الأمنية بعد {days, plural, one {يوم واحد} two {يومان} few {# أيام} many {# يومًا} other {# يومًا}}).',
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
}
