/** Slice S6-E, workspace rules (WS-1): Arabic side. See s6e-workspace-rules.ts. */
export const ar: Record<string, string> = {
  's6e.rules.state.title': 'حالة مساحة العمل',
  's6e.rules.state.active': 'مساحة العمل هذه نشطة وتقبل عملًا جديدًا.',
  's6e.rules.state.suspended': 'مساحة العمل هذه معلّقة ولا تقبل عملًا جديدًا. ما زال يعمل:',
  's6e.rules.state.legal-hold':
    'مساحة العمل هذه تحت حجز قانوني. الحذف والاحتفاظ مجمّدان. ما زال يعمل:',
  's6e.rules.works.read': 'القراءة والبحث',
  's6e.rules.works.export': 'تصدير بياناتك',
  's6e.rules.works.invoices': 'تنزيل الفواتير',
  's6e.rules.works.delete': 'حذف محتواك',
  's6e.rules.retentionPaused': 'الاحتفاظ متوقف ما دام الحجز قائمًا.',
  's6e.rules.suspend': 'إيقاف مساحة العمل مؤقتًا',
  's6e.rules.lift': 'رفع الإيقاف',
  's6e.rules.suspend.hint':
    'الإيقاف يمنع العمل الجديد فقط. يستطيع الجميع القراءة والتصدير. لا يُرفع هنا إلا إيقاف طلبته أنت.',
  's6e.rules.refused': 'تم رفض الطلب.',

  's6e.rules.deletion.title': 'الحذف',
  's6e.rules.deletion.none': 'لا يوجد حذف مجدول.',
  's6e.rules.deletion.scheduled':
    'هناك حذف مجدول. الصفحات العامة تردّ على الزوار بـ «غير موجود» حتى يُلغى.',
  's6e.rules.surface.site': 'الموقع',
  's6e.rules.surface.form': 'النموذج',
  's6e.rules.surface.join-link': 'رابط الانضمام',
  's6e.rules.surface.export-link': 'رابط التصدير',
  's6e.rules.surface.notFound': 'غير موجود',

  's6e.rules.members.title': 'آخر نشاط',
  's6e.rules.members.definition':
    'آخر يوم فعل فيه العضو أي شيء في مساحة العمل هذه. التقريب مقصود ولا يظهر هنا أي سجل دراسة.',
  's6e.rules.members.boundary': 'تُعرض الأرقام الجماعية للمجموعات التي تضم {count} أو أكثر فقط.',
  's6e.rules.activity.today': 'اليوم',
  's6e.rules.activity.yesterday': 'أمس',
  's6e.rules.activity.days': 'قبل {count} أيام',
  's6e.rules.activity.weeks':
    '{count, plural, zero {قبل # أسابيع} one {قبل أسبوع} two {قبل أسبوعين} few {قبل # أسابيع} many {قبل # أسبوعًا} other {قبل # أسبوع}}',
  's6e.rules.activity.months':
    '{count, plural, zero {قبل # أشهر} one {قبل شهر} two {قبل شهرين} few {قبل # أشهر} many {قبل # شهرًا} other {قبل # شهر}}',
  's6e.rules.activity.hidden': 'غير معروض لك',

  's6e.rules.terms.title': 'شروط مساحة العمل',
  's6e.rules.terms.none': 'لا توجد شروط، فلا بوابة عند الانضمام.',
  's6e.rules.terms.accepted': 'الإصدار {version}: وافق عليه {accepted} من {total} أعضاء.',
  's6e.rules.terms.label': 'نص الشروط الجديد',
  's6e.rules.terms.hint':
    'بكلماتك أنت، حتى 20,000 حرف. الإصدار الجديد يُطلب من الأعضاء الجدد فقط، والموافقات السابقة تبقى.',
  's6e.rules.terms.save': 'حفظ كإصدار جديد',
  's6e.rules.terms.limits':
    'يُظهر السجل من وافق على أي إصدار ومتى وعبر أي دعوة. لا يُظهر إن كان النص عادلًا، وهو ليس توقيعًا.',

  's6e.invite.terms.title': 'شروط مساحة العمل هذه',
  's6e.invite.terms.agree': 'قرأتُ هذه الشروط وأوافق عليها.',
  's6e.invite.terms.decline': 'عدم الموافقة يعني عدم الانضمام. لا يُحفظ شيء من انضمام لم يحدث.',
}
