/**
 * State-message keys (m1): sentences a component keeps in state and renders into a callout, a
 * status line or a hint, found by the state-setter literal scan (#2884 follow-up). Add this lane's
 * keys here, in both locales, and nowhere else.
 *
 * The element-interactivity studio's own copy sits here as well (#3452): that screen registers this
 * lane for its words, so its panel labels, slider captions and toasts belong in this file rather
 * than in a second lane the same screen would have to load.
 */
export const ar: Record<string, string> = {
  'm1.operator.workspaceListUnreadable': 'تعذّرت قراءة قائمة مساحات العمل.',
  'm1.operator.workspaceUnreadable': 'تعذّر على لوحة التحكم قراءة مساحة العمل هذه.',
  'm1.operator.actionFailed': 'تعذّر تشغيل الإجراء.',
  'm1.comments.threadNotRestored': 'تعذّرت إعادة هذا النقاش. لم يتغير شيء.',
  'm1.comments.threadNotDeleted': 'تعذّر حذف هذا النقاش. لم يتغير شيء.',
  'm1.links.pageNotCreated': 'تعذّر إنشاء تلك الصفحة. قد توجد صفحة بهذا العنوان بالفعل.',
  'm1.share.channelUnhosted':
    'لم يعد هذا المركز يستضيف تلك القناة. يحتفظ المشتركون الحاليون بنسخهم.',
  'm1.share.hostedChannelUnreadable': 'تعذّرت قراءة القناة المستضافة.',
  'm1.share.noWebAddress': 'ليس لهذه النافذة عنوان ويب لجلب القناة منه.',
  'm1.share.channelNotFound': 'لم يُعثر على تلك القناة لدى مضيفها.',
  'm1.study.listNotChecked': 'تعذّر فحص القائمة. اعرضها مرة أخرى وأعد المحاولة.',
  'common.copy.failed': 'تعذّر النسخ. حدّد النص وانسخه بنفسك.',

  // ---- the calendar feed panel's validation refusal and the share dialog's two failures ----
  'm1.calendar.nameAndUrlRequired': 'أدخل اسمًا للتقويم ورابط تغذيته الذي يبدأ بـ https.',
  'm1.share.settingsNotLoaded': 'تعذّر تحميل إعدادات المشاركة.',
  'm1.share.changeNotSaved': 'لم يُحفظ هذا التغيير. لم يتغيّر شيء.',
  // ---- شاشة تفاعل العناصر (#3452): كل لوحة وتسمية منزلق وسطر حالة ورسالة عابرة. الرسائل العابرة
  // نص يُحفظ في الحالة، وهو أصل هذه القناة؛ ونصوص اللوحات تنضم إليها هنا لأن هذه هي القناة التي
  // تسجّلها الشاشة لكلماتها أصلًا. ----
  'm1.interactivity.title': 'ورشة المجموعات والمراحل',
  'm1.interactivity.credit':
    'جون سويلر (1988، 2011) نظرية الحمل المعرفي • بولوك وآخرون (2002) سقالات العناصر المعزولة • باس (1992) الكفاءة',
  'm1.interactivity.domainSuite': 'مجموعة المجال:',
  'm1.interactivity.resetProgress': 'أعِد التقدّم',
  'm1.interactivity.tab.topology': 'بنية التفاعل والحمل',
  'm1.interactivity.tab.scaffold': 'بوتقة العناصر المعزولة',
  'm1.interactivity.tab.efficiency': 'تشخيص كفاءة باس',
  'm1.interactivity.tab.deck':
    '{count, plural, zero {مجموعة FSRS المفكّكة} one {مجموعة FSRS المفكّكة (# بطاقة)} two {مجموعة FSRS المفكّكة (# بطاقتين)} few {مجموعة FSRS المفكّكة (# بطاقات)} many {مجموعة FSRS المفكّكة (# بطاقة)} other {مجموعة FSRS المفكّكة (# بطاقة)}}',
  'm1.interactivity.graph.title': 'رسم التفاعل البنيوي',
  'm1.interactivity.graph.body':
    'العناصر مترابطة بحواف سببية وتغذيرية وتقييدية. انقر أي عنصر أو حافة لفحصه.',
  'm1.interactivity.graph.density': 'الكثافة: {value}',
  'm1.interactivity.perturb.inject': 'أدخل اضطرابًا في النظام:',
  'm1.interactivity.inspector.title': 'المفتّش والتفكيك المعرفي',
  'm1.interactivity.mastered': 'متقَن',
  'm1.interactivity.unmastered': 'غير متقَن',
  'm1.interactivity.inspector.definition': 'التعريف الذرّي المعزول:',
  'm1.interactivity.inspector.complexity': 'التعقيد الجوهري:',
  'm1.interactivity.coupled': 'مقترن',
  'm1.interactivity.pending': 'قيد الانتظار',
  'm1.interactivity.inspector.coupling': 'قوة الاقتران:',
  'm1.interactivity.inspector.empty':
    'اختر أي عقدة أو حافة تفاعل على اليسار لفحص تعقيدها المعرفي.',
  'm1.interactivity.compare.title': 'الحمل عند المبتدئ مقابل الخبير المُجزَّأ:',
  'm1.interactivity.compare.novice': 'مخطّط المبتدئ',
  'm1.interactivity.compare.expert': 'الخبير المُجزَّأ',
  'm1.interactivity.compare.load':
    '{count, plural, zero {الحمل: لا أجزاء} one {الحمل: جزء واحد} two {الحمل: جزءان} few {الحمل: # أجزاء} many {الحمل: # جزءًا} other {الحمل: # جزء}}',
  'm1.interactivity.compare.overloadYes': 'الحمل الزائد: نعم',
  'm1.interactivity.compare.overloadNo': 'الحمل الزائد: لا',
  'm1.interactivity.scaffold.title': 'سقالة العناصر المعزولة بثلاث مراحل (بولوك وآخرون، 2002)',
  'm1.interactivity.scaffold.body':
    'يتجاوز المبتدئون حدود الذاكرة العاملة بإتقان كل عنصر على حدة أولًا، ثم الاقترانات الثنائية، وأخيرًا التتاليات النظامية الكاملة.',
  'm1.interactivity.scaffold.current': 'المرحلة الحالية: {phase}',
  'm1.interactivity.phase.isolated': 'العناصر المعزولة',
  'm1.interactivity.phase.pairwise': 'الاقتران الثنائي',
  'm1.interactivity.phase.systemic': 'التركيب النظامي',
  'm1.interactivity.phase1.goal': 'هدف المرحلة الأولى:',
  'm1.interactivity.phase1.body':
    'إتقان كل مفهوم مكوّن في عزلة تامة. تُفصل حواف التفاعل مؤقتًا لإبقاء الحمل الجوهري دون سعة الذاكرة العاملة.',
  'm1.interactivity.phase2.goal': 'هدف المرحلة الثانية:',
  'm1.interactivity.phase2.body':
    'بعد أن تصلّبت التعريفات الذرّية إلى تمثيلات ذهنية، تعلّم ديناميكيات التفاعل الثنائي بين العناصر المترابطة.',
  'm1.interactivity.phase3.goal': 'هدف المرحلة الثالثة:',
  'm1.interactivity.phase3.body':
    'ادمج كل العناصر في نموذج ذهني نظامي موحّد، وتوقّع التموجات المتتالية متعددة الخطوات الناتجة عن اضطرابات النظام.',
  'm1.interactivity.needsReview': 'يحتاج مراجعة',
  'm1.interactivity.review': 'راجع',
  'm1.interactivity.challenge': 'تحدي الاضطراب: {name}',
  'm1.interactivity.synthesized': 'مُركَّب',
  'm1.interactivity.needsAnalysis': 'يحتاج تحليلًا',
  'm1.interactivity.context': 'سياق الاضطراب:',
  'm1.interactivity.eff.title': 'محاكي الكفاءة التعليمية',
  'm1.interactivity.eff.body':
    'اضبط جهدك الذهني الذاتي (مقياس باس التساعي) وأداءك في الاختبار لحساب الكفاءة آنيًا.',
  'm1.interactivity.eff.effort': 'الجهد الذهني الذاتي (R):',
  'm1.interactivity.eff.effort1': '١: جهد أدنى',
  'm1.interactivity.eff.effort5': '٥: جهد متوسط',
  'm1.interactivity.eff.effort9': '٩: حمل زائد أقصى',
  'm1.interactivity.eff.performance': 'أداء المهمة الموضوعي (P):',
  'm1.interactivity.eff.perf0': '٠٪: فشل تام',
  'm1.interactivity.eff.perf50': '٥٠٪: متوسط',
  'm1.interactivity.eff.perf100': '١٠٠٪: ثبات بلا خلل',
  'm1.interactivity.eff.zEffort': 'الجهد المعياري (Z_R):',
  'm1.interactivity.eff.zPerformance': 'الأداء المعياري (Z_P):',
  'm1.interactivity.eff.efficiency': 'الكفاءة التعليمية (E):',
  'm1.interactivity.diag.title': 'تغذية راجعة تشخيصية من علم الإدراك',
  'm1.interactivity.diag.state': 'الحالة:',
  'm1.interactivity.class.optimal': 'أتمتة مثلى',
  'm1.interactivity.class.overload': 'حمل معرفي زائد',
  'm1.interactivity.class.underEngaged': 'تفاعل منخفض',
  'm1.interactivity.class.effortful': 'إتقان مجهِد',
  'm1.interactivity.class.efficient': 'تعلّم فعّال',
  'm1.interactivity.diag.optimal.label': 'أداء عالٍ بجهد ذهني منخفض:',
  'm1.interactivity.diag.optimal.body':
    'أتمتة مخطّط ممتازة. جُزّئت المكوّنات إلى بنى كلية في الذاكرة طويلة المدى، وتحرّرت الذاكرة العاملة للنقل الإبداعي.',
  'm1.interactivity.diag.overload.label': 'جهد ذهني عالٍ بأداء دون المتوسط:',
  'm1.interactivity.diag.overload.head': 'تجاوزت الذاكرة العاملة حدّها. عُد إلى',
  'm1.interactivity.diag.overload.phase': 'المرحلة الأولى: العناصر المعزولة',
  'm1.interactivity.diag.overload.tail': 'فورًا لتجنّب الشلل المعرفي.',
  'm1.interactivity.diag.under.label': 'جهد منخفض بأداء منخفض:',
  'm1.interactivity.diag.under.body':
    'رُصد انخفاض في التفاعل. ارفع جاذبية التحدي أو سلّم الاستدعاء بالتوليد النشط.',
  'm1.interactivity.diag.effortful.label': 'أداء عالٍ بجهد عالٍ:',
  'm1.interactivity.diag.effortful.body':
    'تحقّق الإتقان النظامي، لكن تثبيت المخطّط ما زال جاريًا. الاستدعاء المتباعد الإضافي سيؤتمت الجزء.',
  'm1.interactivity.diag.efficient.label': 'كفاءة متوازنة:',
  'm1.interactivity.diag.efficient.body':
    'منطقة تعلّم مثمرة. الحمل الجوهري يوازي المتاح الحالي في الذاكرة العاملة.',
  'm1.interactivity.diag.reference': 'المرجع:',
  'm1.interactivity.deck.title':
    '{count, plural, zero {مجموعة الاستقرار المفكّكة FSRS-6} one {مجموعة الاستقرار المفكّكة FSRS-6 (# بطاقة)} two {مجموعة الاستقرار المفكّكة FSRS-6 (# بطاقتين)} few {مجموعة الاستقرار المفكّكة FSRS-6 (# بطاقات)} many {مجموعة الاستقرار المفكّكة FSRS-6 (# بطاقة)} other {مجموعة الاستقرار المفكّكة FSRS-6 (# بطاقة)}}',
  'm1.interactivity.deck.body':
    'استقرار البطاقة S_0 يُقاس بكفاءة تجزئة المخطّط (بولوك وآخرون، 2002).',
  'm1.interactivity.deck.copy': 'انسخ JSON المجموعة',
  'm1.interactivity.deck.solution': 'الحل:',
  'm1.interactivity.toast.mastered': 'تم التحقق من إتقان العنصر الذرّي. الحمل الجوهري معزول.',
  'm1.interactivity.toast.incorrect': 'غير صحيح. راجع التعريف الذرّي قبل الاقتران.',
  'm1.interactivity.toast.coupled': 'استُوعب الاقتران التفاعلي الثنائي.',
  'm1.interactivity.toast.misconception':
    'رُصد خلل في فهم الاقتران. افحص وصف التفاعل السببي.',
  'm1.interactivity.toast.synthesized': 'تحقّق ثبات التتالية النظامية الكاملة. جُزّئ المخطّط.',
  'm1.interactivity.toast.predictFailed':
    'فشل توقّع اضطراب النظام. تتبّع حواف التغذية الراجعة العابرة.',
  'm1.interactivity.toast.reset': 'أُعيدت جلسة السقالة إلى المرحلة الأولى: العناصر المعزولة.',
  'm1.interactivity.toast.copied': 'نُسخ JSON المجموعة المفكّكة إلى الحافظة!',
  'm1.interactivity.toast.perturbed': 'أُدخل اضطراب على {element}! راقب تموّج التتالية.',
}
