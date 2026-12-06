/**
 * Arabic for the offline queue list (spec 12.22 HIS-280 to HIS-282). One key per English key in
 * `./sync-queue.ts`; `npm run check:i18n` fails a key that exists in one locale and not the other.
 *
 * Wording follows the rest of the Arabic settings surface: the queue is "ما ينتظر المزامنة", a change
 * is "تغيير", and the actions are the same verbs the sync popover uses. Error codes stay Latin and
 * left to right inside the sentence, which is what the bidi algorithm already does with them.
 */
export const ar: Record<string, string> = {
  'syncQueue.title': 'ما ينتظر المزامنة',
  'syncQueue.subtitle': 'تغييرات على هذا الجهاز لم تصل إلى الخادم بعد.',
  'syncQueue.deviceNote': 'هذه القائمة محفوظة على جهازك، لذا تُقرأ نفسها دون اتصال.',
  'syncQueue.empty': 'لا شيء ينتظر. كل التغييرات محفوظة.',
  'syncQueue.emptyFiltered': 'لا يوجد تغيير في هذه الحالة.',
  'syncQueue.count':
    '{count, plural, zero {لا تغييرات} one {تغيير واحد} two {تغييران} few {# تغييرات} many {# تغييرًا} other {# تغيير}}',
  'syncQueue.hidden':
    '{count, plural, zero {لا شيء مخفي} one {واحد آخر غير معروض} two {اثنان آخران غير معروضين} few {# أخرى غير معروضة} many {# آخر غير معروض} other {# آخر غير معروض}}',
  'syncQueue.capped':
    'تُعرض الأقدم {shown}. الباقي محسوب ولم يُسقَط: لا شيء يخرج من القائمة لأن العرض توقف.',
  'syncQueue.filter.all': 'الكل',
  'syncQueue.filter.queued': 'في الانتظار',
  'syncQueue.filter.sending': 'يُرسَل',
  'syncQueue.filter.retrying': 'تُعاد المحاولة',
  'syncQueue.filter.failed': 'فشل',
  'syncQueue.filter.conflict': 'تعارض',
  'syncQueue.filterLabel': 'اعرض حالة واحدة فقط',
  'syncQueue.kind.create': 'جديد',
  'syncQueue.kind.edit': 'معدَّل',
  'syncQueue.kind.delete': 'محذوف',
  'syncQueue.kind.comment': 'تعليق',
  'syncQueue.state.queued': 'في الانتظار',
  'syncQueue.state.sending': 'يُرسَل',
  'syncQueue.state.retrying': 'تُعاد المحاولة',
  'syncQueue.state.failed': 'فشل',
  'syncQueue.state.conflict': 'تعارض',
  'syncQueue.queuedAt': 'أُضيف {when}',
  'syncQueue.timeUnknown': 'لم يُسجَّل وقت الإضافة',
  'syncQueue.noName': 'عنصر لم يعد بإمكانك فتحه',
  'syncQueue.nameUnknown': 'لم يسجّل هذا التغيير اسم العنصر',
  'syncQueue.rowTitle': '{kind} {name}',
  'syncQueue.reason.offline': 'لا يوجد اتصال. سيُرسَل تلقائيًا عند عودته.',
  'syncQueue.reason.sessionExpired': 'انتهت جلستك. سجّل الدخول من جديد لإرسال هذا التغيير.',
  'syncQueue.reason.permissionLost': 'لم تعد لديك صلاحية في {workspace}. اطلبها من مالكه.',
  'syncQueue.reason.permissionLostNoWorkspace':
    'لم تعد لديك صلاحية لتغيير هذا. اطلبها من مالك مساحة العمل.',
  'syncQueue.reason.objectDeleted': 'حُذف العنصر من مكان آخر. لم يبقَ ما يُرسَل.',
  'syncQueue.reason.payloadTooLarge': 'حجم هذا التغيير {size} والحد {limit}. اجعله أصغر.',
  'syncQueue.reason.serverRefused': 'رفض الخادم هذا التغيير. يمكنك إرساله مرة أخرى.',
  'syncQueue.reason.unknown': 'رفض شيء ما هذا التغيير. الرمز {code}.',
  'syncQueue.reason.unknownNoCode': 'رفض شيء ما هذا التغيير ولم يترك رمزًا.',
  'syncQueue.action.wait': 'انتظر الاتصال',
  'syncQueue.action.signIn': 'سجّل الدخول من جديد',
  'syncQueue.action.askOwner': 'اطلب من المالك',
  'syncQueue.action.discard': 'تخلَّ عنه',
  'syncQueue.action.reduce': 'اجعله أصغر',
  'syncQueue.action.retry': 'حاول مرة أخرى',
  'syncQueue.copyCode': 'انسخ الرمز',
  'syncQueue.copied': 'تم النسخ',
  'syncQueue.copyFailed': 'تعذّر النسخ. حدّد الرمز وانسخه يدويًا',
  'syncQueue.codeLabel': 'رمز الخطأ',
  'syncQueue.stuck':
    '{count, plural, zero {لا شيء ينتظر أكثر من يوم} one {تغيير واحد ينتظر أكثر من يوم} two {تغييران ينتظران أكثر من يوم} few {# تغييرات تنتظر أكثر من يوم} many {# تغييرًا ينتظر أكثر من يوم} other {# تغيير ينتظر أكثر من يوم}}',
  'syncQueue.stuckHint': 'الأقدم أولًا في القائمة.',
  'syncQueue.actionFor': 'إجراء هذا التغيير: {action}',
  'syncQueue.oneRowOnly': 'المحاولة ترسل هذا التغيير وحده، ويبقى الباقي في مكانه.',
  'syncQueue.size': '{size}',
}
