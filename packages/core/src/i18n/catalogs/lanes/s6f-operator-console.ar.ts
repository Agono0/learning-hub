/**
 * Slice S6-F, the operator console, in Arabic (spec 15.13 SUP-003 to SUP-005).
 */
export const ar: Record<string, string> = {
  's6f.operator.title': 'وحدة تحكم المشغّل',
  's6f.operator.intro':
    'كل إجراء هنا يأتي من قائمة إجراءات الدعم. يُسجَّل كل إجراء مع من نفّذه وعلى أي مساحة عمل ولماذا ومتى، ولا يُحفظ شيء غير ذلك.',
  's6f.operator.noSecrets':
    'لا يمكن قراءة أي قيمة سرية أو عرضها هنا. أي معامل يشبه السر يُرفض ولا يُحفظ.',
  's6f.operator.workspace': 'مساحة العمل',
  's6f.operator.chooseWorkspace': 'اختر مساحة عمل',
  's6f.operator.action': 'الإجراء',
  's6f.operator.effect': 'ما يفعله',
  's6f.operator.undoAvailable': 'يمكن التراجع عنه',
  's6f.operator.undoNone': 'لا يمكن التراجع عنه',
  's6f.operator.disabled': 'غير متاح: {why}',
  's6f.operator.reason': 'السبب',
  's6f.operator.reasonHint': 'ما طلبه العميل. يُكتب في السجل.',
  's6f.operator.confirm': 'قرأت الأثر وأريد تنفيذ هذا الإجراء الدائم',
  's6f.operator.run': 'نفّذ',
  's6f.operator.running': 'جارٍ التنفيذ…',
  's6f.operator.refused': 'مرفوض: {why}',
  's6f.operator.done': 'سُجّل في {at}.',
  's6f.operator.refusedParams': 'لم يُحفظ: {names}',
  's6f.operator.counts':
    '{total, plural, zero {لا محاولات} one {محاولة واحدة} two {محاولتان} few {# محاولات} many {# محاولة} other {# محاولة}} على مساحة العمل هذه، منها {refused} مرفوضة.',
  's6f.operator.audit.title': 'إجراءات المشغّل الأخيرة',
  's6f.operator.audit.empty': 'لم يُنفَّذ أي إجراء مشغّل على مساحة العمل هذه.',
  's6f.operator.audit.allowed': 'نُفّذ',
  's6f.operator.audit.refused': 'مرفوض',
  's6f.operator.contentNone': 'لا يقرأ أي إجراء دعم محتوى المستخدم ولا يكتبه.',
}
