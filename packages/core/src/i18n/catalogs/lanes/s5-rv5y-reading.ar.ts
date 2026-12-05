/**
 * Arabic (MSA) for the reading surfaces this slice fixed (S5-RV5y) — the mirror of
 * `s5-rv5y-reading.ts`, key for key, with the same `{placeholders}`.
 *
 * Wording: MSA, Egypt-friendly, the same register the reading surface's other lanes use
 * ("الملاحظات" for highlights, "الشذرات" for fragments, "البطاقات" for cards). The filter chips are
 * single words so they read as chips in a row, and the two export labels keep the colon inside the
 * translated string rather than in JSX, because a colon after an Arabic phrase sits at the left end
 * of the line and a bare `:` in JSX would strand it there.
 */
export const ar = {
  's5rv5y.hl.breadcrumb': 'القراءة',
  's5rv5y.hl.title': 'الملاحظات',
  's5rv5y.hl.subtitle': 'كل الملاحظات في مكان واحد: صفِّها، وحدّدها، وصدّرها، وحوّلها إلى بطاقات.',

  's5rv5y.palette.label': 'ألوان الملاحظات',
  's5rv5y.palette.caption':
    'لكل لون معنى تختاره أنت. يظهر المعنى بجانب اللون، فلا يكون اللون وحده هو ما يحمل الدلالة.',
  's5rv5y.palette.placeholder': '{name}: ماذا يعني؟',
  's5rv5y.palette.slotYellow': 'أصفر',
  's5rv5y.palette.slotGreen': 'أخضر',
  's5rv5y.palette.slotBlue': 'أزرق',
  's5rv5y.palette.slotPink': 'زهري',

  's5rv5y.hl.all': 'كل الملاحظات',
  's5rv5y.hl.undo': 'تراجع',
  's5rv5y.hl.noMatches': 'لا نتائج.',
  's5rv5y.hl.stateNew': 'جديدة',
  's5rv5y.hl.stateKept': 'محفوظة',
  's5rv5y.hl.stateDiscarded': 'متروكة',
  's5rv5y.hl.cardLinked': 'مرتبطة ببطاقة',
  's5rv5y.hl.cardUnlinked': 'بلا بطاقة',
  's5rv5y.hl.chipCount': '{label} ({count})',
  's5rv5y.hl.from': 'من',
  's5rv5y.hl.to': 'إلى',
  's5rv5y.hl.countOf': '{shown} من {total}',
  's5rv5y.hl.selectAll': 'حدد الكل',
  's5rv5y.hl.invert': 'اعكس التحديد',
  's5rv5y.hl.keep': 'احفظ',
  's5rv5y.hl.discard': 'اترك',
  's5rv5y.hl.toDrafts': 'إلى مسودات البطاقات',
  's5rv5y.hl.copy': 'انسخ',
  's5rv5y.hl.selected': '{count, plural, zero {لا شيء محدد} one {عنصر واحد محدد} two {عنصران محددان} few {# عناصر محددة} many {# عنصرًا محددًا} other {# عنصر محدد}}',
  's5rv5y.hl.dates': 'التواريخ',
  's5rv5y.hl.calendarGregorian': 'ميلادي',
  's5rv5y.hl.calendarHijri': 'هجري',
  's5rv5y.hl.calendarBoth': 'الاثنان',
  's5rv5y.hl.exportSelected': 'صدّر المحدد:',
  's5rv5y.hl.exportFiltered': 'صدّر المصفّى:',
  's5rv5y.hl.formatMarkdown': 'Markdown',
  's5rv5y.hl.formatCsv': 'CSV',
  's5rv5y.hl.formatCitations': 'الإحالات',
  's5rv5y.hl.rowMeta': '{source} · {state}',
  's5rv5y.hl.rowCard': 'بطاقة {id}',
  's5rv5y.hl.empty': 'لا ملاحظات مطابقة.',
  's5rv5y.hl.selectRow': 'حدد الملاحظة {id}',
  's5rv5y.hl.cardDrafts': 'مسودات البطاقات ({count})',
  's5rv5y.hl.frontFor': 'وجه البطاقة للملاحظة {id}',
  's5rv5y.hl.deck': 'المجموعة',
  's5rv5y.hl.chooseDeck': 'اختر مجموعة',
  's5rv5y.hl.createCards': 'أنشئ البطاقات',
  's5rv5y.hl.closeDrafts': 'أغلق المسودات',

  's5rv5y.res.title': 'تستحق نظرة أخرى',
  's5rv5y.res.discardTitle': 'ترك هذه سيكون صادقاً',

  's5rv5y.link.link': 'اربط ببطاقة',
  's5rv5y.link.unlink': 'افصل البطاقة {id}',
  's5rv5y.link.manualTitle': 'أضف ملاحظة يدوياً',
  's5rv5y.link.addHighlight': 'أضف الملاحظة',
  's5rv5y.export.csv': 'CSV',
  's5rv5y.export.json': 'JSON',

  's5rv5y.tools.subtitle':
    'ما يفعله نواة القراءة فعلاً: مناطق الحبر بترتيب القراءة، والحواشي والاقتباسات المأخوذة من المقطع، ومكتبة الشذرات.',
  's5rv5y.tools.region': 'المنطقة {index}',
  's5rv5y.tools.regionPage': 'ص. 4',
  's5rv5y.tools.footnotes': 'الحواشي في المقطع',
  's5rv5y.tools.quote': 'اقتباس من المقطع',
  's5rv5y.tools.endnotes': '{count, plural, zero {لن تنتقل أي حاشية إلى آخر المستند.} one {ستنتقل حاشية واحدة إلى آخر المستند.} two {ستنتقل حاشيتان إلى آخر المستند.} few {ستنتقل # حواشٍ إلى آخر المستند.} many {ستنتقل # حاشيةً إلى آخر المستند.} other {ستنتقل # حاشية إلى آخر المستند.}}',
  's5rv5y.tools.library': 'مكتبة الشذرات',
  's5rv5y.tools.libraryCounts': '{count, plural, zero {لا شذرات} one {شذرة واحدة} two {شذرتان} few {# شذرات} many {# شذرةً} other {# شذرة}}: {breakdown}',
  's5rv5y.tools.nothingSaved': 'لم يُحفظ شيء بعد.',
  's5rv5y.tools.libraryEmptyHint': 'احفظ ملاحظة أو رسماً أو تحديد حبر، وسيصل إلى هنا بوسومه.',
  's5rv5y.tools.noQuoteHint': 'حدد نصاً في القارئ واختر «اقتباس» لتحفظه مع مصدره.',
  's5rv5y.tools.fragmentKinds': '{count} {kind}',
} as const
