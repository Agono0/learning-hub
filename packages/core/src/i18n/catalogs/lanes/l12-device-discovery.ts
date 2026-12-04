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
  'devices.discovery.title': 'Nearby devices',
  'devices.discovery.note':
    'Discovery looks on this network only. A device that shows up here is a candidate: it is not paired, and it cannot sync until you pair it.',
  'devices.discovery.toggle.label': 'Discovery',
  'devices.discovery.toggle.description':
    'Scan this network and let nearby installs see this device.',
  'devices.discovery.status.idle': 'Discovery is off.',
  'devices.discovery.status.scanning': 'Scanning this network.',
  'devices.discovery.status.found': 'Found a device on this network.',
  'devices.discovery.status.empty':
    'No device answered. Check that the other device has discovery on.',
  'devices.discovery.status.error':
    'Discovery could not start on this connection. It needs Wi-Fi or Ethernet.',
  'devices.discovery.status.denied': 'This device has not allowed local network access.',
  'devices.discovery.peers.title': 'Seen on this network',
  'devices.discovery.peers.empty.title': 'No devices seen yet',
  'devices.discovery.peers.empty.body': 'Turn discovery on to look for nearby installs.',
  'devices.discovery.peers.empty.scanning': 'Scanning. A device can take a few seconds to answer.',
  'devices.discovery.peers.empty.unanswered':
    'No device answered. This build can look for other devices, but it cannot answer a question yet, so the others cannot find it.',
  'devices.discovery.peer.address': 'Address',
  'devices.discovery.peer.unresolved': 'Not resolved yet',
  'devices.discovery.peer.lastSeen': 'Last seen',
  'devices.discovery.peer.ambiguous': 'Two devices claim this name',
  'devices.discovery.session.title': 'Local session',
  'devices.discovery.session.body':
    'While a session is open, paired devices on this network can sync with this one. It ends when you stop it or close the app.',
  'devices.discovery.session.start': 'Start a local session',
  'devices.discovery.session.stop': 'Stop session',
  'devices.discovery.session.address': 'Session address',
  'devices.discovery.session.failed': 'Could not start a local session. Nothing was left open.',
  'devices.discovery.unavailable':
    'Local discovery needs the desktop app on this device. The web version has no network bridge to scan with.',
  'settings.section.discoverySync': 'Nearby devices and local sync',
  'settings.discovery.effective.scanning': 'Scanning for nearby devices now.',
  'settings.discovery.effective.notScanning': 'Not scanning for nearby devices.',
  'settings.discovery.effective.discoverable':
    'Discoverable: other devices on this network can find this one.',
  'settings.discovery.effective.hidden': 'Hidden: no other device can find this one right now.',
  'settings.discovery.effective.stealthNote':
    'Stealth mode is on, so advertising stays off until you turn stealth off.',
  'settings.discovery.enabled.label': 'Discovery',
  'settings.discovery.enabled.description':
    'Look for nearby devices on this network, and let them see this one.',
  'settings.discovery.advertise.label': 'Let nearby devices find this one',
  'settings.discovery.advertise.description':
    'Advertise this device on the local network. Off until you turn it on.',
  'settings.discovery.advertise.blockedByStealth': 'Stealth mode keeps advertising off.',
  'settings.discovery.instanceName.label': 'Device name on this network',
  'settings.discovery.instanceName.description':
    'The name other devices show for this one. Up to {max} characters, and the same limit in every script.',
  'settings.discovery.instanceName.placeholder': 'Use this device label',
  'settings.discovery.instanceName.saved': 'Saved.',
  'settings.discovery.instanceName.tooLong':
    'Too long: {chars} characters, and the limit is {max}.',
  'settings.discovery.instanceName.tooManyBytes':
    'Too long in this script: {bytes} bytes, and the limit is {max}.',
  'settings.discovery.backgroundScan.label': 'Scan in the background',
  'settings.discovery.backgroundScan.description':
    'Keep looking for nearby devices on a low-duty cycle while the app runs.',
  'settings.discovery.backgroundScan.blockedByBattery':
    'Battery saver turns background scanning off.',
  'settings.discovery.backgroundScan.blockedByDiscovery': 'Turn discovery on first.',
  'settings.discovery.advertiseScreenOff.label': 'Stay findable with the screen off',
  'settings.discovery.advertiseScreenOff.description': 'Keep advertising while the screen is off.',
  'settings.discovery.advertiseScreenOff.blockedByBattery':
    'Battery saver stops advertising with the screen off.',
  'settings.discovery.advertiseScreenOff.blockedByAdvertise': 'Turn advertising on first.',
  'settings.discovery.stealth.label': 'Stealth mode',
  'settings.discovery.stealth.description':
    'Hide this device from nearby discovery without erasing the switches above.',
  'settings.discovery.stealth.audienceNote':
    'Stealth hides this device from discovery. It does not stop a session you already started.',
  'settings.sync.sessionBudget.label': 'Session budget',
  'settings.sync.sessionBudget.description': 'The most data one sync session may move.',
  'settings.sync.sessionBudget.readoutGb': 'About {gb} GB',
  'settings.sync.sessionBudget.readoutMb': 'About {mb} MB',
  'settings.sync.sessionBudget.unit': 'MB',
  'settings.sync.sessionBudget.bad': 'Enter a number between {min} and {max} MB.',
  'settings.sync.sessionBudget.notice.belowMinimum': 'Raised to the minimum of {min} MB.',
  'settings.sync.sessionBudget.notice.aboveMaximum': 'Lowered to the maximum of {max} MB.',
  'settings.sync.sessionBudget.notice.roundedDown': 'Rounded down to {value} MB.',
  'settings.sync.attachmentsOnDemand.label': 'Attachments on demand',
  'settings.sync.attachmentsOnDemand.description':
    'Fetch file contents when they are opened instead of during the session.',
  'settings.sync.attachmentsOnDemand.note':
    'On demand keeps a session small. Turning it off moves every file the session can carry.',
  'settings.discoverySync.deviceNote':
    'These are device settings: they describe this device and never travel in a sync payload.',
  'sync.progress.label': 'Syncing',
  'sync.progress.working': 'Working. The total is not known yet.',
  'sync.progress.percent': 'Syncing, {percent} percent done',
  'sync.progress.stalled': 'No data has moved for a while. You can wait or cancel and try again.',
  'sync.outcome.done.title': 'Sync finished',
  'sync.outcome.done.counts':
    'Added {inserted}, changed {updated}, removed {tombstoned}, cards to review {cardsToReplay}.',
  'sync.outcome.failed.title': 'Sync did not finish',
  'sync.outcome.stage.connect': 'Could not reach the other device.',
  'sync.outcome.stage.authenticate': 'The other device did not accept this pairing.',
  'sync.outcome.stage.transfer': 'The transfer stopped part way.',
  'sync.outcome.stage.merge': 'The changes could not be combined. Nothing was applied.',
  'sync.outcome.retry.manual': 'Try again when both devices are open.',
  'diagnostics.export.title': 'Diagnostics file',
  'diagnostics.export.preview':
    'Preview of the file. Nothing is sent anywhere. You choose whether to share it.',
  'diagnostics.export.excluded': 'Some settings were left out because they look like secrets.',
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
  'devices.discovery.title': 'الأجهزة القريبة',
  'devices.discovery.note':
    'البحث يعمل على هذه الشبكة فقط. الجهاز الذي يظهر هنا مرشح: ليس مقترناً ولا يستطيع المزامنة حتى تقترن به.',
  'devices.discovery.toggle.label': 'البحث عن الأجهزة',
  'devices.discovery.toggle.description': 'افحص هذه الشبكة واسمح للنسخ القريبة برؤية هذا الجهاز.',
  'devices.discovery.status.idle': 'البحث عن الأجهزة متوقف.',
  'devices.discovery.status.scanning': 'جارٍ فحص هذه الشبكة.',
  'devices.discovery.status.found': 'وُجد جهاز على هذه الشبكة.',
  'devices.discovery.status.empty': 'لم يستجب أي جهاز. تأكد من أن البحث مفعّل على الجهاز الآخر.',
  'devices.discovery.status.error': 'تعذر بدء البحث على هذا الاتصال. يحتاج Wi-Fi أو Ethernet.',
  'devices.discovery.status.denied': 'هذا الجهاز لم يسمح بالوصول إلى الشبكة المحلية.',
  'devices.discovery.peers.title': 'ظهرت على هذه الشبكة',
  'devices.discovery.peers.empty.title': 'لم يظهر أي جهاز بعد',
  'devices.discovery.peers.empty.body': 'فعّل البحث للعثور على النسخ القريبة.',
  'devices.discovery.peers.empty.scanning': 'جارٍ الفحص. قد يحتاج الجهاز بضع ثوانٍ ليجيب.',
  'devices.discovery.peers.empty.unanswered':
    'لم يستجب أي جهاز. هذه النسخة تبحث عن الأجهزة الأخرى لكنها لا تستجيب بعد، لذلك لا يمكنها أن تُوجد.',
  'devices.discovery.peer.address': 'العنوان',
  'devices.discovery.peer.unresolved': 'لم يُحدد بعد',
  'devices.discovery.peer.lastSeen': 'آخر ظهور',
  'devices.discovery.peer.ambiguous': 'جهازان يدّعيان هذا الاسم',
  'devices.discovery.session.title': 'جلسة محلية',
  'devices.discovery.session.body':
    'ما دامت الجلسة مفتوحة تستطيع الأجهزة المقترنة على هذه الشبكة المزامنة مع هذا الجهاز. تنتهي عند إيقافها أو إغلاق التطبيق.',
  'devices.discovery.session.start': 'بدء جلسة محلية',
  'devices.discovery.session.stop': 'إيقاف الجلسة',
  'devices.discovery.session.address': 'عنوان الجلسة',
  'devices.discovery.session.failed': 'تعذر بدء جلسة محلية. لم يبق شيء مفتوحاً.',
  'devices.discovery.unavailable':
    'البحث المحلي يحتاج تطبيق سطح المكتب على هذا الجهاز. نسخة الويب لا تملك جسر شبكة تفحص به.',
  'settings.section.discoverySync': 'الأجهزة القريبة والمزامنة المحلية',
  'settings.discovery.effective.scanning': 'جارٍ البحث عن أجهزة قريبة الآن.',
  'settings.discovery.effective.notScanning': 'البحث عن الأجهزة القريبة متوقف.',
  'settings.discovery.effective.discoverable':
    'ظاهر: تستطيع الأجهزة الأخرى على هذه الشبكة إيجاد هذا الجهاز.',
  'settings.discovery.effective.hidden': 'مخفي: لا يستطيع أي جهاز آخر إيجاد هذا الجهاز الآن.',
  'settings.discovery.effective.stealthNote':
    'وضع التخفي مفعّل، فيبقى الإعلان متوقفاً حتى توقف التخفي.',
  'settings.discovery.enabled.label': 'البحث عن الأجهزة',
  'settings.discovery.enabled.description':
    'ابحث عن أجهزة قريبة على هذه الشبكة واسمح لها برؤية هذا الجهاز.',
  'settings.discovery.advertise.label': 'اسمح للأجهزة القريبة بإيجاد هذا الجهاز',
  'settings.discovery.advertise.description':
    'أعلن عن هذا الجهاز على الشبكة المحلية. متوقف حتى تفعّله.',
  'settings.discovery.advertise.blockedByStealth': 'وضع التخفي يبقي الإعلان متوقفاً.',
  'settings.discovery.instanceName.label': 'اسم الجهاز على هذه الشبكة',
  'settings.discovery.instanceName.description':
    'الاسم الذي تعرضه الأجهزة الأخرى لهذا الجهاز. حتى {max} حرفًا، والحد نفسه في كل كتابة.',
  'settings.discovery.instanceName.placeholder': 'استخدم اسم هذا الجهاز',
  'settings.discovery.instanceName.saved': 'تم الحفظ.',
  'settings.discovery.instanceName.tooLong': 'طويل جداً: {chars} حرفاً والحد {max}.',
  'settings.discovery.instanceName.tooManyBytes':
    'طويل جداً بهذه الكتابة: {bytes} بايت والحد {max}.',
  'settings.discovery.backgroundScan.label': 'البحث في الخلفية',
  'settings.discovery.backgroundScan.description':
    'تابع البحث عن الأجهزة القريبة بمعدل منخفض ما دام التطبيق يعمل.',
  'settings.discovery.backgroundScan.blockedByBattery': 'موفّر البطارية يوقف البحث في الخلفية.',
  'settings.discovery.backgroundScan.blockedByDiscovery': 'فعّل البحث أولاً.',
  'settings.discovery.advertiseScreenOff.label': 'ابق قابلاً للإيجاد والشاشة مطفأة',
  'settings.discovery.advertiseScreenOff.description': 'تابع الإعلان والشاشة مطفأة.',
  'settings.discovery.advertiseScreenOff.blockedByBattery':
    'موفّر البطارية يوقف الإعلان والشاشة مطفأة.',
  'settings.discovery.advertiseScreenOff.blockedByAdvertise': 'فعّل الإعلان أولاً.',
  'settings.discovery.stealth.label': 'وضع التخفي',
  'settings.discovery.stealth.description':
    'أخفِ هذا الجهاز من البحث القريب دون محو المفاتيح أعلاه.',
  'settings.discovery.stealth.audienceNote':
    'التخفي يخفي هذا الجهاز من البحث، ولا يوقف جلسة بدأتها بالفعل.',
  'settings.sync.sessionBudget.label': 'حد الجلسة',
  'settings.sync.sessionBudget.description': 'أقصى حجم بيانات تنقله جلسة مزامنة واحدة.',
  'settings.sync.sessionBudget.readoutGb': 'نحو {gb} غيغابايت',
  'settings.sync.sessionBudget.readoutMb': 'نحو {mb} ميغابايت',
  'settings.sync.sessionBudget.unit': 'ميغابايت',
  'settings.sync.sessionBudget.bad': 'أدخل رقماً بين {min} و{max} ميغابايت.',
  'settings.sync.sessionBudget.notice.belowMinimum': 'رُفع إلى الحد الأدنى {min} ميغابايت.',
  'settings.sync.sessionBudget.notice.aboveMaximum': 'خُفّض إلى الحد الأقصى {max} ميغابايت.',
  'settings.sync.sessionBudget.notice.roundedDown': 'قُرّب إلى {value} ميغابايت.',
  'settings.sync.attachmentsOnDemand.label': 'المرفقات عند الطلب',
  'settings.sync.attachmentsOnDemand.description':
    'اجلب محتوى الملفات عند فتحها بدل نقلها أثناء الجلسة.',
  'settings.sync.attachmentsOnDemand.note':
    'الطلب عند الحاجة يبقي الجلسة صغيرة. إيقافه ينقل كل ملف تستطيع الجلسة حمله.',
  'settings.discoverySync.deviceNote':
    'هذه إعدادات جهاز: تصف هذا الجهاز ولا تنتقل أبداً في حمولة مزامنة.',
  'sync.progress.label': 'جاري المزامنة',
  'sync.progress.working': 'جاري العمل. الحجم الكلي غير معروف بعد.',
  'sync.progress.percent': 'جاري المزامنة، تم {percent} بالمئة',
  'sync.progress.stalled':
    'لم تنتقل بيانات منذ فترة. يمكنك الانتظار أو الإلغاء والمحاولة مرة أخرى.',
  'sync.outcome.done.title': 'انتهت المزامنة',
  'sync.outcome.done.counts':
    'أُضيف {inserted}، وتغيّر {updated}، وأُزيل {tombstoned}، وبطاقات للمراجعة {cardsToReplay}.',
  'sync.outcome.failed.title': 'لم تكتمل المزامنة',
  'sync.outcome.stage.connect': 'تعذّر الوصول إلى الجهاز الآخر.',
  'sync.outcome.stage.authenticate': 'لم يقبل الجهاز الآخر هذا الاقتران.',
  'sync.outcome.stage.transfer': 'توقف النقل في منتصف الطريق.',
  'sync.outcome.stage.merge': 'تعذّر دمج التغييرات. لم يُطبّق شيء.',
  'sync.outcome.retry.manual': 'حاول مرة أخرى عندما يكون الجهازان مفتوحين.',
  'diagnostics.export.title': 'ملف التشخيص',
  'diagnostics.export.preview': 'معاينة الملف. لا يُرسل إلى أي مكان. أنت تختار إن كنت ستشاركه.',
  'diagnostics.export.excluded': 'تم استبعاد بعض الإعدادات لأنها تبدو كأسرار.',
}
