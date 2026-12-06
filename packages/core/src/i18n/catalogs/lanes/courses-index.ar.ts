/**
 * Arabic messages for the courses catalogue index (`/courses`, issue #2235 piece 1). The keys and
 * placeholders match ./courses-index.ts one for one (tests/courses-index.test.ts holds that).
 * Plurals use the six Arabic forms.
 */
export const ar: Record<string, string> = {
  'courses.index.title': 'الدورات',
  'courses.index.subtitle': 'دورات منظمة فيها شرح وتدريب يرسخ المعلومة ومشاريع وشهادات.',
  'courses.index.createWithAi': 'أنشئ بالذكاء الاصطناعي',
  'courses.index.import': 'استيراد',
  'courses.index.starterLibrary': 'مكتبة البداية',
  'courses.index.errorTitle': 'تعذّر تحميل الدورات',
  'courses.index.continueKicker': 'واصل التعلم',
  'courses.index.resume': 'استئناف',
  'courses.index.heroProgress':
    '{done}/{total} {total, plural, zero {دروس مكتملة} one {درس مكتمل} two {درسان مكتملان} few {دروس مكتملة} many {درسًا مكتملًا} other {درس مكتمل}}',
  'courses.index.ringLabel': '{title}: مكتمل بنسبة {percent}%',
  'courses.index.statsLabel': 'تقدمك عبر الدورات',
  'courses.index.statLessonsDone': 'دروس مكتملة',
  'courses.index.statInProgress': 'قيد التقدم',
  'courses.index.statCertified': 'حاصل على شهادة',
  'courses.index.cardProgress':
    '{done}/{total} {total, plural, zero {دروس} one {درس} two {درسان} few {دروس} many {درسًا} other {درس}}',
  'courses.index.hours': 'نحو {hours} ساعة',
  'courses.index.certified': 'حاصل على شهادة',
  'courses.index.starterHeading': 'ابدأ بنقرة واحدة من مكتبة البداية المدمجة',
  'courses.index.starterBody':
    'دورات تعمل دون اتصال ومبنية على الأبحاث، فيها تمارين تفاعلية وأمثلة محلولة وشهادات. لا تحتاج مفتاح ذكاء اصطناعي.',
  'courses.index.installAll':
    'ثبّت الكل: {count, plural, zero {لا دورات بداية} one {دورة بداية واحدة} two {دورتا بداية} few {# دورات بداية} many {# دورة بداية} other {# دورة بداية}}',
  'courses.index.installing': 'جارٍ التثبيت…',
  'courses.index.install': 'ثبّت',
  'courses.index.openCourse': 'افتح الدورة',
  'courses.index.lessonsPlural':
    '{count, plural, zero {لا دروس} one {درس واحد} two {درسان} few {# دروس} many {# درسًا} other {# درس}}',
  'courses.index.exercisesPlural':
    '{count, plural, zero {لا تمارين} one {تمرين واحد} two {تمرينان} few {# تمارين} many {# تمرينًا} other {# تمرين}}',
  'courses.index.starterCounts': '{lessons} · {exercises}',
  'courses.index.emptyTitle': 'أو ابنِ دورة مخصصة في أي موضوع',
  'courses.index.emptyBody':
    'قل لأي أداة ذكاء اصطناعي ما تريد أن تتعلمه، وسيحوّل Learning HUB ردها إلى دورة كاملة فيها دروس وتمارين ومشاريع وشهادة.',
  'courses.index.importLhcf': 'استيراد ملف LHCF',
  'courses.index.sheetTitle': 'مكتبة الدورات المدمجة للبداية',
  'courses.index.sheetBody':
    'تتضمن كل دورة بداية شرحًا وأمثلة محلولة وبطاقات تدريب مجدولة وفق FSRS ومرحلة مشروع واختبارًا نهائيًا، إضافة إلى اقتباسات منتقاة من علم التعلم وجداول الرموز Major/PAO.',
  'courses.index.skillsPrefix': 'تبحث عن شجرة المهارات وعدّ تنازلي للاختبارات؟ تجدهما في',
  'courses.index.skillsLink': 'المهارات والاختبارات',
}
