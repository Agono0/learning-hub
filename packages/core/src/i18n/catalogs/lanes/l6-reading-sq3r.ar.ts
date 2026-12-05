/**
 * Message keys owned by lane l6-reading-sq3r (Arabic, Modern Standard): the SQ3R and study-mode tabs, the ingest sheet,
 * the highlight triage buttons and the feedback strings on /reading. Keys are prefixed `l6rs.`.
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const ar: Record<string, string> = {
  'l6rs.ghost.theFragment': 'المقطع',
  'l6rs.ghost.define':
    'الوضع اليدوي: لم يُضبط أي ذكاء اصطناعي. اكتب التعريفات بنفسك في ملاحظة: اذكر المصطلحات الأساسية في {quote}، وضع لكل مصطلح تعريفًا في سطر مستقل بكلماتك أنت (الجهد نفسه هو الترميز).',
  'l6rs.ghost.simplify':
    'الوضع اليدوي: لم يُضبط أي ذكاء اصطناعي. اشرح لنفسك: أعد كتابة {quote} لقارئ ذكي عمره ١٥ عامًا، مع الإبقاء على كل مصطلح تقني وشرحه. المواضع التي لا تستطيع تبسيطها هي ثغرات في فهمك، فسجّلها في اليوميات.',
  'l6rs.ghost.flashcard':
    'الوضع اليدوي: لم يُضبط أي ذكاء اصطناعي. أنشئ البطاقة يدويًا من {quote}: انقر «← بطاقات» على أي مقتطف أدناه، أو استخدم مرحلة المراجعة في SQ3R لتحويل أسئلتك وأجوبتك إلى بطاقات مباشرة.',
  'l6rs.ghost.manualTitle':
    'الوضع اليدوي: لم يُضبط أي ذكاء اصطناعي؛ يعرض توجيهًا للتعلّم النشط دون اتصال',
  'l6rs.mode.define': 'عرّف',
  'l6rs.mode.simplify': 'بسّط',
  'l6rs.mode.flashcard': 'أنشئ بطاقة',
  'l6rs.fb.wordPromoted': 'تحولت الكلمة إلى بطاقة FSRS!',
  'l6rs.fb.cardFailed': 'تعذّر إنشاء البطاقة',
  'l6rs.fb.cardsFailed': 'تعذّر إنشاء البطاقات',
  'l6rs.fb.uploadFailed': 'فشل الرفع',
  'l6rs.fb.importRejected': 'تعذّر استيراد المصدر',
  'l6rs.fb.importFailed': 'فشل الاستيراد',
  'l6rs.fb.extractFailed': 'فشل الاستخراج',
  'l6rs.fb.allLinked': 'كل أسئلة SQ3R المجاب عنها مرتبطة ببطاقات بالفعل.',
  'l6rs.fb.cardsCreated':
    '{count, plural, zero {} one {أُنشئت بطاقة FSRS واحدة من أسئلتك وأجوبتك في SQ3R!} two {أُنشئت بطاقتا FSRS من أسئلتك وأجوبتك في SQ3R!} few {أُنشئت # بطاقات FSRS من أسئلتك وأجوبتك في SQ3R!} many {أُنشئت # بطاقة FSRS من أسئلتك وأجوبتك في SQ3R!} other {أُنشئت # بطاقة FSRS من أسئلتك وأجوبتك في SQ3R!}}',
  'l6rs.fb.added': 'أُضيف «{title}».',
  'l6rs.fb.addedWithChapters':
    '{chapters, plural, zero {} one {أُضيف «{title}» (فصل واحد).} two {أُضيف «{title}» (فصلان).} few {أُضيف «{title}» (# فصول).} many {أُضيف «{title}» (# فصلًا).} other {أُضيف «{title}» (# فصل).}}',
  'l6rs.fb.imported': 'تم استيراد «{title}».',
  'l6rs.fb.extracted':
    '{count, plural, zero {لم يُستخرج أي مقتطف مرشّح.} one {استُخرج مقتطف مرشّح واحد إلى قائمة الفرز.} two {استُخرج مقتطفان مرشّحان إلى قائمة الفرز.} few {استُخرجت # مقتطفات مرشّحة إلى قائمة الفرز.} many {استُخرج # مقتطفًا مرشّحًا إلى قائمة الفرز.} other {استُخرج # مقتطف مرشّح إلى قائمة الفرز.}}',
  'l6rs.studyTab.incremental': 'القراءة التدريجية',
  'l6rs.studyTab.sq3r': 'دراسة SQ3R الموجَّهة',
  'l6rs.studyTab.ledger': 'سجلّ المفردات',
  'l6rs.gloss.definition': 'التعريف: {definition}',
  'l6rs.read.finish': 'إنهاء المصدر',
  'l6rs.read.next': '← المقطع التالي',
  'l6rs.read.atEnd': 'وصلتَ إلى نهاية المصدر',
  'l6rs.read.extractSel': 'استخراج مقتطف (من التحديد)',
  'l6rs.read.extractAuto': 'استخراج المقتطفات (تلقائيًا)',
  'l6rs.sq3r.tagline': 'تحوّل طريقة SQ3R لروبنسون القراءة السلبية إلى ترميز جاهز للاسترجاع.',
  'l6rs.sq3r.progress':
    '{count, plural, zero {لم تكتمل أي خطوة من خطوات SQ3R الخمس} one {اكتملت خطوة واحدة من خطوات SQ3R الخمس} two {اكتملت خطوتان من خطوات SQ3R الخمس} few {اكتملت # خطوات من خطوات SQ3R الخمس} many {اكتملت # خطوة من خطوات SQ3R الخمس} other {اكتملت # خطوة من خطوات SQ3R الخمس}}',
  'l6rs.sq3r.step.survey': '١. المسح',
  'l6rs.sq3r.step.question': '٢. السؤال',
  'l6rs.sq3r.step.read': '٣. القراءة',
  'l6rs.sq3r.step.recite': '٤. الاستظهار',
  'l6rs.sq3r.step.review': '٥. المراجعة',
  'l6rs.sq3r.surveyDone': 'انتهى المسح ← صياغة الأسئلة',
  'l6rs.sq3r.questionHint':
    'اكتب من ٢ إلى ٥ أسئلة صريحة تنوي الإجابة عنها أثناء القراءة. البحث عن الإجابات يحوّل حركة العين السلبية إلى تنقيب نشط.',
  'l6rs.sq3r.add': 'إضافة',
  'l6rs.sq3r.startReading': 'ابدأ القراءة النشطة ←',
  'l6rs.sq3r.hideAndRecite': 'أخفِ النص واستظهر من الذاكرة ←',
  'l6rs.sq3r.closedBook': 'الاستظهار دون النظر في المصدر:',
  'l6rs.sq3r.closedBookBody': 'دون النظر في النص، اكتب كل ما تتذكره من هذا القسم.',
  'l6rs.sq3r.hideText': 'إخفاء النص',
  'l6rs.sq3r.peekText': 'إظهار النص لفحص الثغرات',
  'l6rs.sq3r.cardBadge': 'بطاقة رقم {id}',
  'l6rs.sq3r.proceedReview': 'انتقل إلى المراجعة وإنشاء البطاقات ←',
  'l6rs.sq3r.creating': 'جارٍ إنشاء البطاقات…',
  'l6rs.sq3r.convert': 'حوّل الأسئلة والأجوبة إلى بطاقات FSRS',
  'l6rs.ledger.readyForSrs':
    '{count, plural, zero {} one {جاهزة للمراجعة المتباعدة (مرة واحدة / {days, plural, zero {# يوم}, one {يوم واحد}, two {يومان}, few {# أيام}, many {# يومًا}, other {# يوم}})} two {جاهزة للمراجعة المتباعدة (مرتان / {days, plural, zero {# يوم}, one {يوم واحد}, two {يومان}, few {# أيام}, many {# يومًا}, other {# يوم}})} few {جاهزة للمراجعة المتباعدة (# مرات / {days, plural, zero {# يوم}, one {يوم واحد}, two {يومان}, few {# أيام}, many {# يومًا}, other {# يوم}})} many {جاهزة للمراجعة المتباعدة (# مرة / {days, plural, zero {# يوم}, one {يوم واحد}, two {يومان}, few {# أيام}, many {# يومًا}, other {# يوم}})} other {جاهزة للمراجعة المتباعدة (# مرة / {days, plural, zero {# يوم}, one {يوم واحد}, two {يومان}, few {# أيام}, many {# يومًا}, other {# يوم}})}}',
  'l6rs.ledger.encounters':
    '{count, plural, zero {لا مصادفات} one {مصادفة واحدة} two {مصادفتان} few {# مصادفات} many {# مصادفة} other {# مصادفة}} • {days, plural, zero {لا أيام} one {يوم واحد} two {يومان} few {# أيام} many {# يومًا} other {# يوم}}',
  'l6rs.triage.title': 'قائمة الفرز ({count}): احتفظ أو تجاهل',
  'l6rs.triage.keep': 'احتفاظ',
  'l6rs.triage.discard': 'تجاهل',
  'l6rs.triage.toCards': '← بطاقات',
  'l6rs.triage.strength': 'القوة {percent}',
  'l6rs.ingest.import': 'استيراد المصدر',
  'l6rs.ingest.importing': 'جارٍ الاستيراد…',
  'l6rs.ingest.tabFile': 'ملف (PDF / EPUB / MD)',
  'l6rs.ingest.tabUrl': 'رابط ويب',
  'l6rs.ingest.tabYoutube': 'يوتيوب',
  'l6rs.ingest.tabMarkdown': 'لصق / Markdown',
  'l6rs.ingest.customTitle': 'عنوان مخصص (اختياري)',
  'l6rs.ingest.priority': 'الأولوية (٠–١٠٠)',
  'l6rs.ingest.articleUrl': 'رابط المقال',
  'l6rs.ingest.youtubeUrl': 'رابط فيديو يوتيوب',
  'l6rs.ingest.markdownText': 'نص Markdown أو نص عادي',
}
