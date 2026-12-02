/**
 * Message keys owned by the device discovery and pairing lane (spec 26). Add this lane's keys here, in both
 * locales, and nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'devices.title': 'Paired devices',
  'devices.subtitle':
    'Other installs you trusted for sync. A paired device can sync with this one. It has no owner access.',
  'devices.list.title': 'Devices on this account',
  'devices.empty.title': 'No paired devices yet',
  'devices.empty.body':
    'When you pair another install, it shows here with the key you confirmed. Pairing needs both devices open and a short code.',
  'devices.error.title': 'Could not load paired devices',
  'devices.error.body': 'Check this device and try again. Nothing was changed.',
  'devices.row.platform': 'Platform',
  'devices.row.version': 'App version',
  'devices.row.pairedAt': 'Paired',
  'devices.row.lastSeen': 'Last seen',
  'devices.row.neverSeen': 'Not seen yet',
  'devices.row.fingerprint': 'Key fingerprint',
  'devices.revoke': 'Remove device',
  'devices.revoke.confirm': 'Remove this device? It stops syncing until you pair it again.',
  'devices.revoke.failed': 'Could not remove the device.',
  'devices.revoke.yes': 'Remove',
  'devices.platform.web': 'Web',
  'devices.platform.windows': 'Windows',
  'devices.platform.android': 'Android',
  'devices.platform.macos': 'macOS',
  'devices.platform.linux': 'Linux',
  'devices.platform.ios': 'iOS',
  'devices.trust.note':
    'Pairing trusts a device for sync only. It never signs anyone in or grants admin rights.',
  'devices.pair.title': 'Pair another device',
  'devices.pair.mediator': 'Pairing server address',
  'devices.pair.mediator.hint':
    'A server both devices can reach. It only passes the short code and the key fingerprints.',
  'devices.pair.start': 'Show a code',
  'devices.pair.enter.label': 'Code from the other device',
  'devices.pair.enter': 'Pair with code',
  'devices.pair.waiting': 'Enter this code on the other device. It expires in a few minutes.',
  'devices.pair.cancel': 'Cancel',
  'devices.pair.compare.intro': 'Check the key fingerprint with',
  'devices.pair.compare.theirs': 'Fingerprint of the other device',
  'devices.pair.compare.yours': 'Fingerprint of this device',
  'devices.pair.compare.instruction':
    'The other device must show this device fingerprint as its own, and the reverse. Confirm only if both match.',
  'devices.pair.match': 'They match',
  'devices.pair.nomatch': 'They do not match',
  'devices.pair.confirmed': 'Confirmed here. Waiting for the other device to confirm.',
  'devices.pair.done': 'Paired with',
  'devices.pair.again': 'Pair another device',
  'devices.pair.error.noKey':
    'This device has no device key yet. Turn on the device key in your online identity settings, then try again.',
  'devices.pair.error.unreachable':
    'Could not reach the pairing server. Check the address and your connection.',
  'devices.pair.error.code': 'That code was not found or has expired.',
  'devices.pair.error.limited': 'Too many attempts. Wait a few minutes and try again.',
  'devices.pair.error.expired': 'This pairing expired or was cancelled. Start again.',
  'devices.pair.error.mismatch':
    'The fingerprint did not match what the other device announced. Nothing was paired.',
  'devices.pair.error.generic': 'Pairing failed. Nothing was paired.',
  // Local sync and discovery settings (spec 26, LSYN-021 to LSYN-028). Labels
  // are plain statements of what the switch does, and every one names the safe
  // default in its description.
  'settings.discovery.enabled.label': 'Scan for nearby devices',
  'settings.discovery.enabled.description':
    'Look for other installs of this app on your network. Off stops scanning; pull to refresh in Nearby still runs one scan.',
  'settings.discovery.advertise.label': 'Let other devices find this one',
  'settings.discovery.advertise.description':
    'Broadcast this device so nearby installs can ask to pair. Off by default, and pairing is still needed before anything syncs.',
  'settings.discovery.instanceName.label': 'Name other devices see',
  'settings.discovery.instanceName.description':
    'Up to 30 characters. This is what another device shows when it finds this one, never the model or a serial number.',
  'settings.discovery.backgroundScan.label': 'Keep scanning in the background',
  'settings.discovery.backgroundScan.description':
    'Scan for 15 seconds every 2 minutes while Nearby is closed. Off keeps scanning only while the sheet is open.',
  'settings.discovery.advertiseScreenOff.label': 'Stay discoverable with the screen off',
  'settings.discovery.advertiseScreenOff.description':
    'Keep broadcasting while the screen is off. Off saves battery, and other devices will not see this one until the screen comes back on.',
  'settings.discovery.stealth.label': 'Stealth mode',
  'settings.discovery.stealth.description':
    'Stop broadcasting and trim what this device says to the minimum, for shared or untrusted networks. Scanning keeps working.',
  'settings.discovery.stealth.audienceNote':
    'This device only. A paired device keeps syncing when you start a sync.',
  'settings.sync.sessionBudget.label': 'Data per sync',
  'settings.sync.sessionBudget.description':
    'The most this device sends and receives in one sync session, from 100 MB to 50 GB. A running session keeps the limit it started with.',
  'settings.sync.attachmentsOnDemand.label': 'Download attachments only when opened',
  'settings.sync.attachmentsOnDemand.description':
    'Sync notes and details first, then fetch files when you open them. Turning this off downloads every attachment from a trusted device.',
  'settings.section.discoverySync': 'Nearby devices and local sync',
  'settings.discoverySync.deviceNote':
    "These are device settings. They describe this device's radio, battery and network, so they never travel to your other devices.",
  'settings.discovery.effective.scanning': 'Scanning for nearby devices now.',
  'settings.discovery.effective.notScanning': 'Not scanning. Nothing is looking for other devices.',
  'settings.discovery.effective.discoverable': 'Other devices on this network can find this one.',
  'settings.discovery.effective.hidden': 'Hidden: no other device can find this one right now.',
  'settings.discovery.effective.stealthNote':
    'Stealth mode is on, so advertising stays off until you turn stealth off.',
  'settings.discovery.advertise.blockedByStealth': 'Off while stealth mode is on.',
  'settings.discovery.backgroundScan.blockedByDiscovery': 'Only matters while scanning is on.',
  'settings.discovery.backgroundScan.blockedByBattery':
    'Paused while the device is saving battery.',
  'settings.discovery.advertiseScreenOff.blockedByAdvertise':
    'Turn on "Let other devices find this one" first.',
  'settings.discovery.advertiseScreenOff.blockedByBattery':
    'Paused while the device is saving battery.',
  'settings.discovery.instanceName.placeholder': "Leave empty to use this device's own name",
  'settings.discovery.instanceName.tooLong':
    'Too long: {chars} of {max} characters. Shorten it and save again.',
  'settings.discovery.instanceName.tooManyBytes':
    'Too long: {bytes} of {max} bytes once written. Shorten it and save again.',
  'settings.discovery.instanceName.saved': 'Saved. Other devices see this name.',
  'settings.sync.sessionBudget.unit': 'MB per sync',
  'settings.sync.sessionBudget.readoutGb': 'About {gb} GB',
  'settings.sync.sessionBudget.readoutMb': 'About {mb} MB',
  'settings.sync.sessionBudget.bad': 'Enter a whole number of MB, from {min} to {max}.',
  'settings.sync.sessionBudget.notice.belowMinimum':
    'The smallest budget is {min} MB. Saved as that.',
  'settings.sync.sessionBudget.notice.aboveMaximum':
    'The largest budget is {max} MB. Saved as that.',
  'settings.sync.sessionBudget.notice.roundedDown':
    'Rounded down to {value} MB, so one sync never uses more than you typed.',
  'settings.sync.attachmentsOnDemand.note':
    'Notes and details sync either way. The files wait until you open them.',
}

export const ar: Record<string, string> = {
  'devices.title': 'الأجهزة المقترنة',
  'devices.subtitle':
    'نسخ أخرى وثقت بها للمزامنة. الجهاز المقترن يستطيع المزامنة مع هذا الجهاز، لكن ليس له صلاحيات المالك.',
  'devices.list.title': 'الأجهزة على هذا الحساب',
  'devices.empty.title': 'لا توجد أجهزة مقترنة بعد',
  'devices.empty.body':
    'عند اقتران نسخة أخرى تظهر هنا مع المفتاح الذي أكدته. الاقتران يحتاج فتح الجهازين ورمزاً قصيراً.',
  'devices.error.title': 'تعذر تحميل الأجهزة المقترنة',
  'devices.error.body': 'تحقق من هذا الجهاز وحاول مرة أخرى. لم يتغير شيء.',
  'devices.row.platform': 'المنصة',
  'devices.row.version': 'إصدار التطبيق',
  'devices.row.pairedAt': 'تاريخ الاقتران',
  'devices.row.lastSeen': 'آخر ظهور',
  'devices.row.neverSeen': 'لم يظهر بعد',
  'devices.row.fingerprint': 'بصمة المفتاح',
  'devices.revoke': 'إزالة الجهاز',
  'devices.revoke.confirm': 'إزالة هذا الجهاز؟ سيتوقف عن المزامنة حتى تقترن به من جديد.',
  'devices.revoke.failed': 'تعذرت إزالة الجهاز.',
  'devices.revoke.yes': 'إزالة',
  'devices.platform.web': 'الويب',
  'devices.platform.windows': 'ويندوز',
  'devices.platform.android': 'أندرويد',
  'devices.platform.macos': 'macOS',
  'devices.platform.linux': 'لينكس',
  'devices.platform.ios': 'iOS',
  'devices.trust.note':
    'الاقتران يوثق الجهاز للمزامنة فقط. لا يسجل دخول أحد ولا يمنح صلاحيات الإدارة.',
  'devices.pair.title': 'اقتران جهاز آخر',
  'devices.pair.mediator': 'عنوان خادم الاقتران',
  'devices.pair.mediator.hint': 'خادم يصل إليه الجهازان. يمرر الرمز القصير وبصمات المفاتيح فقط.',
  'devices.pair.start': 'إظهار رمز',
  'devices.pair.enter.label': 'الرمز من الجهاز الآخر',
  'devices.pair.enter': 'اقتران بالرمز',
  'devices.pair.waiting': 'أدخل هذا الرمز على الجهاز الآخر. تنتهي صلاحيته خلال دقائق.',
  'devices.pair.cancel': 'إلغاء',
  'devices.pair.compare.intro': 'تحقق من بصمة المفتاح مع',
  'devices.pair.compare.theirs': 'بصمة الجهاز الآخر',
  'devices.pair.compare.yours': 'بصمة هذا الجهاز',
  'devices.pair.compare.instruction':
    'يجب أن يعرض الجهاز الآخر بصمة هذا الجهاز كبصمته، والعكس. أكد فقط إذا تطابقت البصمتان.',
  'devices.pair.match': 'متطابقتان',
  'devices.pair.nomatch': 'غير متطابقتين',
  'devices.pair.confirmed': 'تم التأكيد هنا. بانتظار تأكيد الجهاز الآخر.',
  'devices.pair.done': 'تم الاقتران مع',
  'devices.pair.again': 'اقتران جهاز آخر',
  'devices.pair.error.noKey':
    'ليس لهذا الجهاز مفتاح جهاز بعد. فعّل مفتاح الجهاز في إعدادات الهوية على الإنترنت ثم حاول مرة أخرى.',
  'devices.pair.error.unreachable': 'تعذر الوصول إلى خادم الاقتران. تحقق من العنوان ومن اتصالك.',
  'devices.pair.error.code': 'الرمز غير موجود أو انتهت صلاحيته.',
  'devices.pair.error.limited': 'محاولات كثيرة. انتظر بضع دقائق ثم حاول مرة أخرى.',
  'devices.pair.error.expired': 'انتهى هذا الاقتران أو أُلغي. ابدأ من جديد.',
  'devices.pair.error.mismatch': 'لم تطابق البصمة ما أعلنه الجهاز الآخر. لم يتم أي اقتران.',
  'devices.pair.error.generic': 'فشل الاقتران. لم يتم أي اقتران.',
  // إعدادات المزامنة المحلية والاكتشاف (المواصفة 26، LSYN-021 إلى LSYN-028).
  'settings.discovery.enabled.label': 'البحث عن أجهزة قريبة',
  'settings.discovery.enabled.description':
    'يبحث عن نسخ أخرى من التطبيق على شبكتك. الإيقاف يوقف البحث، لكن السحب للتحديث في «قريب» ينفذ بحثاً واحداً.',
  'settings.discovery.advertise.label': 'السماح للأجهزة الأخرى بإيجاد هذا الجهاز',
  'settings.discovery.advertise.description':
    'يبث هذا الجهاز ليطلب منه المجاورون الاقتران. معطل افتراضياً، والاقتران مطلوب قبل أي مزامنة.',
  'settings.discovery.instanceName.label': 'الاسم الذي تراه الأجهزة الأخرى',
  'settings.discovery.instanceName.description':
    'حتى 30 حرفاً. هذا ما يعرضه جهاز آخر عندما يجد هذا الجهاز، وليس الطراز أو الرقم التسلسلي.',
  'settings.discovery.backgroundScan.label': 'متابعة البحث في الخلفية',
  'settings.discovery.backgroundScan.description':
    'يبحث 15 ثانية كل دقيقتين أثناء إغلاق نافذة «قريب». الإيقاف يجعل البحث فقط أثناء فتح النافذة.',
  'settings.discovery.advertiseScreenOff.label': 'البقاء قابلاً للاكتشاف والشاشة مطفأة',
  'settings.discovery.advertiseScreenOff.description':
    'يواصل البث والشاشة مطفأة. الإيقاف يوفر البطارية، ولن ترى الأجهزة الأخرى هذا الجهاز حتى تعود الشاشة.',
  'settings.discovery.stealth.label': 'وضع التخفي',
  'settings.discovery.stealth.description':
    'يوقف البث ويقلل ما يقوله هذا الجهاز إلى الحد الأدنى، للشبكات المشتركة أو غير الموثوقة. البحث يظل يعمل.',
  'settings.discovery.stealth.audienceNote':
    'هذا الجهاز فقط. الجهاز المقترن يظل يتزامن عندما تبدأ المزامنة.',
  'settings.sync.sessionBudget.label': 'البيانات لكل مزامنة',
  'settings.sync.sessionBudget.description':
    'أقصى ما يرسله ويستقبله هذا الجهاز في جلسة مزامنة واحدة، من 100 ميجابايت إلى 50 جيجابايت. الجلسة الجارية تحتفظ بحدها الأول.',
  'settings.sync.attachmentsOnDemand.label': 'تنزيل المرفقات عند فتحها فقط',
  'settings.sync.attachmentsOnDemand.description':
    'يزامن الملاحظات والتفاصيل أولاً ثم ينزل الملفات عند فتحها. إيقاف هذا ينزل كل المرفقات من جهاز موثوق.',
  'settings.section.discoverySync': 'الأجهزة القريبة والمزامنة المحلية',
  'settings.discoverySync.deviceNote':
    'هذه إعدادات الجهاز. تصف راديو هذا الجهاز وبطاريته وشبكته، فلا تنتقل إلى أجهزتك الأخرى.',
  'settings.discovery.effective.scanning': 'يبحث الآن عن أجهزة قريبة.',
  'settings.discovery.effective.notScanning': 'لا يبحث الآن. لا شيء يبحث عن أجهزة أخرى.',
  'settings.discovery.effective.discoverable':
    'الأجهزة الأخرى على هذه الشبكة تستطيع إيجاد هذا الجهاز.',
  'settings.discovery.effective.hidden': 'مخفي: لا يستطيع أي جهاز آخر إيجاده الآن.',
  'settings.discovery.effective.stealthNote':
    'وضع التخفي مفعّل، فيبقى الإعلان متوقفاً حتى توقف التخفي.',
  'settings.discovery.advertise.blockedByStealth': 'متوقف ما دام وضع التخفي مفعّلاً.',
  'settings.discovery.backgroundScan.blockedByDiscovery': 'يهم فقط عندما يكون البحث مفعّلاً.',
  'settings.discovery.backgroundScan.blockedByBattery': 'متوقف مؤقتاً أثناء توفير البطارية.',
  'settings.discovery.advertiseScreenOff.blockedByAdvertise':
    'شغّل "السماح للأجهزة الأخرى بإيجاد هذا الجهاز" أولاً.',
  'settings.discovery.advertiseScreenOff.blockedByBattery': 'متوقف مؤقتاً أثناء توفير البطارية.',
  'settings.discovery.instanceName.placeholder': 'اتركه فارغاً لاستخدام اسم هذا الجهاز',
  'settings.discovery.instanceName.tooLong':
    'طويل جداً: {chars} من {max} حرفاً. اختصره واحفظ مرة أخرى.',
  'settings.discovery.instanceName.tooManyBytes':
    'طويل جداً: {bytes} من {max} بايت عند الكتابة. اختصره واحفظ مرة أخرى.',
  'settings.discovery.instanceName.saved': 'تم الحفظ. الأجهزة الأخرى ترى هذا الاسم.',
  'settings.sync.sessionBudget.unit': 'ميجابايت لكل مزامنة',
  'settings.sync.sessionBudget.readoutGb': 'نحو {gb} جيجابايت',
  'settings.sync.sessionBudget.readoutMb': 'نحو {mb} ميجابايت',
  'settings.sync.sessionBudget.bad': 'أدخل عدداً صحيحاً من الميجابايت، من {min} إلى {max}.',
  'settings.sync.sessionBudget.notice.belowMinimum': 'أصغر ميزانية هي {min} ميجابايت. حُفظت بهذا.',
  'settings.sync.sessionBudget.notice.aboveMaximum': 'أكبر ميزانية هي {max} ميجابايت. حُفظت بهذا.',
  'settings.sync.sessionBudget.notice.roundedDown':
    'قُرّبت نزولاً إلى {value} ميجابايت، فلا تتجاوز المزامنة ما كتبته.',
  'settings.sync.attachmentsOnDemand.note':
    'الملاحظات والتفاصيل تُزامن في الحالتين. الملفات تنتظر حتى تفتحها.',
}
