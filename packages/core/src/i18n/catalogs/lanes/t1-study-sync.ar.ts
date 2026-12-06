export const ar: Record<string, string> = {
  'studysync.status.loading': 'جارٍ تحميل خطتك المحفوظة…',
  'studysync.status.checking': 'نعرض النسخة الموجودة على هذا الجهاز. نتحقق من الخادم…',
  'studysync.status.synced': 'محفوظة في حسابك. تظهر على أجهزتك الأخرى.',
  'studysync.status.syncedAdopted': 'محفوظة في حسابك. أُضيفت إلى هذه الشاشة تغييرات من جهاز آخر.',
  'studysync.status.pending': 'تغييرات لم تُحفظ بعد…',
  'studysync.status.saving': 'جارٍ الحفظ…',
  'studysync.status.offline':
    'تعذّر الوصول إلى الخادم. نعرض النسخة الموجودة على هذا الجهاز، ولن تظهر على الأجهزة الأخرى بعد.',
  'studysync.status.offlineUnsaved':
    'تعذّر الوصول إلى الخادم. تغييراتك محفوظة على هذا الجهاز وستُحفظ في حسابك عند عودة الاتصال.',
  'studysync.status.offlineNeverRead':
    'تعذّر الوصول إلى الخادم، فقد لا تكون هذه أحدث خطة لديك. أي تغيير هنا يبقى على هذا الجهاز ويُدمج عند عودة الاتصال.',
  'studysync.status.signedOut': 'أنت غير مسجّل الدخول. سجّل الدخول لحفظ هذا في حسابك.',
  'studysync.status.signedOutUnsaved':
    'أنت غير مسجّل الدخول. تغييراتك محفوظة على هذا الجهاز. سجّل الدخول لحفظها في حسابك.',
  'studysync.status.notAllowed':
    'لا يمكن لهذا الحساب حفظ الخطة على الخادم، فتبقى على هذا الجهاز فقط.',
  'studysync.status.invalid': 'لم يقبل الخادم هذه الخطة، فتبقى على هذا الجهاز فقط.',
  'studysync.status.tooLarge': 'هذه الخطة أكبر من أن تُحفظ على الخادم. تبقى على هذا الجهاز.',
  'studysync.status.conflictLoop':
    'جهاز آخر يواصل تعديل هذه الخطة، فتعذّر حفظها. حاول مرة أخرى بعد قليل.',
  'studysync.saveNow': 'احفظ الآن',

  'chunks.title': 'مقاطع القراءة',
  'chunks.subtitle': 'اقرأ مستندًا طويلًا على شكل أجزاء يمكنك إنهاؤها',
  'chunks.cut.heading': 'المستند',
  'chunks.cut.titleLabel': 'العنوان',
  'chunks.cut.pagesLabel': 'الصفحات',
  'chunks.cut.partsLabel': 'الأجزاء',
  'chunks.cut.action': 'قسّم إلى أجزاء',
  'chunks.cut.failed': 'هذا التقسيم لا يناسب المستند: {problems}',
  'chunks.empty.title': 'لا أجزاء بعد',
  'chunks.empty.body': 'حدّد عدد الصفحات ثم قسّم المستند. سيتتبع كل جزء تقدّمه وملخصه وتظليلاته.',
  'chunks.progress.heading': 'التقدّم',
    'chunks.progress.line':
    'اكتمل {done} من {total, plural, zero {لا أجزاء} one {جزء واحد} two {جزأين} few {# أجزاء} many {# جزءًا} other {# جزء}}، وقُرئ {percent}% من الصفحات',
  'chunks.progress.next': 'الجزء التالي للقراءة هو {name} (الصفحات {start} إلى {end}).',
  'chunks.progress.first': 'الجزء الأول',
  'chunks.progress.planText': 'الخطة كنص',
    'chunks.progress.files':
    '{count, plural, zero {لا ملفات} one {ملف واحد} two {ملفان} few {# ملفات} many {# ملفًا} other {# ملف}}: {names}',
  'chunks.part.pages': 'الصفحات {start} إلى {end}',
  'chunks.part.due': 'موعده {day}',
  'chunks.part.late': 'متأخر',
  'chunks.part.undo': 'تراجع',
  'chunks.part.markDone': 'علّم كمكتمل',
  'chunks.part.dueToday': 'موعده اليوم',
  'chunks.part.noSummary': 'لا ملخص بعد.',
  'chunks.part.highlights':
    '{count, plural, zero {لا تظليلات} one {تظليل واحد} two {تظليلان} few {# تظليلات} many {# تظليلًا} other {# تظليل}}، اسم التصدير {file}',
    'chunks.highlights.heading':
    'التظليلات ({count, plural, zero {لا شيء} one {تظليل واحد} two {تظليلان} few {# تظليلات} many {# تظليلًا} other {# تظليل}})',
  'chunks.highlights.page': 'الصفحة',
  'chunks.highlights.passage': 'المقطع',
  'chunks.highlights.passagePlaceholder': 'ما تريد الاحتفاظ به',
  'chunks.highlights.add': 'أضف',
  'chunks.highlights.none': 'لم تحتفظ بشيء بعد.',
  'chunks.highlights.group': '{name} ({count})',
  'chunks.highlights.item': 'الصفحة {page}: {text}',
  'chunks.highlights.belongs': 'الصفحة {page} تنتمي إلى {name}.',
  'chunks.summaries.heading': 'الملخصات',
  'chunks.summaries.search': 'ابحث فيما كتبته',
  'chunks.plan.heading': 'خطة القراءة',
  'chunks.plan.startDay': 'يوم البدء',
  'chunks.plan.goal': '{name}: {day}',
  'chunks.plan.files':
    '{count, plural, zero {لا ملفات قابلة للتصدير} one {ملف واحد قابل للتصدير} two {ملفان قابلان للتصدير} few {# ملفات قابلة للتصدير} many {# ملفًا قابلًا للتصدير} other {# ملف قابل للتصدير}} عند الانتهاء.',

  'resurface.title': 'إعادة الإظهار',
  'resurface.subtitle': 'قائمة واحدة كل يوم مما احتفظت به',
  'resurface.add.heading': 'أضف مقتطفًا',
  'resurface.add.placeholder': 'مقطع يستحق العودة إليه',
  'resurface.add.action': 'أضف',
  'resurface.add.library':
    '{count, plural, zero {لا مقتطفات} one {مقتطف واحد} two {مقتطفان} few {# مقتطفات} many {# مقتطفًا} other {# مقتطف}} في مكتبتك. القائمة ثابتة ليوم {day}.',
  'resurface.undo.offer':
    'تم الاستبعاد. يمكنك التراجع خلال {seconds, plural, zero {صفر ثوانٍ} one {ثانية واحدة} two {ثانيتين} few {# ثوانٍ} many {# ثانية} other {# ثانية}}.',
  'resurface.undo.action': 'تراجع',
  'resurface.undo.restored': 'تمت الاستعادة.',
  'resurface.undo.expired': 'انتهت مهلة التراجع، ويبقى المقتطف مستبعدًا.',
  'resurface.empty.body': 'أضف مقتطفًا، أو عُد غدًا: يظهر كل عنصر مرة واحدة في اليوم على الأكثر.',
  'resurface.queue.line':
    '{count, plural, zero {قائمة اليوم: لا عناصر} one {قائمة اليوم: عنصر واحد} two {قائمة اليوم: عنصران} few {قائمة اليوم: # عناصر} many {قائمة اليوم: # عنصرًا} other {قائمة اليوم: # عنصر}}',
  'resurface.empty.source': 'تُبنى القائمة مرة كل يوم من المقتطفات التي احتفظت بها أثناء القراءة.',
  'resurface.item.heading': 'عنصر اليوم: {why}',
  'resurface.item.line':
    'تبقّى {left} اليوم، القوة {strength}، يُحسب كمرئي بعد {seconds} ثوانٍ على الشاشة',
  'resurface.item.line.unseen': 'تبقّى {left} اليوم، يُحسب كمرئي بعد {seconds} ثوانٍ على الشاشة',
  'resurface.keep': 'احتفظ',
  'resurface.discard': 'استبعد',
  'resurface.suggest.label': '{label}: {count}',
  'resurface.suggest.keep': 'احتفظ: {text}',
    'resurface.suggest.ticked':
    '{count, plural, zero {لم يحدد شيء} one {عنصر واحد محدد} two {عنصران محددان} few {# عناصر محددة} many {# عنصرًا محددًا} other {# عنصر محدد}}',
  'resurface.suggest.none': 'حدّد واحدا لحفظه',
  'resurface.suggest.save': 'احفظ المحدّد',
  'resurface.suggest.nothing': 'لم تحدّد شيئًا، فلم يُحفظ شيء.',
  'resurface.suggest.saved':
    '{count, plural, zero {لم تُحفظ جمل} one {حُفظت جملة واحدة} two {حُفظت جملتان} few {حُفظت # جمل} many {حُفظت # جملة} other {حُفظت # جملة}} بقوة {strength}.',
  'resurface.cloze.heading': 'بطاقة فراغ',
  'resurface.cloze.placeholder': 'كلمة من المقتطف لإخفائها',
  'resurface.cloze.make': 'أنشئ البطاقة',
  'resurface.cloze.tooShort': 'هذا المقتطف أقصر من أن تُصنع منه بطاقة فراغ.',
  'resurface.cloze.dropped': 'استُبعدت: هذه الكلمة ليست في المقتطف كما كُتب.',
  'resurface.cloze.check': 'بقيت {kept} واستُبعدت {dropped} مقارنةً بالمقتطف الذي صُنعت منه البطاقة.',
}
