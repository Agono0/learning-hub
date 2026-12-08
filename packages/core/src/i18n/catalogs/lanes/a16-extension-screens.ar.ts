/**
 * Arabic side of a16-extension-screens. Same keys as the English file, one line each
 * (tests/i18n-lanes.test.ts). The product name stays in Latin letters, as it does on the blocked
 * page today; everything a person reads is Arabic.
 */
export const ar: Record<string, string> = {
  // The blocked page.

  // The popup.
  'capture.ext.popup.staleMany':
    '{count, plural, zero {لا مقتطفات محفوظة أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}. أرسلها؟} one {مقتطف محفوظ واحد أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظر. أرسله؟} two {مقتطفان محفوظان أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظران. أرسلهما؟} few {# مقتطفات محفوظة أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وتنتظر. أرسلها؟} many {# مقتطفًا محفوظًا أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظر. أرسله؟} other {# مقتطف محفوظ أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظر. أرسله؟}}',


  // The first run block, the Save page access ask and the capability table.

  // The options page.
  'capture.ext.options.clips':
    '{count, plural, zero {# مقتطفات} one {مقتطف واحد} two {مقتطفان} few {# مقتطفات} many {# مقتطفًا} other {# مقتطف}}',
  'capture.ext.options.remove': 'إزالة',
  'capture.ext.options.removedAll':
    '{count, plural, zero {لم يُزل أي موقع.} one {أُزيل موقع واحد.} two {أُزيل موقعان.} few {أُزيلت # مواقع.} many {أُزيل # موقعًا.} other {أُزيل # موقع.}}',

  // The two context menu items.

  // The keys the extension's screens asked for and no lane carried (#6910): the popup, the
  // first run and capability blocks, the save card, the options page, the blocked page and the
  // three context menu items.
  // Proposed Arabic for the #6910 keys: a proposal awaiting the copy lane's acceptance, not
  // accepted copy.
  'capture.ext.allow': 'اسمح',
  'capture.ext.askingFor': 'الموقع: {origin}',
  'capture.ext.blocked.badge': 'محجوب',
  'capture.ext.blocked.button': 'افتح Learning Hub',
  'capture.ext.blocked.footnote': 'الإضافة متوقفة لهذا الموقع.',
  'capture.ext.blocked.settingsOpen': 'تبقى الإعدادات مغلقة في هذه الجلسة.',
  'capture.ext.blocked.settingsTimed': 'تبقى الإعدادات مغلقة حتى {time}.',
  'capture.ext.blocked.settingsTitle': 'إعدادات المتصفح مغلقة الآن',
  'capture.ext.blocked.siteOpen': 'يبقى هذا الموقع متوقفًا في هذه الجلسة.',
  'capture.ext.blocked.siteTimed': 'يبقى هذا الموقع متوقفًا حتى {time}.',
  'capture.ext.blocked.siteTitle': 'هذا الموقع متوقف',
  'capture.ext.capabilities': 'ما تستطيع الإضافة فعله',
  'capture.ext.dismiss': 'ليس الآن',
  'capture.ext.feature.blocking': 'الحجب',
  'capture.ext.feature.capture': 'الالتقاط',
  'capture.ext.feature.pairing': 'الاقتران',
  'capture.ext.firstRunBlocking': 'يجب السماح بأمرين قبل التقاط أي صفحة.',
  'capture.ext.firstRunTitle': 'قبل أول التقاط',
  'capture.ext.menu.flashcard': 'أنشئ بطاقة',
  'capture.ext.menu.inbox': 'أرسل إلى الوارد',
  'capture.ext.menu.reader': 'افتح في القارئ',
  'capture.ext.notSaved': 'لم يُحفظ',
  'capture.ext.openSettings': 'افتح الإعدادات',
  'capture.ext.options.access': 'أين تعمل الإضافة',
  'capture.ext.options.allSitesRefused': 'لم يسمح المتصفح بكل المواقع، لذا لم يتغيّر شيء.',
  'capture.ext.options.cancel': 'إلغاء',
  'capture.ext.options.clipsOne': 'مقتطف واحد',
  'capture.ext.options.confirm': 'اسمح بكل المواقع',
  'capture.ext.options.language': 'اللغة',
  'capture.ext.options.languageAuto': 'مثل المتصفح',
  'capture.ext.options.languageBody': 'تقرأ الإضافة هذه اللغة في نافذتها وإعداداتها وصفحة الحجب.',
  'capture.ext.options.lastClip': 'آخر مقتطف {date}',
  'capture.ext.options.mode.active-tab': 'التبويب النشط فقط',
  'capture.ext.options.mode.all-sites': 'كل المواقع',
  'capture.ext.options.mode.allow-list': 'المواقع التي أسمح بها فقط',
  'capture.ext.options.noClip': 'لا مقتطفات بعد',
  'capture.ext.options.noSites': 'لم يُسمح بأي موقع بعد.',
  'capture.ext.options.private': 'الالتقاط الخاص',
  'capture.ext.options.privateBody':
    'تُعلَّم المقتطفات الخاصة كخاصة عند حفظها، فتبقى خارج العروض المشتركة.',
  'capture.ext.options.removeAll': 'أزل كل المواقع',
  'capture.ext.options.removeAllNote': 'هذا يفرّغ قائمة السماح. المقتطفات المحفوظة لا تُحذف.',
  'capture.ext.options.shortcut': 'اختصار لوحة المفاتيح',
  'capture.ext.options.shortcutCheck': 'تحقّق من الاختصار',
  'capture.ext.options.shortcutConflict': 'الاختصار {key} مستخدم بالفعل في إضافة أخرى.',
  'capture.ext.options.shortcutFree': 'الاختصار متاح.',
  'capture.ext.options.shortcutNew': 'اختصار جديد',
  'capture.ext.options.shortcutOpen': 'افتح هذه الصفحة',
  'capture.ext.options.sites': 'المواقع',
  'capture.ext.options.title': 'إعدادات الالتقاط',
  'capture.ext.options.version': 'الإصدار',
  'capture.ext.options.versionCheck': 'تحقّق من التحديثات',
  'capture.ext.options.versionCurrent': 'أنت على الإصدار الحالي، {installed}.',
  'capture.ext.options.versionFailed': 'لم يستجب فحص الإصدار.',
  'capture.ext.options.versionUnchecked': 'الإصدار {installed}، لم يُتحقَّق منه بعد.',
  'capture.ext.options.versionUpdate': 'الإصدار {installed} مثبّت، و{latest} متاح.',
  'capture.ext.popup.badOrigin': 'هذا العنوان لا يبدو أصل التطبيق.',
  'capture.ext.popup.checking': 'جارٍ التحقق…',
  'capture.ext.popup.disconnected': 'غير متصل',
  'capture.ext.popup.frictionActive': 'الاحتكاك مُفعَّل',
  'capture.ext.popup.frictionOff': 'الاحتكاك متوقف',
  'capture.ext.popup.notSaved': 'لم يُحفظ',
  'capture.ext.popup.notSavedFix': 'لم يُحفظ. صحّح الحقل المميّز وحاول مرة أخرى.',
  'capture.ext.popup.portRange': 'يجب أن يكون المنفذ رقمًا بين {min} و{max}.',
  'capture.ext.popup.portReplaced': 'المنفذ {typed} غير صالح لهذا الإصدار، لذا يُستخدم {used}.',
  'capture.ext.popup.staleOne':
    'مقتطف محفوظ واحد أقدم من {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظر. أرسله؟',
  'capture.ext.popup.staleQueued': 'في قائمة الانتظار. يُرسل عندما يستجيب التطبيق.',
  'capture.ext.popup.statusActive': 'قفل التركيز مُفعَّل',
  'capture.ext.popup.statusIdle': 'لا قفل تركيز',
  'capture.ext.popup.title': 'الالتقاط',
  'capture.ext.popup.unverified': 'أجاب التطبيق عبر الاسترجاع المحلي، وهذا المسار غير موثّق.',
  'capture.ext.savePage': 'احفظ هذه الصفحة',
  'capture.ext.saveWithout': 'احفظ دون وصول',
  'capture.ext.saved': 'تم الحفظ',
  'capture.ext.savedPrivate': 'تم الحفظ بشكل خاص',
  'capture.ext.state.off': 'غير مُتاح',
  'capture.ext.state.on': 'مُتاح',
  'capture.ext.suppressed': 'الإذن متوقف حتى {date}.',
  'capture.ext.popup.disconnect': 'افصل',
  'capture.ext.popup.endsAt': 'ينتهي في',
  'capture.ext.popup.friction': 'الاحتكاك',
  'capture.ext.popup.originLabel': 'عنوان التطبيق',
  // The example address is a URL a person types, so it reads the same in both languages.
  'capture.ext.popup.originPlaceholder': 'https://app.learning-hub.example',
  'capture.ext.popup.portLabel': 'المنفذ',
  'capture.ext.popup.save': 'احفظ',
  'capture.ext.popup.saveTitle': 'احفظ هذه الصفحة',
  'capture.ext.popup.sendThem': 'أرسلها',
  'capture.ext.popup.status': 'الحالة',
  'capture.ext.popup.tokenLabel': 'رمز الاقتران',
  'capture.ext.popup.tokenPlaceholder': 'ألصق رمز الاقتران',
}
