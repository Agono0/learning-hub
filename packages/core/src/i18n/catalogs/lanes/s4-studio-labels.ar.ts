/**
 * Message keys owned by slice S4 for the studio display labels (contrasting dimensions and
 * measured parameters). Add keys here, in both locales, and nowhere else.
 */
export const ar: Record<string, string> = {
  's4.contrasting.dim.dim-mass-vol-ratio': 'نسبة الكتلة إلى الحجم (ثبات الكثافة)',
  's4.contrasting.dim.dim-displacement-equilibrium': 'اتزان إزاحة السائل',
  's4.contrasting.dim.dim-absolute-weight': 'الوزن الكلي / الكتلة المطلقة (بالجرام)',
  's4.contrasting.dim.dim-geometric-shape': 'نسبة الأبعاد وتسطّح السطح',
  's4.contrasting.dim.dim-material-purity': 'تصنيف المعدن النقي مقابل المادة العضوية',
  's4.contrasting.dim.dim-squared-distance-penalty':
    'المسافة التربيعية والحساسية غير الخطية للقيم الشاذة',
  's4.contrasting.dim.dim-sample-dispersion-normalization': 'تطبيع حجم العينة (درجات الحرية)',
  's4.contrasting.dim.dim-raw-range-extremum': 'المدى الخام (أقصى مسافة - أدنى مسافة)',
  's4.contrasting.dim.dim-cardinal-direction-bias': 'الزاوية الأفقية مقابل الرأسية',
  's4.contrasting.dim.dim-sensitivity-recall-ratio':
    'الحساسية / معدل الاستدعاء (الإيجابيات الحقيقية / الإيجابيات الفعلية)',
  's4.contrasting.dim.dim-positive-predictive-value':
    'الدقة / القيمة التنبؤية الموجبة (الإيجابيات الحقيقية / الإيجابيات المتوقعة)',
  's4.contrasting.dim.dim-raw-accuracy-prevalence-trap': 'الدقة الخام للتصنيف (TP + TN) / المجموع',
  's4.contrasting.dim.dim-absolute-test-count': 'حجم مجموعة المرضى الكلي (10,000)',
  's4.contrasting.dim.dim-thickness-conductivity-ratio':
    'نسبة السماكة إلى الموصلية (قيمة R = L / k)',
  's4.contrasting.dim.dim-heat-flux-reciprocal': 'مقلوب انتقال الحرارة بالتوصيل (مقاومة فورييه)',
  's4.contrasting.dim.dim-absolute-wall-thickness': 'السماكة الكلية للجدار (بالسنتيمتر)',
  's4.contrasting.dim.dim-material-density-heaviness': 'كثافة المادة وثقل البنية',
  's4.contrasting.dim.dim-cache-line-granularity': 'دقة سطر الذاكرة المؤقتة (وحدة الاتساق 64 بايت)',
  's4.contrasting.dim.dim-coherence-invalidation-rate': 'كلفة إبطال حالة الاتساق (ارتداد MESI)',
  's4.contrasting.dim.dim-software-index-separation': 'استقلال الفهرس البرمجي المنطقي',
  's4.contrasting.dim.dim-total-operation-count': 'العدد الكلي لتعليمات الحساب',
  's4.contrasting.param.cache_line_bytes': 'سطر الذاكرة المؤقتة (بايت)',
  's4.contrasting.param.conductivity': 'الموصلية (واط/م·ك)',
  's4.contrasting.param.fn': 'السلبيات الكاذبة',
  's4.contrasting.param.fp': 'الإيجابيات الكاذبة',
  's4.contrasting.param.invalidation_count': 'عدد الإبطالات',
  's4.contrasting.param.mass_g': 'الكتلة (جم)',
  's4.contrasting.param.mean_error': 'متوسط الخطأ',
  's4.contrasting.param.median_dist': 'المسافة الوسيطة',
  's4.contrasting.param.outlier_dist': 'مسافة القيمة الشاذة',
  's4.contrasting.param.range': 'المدى',
  's4.contrasting.param.raw_accuracy': 'الدقة الخام (%)',
  's4.contrasting.param.stride_bytes': 'الخطوة (بايت)',
  's4.contrasting.param.thickness_m': 'السماكة (م)',
  's4.contrasting.param.threads': 'عدد الخيوط',
  's4.contrasting.param.tn': 'السلبيات الحقيقية',
  's4.contrasting.param.tp': 'الإيجابيات الحقيقية',
  's4.contrasting.param.volume_cm3': 'الحجم (سم³)',
}
