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
  's6e.rules.wrongWorkspace': 'هذا الطلب يخص مساحة عمل أخرى. أعد تحميل الصفحة وحاول مرة أخرى.',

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
  's6e.rules.members.boundary':
    'تُعرض الأرقام الجماعية للمجموعات التي تضم {count, plural, zero {# أعضاء} one {عضوًا واحدًا} two {عضوين} few {# أعضاء} many {# عضوًا} other {# عضو}} أو أكثر فقط.',
  's6e.rules.activity.today': 'اليوم',
  's6e.rules.activity.yesterday': 'أمس',
  's6e.rules.activity.days':
    '{count, plural, zero {اليوم} one {قبل يوم} two {قبل يومين} few {قبل # أيام} many {قبل # يومًا} other {قبل # يوم}}',
  's6e.rules.activity.weeks':
    '{count, plural, zero {قبل # أسابيع} one {قبل أسبوع} two {قبل أسبوعين} few {قبل # أسابيع} many {قبل # أسبوعًا} other {قبل # أسبوع}}',
  's6e.rules.activity.months':
    '{count, plural, zero {قبل # أشهر} one {قبل شهر} two {قبل شهرين} few {قبل # أشهر} many {قبل # شهرًا} other {قبل # شهر}}',
  's6e.rules.activity.hidden': 'غير معروض لك',

  's6e.rules.terms.title': 'شروط مساحة العمل',
  's6e.rules.terms.none': 'لا توجد شروط، فلا بوابة عند الانضمام.',
  's6e.rules.terms.accepted':
    'الإصدار {version}: وافق عليه {accepted} من {total, plural, zero {# أعضاء} one {عضو واحد} two {عضوين} few {# أعضاء} many {# عضوًا} other {# عضو}}.',
  's6e.rules.terms.label': 'نص الشروط الجديد',
  's6e.rules.terms.hint':
    'بكلماتك أنت، حتى 20,000 حرف. الإصدار الجديد يُطلب من الأعضاء الجدد فقط، والموافقات السابقة تبقى.',
  's6e.rules.terms.save': 'حفظ كإصدار جديد',
  's6e.rules.terms.limits':
    'يُظهر السجل من وافق على أي إصدار ومتى وعبر أي دعوة. لا يُظهر إن كان النص عادلًا، وهو ليس توقيعًا.',

  's6e.invite.terms.title': 'شروط مساحة العمل هذه',
  's6e.invite.terms.agree': 'قرأتُ هذه الشروط وأوافق عليها.',
  's6e.invite.terms.decline': 'عدم الموافقة يعني عدم الانضمام. لا يُحفظ شيء من انضمام لم يحدث.',

  's6e.limits.title': 'حدود الخطة',
  's6e.limits.body': 'الأرقام نفسها التي يستخدمها الرفض، فلا يخالف التحذير الرفض أبدًا.',
  's6e.limits.none': 'لا حدّ قريب.',
  's6e.limits.at': 'تم بلوغ هذا الحد. يُرفض العمل الجديد من هذا النوع حتى ينخفض.',
  's6e.limits.approaching': 'يقترب هذا الحد. لا شيء محظور بعد.',
  's6e.limits.uncapped': 'بلا حد',
  's6e.limits.ai': 'طلبات الذكاء الاصطناعي المستضافة هذا الشهر',
  's6e.limits.storage': 'التخزين المستضاف',
  's6e.limits.pages': 'الصفحات المنشورة',
  's6e.limits.automation': 'تشغيلات الأتمتة هذا الشهر',
  's6e.limits.seats': 'المقاعد',
  's6e.limits.way.upgrade': 'الانتقال إلى خطة أكبر',
  's6e.limits.way.reduce': 'إزالة ما لم تعد تحتاجه',
  's6e.limits.way.wait': 'الانتظار إلى الفترة القادمة',
  's6e.limits.dismiss': 'إخفاء هذا التنبيه',
  's6e.limits.threshold': 'ينبّه الحد عند 90% ثم عند بلوغه. لا شيء يُبطّأ قبل الحد.',

  's6e.mail.title': 'بريد الدعوات',
  's6e.mail.body': 'ما أفاد به نظام البريد عن كل دعوة، والإجراءات التي تسمح بها حالتها فقط.',
  's6e.mail.none': 'لا توجد دعوة بانتظار بريد.',
  's6e.mail.sends':
    '{count, plural, zero {لم يُرسل بعد} one {أُرسل مرة واحدة} two {أُرسل مرتين} few {أُرسل # مرات} many {أُرسل # مرة} other {أُرسل # مرة}}',
  's6e.mail.state.sending': 'قيد الإرسال',
  's6e.mail.state.sent': 'أُرسل؛ لم يؤكّده خادمهم بعد',
  's6e.mail.state.delivered': 'وصل إلى خادم بريدهم',
  's6e.mail.state.bounced': 'ارتدّ',
  's6e.mail.state.complained': 'صنّفه المستلم كبريد مزعج',
  's6e.mail.deliveredNote': 'الوصول يعني أن خادم بريدهم قبله. وهو ليس دليلًا على أن أحدًا قرأه.',
  's6e.mail.bounce.address_rejected': 'رفض خادم بريدهم العنوان: لا يوجد صندوق بهذا الاسم.',
  's6e.mail.bounce.mailbox_full': 'الصندوق ممتلئ، فلم يُقبل البريد.',
  's6e.mail.bounce.server_refused': 'رفض خادم بريدهم الرسالة. وهذا عادة مؤقت.',
  's6e.mail.complaintNote': 'صنّف المستلم هذا البريد كبريد مزعج.',
  's6e.mail.action.fix_address': 'صحّح العنوان وادعُ من جديد',
  's6e.mail.action.resend': 'أرسله مرة أخرى إلى العنوان نفسه',
  's6e.mail.action.revoke': 'ألغِ الدعوة',
  's6e.mail.resend': 'أرسله مرة أخرى',
  's6e.mail.resendLater': 'يمكن إعادة الإرسال من {at}.',
  's6e.mail.resendFailed': 'لم تُرسل الرسالة مرة أخرى.',
  's6e.mail.newLink': 'أرسل رابطًا جديدًا',
  's6e.mail.extend': 'أضف سبعة أيام',
  's6e.mail.actionFailed': 'لم ينجح ذلك.',
  's6e.mail.expiry': 'حالة البريد لا تمدّد صلاحية الدعوة ولا تقصّرها.',
}
