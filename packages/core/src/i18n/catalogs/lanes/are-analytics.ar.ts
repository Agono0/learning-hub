/**
 * Arabic half of lane ARE (spec 24.11 exam statistics). Keys must match ./are-analytics exactly;
 * every message that takes a count selects on it, so Arabic gets its own grammatical form.
 */
export const ar: Record<string, string> = {
  'exam.statistics.subtitle': 'ما تقوله جلساتك عن مواضيعك الضعيفة',
  'exam.statistics.profile': 'الاختبار',
  'exam.statistics.retry': 'حاول مرة أخرى',
  'exam.statistics.failed': 'لم نستطع قراءة إحصاءاتك. حاول مرة أخرى.',
  'exam.statistics.empty.title': 'لا جلسات مغلقة بعد',
  'exam.statistics.empty.body':
    'أنهِ جلسة واحدة وتمتلئ هذه الصفحة: دقة كل موضوع، ومنحنى تقدمك بين الجلسات، والأسئلة التي تخطئ فيها مرارا.',
  'exam.statistics.empty.action': 'اختر اختبارا',
  'exam.statistics.noProfile.title': 'لا اختبار لعرضه بعد',
  'exam.statistics.noProfile.body': 'أنشئ اختبارا أولا، ثم تُحسب جلساته هنا.',
  'exam.statistics.running':
    '{count, plural, zero {لا جلسات مفتوحة.} one {جلسة واحدة ما زالت مفتوحة، لذلك ليست ضمن هذه الأرقام.} two {جلستان ما زالتا مفتوحتين، لذلك ليستا ضمن هذه الأرقام.} few {# جلسات ما زالت مفتوحة، لذلك ليست ضمن هذه الأرقام.} many {# جلسة ما زالت مفتوحة، لذلك ليست ضمن هذه الأرقام.} other {# جلسة ما زالت مفتوحة، لذلك ليست ضمن هذه الأرقام.}}',
  'exam.statistics.weakest': 'ابدأ بـ {topic}: أضعف موضوع لديه أسئلة كافية للثقة به.',
  'exam.statistics.topics.title': 'المواضيع',
  'exam.statistics.topics.hint': 'الدقة هي الأسئلة الصحيحة مقسومة على الأسئلة المطروحة.',
  'exam.statistics.topics.name': 'الموضوع',
  'exam.statistics.topics.asked': 'المطروحة',
  'exam.statistics.topics.correct': 'الصحيحة',
  'exam.statistics.topics.accuracy': 'الدقة',
  'exam.statistics.topics.latest': 'آخر نتيجة',
  'exam.statistics.topics.lowConfidence': 'أسئلة قليلة جدا لعرض رقم بعد ({asked} من {min})',
  'exam.statistics.topics.none': 'لم يُطرح أي موضوع بعد.',
  'exam.statistics.trend.title': 'المنحنى',
  'exam.statistics.trend.hint': 'كل نقطة جلسة مغلقة واحدة، على مقياس درجات الاختبار نفسه.',
  'exam.statistics.trend.single':
    'يحتاج المنحنى إلى جلستين مغلقتين. هذا الاختبار له جلسة واحدة، لذلك تظهر نقطتها بلا خط.',
  'exam.statistics.trend.none': 'لا جلسة مغلقة بعد.',
  'exam.statistics.trend.sitting': 'الجلسة',
  'exam.statistics.trend.attempt': 'الجلسة #{id}',
  'exam.statistics.trend.score': 'الدرجة',
  'exam.statistics.trend.change': 'التغير',
  'exam.statistics.trend.drills':
    '{count, plural, zero {لا تدريبات.} one {تدريب واحد محسوب ومستبعد من المنحنى.} two {تدريبان محسوبان ومستبعدان من المنحنى.} few {# تدريبات محسوبة ومستبعدة من المنحنى.} many {# تدريبا محسوبا ومستبعدا من المنحنى.} other {# تدريب محسوب ومستبعد من المنحنى.}}',
  'exam.statistics.repeated.title': 'أسئلة تخطئ فيها مرارا',
  'exam.statistics.repeated.hint': 'سؤال أخطأت فيه في جلستين أو أكثر.',
  'exam.statistics.repeated.none': 'لم يُخطأ في أي سؤال مرتين بعد.',
  'exam.statistics.repeated.question': 'السؤال',
  'exam.statistics.repeated.missed': 'مرات الخطأ',
  'exam.statistics.repeated.asked': 'مرات الطرح',
  'exam.statistics.repeated.untitled': 'سؤال بلا نص',
  'exam.statistics.repeated.capped':
    'تُعرض أكثر {shown} سؤالا خطأ؛ وهناك {more} غيرها أُخطئ فيها مرتين أو أكثر.',
  'exam.statistics.sources.line':
    '{count, plural, zero {لا جلسات مغلقة بعد.} one {مقروءة من جلسة مغلقة واحدة، من الأقدم إلى الأحدث.} two {مقروءة من جلستين مغلقتين، من الأقدم إلى الأحدث.} few {مقروءة من # جلسات مغلقة، من الأقدم إلى الأحدث.} many {مقروءة من # جلسة مغلقة، من الأقدم إلى الأحدث.} other {مقروءة من # جلسة مغلقة، من الأقدم إلى الأحدث.}}',
  'exam.statistics.confusion.title': 'بطاقات تخلط بينها في هذا الاختبار',
  'exam.statistics.confusion.hint':
    'الزوج يعني أن البطاقتين أُخطئ فيهما خلال خمس دقائق من بعضهما، فقد تكونان فكرة واحدة بصيغتين.',
  'exam.statistics.confusion.missed':
    '{count, plural, zero {لا مرة} one {مرة واحدة معًا} two {مرتان معًا} few {# مرات معًا} many {# مرة معًا} other {# مرة معًا}}',
  'exam.statistics.confusion.capped': 'تُعرض أقوى {shown} أزواج؛ و{more} أخرى بعد الحد.',
  'exam.profiles.fromAttempt.namePrefix': 'من المحاولة {id}: ',
  'exam.profiles.fromAttempt.sourceNote': 'من الجلسة {id}، إصدار الملف {version}.',
}
