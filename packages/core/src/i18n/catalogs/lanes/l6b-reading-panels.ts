/**
 * Message keys for the reading unit's own panels (unit C2, lane B): the library progress panel, the
 * statistics and retention panel, the notes export, the reader's tools sheet, the navigator, the
 * selection bar and the share dialog.
 *
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts). Numbers that a reader could want in their own numerals arrive
 * as placeholders; a fixed option label (thirty days) is written in Arabic numerals in the Arabic
 * value rather than as a literal digit in a sentence.
 */
export const en: Record<string, string> = {
  // Library progress (18/30 PRG-001).
  'l6b.progress.section': 'Library progress',
  'l6b.progress.title': 'Progress',
  'l6b.progress.sort.progress': 'Progress',
  'l6b.progress.sort.title': 'Title',
  'l6b.progress.sort.lastOpened': 'Last opened',
  'l6b.progress.sortLabel': 'Sort the library',
  'l6b.progress.loading': 'Loading progress…',
  'l6b.progress.loadError': 'Could not load the library.',
  'l6b.progress.saveError': 'Could not save that.',
  'l6b.progress.retry': 'Try again',
  'l6b.progress.empty':
    'Nothing in the library yet. Import a source above and it will appear here with how far you got.',
  'l6b.progress.barLabel': '{title}: {label}',
  'l6b.progress.markFinished': 'Mark finished',
  'l6b.progress.markUnread': 'Mark unread',
  'l6b.progress.notice.finished': 'Marked "{title}" finished.',
  'l6b.progress.notice.unread': 'Marked "{title}" unread.',
  'l6b.progress.notice.exported': 'Exported {n} sources to {name}.',
  'l6b.progress.exportNote':
    'The export writes the stored percent and status for each source, and flags a status this build does not know instead of changing it.',

  // Statistics and retention (18/30 PRG-004, PRV-002).
  'l6b.stats.section': 'Reading statistics and retention',
  'l6b.stats.title': 'Statistics and retention',
  'l6b.stats.reading': 'Reading statistics',
  'l6b.stats.syncDevices': 'Sync between my own devices',
  'l6b.stats.socialSurfaces': 'Show my numbers on social surfaces',
  'l6b.stats.legend': 'Which numbers a social surface would show',
  'l6b.stats.number.pages': 'Pages read',
  'l6b.stats.number.minutes': 'Minutes',
  'l6b.stats.number.streak': 'Streak',
  'l6b.stats.number.finished': 'Books finished',
  'l6b.stats.shared.none': 'Nothing about your reading is visible to anyone else.',
  'l6b.stats.shared.some': 'Others would see: {list}.',
  'l6b.stats.thirdParty.on': 'A third party receives reading events.',
  'l6b.stats.thirdParty.off': 'No third party analytics receives a reading event.',
  'l6b.stats.turnOff': 'Turn statistics off',
  'l6b.stats.notice.off':
    'Statistics are off. Per page history was deleted; the totals stay in settings.',
  'l6b.retention.title': 'Retention',
  'l6b.retention.note':
    'Retention removes derived data only. The source file and your annotations are never touched, and an item with a pending write is skipped.',
  'l6b.retention.kind.transcripts': 'Transcripts',
  'l6b.retention.kind.extractedText': 'Extracted text',
  'l6b.retention.days.keep': 'Keep',
  'l6b.retention.days.30': '30 days',
  'l6b.retention.days.90': '90 days',
  'l6b.retention.days.365': 'A year',
  'l6b.retention.skipped': '{n} items were skipped because a write is still pending.',
  'l6b.retention.offLine': 'Turning retention off stops future runs. {note}',
  'l6b.retention.turnOff': 'Turn transcript retention off',

  // Export notes (18/30 PRG-005).
  'l6b.notes.section': 'Export notes',
  'l6b.notes.title': 'Export notes',
  'l6b.notes.description': 'A Markdown file, grouped by page, with each note under its quote.',
  'l6b.notes.descriptionLarge':
    'A Markdown file, grouped by page, with each note under its quote. This many notes build in the background.',
  'l6b.notes.keptOnly': 'Kept only',
  'l6b.notes.loadError': 'Could not load the notes.',
  'l6b.notes.notice.exported': 'Exported {n} notes.',
  'l6b.notes.background': '{n} notes is past {max}; the file builds in the background.',
  'l6b.notes.fileTitle': 'Reading',
  'l6b.notes.filterKept': 'kept highlights only',

  // The reader's tools sheet (18/30 PRG-002, PRG-003, PRG-006).
  'l6b.tools.title': 'Reading tools',
  'l6b.close': 'Close',
  'l6b.tools.layout': 'Layout',
  'l6b.tools.margins': 'Margins',
  'l6b.tools.marginWidth': 'Margin width',
  'l6b.tools.columns': 'Columns',
  'l6b.tools.columns.auto': 'Auto',
  'l6b.tools.columns.one': 'One',
  'l6b.tools.columns.two': 'Two',
  'l6b.tools.columns.twoNote': 'Two columns, each inside the eighty character line.',
  'l6b.tools.columns.oneNote': 'One column. A second one appears only on a wider screen.',
  'l6b.tools.justify': 'Justify text',
  'l6b.tools.hyphenate': 'Hyphenate',
  'l6b.tools.hyphenate.on': "Breaks words at the language's own hyphenation points.",
  'l6b.tools.hyphenate.off':
    'Off for this book: its language is not one the platform hyphenates, and a wrong break inside a joined word is worse than a ragged edge.',
  'l6b.tools.mode': 'Mode',
  'l6b.tools.modeLabel': 'Reading mode',
  'l6b.tools.modeNote':
    'Switching keeps your place. Skim keeps headings and highlights and folds the body away.',
  'l6b.tools.showBody': 'Show the body',
  'l6b.tools.zones': 'Tapping and swiping',
  'l6b.tools.zonesLabel': 'Tap zones',
  'l6b.tools.tapEdges': 'Tap the edges to turn pages',
  'l6b.tools.edgeWidth': 'Edge width',
  'l6b.tools.edgeZoneWidth': 'Edge zone width',
  'l6b.tools.aids': 'Reading aids',
  'l6b.tools.pace': 'Time left in the book',
  'l6b.tools.paceNote':
    'Computed from your own pace once you have three sessions; labelled as an average until then.',
  'l6b.tools.marker': 'Resume marker',
  'l6b.tools.markerNote':
    'A bar and a word where you left off. Turning it off keeps the saved position.',

  // The navigator (18/30 PRG-003).
  'l6b.nav.marksLabel': 'Where the marks are in this document',
  'l6b.nav.slot.none': 'Position {n}: no marks',
  'l6b.nav.slot.marks': 'Position {n}: {count} marks, mostly {kind}',
  'l6b.nav.of': '{label} of {count}',
  'l6b.nav.goTo': 'Go to',
  'l6b.nav.pageNumber': 'Page number',
  'l6b.nav.position': 'Reading position',
  'l6b.nav.go': 'Go',

  // The share dialog (18/30 PRG-005, PRV-001).
  'l6b.share.title': 'Share {title}',
  'l6b.share.kind.file': 'The book file',
  'l6b.share.kind.annotations': 'Highlights and notes',
  'l6b.share.kind.statistics': 'Reading statistics',
  'l6b.share.kind.transcripts': 'Transcripts',
  'l6b.share.audience.none': 'Nobody',
  'l6b.share.audience.link': 'Anyone with the link',
  'l6b.share.audience.people': 'People I choose',
  'l6b.share.who': 'Who can see {kind}',
  'l6b.share.revoke': 'Revoke the file share',
  'l6b.share.revoked': 'The file is no longer shared, and so are the shares made here.',
  'l6b.share.revokeNote':
    'Revoking the file also revokes the shares made in this dialog. A share you made separately for one annotation stays until you change it.',

  // The selection bar (18/37 VRT-002).
  'l6b.selection.label': 'Selected text',
  'l6b.selection.characters': '{count} characters',
  'l6b.selection.pieces': '{n} pieces',
  'l6b.selection.copy': 'Copy',
  'l6b.selection.highlight': 'Highlight',
  'l6b.selection.notice.copied': 'Copied the text, not the shape of the line.',
  'l6b.selection.notice.saved': 'Saved as a highlight.',
}

