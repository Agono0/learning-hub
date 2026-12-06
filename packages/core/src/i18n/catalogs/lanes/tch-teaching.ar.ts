export const ar: Record<string, string> = {
  'tch.title': 'كيف يعلّم هذا المساق',
  'tch.subtitle':
    'نظام التعليم يغيّر ما تفعله الجلسة — ترتيبها وحجمها والبطاقات التي تعرضها — لا ما تقوله الصفحة فقط.',
  'tch.loading': 'جارٍ قراءة نظام تعليم المساق',
  'tch.error': 'تعذّر تحميل نظام التعليم. حاول مرة أخرى.',
  'tch.system': 'نظام التعليم',
  'tch.default': 'افتراضي التطبيق',
  'tch.changes': 'ما يغيّره',
  'tch.evidence': 'الأدلة',
  'tch.caveat': 'تحفّظ',
  'tch.resolved': 'ما ستفعله جلستك القادمة',
  'tch.why': 'حدّده',
  'tch.default.layer': 'افتراضي التطبيق',
  'tch.system.layer': 'نظام تعليم المساق',
  'tch.course.layer': 'المساق',
  'tch.profile.layer': 'ملفك',
  'tch.override.layer': 'اختيارك أنت',
  'tch.mine.title': 'تكييفك لهذا المساق',
  'tch.mine.hint':
    'أنت وحدك من يضبطه، وأنت وحدك من يراه. وهو يتقدّم على اختيار المساق عند الاختلاف.',
  'tch.mine.applyProfile': 'تطبيق هذا على جلساتي',
  'tch.mine.sessionLimit': 'بطاقات في الجلسة',
  'tch.mine.newItems': 'بطاقات جديدة في الجلسة (فارغ: حدّ الجلسة)',
  'tch.mine.order': 'الترتيب',
  'tch.mine.order.default': 'اتّبع المساق',
  'tch.mine.recognition': 'السماح ببطاقات الاختيار من متعدد',
  'tch.save': 'حفظ',
  'tch.saved': 'تم الحفظ',
  'tch.clear': 'استخدم افتراضي المساق',
  'tch.cleared': 'رجعت إلى افتراضي المساق',
  'tch.rejected.title': 'غير مطروح، والسبب',
  'tch.heuristic': 'قاعدة تقديرية، لا نتيجة صفية.',
  'tch.onlySelf': 'لا يستطيع مالك المساق رؤية هذا أو ضبطه أبدًا.',

  'tch.session.system': 'هذه الجلسة تتبع: {system}',
  'tch.session.default': 'هذه الجلسة تتبع افتراضي التطبيق',

  'tch.value.unset': 'غير محدد',
  'tch.value.yes': 'نعم',
  'tch.value.no': 'لا',
  'tch.value.auto': 'تلقائي (طابور التطبيق)',
  'tch.value.blocked': 'بالكتل',
  'tch.value.interleaved': 'مختلط',

  'tch.sys.blocked.label': 'التدريب بالكتل',
  'tch.sys.blocked.blurb':
    'موضوع واحد في كل مرة: تبقى البطاقات مجمّعة حسب المجموعة والدرس بدلًا من أن تختلط.',
  'tch.sys.blocked.changes':
    'ترتيب الجلسة — يعيد تجميع البطاقات في كتل حسب المجموعة (أو الدرس) بدلًا من خلطها',
  'tch.sys.blocked.evidence':
    'Brunmair و Richter (2019)، مجلة Psychological Bulletin (145:1029) — g = 0.42 بشكل عام، و g = 0.34 للرياضيات، و g = -0.39 للمواد اللفظية؛ Rohrer و Taylor (2007)؛ Rohrer وآخرون (2020) d = 0.83',
  'tch.sys.blocked.caveat': 'التجميع في كتل أنسب لمفردات قوائم الكلمات، وغير واضح في النثر.',
  'tch.sys.recall-formats.label': 'صيغ الاستدعاء فقط (بلا اختيار من متعدد)',
  'tch.sys.recall-formats.blurb':
    'تُستبعد بطاقات الاختيار من متعدد من الجلسة، فتُنتج كل إجابة من الذاكرة ولا تُستدعى بالتعرّف.',
  'tch.sys.recall-formats.changes':
    'اختيار البطاقات — تُستبعد بطاقات الاختيار من متعدد من الجلسة تمامًا',
  'tch.sys.recall-formats.evidence':
    'Rowland (2014)، مجلة Psychological Bulletin (140:1432) — صيغ الاستدعاء تتفوّق على التعرّف؛ Adesope وآخرون (2017) g = 0.61؛ Yang وآخرون (2021) g = 0.499 عبر (222 دراسة صفية)',
  'tch.sys.adaptive-new-dose.label': 'جرعة البطاقات الجديدة المتكيّفة',
  'tch.sys.adaptive-new-dose.blurb':
    'عدد البطاقات الجديدة في الجلسة يتبع أداءك الأخير، ويستهدف قرابة 85% إجابات صحيحة.',
  'tch.sys.adaptive-new-dose.changes':
    'تكوين الجلسة — تُحسب جرعة البطاقات التي لم تُرَ من قبل من الدقة الأخيرة',
  'tch.sys.adaptive-new-dose.evidence':
    'Wilson وShenhav وStraccia وCohen (2019)، مجلة Nature Communications (10:4646) — نسبة ~85.87% هي نقطة التعلّم الأسرع لمتعلّمي الانحدار التدريجي (محاكاة، لا تجربة صفية)',
  'tch.sys.adaptive-new-dose.caveat':
    'قاعدة تقديرية. لم تثبت في الصفوف الدراسية، ويجب على التطبيق أن يقول ذلك أينما عرضها.',

  'tch.profile.attention-and-initiation.label': 'جلسة قصيرة، وبطاقات جديدة قليلة',
  'tch.profile.attention-and-initiation.blurb':
    'جلسة لها نهاية معلنة، وعدد قليل من البطاقات التي لم تُرَ. يمكنك رفع أيٍّ منهما بنفسك في أي وقت.',

  'tch.rejected.spaced-repetition.label': 'التكرار المتباعد',
  'tch.rejected.spaced-repetition.reason':
    'هو المحرّك نفسه (FSRS-6 مع الاحتفاظ لكل مجموعة وسقف الفواصل). المساق الذي "يختاره" يتصرّف تمامًا مثل أي مساق آخر.',
  'tch.rejected.expanding-intervals.label': 'الفواصل المتمددة',
  'tch.rejected.expanding-intervals.reason':
    'نتيجة سلبية محسومة: الجداول المتمددة والمتساوية والمتقلّصة لم تختلف فيما بينها (Karpicke وBauernschmidt 2011)، ومفتاح التشغيل لن يفعل سوى إضعاف FSRS.',
  'tch.rejected.retrieval-practice.label': 'ممارسة الاسترجاع',
  'tch.rejected.retrieval-practice.reason':
    'كل مراجعة في هذا التطبيق هي محاولة استرجاع أصلًا. والأداة الحقيقية الوحيدة هي جهد الاسترجاع، وهي متاحة ضمن نظام صيغ الاستدعاء فقط.',
  'tch.rejected.dual-coding.label': 'الترميز المزدوج',
  'tch.rejected.dual-coding.reason':
    'نظرية في التمثيل ليس لها حجم أثر تدخّل خاص بها؛ والتطبيق يدعم الصور وبطاقات الإخفاء والرسم أصلًا. لا يوجد فرق على مستوى الجلسة يُعرض.',
  'tch.rejected.desirable-difficulty.label': 'الصعوبة المرغوبة',
  'tch.rejected.desirable-difficulty.reason':
    'مبدأ وليس تقنية: لا يملك محتوى تشغيليًا خاصًا به، وتنبؤاته ليست متّسقة (الخلط يفيد الرياضيات ويضرّ قوائم الكلمات).',
  'tch.rejected.generation-effect.label': 'أثر التوليد',
  'tch.rejected.generation-effect.reason':
    'مكرّر لأثر الاختبار ولسلّم التوليد القائم؛ إنتاج الإجابة من تلميح هو ما تقيسه ممارسة الاسترجاع أصلًا.',
  'tch.rejected.pretesting.label': 'الاختبار القبلي / التوليد مع الخطأ',
  'tch.rejected.pretesting.reason':
    'محل خلاف: الاختبار البعدي (d = 0.74) تفوّق على الاختبار القبلي (d = 0.35)، وكان الوحيد الذي انتقل أثره (Latimier وآخرون 2021). يبقى متاحًا بوصفه وضع الاختبار القبلي في الطابور نفسه، لا بوصفه ادعاءً.',
  'tch.rejected.feedback-timing.label': 'التغذية الراجعة المؤجّلة',
  'tch.rejected.feedback-timing.reason':
    'مفتاح مُسبق لكل مجموعة (`decks.delayed_feedback`) يحترمه مسار المراجعة؛ جعله نظام مساق سيكرّره.',
}
