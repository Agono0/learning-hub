/**
 * Message keys owned by lane A16 for extension site access (spec 17.11). Add this lane's keys here,
 * in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 *
 * Three keys this lane uses are owned by the accessibility catalog (17.10) and are deliberately not
 * repeated here: capture.a11y.command.savePage, capture.a11y.result.saved, capture.a11y.error.rejected.
 */
export const en: Record<string, string> = {
  'capture.a11y.permission.storage': 'Keeps your pairing and site list on this device.',
  'capture.a11y.permission.alarms': 'Runs the scheduled checks that keep blocking rules current.',
  'capture.a11y.permission.contextMenus': 'Adds the two capture items to the right click menu.',
  'capture.a11y.permission.tabs':
    'Reads the title and address of the tab you capture, nothing else.',
  'capture.a11y.access.readForClip':
    'Learning HUB reads this page article text and images only when you clip it.',
  'capture.a11y.access.noHistory': 'It does not read your history.',
  'capture.a11y.access.noOtherTabs': 'It does not read other tabs.',
  'capture.a11y.access.noFormFields': 'It does not read form fields.',
  'capture.a11y.access.noPasswords': 'It never sees passwords.',
  'capture.a11y.access.denied':
    'Access was not granted, so this site cannot be clipped yet. You can try again any time.',
  'capture.a11y.access.revoked': 'Access removed for this site.',
  'capture.a11y.access.captureWorks': 'Capture: works now, it uses no page access.',
  'capture.a11y.access.blockingOn': 'Blocking: on, access to all sites is granted.',
  'capture.a11y.access.blockingOff':
    'Blocking is off: grant access to all sites to turn it back on.',
  'capture.a11y.access.pairingWorks': 'Pairing: works with this device only.',
  'capture.a11y.access.firstRun.capture': 'Both capture actions work without any site access.',
  'capture.a11y.access.firstRun.pairing': 'Pairing works with your own device.',
  'capture.a11y.access.privateBadge': 'From a private window. Kept on this device.',
  'capture.a11y.access.privateSyncRefused':
    'This item came from a private window, so it stays on this device.',
  'capture.a11y.access.noShortcut': 'No shortcut set.',
  'capture.a11y.access.shortcut': 'Shortcut: {key}',
  'capture.a11y.access.refusedPage':
    'This page type cannot be saved. Open a normal web page, or paste its address into Learning HUB.',
  'capture.a11y.access.publicPage': 'Saved from the public page.',
  'capture.a11y.access.truncated': 'Truncated: the page was larger than the limit.',
  'capture.a11y.audit.storage': 'Pairing, site list and settings',
  'capture.a11y.audit.alarms': 'Scheduled blocking rule refresh',
  'capture.a11y.audit.contextMenus': 'The two capture menu items',
  'capture.a11y.audit.tabs': 'The tab title and address at clip time',
  'capture.a11y.audit.blocking': 'Focus lock blocking rules',
  'capture.a11y.audit.ownOriginRules': 'Request rules for our own app origin',
  'capture.a11y.audit.localBackend': 'Talking to the local app on loopback',
  'capture.a11y.audit.saveFile': 'Saving a file the user chose',
  'capture.a11y.audit.lostStorage': 'Nothing is remembered between sessions.',
  'capture.a11y.audit.lostAlarms': 'Blocking rules stop refreshing.',
  'capture.a11y.audit.lostContextMenus': 'Capture is reachable only from the popup.',
  'capture.a11y.audit.lostTabs': 'A command cannot read the active tab address.',
  'capture.a11y.audit.lostBlocking': 'Focus lock stops blocking sites.',
  'capture.a11y.audit.lostOwnOrigin': 'The app origin rules need a broader grant.',
  'capture.a11y.audit.lostBackend': 'The extension cannot reach the local app.',
  'capture.a11y.audit.lostSaveFile': 'The save flow cannot write the file.',
}

