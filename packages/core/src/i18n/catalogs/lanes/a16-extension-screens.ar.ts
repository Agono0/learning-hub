/**
 * Arabic side of a16-extension-screens. Same keys as the English file, one line each
 * (tests/i18n-lanes.test.ts). The product name stays in Latin letters, as it does on the blocked
 * page today; everything a person reads is Arabic.
 */
export const ar: Record<string, string> = {
  // The blocked page.
  'capture.ext.blocked.title': 'قفل التركيز',
  'capture.ext.blocked.badge': 'قفل التركيز يعمل',
  'capture.ext.blocked.siteTitle': 'هذا الموقع متوقف خلال جلسة تركيزك',
  'capture.ext.blocked.siteTimed':
    'قفل التركيز يستمر حتى {time}. يمكنك العودة إلى Learning HUB أو إلى موقع سمحت به.',
  'capture.ext.blocked.siteOpen':
    'قفل التركيز يعمل الآن. يمكنك العودة إلى Learning HUB أو إلى موقع سمحت به.',
  'capture.ext.blocked.settingsTitle': 'إعدادات المتصفح مغلقة الآن',
  'capture.ext.blocked.settingsTimed':
    'تبقى الإضافات وإعدادات المتصفح مغلقة حتى {time} ليظل القفل يعمل. وتُفتح مباشرة بعد ذلك.',
  'capture.ext.blocked.settingsOpen':
    'تبقى الإضافات وإعدادات المتصفح مغلقة ما دام قفل التركيز يعمل.',
  'capture.ext.blocked.button': 'العودة إلى Learning HUB',
  'capture.ext.blocked.footnote': 'خذ نفسًا عميقًا. يمكنك المتابعة عندما ينتهي القفل.',

  // The popup.
  'capture.ext.popup.title': 'Learning HUB للتركيز',
  'capture.ext.popup.status': 'الحالة',
  'capture.ext.popup.statusActive': 'قفل مفعّل',
  'capture.ext.popup.statusIdle': 'غير مفعّل',
  'capture.ext.popup.friction': 'تسجيل التشتت',
  'capture.ext.popup.frictionActive': 'مفعّل',
  'capture.ext.popup.frictionOff': 'متوقف',
  'capture.ext.popup.endsAt': 'ينتهي في',
  'capture.ext.popup.tokenLabel': 'رمز الاقتران (من إعدادات التطبيق)',
  'capture.ext.popup.tokenPlaceholder': 'الصق الرمز هنا…',
  'capture.ext.popup.portLabel': 'منفذ الاتصال المحلي',
  'capture.ext.popup.originLabel': 'عنوان التطبيق (بديل الويب)',
  'capture.ext.popup.originPlaceholder': 'http://localhost:3000',
  'capture.ext.popup.save': 'حفظ الاقتران',
  'capture.ext.popup.disconnect': 'فصل الاقتران',
  'capture.ext.popup.checking': 'حُفظ. جارٍ فحص الاتصال…',
  'capture.ext.popup.sendThem': 'أرسلها',
  'capture.ext.popup.staleOne':
    'مقتطف محفوظ واحد أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظر. أرسله؟',
  'capture.ext.popup.staleMany':
    '{count, plural, zero {لا مقتطفات محفوظة أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}. أرسلها؟} one {مقتطف محفوظ واحد أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظر. أرسله؟} two {مقتطفان محفوظان أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظران. أرسلهما؟} few {# مقتطفات محفوظة أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وتنتظر. أرسلها؟} many {# مقتطفًا محفوظًا أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظر. أرسله؟} other {# مقتطف محفوظ أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظر. أرسله؟}}',
  'capture.ext.popup.staleQueued': 'ستُرسل في المزامنة القادمة.',
  'capture.ext.popup.disconnected': 'تم الفصل. أُزيل رمز الاقتران من هذا المتصفح.',
  'capture.ext.popup.notSaved': 'لم يُحفظ.',
  'capture.ext.popup.notSavedFix': 'لم يُحفظ. أصلح الحقل المعلَّم أدناه.',
  'capture.ext.popup.portRange': 'يجب أن يكون المنفذ عددًا صحيحًا من {min} إلى {max}.',
  'capture.ext.popup.portReplaced': 'المنفذ {typed} غير صالح؛ نستخدم {used}.',
  'capture.ext.popup.badOrigin':
    'لم يُحفظ. أدخل عنوانًا كاملًا مثل https://app.example.com. يعمل http المجرّد مع localhost فقط.',
  'capture.ext.popup.unverified':
    'حُفظ، لكن التطبيق أجاب دون إثبات أنه Learning HUB. حدّث التطبيق؛ وإن كان محدّثًا فقد يستخدم برنامج آخر المنفذ. حتى ذلك الحين تُزامن القفل عبر تطبيق الويب الموثّق أو آخر قفل معروف.',

  // The first run block, the Save page access ask and the capability table.
  'capture.ext.firstRunTitle': 'ما يعمل بدون صلاحية الوصول إلى المواقع',
  'capture.ext.firstRunBlocking':
    'الحجب يحتاج صلاحية الوصول إلى كل المواقع. وهي الميزة الوحيدة التي تحتاجها.',
  'capture.ext.dismiss': 'فهمت',
  'capture.ext.savePage': 'احفظ الصفحة',
  'capture.ext.saved': 'حُفظت في Learning HUB.',
  'capture.ext.savedPrivate': 'حُفظت من نافذة خاصة. تبقى على هذا الجهاز.',
  'capture.ext.notSaved': 'لم تُحفظ. لم يستجب Learning HUB، أو لا يمكن حفظ هذه الصفحة.',
  'capture.ext.allow': 'اسمح لهذا الموقع',
  'capture.ext.saveWithout': 'احفظ دون تذكّر الموقع',
  'capture.ext.askingFor': 'الموقع: {origin}',
  'capture.ext.suppressed':
    'رفضت مرتين. لن نسأل مرة أخرى حتى {date}. يمكنك تغيير هذا من الإعدادات.',
  'capture.ext.openSettings': 'افتح الإعدادات',
  'capture.ext.capabilities': 'ما تستطيع الإضافة فعله الآن',
  'capture.ext.state.on': 'مفعّل',
  'capture.ext.state.off': 'متوقف',
  'capture.ext.feature.capture': 'الالتقاط',
  'capture.ext.feature.blocking': 'الحجب',
  'capture.ext.feature.pairing': 'الاقتران',

  // The options page.
  'capture.ext.options.title': 'إعدادات إضافة Learning HUB',
  'capture.ext.options.access': 'صلاحية المواقع',
  'capture.ext.options.mode.active-tab':
    'التبويب النشط فقط: كل حفظ يسأل مرة واحدة ولا يُتذكر الموقع.',
  'capture.ext.options.mode.allow-list':
    'قائمة السماح: تُحفظ المواقع التي تسمح بها، واحدًا تلو الآخر.',
  'capture.ext.options.mode.all-sites':
    'كل المواقع: يقرأ عنوان كل صفحة وعنوانها. لا يلزم إلا للحجب.',
  'capture.ext.options.confirm': 'اسمح لكل المواقع',
  'capture.ext.options.cancel': 'إلغاء',
  'capture.ext.options.allSitesRefused':
    'لم يمنح المتصفح صلاحية الوصول إلى كل المواقع. لم يتغيّر شيء.',
  'capture.ext.options.sites': 'المواقع المسموح بها',
  'capture.ext.options.noSites': 'لا مواقع مسموح بها بعد. احفظ صفحة واسمح بموقعها لإضافته هنا.',
  'capture.ext.options.clips':
    '{count, plural, zero {# مقتطفات} one {مقتطف واحد} two {مقتطفان} few {# مقتطفات} many {# مقتطفًا} other {# مقتطف}}',
  'capture.ext.options.clipsOne': 'مقتطف واحد',
  'capture.ext.options.lastClip': 'آخر مقتطف {date}',
  'capture.ext.options.noClip': 'لا مقتطفات بعد',
  'capture.ext.options.remove': 'إزالة',
  'capture.ext.options.removeAll': 'إزالة الكل',
  'capture.ext.options.removeAllNote':
    'إزالة الكل تحفظ عنوان التطبيق. العناصر المحفوظة لا تُحذف أبدًا.',
  'capture.ext.options.removedAll':
    '{count, plural, zero {لم يُزل أي موقع.} one {أُزيل موقع واحد.} two {أُزيل موقعان.} few {أُزيلت # مواقع.} many {أُزيل # موقعًا.} other {أُزيل # موقع.}}',
  'capture.ext.options.shortcut': 'اختصار لوحة المفاتيح لحفظ الصفحة',
  'capture.ext.options.shortcutNew': 'اختصار جديد',
  'capture.ext.options.shortcutCheck': 'تحقق من الاختصار',
  'capture.ext.options.shortcutFree': 'متاح. اضبطه من صفحة اختصارات المتصفح.',
  'capture.ext.options.shortcutConflict': '{key} مستخدم بالفعل في أمر آخر.',
  'capture.ext.options.shortcutOpen': 'افتح اختصارات المتصفح',
  'capture.ext.options.version': 'الإصدار',
  'capture.ext.options.versionCurrent': 'المثبّت {installed}. محدّث حتى {date}.',
  'capture.ext.options.versionUpdate': 'المثبّت {installed}. الإصدار {latest} متاح.',
  'capture.ext.options.versionUnchecked': 'المثبّت {installed}. لم يُفحص بعد.',
  'capture.ext.options.versionCheck': 'تحقق من التحديثات',
  'capture.ext.options.versionFailed': 'تعذّر تشغيل فحص التحديث. حاول لاحقًا.',
  'capture.ext.options.private': 'النوافذ الخاصة',
  'capture.ext.options.privateBody':
    'الوصول إلى النوافذ الخاصة متوقف حتى تشغّله من إعدادات إضافة المتصفح. المقتطف من نافذة خاصة يُوسم، ولا ينضم أبدًا إلى قائمة المواقع، ويبقى على هذا الجهاز، ويُستبعد من التصدير إلا إذا طلبت ذلك. إيقافه لا يحذف شيئًا محفوظًا.',
  'capture.ext.options.language': 'اللغة',
  'capture.ext.options.languageBody': 'تحدد لغة هذه الصفحة والنافذة المنبثقة وصفحة الحجب.',
  'capture.ext.options.languageAuto': 'لغة المتصفح',

  // The two context menu items.
  'capture.ext.menu.reader': 'حفظ في قارئ Learning HUB',
  'capture.ext.menu.inbox': 'قصّ إلى صندوق Learning HUB',
  'capture.ext.menu.flashcard': 'أنشئ بطاقة مراجعة من "%s"',
}
