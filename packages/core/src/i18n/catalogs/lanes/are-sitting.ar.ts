/** Arabic half of lane `are-sitting` (spec 24/15, 24/18, 24/72). Same keys, same order. */
export const ar: Record<string, string> = {
  // ── المهلة: إجابة وصلت بعد انتهاء الجلسة ──────────────────────────────────
  'exam.sitting.deadlinePassed': 'انتهى وقت هذه الجلسة. لم تُحفظ إجابتك.',
  // ── Integrity ────────────────────────────────────────────────────────────
  'exam.integrity.sheet.title': 'قبل أن تبدأ: ما يُسجَّل في هذه الجلسة',
  'exam.integrity.mode.allow': 'هذا الاختبار لا يسجّل شيئًا عن طريقة أدائك له.',
  'exam.integrity.mode.warn':
    'يسجّل هذا الاختبار خروجك من التطبيق أكثر من خمس ثوانٍ، ويعرض العدد على معلمك.',
  'exam.integrity.mode.end':
    'ينهي هذا الاختبار الجلسة إذا خرجت من التطبيق أكثر من خمس ثوانٍ. تبقى إجاباتك محفوظة.',
  'exam.integrity.sheet.collectedTitle': 'ما يُسجَّل',
  'exam.integrity.sheet.neverTitle': 'ما لا يُسجَّل أبدًا',
  'exam.integrity.collected.focus': 'خروجك من التطبيق ومدة الخروج. لا شيء غير ذلك.',
  'exam.integrity.never.camera': 'لا كاميرا ولا صور.',
  'exam.integrity.never.microphone': 'لا ميكروفون.',
  'exam.integrity.never.screen': 'لا تسجيل للشاشة ولا لقطات شاشة.',
  'exam.integrity.never.otherApps': 'لا شيء من التطبيقات الأخرى، ولا أسماء تطبيقات.',
  'exam.integrity.never.keystrokes': 'لا تسجيل للضغطات، ولا شيء تكتبه خارج الإجابة.',
  'exam.integrity.never.clipboard': 'لا شيء من الحافظة.',
  'exam.integrity.consent.agree': 'سجّلها وابدأ',
  'exam.integrity.consent.decline': 'تابع بدون تسجيل',
  'exam.integrity.sheet.noPressure': 'أي جواب مقبول. رفضك لا يُشارك مع أحد آخر في مساحة العمل.',
  'exam.integrity.statement.default':
    'سأجيب عن هذه الورقة بنفسي دون مساعدة، وأفهم أن الخروج من التطبيق يُسجَّل.',
  'exam.integrity.declinedNotice':
    'هذه الجلسة لا تسجّل شيئًا: لقد رفضت إشارات النزاهة، فلا يُحفظ منها شيء.',
  'exam.integrity.notice.recording': 'إشارات التركيز مفعّلة. مرات الخروج من التطبيق: {count}.',
  'exam.integrity.signalsNotProof':
    'هذه إشارات للنظر فيها، وليست دليلًا على شيء. لا تغيّر أي درجة من تلقاء نفسها.',

  // ── Oral answers ─────────────────────────────────────────────────────────
  'exam.oral.title': 'أجب بصوتك',
  'exam.oral.speakQuestion': 'اقرأ السؤال بصوت عالٍ',
  'exam.oral.unavailable': 'هذا المتصفح لا يدعم الكلام، فالإجابة هنا كتابةً. لا يُسجَّل أي صوت.',
  'exam.oral.record': 'ابدأ التسجيل',
  'exam.oral.stop': 'أوقف واحفظ هذه المحاولة',
  'exam.oral.rerecord': 'سجّل مرة أخرى',
  'exam.oral.state.idle': 'لم يبدأ',
  'exam.oral.state.recording': 'جارٍ التسجيل',
  'exam.oral.state.recorded': 'المحاولة محفوظة على هذا الجهاز',
  'exam.oral.playable': 'جاهزة للتشغيل هنا',
  'exam.oral.transcript': 'ما قلته (اختياري، وهو ما يقرأه المصحّح على جهاز آخر)',
  'exam.oral.retention.title': 'احفظ هذا التسجيل',
  'exam.oral.retention.keep': 'حتى أحذفه',
  'exam.oral.retention.afterGrading': 'احذفه بعد التصحيح',
  'exam.oral.retention.days':
    'احذفه بعد {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}',
  'exam.oral.save': 'احفظ هذه الإجابة',
  'exam.oral.saved': 'تم حفظ الإجابة',
  'exam.oral.neverAudio':
    'السؤال {id}: يبقى التسجيل على هذا الجهاز. يحفظ صف الإجابة إشارة إليه، لا الصوت.',

  // ── Oral grading ─────────────────────────────────────────────────────────
  'exam.oral.grading.title': 'صحّح الإجابات الشفهية',
  'exam.oral.grading.summary': 'صُحّح {marked} من {total}',
  'exam.oral.grading.question': 'السؤال {id}',
  'exam.oral.grading.noTranscript': 'لم يُكتب نص لهذه الإجابة.',
  'exam.oral.grading.mediaGone': 'حُذف التسجيل. تبقى الإجابة ودرجتها.',
  'exam.oral.grading.mediaHere': 'التسجيل موجود على الجهاز الذي سجّله.',
  'exam.oral.grading.choose': 'اختر مستوى',
  'exam.oral.grading.comment': 'تعليق على هذا المعيار',
  'exam.oral.grading.save': 'احفظ هذه الدرجة',
  'exam.oral.grading.mark': '{points} من {max}',
  'exam.oral.grading.incomplete': 'بعض المعايير بلا درجة',
  'exam.oral.grading.notAutomatic':
    'درجة التقييم حكم شخص. تُحفظ مع التقييم الذي بُنيت عليه، وتعديل التقييم لاحقًا لا يغيّرها.',
  'exam.oral.grading.failed': 'لم تُحفظ هذه الدرجة. ما زال الجواب يعرض الدرجة السابقة.',
}
