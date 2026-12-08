/**
 * The Arabic half of the phone layout lane. Each line is how someone would say it in Arabic, not a
 * word for word copy of the English.
 */
export const ar: Record<string, string> = {
  'focPhone.page.title': 'التركيز',
  'focPhone.page.titleMax': 'جلسة مقفلة',
  'focPhone.draft.immersive': 'مشهد غامر',
  'focPhone.draft.pacer': 'منظّم التنفس',
  'focPhone.draft.taskPlaceholder': 'مهمة واحدة فقط (وضع مشغّل المهمة): ما الذي ستُنجزه؟',
  'focPhone.summary.seconds': '{seconds} ث',
  'focPhone.moved.line': 'انتقلت هذه الجلسة إلى جهاز آخر.',
  'focPhone.move.continue': 'أكمل على جهاز آخر',
  'focPhone.move.pending': 'هناك جلسة بانتظار جهازك الآخر بالفعل.',
  'focPhone.move.failed': 'لم يتم الأمر.',
  'focPhone.move.gone': 'لم تعد تلك الجلسة في الانتظار.',
  'focPhone.move.waitingTitle': 'جلسة بانتظار جهازك الآخر',
  'focPhone.move.waitingHint':
    'ينتقل معها الوقت الذي أنجزته والمادة وإيقاع الاستراحات. المشهد والصوت يبقيان على الجهاز الآخر.',
  'focPhone.move.resume': 'أكمل هنا',
  'focPhone.move.notNow': 'ليس الآن',
  'focPhone.move.breaks': 'تُستخدم استراحات هذا الجهاز لبقية هذه الجلسة.',

  'focPhone.protocol.title': 'بروتوكول الهاتف قبل الجلسة',
  'focPhone.protocol.phone_away': 'الهاتف في غرفة أخرى (لا مجرد وجهه إلى الأسفل)',
  'focPhone.protocol.notifications_off': 'الإشعارات متوقفة على كل جهاز ظاهر',
  'focPhone.protocol.grayscale': 'الشاشة بتدرج الرمادي لإبطال جاذبية الألوان',
  'focPhone.protocol.water': 'ماء في متناول يدك: تبقى استراحات الشرب وأنت جالس',
  'focPhone.protocol.one_task': 'مهمة واحدة على المكتب وكل ما سواها مغلق',

  'focPhone.running.tabSwitches': 'مرات تبديل التبويب:',
  'focPhone.running.endEarly': 'إنهاء مبكر',
  'focPhone.running.logRelapse': 'تسجيل تعثّر',
  'focPhone.running.gateNote': 'كلاهما يسألك سؤالًا أولًا.',
  'focPhone.running.forest3d': 'الغابة ثلاثية الأبعاد',
  'focPhone.running.calm2d': 'هدوء ثنائي الأبعاد',
  // الاتجاه الأول: بلوك واحد.
  'focPhone.block.title': 'التركيز',
  'focPhone.block.task': 'على ماذا ستعمل (اختياري)',
  'focPhone.block.taskPlaceholder': 'مثال: تمارين الفصل الرابع',
  'focPhone.block.lengths': 'المدة',
  'focPhone.block.minutes':
    '{n, plural, zero {دقيقة} one {دقيقة} two {دقيقتان} few {{n} دقائق} many {{n} دقيقة} other {{n} دقيقة}}',
  'focPhone.block.start':
    'ابدأ {minutes, plural, zero {دقيقة} one {دقيقة واحدة} two {دقيقتين} few {{minutes} دقائق} many {{minutes} دقيقة} other {{minutes} دقيقة}}',
  'focPhone.block.afterStart':
    'تُحسب مرات تبديل التبويب، والخروج المبكر يسألك عن السبب قبل أن يسمح لك بالخروج.',
  'focPhone.block.endsAt': 'ينتهي {time}',
  'focPhone.block.more': 'أدوات أخرى',
  'focPhone.block.moreHint':
    'المشهد والصوت وقواعد الجلسة، ثم أدوات الجهاز: جاهزية التدفق، الحدود، الجلسات الطويلة والتقرير.',
  'focPhone.tools.title': 'استراحات وأدوات',
  'focPhone.setup.scene': 'المشهد',
  'focPhone.setup.sceneHint': 'ما يُعرض خلف البلوك.',
  'focPhone.setup.sound': 'الصوت',
  'focPhone.setup.soundHint': 'صوت في الخلفية أثناء العمل.',
  'focPhone.setup.rules': 'القواعد',
  'focPhone.setup.rulesHint': 'ما يفعله التطبيق عند انقطاع تركيزك.',
  'focPhone.page.tabStandard': 'التركيز العادي',
  'focPhone.page.tabMax': 'الوضع المقفل',
  'focPhone.page.hintStandard': 'بلوك واحد بوقت محدد. بعد أن يبدأ تتحول هذه الصفحة إلى ساعة.',
  'focPhone.page.hintMax':
    'لا تبقى مفتوحة إلا المواقع والتطبيقات التي تسمح بها. الخروج المبكر يحتاج انتظار ٦٠ ثانية وسببا مكتوبا ورمز PIN.',
  'focPhone.max.heading': 'مقفل حتى ينتهي المؤقت',
  'focPhone.max.body':
    'كروم يفتح فقط المواقع التي تسمح بها. ويندوز يغلق كل تطبيق سطح مكتب آخر. الخروج المبكر يحتاج دقيقة وسببا ورمز PIN.',
  'focPhone.max.duration': 'كم المدة',
  'focPhone.max.engage':
    'اقفل لمدة {minutes, plural, zero {دقيقة} one {دقيقة واحدة} two {دقيقتين} few {{minutes} دقائق} many {{minutes} دقيقة} other {{minutes} دقيقة}}',
  'focPhone.max.engaged': 'مقفل الآن',
  'focPhone.max.engagedBody':
    'مقفل لمدة {minutes, plural, zero {دقيقة} one {دقيقة واحدة} two {دقيقتين} few {{minutes} دقائق} many {{minutes} دقيقة} other {{minutes} دقيقة}}',
  'focPhone.max.active': 'الجلسة مقفلة',
  'focPhone.history.emptyBody': 'ستظهر هنا بلوكاتك المكتملة، مع عدد مرات تبديلك للتبويب.',
  'focPhone.dialer.open.aria': 'افتح لوحة الاتصال بالطوارئ',
  'focPhone.pair.title': 'ادرس مع شخص آخر',
  'focPhone.pair.hint':
    'شخص آخر ولحظة بداية واحدة. لا يعبر بينكما سوى هل أنت في الجلسة، وهل أنهيتها، وموعد انتهائك المخطط.',
  'focPhone.pair.pick': 'اختر شخصا من مساحة عملك',
  'focPhone.pair.invite': 'دعوة',
  'focPhone.pair.confirm': 'ابدأا معا',
  'focPhone.pair.invitedBy': 'دعوة من {name}',
  'focPhone.pair.scope':
    'لا يعبر بينكما سوى هل أنتما في الجلسة، وهل أنهاها أحدكما، وموعد الانتهاء المخطط. لا هدف مشترك ولا سلسلة أيام ولا سجل للشخص الآخر.',
  'focPhone.pair.sharedNoPick': 'هذا جهاز مشترك، لذا تبقى الأسماء مخفية. ادعُ شخصا من جهازك الخاص.',
  'focPhone.pair.confirmedWaiting': 'تم التأكيد. بانتظار الشخص الآخر',
  'focPhone.pair.running': 'كلاكما في الجلسة',
  'focPhone.pair.ended': 'انتهت المشاركة.',
  'focPhone.pair.end': 'أنه للطرفين',
  'focPhone.pair.empty': 'لا يوجد أحد آخر في مساحة العمل بعد.',
  'focPhone.pair.failed': 'لم يتم الأمر.',
}
