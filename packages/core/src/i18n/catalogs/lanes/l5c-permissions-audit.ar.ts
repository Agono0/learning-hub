export const ar: Record<string, string> = {
  'auditTrail.integrity.heading': 'سلامة السجل',
  'auditTrail.integrity.never': 'لم يُفحص السجل بعد.',
  'auditTrail.integrity.ok':
    'فُحص {n, plural, zero {لا أحداث} one {حدث واحد} two {حدثان} few {# أحداث} many {# حدثًا} other {# حدث}} في {when}. لم يظهر أي نقص أو تعديل.',
  'auditTrail.integrity.okCapped':
    'فُحصت أحدث {n, plural, zero {لا أحداث} one {حدث واحد} two {حدثين} few {# أحداث} many {# حدثًا} other {# حدث}} في {when}. لم يظهر أي نقص أو تعديل. لم تُفحص الأحداث الأقدم.',
  'auditTrail.integrity.broken': 'فُحص السجل في {when}: السلسلة مقطوعة. غيّر أحدهم حدثًا أو حذفه.',
  'auditTrail.integrity.verify': 'افحص السلامة',
  'auditTrail.integrity.verifying': 'جارٍ الفحص',
  'auditTrail.integrity.note':
    'يبيّن هذا إن كانت أحداث قد عُدّلت أو حُذفت. لكنه لا يمنع من يصل إلى ملف قاعدة البيانات من إعادة كتابة السجل كله.',
  'auditTrail.integrity.failed': 'تعذّر تشغيل الفحص. حاول مرة أخرى.',
  'auditTrail.retention.line':
    'تُحفظ الأحداث {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}، ثم تُزال على دفعات كاملة.',
  'auditTrail.retention.range': 'يمكنك الاختيار بين {min} و{max, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}.',
  'auditTrail.denials.banner':
    'سُجّلت مؤخرًا {n, plural, zero {لا محاولات مرفوضة} one {محاولة مرفوضة واحدة} two {محاولتان مرفوضتان} few {# محاولات مرفوضة} many {# محاولة مرفوضة} other {# محاولة مرفوضة}} لاستخدام {what}. تحقق ممن يطلب ذلك.',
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
