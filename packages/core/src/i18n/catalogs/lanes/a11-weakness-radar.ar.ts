export const ar: Record<string, string> = {
  'a11.weakness.title': 'رادار الضعف v2',
  'a11.weakness.subtitle.brief':
    'تداخل دلالي، وتوقعات تحلل الموضوعات مسبقًا، وتفكيك ذري للبطاقات المتعثرة.',
  'a11.weakness.subtitle':
    'مصفوفة تداخل دلالي، وتوقع مسبق لتحلل الاسترجاع، وتفكيك ذري للبطاقات المتعثرة بنقرة واحدة.',
  'a11.weakness.loadFailedTitle': 'تعذر تحميل بيانات الضعف',
  'a11.weakness.loadFailedBody': 'تعذر الاتصال بمحرك تحليلات الذاكرة.',
  'a11.weakness.retry': 'إعادة المحاولة',
  'a11.weakness.stat.pairs': 'أزواج الالتباس',
  'a11.weakness.stat.leeches': 'البطاقات المتعثرة النشطة',
  'a11.weakness.stat.topics': 'الموضوعات المتابعة',
  'a11.weakness.stat.cards': 'إجمالي البطاقات',
  'a11.weakness.tabs.label': 'أقسام رادار الضعف',
  'a11.weakness.tab.pairs':
    'أزواج الالتباس ({count, plural, zero {لا أزواج} one {زوج واحد} two {زوجان} few {# أزواج} many {# زوجًا} other {# زوج}})',
  'a11.weakness.tab.forecast':
    'توقعات الاسترجاع ({count, plural, zero {لا شيء} one {توقع واحد} two {توقعان} few {# توقعات} many {# توقعًا} other {# توقع}})',
  'a11.weakness.tab.leeches':
    'مفكك البطاقات المتعثرة ({count, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}})',
  'a11.weakness.pairs.calloutTitle': 'التداخل الدلالي (أندروود 1957)',
  'a11.weakness.pairs.calloutBody':
    'عندما تُراجَع فكرتان متشابهتان في وقتين متقاربين، تتداخل آثار الذاكرة. يكشف الرادار أزواج البطاقات التي يرتبط فيها الإخفاق في البطاقة أ ارتباطًا واضحًا بالإخفاق في البطاقة ب.',
  'a11.weakness.pairs.emptyTitle': 'لا توجد أزواج التباس',
  'a11.weakness.pairs.emptyBody':
    'واصل مراجعة البطاقات! عندما تتجمع حالات الإخفاق المتتابعة حول بطاقات مترابطة، سيبرز الرادار أزواج التداخل هنا.',
  'a11.weakness.pairs.lapses':
    '{count, plural, zero {لا تعثّرات متزامنة} one {تعثّر واحد متزامن} two {تعثّران متزامنان} few {# تعثّرات متزامنة} many {# تعثّرًا متزامنًا} other {# تعثّر متزامن}}',
  'a11.weakness.pairs.probability': 'احتمال التداخل: {percent}%',
  'a11.weakness.pairs.cardA': 'البطاقة أ (#{id})',
  'a11.weakness.pairs.cardB': 'البطاقة ب (#{id})',
  'a11.weakness.pairs.contrastCue': 'إشارة تدريب التقابل:',
  'a11.weakness.forecast.calloutTitle': 'مسار تحلل قابلية الاسترجاع في FSRS',
  'a11.weakness.forecast.calloutBody':
    'يتوقع قابلية الاسترجاع مستقبلًا وفق R(t) = (1 + factor * t / S)^(-0.5) على مدى {d7} و{d14} و{d30, plural, zero {صفر يوم} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} إن لم تحدث أي مراجعة. استخدمه لترتيب أولوية المجموعات قبل أن ينخفض الاسترجاع دون 80%.',
  'a11.weakness.forecast.emptyTitle': 'لا توجد موضوعات',
  'a11.weakness.forecast.emptyBody': 'أنشئ مجموعات أو استورد دورات لعرض مسارات استرجاع الموضوعات.',
  'a11.weakness.forecast.dueNow':
    '{count, plural, zero {لا شيء مستحق الآن} one {بطاقة واحدة مستحقة الآن} two {بطاقتان مستحقتان الآن} few {# بطاقات مستحقة الآن} many {# بطاقة مستحقة الآن} other {# بطاقة مستحقة الآن}}',
  'a11.weakness.forecast.currentRetention': 'الاسترجاع الحالي:',
  'a11.weakness.forecast.inDays':
    'بعد {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}',
  'a11.weakness.forecast.reviewDeck': 'راجع المجموعة',
  'a11.weakness.leeches.calloutTitle': 'قاعدة وزنياك الأولى: مبدأ الحد الأدنى من المعلومات',
  'a11.weakness.leeches.calloutBody':
    'تظهر البطاقات المتعثرة عندما تُضمّن البطاقة عدة حقائق في آن واحد أو تفتقر إلى إشارات استرجاع واضحة. يفكك المفكك البطاقات المركبة إلى بطاقات ذرية بحقيقة واحدة لإزالة الاختناقات المعرفية.',
  'a11.weakness.leeches.emptyTitle': 'لا توجد بطاقات متعثرة',
  'a11.weakness.leeches.emptyBody':
    'لم تصل أي من بطاقاتك إلى {lapses, plural, zero {صفر تعثّر} one {تعثّر واحد} two {تعثّرين} few {# تعثّرات} many {# تعثّرًا} other {# تعثّر}}. استرجاع ممتاز!',
  'a11.weakness.leeches.card':
    'بطاقة متعثرة #{id} · {lapses, plural, zero {لا تعثّرات} one {تعثّر واحد} two {تعثّران} few {# تعثّرات} many {# تعثّرًا} other {# تعثّر}}',
  'a11.weakness.leeches.ladderTitle': 'أنشئ سلّمًا من أربعة مستويات',
  'a11.weakness.leeches.ladder': 'السلّم',
  'a11.weakness.leeches.dualCodeTitle': 'أنشئ رسمًا مرئيًا مرتكزًا',
  'a11.weakness.leeches.dualCode': 'ترميز مزدوج',
  'a11.weakness.leeches.decomposed': 'تم التفكيك',
  'a11.weakness.leeches.applySplit':
    'تطبيق التفكيك ({count, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}})',
  'a11.weakness.leeches.overloaded': 'البطاقة المتعثرة المحمّلة:',
  'a11.weakness.leeches.proposed': 'البدائل الذرية المقترحة:',
  'a11.weakness.toast.decomposedTitle': 'تم تفكيك البطاقة المتعثرة',
  'a11.weakness.toast.decomposedBody':
    'أُنشئت {count, plural, zero {لا بطاقات} one {بطاقة ذرية واحدة} two {بطاقتان ذريتان} few {# بطاقات ذرية} many {# بطاقة ذرية} other {# بطاقة ذرية}} في مجموعتك.',
  'a11.weakness.toast.decomposeFailed': 'تعذر تفكيك البطاقة',
  'a11.weakness.toast.nothingNew':
    'هذه البطاقات موجودة بالفعل، فلم يُنشأ شيء وبقيت هذه البطاقة كما هي.',
}
