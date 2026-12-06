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
    'سعة الذاكرة العاملة مشبعة؛ فكّر في فاصل استعادة مدته {minutes} دقائق.',
  'ui.kit.cognitive-load.germane': 'الحمل المولِّد',
  'ui.kit.cognitive-load.intrinsic': 'الحمل الداخلي',
  'ui.kit.cognitive-load.extraneous': 'الحمل الخارجي',
  'ui.kit.cognitive-load.germane-short': 'مولِّد',
  'ui.kit.cognitive-load.intrinsic-short': 'داخلي',
  'ui.kit.cognitive-load.extraneous-short': 'خارجي',
  'ui.kit.cognitive-load.advisory': 'تنبيه:',

  'ui.kit.radar.title': 'المعايرة ما وراء المعرفية',
  'ui.kit.radar.subtitle':
    'مؤشر وهم الطلاقة عند كوريات وبيورك · {n, plural, zero {لا محاولات محللة} one {محاولة واحدة محللة} two {محاولتان محللتان} few {# محاولات محللة} many {# محاولة محللة} other {# محاولة محللة}}',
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
}
