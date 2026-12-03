/**
 * Message keys owned by the publish-to-web lane (spec 04 PGS-290 to PGS-295). Add this lane's keys
 * here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 *
 * The one sentence a publisher reads before turning the switch on is `publish.anyoneSentence`, and
 * the exposure list under it is the same list the server returns, so a rule cannot drift between the
 * dialog and the render.
 */
export const en: Record<string, string> = {
  'publish.open': 'Publish',
  'publish.title': 'Publish to the web',
  'publish.close': 'Close',
  'publish.loading': 'Loading the publish settings',
  'publish.switch': 'Publish this page',
  'publish.badge.live': 'Published',
  'publish.badge.gone': 'Taken down',
  'publish.anyoneSentence':
    'Anyone with the address can read this page. It stays out of search engines unless you turn indexing on.',
  'publish.address': 'Address',
  'publish.copy': 'Copy address',
  'publish.copied': 'Copied',
  'publish.regenerate': 'New address',
  'publish.openReader': 'Open as a visitor',
  'publish.addressLost':
    'The address was shown once, when you published this page, and is not stored. Make a new one if you need it again; the old one stops working.',
  'publish.gone': 'This page was taken down. Turning it back on restores the same address.',
  'publish.includeChildren': 'Publish the pages inside this one too',
  'publish.includeChildrenHint':
    'Each child page gets its own address. Turning this off takes them down with this page.',
  'publish.searchIndex': 'Let search engines index this page',
  'publish.searchIndexHint':
    'Off by default. While off, the page tells search engines not to index it.',
  'publish.properties': 'Properties',
  'publish.propertiesHint': 'Hidden by default. Tick one to show it to readers.',
  'publish.noProperties': 'This page has no properties to show.',
  'publish.expiry': 'Take down on a date',
  'publish.expiryHint':
    'The page stops answering at midnight on that date, in your workspace time zone. Leave it empty to keep it up.',
  'publish.privateCount':
    '{count, plural, zero {No blocks are marked private} one {One block is marked private} two {Two blocks are marked private} few {{count} blocks are marked private} many {{count} blocks are marked private} other {{count} blocks are marked private}}',
  'publish.rule.body': 'The title, icon, cover and body are visible.',
  'publish.rule.properties': 'Only the properties you tick are visible.',
  'publish.rule.cover': 'The cover and the first words make the share preview.',
  'publish.rule.comments': 'Comments, suggestions and version history are never visible.',
  'publish.rule.history': 'Backlinks are never visible.',
  'publish.rule.backlinks': 'A link to a page you have not published reads as plain text.',
  'publish.rule.privateBlocks': 'A private block and everything inside it are left out.',
  'publish.error.load': 'The publish settings could not be loaded.',
  'publish.error.save': 'That change did not save. Nothing was changed.',
  'publish.refusal.link_not_public':
    'Turn on "Anyone with the link" in Share first. Publishing needs the right to share the page.',
  'publish.refusal.page_locked': 'This page is locked. Unlock it to publish it.',
  'publish.refusal.children_choice_required':
    'Choose whether the pages inside this one publish too.',
  'publish.refusal.not_published': 'This page is not published.',
  'publish.refusal.invalid_expiry': 'That date is in the past. Choose a later date.',
  'publish.reader.empty': 'Nothing on this page is public yet.',
  'publish.reader.children': 'Pages inside this one',
  'publish.reader.gone': 'This page is not available',
  'publish.reader.goneHint': 'The address may have been taken down, or it may never have existed.',
  'publish.reader.themeLight': 'Light',
  'publish.reader.themeDark': 'Dark',
  'publish.reader.print': 'Print',
  'publish.reader.copyLink': 'Copy link',
  'publish.reader.copyHeading': 'Copy the link to this heading',
  'publish.reader.report': 'Report this page',
  'publish.reader.reportReason': 'What is wrong',
  'publish.reader.reportDetail': 'Anything else you want to add (optional)',
  'publish.reader.reportSend': 'Send report',
  'publish.reader.reportCancel': 'Cancel',
  'publish.reader.reportThanks': 'Thank you. The owners of this page will see your report.',
  'publish.reader.reportLimited': 'You have sent several reports already. Try again in an hour.',
  'publish.reader.reason.spam': 'Spam',
  'publish.reader.reason.abuse': 'Abuse or harassment',
  'publish.reader.reason.private': 'It shows something private',
  'publish.reader.reason.wrong': 'It is wrong or out of date',
  'publish.reader.reason.other': 'Something else',
}

