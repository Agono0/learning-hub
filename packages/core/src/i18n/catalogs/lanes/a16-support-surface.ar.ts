/** The Arabic half of the a16-support-surface lane. Same keys, in the same order. */
export const ar: Record<string, string> = {
  'settings.privacy.crashReportsMode.label': 'تقارير الأعطال',
  'settings.privacy.crashReportsMode.description':
    'ما قد يرسله هذا الجهاز عندما يتوقف التطبيق عن العمل. يُحفظ هنا ولا يُزامن.',

  'settings.privacy.analyticsMode.label': 'إحصاءات الاستخدام',
  'settings.privacy.analyticsMode.description':
    'هل يجوز لهذا الجهاز إرسال أعداد استخدام مجهولة أثناء عمل التطبيق. الإيقاف يعني ألا يغادر هذا الجهاز أي شيء. يُحفظ هنا ولا يُزامن.',

  'shell.nav.settings-support': 'المساعدة والدعم',
  'support.intro':
    'افحص التطبيق بنفسك، وجمّع ملفاً للدعم، واقرأ ما سيطلبه الدعم منك وما لن يطلبه. كل ما في هذه الصفحة يعمل على هذا الجهاز.',
  'support.localOnly': 'لا يُرسل أي شيء من هذه الصفحة إلى أي مكان. تُحفظ الملفات حيث تختار.',

  'support.selfCheck.title': 'افحص قبل أن تكتب',
  'support.selfCheck.intro':
    'سبعة فحوص تجيب عن معظم الأسئلة قبل أن تراسل الدعم. الفحص يقرأ حالة الجهاز فقط، ولا يجري أي اتصال بالشبكة، ولا يطلب عبارة مرور أبداً.',
  'support.selfCheck.run': 'شغّل الفحص',
  'support.selfCheck.copy': 'انسخ النتيجة',
  'support.selfCheck.copied': 'تم النسخ',
  'support.selfCheck.unknown':
    'غير مقروء في هذا الإصدار: {items}. تظهر «غير معروف» بدل أن تظهر ناجحة.',
  'support.selfCheck.item.vault_exists': 'يوجد خزنة على هذا الجهاز',
  'support.selfCheck.item.unlock_method_present': 'طريقة الفتح مضبوطة',
  'support.selfCheck.item.recovery_key_confirmed': 'تم تأكيد مفتاح الاستعادة عند الإعداد',
  'support.selfCheck.item.ceremony_steps_completed': 'اكتملت كل خطوات الإعداد',
  'support.selfCheck.item.last_error_code': 'رمز آخر خطأ',
  'support.selfCheck.item.storage_headroom': 'المساحة المتاحة',
  'support.selfCheck.item.app_version': 'إصدار التطبيق',
  'support.state.pass': 'ناجح',
  'support.state.fail': 'فاشل',
  'support.state.unknown': 'غير معروف',

  'support.bundle.title': 'حزمة التشخيص',
  'support.bundle.intro': 'ملف صغير للدعم. ترى كل قسم قبل إنشاء الحزمة، ويمكنك استبعاد أي قسم.',
  'support.bundle.section.appVersion': 'إصدار التطبيق',
  'support.bundle.section.platform': 'المنصة',
  'support.bundle.section.ceremonyRecord': 'سجل الإعداد',
  'support.bundle.section.diagnosticEntries': 'مدخلات التشخيص',
  'support.bundle.section.envelopeVersions': 'إصدارات الأظرف',
  'support.bundle.section.errorCodes': 'رموز الأخطاء',
  'support.bundle.titles': 'أضف عناوين العناصر',
  'support.bundle.titlesWarn':
    'العناوين تكشف موضوع ملاحظاتك، لذلك تحتاج مربع اختيار مستقلاً لا يفعّله غيره.',
  'support.bundle.excluded': 'مستبعدة ما لم تختر العناوين: {items}.',
  'support.bundle.build': 'أنشئ الحزمة',
  'support.bundle.size': '{lines} سطراً، {kb} ك.ب',
  'support.bundle.files': 'ملفات الحزمة: {files}',
  'support.bundle.unavailable': 'غير موجود في هذا الملف: {items}.',
  'support.bundle.savedLocally': 'تُحفظ حيث تختار. لا يُرفع شيء تلقائياً.',
  'support.bundle.download': 'نزّل الحزمة',

  'support.crash.title': 'تقارير الأعطال',
  'support.crash.intro': 'إذا توقف التطبيق عن العمل، فهذا ما قد يحمله التقرير وما لا يحمله أبداً.',
  'support.crash.mode.review': 'اسألني قبل إرسال أي شيء',
  'support.crash.mode.automatic': 'أرسل دون سؤال',
  'support.crash.mode.off': 'لا ترسل أي تقرير',
  'support.crash.carries':
    'إصدار التطبيق، والمنصة، ورموز الأحداث التي أدت إلى العطل، وأثر مكدّس منقّى بالطريقة نفسها التي تُنقّى بها كل مسارات الأعطال.',
  'support.crash.never':
    'لا لقطة ذاكرة، ولا تفريغ كومة، ولا تفريغ خيوط، ولا معرّف مساحة العمل، ولا حتى بصيغة تجزئة.',
  'support.crash.cap': 'الحد {kb} ك.ب، ويُقص من الوسط حتى تبقى الأحداث الأخيرة.',
  'support.crash.preview': 'عاين تقريراً',
  'support.crash.notSent':
    'لا توجد نقطة استقبال للأعطال في هذا الإصدار، لذا يُحفظ اختيارك ولا يُرسل شيء.',

  'support.logs.title': 'تصدير السجل',
  'support.logs.intro': 'ملف نصي بسيط يمكنك قراءته قبل إرساله. يُنتَج دون اتصال.',
  'support.logs.included': 'في الملف: {items}.',
  'support.logs.excluded': 'مستبعد: {items}.',
  'support.logs.noSource':
    'هذا الإصدار لا يحتفظ بسجل للجهاز، لذا يحمل الملف الإصدار والمنصة واسم الجهاز، بلا أسطر.',
  'support.logs.download': 'نزّل الملف',

  'support.recovery.title': 'إذا ضاع المفتاح',
  'support.recovery.intro': 'يرشدك الدعم في ما تبقّى، بهذا الترتيب.',
  'support.recovery.step.confirm_the_key_is_not_reachable': 'تأكيد أن المفتاح غير موجود في أي مكان',
  'support.recovery.step.try_a_second_device_with_an_approved_join':
    'تجربة جهاز ثانٍ لديه انضمام معتمد',
  'support.recovery.step.offer_a_reset_that_deletes_the_old_ciphertext':
    'عرض إعادة ضبط تحذف النص المشفّر القديم',
  'support.recovery.cannotRecover':
    'لا يمكن استعادة المحتوى دون المفتاح. لن يدّعي الدعم غير ذلك، ولا شيء يُجرّب لاحقاً يغيّر هذا.',
  'support.recovery.neverAsks':
    'لا يطلب الدعم نسخة من بياناتك، ولا يطلب منك قراءة المفتاح بصوت مسموع.',
  'support.recovery.keyPlaces': 'أين يجد الناس المفتاح عادة',
  'support.recovery.place.a_password_manager': 'مدير كلمات المرور',
  'support.recovery.place.a_printed_copy': 'نسخة مطبوعة',
  'support.recovery.place.a_photo_of_the_screen_taken_at_setup': 'صورة للشاشة عند الإعداد',
  'support.recovery.place.a_note_in_a_safe': 'ورقة في خزنة',
  'support.recovery.typed': 'اكتب {word} للتأكيد',
  'support.recovery.confirmWord': 'إعادة',
  'support.recovery.reset': 'أعد الضبط واحذف النص المشفّر القديم',
  'support.recovery.resetRecorded': 'تُسجّل إعادة الضبط باسمك، وتُعرض الحزمة بعدها.',
  'support.recovery.resetBlocked': 'لا يُحذف شيء قبل كتابة الكلمة.',

  'support.scripts.title': 'ما يقوله الدعم حسب رمز الخطأ',
  'support.scripts.intro': 'لكل رمز خطأ نص واحد، يُشحن مع التطبيق حتى يتغيّر الرمز ونصه معاً.',
  'support.scripts.code': 'رمز الخطأ',
  'support.scripts.checklist': 'ما يفعله الدعم',
  'support.scripts.version': 'إصدار النص {version}',
  'support.script.locked': 'هذا ليس عطلاً. التطبيق ينتظر محاولة الفتح التالية.',
  'support.script.wrongKey':
    'لم يتطابق المفتاح. جرّب مفتاح الاستعادة، ثم جهازاً ثانياً بانضمام معتمد.',
  'support.script.corrupt': 'انقطع أحد عمليات الكتابة. استعد من آخر نسخة سليمة، أو أعد الضبط.',
  'support.script.unsupportedVersion':
    'هذا الإصدار أقدم من أن يفتح الخزنة. حدّث التطبيق أولاً، ولا تعد الضبط.',
  'support.script.missingDeviceKey':
    'فقد هذا الجهاز مفتاحه. انضم من جديد عبر جهاز معتمد، أو استخدم مفتاح الاستعادة.',
  'support.script.quota': 'لا مساحة متاحة للكتابة. حرّر مساحة من إعدادات التطبيق ثم حاول مجدداً.',
  'support.script.noKeyNoCode': 'لا يمكن استعادة المحتوى دون المفتاح. لم تبقَ إلا إعادة الضبط.',

  'support.checklist.locked.0': 'قل إنه ليس عطلاً.',
  'support.checklist.locked.1': 'اطلب محاولة الفتح التالية.',
  'support.checklist.wrong_key.0': 'أرشد إلى مفتاح الاستعادة.',
  'support.checklist.wrong_key.1': 'تحقق من وجود جهاز ثانٍ.',
  'support.checklist.corrupt.0': 'اسأل عن استعادة أو كتابة انقطعت.',
  'support.checklist.corrupt.1': 'اعرض مسار إعادة الضبط.',
  'support.checklist.unsupported_version.0': 'اطلب من الشخص تحديث التطبيق.',
  'support.checklist.unsupported_version.1': 'لا تعد الضبط.',
  'support.checklist.missing_device_key.0': 'اعرض انضماماً معتمداً.',
  'support.checklist.missing_device_key.1': 'اعرض مسار مفتاح الاستعادة.',
  'support.checklist.quota.0': 'قل إنه ليس عطلاً في الفتح.',
  'support.checklist.quota.1': 'أشر إلى إعدادات التخزين.',
  'support.checklist.no_key_no_code.0': 'صرّح بأن المحتوى لا يمكن استعادته.',
  'support.checklist.no_key_no_code.1': 'اعرض إعادة الضبط.',
  'support.case.title': 'إذا أرسلت ملفاً',
  'support.case.intro': 'لا يصل السجل إلى الدعم إلا كملف ترفقه بقضيتك أنت.',
  'support.case.retention':
    'تحتفظ القضية به {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} ثم تحذفه.',
  'support.case.noRemoteRead': 'لا توجد نقطة تُرجع سجل جهاز، ولا يستطيع الدعم قراءته عن بُعد.',
  'support.case.noExcerpt': 'يُحفظ الملف كاملاً. لا يُخزَّن أي مقتطف بجانبه.',

  'support.error.load': 'لم يجرِ الفحص الآن. لم يُرسل شيء.',
  'support.bundle.sections': 'الأقسام',
  'support.crash.sample':
    'تستخدم المعاينة حدثاً تجريبياً وسطر مكدّس تجريبياً، حتى ترى ما يفعله المنقّي.',
  'support.recovery.notHere':
    'هذه الشاشة لا تحذف شيئاً بنفسها: إعادة الضبط تجري في الخزنة، ولا توجد نقطة لها في هذا الإصدار بعد.',
  'support.bundle.unavailableReason.ceremonyRecord':
    'سجل الإعداد يُكتب على الجهاز ولا تقرأه أي نقطة',
  'support.bundle.unavailableReason.diagnosticEntries':
    'مدخلات التشخيص تُحفظ على الجهاز ولا تقرأها أي نقطة',
  'support.bundle.field.itemTitles': 'عناوين العناصر',
  'support.bundle.field.itemIds': 'معرّفات العناصر',
  'support.bundle.field.addresses': 'العناوين البريدية',
  'support.bundle.field.workspaceName': 'اسم مساحة العمل',
  'support.crash.modeLabel': 'عند حدوث عطل',
  'support.crash.settingsLine':
    'الإصدار والمنصة ورموز الأحداث وأثر مكدّس منقّى؛ لا لقطة ذاكرة ولا معرّف مساحة العمل',
  'support.checklist.corrupt.0': 'اسأل عن نسخة استعادة أو كتابة انقطعت',
  'support.checklist.corrupt.1': 'اعرض مسار إعادة الضبط',
  'support.checklist.locked.0': 'قل إنه ليس عطلاً',
  'support.checklist.locked.1': 'اطلب محاولة الفتح التالية',
  'support.checklist.missing_device_key.0': 'اعرض انضماماً معتمداً',
  'support.checklist.missing_device_key.1': 'اعرض مسار مفتاح الاستعادة',
  'support.checklist.no_key_no_code.0': 'قل بوضوح إن المحتوى لا يمكن استعادته',
  'support.checklist.no_key_no_code.1': 'اعرض إعادة الضبط',
  'support.checklist.quota.0': 'قل إنه ليس عطلاً في الفتح',
  'support.checklist.quota.1': 'أشر إلى إعدادات التخزين',
  'support.checklist.unsupported_version.0': 'اطلب من الشخص تحديث التطبيق',
  'support.checklist.unsupported_version.1': 'لا تعد الضبط',
  'support.checklist.wrong_key.0': 'أرشد إلى مفتاح الاستعادة',
  'support.checklist.wrong_key.1': 'تحقق من وجود جهاز ثانٍ',
}
