/** The Arabic map for the retention planner lane. See l6-retention-planner.ts. */
export const ar: Record<string, string> = {
  'l6.retention.apply.coverage':
    'هذا إعداد عام فقط. البطاقات في المجموعات التي لها احتفاظها أو أوزانها مستبعَدة من النموذج ({excluded, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}})، لأن الإعداد العام لا يحكمها ولن يمسّ هذا التغيير تلك المجموعات. العدد مبني على {eligible, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}} في حالة المراجعة؛ {new} جديدة و{learning} قيد التعلّم و{relearning} إعادة تعلّم و{suspended} معلّقة ليست فيه.',
  'l6.retention.assume.cards':
    '**البطاقات**: حُوكي {simulated, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}} من {eligible, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}} مؤهلة في حالة المراجعة ({selection}). غير مشمولة: {excludedNew} جديدة و{excludedLearning} قيد التعلّم و{excludedRelearning} إعادة تعلّم و{excludedSuspended} معلّقة و{excludedOwnSettings} في مجموعات لها احتفاظها أو أوزانها (الإعداد العام لا يحكمها).',
  'l6.retention.assume.calls':
    '**نداءات المجدول**: {schedulerCalls, plural, zero {لا نداءات} one {نداء واحد} two {نداءان} few {# نداءات} many {# نداءً} other {# نداء}}، والحد {maxCalls, plural, zero {لا نداءات} one {نداء واحد} two {نداءان} few {# نداءات} many {# نداءً} other {# نداء}}.',
  'retention.apply.confirmAria': 'تأكيد التغيير',
}
