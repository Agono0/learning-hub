/**
 * Slice S6-L, section 6: the Arabic map for the subscription row (SUB-1) and the kept cleaned
 * source (SNAP-1). Placeholders and plural categories match the English file, and the sentence
 * order is the Arabic one rather than a word-for-word copy.
 */
export const ar: Record<string, string> = {
  // ── الاشتراك (SUB-1) ──────────────────────────────────────────────────────
  's6l.billing.sectionTitle': 'الاشتراك',
  's6l.billing.renewsOn': 'يتجدّد في {date}',
  's6l.billing.endsOn': 'ينتهي في {date}، ولا يتجدّد',
  's6l.billing.pausedUntil': 'موقوف حتى {date}',
  's6l.billing.trialEndsOn': 'تنتهي التجربة في {date}',
  's6l.billing.endedOn': 'انتهى في {date}',
  's6l.billing.noRenewal': 'لا توجد فترة مدفوعة مفتوحة، فلن يُحصَّل أي مبلغ.',
  's6l.billing.daysLeft':
    '{count, plural, zero {التحصيل القادم اليوم} one {التحصيل القادم غدًا} two {التحصيل القادم بعد يومين} few {التحصيل القادم بعد # أيام} many {التحصيل القادم بعد # يومًا} other {التحصيل القادم بعد # يوم}}',
  's6l.billing.periodEnd': 'تنتهي هذه الفترة في {date}.',
  's6l.billing.cancel': 'إلغاء التجديد',
  's6l.billing.uncancel': 'متابعة التجديد',
  's6l.billing.pause': 'إيقاف مؤقت',
  's6l.billing.resume': 'استئناف الآن',
  's6l.billing.pauseOnePeriod': 'إيقاف لفترة واحدة',
  's6l.billing.pauseTwoPeriods': 'إيقاف لفترتين',
  's6l.billing.pauseThreePeriods': 'إيقاف لثلاث فترات',
  's6l.billing.pauseNote':
    'القراءة والتصدير لا يتوقفان أثناء الإيقاف. تتوقف الكتابة المخصّصة للخطة المدفوعة، ويتوقف كل ما يكلّف مالًا.',
  's6l.billing.cancelConfirm':
    'الإلغاء يوقف التجديد عند نهاية هذه الفترة. لا يُحذف شيء، وتبقى القراءة والتصدير متاحين.',
  's6l.billing.stepUp': 'أثبت أنك أنت قبل أن يتغيّر اشتراكك.',
  's6l.billing.refused': 'لم يُنفَّذ التغيير: {reason}',
  's6l.billing.loadFailed': 'تعذّر تحميل الاشتراك.',
  's6l.billing.noticeTitle': 'مواعيد الاشتراك',
  's6l.billing.noticeRenewal': 'يتجدّد اشتراكك في {date}.',
  's6l.billing.noticeTrialMidway': 'انقضى نصف التجربة: تنتهي في {date}.',
  's6l.billing.noticeTrialEnding': 'تنتهي تجربتك في {date}.',
  's6l.billing.noticeResume': 'تستأنف مساحتك الموقوفة العمل في {date}.',
  's6l.billing.noticeEnded': 'انتهى اشتراكك في {date}.',
  'notifications.channel.billing_renewal.title': 'مواعيد الاشتراك',
  'notifications.channel.billing_renewal.description':
    'تاريخ التجديد قبل التحصيل، وتذكيرا التجربة، والاستئناف بعد الإيقاف، ونهاية الفترة الملغاة.',
  'notifications.channel.billing_renewal.maxFrequency':
    'تذكير واحد لكل تجديد، ورسالتان لكل تجربة، وإشعار واحد لكل إيقاف.',
  'notifications.channel.billing_renewal.offConsequence':
    'لن تعرف بموعد التحصيل إلا من سجلاتك أنت.',

  // ── النسخة المصدر المحفوظة (SNAP-1) ─────────────────────────────────────
  's6l.snapshot.settingTitle': 'الاحتفاظ بالنسخة النظيفة من الصفحة الملتقطة',
  's6l.snapshot.settingExplainer':
    'عند تحويل صفحة ملتقطة تُحفظ الصفحة النظيفة على هذا الجهاز ثلاثين يومًا، لتفتح الأصل أو تحوّله مرة أخرى. لا تُرفع إلى أي مكان، وتُحذف تلقائيًا بعد ثلاثين يومًا. ويمكنك حذفها قبل ذلك من هنا.',
  's6l.snapshot.switchOn': 'مفعّل: تُحفظ النسخة النظيفة ثلاثين يومًا.',
  's6l.snapshot.switchOff': 'متوقف: لا يُحفظ شيء.',
  's6l.snapshot.retentionLine': 'تُحذف تلقائيًا بعد ثلاثين يومًا من حفظها.',
  's6l.snapshot.none': 'لا توجد نسخة نظيفة محفوظة على هذا الجهاز.',
  's6l.snapshot.count':
    '{count, plural, zero {لا نسخة نظيفة محفوظة} one {نسخة نظيفة واحدة محفوظة} two {نسختان نظيفتان محفوظتان} few {# نسخ نظيفة محفوظة} many {# نسخة نظيفة محفوظة} other {# نسخة نظيفة محفوظة}}',
  's6l.snapshot.daysLeft':
    '{count, plural, zero {تُحذف اليوم} one {تُحذف غدًا} two {تُحذف بعد يومين} few {تُحذف بعد # أيام} many {تُحذف بعد # يومًا} other {تُحذف بعد # يوم}}',
  's6l.snapshot.kept': 'النسخة النظيفة محفوظة.',
  's6l.snapshot.keptDaysLeft':
    '{count, plural, zero {النسخة النظيفة محفوظة وتُحذف اليوم} one {النسخة النظيفة محفوظة وتُحذف غدًا} two {النسخة النظيفة محفوظة وتُحذف بعد يومين} few {النسخة النظيفة محفوظة وتُحذف بعد # أيام} many {النسخة النظيفة محفوظة وتُحذف بعد # يومًا} other {النسخة النظيفة محفوظة وتُحذف بعد # يوم}}',
  's6l.snapshot.notKeptOff': 'لا تُحفظ نسخة نظيفة: الاحتفاظ بها متوقف في هذه المساحة.',
  's6l.snapshot.notKeptClean': 'لم يُحفظ شيء: حُوّلت الصفحة دون فقد أي جزء.',
  's6l.snapshot.notKeptGone': 'لم تبقَ النسخة النظيفة محفوظة.',
  's6l.snapshot.openSource': 'افتح النسخة المحفوظة',
  's6l.snapshot.deleteNow': 'احذفها الآن',
  's6l.snapshot.deleted': 'حُذفت النسخة النظيفة.',
  's6l.snapshot.deleteFailed': 'تعذّر حذف النسخة النظيفة.',
  's6l.snapshot.totalBytes': 'المحفوظ على هذا الجهاز: {size}',
}
