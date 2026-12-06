/**
 * Arabic half of lane ARE-BOARD (spec 24.13 reminders, 24.21 teacher board, 24.26 class
 * analytics). Keys must match ./are-board exactly; counts select on their own plural forms.
 */
export const ar: Record<string, string> = {
  'exam.reminders.title': 'التذكيرات',
  'exam.reminders.edit': 'تعديل التذكيرات',
  'exam.reminders.note':
    'اختر المراحل التي تريد تذكيرا عندها. تغييرها يعيد جدولة ما لم يُرسل بعد، أما التذكير الذي أُرسل فيبقى مرسلا.',
  'exam.reminders.milestones': 'المراحل',
  'exam.reminders.milestone.days':
    '{count, plural, zero {في يوم الاختبار} one {قبل يوم واحد} two {قبل يومين} few {قبل # أيام} many {قبل # يوما} other {قبل # يوم}}',
  'exam.reminders.morningOf': 'صباح يوم الاختبار',
  'exam.reminders.morningTime': 'وقت التذكير',
  'exam.reminders.save': 'حفظ التذكيرات',
  'exam.reminders.saving': 'جار الحفظ…',
  'exam.reminders.pending.title': 'سيُرسل',
  'exam.reminders.pending.none': 'لا تذكير مجدول لهذا التاريخ.',
  'exam.reminders.fires.milestone': '{days}، {at}',
  'exam.reminders.fires.morningOf': 'صباح يوم الاختبار، {at}',
  'exam.reminders.settled.title': 'أُرسل سابقا',
  'exam.reminders.settled.delivered': 'أُرسل {at}',
  'exam.reminders.settled.suppressed': 'لم يُرسل: {reason}',
  'exam.reminders.reason.suppress_master': 'الإشعارات متوقفة',
  'exam.reminders.reason.suppress_dnd': 'وضع عدم الإزعاج كان مفعلا',
  'exam.reminders.reason.suppress_quiet_hours': 'ساعات الهدوء',
  'exam.reminders.reason.suppress_channel': 'قناة العد التنازلي للاختبار متوقفة',
  'exam.reminders.reason.suppress_channel_hours': 'خارج ساعات القناة',
  'exam.reminders.reason.suppress_cap': 'بلغ الحد اليومي',
  'exam.reminders.failed': 'لم نستطع حفظ تذكيراتك. حاول مرة أخرى.',

  'exam.board.title': 'لوحة الاختبارات',
  'exam.board.subtitle': 'كل اختبار في مساحة العمل هذه، مع جلساته وطابور التصحيح',
  'exam.board.failed': 'لم نستطع قراءة اللوحة. حاول مرة أخرى.',
  'exam.items.failed': 'لم نستطع قراءة أسئلة هذا الاختبار. حاول مرة أخرى.',
  'exam.board.refused.title': 'للمعلمين فقط',
  'exam.board.refused.body': 'اللوحة واجهة للمعلمين. اطلب من معلم أو من مالك مساحة العمل فتحها.',
  'exam.board.empty.title': 'لا اختبارات هنا بعد',
  'exam.board.empty.body': 'شارك اختبارا في مساحة العمل هذه لتظهر جلساته وطابور تصحيحه هنا.',
  'exam.board.empty.action': 'فتح الاختبارات',
  'exam.board.back': 'كل الاختبارات',
  'exam.board.tile.open':
    '{count, plural, zero {لا جلسات مفتوحة} one {جلسة واحدة مفتوحة} two {جلستان مفتوحتان} few {# جلسات مفتوحة} many {# جلسة مفتوحة} other {# جلسة مفتوحة}}',
  'exam.board.tile.ungraded':
    '{count, plural, zero {لا جلسات بانتظار التصحيح} one {جلسة واحدة بانتظار التصحيح} two {جلستان بانتظار التصحيح} few {# جلسات بانتظار التصحيح} many {# جلسة بانتظار التصحيح} other {# جلسة بانتظار التصحيح}}',
  'exam.board.tile.none': 'لا جلسات بعد',
  'exam.board.tile.mean': 'متوسط الصف {score}',
  'exam.board.tile.meanSuppressed': 'يظهر متوسط الصف بعد {min} جلسات مصححة',
  'exam.board.tile.archived': 'مؤرشف',

  'exam.items.title': 'نتائج كل سؤال',
  'exam.items.hint':
    'النسب محسوبة من الإجابات المعطاة، مع الأعداد التي جاءت منها. تدريبات التمرين مستبعدة.',
  'exam.items.suppressed':
    'جلسات قليلة جدا لإظهار أرقام الصف بعد ({count} من {min}). الأعداد تبقى ظاهرة.',
  'exam.items.drills':
    '{count, plural, zero {لا تدريبات مستبعدة.} one {استُبعد تدريب واحد.} two {استُبعد تدريبان.} few {استُبعدت # تدريبات.} many {استُبعد # تدريبا.} other {استُبعد # تدريب.}}',
  'exam.items.question': 'السؤال',
  'exam.items.asked': 'عُرض',
  'exam.items.answered': 'أُجيب',
  'exam.items.skipped': 'تُخطي',
  'exam.items.accuracy': 'نسبة الصواب',
  'exam.items.avgTime': 'متوسط الوقت',
  'exam.items.lowSample': 'عينة صغيرة',
  'exam.items.key': 'المفتاح',
  'exam.items.dead': 'لم يختره أحد',
  'exam.items.none': 'لا سؤال مصحح في أي جلسة مغلقة بعد.',
  'exam.common.retry': 'حاول مرة أخرى',
  'exam.history.profilesFailed': 'لم نستطع تحميل ملفاتك، لذلك لا يظهر مرشح الملفات.',
  'exam.items.sittings':
    '{count, plural, zero {لا جلسات مغلقة.} one {مقروءة من جلسة مغلقة واحدة.} two {مقروءة من جلستين مغلقتين.} few {مقروءة من # جلسات مغلقة.} many {مقروءة من # جلسة مغلقة.} other {مقروءة من # جلسة مغلقة.}}',
}
