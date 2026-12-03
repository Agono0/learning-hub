/**
 * Message keys owned by lane A14 for the hand-marks page (/course-authoring/hand-marks): hand
 * overrides for the alignment and Bloom readings, hand slugs, plan blocks from time estimates and
 * the merge progress acknowledgement (LMS-295, 297, 300, 302, 279, 288). Add this lane's keys here,
 * in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 *
 * The Arabic keeps labels short and reads the prose the way an Egyptian user would say it.
 */
export const en: Record<string, string> = {
  'a14.hand.title': 'Hand marks',
  'a14.hand.intro':
    'The automatic checks read words, not meaning. Here you can overrule them on a course you are editing. Your value is kept next to the automatic one, and nothing in the course file changes.',
  'a14.hand.loading': 'Reading your course…',
  'a14.hand.empty.title': 'No course to mark yet',
  'a14.hand.empty.body':
    'Open the course authoring page, paste or import a course, then come back here.',
  'a14.hand.empty.action': 'Go to course authoring',
  'a14.hand.error.title': 'This course could not be read',
  'a14.hand.error.more': '{count} more problems not shown.',
  'a14.hand.saveFailed':
    'Your browser blocked saving. Your marks work on this page but will be lost when you leave.',
  'a14.hand.counts': '{matches} match marks · {levels} level marks · {outcomes} outcome marks',
  'a14.hand.computed': 'Automatic',
  'a14.hand.byHand': 'By hand',
  'a14.hand.clear': 'Clear',
  'a14.hand.note': 'Why (optional)',
  'a14.hand.noteLimit': 'Up to {max} characters.',
  'a14.hand.issues.title': '{count, plural, one {# mark needs a look} other {# marks need a look}}',
  'a14.hand.issue.stale-exercise': 'That exercise is no longer in the course. The mark is ignored.',
  'a14.hand.issue.stale-lesson': 'That lesson is no longer in the course. The mark is ignored.',
  'a14.hand.issue.stale-outcome':
    'No outcome has this exact wording any more. The mark is ignored.',
  'a14.hand.issue.unknown-level': 'That is not a Bloom level. The mark is ignored.',
  'a14.hand.issue.unknown-linked-lesson': 'A linked lesson is gone. That link is dropped.',
  'a14.hand.issue.redundant': 'The automatic reading already says this. The mark changes nothing.',
  'a14.hand.issue.note-too-long': 'The note was cut to fit.',
  'a14.hand.issue.too-many': 'Too many marks in this list. Only the first ones are used.',
  'a14.hand.levels.title': 'Bloom level of each objective',
  'a14.hand.levels.hint':
    'The level comes from the first verb of the objective. Pick a level if the verb misleads.',
  'a14.hand.levels.unknown': 'No level read',
  'a14.hand.level.remember': 'Remember',
  'a14.hand.level.understand': 'Understand',
  'a14.hand.level.apply': 'Apply',
  'a14.hand.level.analyze': 'Analyze',
  'a14.hand.level.evaluate': 'Evaluate',
  'a14.hand.level.create': 'Create',
  'a14.hand.matches.title': 'Does each exercise practise its lesson objective?',
  'a14.hand.matches.hint':
    'The automatic check counts shared words and skill links. Synonyms and other languages can fool it.',
  'a14.hand.matches.matched': 'Practises the objective',
  'a14.hand.matches.unmatched': 'Does not practise it',
  'a14.hand.matches.auto': 'Automatic: {state}',
  'a14.hand.matches.overlap': 'overlap {score}%',
  'a14.hand.matches.noExercises': 'This lesson has no exercises.',
  'a14.hand.outcomes.title': 'Which lessons cover each course outcome?',
  'a14.hand.outcomes.hint':
    'Tick the lessons you say cover it. Tick none to say no lesson covers it.',
  'a14.hand.outcomes.covered': 'Covered by {count, plural, one {# lesson} other {# lessons}}',
  'a14.hand.outcomes.uncovered': 'Not covered by any lesson',
  'a14.hand.slug.title': 'Slugs',
  'a14.hand.slug.hint':
    'A slug is the short name a lesson or module is known by. Changing it changes the key learner progress is stored under.',
  'a14.hand.slug.field': 'Slug for {title}',
  'a14.hand.slug.free': 'Free',
  'a14.hand.slug.suggest': 'Use "{slug}"',
  'a14.hand.slug.problem.empty': 'The slug is empty.',
  'a14.hand.slug.problem.too-long': 'The slug is too long.',
  'a14.hand.slug.problem.not-ascii':
    'Use letters a-z, digits and hyphens only. For a title in another script, use the suggested code.',
  'a14.hand.slug.problem.bad-shape': 'Use letters a-z, digits and single hyphens only.',
  'a14.hand.slug.problem.taken': 'Another item already uses this slug.',
  'a14.hand.slug.renameLearners':
    'Learners already have progress under "{from}". Renaming it to "{to}" will not carry that progress over.',
  'a14.hand.slug.renameNone': '"{from}" will become "{to}".',
  'a14.hand.plan.title': 'Plan from time estimates',
  'a14.hand.plan.hint':
    'Lays the lessons you have not finished into study days, in course order. A lesson with no time uses a guess from its content size.',
  'a14.hand.plan.perDay': 'Minutes per study day',
  'a14.hand.plan.days': 'Study days',
  'a14.hand.plan.start': 'First study day',
  'a14.hand.plan.empty': 'Nothing left to plan: every lesson is done or there are no lessons.',
  'a14.hand.plan.part': 'part {index} of {of}',
  'a14.hand.plan.fromContent': 'time guessed from content',
  'a14.hand.plan.farOff': 'author time far from the content size',
  'a14.hand.plan.unplaced':
    '{minutes} minutes do not fit in these days. Add days or minutes; nothing was cut.',
  'a14.hand.plan.summary': '{placed} minutes placed in {days, plural, one {# day} other {# days}}.',
  'a14.hand.plan.blockMinutes': '{minutes} min',
  'a14.hand.plan.done': 'Finished lessons (comma separated slugs)',
  'a14.hand.merge.title': 'Before you merge: learner progress',
  'a14.hand.merge.hint':
    'Reads your saved base, your version and theirs. If the merge would remove or move a lesson, you must read the list and say you have.',
  'a14.hand.merge.noInputs':
    'Needs a base version and the other version saved on the course authoring page.',
  'a14.hand.merge.none': 'This merge does not remove or move any lesson.',
  'a14.hand.merge.conflicts':
    'The merge has conflicts to resolve first. Progress is checked once they are resolved.',
  'a14.hand.merge.missing': 'Read the list above, then acknowledge it.',
  'a14.hand.merge.stale': 'The merge changed after you acknowledged it. Read the new list.',
  'a14.hand.merge.ack': 'I have read this and I accept the effect on learner progress',
  'a14.hand.merge.acked': 'Acknowledged. You can apply the merge.',
  'a14.hand.export': 'Copy marks as JSON',
  'a14.hand.exported': 'Copied',
}

