/**
 * Message keys owned by lane are-content (S8: exam import, export, templates, drills and resume).
 * Add this lane's keys here, in both locales, and nowhere else; keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const ar: Record<string, string> = {
  'exam.content.title': 'نقل محتوى الاختبار',
  'exam.content.intro': 'استورد أسئلة من ملف، أو صدّر ورقة مع أسئلتها، أو احفظ بنية ورقة كقالب.',
  'exam.content.import.title': 'استيراد',
  'exam.content.import.format': 'نوع الملف',
  'exam.content.import.format.profile': 'ملف اختبار (\u2066.lh-exam-profile.json\u2069)',
  'exam.content.import.format.anki-txt': 'تصدير Anki نصي (\u2066.txt\u2069)',
  'exam.content.import.format.hub-deck': 'ملف مجموعة (\u2066.json\u2069)',
  'exam.content.import.target': 'أضف الأسئلة إلى',
  'exam.content.import.targetNone': 'اختر ورقة',
  'exam.content.import.file': 'الملف',
  'exam.content.import.choose': 'اختر ملفًا',
  'exam.content.import.replace': 'استبدل',
  'exam.content.import.noFile': 'لم يُختر ملف بعد',
  'exam.content.import.preview': 'معاينة',
  'exam.content.import.previewNote': 'لا يُحفظ شيء حتى تؤكد.',
  'exam.content.import.confirm': 'استيراد',
  'exam.content.import.confirmProfile': 'استيراد هذه الورقة',
  'exam.content.import.reading': 'جارٍ قراءة الملف',
  'exam.content.import.summary':
    '{new} جديد، {duplicate} موجود، {invalid} لا يصلح، {unsupported} غير مدعوم',
  'exam.content.import.profileSummary':
    '{name}: {sections, plural, zero {صفر قسم} one {قسم واحد} two {قسمين} few {# أقسام} many {# قسمًا} other {# قسم}}، و{questions, plural, zero {صفر سؤال} one {سؤال واحد} two {سؤالين} few {# أسئلة} many {# سؤالًا} other {# سؤال}}، و{passages, plural, zero {صفر نص} one {نص واحد} two {نصين} few {# نصوص} many {# نصًا} other {# نص}}',
  'exam.content.import.rowsTitle': 'الصفوف',
  'exam.content.import.row': 'الصف {row}',
  'exam.content.import.status.new': 'جديد',
  'exam.content.import.status.duplicate': 'موجود',
  'exam.content.import.status.invalid': 'لا يصلح',
  'exam.content.import.status.unsupported': 'غير مدعوم',
  'exam.content.import.done':
    'تم استيراد {count, plural, zero {# أسئلة} one {سؤال واحد} two {سؤالين} few {# أسئلة} many {# سؤالًا} other {# سؤال}}.',
  'exam.content.import.doneProfile':
    'تم استيراد الورقة مع {count, plural, zero {# أسئلة} one {سؤال واحد} two {سؤالين} few {# أسئلة} many {# سؤالًا} other {# سؤال}}.',
  'exam.content.import.stale': 'تغيّر الملف أو الورقة منذ المعاينة. عاين الملف من جديد.',
  'exam.content.import.failed': 'تعذّر الاستيراد. لم يُحفظ شيء.',
  'exam.content.import.unreadable': 'تعذّرت قراءة هذا الملف.',
  'exam.content.import.newer': 'كُتب هذا الملف بإصدار أحدث من التطبيق.',
  'exam.content.import.nothingNew': 'لا يوجد جديد للاستيراد.',
  'exam.content.export.title': 'تصدير',
  'exam.content.export.paper': 'الورقة',
  'exam.content.export.withQuestions': 'الورقة مع الأسئلة',
  'exam.content.export.structure': 'البنية فقط',
  'exam.content.export.data': 'بياناتي في الاختبارات',
  'exam.content.export.dataNote': 'الجلسات المغلقة بنتائجها وإجاباتها. الجلسة المفتوحة لا تُضاف.',
  'exam.content.export.failed': 'تعذّر التصدير.',
  'exam.content.templates.title': 'القوالب',
  'exam.content.templates.intro': 'يحفظ القالب الأقسام والوقت والتصحيح. ولا ينسخ الأسئلة أبدًا.',
  'exam.content.templates.empty': 'لا توجد قوالب بعد.',
  'exam.content.templates.save': 'احفظ كقالب',
  'exam.content.templates.saved': 'تم حفظ القالب.',
  'exam.content.templates.taken': 'يوجد قالب بهذا الاسم.',
  'exam.content.templates.start': 'ابدأ من هذا القالب',
  'exam.content.templates.nameEn': 'الاسم بالإنجليزية',
  'exam.content.templates.nameAr': 'الاسم بالعربية',
  'exam.content.templates.create': 'أنشئ الورقة',
  'exam.content.templates.started':
    'تم إنشاء الورقة. ملاحظة المصدر فيها تقول إن الأرقام غير مراجعة.',
  'exam.content.templates.failed': 'لم تنجح العملية.',
  'exam.content.templates.meta':
    '{sections, plural, zero {صفر قسم} one {قسم واحد} two {قسمين} few {# أقسام} many {# قسمًا} other {# قسم}}، و{minutes, plural, zero {صفر دقيقة} one {دقيقة واحدة} two {دقيقتين} few {# دقائق} many {# دقيقة} other {# دقيقة}}',
  'exam.content.drill.weakest': 'تدرّب على أضعف قسم',
  'exam.content.drill.weakestNamed': 'تدرّب على أضعف قسم: {name}',
  'exam.content.resume.rule':
    'إذا حفظ هذا الجهاز والخادم إجابتين مختلفتين، تفوز الإجابة التي عُدّلت أكثر. وعند التعادل تفوز الأحدث حفظًا، ثم نسخة الخادم.',
  'exam.content.resume.recovered':
    '{count, plural, zero {لم تُسترجع أي إجابة كانت محفوظة على هذا الجهاز فقط.} one {تم استرجاع إجابة واحدة كانت محفوظة على هذا الجهاز فقط.} two {تم استرجاع إجابتين كانتا محفوظتين على هذا الجهاز فقط.} few {تم استرجاع # إجابات كانت محفوظة على هذا الجهاز فقط.} many {تم استرجاع # إجابة كانت محفوظة على هذا الجهاز فقط.} other {تم استرجاع # إجابة كانت محفوظة على هذا الجهاز فقط.}}',
  'exam.profile.import.row.invalid_card': 'تعذّرت قراءة البطاقة: {errors}',
  'exam.profile.import.row.unsupported_format': 'بطاقات من نوع {format} لا تصير أسئلة اختبار.',
  'exam.profile.import.row.duplicate': 'هذا السؤال موجود في الورقة.',
  'exam.profile.import.row.invalid_question': 'السؤال يخالف قاعدة ({code}).',
  'exam.profile.import.error.duplicate_stable_id': 'إدخالان في الملف لهما المعرّف نفسه.',
  'exam.profile.import.error.passage_reference_unknown':
    'سؤال يقرأ من نص غير موجود في الملف ({id}).',
}
