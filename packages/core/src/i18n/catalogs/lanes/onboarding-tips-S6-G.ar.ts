/**
 * Section 6 slice G (SET-3, SET-4): simple mode strings, the shared flow frame, and the six
 * onboarding-tip settings with the arena tip card's own wording. Keys are unique across the catalog.
 */
export const ar: Record<string, string> = {
  'tips.section.title': 'نصائح البداية',
  'tips.section.scope':
    'هذه الاختيارات خاصة بهذا الجهاز. وهي منفصلة عن إجراء إعادة الضبط في الصفحات الأخرى.',
  'tips.preview': 'معاينة',
  'tips.option.short': 'مختصر',
  'tips.option.detailed': 'مفصّل',
  'tips.option.none': 'بلا حركة',
  'tips.option.fade': 'تلاشٍ',
  'tips.option.on': 'مفعّل',
  'tips.option.off': 'متوقف',
  'tips.option.skip': 'تخطي',
  'tips.option.later': 'لاحقًا',
  'tips.wording.label': 'أسلوب صياغة نصائح البداية',
  'tips.wording.description': 'المختصر يذكر فكرة واحدة. والمفصّل يشرحها.',
  'tips.replay.label': 'خيار إعادة عرض نصائح البداية',
  'tips.replay.description': 'عند التفعيل يظهر زر في شاشة النصائح يعرضها مرة أخرى.',
  'tips.motion.label': 'أسلوب حركة نصائح البداية',
  'tips.motion.description':
    'طريقة ظهور النصيحة على الشاشة. وتتقدم عليها دائمًا خاصية تقليل الحركة.',
  'tips.audio.label': 'خيار الصوت في نصائح البداية',
  'tips.audio.description': 'قراءة كل نصيحة بصوت جهازك. متوقف افتراضيًا.',
  'tips.resetWording.label': 'صياغة إعادة ضبط نصائح البداية',
  'tips.resetWording.description': 'طريقة وصف إجراء «عرض النصائح مجددًا».',
  'tips.skipWording.label': 'صياغة رابط تخطي البداية',
  'tips.skipWording.description': 'سمِّ زر التخطي «تخطي» أو «لاحقًا». التخطي لا يفقدك شيئًا.',
  'tips.reset.action': 'عرض النصائح مجددًا',
  'tips.reset.short': 'يعرض النصائح مرة أخرى.',
  'tips.reset.detailed':
    'يعرض كل نصيحة مرة أخرى عند فتح شاشتها في المرة القادمة. تبقى إعداداتك الأخرى كما هي، ولا يُطلب منك تأكيد.',
  'tips.reset.done': 'ستظهر النصائح مرة أخرى.',
  'tips.reset.options': 'استعادة خيارات النصائح',
  'tips.reset.optionsDone': 'عادت خيارات النصائح إلى قيمها الافتراضية.',
  'tips.skip.skip': 'تخطي',
  'tips.skip.later': 'لاحقًا',
  'tips.back': 'السابق',
  'tips.next': 'التالي',
  'tips.replayButton': 'كيف تعمل الحلبة',
  'tips.arena.finish': 'ادخل الحلبة',
  'tips.arena.region': 'نصائح الحلبة',
  'tips.duel.title': 'طابور مراجعتك على شكل مبارزة',
  'tips.duel.short': 'الحلبة تعطيك بطاقاتك المستحقة.',
  'tips.duel.detailed':
    'تعطيك الحلبة البطاقات المستحقة نفسها التي تعطيك إياها جلسة المراجعة العادية. كل تقدير تمنحه هنا مراجعة حقيقية: الجدولة والسلاسل والإتقان تتحدث كالمعتاد تمامًا.',
  'tips.boss.detailed':
    'الجولات التي تضم 15 تحديًا فأكثر تواجه زعيمًا يتصاعد عبر ثلاث مراحل كلما نقصت صحته. ويغير معدّل يومي القواعد كل يوم، ودائمًا يعرض شريط البوابة التغيير الفعال.',
  'tips.guardian.title': 'حارس واحد يمثل الجلسة كلها',
  'tips.guardian.short': 'شريط صحته هو بطاقاتك المتبقية.',
  'tips.guardian.detailed':
    'للحارس نقطة صحة واحدة عن كل تحدٍّ متبقٍ في هذه الجلسة، فشريطه هو التقدم نفسه الذي تعرضه جلستك العادية. ويتناوب ثلاثة حراس: الحارس الأساسي هو خط الأساس، والمدرّع يتصدّر بصفائح تصد الضربات، والخفي يفلت في كل جولة ثالثة. ولا يغير أي منهم ما تكسبه المراجعة.',
  'tips.crit.title': 'الإجابات السريعة الواثقة ضربة قاضية',
  'tips.crit.short': 'إجابة صحيحة في نحو أربع ثوانٍ تُحتسب ضربة قاضية.',
  'tips.crit.detailed':
    'الإجابة الصحيحة في أربع ثوانٍ أو أقل تُحتسب ضربة قاضية وتأخذ من الحارس أكثر. والإجابات الصحيحة الأبطأ تبقى مراجعات كاملة، لكنها تضرب ضربة عادية.',
  'tips.shield.title': 'الدرع يتلقى الهجوم المضاد',
  'tips.shield.short': 'الخطأ يصيب درعك قبل تقدمك.',
  'tips.shield.detailed':
    'كل خطأ يتيح للحارس هجومًا مضادًا، ودرعك يمتص ذلك قبل أن يصل شيء إلى تقدمك. وكل ثالث إجابة صحيحة متتالية تصلح درعًا واحدًا، فتسلسل نظيف يبقيك محميًا.',
  'tips.boss.title': 'الجولات الطويلة تنتهي بزعيم',
  'tips.boss.short': 'الجولات التي تضم 15 تحديًا فأكثر تواجه زعيمًا.',
  'cognitive.gate.hidden': 'الوضع البسيط يخفي الإعدادات المتقدمة. ويظل البحث يجدها.',
  'cognitive.gate.show': 'إيقاف الوضع البسيط',
  'cognitive.flow.back': 'السابق',
  'cognitive.flow.next': 'التالي',
  'cognitive.flow.progress': 'التقدم',
}
