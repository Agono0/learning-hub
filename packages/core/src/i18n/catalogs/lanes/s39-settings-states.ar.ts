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
  's39.dev.perf.title': 'الأداء',
  's39.dev.perf.body': 'ما نزّلته هذه الصفحة، وميزانيتها، وما يُحمَّل قبل أن تطلبه.',
}