export const ar: Record<string, string> = {
  // تقدّم المكتبة.
  'l6b.progress.section': 'تقدّم المكتبة',
  'l6b.progress.title': 'التقدّم',
  'l6b.progress.sort.progress': 'التقدّم',
  'l6b.progress.sort.title': 'العنوان',
  'l6b.progress.sort.lastOpened': 'آخر فتح',
  'l6b.progress.sortLabel': 'ترتيب المكتبة',
  'l6b.progress.loading': 'جارٍ تحميل التقدّم…',
  'l6b.progress.loadError': 'تعذر تحميل المكتبة.',
  'l6b.progress.saveError': 'تعذر حفظ ذلك.',
  'l6b.progress.retry': 'أعد المحاولة',
  'l6b.progress.empty':
    'لا شيء في المكتبة بعد. استورد مصدرًا من الأعلى وسيظهر هنا مع مقدار ما وصلت إليه.',
  'l6b.progress.barLabel': '{title}: {label}',
  'l6b.progress.markFinished': 'وسم كمنتهٍ',
  'l6b.progress.markUnread': 'وسم كغير مقروء',
  'l6b.progress.notice.finished': 'وُسم «{title}» كمنتهٍ.',
  'l6b.progress.notice.unread': 'وُسم «{title}» كغير مقروء.',
  'l6b.progress.notice.exported': 'صُدّر {n} مصدرًا إلى {name}.',
  'l6b.progress.exportNote':
    'يكتب التصدير النسبة والحالة المخزنتين لكل مصدر، ويشير إلى أي حالة لا يعرفها هذا الإصدار بدلًا من تغييرها.',

  // الإحصاءات والاحتفاظ.
  'l6b.stats.section': 'إحصاءات القراءة والاحتفاظ',
  'l6b.stats.title': 'الإحصاءات والاحتفاظ',
  'l6b.stats.reading': 'إحصاءات القراءة',
  'l6b.stats.syncDevices': 'المزامنة بين أجهزتي',
  'l6b.stats.socialSurfaces': 'إظهار أرقامي على الأسطح الاجتماعية',
  'l6b.stats.legend': 'أي الأرقام تُظهرها الأسطح الاجتماعية',
  'l6b.stats.number.pages': 'صفحات مقروءة',
  'l6b.stats.number.minutes': 'دقائق',
  'l6b.stats.number.streak': 'سلسلة الأيام',
  'l6b.stats.number.finished': 'كتب أُتمّت',
  'l6b.stats.shared.none': 'لا شيء عن قراءتك ظاهر لأي شخص آخر.',
  'l6b.stats.shared.some': 'سيرى الآخرون: {list}.',
  'l6b.stats.thirdParty.on': 'يتلقى طرف ثالث أحداث القراءة.',
  'l6b.stats.thirdParty.off': 'لا يتلقى أي تحليل من طرف ثالث حدث قراءة.',
  'l6b.stats.turnOff': 'إيقاف الإحصاءات',
  'l6b.stats.notice.off': 'الإحصاءات متوقفة. حُذف سجل الصفحات، وتبقى الإجماليات في الإعدادات.',
  'l6b.retention.title': 'الاحتفاظ',
  'l6b.retention.note':
    'يزيل الاحتفاظ البيانات المشتقة فقط. لا يُمس الملف الأصلي ولا ملاحظاتك، ويُتجاوز أي عنصر له كتابة معلّقة.',
  'l6b.retention.kind.transcripts': 'النصوص المنسوخة',
  'l6b.retention.kind.extractedText': 'النص المستخرج',
  'l6b.retention.days.keep': 'احتفظ',
  'l6b.retention.days.30': '٣٠ يومًا',
  'l6b.retention.days.90': '٩٠ يومًا',
  'l6b.retention.days.365': 'سنة',
  'l6b.retention.skipped': 'تم تجاوز {n} عنصرًا لأن كتابة ما زالت معلّقة.',
  'l6b.retention.offLine': 'إيقاف الاحتفاظ يوقف التشغيلات القادمة. {note}',
  'l6b.retention.turnOff': 'إيقاف الاحتفاظ بالنصوص المنسوخة',

  // تصدير الملاحظات.
  'l6b.notes.section': 'تصدير الملاحظات',
  'l6b.notes.title': 'تصدير الملاحظات',
  'l6b.notes.description': 'ملف Markdown، مجمّع حسب الصفحة، وكل ملاحظة تحت اقتباسها.',
  'l6b.notes.descriptionLarge':
    'ملف Markdown، مجمّع حسب الصفحة، وكل ملاحظة تحت اقتباسها. هذا العدد من الملاحظات يُبنى في الخلفية.',
  'l6b.notes.keptOnly': 'المحفوظة فقط',
  'l6b.notes.loadError': 'تعذر تحميل الملاحظات.',
  'l6b.notes.notice.exported': 'صُدّرت {n} ملاحظة.',
  'l6b.notes.background': 'عدد الملاحظات {n} يتجاوز {max}؛ يُبنى الملف في الخلفية.',
  'l6b.notes.fileTitle': 'القراءة',
  'l6b.notes.filterKept': 'التظليلات المحفوظة فقط',

  // لوحة أدوات القارئ.
  'l6b.tools.title': 'أدوات القراءة',
  'l6b.close': 'إغلاق',
  'l6b.tools.layout': 'التنسيق',
  'l6b.tools.margins': 'الهوامش',
  'l6b.tools.marginWidth': 'عرض الهامش',
  'l6b.tools.columns': 'الأعمدة',
  'l6b.tools.columns.auto': 'تلقائي',
  'l6b.tools.columns.one': 'عمود واحد',
  'l6b.tools.columns.two': 'عمودان',
  'l6b.tools.columns.twoNote': 'عمودان، كل منهما داخل حد الثمانين حرفًا.',
  'l6b.tools.columns.oneNote': 'عمود واحد. لا يظهر عمود ثانٍ إلا على شاشة أعرض.',
  'l6b.tools.justify': 'ضبط النص من الجانبين',
  'l6b.tools.hyphenate': 'تقسيم الكلمات',
  'l6b.tools.hyphenate.on': 'يقطع الكلمات عند مواضع التقسيم الخاصة باللغة.',
  'l6b.tools.hyphenate.off':
    'متوقف لهذا الكتاب: لغته ليست من اللغات التي يقسمها النظام، والقطع الخاطئ داخل كلمة موصولة أسوأ من حافة غير مستوية.',
  'l6b.tools.mode': 'الوضع',
  'l6b.tools.modeLabel': 'وضع القراءة',
  'l6b.tools.modeNote': 'التبديل يحفظ موضعك. وضع التصفح يُبقي العناوين والتظليلات ويطوي المتن.',
  'l6b.tools.showBody': 'إظهار المتن',
  'l6b.tools.zones': 'النقر والسحب',
  'l6b.tools.zonesLabel': 'مناطق النقر',
  'l6b.tools.tapEdges': 'انقر الحواف لتقليب الصفحات',
  'l6b.tools.edgeWidth': 'عرض الحافة',
  'l6b.tools.edgeZoneWidth': 'عرض منطقة الحافة',
  'l6b.tools.aids': 'معينات القراءة',
  'l6b.tools.pace': 'الوقت المتبقي في الكتاب',
  'l6b.tools.paceNote': 'يُحسب من وتيرتك بعد ثلاث جلسات، ويُسمى متوسطًا حتى ذلك الحين.',
  'l6b.tools.marker': 'علامة الاستئناف',
  'l6b.tools.markerNote': 'شريط وكلمة عند موضع توقفك. إيقافها يبقي الموضع المحفوظ.',

  // المتصفح داخل المستند.
  'l6b.nav.marksLabel': 'أين توجد العلامات في هذا المستند',
  'l6b.nav.slot.none': 'الموضع {n}: لا علامات',
  'l6b.nav.slot.marks': 'الموضع {n}: {count} علامة، أغلبها {kind}',
  'l6b.nav.of': '{label} من {count}',
  'l6b.nav.pageNumber': 'رقم الصفحة',
  'l6b.nav.position': 'موضع القراءة',
  'l6b.nav.goTo': 'انتقل إلى',
  'l6b.nav.go': 'انتقال',

  // نافذة المشاركة.
  'l6b.share.title': 'مشاركة {title}',
  'l6b.share.kind.file': 'ملف الكتاب',
  'l6b.share.kind.annotations': 'التظليلات والملاحظات',
  'l6b.share.kind.statistics': 'إحصاءات القراءة',
  'l6b.share.kind.transcripts': 'النصوص المنسوخة',
  'l6b.share.audience.none': 'لا أحد',
  'l6b.share.audience.link': 'أي شخص لديه الرابط',
  'l6b.share.audience.people': 'أشخاص أختارهم',
  'l6b.share.who': 'من يمكنه رؤية {kind}',
  'l6b.share.revoke': 'إلغاء مشاركة الملف',
  'l6b.share.revoked': 'لم يعد الملف مشاركًا، وكذلك المشاركات التي جرت هنا.',
  'l6b.share.revokeNote':
    'إلغاء مشاركة الملف يلغي أيضًا المشاركات التي جرت في هذه النافذة. أما المشاركة التي أجريتها منفصلة لتظليل واحد فتبقى حتى تغيّرها.',

  // شريط التحديد.
  'l6b.selection.label': 'النص المحدد',
  'l6b.selection.characters': '{count} حرفًا',
  'l6b.selection.pieces': '{n} قطعة',
  'l6b.selection.copy': 'نسخ',
  'l6b.selection.highlight': 'تظليل',
  'l6b.selection.notice.copied': 'نُسخ النص، لا شكل السطر.',
  'l6b.selection.notice.saved': 'حُفظ تظليلًا.',
}
