/**
 * Arabic side of a16-extension-screens. Same keys as the English file, one line each
 * (tests/i18n-lanes.test.ts). The four counted keys carry all six plural categories, because
 * Arabic selects on zero, one, two, few, many and other, and a bare `{count}` reads wrong for most
 * of them.
 */
export const ar: Record<string, string> = {
  // The blocked page (blocked.html, blocked.ts, blocked-view.ts).
  'capture.ext.blocked.badge': 'قفل التركيز',
  'capture.ext.blocked.siteTitle': 'هذا الموقع مغلق الآن',
  'capture.ext.blocked.settingsTitle': 'إعدادات المتصفح مغلقة الآن',
  'capture.ext.blocked.siteOpen':
    'جلسة التركيز جارية، ويُفتح هذا الموقع مرة أخرى عند انتهاء الجلسة.',
  'capture.ext.blocked.siteTimed': 'يُفتح هذا الموقع مرة أخرى في {time}.',
  'capture.ext.blocked.settingsOpen':
    'تبقى إضافات المتصفح وإعداداته مغلقة ما دامت جلسة التركيز جارية.',
  'capture.ext.blocked.settingsTimed': 'تُفتح إضافات المتصفح وإعداداته مرة أخرى في {time}.',
  'capture.ext.blocked.button': 'افتح صفحة التركيز',
  'capture.ext.blocked.footnote': 'القفل يأتي من حسابك في Learning Hub ويُرفع من تلقاء نفسه.',

  // The popup's own chrome (popup.html, popup.ts).
  'capture.ext.popup.title': 'الالتقاط',
  'capture.ext.popup.status': 'الحالة',
  'capture.ext.popup.statusActive': 'قفل مفعّل',
  'capture.ext.popup.statusIdle': 'غير مفعّل',
  'capture.ext.popup.friction': 'المحاولات المحجوبة',
  'capture.ext.popup.frictionActive': 'تُسجَّل',
  'capture.ext.popup.frictionOff': 'لا تُسجَّل',
  'capture.ext.popup.endsAt': 'ينتهي في',
  'capture.ext.popup.saveTitle': 'احفظ هذه الصفحة',
  'capture.ext.popup.save': 'حفظ',
  'capture.ext.popup.tokenLabel': 'رمز الاقتران',
  'capture.ext.popup.tokenPlaceholder': 'الصق الرمز من حسابك',
  'capture.ext.popup.portLabel': 'المنفذ المحلي',
  'capture.ext.popup.originLabel': 'عنوان التطبيق',
  'capture.ext.popup.originPlaceholder': 'http://localhost:3000',
  'capture.ext.popup.disconnect': 'فصل الاتصال',
  'capture.ext.popup.sendThem': 'أرسلها',
  'capture.ext.popup.staleOne':
    'مقتطف محفوظ واحد أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظر. أرسله؟',
  'capture.ext.popup.staleMany':
    '{count, plural, zero {لا مقتطفات محفوظة أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}. أرسلها؟} one {مقتطف محفوظ واحد أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظر. أرسله؟} two {مقتطفان محفوظان أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظران. أرسلهما؟} few {# مقتطفات محفوظة أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وتنتظر. أرسلها؟} many {# مقتطفًا محفوظًا أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظر. أرسله؟} other {# مقتطف محفوظ أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظر. أرسله؟}}',
  'capture.ext.popup.staleQueued': 'تم وضعها في القائمة، وستُرسل عند عودة الاتصال.',
  'capture.ext.popup.disconnected': 'تم فصل الاتصال.',
  'capture.ext.popup.notSaved': 'لم يُحفظ',
  'capture.ext.popup.notSavedFix': 'لم يُحفظ شيء. صحّح الحقل المعلَّم أدناه.',
  'capture.ext.popup.portRange': 'يستمع التطبيق على منفذ بين {min} و{max}.',
  'capture.ext.popup.portReplaced': '{typed} خارج نطاق التطبيق، لذا استُخدم {used} بدلًا منه.',
  'capture.ext.popup.badOrigin': 'هذا ليس عنوان تطبيق. يبدأ العنوان بـ http:// أو https://.',
  'capture.ext.popup.checking': 'جارٍ التحقق من الاتصال…',
  'capture.ext.popup.unverified': 'لم يستجب التطبيق للتحقق، وقد حُفظ العنوان.',

  // The first run block, the Save page access ask and the capability table (popup-access.ts).
  'capture.ext.firstRunTitle': 'مرحبًا بك',
  'capture.ext.firstRunBlocking': 'الحجب يحتاج وصولًا إلى كل المواقع، وكل ما عداه يعمل الآن.',
  'capture.ext.dismiss': 'إغلاق',
  'capture.ext.capabilities': 'ما يعمل دون وصول',
  'capture.ext.feature.capture': 'الالتقاط',
  'capture.ext.feature.blocking': 'الحجب',
  'capture.ext.feature.pairing': 'الاقتران',
  'capture.ext.state.on': 'يعمل',
  'capture.ext.state.off': 'متوقف',
  'capture.ext.savePage': 'احفظ الصفحة',
  'capture.ext.allow': 'السماح بالوصول',
  'capture.ext.saveWithout': 'الحفظ دون وصول',
  'capture.ext.openSettings': 'افتح الإعدادات',
  'capture.ext.notSaved': 'لم يُحفظ.',
  'capture.ext.saved': 'تم الحفظ',
  'capture.ext.savedPrivate': 'حُفظ كمقتطف خاص',
  'capture.ext.askingFor': 'الموقع: {origin}',
  'capture.ext.suppressed': 'سيُسأل مرة أخرى في {date}.',

  // The options page (options.html, options.ts).
  'capture.ext.options.title': 'الإعدادات',
  'capture.ext.options.access': 'الوصول',
  'capture.ext.options.mode.active-tab': 'هذا التبويب فقط',
  'capture.ext.options.mode.allow-list': 'المواقع المسموح بها',
  'capture.ext.options.mode.all-sites': 'كل المواقع',
  'capture.ext.options.allSitesRefused': 'لم يمنح المتصفح الوصول إلى كل المواقع.',
  'capture.ext.options.confirm': 'السماح',
  'capture.ext.options.cancel': 'إلغاء',
  'capture.ext.options.sites': 'المواقع',
  'capture.ext.options.noSites': 'لا مواقع بعد.',
  'capture.ext.options.clips':
    '{count, plural, zero {# مقتطفات} one {مقتطف واحد} two {مقتطفان} few {# مقتطفات} many {# مقتطفًا} other {# مقتطف}}',
  'capture.ext.options.clipsOne': 'مقتطف واحد',
  'capture.ext.options.noClip': 'لا مقتطفات',
  'capture.ext.options.lastClip': 'آخر مقتطف {date}',
  'capture.ext.options.remove': 'إزالة',
  'capture.ext.options.removeAll': 'إزالة كل المواقع',
  'capture.ext.options.removeAllNote': 'المقتطفات المحفوظة تبقى.',
  'capture.ext.options.removedAll':
    '{count, plural, zero {لم يُزل أي موقع.} one {أُزيل موقع واحد.} two {أُزيل موقعان.} few {أُزيلت # مواقع.} many {أُزيل # موقعًا.} other {أُزيل # موقع.}}',
  'capture.ext.options.shortcut': 'اختصار لوحة المفاتيح',
  'capture.ext.options.shortcutNew': 'اختصار جديد',
  'capture.ext.options.shortcutCheck': 'تحقّق',
  'capture.ext.options.shortcutOpen': 'افتح إعدادات الاختصارات',
  'capture.ext.options.shortcutFree': 'هذا الاختصار متاح.',
  'capture.ext.options.shortcutConflict': '{key} مستخدم بالفعل بواسطة إضافة أخرى.',
  'capture.ext.options.version': 'الإصدار',
  'capture.ext.options.versionCheck': 'التحقق من التحديثات',
  'capture.ext.options.versionUpdate': 'صدر الإصدار {latest}، ولديك {installed}.',
  'capture.ext.options.versionCurrent': 'لديك أحدث إصدار، {installed}.',
  'capture.ext.options.versionUnchecked': 'تعذّر التحقق. لديك {installed}.',
  'capture.ext.options.versionFailed': 'فشل التحقق من التحديثات.',
  'capture.ext.options.language': 'اللغة',
  'capture.ext.options.languageBody':
    'تقرأ الإضافة هذه اللغة، ويحددها المتصفح عند اختيار حسب المتصفح.',
  'capture.ext.options.languageAuto': 'حسب المتصفح',
  'capture.ext.options.private': 'الالتقاط الخاص',
  'capture.ext.options.privateBody': 'المقتطفات من النوافذ الخاصة تُعلَّم خاصة ولا تُشارك أبدًا.',

  // The two context menu items the service worker creates.
  'capture.ext.menu.reader': 'احفظ إلى القارئ',
  'capture.ext.menu.inbox': 'احفظ إلى الوارد',
  'capture.ext.menu.flashcard': 'أنشئ بطاقة',
}