export const ar: Record<string, string> = {
  'capture.a11y.permission.storage': 'يحفظ الاقتران وقائمة المواقع على هذا الجهاز.',
  'capture.a11y.permission.alarms': 'يشغّل الفحوص المجدولة التي تُبقي قواعد الحجب محدثة.',
  'capture.a11y.permission.contextMenus': 'يضيف عنصري الالتقاط إلى قائمة النقر بالزر الأيمن.',
  'capture.a11y.permission.tabs': 'يقرأ عنوان التبويب الذي تلتقطه وعنوانه فقط.',
  'capture.a11y.access.readForClip':
    'يقرأ Learning HUB نص مقال هذه الصفحة وصورها فقط عندما تلتقطها.',
  'capture.a11y.access.noHistory': 'لا يقرأ سجلك.',
  'capture.a11y.access.noOtherTabs': 'لا يقرأ تبويبات أخرى.',
  'capture.a11y.access.noFormFields': 'لا يقرأ حقول النماذج.',
  'capture.a11y.access.noPasswords': 'لا يرى كلمات المرور أبدًا.',
  'capture.a11y.access.denied':
    'لم يُمنح الوصول، فلا يمكن التقاط هذا الموقع بعد. يمكنك المحاولة في أي وقت.',
  'capture.a11y.access.revoked': 'أُزيل الوصول لهذا الموقع.',
  'capture.a11y.access.captureWorks': 'الالتقاط: يعمل الآن، ولا يستخدم أي وصول للصفحة.',
  'capture.a11y.access.blockingOn': 'الحجب: مفعّل، والوصول إلى كل المواقع ممنوح.',
  'capture.a11y.access.blockingOff': 'الحجب متوقف: امنح الوصول إلى كل المواقع لإعادة تشغيله.',
  'capture.a11y.access.pairingWorks': 'الاقتران: يعمل مع جهازك فقط.',
  'capture.a11y.access.firstRun.capture': 'كلا إجراءي الالتقاط يعمل بلا أي وصول للمواقع.',
  'capture.a11y.access.firstRun.pairing': 'الاقتران يعمل مع جهازك.',
  'capture.a11y.access.privateBadge': 'من نافذة خاصة. محفوظ على هذا الجهاز.',
  'capture.a11y.access.privateSyncRefused': 'جاء هذا العنصر من نافذة خاصة، فيبقى على هذا الجهاز.',
  'capture.a11y.access.noShortcut': 'لا يوجد اختصار معيّن.',
  'capture.a11y.access.shortcut': 'الاختصار: {key}',
  'capture.a11y.access.refusedPage':
    'هذا النوع من الصفحات لا يمكن حفظه. افتح صفحة ويب عادية، أو الصق عنوانها في Learning HUB.',
  'capture.a11y.access.publicPage': 'حُفظ من الصفحة العامة.',
  'capture.a11y.access.truncated': 'مقتطع: كانت الصفحة أكبر من الحد.',
  'capture.a11y.audit.storage': 'الاقتران وقائمة المواقع والإعدادات',
  'capture.a11y.audit.alarms': 'تحديث قواعد الحجب المجدول',
  'capture.a11y.audit.contextMenus': 'عنصرا الالتقاط في القائمة',
  'capture.a11y.audit.tabs': 'عنوان التبويب وعنوانه عند الالتقاط',
  'capture.a11y.audit.blocking': 'قواعد حجب قفل التركيز',
  'capture.a11y.audit.ownOriginRules': 'قواعد الطلبات لنطاق تطبيقنا',
  'capture.a11y.audit.localBackend': 'التواصل مع التطبيق المحلي على الواجهة المحلية',
  'capture.a11y.audit.saveFile': 'حفظ ملف اختاره المستخدم',
  'capture.a11y.audit.lostStorage': 'لا يُحفظ شيء بين الجلسات.',
  'capture.a11y.audit.lostAlarms': 'تتوقف قواعد الحجب عن التحديث.',
  'capture.a11y.audit.lostContextMenus': 'يصبح الالتقاط متاحًا من النافذة المنبثقة فقط.',
  'capture.a11y.audit.lostTabs': 'لا يمكن للأمر قراءة عنوان التبويب النشط.',
  'capture.a11y.audit.lostBlocking': 'يتوقف قفل التركيز عن حجب المواقع.',
  'capture.a11y.audit.lostOwnOrigin': 'تحتاج قواعد نطاق التطبيق إلى منح أوسع.',
  'capture.a11y.audit.lostBackend': 'لا تستطيع الإضافة الوصول إلى التطبيق المحلي.',
  'capture.a11y.audit.lostSaveFile': 'لا يمكن لمسار الحفظ كتابة الملف.',
}
