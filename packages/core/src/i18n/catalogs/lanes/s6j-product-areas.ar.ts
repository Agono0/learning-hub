/**
 * The Arabic half of the S6-J lane: plan sharing (LIB-1), the shared-workspace welcome (LIB-2) and
 * the onboarding tips and placement (ONB-1). Same keys as `./s6j-product-areas.en.ts`, written in
 * Arabic rather than translated word for word, and registered by the section orchestra in the
 * generated `./ar-lanes` (see the slice's SHARED-EDITS list).
 */
export const ar: Record<string, string> = {
  // ── مشاركة الخطة: شاشة المالك ────────────────────────────────────────────────────────────────
  'planShare.panel.title': 'شارك هذه الخطة',
  'planShare.panel.subtitle':
    'رابط يفتح خطة دراسة محفوظة واحدة. أنت تختار ما يعرضه، ويمكنك سحبه في أي وقت.',
  'planShare.panel.noPlan': 'احفظ خطة أسبوعية أولًا؛ لا يوجد ما يمكن مشاركته بعد.',
  'planShare.panel.mode': 'ماذا يعرض الرابط',
  'planShare.panel.mode.plan': 'الخطة: عناوين الكتل ومدى التقدّم',
  'planShare.panel.mode.countdown': 'العدّ التنازلي فقط: التغطية، بدون عناوين',
  'planShare.panel.includeExamDate': 'أضف تاريخ الاختبار',
  'planShare.panel.includeTargets': 'أضف الأهداف اليومية',
  'planShare.panel.visibility': 'من يستطيع فتحه',
  'planShare.panel.visibility.link': 'أي شخص لديه الرابط',
  'planShare.panel.visibility.invite': 'الشخص الذي أسميه فقط',
  'planShare.panel.create': 'أنشئ الرابط',
  'planShare.panel.creating': 'جارٍ الإنشاء…',
  'planShare.panel.linkOnce': 'انسخ هذا الرابط الآن. لا تُحفظ إلا بصمته، فلا يمكن عرضه مرة أخرى.',
  'planShare.panel.copy': 'انسخ الرابط',
  'planShare.panel.copied': 'تم النسخ',
  'planShare.panel.included': 'ما يخرج',
  'planShare.panel.withdraw': 'اسحب المشاركة',
  'planShare.panel.withdrawn': 'مسحوبة',
  'planShare.panel.active': 'نشطة',
  'planShare.panel.empty': 'لم يحدث شيء مع هذا الرابط بعد.',
  'planShare.panel.accepted': 'قبِلها',
  'planShare.panel.copies': 'النسخ',
  'planShare.panel.notRecorded':
    'لا يوجد عدّاد مشاهدات ولا قائمة بمن فتح الرابط: هذا التطبيق لا يسجّل من فتح رابطًا.',
  'planShare.panel.invite': 'ادعُ شخصًا واحدًا',
  'planShare.panel.handle': 'معرّفه',
  'planShare.panel.handleHint': 'الاسم الذي يستخدمه في نسخته من التطبيق.',
  'planShare.panel.inviteConfirm': 'تحققت من صاحب هذا المعرّف',
  'planShare.panel.inviteCreate': 'أنشئ الدعوة',
  'planShare.panel.inviteWaiting': 'بانتظار قبوله',
  'planShare.panel.inviteRevoke': 'ألغِ',
  'planShare.panel.inviteAccepted': 'مقبولة',
  'planShare.panel.error': 'لم ينجح ذلك. حاول مرة أخرى.',
  'planShare.action.failed':
    'لم ينجح ذلك. لم يتغيّر شيء - تحقّق من قائمة المشاركات قبل المحاولة مرة أخرى.',
  'planShare.panel.loadFailed': 'تعذّرت قراءة مشاركاتك.',

  // ── مشاركة الخطة: صفحة القارئ ───────────────────────────────────────────────────────────────
  'planShare.view.publishedAt': 'شورِكت في {date}',
  'planShare.view.mode.plan': 'الخطة',
  'planShare.view.mode.countdown': 'العدّ التنازلي فقط',
  'planShare.view.blocks': 'الكتل',
  'planShare.view.dailyTarget': '{minutes} دقيقة يوميًا',
  'planShare.view.noBlocks': 'لا توجد كتل في هذه الخطة بعد.',
  'planShare.view.completion':
    'أُنجز {done} من {total, plural, zero {# دروس} one {درس واحد} two {درسين} few {# دروس} many {# درسًا} other {# درس}}',
  'planShare.view.coverage':
    'تمت تغطية {percent}% ({covered} من {total, plural, zero {# وحدات} one {وحدة واحدة} two {وحدتين} few {# وحدات} many {# وحدة} other {# وحدة}})',
  'planShare.view.coverageUnknown': 'التغطية غير معروفة لهذه الخطة بعد.',
  'planShare.view.coverageNotPrediction': 'التغطية هي ما أُنجز، وليست توقعًا.',
  'planShare.view.exam': 'تاريخ الاختبار',
  'planShare.view.daysRemaining':
    'بقي {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}',
  'planShare.view.minimal': 'هذه الخطة كتلة واحدة بلا هدف يومي.',
  'planShare.view.anyoneWithLink': 'أي شخص لديه هذا الرابط يستطيع فتح هذه الصفحة.',
  'planShare.view.excluded': 'مستبعَد',
  'planShare.view.excludedNote': 'اختار المالك استبعاد هذه الأشياء من الرابط.',
  'planShare.view.readOnly':
    'أنت تقرأ. لا شيء تفعله هنا يغيّر خطة المالك، وهو لا يستطيع رؤية أنك فتحته.',
  'planShare.view.missing': 'هذا الرابط غير متاح.',
  'planShare.view.missingBody': 'قد يكون مسحوبًا، أو لم يكن موجودًا قط. اطلب رابطًا جديدًا ممن شاركه.',

  // ── مشاركة الخطة: الحقول التي يمكن استبعادها ───────────────────────────────────────────────
  'planShare.field.noteText': 'نص الملاحظات',
  'planShare.field.cardContents': 'محتوى البطاقات',
  'planShare.field.answerHistory': 'سجل الإجابات',
  'planShare.field.lapseCounts': 'عدد التعثّرات',
  'planShare.field.deviceIds': 'الأجهزة',
  'planShare.field.otherPlans': 'خطط أخرى',
  'planShare.field.learnerNames': 'أسماء المتعلمين',
  'planShare.field.viewerCounts': 'من فتحه',
  'planShare.field.examDate': 'تاريخ الاختبار',
  'planShare.field.dayTargets': 'الأهداف اليومية',
  'planShare.field.title': 'عنوان الخطة',
  'planShare.field.blockTitles': 'عناوين الكتل',
  'planShare.field.completionTotals': 'إجماليات الإنجاز',
  'planShare.field.courseName': 'اسم المقرر',
  'planShare.field.daysRemaining': 'الأيام المتبقية',
  'planShare.field.coverage': 'التغطية',
  'planShare.field.publishedAt': 'تاريخ المشاركة',

  // ── مشاركة الخطة: قبول الدعوة ──────────────────────────────────────────────────────────────
  'planShare.accept.title': 'دعوة إلى خطة مشتركة',
  'planShare.accept.body':
    'القبول يضيفك إلى الخطة التي يعرضها هذا الرابط. لا يُنسخ شيء حتى يسمح المالك.',
  'planShare.accept.action': 'اقبل الدعوة',
  'planShare.accept.done': 'تم القبول. يمكنك فتح الصفحة المشتركة الآن.',
  'planShare.accept.wrongAccount': 'هذه الدعوة لحساب آخر. سجّل الدخول بالحساب الذي خُصصت له الدعوة.',
  'planShare.accept.notFound': 'هذه الدعوة غير متاحة.',
  'planShare.accept.notPending':
    'هذه الدعوة لم تعد مفتوحة: قد تكون انتهت صلاحيتها أو سُحبت أو قُبلت بالفعل.',
  'planShare.accept.failed': 'لم نتمكن من قبول هذه الدعوة. حاول مرة أخرى.',

  // ── الترحيب بمساحة عمل مشتركة (LIB-2) ──────────────────────────────────────────────────────
  'workspaceWelcome.title': 'أنت الآن في {workspace}',
  'workspaceWelcome.invitedBy': '{inviter} دعاك بصفة {role}.',
  'workspaceWelcome.role.canEdit': 'يمكنك القراءة والتحرير هنا، وتعديلاتك مرئية للآخرين.',
  'workspaceWelcome.role.canComment':
    'يمكنك القراءة والتعليق هنا، دون تحرير. تعليقاتك مرئية للأعضاء.',
  'workspaceWelcome.role.guest': 'ترى فقط ما شورك معك، ولا ترى بقية مساحة العمل.',
  'workspaceWelcome.sees': 'ما تراه مساحة العمل عنك: اسم العرض، وتعليقاتك، وحضورك فقط إن شغّلته.',
  'workspaceWelcome.aiOn': 'الذكاء الاصطناعي مفعّل في مساحة العمل هذه، فما تسأله يصبح جزءًا منها.',
  'workspaceWelcome.aiOff': 'الذكاء الاصطناعي معطّل في مساحة العمل هذه.',
  'workspaceWelcome.attachments': 'المرفقات مشتركة مع الأعضاء الذين يستطيعون قراءة الصفحة.',
  'workspaceWelcome.checklist.title': 'ثلاثة أشياء للتجربة',
  'workspaceWelcome.checklist.open': 'افتح صفحة',
  'workspaceWelcome.checklist.comment': 'اترك تعليقًا',
  'workspaceWelcome.checklist.inviteNobody': 'لا تدعُ أحدًا: مساحة العمل هذه ليست لك لتملأها',
  'workspaceWelcome.dismiss': 'أخفِ هذه القائمة',
  'workspaceWelcome.dismissNote': 'لا تعود، على هذا الجهاز أو غيره.',
  'workspaceWelcome.nothingCreated': 'لم يُنشأ لك شيء: لا صفحة نموذجية ولا مجموعة بطاقات.',
  'workspaceWelcome.members': 'الأعضاء والأدوار',
  'workspaceWelcome.skipToContent': 'تجاوز إلى المحتوى',
  'workspaceWelcome.loadFailed': 'تعذّرت قراءة مساحة العمل هذه.',
  'workspaceWelcome.tokenMissing': 'رابط الدعوة هذا ناقص. اطلب رابطًا جديدًا.',
  'workspaceWelcome.dismissFailed': 'تعذّر إخفاء القائمة. حاول مرة أخرى.',
  'workspaceWelcome.memberRole.owner': 'المالك',
  'workspaceWelcome.memberRole.admin': 'المشرف',
  'workspaceWelcome.memberRole.editor': 'المحرر',
  'workspaceWelcome.memberRole.member': 'عضو',
  'workspaceWelcome.memberRole.commenter': 'المعلّق',
  'workspaceWelcome.memberRole.viewer': 'القارئ',
  'workspaceWelcome.memberRole.guest': 'ضيف',
  'workspaceWelcome.memberRole.teacher': 'المعلم',
  'workspaceWelcome.memberRole.assistant': 'المساعد',
  'sharedChannels.title': 'المواد المشتركة',
  'sharedChannels.subtitle':
    'شارك بطاقات دراسية برابط. عند نشر تحديث، يدمج كل من يتابعه التغيير دون أن يفقد ملاحظاته أو تقدمه أو جدولته.',
  'sharedChannels.planLink': 'شارك خطة دراسة برابط واحد',
  'sharedDetail.loadingTitle': 'جارٍ تحميل القناة',
  'sharedDetail.loading': 'جارٍ التحميل…',
  'sharedDetail.notFoundTitle': 'القناة غير موجودة',
  'sharedDetail.noId': 'لم يُحدَّد معرّف للقناة.',
  'sharedDetail.notFound': 'هذه القناة ليست مستضافة هنا ولا ضمن اشتراكاتك.',
  'sharedDetail.readFailed.what': 'هذه القناة',
  'sharedDetail.readFailedTitle': 'تعذّرت قراءة هذه القناة',
  'sharedDetail.hostedHere': 'مستضافة هنا',
  'sharedDetail.by': 'بواسطة {handle}',
  'sharedDetail.currentItems': 'العناصر الحالية ({count})',
  'sharedDetail.showingFirst':
    'تُعرض أول {shown} من {total, plural, zero {لا عناصر} one {عنصر واحد} two {عنصرين} few {# عناصر} many {# عنصرًا} other {# عنصر}}.',
  'sharedDetail.versionHistory': 'سجل الإصدارات ({count})',
  'sharedDetail.currentTag': '(الحالي)',
  'sharedDetail.noChangelog': 'لا يوجد سجل تغييرات',
  'sharedDetail.itemsCount':
    '{count, plural, zero {لا عناصر} one {عنصر واحد} two {عنصران} few {# عناصر} many {# عنصرًا} other {# عنصر}}',
  'sharedDetail.moreItems':
    '…و{count, plural, zero {لا شيء آخر} one {واحد آخر} two {اثنان آخران} few {# أخرى} many {# أخرى} other {# أخرى}}',
  'sharedDetail.backToShared': 'العودة إلى المواد المشتركة',

  // ── تلميحات البدء (ONB-1) ──────────────────────────────────────────────────────────────────
  'onboardingTips.replay': 'اعرض التلميح مرة أخرى',
  'onboardingTips.reset': 'أعد ضبط كل التلميحات',
  'onboardingTips.resetBody': 'تعود كل التلميحات التي أخفيتها. لا يتغير شيء آخر.',
  'onboardingTips.silence': 'أخفِ هذا التلميح نهائيًا',
  'onboardingTips.silenced': 'مخفي نهائيًا',
  'onboardingTips.loadFailed': 'تعذّرت قراءة تلميحاتك.',

  // ── تحديد الموضع (ONB-1) ──────────────────────────────────────────────────────────────────
  'placement.title': 'ابدأ من حيث أنت',
  'placement.body':
    'اختبار قصير يمكن أن يبدأك من موضع متقدم بدل الدرس الأول. الاختبار اختياري، والتجاوز يبدأ من الدرس الأول.',
  'placement.start': 'خُذ الاختبار القصير',
  'placement.skip': 'ابدأ من الدرس الأول',
  'placement.item': 'السؤال {n} من {total}',
  'placement.result.title': 'تبدأ من {unit}',
  'placement.result.open': 'افتح المقرر',
  'placement.noBank': 'لا توجد أسئلة في هذا المقرر لتحديد موضعك بعد، فتبدأ من الدرس الأول.',
  'placement.already': 'حُدّد موضعك في {unit} بتاريخ {date}.',
  'placement.retake': 'يمكنك إعادة الاختبار بعد {date}.',
}
