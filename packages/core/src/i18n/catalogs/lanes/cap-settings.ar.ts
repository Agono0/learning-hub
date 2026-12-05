/**
 * Arabic twin of the cap-settings lane (spec 17.07). Same keys, same placeholders.
 */
export const ar: Record<string, string> = {
  'capture.settings.title': 'إعدادات الالتقاط',
  'capture.settings.nextCapture': 'يسري التغيير على الالتقاط التالي، لا على التقاط جارٍ.',

  'capture.settings.row.destinations.label': 'الوجهات',
  'capture.settings.row.storage.label': 'التخزين',
  'capture.settings.row.diagnostics.label': 'التشخيص',
  'capture.settings.row.notifications.label': 'إشعارات الالتقاط',
  'capture.settings.row.extension.label': 'إضافة المتصفح',
  'capture.settings.row.transfer.label': 'ملف إعدادات الالتقاط',
  'capture.settings.row.audio.label': 'الصوت والتسجيل',
  'capture.settings.row.defaults.label': 'الافتراضي لكل سطح',
  'capture.settings.row.scan-language.label': 'لغات المسح',
  'capture.settings.row.scan-handwriting.label': 'الكتابة اليدوية',
  'capture.settings.row.scan-keep-image.label': 'الاحتفاظ بصورة المسح',
  'capture.settings.row.scan-pack-ar.label': 'حزمة اللغة العربية',
  'capture.settings.row.scan-pack-en.label': 'حزمة اللغة الإنجليزية',

  'capture.settings.value.destinations': '{remembered} محفوظة، {pinned} مثبّتة',
  'capture.settings.value.diagnostics':
    '{count, plural, zero {لا محاولات حديثة} one {محاولة حديثة واحدة} two {محاولتان حديثتان} few {# محاولات حديثة} many {# محاولة حديثة} other {# محاولة حديثة}}',
  'capture.settings.notifications.turnOff': 'أوقف الإشعارات',
  'capture.settings.notifications.turnOn': 'شغّل الإشعارات',
  'capture.settings.extension.href': '/settings/capture',
  'capture.settings.value.on': 'مفعّل',
  'capture.settings.value.off': 'متوقف',
  'capture.settings.value.extension': 'يُضبط وضع القص والمعاينة لكل سطح',
  'capture.settings.value.transfer': 'ملف صغير، منفصل عن النسخة الاحتياطية الكاملة',
  'capture.settings.value.audio':
    '{size} في {count, plural, zero {لا عناصر} one {عنصر واحد} two {عنصرين} few {# عناصر} many {# عنصرًا} other {# عنصر}}',
  'capture.settings.value.audioNone': 'لا ملاحظات صوتية محفوظة على هذا الجهاز',
  'capture.settings.value.defaults':
    '{count, plural, zero {لا أسطح} one {سطح واحد له افتراضيه} two {سطحان لهما افتراضيهما} few {# أسطح لها افتراضياتها} many {# سطحًا لها افتراضياتها} other {# سطح لها افتراضياتها}}',

  'capture.settings.consequence.destinations':
    'تأتي الوجهات المثبّتة أولًا في ورقة المشاركة. يُحفظ الترتيب والتثبيت على هذا الجهاز.',
  'capture.settings.consequence.diagnostics':
    'تعرض القائمة النوع والحجم والنتيجة، ولا تعرض ما التقطته أبدًا.',
  'capture.settings.consequence.notificationsOn':
    'الالتقاط الذي يفشل يقول ذلك مرة واحدة. والالتقاط الذي ينجح لا يُشعر أبدًا.',
  'capture.settings.consequence.notificationsOff':
    'لن يُشعرك شيء. تبقى وحدة تحكم الطابور وقائمة البريد المحتجز سجلًا لما حدث.',
  'capture.settings.consequence.extension':
    'تفتح النافذة المنبثقة هذا القسم بنقرة واحدة، وهو هنا في التطبيق أيضًا.',
  'capture.settings.consequence.transfer':
    'التفضيلات والقوالب وافتراضيات الوجهات والاختصارات فقط. لا العنوان ولا قوائم المرسلين ولا أي رمز ولا عبارة مزامنة.',
  'capture.settings.consequence.audio':
    'حذف الصوت يبقي النص. واختيار مدة احتفاظ يحذف من تلقاء نفسه ويبلّغ بما حذفه مرة في الشهر.',
  'capture.settings.consequence.defaults': 'لكل سطح وضعه الافتراضي. والتغيير لا يمس عنصرًا محفوظًا.',

  'capture.settings.needs.microphone': 'اسمح بالميكروفون لتسجيل ملاحظة صوتية.',
  'capture.settings.needs.clipboard': 'اسمح بالحافظة للصق داخل الالتقاط.',
  'capture.settings.needs.camera': 'اسمح بالكاميرا لمسح صفحة.',
  'capture.settings.unavailable': 'غير متاح: {reason}',

  'capture.settings.noDestinations': 'لا وجهات بعد.',
  'capture.settings.loadFailed': 'تعذّر تحميل مجموعاتك.',
  'capture.settings.labelFor': 'التسمية لـ {title}',
  'capture.settings.pin': 'ثبّت',
  'capture.settings.unpin': 'ألغِ التثبيت',
  'capture.settings.pinned': 'ثُبّتت.',
  'capture.settings.unpinned': 'أُلغي تثبيتها.',
  'capture.settings.renamed': 'أُعيدت التسمية. عنوان المجموعة لم يتغير.',
  'capture.settings.forget': 'انسَ',
  'capture.settings.forgetNote': 'هذا ينسى الوجهة. لا يُحذف شيء.',
  'capture.settings.forgotten': 'نُسيت. ما زال بإمكانك إيجادها بالبحث.',
  'capture.settings.rememberAgain': 'تذكّرها مرة أخرى',
  'capture.settings.remembered': 'تذكّرتها مرة أخرى.',
  'capture.settings.forgottenCount':
    '{count, plural, zero {لا منسيّات، والبحث ما زال يصل إليها.} one {منسيّة واحدة، والبحث ما زال يصل إليها.} two {منسيّتان، والبحث ما زال يصل إليهما.} few {# منسيّات، والبحث ما زال يصل إليها.} many {# منسيّة، والبحث ما زال يصل إليها.} other {# منسيّة، والبحث ما زال يصل إليها.}}',
  'capture.settings.findDestination': 'ابحث عن وجهة',
  'capture.settings.resetDestinations': 'أعد ضبط الوجهات',
  'capture.settings.resetConfirm':
    'هذا يغيّر {count, plural, zero {# قيم} one {قيمة واحدة} two {قيمتين} few {# قيم} many {# قيمة} other {# قيمة}} في هذا القسم فقط:',
  'capture.settings.reset': 'أعد الضبط',
  'capture.settings.cancel': 'إلغاء',
  'capture.settings.copyReport': 'انسخ التقرير',
  'capture.settings.copied': 'نُسخ. لم يُرفع شيء.',
  'capture.settings.noAttempts': 'لا محاولات منتظرة أو فاشلة على هذا الجهاز.',
  'capture.settings.attemptLine': '{kind}، {size} بايت، {result}',
  'capture.settings.waiting': 'منتظرة',
  'capture.settings.storeFailed': 'تعذّر على هذا الجهاز حفظ التغيير، فيسري على هذه الزيارة فقط.',

  'capture.settings.surface.extension': 'الإضافة',
  'capture.settings.surface.share': 'ورقة المشاركة',
  'capture.settings.surface.quick': 'صندوق الالتقاط',
  'capture.settings.surface.drop': 'ملف مُسقط',
  'capture.settings.defaults.mode': 'الوضع الافتراضي',
  'capture.settings.defaults.preview': 'أظهر معاينة قبل الحفظ',
  'capture.settings.defaults.savedItems': 'تغيير الافتراضي لا يغيّر عنصرًا محفوظًا.',
  'capture.settings.previewNeedsLossyMode':
    'لا تُطفأ المعاينة إلا للإشارة المرجعية أو النص المبسّط، لأنهما يفقدان الصفحة.',

  'capture.settings.audio.total':
    'الملاحظات الصوتية: {size} في {count, plural, zero {لا عناصر} one {عنصر واحد} two {عنصرين} few {# عناصر} many {# عنصرًا} other {# عنصر}}',
  'capture.settings.audio.empty': 'لا ملاحظات صوتية محفوظة على هذا الجهاز بعد.',
  'capture.settings.audio.retention': 'احذف الصوت بعد',
  'capture.settings.audio.retention.off': 'أبدًا',
  'capture.settings.audio.retention.30': '٣٠ يومًا',
  'capture.settings.audio.retention.90': '٩٠ يومًا',
  'capture.settings.audio.retention.365': '٣٦٥ يومًا',
  'capture.settings.audio.retentionHint': 'يُحذف الصوت وحده. يبقى النص ويقول العنصر إنه نص فقط.',
  'capture.settings.audio.summary':
    'حذفت آخر جولة {count, plural, zero {لا تسجيلات} one {تسجيلًا واحدًا} two {تسجيلين} few {# تسجيلات} many {# تسجيلًا} other {# تسجيل}} وحررت {size}.',
  'capture.settings.audio.delete': 'احذف الصوت',
  'capture.settings.audio.deleted': 'حُذف الصوت. بقي النص.',
  'capture.settings.audio.transcriptOnly': 'نص فقط',
  'capture.settings.audio.trashNote': 'الصوت في المهملات يبقى محسوبًا حتى تُفرَّغ المهملات.',

  'capture.settings.transfer.export': 'صدّر إعدادات الالتقاط',
  'capture.settings.transfer.import': 'استورد إعدادات الالتقاط',
  'capture.settings.transfer.mode': 'ماذا يفعل الملف؟',
  'capture.settings.transfer.preview': 'أظهر ما سيتغير',
  'capture.settings.transfer.apply': 'طبّق الملف',
  'capture.settings.transfer.previewTitle': 'ما سيتغير',
  'capture.settings.transfer.noChanges': 'لن يتغير شيء.',
  'capture.settings.transfer.unknown': 'تُجوهلت لأن هذه النسخة لا تعرفها: {keys}',
  'capture.settings.transfer.applied':
    '{count, plural, zero {لم تُطبّق أي قيمة.} one {طُبّقت قيمة واحدة.} two {طُبّقت قيمتان.} few {طُبّقت # قيم.} many {طُبّقت # قيمة.} other {طُبّقت # قيمة.}}',
  'capture.settings.transfer.exported': 'حُفظ {fileName}.',
  'capture.settings.transfer.limit': 'يجب أن يكون الملف أقل من ٢٥٦ كيلوبايت.',
  'capture.settings.transfer.forbidden':
    'لا يدخل هذا الملف أبدًا: عنوان الالتقاط ولا قوائم المرسلين ولا أي رمز ولا عبارة المزامنة.',

  'capture.settings.clip.mode': 'احفظ كـ',
  'capture.settings.clip.preview': 'أظهر معاينة',
  'capture.settings.clip.bookmarkSaved': 'حُفظت كإشارة مرجعية. لم تُجلب الصفحة.',
  'capture.settings.clip.default': 'هذا افتراضي الإضافة. غيّره في إعدادات الالتقاط.',
}