export const ar: Record<string, string> = {
  'publish.open': 'نشر',
  'publish.title': 'النشر على الويب',
  'publish.close': 'إغلاق',
  'publish.loading': 'جارٍ تحميل إعدادات النشر',
  'publish.switch': 'انشر هذه الصفحة',
  'publish.badge.live': 'منشورة',
  'publish.badge.gone': 'أُزيلت',
  'publish.anyoneSentence':
    'أي شخص يملك العنوان يستطيع قراءة هذه الصفحة. وتبقى خارج محركات البحث ما لم تُشغّل الفهرسة.',
  'publish.address': 'العنوان',
  'publish.copy': 'انسخ العنوان',
  'publish.copied': 'تم النسخ',
  'publish.regenerate': 'عنوان جديد',
  'publish.openReader': 'افتحها كزائر',
  'publish.addressLost':
    'ظهر العنوان مرة واحدة عند النشر ولم يُحفظ. أنشئ عنوانًا جديدًا إن احتجته، وسيتوقف القديم عن العمل.',
  'publish.gone': 'أُزيلت هذه الصفحة. وإعادة تشغيلها تُرجع العنوان نفسه.',
  'publish.includeChildren': 'انشر الصفحات الداخلية معها',
  'publish.includeChildrenHint':
    'تحصل كل صفحة داخلية على عنوانها الخاص. وإيقاف هذا الخيار يُزيلها مع هذه الصفحة.',
  'publish.searchIndex': 'اسمح لمحركات البحث بفهرسة هذه الصفحة',
  'publish.searchIndexHint':
    'مغلق افتراضيًا. وما دام مغلقًا تطلب الصفحة من محركات البحث عدم فهرستها.',
  'publish.properties': 'الخصائص',
  'publish.propertiesHint': 'مخفية افتراضيًا. اختر واحدة لإظهارها للقراء.',
  'publish.noProperties': 'لا توجد خصائص في هذه الصفحة لإظهارها.',
  'publish.expiry': 'أزل الصفحة في تاريخ محدد',
  'publish.expiryHint':
    'تتوقف الصفحة عن العمل عند منتصف ليل ذلك التاريخ في منطقتك الزمنية. واتركه فارغًا لتبقى منشورة.',
  'publish.privateCount':
    '{count, plural, zero {لا توجد كتل محددة كخاصة} one {كتلة واحدة محددة كخاصة} two {كتلتان محددتان كخاصتين} few {{count} كتل محددة كخاصة} many {{count} كتلة محددة كخاصة} other {{count} كتلة محددة كخاصة}}',
  'publish.rule.body': 'العنوان والأيقونة والغلاف والنص ظاهرة.',
  'publish.rule.properties': 'تظهر فقط الخصائص التي تحددها.',
  'publish.rule.cover': 'الغلاف وأول الكلمات هما معاينة المشاركة.',
  'publish.rule.comments': 'التعليقات والاقتراحات وسجل الإصدارات لا تظهر أبدًا.',
  'publish.rule.history': 'الروابط الراجعة لا تظهر أبدًا.',
  'publish.rule.backlinks': 'الرابط إلى صفحة غير منشورة يظهر كنص عادي.',
  'publish.rule.privateBlocks': 'الكتلة الخاصة وكل ما بداخلها يُستبعد.',
  'publish.error.load': 'تعذر تحميل إعدادات النشر.',
  'publish.error.save': 'لم يُحفظ هذا التغيير. ولم يتغير شيء.',
  'publish.refusal.link_not_public':
    'شغّل "أي شخص يملك الرابط" في المشاركة أولًا. فالنشر يحتاج حق مشاركة الصفحة.',
  'publish.refusal.page_locked': 'هذه الصفحة مقفلة. افتحها لتتمكن من نشرها.',
  'publish.refusal.children_choice_required': 'اختر هل تُنشر الصفحات الداخلية معها أم لا.',
  'publish.refusal.not_published': 'هذه الصفحة غير منشورة.',
  'publish.refusal.invalid_expiry': 'هذا التاريخ في الماضي. اختر تاريخًا لاحقًا.',
  'publish.reader.empty': 'لا شيء في هذه الصفحة عام بعد.',
  'publish.reader.children': 'الصفحات الداخلية',
  'publish.reader.gone': 'هذه الصفحة غير متاحة',
  'publish.reader.goneHint': 'قد يكون العنوان أُزيل، أو لم يكن موجودًا أصلًا.',
  'publish.reader.themeLight': 'فاتح',
  'publish.reader.themeDark': 'داكن',
  'publish.reader.print': 'طباعة',
  'publish.reader.copyLink': 'انسخ الرابط',
  'publish.reader.copyHeading': 'انسخ رابط هذا العنوان',
  'publish.reader.report': 'أبلغ عن هذه الصفحة',
  'publish.reader.reportReason': 'ما المشكلة',
  'publish.reader.reportDetail': 'أي تفاصيل أخرى تريد إضافتها (اختياري)',
  'publish.reader.reportSend': 'أرسل البلاغ',
  'publish.reader.reportCancel': 'إلغاء',
  'publish.reader.reportThanks': 'شكرًا لك. سيرى مالكو هذه الصفحة بلاغك.',
  'publish.reader.reportLimited': 'أرسلت عدة بلاغات بالفعل. حاول بعد ساعة.',
  'publish.reader.reason.spam': 'محتوى مزعج',
  'publish.reader.reason.abuse': 'إساءة أو تحرش',
  'publish.reader.reason.private': 'يعرض شيئًا خاصًا',
  'publish.reader.reason.wrong': 'معلومات خاطئة أو قديمة',
  'publish.reader.reason.other': 'شيء آخر',
}