export const ar: Record<string, string> = {
  'a14.hand.title': 'علامات يدوية',
  'a14.hand.intro':
    'الفحوصات التلقائية بتقرا الكلمات مش المعنى. هنا تقدر تغيّر رأيها في المقرر اللي بتشتغل عليه. قيمتك بتتحفظ جنب القيمة التلقائية، وملف المقرر نفسه مش بيتغيّر.',
  'a14.hand.loading': 'بنقرا المقرر…',
  'a14.hand.empty.title': 'مفيش مقرر نعلّم عليه لسه',
  'a14.hand.empty.body': 'افتح صفحة تأليف المقررات، الصق مقرر أو استورده، وبعدين ارجع هنا.',
  'a14.hand.empty.action': 'روح لتأليف المقررات',
  'a14.hand.error.title': 'مقدرناش نقرا المقرر ده',
  'a14.hand.error.more': 'فيه {count} مشاكل تانية مش معروضة.',
  'a14.hand.saveFailed': 'المتصفح منع الحفظ. علاماتك شغالة في الصفحة دي بس هتضيع لما تخرج.',
  'a14.hand.counts': '{matches} علامة مطابقة · {levels} علامة مستوى · {outcomes} علامة مخرجات',
  'a14.hand.computed': 'تلقائي',
  'a14.hand.byHand': 'بإيدك',
  'a14.hand.clear': 'امسح',
  'a14.hand.note': 'ليه؟ (اختياري)',
  'a14.hand.noteLimit': 'لحد {max} حرف.',
  'a14.hand.issues.title':
    '{count, plural, zero {مفيش علامات محتاجة نظرة} one {علامة محتاجة نظرة} two {علامتين محتاجين نظرة} few {# علامات محتاجة نظرة} many {# علامة محتاجة نظرة} other {# علامة محتاجة نظرة}}',
  'a14.hand.issue.stale-exercise': 'التمرين ده مبقاش في المقرر. العلامة متجاهلة.',
  'a14.hand.issue.stale-lesson': 'الدرس ده مبقاش في المقرر. العلامة متجاهلة.',
  'a14.hand.issue.stale-outcome': 'مفيش مخرج بنفس الصياغة دي دلوقتي. العلامة متجاهلة.',
  'a14.hand.issue.unknown-level': 'ده مش مستوى من مستويات بلوم. العلامة متجاهلة.',
  'a14.hand.issue.unknown-linked-lesson': 'درس مربوط اتشال. الربط ده اتشال.',
  'a14.hand.issue.redundant': 'القراءة التلقائية بتقول نفس الكلام. العلامة مش بتغيّر حاجة.',
  'a14.hand.issue.note-too-long': 'الملاحظة اتقصّت علشان تناسب.',
  'a14.hand.issue.too-many': 'علامات كتير في القائمة دي. بنستخدم الأولانية بس.',
  'a14.hand.levels.title': 'مستوى بلوم لكل هدف',
  'a14.hand.levels.hint': 'المستوى بيتاخد من أول فعل في الهدف. اختار مستوى لو الفعل مضلّل.',
  'a14.hand.levels.unknown': 'مفيش مستوى مقروء',
  'a14.hand.level.remember': 'التذكّر',
  'a14.hand.level.understand': 'الفهم',
  'a14.hand.level.apply': 'التطبيق',
  'a14.hand.level.analyze': 'التحليل',
  'a14.hand.level.evaluate': 'التقييم',
  'a14.hand.level.create': 'الإبداع',
  'a14.hand.matches.title': 'هل كل تمرين بيدرّب على هدف درسه؟',
  'a14.hand.matches.hint':
    'الفحص التلقائي بيعدّ الكلمات المشتركة وروابط المهارة. المرادفات واللغات التانية ممكن تضحك عليه.',
  'a14.hand.matches.matched': 'بيدرّب على الهدف',
  'a14.hand.matches.unmatched': 'مش بيدرّب عليه',
  'a14.hand.matches.auto': 'التلقائي: {state}',
  'a14.hand.matches.overlap': 'تطابق {score}٪',
  'a14.hand.matches.noExercises': 'الدرس ده مفيهوش تمارين.',
  'a14.hand.outcomes.title': 'أنهي دروس بتغطّي كل مخرج؟',
  'a14.hand.outcomes.hint':
    'علّم الدروس اللي بتقول إنها بتغطيه. ماتعلّمش ولا درس لو مفيش درس بيغطيه.',
  'a14.hand.outcomes.covered':
    'مغطّى بـ {count, plural, zero {صفر دروس} one {درس} two {درسين} few {# دروس} many {# درس} other {# درس}}',
  'a14.hand.outcomes.uncovered': 'مفيش درس بيغطيه',
  'a14.hand.slug.title': 'المعرّفات (slug)',
  'a14.hand.slug.hint':
    'الـ slug هو الاسم القصير اللي بيتعرف بيه الدرس أو الوحدة. لو غيّرته بيتغيّر المفتاح اللي تقدّم المتعلمين متخزّن عليه.',
  'a14.hand.slug.field': 'معرّف {title}',
  'a14.hand.slug.free': 'متاح',
  'a14.hand.slug.suggest': 'استخدم "{slug}"',
  'a14.hand.slug.problem.empty': 'المعرّف فاضي.',
  'a14.hand.slug.problem.too-long': 'المعرّف طويل أوي.',
  'a14.hand.slug.problem.not-ascii':
    'استخدم حروف a-z وأرقام وشرطات بس. لعنوان بلغة تانية استخدم الكود المقترح.',
  'a14.hand.slug.problem.bad-shape': 'استخدم حروف a-z وأرقام وشرطة واحدة بين الكلمات بس.',
  'a14.hand.slug.problem.taken': 'عنصر تاني بيستخدم المعرّف ده.',
  'a14.hand.slug.renameLearners':
    'فيه متعلمين عندهم تقدّم تحت "{from}". لو غيّرته لـ "{to}" التقدّم ده مش هيتنقل.',
  'a14.hand.slug.renameNone': '"{from}" هيبقى "{to}".',
  'a14.hand.plan.title': 'خطة من تقديرات الوقت',
  'a14.hand.plan.hint':
    'بتوزّع الدروس اللي لسه ماخلصتهاش على أيام المذاكرة بترتيب المقرر. الدرس من غير وقت بياخد تخمين من حجم محتواه.',
  'a14.hand.plan.perDay': 'دقايق في يوم المذاكرة',
  'a14.hand.plan.days': 'أيام المذاكرة',
  'a14.hand.plan.start': 'أول يوم مذاكرة',
  'a14.hand.plan.empty': 'مفيش حاجة تتخطط: كل الدروس خلصت أو مفيش دروس.',
  'a14.hand.plan.part': 'جزء {index} من {of}',
  'a14.hand.plan.fromContent': 'الوقت متخمّن من المحتوى',
  'a14.hand.plan.farOff': 'وقت المؤلف بعيد عن حجم المحتوى',
  'a14.hand.plan.unplaced':
    '{minutes} دقيقة مش داخلة في الأيام دي. زوّد أيام أو دقايق، ومفيش حاجة اتقصّت.',
  'a14.hand.plan.summary':
    '{placed} دقيقة موزّعة على {days, plural, zero {صفر أيام} one {يوم} two {يومين} few {# أيام} many {# يوم} other {# يوم}}.',
  'a14.hand.plan.blockMinutes': '{minutes} دقيقة',
  'a14.hand.plan.done': 'الدروس المخلّصة (معرّفات بينها فاصلة)',
  'a14.hand.merge.title': 'قبل الدمج: تقدّم المتعلمين',
  'a14.hand.merge.hint':
    'بنقرا نسختك الأساسية ونسختك ونسختهم. لو الدمج هيشيل أو ينقل درس لازم تقرا القائمة وتأكد إنك قريتها.',
  'a14.hand.merge.noInputs': 'محتاج نسخة أساسية والنسخة التانية متخزّنين في صفحة تأليف المقررات.',
  'a14.hand.merge.none': 'الدمج ده مش هيشيل ولا هينقل أي درس.',
  'a14.hand.merge.conflicts': 'الدمج فيه تعارضات لازم تتحل الأول. التقدّم بيتفحص بعد ما تتحل.',
  'a14.hand.merge.missing': 'اقرا القائمة اللي فوق وبعدين أكّد.',
  'a14.hand.merge.stale': 'الدمج اتغيّر بعد ما أكّدت. اقرا القائمة الجديدة.',
  'a14.hand.merge.ack': 'قريت ده وموافق على أثره على تقدّم المتعلمين',
  'a14.hand.merge.acked': 'تم التأكيد. تقدر تطبّق الدمج.',
  'a14.hand.export': 'انسخ العلامات كـ JSON',
  'a14.hand.exported': 'اتنسخ',
}
