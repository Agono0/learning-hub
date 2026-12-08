export const ar: Record<string, string> = {
  'privacy.profiles.switch': 'تبديل الملف الشخصي',
  'privacy.guest.banner': 'وضع الزائر. لا يُحفظ شيء على هذا الجهاز.',
  'privacy.notify.generic': 'لدى Learning HUB شيء لك',
  'privacy.notify.titlesRisk':
    'على جهاز مشترك يستطيع أي شخص يحمله قراءة عنوان الإشعار، لذا العناوين مغلقة ما لم تُشغّلها.',

  'privacy.notify.heading': 'الإشعارات',
  'privacy.notify.intro':
    'ما يقوله الإشعار عندما يكون لدى التطبيق شيء لك. الخيار الأهدأ هو الافتراضي: يقول إن شيئًا وصل، لا ما هو.',
  'privacy.notify.sampleTitle': 'مراجعتك اليومية جاهزة',
  'privacy.notify.quietNow': 'ساعات الهدوء مفعّلة الآن',
  'settings.privacy.notifyTitles.label': 'إظهار العناوين في الإشعارات',
  'settings.privacy.notifyTitles.description':
    'إيقافها يعني أن الإشعار يقول إن لدى التطبيق شيئًا لك. تشغيلها يعني أنه يسمّيه، ويقرأه من ينظر إلى الشاشة.',
  'settings.privacy.quietHours.label': 'ساعات الهدوء للإشعارات',
  'settings.privacy.quietHours.description':
    'فترة مثل 22-7 بتوقيتك، لا يُرسل فيها إشعار. فارغة تعني لا شيء.',

  'privacy.profiles.heading': 'الملفات الشخصية على هذا الجهاز',
  'privacy.profiles.intro':
    'الملف الشخصي هو من يستخدم هذا الجهاز، لا من في مساحة العمل: قد يكون أحدهم في مساحة العمل دون أن يكون ملفًا هنا، وقد يوجد ملف لمن لا ينضم إليها أبدًا. تبقى القائمة على هذا الجهاز.',
  'privacy.profiles.empty': 'لا ملفات شخصية على هذا الجهاز بعد.',
  'privacy.profiles.active': 'قيد الاستخدام',
  'privacy.profiles.locked': 'مقفل',
  'privacy.profiles.rename': 'إعادة تسمية',
  'privacy.profiles.remove': 'إزالة',
  'privacy.profiles.add': 'إضافة ملف شخصي',
  'privacy.profiles.addPrompt': 'اسم الملف الشخصي الجديد',
  'privacy.profiles.renamePrompt': 'الاسم الجديد',
  'settings.device.profiles.label': 'الملفات الشخصية على هذا الجهاز',
  'settings.device.profiles.description':
    'من يستخدم هذا الجهاز، لكل منهم اسمه. تبقى على هذا الجهاز ولا تُزامَن.',
  'settings.device.activeProfile.label': 'الملف الشخصي قيد الاستخدام',
  'settings.device.activeProfile.description': 'الملف الذي تعمل به الجلسة على هذا الجهاز.',

  'privacy.guest.heading': 'وضع الزائر',
  'privacy.guest.intro':
    'هل يمكن فتح صفحة منشورة في وضع الزائر: جلسة {hours} ساعات لا تحفظ شيئًا على الجهاز ولا تلتقط. متوقف ما لم تشغّله.',
  'privacy.guest.toggle': 'السماح بجلسات الزائر على الصفحات المنشورة',
  'privacy.guest.unavailable': 'لم يُقرأ: تعذّر تحميل إعداد مساحة العمل.',

  'capacity.featureFlags.heading': 'مفاتيح الميزات',
  'capacity.featureFlags.intro':
    'ما يقيّمه كل مفتاح لمساحة العمل هذه، مع السبب الذي يعطيه البوابة. المفتاح المتوقف هنا متوقف في كل ما يبوّبه: لا مسار ولا عنصر واجهة ولا حدث.',
  'capacity.featureFlags.on': 'مفعّل',
  'capacity.featureFlags.off': 'متوقف',
  'capacity.featureFlags.empty': 'لا مفاتيح ميزات معرّفة على هذا التثبيت بعد.',
  'capacity.featureFlags.unavailable': 'لم يُقرأ: تعذّر تحميل حالة المفاتيح.',
  'capacity.featureFlags.storeUnreachable':
    'تعذّرت قراءة مخزن المفاتيح، فهذه ليست قائمة مفاتيح متوقفة - بل قائمة لم يستطع أحد قراءتها. ولم يُحكم بشيء منها.',
  'capacity.featureFlags.reason.noSnapshot': 'لم تُقرأ أي لقطة بعد، لذا المفتاح متوقف.',
  'capacity.featureFlags.reason.notInSnapshot': 'المفتاح ليس في اللقطة، لذا هو متوقف.',
  'capacity.featureFlags.reason.offForEveryone': 'المفتاح متوقف للجميع.',
  'capacity.featureFlags.reason.onForEveryone': 'المفتاح مفعّل للجميع.',
  'capacity.featureFlags.reason.rollout': 'هذه المساحة عند {bucket} في طرح بنسبة {percent} بالمئة.',

  'outbound.intro':
    'ما يُفحص عنده كل طلب يخرج من التطبيق قبل أن يخرج: أي العناوين يُرفض، وأي الروابط لا يُتبع، ولماذا.',
  'outbound.rules': 'القواعد',
  'outbound.addresses': 'عناوين مصنّفة',
  'outbound.urls': 'روابط مصنّفة',
  'outbound.public': 'عام',
  'outbound.allowed': 'مسموح',
  'outbound.unavailable': 'لم يُقرأ: تعذّر تحميل سياسة الطلبات الصادرة.',
  'outbound.verdict.loopback': 'عنوان الحلقة المحلية',
  'outbound.verdict.unspecified': 'عنوان غير محدد',
  'outbound.verdict.private': 'شبكة خاصة',
  'outbound.verdict.link-local': 'رابط محلي (link-local)',
  'outbound.verdict.shared-address-space': 'مساحة عناوين مشتركة',
  'outbound.verdict.reserved': 'محجوز',
  'outbound.verdict.multicast-or-reserved': 'بث متعدد أو محجوز',
  'outbound.verdict.ipv4-embedded': 'IPv4 مضمّن في IPv6',
  'outbound.verdict.not-an-ip': 'ليس عنوان IP',
  'outbound.reason.invalid': 'ليس رابطًا صالحًا',
  'outbound.reason.scheme': 'البروتوكول {scheme} غير مسموح',
  'outbound.reason.credentials': 'بيانات الدخول في الرابط غير مسموحة',
  'outbound.reason.missingHost': 'اسم المضيف مفقود',
  'outbound.reason.address': 'عنوان {kind}',
  'outbound.rule.resolve':
    'يُحلّ اسم المضيف عبر البحث الخاص بنا، وتُفحص كل عنوان يُعاد؛ أي إجابة تشير إلى شبكة خاصة أو حلقة محلية أو رابط محلي ترفض الطلب كله.',
  'outbound.rule.socket':
    'يفتح الاتصال على العنوان الذي اجتاز الفحص، بينما يبقى اسم المضيف في ترويسة Host وفي SNI وفحص الشهادة.',
  'outbound.rule.redirects':
    'لا تُتبع عمليات إعادة التوجيه أبدًا: تُعاد استجابة 3xx ويعيد المستدعي التحقق من كل خطوة.',
  'outbound.rule.decompress':
    'تُفكّ المحتويات المضغوطة كتدفق، فيُطبّق حد البايت على الحجم بعد فك الضغط.',
  'outbound.rule.methods':
    'يُدعم فقط طلبا GET وHEAD بدون جسم؛ لا يوجد رجوع إلى الجلب العام عند الرفض أو الخطأ.',
  'outbound.rule.keepalive': 'لا يوجد تجميع للاتصالات المستمرة: كل طلب يُحلّ ويُتحقق منه من جديد.',

  'nav.diagnostics': 'التشخيص',
  'nav.ideas': 'الأفكار',

  'shell.nav.study-session-timer': 'مؤقت الدراسة',
  'shell.navShort.study-session-timer': 'مؤقت',
  'shell.nav.collections': 'المجموعات',
  'shell.nav.inbox-rules': 'قواعد الوارد',
  'shell.nav.inbox-organize': 'تنظيم المقتنيات',
  'shell.nav.inbox-digest': 'ملخّص الالتقاط',
  'shell.navShort.inbox-digest': 'ملخّص',
  'shell.nav.sources': 'مكتبة المصادر',
  'shell.navShort.sources': 'المصادر',
  'shell.nav.capture-share': 'المشاركة والمسح',
  'shell.nav.inbox-automation': 'أتمتة الوارد',
  'shell.nav.sites': 'المواقع',
  'shell.navShort.sites': 'المواقع',
  'shell.nav.workspace-admin': 'إدارة مساحة العمل',
  'shell.nav.settings-platform-runtime': 'بيئة تشغيل المنصة',

  'subprocessors.intro':
    'من يمسّ بياناتك غيرنا، وما يمسّه وأين. يقرأ هذه القائمة كل عضو في مساحة العمل، لا المالكون فقط.',
  'subprocessors.notPublished':
    'لم تُنشر هذه القائمة بعد. لا شيء مذكور هنا لأن شيئًا لم يُنشر، لا لأنه لا أحد يُذكر.',
  'subprocessors.unavailable': 'لم تُقرأ: تعذّر تحميل هذه القائمة الآن.',
  'subprocessors.versionLine': 'الإصدار {version}، آخر تغيير {date}.',
  'subprocessors.name': 'الاسم',
  'subprocessors.purpose': 'ما يقوم به',
  'subprocessors.data': 'البيانات التي يمسّها',
  'subprocessors.location': 'المكان',
  'subprocessors.dpaLink': 'اقرأ اتفاقية معالجة البيانات',
  'subprocessors.noticeDays':
    'يُعلن أي تغيير قبل {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} من سريانه.',
}
