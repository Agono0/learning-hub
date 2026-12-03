/**
 * Message keys for the Chunks and Resurface screens and for the line that says whether a learner's
 * plan is saved to the server (T1). Add this lane's keys here, in both locales, and nowhere else.
 * Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'studysync.status.loading': 'Loading your saved plan…',
  'studysync.status.checking': 'Showing the copy on this device. Checking the server…',
  'studysync.status.synced': 'Saved to your account. Other devices see it.',
  'studysync.status.syncedAdopted':
    'Saved to your account. Changes from another device were added to this screen.',
  'studysync.status.pending': 'Changes not saved yet…',
  'studysync.status.saving': 'Saving…',
  'studysync.status.offline':
    'Cannot reach the server. Showing the copy on this device; other devices will not see it yet.',
  'studysync.status.offlineUnsaved':
    'Cannot reach the server. Your changes are kept on this device and will be saved when it connects.',
  'studysync.status.offlineNeverRead':
    'Cannot reach the server, so this may not be your latest plan. Anything you change here is kept on this device and merged when it connects.',
  'studysync.status.signedOut': 'You are signed out. Sign in to save this to your account.',
  'studysync.status.signedOutUnsaved':
    'You are signed out. Your changes are kept on this device. Sign in to save them to your account.',
  'studysync.status.notAllowed':
    'This account cannot save a plan to the server, so it stays on this device only.',
  'studysync.status.invalid':
    'The server did not accept this plan, so it is kept on this device only.',
  'studysync.status.tooLarge':
    'This plan is too large to save to the server. It stays on this device.',
  'studysync.status.conflictLoop':
    'Another device keeps changing this plan, so it could not be saved. Try again in a moment.',
  'studysync.saveNow': 'Save now',

  'chunks.title': 'Chunks',
  'chunks.subtitle': 'Read one long document as parts you can finish',
  'chunks.cut.heading': 'The document',
  'chunks.cut.titleLabel': 'Title',
  'chunks.cut.pagesLabel': 'Pages',
  'chunks.cut.partsLabel': 'Parts',
  'chunks.cut.action': 'Cut into parts',
  'chunks.cut.failed': 'That cut does not fit the document: {problems}',
  'chunks.empty.title': 'No parts yet',
  'chunks.empty.body':
    'Set a page count and cut the document. Every part then tracks its own progress, summary and highlights.',
  'chunks.progress.heading': 'Progress',
  'chunks.progress.line': '{done} of {total} parts done, {percent}% of the pages read',
  'chunks.progress.next': 'The next part to read is {name} (pages {start} to {end}).',
  'chunks.progress.first': 'First part',
  'chunks.progress.planText': 'Plan as text',
  'chunks.progress.files': '{count} files: {names}',
  'chunks.part.pages': 'pages {start} to {end}',
  'chunks.part.due': 'due {day}',
  'chunks.part.late': 'late',
  'chunks.part.undo': 'Undo',
  'chunks.part.markDone': 'Mark done',
  'chunks.part.dueToday': 'Due today',
  'chunks.part.noSummary': 'No summary yet.',
  'chunks.part.highlights':
    '{count, plural, one {# highlight} other {# highlights}}, export name {file}',
  'chunks.highlights.heading': 'Highlights ({count})',
  'chunks.highlights.page': 'Page',
  'chunks.highlights.passage': 'Passage',
  'chunks.highlights.passagePlaceholder': 'What you want to keep',
  'chunks.highlights.add': 'Add',
  'chunks.highlights.none': 'Nothing kept yet.',
  'chunks.highlights.group': '{name} ({count})',
  'chunks.highlights.item': 'Page {page}: {text}',
  'chunks.highlights.belongs': 'Page {page} belongs to {name}.',
  'chunks.summaries.heading': 'Summaries',
  'chunks.summaries.search': 'Search what you wrote',
  'chunks.plan.heading': 'Reading plan',
  'chunks.plan.startDay': 'Start day',
  'chunks.plan.goal': '{name}: {day}',
  'chunks.plan.files':
    '{count, plural, one {# exportable file} other {# exportable files}} when you are done.',

  'resurface.title': 'Resurface',
  'resurface.subtitle': 'One queue a day, from what you kept',
  'resurface.add.heading': 'Add an excerpt',
  'resurface.add.placeholder': 'A passage worth coming back to',
  'resurface.add.action': 'Add',
  'resurface.add.library':
    '{count, plural, one {# excerpt} other {# excerpts}} in your library. The queue is fixed for {day}.',
  'resurface.undo.offer': 'Discarded. Undo for {seconds} seconds.',
  'resurface.undo.action': 'Undo',
  'resurface.undo.restored': 'Restored.',
  'resurface.undo.expired': 'The undo window has passed; the excerpt stays discarded.',
  'resurface.empty.body':
    'Add an excerpt, or come back tomorrow: each item is shown once a day at most.',
  'resurface.item.heading': 'Today’s item: {why}',
  'resurface.item.line':
    '{left} left today, strength {strength}, counts as seen after {seconds}s on screen',
  'resurface.keep': 'Keep',
  'resurface.discard': 'Discard',
  'resurface.suggest.label': '{label}: {count}',
  'resurface.suggest.keep': 'Keep: {text}',
  'resurface.suggest.ticked': '{count} ticked',
  'resurface.suggest.save': 'Save ticked',
  'resurface.suggest.nothing': 'Nothing ticked, so nothing was saved.',
  'resurface.suggest.saved':
    '{count, plural, one {# sentence} other {# sentences}} saved at strength {strength}.',
  'resurface.cloze.heading': 'Cloze card',
  'resurface.cloze.placeholder': 'A word from the excerpt to blank out',
  'resurface.cloze.make': 'Make card',
  'resurface.cloze.tooShort': 'This excerpt is too short to make a cloze card from.',
  'resurface.cloze.dropped': 'Dropped: that word is not in the excerpt as written.',
  'resurface.cloze.check':
    '{kept} kept, {dropped} dropped against the excerpt the card was made from.',
}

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
  'chunks.progress.line': 'اكتمل {done} من {total} أجزاء، وقُرئ {percent}% من الصفحات',
  'chunks.progress.next': 'الجزء التالي للقراءة هو {name} (الصفحات {start} إلى {end}).',
  'chunks.progress.first': 'الجزء الأول',
  'chunks.progress.planText': 'الخطة كنص',
  'chunks.progress.files': '{count} ملفات: {names}',
  'chunks.part.pages': 'الصفحات {start} إلى {end}',
  'chunks.part.due': 'موعده {day}',
  'chunks.part.late': 'متأخر',
  'chunks.part.undo': 'تراجع',
  'chunks.part.markDone': 'علّم كمكتمل',
  'chunks.part.dueToday': 'موعده اليوم',
  'chunks.part.noSummary': 'لا ملخص بعد.',
  'chunks.part.highlights':
    '{count, plural, zero {لا تظليلات} one {تظليل واحد} two {تظليلان} few {# تظليلات} many {# تظليلًا} other {# تظليل}}، اسم التصدير {file}',
  'chunks.highlights.heading': 'التظليلات ({count})',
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
  'resurface.undo.offer': 'تم الاستبعاد. يمكنك التراجع خلال {seconds} ثوانٍ.',
  'resurface.undo.action': 'تراجع',
  'resurface.undo.restored': 'تمت الاستعادة.',
  'resurface.undo.expired': 'انتهت مهلة التراجع، ويبقى المقتطف مستبعدًا.',
  'resurface.empty.body': 'أضف مقتطفًا، أو عُد غدًا: يظهر كل عنصر مرة واحدة في اليوم على الأكثر.',
  'resurface.item.heading': 'عنصر اليوم: {why}',
  'resurface.item.line':
    'تبقّى {left} اليوم، القوة {strength}، يُحسب كمرئي بعد {seconds} ثوانٍ على الشاشة',
  'resurface.keep': 'احتفظ',
  'resurface.discard': 'استبعد',
  'resurface.suggest.label': '{label}: {count}',
  'resurface.suggest.keep': 'احتفظ: {text}',
  'resurface.suggest.ticked': '{count} محدّد',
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
