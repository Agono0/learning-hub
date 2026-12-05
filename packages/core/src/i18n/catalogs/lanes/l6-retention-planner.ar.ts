/** The Arabic map for the retention planner lane. See l6-retention-planner.ts. */
export const ar: Record<string, string> = {
  'l6.retention.apply.coverage':
    'هذا إعداد عام فقط. البطاقات في المجموعات التي لها احتفاظها أو أوزانها مستبعَدة من النموذج ({excluded, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}})، لأن الإعداد العام لا يحكمها ولن يمسّ هذا التغيير تلك المجموعات. العدد مبني على {eligible, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}} في حالة المراجعة؛ {new} جديدة و{learning} قيد التعلّم و{relearning} إعادة تعلّم و{suspended} معلّقة ليست فيه.',
  'l6.retention.assume.cards':
    '**البطاقات**: حُوكي {simulated, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}} من {eligible, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}} مؤهلة في حالة المراجعة ({selection}). غير مشمولة: {excludedNew} جديدة و{excludedLearning} قيد التعلّم و{excludedRelearning} إعادة تعلّم و{excludedSuspended} معلّقة و{excludedOwnSettings} في مجموعات لها احتفاظها أو أوزانها (الإعداد العام لا يحكمها).',
  'l6.retention.assume.calls':
    '**نداءات المجدول**: {schedulerCalls, plural, zero {لا نداءات} one {نداء واحد} two {نداءان} few {# نداءات} many {# نداءً} other {# نداء}}، والحد {maxCalls, plural, zero {لا نداءات} one {نداء واحد} two {نداءان} few {# نداءات} many {# نداءً} other {# نداء}}.',

  // ---- Retention apply panel ----
  'l6.retention.apply.toggle': 'التطبيق (اختياري)',
  'l6.retention.apply.what':
    'يغيّر الاحتفاظ العالمي المطلوب فقط، وهو ما يؤثر في حساب الفواصل المستقبلية. تحتفظ البطاقات المجدولة بمواعيدها حتى مراجعتها التالية. والحزمة التي لها تجاوز خاص تحتفظ به. ويمكن لقالب ملف المتعلّم أن يعيد ضبط هذه القيمة لاحقًا، فلن تطابق لقطته المحفوظة. لا شيء هنا يعيد جدولة البطاقات أو يمسّ الأوزان.',
  'l6.retention.apply.off':
    'التطبيق متوقف: المجموعة أكبر من حدّ القراءة، فلم يرَ النموذج كل بطاقة.',
  'l6.retention.apply.atomicity':
    'قبل الكتابة، تعيد هذه الصفحة قراءة الإعداد وتتحقق من أن بطاقاتك وأوزانك واحتفاظك لم تتغيّر. تلك التحققات والكتابة طلبات منفصلة، وليست خطوة ذرّية واحدة، لذا قد يمرّ تغيير يحدث في اللحظة نفسها في مكان آخر. والاستعادة تعمل بالطريقة نفسها. سجل الاستعادة المحفوظ يعيش في هذا المتصفح فقط ويبقى حتى تستعيد أو يغيّر الإعداد شيء آخر.',
  'l6.retention.apply.globalNow': 'الاحتفاظ العالمي الآن:',
  'l6.retention.apply.changed':
    'تغيّر الإعداد بسبب هذا التطبيق. شغّل النموذج مجددًا للحصول على توصية أخرى من الإعداد الجديد.',
  'l6.retention.apply.confirm': 'أكّد وطبّق',
  'l6.retention.apply.confirmLabel': 'أكّد التغيير',
}
