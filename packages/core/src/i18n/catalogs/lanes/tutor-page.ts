/**
 * Message keys for the Socratic tutor page (apps/web/app/tutor/page.tsx). Add this file's keys here,
 * in both locales, and nowhere else.
 *
 * Left English on purpose: the four LADDER prompts (the sentences sent to the tutor as the learner's
 * next message; they are model prompts, not UI text, and the page recognises a ladder rung by comparing
 * the sent text to them), and everything the server sends (the manual's title, summary and steps, the
 * session summary, the tutor's replies and the error messages from the API).
 */
export const en: Record<string, string> = {
  'tutorChat.ladder.nudge': '{n} · Nudge me',
  'tutorChat.ladder.hint': '{n} · Hint',
  'tutorChat.ladder.workedExample': '{n} · Worked example',
  'tutorChat.ladder.solution': '{n} · Reveal solution',
  'tutorChat.title': 'Socratic Tutor',
  'tutorChat.subtitle.manual':
    'Self-explain mode: no AI configured — you play the tutor. The escalation ladder becomes self-questioning prompts.',
  'tutorChat.subtitle.ai':
    'The tutor never gives the answer before your first attempt — nudge → hint → worked example → solution.',
  'tutorChat.context.none': 'No context',
  'tutorChat.context.note': 'A note',
  'tutorChat.context.lesson': 'A lesson',
  'tutorChat.context.pickNote': 'Pick note…',
  'tutorChat.context.pickLesson': 'Pick lesson…',
  'tutorChat.manual.defaultTitle': 'Self-explain mode',
  'tutorChat.manual.heading': '{title} — the ladder, asked to yourself',
  'tutorChat.manual.loading': 'Loading self-questioning prompts…',
  'tutorChat.manual.placeholder':
    'Work through the steps here. Write {keywords}… — the writing IS the retrieval practice.',
  'tutorChat.manual.note':
    'Anything you wrote for step {logStep} ({logWord}) is a flashcard candidate — add it from the Decks page. Reveal from notes only after step {revealStep}.',
  'tutorChat.empty':
    "Ask about anything you're learning. Answer first — the tutor will coach, not solve.",
  'tutorChat.input.placeholder': 'Your attempt, question, or confusion…',
  'tutorChat.send': 'Send message',
  'tutorChat.summary.heading': 'Session summary & gap cards',
  'tutorChat.summary.running': 'Summarizing…',
  'tutorChat.summary.run': 'Summarize session',
  'tutorChat.summary.byHand': 'Do it by hand — {title}',
  'tutorChat.summary.gaps': 'Gaps',
  'tutorChat.summary.understood': 'Understood',
  'tutorChat.summary.cards': '{count, plural, one {# starter card} other {# starter cards}}',
  'tutorChat.summary.deckLabel': 'Deck to save cards into',
  'tutorChat.summary.deckPlaceholder': 'Save to deck…',
  'tutorChat.summary.save': '{count, plural, one {Save # card} other {Save # cards}}',
  'tutorChat.summary.noProvider': '(no provider — add one in Settings for AI gap detection)',
  'tutorChat.summary.needSession': 'Start a session first',
  'tutorChat.summary.needDeck': 'Pick a deck first',
  'tutorChat.sessions.heading': 'Past sessions',
  'tutorChat.sessions.current': '(session #{id})',
  'tutorChat.sessions.untitled': 'Session {id}',
  'tutorChat.sessions.none': 'No past sessions yet.',
  'tutorChat.hints.heading': 'Hint ladder — one rung at a time',
  'tutorChat.hints.locked': '(make an attempt to unlock reveal)',
  'tutorChat.hints.lockedTitle': 'Make at least one attempt first — retrieval before reveal.',
}

