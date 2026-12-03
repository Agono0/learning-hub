/**
 * Message keys owned by spec 16.46 (shared devices and profiles). Add this lane's keys here, in both
 * locales, and nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'privacy.profiles.switch': 'Switch profile',
  'privacy.guest.banner': 'Guest mode. Nothing is saved on this device.',
  'privacy.notify.generic': 'Learning HUB has something for you',
  'privacy.notify.titlesRisk':
    'On a shared device anyone holding it can read a notification title, so titles are off unless you turn them on.',

  'privacy.notify.heading': 'Notifications',
  'privacy.notify.intro':
    'What a notification says when the app has something for you. The quieter choice is the default: it says something arrived, not what it is.',
  'privacy.notify.sampleTitle': 'Your daily review is ready',
  'privacy.notify.quietNow': 'quiet hours are on right now',
  'settings.privacy.notifyTitles.label': 'Show titles in notifications',
  'settings.privacy.notifyTitles.description':
    'Off means a notification says the app has something for you. On means it names it, which anyone looking at the screen can read.',
  'settings.privacy.quietHours.label': 'Quiet hours',
  'settings.privacy.quietHours.description':
    'A period like 22-7 in your own time, when no notification is sent. Empty means none.',

  'privacy.profiles.heading': 'Profiles on this device',
  'privacy.profiles.intro':
    'A profile is who is using this device, not who is in the workspace: someone can be in the workspace without being a profile here, and a profile can exist for someone who never joins it. The list stays on this device.',
  'privacy.profiles.empty': 'No profiles on this device yet.',
  'privacy.profiles.active': 'in use',
  'privacy.profiles.locked': 'locked',
  'privacy.profiles.rename': 'Rename',
  'privacy.profiles.remove': 'Remove',
  'privacy.profiles.add': 'Add a profile',
  'privacy.profiles.addPrompt': 'Name for the new profile',
  'privacy.profiles.renamePrompt': 'New name',
  'settings.device.profiles.label': 'Profiles on this device',
  'settings.device.profiles.description':
    'The people who use this device, each with a name of their own. Kept on this device and never synced.',
  'settings.device.activeProfile.label': 'Profile in use',
  'settings.device.activeProfile.description':
    'Which profile a session on this device runs under.',

  'privacy.guest.heading': 'Guest mode',
  'privacy.guest.intro':
    'Whether a published page may be opened in guest mode: a {hours}-hour session that saves nothing on the device and cannot capture. Off unless you turn it on.',
  'privacy.guest.toggle': 'Allow guest sessions on published pages',
  'privacy.guest.unavailable': 'Not read: this screen could not load the workspace setting.',

  'capacity.featureFlags.heading': 'Feature flags',
  'capacity.featureFlags.intro':
    'What each flag evaluates to for this workspace, with the reason the gate gives. A flag that is off here is off everywhere it gates: no route, no affordance, no event.',
  'capacity.featureFlags.on': 'On',
  'capacity.featureFlags.off': 'Off',
  'capacity.featureFlags.empty': 'No flags are defined on this install yet.',
  'capacity.featureFlags.unavailable': 'Not read: the flag readout could not be loaded.',
  'capacity.featureFlags.storeUnreachable':
    'The flag store could not be read, so this is not a list of flags that are off - it is a list nobody could read. Nothing has been decided from it.',

  'outbound.title': 'Outbound requests',
  'outbound.intro':
    'What every request leaving the app is checked against before it leaves: which addresses are refused, which URLs are never followed, and why.',
  'outbound.rules': 'Rules',
  'outbound.addresses': 'Addresses, classified',
  'outbound.urls': 'URLs, classified',
  'outbound.public': 'public',
  'outbound.allowed': 'allowed',
  'outbound.unavailable': 'Not read: the outbound policy could not be loaded.',

  'nav.diagnostics': 'Diagnostics',
  'nav.diagnostics.short': 'Diag',
  'nav.ideas': 'Ideas',
  'nav.group.learn': 'Learn',

  'shell.nav.study-session-timer': 'Study timer',
  'shell.navShort.study-session-timer': 'Timer',
  'shell.nav.collections': 'Collections',
  'shell.nav.inbox-rules': 'Inbox rules',
  'shell.nav.inbox-organize': 'Organize captures',
  'shell.nav.inbox-digest': 'Capture digest',
  'shell.navShort.inbox-digest': 'Digest',
  'shell.nav.sources': 'Source library',
  'shell.navShort.sources': 'Sources',
  'shell.nav.capture-share': 'Share and scan',
  'shell.nav.inbox-automation': 'Inbox automation',
  'shell.nav.sites': 'Sites',
  'shell.navShort.sites': 'Sites',
  'shell.nav.workspace-admin': 'Workspace admin',
  'shell.nav.settings-platform-runtime': 'Platform runtime',

  'subprocessors.title': 'Sub-processors',
  'subprocessors.intro':
    'Who else touches your data, what they touch and where. Any member of the workspace can read this list, not only owners.',
  'subprocessors.notPublished':
    'This list has not been published yet. Nothing is listed here because nothing has been published, not because there is nobody to list.',
  'subprocessors.unavailable': 'Not read: this list could not be loaded just now.',
  'subprocessors.versionLine': 'Version {version}, last changed {date}.',
  'subprocessors.name': 'Name',
  'subprocessors.purpose': 'What they do',
  'subprocessors.data': 'Data they touch',
  'subprocessors.location': 'Where',
  'subprocessors.dpaLink': 'Read the data processing agreement',
}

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
  'settings.privacy.quietHours.label': 'ساعات الهدوء',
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

  'outbound.title': 'الطلبات الصادرة',
  'outbound.intro':
    'ما يُفحص عنده كل طلب يخرج من التطبيق قبل أن يخرج: أي العناوين يُرفض، وأي الروابط لا يُتبع، ولماذا.',
  'outbound.rules': 'القواعد',
  'outbound.addresses': 'عناوين مصنّفة',
  'outbound.urls': 'روابط مصنّفة',
  'outbound.public': 'عام',
  'outbound.allowed': 'مسموح',
  'outbound.unavailable': 'لم يُقرأ: تعذّر تحميل سياسة الطلبات الصادرة.',

  'nav.diagnostics': 'التشخيص',
  'nav.diagnostics.short': 'تشخيص',
  'nav.ideas': 'الأفكار',
  'nav.group.learn': 'التعلّم',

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

  'subprocessors.title': 'المعالجون الفرعيون',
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
}
