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
  'l6b.progress.notice.exported':
    '{n, plural, zero {لم يُصدَّر أي مصدر إلى {name}.} one {صُدّر مصدر واحد إلى {name}.} two {صُدّر مصدران إلى {name}.} few {صُدّرت # مصادر إلى {name}.} many {صُدّر # مصدرًا إلى {name}.} other {صُدّر # مصدر إلى {name}.}}',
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
  'l6b.retention.skipped':
    '{n, plural, zero {لم يُتجاوز أي عنصر لأن كتابة ما زالت معلّقة.} one {تم تجاوز عنصر واحد لأن كتابة ما زالت معلّقة.} two {تم تجاوز عنصرين لأن كتابة ما زالت معلّقة.} few {تم تجاوز # عناصر لأن كتابة ما زالت معلّقة.} many {تم تجاوز # عنصرًا لأن كتابة ما زالت معلّقة.} other {تم تجاوز # عنصر لأن كتابة ما زالت معلّقة.}}',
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
  'l6b.notes.notice.exported':
    '{n, plural, zero {لم تُصدَّر أي ملاحظة.} one {صُدّرت ملاحظة واحدة.} two {صُدّرت ملاحظتان.} few {صُدّرت # ملاحظات.} many {صُدّرت # ملاحظةً.} other {صُدّرت # ملاحظة.}}',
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
  'l6b.nav.slot.marks':
    'الموضع {n}: {count, plural, zero {لا علامات} one {علامة واحدة، أغلبها {kind}} two {علامتان، أغلبهما {kind}} few {# علامات، أغلبها {kind}} many {# علامةً، أغلبها {kind}} other {# علامة، أغلبها {kind}}}',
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
  'l6b.selection.characters':
    '{count, plural, zero {لا أحرف} one {حرف واحد} two {حرفان} few {# أحرف} many {# حرفًا} other {# حرف}}',
  'l6b.selection.pieces':
    '{n, plural, zero {لا قطع} one {قطعة واحدة} two {قطعتان} few {# قطع} many {# قطعةً} other {# قطعة}}',
  'l6b.selection.copy': 'نسخ',
  'l6b.selection.highlight': 'تظليل',
  'l6b.selection.notice.copied': 'نُسخ النص، لا شكل السطر.',
  'l6b.selection.notice.saved': 'حُفظ تظليلًا.',
}