export const ar: Record<string, string> = {
  'tutorChat.ladder.nudge': '{n} · أعطني إشارة',
  'tutorChat.ladder.hint': '{n} · تلميح',
  'tutorChat.ladder.workedExample': '{n} · مثال محلول',
  'tutorChat.ladder.solution': '{n} · اعرض الحل',
  'tutorChat.title': 'المعلّم السقراطي',
  'tutorChat.subtitle.manual':
    'وضع الشرح الذاتي: لم يتم إعداد أي ذكاء اصطناعي، فأنت من يقوم بدور المعلّم. يتحول سلّم التصعيد إلى أسئلة تطرحها على نفسك.',
  'tutorChat.subtitle.ai':
    'لا يعطيك المعلّم الجواب قبل محاولتك الأولى، بل يتدرج من إشارة إلى تلميح ثم مثال محلول ثم الحل.',
  'tutorChat.context.none': 'بلا سياق',
  'tutorChat.context.note': 'ملاحظة',
  'tutorChat.context.lesson': 'درس',
  'tutorChat.context.pickNote': 'اختر ملاحظة…',
  'tutorChat.context.pickLesson': 'اختر درسًا…',
  'tutorChat.manual.defaultTitle': 'وضع الشرح الذاتي',
  'tutorChat.manual.heading': '{title} — السلّم الذي تطرحه على نفسك',
  'tutorChat.manual.loading': 'جارٍ تحميل أسئلة الشرح الذاتي…',
  'tutorChat.manual.placeholder':
    'اعمل على الخطوات هنا. اكتب {keywords}… فالكتابة نفسها هي تمرين الاسترجاع.',
  'tutorChat.manual.note':
    'كل ما كتبته في الخطوة {logStep} ({logWord}) صالح ليكون بطاقة مراجعة، فأضفه من صفحة المجموعات. لا تكشف الإجابة من ملاحظاتك إلا بعد الخطوة {revealStep}.',
  'tutorChat.empty': 'اسأل عن أي شيء تتعلمه. أجب أولًا، فالمعلّم يوجّهك ولا يحل عنك.',
  'tutorChat.input.placeholder': 'محاولتك أو سؤالك أو ما التبس عليك…',
  'tutorChat.send': 'إرسال الرسالة',
  'tutorChat.summary.heading': 'ملخص الجلسة وبطاقات الثغرات',
  'tutorChat.summary.running': 'جارٍ التلخيص…',
  'tutorChat.summary.run': 'لخّص الجلسة',
  'tutorChat.summary.byHand': 'نفّذه يدويًا — {title}',
  'tutorChat.summary.gaps': 'الثغرات',
  'tutorChat.summary.understood': 'ما تم فهمه',
  'tutorChat.summary.cards':
    '{count, plural, zero {لا بطاقات تمهيدية} one {بطاقة تمهيدية واحدة} two {بطاقتان تمهيديتان} few {# بطاقات تمهيدية} many {# بطاقة تمهيدية} other {# بطاقة تمهيدية}}',
  'tutorChat.summary.deckLabel': 'المجموعة التي ستُحفظ فيها البطاقات',
  'tutorChat.summary.deckPlaceholder': 'احفظ في مجموعة…',
  'tutorChat.summary.save':
    '{count, plural, zero {حفظ البطاقات} one {حفظ بطاقة واحدة} two {حفظ بطاقتين} few {حفظ # بطاقات} many {حفظ # بطاقة} other {حفظ # بطاقة}}',
  'tutorChat.summary.noProvider':
    '(لا يوجد مزوّد، أضف واحدًا من الإعدادات لاكتشاف الثغرات بالذكاء الاصطناعي)',
  'tutorChat.summary.needSession': 'ابدأ جلسة أولًا',
  'tutorChat.summary.needDeck': 'اختر مجموعة أولًا',
  'tutorChat.sessions.heading': 'الجلسات السابقة',
  'tutorChat.sessions.current': '(الجلسة رقم {id})',
  'tutorChat.sessions.untitled': 'جلسة {id}',
  'tutorChat.sessions.none': 'لا توجد جلسات سابقة بعد.',
  'tutorChat.hints.heading': 'سلّم التلميحات، درجة واحدة في كل مرة',
  'tutorChat.hints.locked': '(قم بمحاولة لفتح عرض الحل)',
  'tutorChat.hints.lockedTitle': 'قم بمحاولة واحدة على الأقل أولًا، فالاسترجاع قبل الكشف.',
}
