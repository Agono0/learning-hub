/**
 * The Arabic half of the S6-AN lane: the learner placement check (ONB-1, LMS-081). Same keys as
 * `./s6an-placement`, written in Modern Standard Arabic rather than translated word for word, and
 * registered by the section orchestra in the generated `./ar-lanes` (see SHARED-EDITS-S6-AN.md).
 */
export const ar: Record<string, string> = {
  'placementCheck.meta': '{count, plural, zero {لا أسئلة} one {سؤال واحد} two {سؤالان} few {# أسئلة} many {# سؤالًا} other {# سؤال}}، نحو {minutes, plural, zero {# دقيقة}, one {دقيقة واحدة}, two {دقيقتين}, few {# دقائق}, many {# دقيقةً}, other {# دقيقة}}',
  'placementCheck.skipNote': 'التجاوز يبدأ المقرر من درسه الأول. لا يُحفظ شيء عند التجاوز.',
  'placementCheck.multiHint': 'اختر كل إجابة تنطبق.',
  'placementCheck.true': 'صحيح',
  'placementCheck.false': 'خطأ',
  'placementCheck.submit': 'اعرف من أين تبدأ',
  'placementCheck.submitting': 'جارٍ تحديد موضعك…',
  'placementCheck.answerOne': 'أجب عن سؤال واحد على الأقل قبل الإنهاء.',
  'placementCheck.result.count': '{total, plural, zero {لم يُجب عن أي سؤال.} one {{right} من سؤال واحد صحيح.} two {{right} من سؤالين صحيحين.} few {{right} من # أسئلة صحيحة.} many {{right} من # سؤالًا صحيحًا.} other {{right} من # سؤال صحيح.}}',
  'placementCheck.result.byUnit': 'حسب الوحدة',
  'placementCheck.result.unitLine': '{unit}: {right} من {asked}',
  'placementCheck.note.rough':
    'الاختبار القصير تحديد تقريبي للموضع. يعدّ الأسئلة التي أجبت عنها بشكل صحيح في كل وحدة، ولا يقيس السرعة أو الجهد، ولا يعطي درجة.',
  'placementCheck.note.adjusts': 'تتعدّل الخطة مع تقدّمك في العمل.',
  'placementCheck.note.opens':
    'لا يُقفل أي درس. تبقى كل الدروس المنشورة مفتوحة؛ كل ما يتغيّر هو الدروس التي تضعها الخطة أولًا في جدولها.',
  'placementCheck.skipped.title': 'تجاوزت الاختبار',
  'placementCheck.skipped.body': 'يبدأ المقرر من درسه الأول. لم يُحفظ شيء.',
  'placementCheck.skipped.start': 'ابدأ من {lesson}',
  'placementCheck.retake.button': 'أعد الاختبار',
  'placementCheck.back': 'العودة إلى المقرر',
  'placementCheck.noCourse': 'افتح هذه الصفحة من داخل مقرر.',
  'placementCheck.notOpen': 'هذا المقرر لم يُفتح بعد، فلا شيء نحدد موضعك فيه.',
  'placementCheck.tooSoon': 'يمكن إعادة الاختبار بعد {date}.',
  'placementCheck.loadFailed': 'تعذّر تحميل اختبار تحديد المستوى.',
  'placementCheck.submitFailed': 'تعذّر حفظ إجاباتك. حاول مرة أخرى.',
  'placementCheck.plan.note':
    'تبدأ خطتك من {unit}، حيث وضعك اختبار تحديد المستوى. تأتي الوحدات السابقة بعده، وتبقى كل الدروس مفتوحة.',
  'placementCheck.link': 'لست متأكدًا من أين تبدأ؟ خُذ اختبار تحديد المستوى القصير.',
  'placementCheck.link.done': 'موضعك: {unit}. اطّلع عليه أو أعد الاختبار.',
}
