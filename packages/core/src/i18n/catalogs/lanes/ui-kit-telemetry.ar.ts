/**
 * Arabic half of the `ui-kit-telemetry` lane: the shared kit's three telemetry components under
 * apps/web/src/ui. Written by the agent that added the lane, not by a native reviewer; a native
 * read is requested on the pull request before it merges.
 *
 * Keys mirror ui-kit-telemetry.ts one for one.
 */
export const ar: Record<string, string> = {
  'ui.kit.cognitive-load.title': 'قياس الحمل المعرفي',
  'ui.kit.cognitive-load.subtitle': 'مؤشر سعة الذاكرة العاملة عند سويلر',
  'ui.kit.cognitive-load.total-bandwidth': 'إجمالي النطاق',
  'ui.kit.cognitive-load.zone-optimal': 'نطاق التدفق الأمثل',
  'ui.kit.cognitive-load.zone-underload': 'تحدٍّ منخفض / حمل ناقص',
  'ui.kit.cognitive-load.zone-overload': 'حمل معرفي زائد',
  'ui.kit.cognitive-load.zone-optimal-note':
    'نطاق الذاكرة العاملة مهيأ لبناء المخططات طويلة المدى.',
  'ui.kit.cognitive-load.zone-underload-note':
    'المادة تفتقر إلى الاحتكاك الكافي؛ فكّر في رفع صعوبة التدريب.',
  'ui.kit.cognitive-load.zone-overload-note':
    'سعة الذاكرة العاملة مشبعة؛ فكّر في فاصل استعادة مدته 5 دقائق.',
  'ui.kit.cognitive-load.germane': 'الحمل المولِّد',
  'ui.kit.cognitive-load.intrinsic': 'الحمل الداخلي',
  'ui.kit.cognitive-load.extraneous': 'الحمل الخارجي',
  'ui.kit.cognitive-load.germane-short': 'مولِّد',
  'ui.kit.cognitive-load.intrinsic-short': 'داخلي',
  'ui.kit.cognitive-load.extraneous-short': 'خارجي',
  'ui.kit.cognitive-load.advisory': 'تنبيه:',

  'ui.kit.radar.title': 'المعايرة ما وراء المعرفية',
  'ui.kit.radar.subtitle': 'مؤشر وهم الطلاقة عند كوريات وبيورك · {n} محاولة محللة',
  'ui.kit.radar.calibrated': 'معايَر',
  'ui.kit.radar.brier': 'درجة براير: {value}',
  'ui.kit.radar.confidence-bias': 'انحياز الثقة',
  'ui.kit.radar.over': '+{n}% زيادة',
  'ui.kit.radar.under': '{n}% نقصان',
  'ui.kit.radar.neutral': 'متوازن',
  'ui.kit.radar.bias-over-note': 'المبالغة في توقع نجاح الاستدعاء. خطر مرتفع للتعرف السلبي.',
  'ui.kit.radar.bias-under-note': 'التقليل من التمكّن. أنت تعرف أكثر مما تظن.',
  'ui.kit.radar.bias-balanced-note': 'تقييم ذاتي متوازن.',
  'ui.kit.radar.difficulty': 'الصعوبة المرغوبة',
  'ui.kit.radar.difficulty-escalate': 'الانتقال إلى الإنتاج الحر',
  'ui.kit.radar.difficulty-cue': 'دعم بالتلميحات',
  'ui.kit.radar.difficulty-maintain': 'الإبقاء على التباعد',
  'ui.kit.radar.difficulty-escalate-note': 'الانتقال من التعرف إلى الاستدعاء الحر لكسر الألفة.',
  'ui.kit.radar.difficulty-cue-note': 'تقديم تغذية راجعة إيجابية للاستدعاء لتعزيز الثقة.',
  'ui.kit.radar.difficulty-maintain-note': 'مستوى الاحتكاك الأمثل.',
  'ui.kit.radar.advisory': 'إرشاد ما وراء المعرفي:',
  'ui.kit.radar.status-calibrated': 'حدس معايَر',
  'ui.kit.radar.status-mild-over': 'ثقة زائدة خفيفة',
  'ui.kit.radar.status-fluency': 'وهم الطلاقة (دونينغ-كروغر)',
  'ui.kit.radar.status-under': 'انحياز نقص الثقة',
  'ui.kit.radar.status-calibrated-note': 'ثقتك الذاتية تطابق استدعاءك الفعلي بدقة.',
  'ui.kit.radar.status-mild-over-note': 'الإحساس الذاتي بالمعرفة يتجاوز نجاح الاستدعاء قليلًا.',
  'ui.kit.radar.status-fluency-note': 'الألفة الإدراكية تخدعك لتظن أن المادة متمكَّن منها.',
  'ui.kit.radar.status-under-note': 'الاستدعاء الفعلي أقوى من ثقتك المتوقعة.',

  'ui.kit.calibration-card.title': 'استوديو المعايرة ما وراء المعرفية',
  'ui.kit.calibration-card.subtitle': 'كوريات وبيورك (2005) · {n} حكم تعلّم تم تقييمه',
  'ui.kit.calibration-card.subtitle-deck':
    'كوريات وبيورك (2005) · {n} حكم تعلّم تم تقييمه في {deck}',
  'ui.kit.calibration-card.reset': 'إعادة تعيين المجموعة',
  'ui.kit.calibration-card.brier': 'درجة براير',
  'ui.kit.calibration-card.brier-perfect': '0.0 = مثالي',
  'ui.kit.calibration-card.brier-superior': 'دقة متفوقة',
  'ui.kit.calibration-card.brier-drift': 'انحراف في المعايرة',
  'ui.kit.calibration-card.bias': 'انحياز الاستبطان',
  'ui.kit.calibration-card.overconfident': 'ثقة زائدة',
  'ui.kit.calibration-card.underconfident': 'ثقة ناقصة',
  'ui.kit.calibration-card.well-calibrated': 'معايَرة جيدة',
  'ui.kit.calibration-card.mean-jol': 'متوسط تقدير JOL',
  'ui.kit.calibration-card.predicted-retention': 'الاحتفاظ المتوقع',
  'ui.kit.calibration-card.empirical-recall': 'الاستدعاء الفعلي',
  'ui.kit.calibration-card.actual-score': 'النتيجة الفعلية',
  'ui.kit.calibration-card.curve': 'منحنى المعايرة (الثقة مقابل الاستدعاء)',
  'ui.kit.calibration-card.curve-ideal': 'المثالي = خط متقطع بزاوية 45°',
  'ui.kit.calibration-card.curve-over': 'ثقة زائدة (وهم الطلاقة)',
  'ui.kit.calibration-card.curve-under': 'ثقة ناقصة (تمكّن خفي)',
  'ui.kit.calibration-card.axis-x': 'س: الثقة المتوقعة (JOL)',
  'ui.kit.calibration-card.axis-y': 'ص: دقة الاستدعاء الفعلية',
  'ui.kit.calibration-card.protocol': 'بروتوكول الصعوبة المرغوبة',
  'ui.kit.calibration-card.recommended-mode': 'الوضع الموصى به:',
  'ui.kit.calibration-card.mode-escalate': 'الانتقال إلى الإنتاج الحر',
  'ui.kit.calibration-card.mode-maintain': 'الإبقاء على التباعد القياسي',
  'ui.kit.calibration-card.mode-cue': 'الدعم بالتلميحات',
  'ui.kit.calibration-card.drill': 'فحص معايرة مباشر',
  'ui.kit.calibration-card.drill-card': 'بطاقة #{n}',
  'ui.kit.calibration-card.pre-recall': 'الثقة قبل الاستدعاء (JOL):',
  'ui.kit.calibration-card.scale-guess': '0% تخمين',
  'ui.kit.calibration-card.scale-probable': '50% محتمل',
  'ui.kit.calibration-card.scale-certain': '100% مؤكد',
  'ui.kit.calibration-card.reveal': 'اكشف الإجابة المرجعية وعايِر',
  'ui.kit.calibration-card.rate': 'كيف كان أداؤك؟',
  'ui.kit.calibration-card.missed': 'أخطأت (0)',
  'ui.kit.calibration-card.recalled': 'تذكرت (1)',
  'ui.kit.calibration-card.status-expert': 'معايرة خبير',
  'ui.kit.calibration-card.status-mild-over': 'ثقة زائدة خفيفة',
  'ui.kit.calibration-card.status-fluency': 'وهم الطلاقة (دونينغ-كروغر)',
  'ui.kit.calibration-card.status-under': 'انحياز نقص الثقة',
  'ui.kit.calibration-card.drill-1-concept': 'تتبّع المعرفة البايزي (BKT)',
  'ui.kit.calibration-card.drill-1-prompt':
    'ما المعاملات الأساسية الأربعة التي تحكم انتقالات حالة BKT؟',
  'ui.kit.calibration-card.drill-1-answer':
    'التمكّن الابتدائي P(L0)، والانتقال P(T)، واحتمال الزلة P(S)، واحتمال التخمين P(G).',
  'ui.kit.calibration-card.drill-2-concept': 'الصعوبات المرغوبة (بيورك 2011)',
  'ui.kit.calibration-card.drill-2-prompt':
    'لماذا يخلق التدريب المكثف إحساسًا سريعًا بالطلاقة يتدهور في الاختبارات المؤجلة؟',
  'ui.kit.calibration-card.drill-2-answer':
    'تُخطئ في اعتبار سهولة الوصول من الذاكرة العاملة قوة تخزين طويلة المدى (وهم الطلاقة عند كوريات-بيورك).',
  'ui.kit.calibration-card.drill-3-concept': 'مقياس استقرار FSRS',
  'ui.kit.calibration-card.drill-3-prompt':
    'كيف يُعرَّف استقرار FSRS (S) رياضيًا بالنسبة إلى قابلية الاستدعاء (R)؟',
  'ui.kit.calibration-card.drill-3-answer':
    'الاستقرار هو مدة الفاصل (بالأيام) اللازمة لاضمحلال قابلية الاستدعاء R من 100% إلى 90%.',
  'ui.kit.calibration-card.drill-4-concept': 'أثر التوليد (سلاميكا وغراف)',
  'ui.kit.calibration-card.drill-4-prompt':
    'أي آلية معرفية أساسية تفسر ارتفاع الاحتفاظ عند توليد الكلمات ذاتيًا مقارنة بالقراءة؟',
  'ui.kit.calibration-card.drill-4-answer':
    'توليد التلميحات الدلالية النشط يفعّل مستويات معالجة أعمق وشبكات ترابطية خاصة.',
}
