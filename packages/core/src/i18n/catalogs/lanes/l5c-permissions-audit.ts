/**
 * Message keys owned by L5c, roles, permissions and the audit trail (spec 11, PRM-040 to PRM-047).
 * Both locales, and nowhere else. Keys must be unique across the whole catalog.
 */
export const en: Record<string, string> = {
  'auditTrail.integrity.heading': 'Integrity',
  'auditTrail.integrity.never': 'The log has not been checked yet.',
  'auditTrail.integrity.ok': 'Checked {n} events on {when}. No gaps or edits found.',
  'auditTrail.integrity.okCapped':
    'Checked the newest {n} events on {when}. No gaps or edits found. Older events were not checked.',
  'auditTrail.integrity.broken':
    'Checked on {when}: the chain is broken. Someone changed or removed an event.',
  'auditTrail.integrity.verify': 'Check integrity',
  'auditTrail.integrity.verifying': 'Checking',
  'auditTrail.integrity.note':
    'This shows whether events were changed or removed. It does not stop someone with access to the database file from rewriting the whole log.',
  'auditTrail.integrity.failed': 'The check could not run. Try again.',
  'auditTrail.retention.line': 'Events are kept for {days} days, then removed in whole blocks.',
  'auditTrail.retention.range': 'You can choose between {min} and {max} days.',
  'auditTrail.denials.banner':
    '{n} refused attempts to use {what} were recorded recently. Check who is asking.',
  'auditTrail.filters.heading': 'Saved filters',
  'auditTrail.filters.empty': 'No saved filters yet.',
  'auditTrail.filters.name': 'Name for this filter',
  'auditTrail.filters.save': 'Save current filter',
  'auditTrail.filters.apply': 'Use {name}',
  'auditTrail.filters.delete': 'Delete {name}',
  'auditTrail.filters.failed': 'The filter could not be saved.',
  'auditTrail.actor.principal': 'person',
  'auditTrail.actor.token': 'access key',
  'auditTrail.actor.system': 'system',
  'auditTrail.actor.job': 'scheduled job',
  'auditTrail.surface.label': 'via {surface}',
  'auditTrail.target.deleted': 'was: {title}',
}

export const ar: Record<string, string> = {
  'auditTrail.integrity.heading': 'سلامة السجل',
  'auditTrail.integrity.never': 'لم يُفحص السجل بعد.',
  'auditTrail.integrity.ok': 'فُحص {n} حدثًا في {when}. لم يظهر أي نقص أو تعديل.',
  'auditTrail.integrity.okCapped':
    'فُحصت أحدث {n} أحداث في {when}. لم يظهر أي نقص أو تعديل. لم تُفحص الأحداث الأقدم.',
  'auditTrail.integrity.broken': 'فُحص السجل في {when}: السلسلة مقطوعة. غيّر أحدهم حدثًا أو حذفه.',
  'auditTrail.integrity.verify': 'افحص السلامة',
  'auditTrail.integrity.verifying': 'جارٍ الفحص',
  'auditTrail.integrity.note':
    'يبيّن هذا إن كانت أحداث قد عُدّلت أو حُذفت. لكنه لا يمنع من يصل إلى ملف قاعدة البيانات من إعادة كتابة السجل كله.',
  'auditTrail.integrity.failed': 'تعذّر تشغيل الفحص. حاول مرة أخرى.',
  'auditTrail.retention.line': 'تُحفظ الأحداث {days} يومًا، ثم تُزال على دفعات كاملة.',
  'auditTrail.retention.range': 'يمكنك الاختيار بين {min} و{max} يومًا.',
  'auditTrail.denials.banner': 'سُجّلت مؤخرًا {n} محاولات مرفوضة لاستخدام {what}. تحقق ممن يطلب ذلك.',
  'auditTrail.filters.heading': 'المرشحات المحفوظة',
  'auditTrail.filters.empty': 'لا توجد مرشحات محفوظة بعد.',
  'auditTrail.filters.name': 'اسم هذا المرشح',
  'auditTrail.filters.save': 'احفظ المرشح الحالي',
  'auditTrail.filters.apply': 'استخدم {name}',
  'auditTrail.filters.delete': 'احذف {name}',
  'auditTrail.filters.failed': 'تعذّر حفظ المرشح.',
  'auditTrail.actor.principal': 'شخص',
  'auditTrail.actor.token': 'مفتاح وصول',
  'auditTrail.actor.system': 'النظام',
  'auditTrail.actor.job': 'مهمة مجدولة',
  'auditTrail.surface.label': 'عبر {surface}',
  'auditTrail.target.deleted': 'كان: {title}',
}
