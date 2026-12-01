/**
 * Message keys owned by the review flow: the setup screen, the session chrome and the deck list
 * (apps/web/app/review/page.tsx and apps/web/app/decks/page.tsx). Add this lane's keys here, in both
 * locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 *
 * The English is the shipped copy. The Arabic keeps UI labels short and reads the prose the way an
 * Egyptian user would say it, rather than following the English word for word.
 */
export const en: Record<string, string> = {
  'l7.review.title': 'Review',
  'l7.review.setup.noDecks.title': 'No decks yet',
  'l7.review.setup.noDecks.body':
    'A review session needs a deck with a card in it. Create one, then come back here.',
  'l7.review.setup.due':
    '{count, plural, =0 {Nothing due right now} one {# card due} other {# cards due}}',
  'l7.review.setup.pick': 'Pick a deck below, or just start. You can stop any time.',
  'l7.review.setup.practiceAhead': 'You can still practice ahead. Pick a deck below.',
  'l7.review.setup.goToDecks': 'Go to decks',
  'l7.review.start': 'Start session',
  'l7.review.deckSelection': 'Deck selection',
  'l7.review.allDecks': 'All decks',
  'l7.review.dueCount': '{count} due',
  'l7.review.interleave.on': '⇄ Interleave multiple decks',
  'l7.review.interleave.off': '← Back to single deck',
  'l7.review.interleave.many':
    'Interleaving {count} decks with round-robin subject rotation (Rohrer 2020: d=0.83 over blocked practice).',
  'l7.review.interleave.hint': 'Select 2 or more decks to blend into an interleaved study session.',
  'l7.review.options': 'Session options',
  'l7.review.options.summary': '{mode} · {limit} cards',
  'l7.review.mode.section': 'Session mode',
  'l7.review.mode.normal': 'normal',
  'l7.review.mode.pretest': 'pretest',
  'l7.review.mode.cram': 'cram',
  'l7.review.mode.commute': '🎧 commute',
  'l7.review.mode.normal.hint':
    'Due cards, most overdue first. Confident-wrong answers retry first (hypercorrection).',
  'l7.review.mode.pretest.hint': 'Test before study: never-reviewed cards surface first.',
  'l7.review.mode.cram.hint': 'Ignore due dates — weakest memories first.',
  'l7.review.mode.commute.hint':
    'Hands-free audio loop: prompts read aloud, voice answer recognized & fuzzy graded.',
  'l7.review.length.section': 'Length & options',
  'l7.review.length.aria': 'Session length and options',
  'l7.review.size': 'Session size',
  'l7.review.size.label': 'Session size (cards)',
  'l7.review.timePerCard': 'Time per card:',
  'l7.review.speedDrill': 'Speed drill',
  'l7.review.enabled': 'Enabled',
  'l7.review.disabled': 'Disabled',
  'l7.review.digest.generate': 'Generate 5m Commute Digest',
  'l7.review.digest.generating': 'Generating commute podcast script…',
  'l7.review.digest.playing': 'Playing Audio Digest…',
  'l7.review.digest.complete': 'Commute audio digest complete!',
  'l7.review.digest.failed': 'Could not play audio digest.',
  'l7.review.digest.empty': 'No due cards found for audio digest.',
  'l7.review.commute.playing': 'Playing hands-free audio review…',
}

export const ar: Record<string, string> = {
  'l7.review.title': 'المراجعة',
  'l7.review.setup.noDecks.title': 'مفيش مجموعات لسه',
  'l7.review.setup.noDecks.body': 'المراجعة محتاجة مجموعة فيها كارت. اعمل واحدة وارجع هنا تاني.',
  'l7.review.setup.due':
    '{count, plural, =0 {مفيش حاجة مستحقة دلوقتي} one {كارت واحد مستحق} other {# كارت مستحق}}',
  'l7.review.setup.pick': 'اختار مجموعة من تحت، أو ابدأ على طول. وتقدر تقف في أي وقت.',
  'l7.review.setup.practiceAhead': 'تقدر تتمرّن قبل الميعاد برضه. اختار مجموعة من تحت.',
  'l7.review.setup.goToDecks': 'روح للمجموعات',
  'l7.review.start': 'ابدأ الجلسة',
  'l7.review.deckSelection': 'اختيار المجموعة',
  'l7.review.allDecks': 'كل المجموعات',
  'l7.review.dueCount': '{count} مستحق',
  'l7.review.interleave.on': '⇄ اخلط كذا مجموعة',
  'l7.review.interleave.off': '← رجوع لمجموعة واحدة',
  'l7.review.interleave.many':
    'بتخلط {count} مجموعات بالتبادل بين المواد (Rohrer 2020: d=0.83 مقابل التمرين المركّز).',
  'l7.review.interleave.hint': 'اختار مجموعتين أو أكتر علشان تخلطهم في جلسة واحدة.',
  'l7.review.options': 'خيارات الجلسة',
  'l7.review.options.summary': '{mode} · {limit} كارت',
  'l7.review.mode.section': 'نمط الجلسة',
  'l7.review.mode.normal': 'عادي',
  'l7.review.mode.pretest': 'اختبار قبلي',
  'l7.review.mode.cram': 'حشو',
  'l7.review.mode.commute': '🎧 في الطريق',
  'l7.review.mode.normal.hint':
    'الكروت المستحقة، الأقدم أولًا. والإجابة الغلط بثقة تترجع تاني الأول (تصحيح مفرط).',
  'l7.review.mode.pretest.hint': 'اختبر قبل ما تذاكر: الكروت اللي ما اتذاكرتش تظهر الأول.',
  'l7.review.mode.cram.hint': 'اتجاهل مواعيد الاستحقاق — الأضعف في الذاكرة الأول.',
  'l7.review.mode.commute.hint':
    'حلقة صوتية من غير إيدين: السؤال يتقرا بصوت عالي، وإجابتك تتسمع وتتصحح.',
  'l7.review.length.section': 'الطول والخيارات',
  'l7.review.length.aria': 'طول الجلسة وخياراتها',
  'l7.review.size': 'حجم الجلسة',
  'l7.review.size.label': 'حجم الجلسة (كروت)',
  'l7.review.timePerCard': 'الوقت لكل كارت:',
  'l7.review.speedDrill': 'تمرين سريع',
  'l7.review.enabled': 'مفعّل',
  'l7.review.disabled': 'متوقف',
  'l7.review.digest.generate': 'اعمل ملخص صوتي ٥ دقايق',
  'l7.review.digest.generating': 'بنجهّز السكريبت الصوتي…',
  'l7.review.digest.playing': 'بنشغّل الملخص الصوتي…',
  'l7.review.digest.complete': 'الملخص الصوتي خلص!',
  'l7.review.digest.failed': 'الملخص الصوتي ما اشتغلش.',
  'l7.review.digest.empty': 'مفيش كروت مستحقة للملخص الصوتي.',
  'l7.review.commute.playing': 'بنشغّل المراجعة الصوتية…',
}
