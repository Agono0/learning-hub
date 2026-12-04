/**
 * Message keys owned by slice S39 for the settings screens that printed English in Arabic mode.
 * Add keys here, in both locales, and nowhere else.
 */
export const ar: Record<string, string> = {
  's39.sec.state.grace': 'مهلة',
  's39.sec.state.enforcing': 'مُطبَّق',
  's39.sec.graceLine':
    '{count, plural, zero {لا أعضاء يحتاجون} one {عضو واحد يحتاج} two {عضوان يحتاجان} few {# أعضاء يحتاجون} many {# عضوًا يحتاجون} other {# عضو يحتاجون}} إلى عامل ثانٍ. تنتهي المهلة في {date}.',
  's39.sec.enforcingLine':
    '{count, plural, zero {لا أعضاء بلا} one {عضو واحد بلا} two {عضوان بلا} few {# أعضاء بلا} many {# عضوًا بلا} other {# عضو بلا}} عامل ثانٍ ولا يستطيعون دخول مساحة العمل هذه.',
  's39.sec.lostFactor':
    'استعد حسابك عبر استرداد الحساب. الوصول الطارئ لمساحة عمل مُقفلة عن نفسها، وليس لهاتف ضائع.',
  's39.sec.limit.phish':
    'سياسة كلمات المرور لا توقف كلمة مرور سُرقت بالتصيّد، أما العامل الثاني فيوقفها.',
  's39.sec.limit.composition': 'لا نعرض قواعد التركيب لأنها تدفع الناس نحو أنماط يسهل تخمينها.',
  's39.dev.capCount':
    '{count, plural, zero {بلا قدرات} one {قدرة واحدة} two {قدرتان} few {# قدرات} many {# قدرة} other {# قدرة}}',
  's39.field.required': 'مطلوب',
  's39.dev.perf.title': 'الأداء',
  's39.dev.perf.body': 'ما نزّلته هذه الصفحة، وميزانيتها، وما يُحمَّل قبل أن تطلبه.',
  's39.dfp.title': 'هذا الجهاز',
  's39.dfp.copy': 'نسخ الملخص',
  's39.dfp.intro':
    'ما قرّرته طبقة المنصة بشأن هذا الجهاز، والقاعدة وراء كل قرار. تُقرأ على الجهاز، ولا يُخزَّن أو يُرسَل شيء هنا.',
  's39.dfp.reading': 'جارٍ قراءة الجهاز…',
  's39.dfp.textScale': 'حجم النص',
  's39.dfp.narrow': 'النافذة ضيقة: تنطوي اللوحات الثانوية قبل المحتوى.',
  's39.dfp.copied': 'تم نسخ الملخص.',
  's39.dfp.clipboard': 'الحافظة غير متاحة هنا، فحدّد الأسطر أعلاه بدلًا من ذلك.',
  's39.dfp.label.class': 'فئة الجهاز',
  's39.dfp.label.large-files': 'الملفات الكبيرة',
  's39.dfp.label.shed': 'عند ضغط الذاكرة',
  's39.dfp.label.collapse': 'عند ضيق النافذة',
  's39.dfp.label.targets': 'أهداف اللمس',
  's39.dfp.label.text-scale': 'حجم النص',
  's39.dfp.label.fonts': 'الخطوط',
  's39.dfp.label.preview': 'معاينة الصور',
  's39.dfp.label.passkeys': 'مفاتيح المرور',
  's39.dfp.label.prompts': 'الأذونات المطلوبة عند الحاجة',
  's39.dfp.label.cache': 'سقف الذاكرة المؤقتة',
  's39.dfp.label.prefetch': 'التحميل المسبق',
  's39.dfp.label.cores': 'أنوية المعالج',
  's39.net.sep': '، ',
  's39.net.field.prompt text': 'نص الطلب',
  's39.net.field.model name': 'اسم النموذج',
  's39.net.field.api key': 'مفتاح API',
  's39.net.field.repository name': 'اسم المستودع',
  's39.net.field.file path': 'مسار الملف',
  's39.net.field.video id': 'معرّف الفيديو',
  's39.pw.reason.min-length': 'الطول هو القاعدة الوحيدة التي تبطئ التخمين فعلًا.',
  's39.pw.reason.breach-check': 'كلمة المرور الموجودة في قائمة اختراق صارت معروفة لغيرك أصلًا.',
  's39.pw.reason.reuse-horizon': 'إعادة استخدام كلمة مرور حديثة تُعيد تفعيل تسريب قديم.',
  's39.pw.fail.min-length': 'استخدم {n} حرفًا على الأقل.',
  's39.pw.fail.breach-check': 'كلمة المرور هذه موجودة في اختراق معروف. اختر غيرها.',
  's39.pw.fail.reuse-horizon': 'اختر كلمة مرور لم تستخدمها في آخر {n}.',
}
