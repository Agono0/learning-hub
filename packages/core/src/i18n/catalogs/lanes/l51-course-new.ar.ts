export const ar: Record<string, string> = {
  'l51.courseNew.header.title': 'دورة جديدة',
  'l51.courseNew.header.subtitle':
    'يمكن لأي ذكاء اصطناعي كتابتها، وتحوّلها Learning HUB إلى دورة حقيقية. تعمل صيغ JSON وYAML وMarkdown كلها.',
  'l51.courseNew.tabs.label': 'كيف تريد إضافة دورة؟',
  'l51.courseNew.tabs.create': 'إنشاء بالذكاء الاصطناعي',
  'l51.courseNew.tabs.import': 'استيراد ملف',

  'l51.courseNew.step1.title': 'ماذا تريد أن تتعلم؟',
  'l51.courseNew.field.topic': 'الموضوع',
  'l51.courseNew.field.topicPlaceholder': 'مثال: الجبر الخطي للتعلم الآلي',
  'l51.courseNew.field.level': 'أين أنت الآن؟',
  'l51.courseNew.field.levelPlaceholder': 'مثال: أعرف جبر المرحلة الثانوية',
  'l51.courseNew.field.goal': 'هدفك',
  'l51.courseNew.field.goalPlaceholder': 'مثال: فهم أبحاث الشبكات العصبية',
  'l51.courseNew.field.hours': 'الساعات في الأسبوع',
  'l51.courseNew.field.weeks': 'الأسابيع',
  'l51.courseNew.field.language': 'اللغة',
  'l51.courseNew.field.languagePlaceholder': 'العربية',
  'l51.courseNew.field.format': 'صيغة الرد',
  'l51.courseNew.field.formatHint': 'JSON هي الأكثر موثوقية',
  'l51.courseNew.field.style': 'تفضيلات (اختياري)',
  'l51.courseNew.field.stylePlaceholder': 'مثال: أمثلة محلولة كثيرة، تحضير للاختبار، شيفرة بايثون',
  'l51.courseNew.field.projects': 'تضمين مشاريع عملية',
  'l51.courseNew.build': 'أنشئ الموجّه',

  'l51.courseNew.problem.topicRequired': 'أخبرنا بما تريد أن تتعلمه.',
  'l51.courseNew.problem.topicShort':
    '{limit, plural, zero {يحتاج الموضوع إلى حروف} one {يحتاج الموضوع إلى حرف واحد على الأقل} two {يحتاج الموضوع إلى حرفين على الأقل} few {يحتاج الموضوع إلى # أحرف على الأقل} many {يحتاج الموضوع إلى # حرفًا على الأقل} other {يحتاج الموضوع إلى # حرف على الأقل}}.',
  'l51.courseNew.problem.tooLong':
    '{limit, plural, zero {{field} أطول من المسموح} one {أقصى طول لـ{field} حرف واحد} two {أقصى طول لـ{field} حرفان} few {أقصى طول لـ{field} # أحرف} many {أقصى طول لـ{field} # حرفًا} other {أقصى طول لـ{field} # حرف}}.',
  'l51.courseNew.problem.hours': 'يجب أن تكون الساعات في الأسبوع بين {min} و{max}.',
  'l51.courseNew.problem.weeks': 'يجب أن تكون الأسابيع عددًا صحيحًا بين {min} و{max}.',
  'l51.courseNew.problem.serverTitle': 'تعذّر إنشاء الموجّه',

  'l51.courseNew.step2.title': 'انسخ هذا إلى أي محادثة ذكاء اصطناعي',
  'l51.courseNew.copy.button': 'نسخ الموجّه',
  'l51.courseNew.copy.done': 'تم النسخ',
  'l51.courseNew.copy.manual':
    'لم يسمح المتصفح بالنسخ. الموجّه محدد الآن: اضغط Ctrl+C (أو Cmd+C على ماك).',
  'l51.courseNew.prompt.label': 'الموجّه المُنشأ',
  'l51.courseNew.prompt.hint':
    'يعمل مع ChatGPT وClaude وGemini وCopilot أو نموذج محلي. قد تحتاج الدورات الطويلة إلى «تابع»: الصق الرد كاملًا في الأسفل في الحالتين.',

  'l51.courseNew.import.title': 'الصق الرد أو اختر ملفًا',
  'l51.courseNew.import.label': 'الدورة (JSON أو YAML أو Markdown)',
  'l51.courseNew.import.hint': 'الصق هنا، أو أفلت ملفًا على هذا المربع.',
  'l51.courseNew.import.loaded': 'تم تحميل {name}',
  'l51.courseNew.import.check': 'افحص الدورة',
  'l51.courseNew.import.chooseFile': 'اختر ملفًا',
  'l51.courseNew.import.unsupported':
    '«{name}» ليس ملف دورة. استخدم ملفًا بامتداد ‎.json أو ‎.yaml أو ‎.yml أو ‎.md أو ‎.markdown أو ‎.txt.',
  'l51.courseNew.import.tooLarge': 'هذا النص أكبر من أن يُستورد. قسّم الدورة إلى أجزاء.',
  'l51.courseNew.import.noReport':
    'تم استيراد الدورة، لكن الخادم لم يذكر أين حفظها. افتحها من قائمة دوراتك.',

  'l51.courseNew.errors.title':
    'يجب إصلاح {kind} في {count, plural, zero {لا مواضع} one {موضع واحد} two {موضعين} few {# مواضع} many {# موضعًا} other {# موضع}}',
  'l51.courseNew.errors.more':
    '{count, plural, zero {} one {وواحد آخر} two {واثنان آخران} few {و# آخرون} many {و# آخر} other {و# آخر}}',
  'l51.courseNew.errors.tip':
    'نصيحة: الصق هذه الرسائل في محادثة الذكاء الاصطناعي واطلب منه إصلاح الدورة.',

  'l51.courseNew.preview.updatesExisting': 'سيحدّث دورتك الحالية، ويبقى تقدمك محفوظًا',
  'l51.courseNew.stat.lessons': 'الدروس',
  'l51.courseNew.stat.exercises': 'التمارين',
  'l51.courseNew.stat.types':
    '{count, plural, zero {لا أنواع} one {نوع واحد} two {نوعان} few {# أنواع} many {# نوعًا} other {# نوع}}',
  'l51.courseNew.stat.projects': 'المشاريع',
  'l51.courseNew.stat.time': 'الوقت التقديري',
  'l51.courseNew.stat.minutes':
    '{count, plural, zero {لا دقائق} one {دقيقة واحدة} two {دقيقتان} few {# دقائق} many {# دقيقة} other {# دقيقة}}',
  'l51.courseNew.stat.hours':
    '{count, plural, zero {لا ساعات} one {ساعة واحدة} two {ساعتان} few {# ساعات} many {# ساعة} other {# ساعة}}',
  'l51.courseNew.outline.title': 'المخطط',
  'l51.courseNew.outline.lessons':
    '{count, plural, zero {لا دروس} one {درس واحد} two {درسان} few {# دروس} many {# درسًا} other {# درس}}',
  'l51.courseNew.warnings.summary':
    '{count, plural, zero {لا اقتراحات} one {اقتراح واحد لتحسين الدورة} two {اقتراحان لتحسين الدورة} few {# اقتراحات لتحسين الدورة} many {# اقتراحًا لتحسين الدورة} other {# اقتراح لتحسين الدورة}}',
  'l51.courseNew.fixes.summary':
    '{count, plural, zero {لم يُصلَح شيء تلقائيًا} one {أُصلح تلقائيًا أمر صغير واحد} two {أُصلح تلقائيًا أمران صغيران} few {أُصلحت تلقائيًا # أمور صغيرة} many {أُصلح تلقائيًا # أمرًا صغيرًا} other {أُصلح تلقائيًا # أمر صغير}}',
  'l51.courseNew.action.import': 'استيراد الدورة',
  'l51.courseNew.action.update': 'تحديث الدورة',
}
