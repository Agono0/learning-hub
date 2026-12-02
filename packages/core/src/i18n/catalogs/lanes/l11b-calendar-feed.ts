/**
 * Message keys owned by lane 11b for the subscribable calendar feed (spec 10.54). Add this lane's
 * keys here, in both locales, and nowhere else: no other lane edits this file, so parallel PRs never
 * conflict on the catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l11b.settingsSearch.label': 'Find a setting',
  'l11b.settingsSearch.placeholder': 'Find a setting by name',
  'l11b.settingsSearch.results': '{count, plural, one {# setting found} other {# settings found}}',
  'l11b.settingsSearch.empty': 'No setting matches that name.',
  'l11b.sectionReset.action': 'Reset section',
  'l11b.sectionReset.title': 'Reset this section to its defaults?',
  'l11b.sectionReset.body':
    '{count, plural, one {# setting will change.} other {# settings will change.}}',
  'l11b.sectionReset.confirm': 'Reset section',
  'l11b.sectionReset.cancel': 'Keep my settings',
  'l11b.sectionReset.done': 'Section reset to its defaults.',
  'l11b.feed.title': 'Subscribe to your calendar',
  'l11b.feed.hint':
    'Paste this address into Google Calendar, Apple Calendar or Outlook and your exams, study blocks and due cards appear there. Anyone who has the address can read those dates, so treat it like a password: make a new one whenever you need to.',
  'l11b.feed.addressFor': 'Address for {label}',
  'l11b.feed.shownOnce':
    'Copy it now. The address is stored only as a hash, so this is the one time it can be shown. If you lose it, make a new one.',
  'l11b.feed.copy': 'Copy address',
  'l11b.feed.copied': 'Copied',
  'l11b.feed.loading': 'Loading addresses…',
  'l11b.feed.empty': 'No feed addresses yet',
  'l11b.feed.emptyBody':
    'Make one below and add it to your phone or desktop calendar app. It updates on its own.',
  'l11b.feed.stopped': 'Stopped — a calendar app using it no longer updates',
  'l11b.feed.lastRead': 'Last read {when}',
  'l11b.feed.never': 'never',
  'l11b.feed.made': 'Made {when}',
  'l11b.feed.stopAsk': 'Stop this address?',
  'l11b.feed.stopYes': 'Stop it',
  'l11b.feed.stopNo': 'Keep it',
  'l11b.feed.rotate': 'New address',
  'l11b.feed.stop': 'Stop this address',
  'l11b.feed.labelField': 'Name this address',
  'l11b.feed.labelPlaceholder': 'My phone',
  'l11b.feed.create': 'Make an address',
  'l11b.feed.scopes': 'What it shows',
  'l11b.feed.scope.exams': 'Exam dates',
  'l11b.feed.scope.plan': 'Study plan',
  'l11b.feed.scope.due': 'Cards due',
  'l11b.feed.scopesCount':
    '{count, plural, =0 {nothing} one {# part of your calendar} other {# parts of your calendar}}',
  'l11b.feed.err.label': 'Give the address a name so you can tell them apart.',
  'l11b.feed.err.load': 'The feed addresses could not be loaded.',
  'l11b.feed.err.create': 'That address was not made. Try again.',
  'l11b.feed.err.rotate': 'The address was not changed. Try again.',
  'l11b.feed.err.stop': 'That address was not stopped. Try again.',
  'l11b.feed.err.copy': 'The address could not be copied. Select it and copy it by hand.',
  'settings.privacy.networkBlocked.audienceNote':
    'Blocking a category stops this device talking to those services. What you would have sent them stops, and so does what they would have sent you.',
  'settings.shared.heading': 'Shared space',
  'settings.shared.intro': 'What other people see when your screen is shared.',
  'settings.focus.shared.enabled.audienceNote':
    'Anyone who can see your screen sees the session. This changes what is on it, not who is in the room.',
  'settings.focus.shared.hide-title.audienceNote':
    'The title is replaced with a neutral label, so the people around you see that a session is running without seeing what it is about.',
  'settings.sounds.heading': 'Sounds',
  'settings.sounds.intro':
    "The app's own cues. They play only while a session is open, and every cue also shows a line on screen.",
  'settings.sounds.volumeValue': '{percent}%',
  // In-app notices (SET-006 follow-up): deliberately different words from the
  // reminder controls above them, because they are a different channel.
  'settings.inAppNotices.heading': 'While the app is open',
  'settings.inAppNotices.intro':
    'What the app says while you study. These are not the reminders sent to you, and nothing here reaches your phone.',
  'settings.inAppNotices.quiet.label': 'Quiet hours while the app is open',
  'settings.inAppNotices.quiet.hint':
    'During these hours the app stays quiet: no chimes, no break reminder. Anything held back appears once when the hours end. Security notices still show.',
  'settings.inAppNotices.quiet.start': 'Quiet from',
  'settings.inAppNotices.quiet.end': 'Quiet until',
  'settings.inAppNotices.breakReminder.label': 'Break reminder',
  'settings.inAppNotices.breakReminder.hint':
    'One line when a break is up. The break itself is not affected.',
}

export const ar: Record<string, string> = {
  'l11b.settingsSearch.label': 'ابحث عن إعداد',
  'l11b.settingsSearch.placeholder': 'ابحث عن إعداد بالاسم',
  'l11b.settingsSearch.results':
    '{count, plural, zero {لا إعدادات مطابقة} one {إعداد واحد مطابق} two {إعدادان مطابقان} few {# إعدادات مطابقة} many {# إعدادًا مطابقًا} other {# إعداد مطابق}}',
  'l11b.settingsSearch.empty': 'لا يوجد إعداد بهذا الاسم.',
  'l11b.sectionReset.action': 'إعادة ضبط القسم',
  'l11b.sectionReset.title': 'إعادة هذا القسم إلى إعداداته الافتراضية؟',
  'l11b.sectionReset.body':
    '{count, plural, zero {لن يتغيّر أي إعداد.} one {سيتغيّر إعداد واحد.} two {سيتغيّران إعدادين.} few {ستتغيّر # إعدادات.} many {سيتغيّر # إعدادًا.} other {سيتغيّر # إعداد.}}',
  'l11b.sectionReset.confirm': 'إعادة الضبط',
  'l11b.sectionReset.cancel': 'الإبقاء على إعداداتي',
  'l11b.sectionReset.done': 'أُعيد ضبط القسم إلى إعداداته الافتراضية.',
  'l11b.feed.title': 'اشترك في تقويمك',
  'l11b.feed.hint':
    'ألصق هذا العنوان في تقويم Google أو تقويم Apple أو Outlook لتظهر هناك مواعيد اختباراتك وجلسات خطتك والبطاقات المستحقة. أي شخص يملك العنوان يمكنه قراءة هذه المواعيد، فتعامل معه ككلمة مرور: أنشئ عنوانًا جديدًا متى احتجت.',
  'l11b.feed.addressFor': 'العنوان الخاص بـ {label}',
  'l11b.feed.shownOnce':
    'انسخه الآن. يُحفظ العنوان بصيغة تجزئة فقط، لذا هذه هي المرة الوحيدة التي يمكن عرضه فيها. إن فقدته، أنشئ عنوانًا جديدًا.',
  'l11b.feed.copy': 'نسخ العنوان',
  'l11b.feed.copied': 'تم النسخ',
  'l11b.feed.loading': 'جارٍ تحميل العناوين…',
  'l11b.feed.empty': 'لا توجد عناوين بعد',
  'l11b.feed.emptyBody': 'أنشئ عنوانًا أدناه وأضفه إلى تقويم هاتفك أو حاسوبك. يتحدّث من تلقاء نفسه.',
  'l11b.feed.stopped': 'موقوف — التقويم الذي يستخدمه لم يعد يتحدّث',
  'l11b.feed.lastRead': 'آخر قراءة {when}',
  'l11b.feed.never': 'لم يُقرأ بعد',
  'l11b.feed.made': 'أُنشئ {when}',
  'l11b.feed.stopAsk': 'إيقاف هذا العنوان؟',
  'l11b.feed.stopYes': 'أوقفه',
  'l11b.feed.stopNo': 'أبقه',
  'l11b.feed.rotate': 'عنوان جديد',
  'l11b.feed.stop': 'إيقاف هذا العنوان',
  'l11b.feed.labelField': 'اسم العنوان',
  'l11b.feed.labelPlaceholder': 'هاتفي',
  'l11b.feed.create': 'إنشاء عنوان',
  'l11b.feed.scopes': 'ما يعرضه',
  'l11b.feed.scope.exams': 'مواعيد الاختبارات',
  'l11b.feed.scope.plan': 'خطة الدراسة',
  'l11b.feed.scope.due': 'البطاقات المستحقة',
  'l11b.feed.scopesCount':
    '{count, plural, zero {لا شيء} one {جزء واحد من تقويمك} two {جزءان من تقويمك} few {# أجزاء من تقويمك} many {# جزءًا من تقويمك} other {# جزء من تقويمك}}',
  'l11b.feed.err.label': 'أعطِ العنوان اسمًا حتى تستطيع التمييز بينها.',
  'l11b.feed.err.load': 'تعذّر تحميل عناوين التغذية.',
  'l11b.feed.err.create': 'لم يُنشأ العنوان. حاول مرة أخرى.',
  'l11b.feed.err.rotate': 'لم يتغيّر العنوان. حاول مرة أخرى.',
  'l11b.feed.err.stop': 'لم يتوقف العنوان. حاول مرة أخرى.',
  'l11b.feed.err.copy': 'تعذّر نسخ العنوان. حدّده وانسخه يدويًا.',
  'settings.privacy.networkBlocked.audienceNote':
    'حجب فئة يوقف تواصل هذا الجهاز مع تلك الخدمات. يتوقف ما كنت سترسله إليها، وكذلك ما كانت سترسله إليك.',
  'settings.shared.heading': 'المكان المشترك',
  'settings.shared.intro': 'ما يراه الآخرون عندما تُشارك شاشتك.',
  'settings.focus.shared.enabled.audienceNote':
    'كل من يرى شاشتك يرى الجلسة. هذا الإعداد يغيّر ما يظهر عليها، لا من في الغرفة.',
  'settings.focus.shared.hide-title.audienceNote':
    'يُستبدل العنوان بتسمية محايدة، فيرى من حولك أن جلسة جارية دون أن يعرفوا موضوعها.',
  'settings.sounds.heading': 'الأصوات',
  'settings.sounds.intro':
    'نغمات التطبيق نفسها. لا تعمل إلا أثناء فتح جلسة، وكل نغمة يظهر معها سطر على الشاشة.',
  'settings.sounds.volumeValue': '{percent}٪',
  'settings.inAppNotices.heading': 'أثناء فتح التطبيق',
  'settings.inAppNotices.intro':
    'ما يقوله التطبيق أثناء المذاكرة. هذه ليست التذكيرات المرسلة إليك، ولا شيء هنا يصل إلى هاتفك.',
  'settings.inAppNotices.quiet.label': 'ساعات هدوء أثناء فتح التطبيق',
  'settings.inAppNotices.quiet.hint':
    'خلال هذه الساعات يبقى التطبيق هادئًا: لا نغمات ولا تذكير بالاستراحة. وأي شيء مؤجَّل يظهر مرة واحدة عند انتهاء الساعات. إشعارات الأمان تظهر دائمًا.',
  'settings.inAppNotices.quiet.start': 'الهدوء من',
  'settings.inAppNotices.quiet.end': 'الهدوء حتى',
  'settings.inAppNotices.breakReminder.label': 'تذكير الاستراحة',
  'settings.inAppNotices.breakReminder.hint':
    'سطر واحد عند انتهاء الاستراحة. والاستراحة نفسها لا تتأثر.',
}
