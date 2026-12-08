export const ar: Record<string, string> = {
  'security.intro':
    'من يستطيع الوصول إلى مساحة العمل هذه وما يجب أن يثبته للدخول. تُطبَّق التغييرات على الأعضاء عند تسجيل دخولهم التالي.',
  'security.adminOnly':
    'مالك مساحة العمل وحده يستطيع تغيير هذه السياسات. يمكنك قراءتها هنا، لكن أزرار الحفظ معطّلة.',
  'security.policy.unreadable': 'تعذّرت قراءة سياسات الأمان.',
  'security.policy.retry': 'أعد المحاولة',
  'security.readFailed': 'تعذّرت قراءة هذا.',
  'security.readFailed.retry': 'أعد المحاولة',
  'security.saved': 'تم الحفظ.',
  'security.twoFactor.title': 'تسجيل الدخول بعاملين',
  'security.twoFactor.body':
    'اطلب عاملًا ثانيًا من كل عضو. يحتفظ الأعضاء الحاليون بمهلة السماح التي تختارها قبل أن يرفض تسجيل الدخول.',
  'security.twoFactor.required': 'اطلب عاملًا ثانيًا',
  'security.twoFactor.grace': 'مهلة السماح',
  'security.twoFactor.days':
    '{days, plural, zero {# يوم} one {يوم واحد} two {يومان} few {# أيام} many {# يومًا} other {# يوم}}',
  'security.sso.title': 'الدخول الموحّد',
  'security.sso.body':
    'يسجّل الأعضاء الدخول عبر مزوّد الهوية لديك. الاتصال غير المفعّل لا يعيد توجيه أحد.',
  'security.sso.protocol': 'البروتوكول',
  'security.sso.active': 'الاتصال مفعّل',
  'security.ip.title': 'العناوين المسموحة',
  'security.ip.body':
    'هذه العناوين وحدها تصل إلى مساحة العمل. القائمة الفارغة تسمح للجميع، وأي مدخل ليس عنوان CIDR صالحًا يُرفض.',
  'security.ip.entry': 'نطاق العنوان',
  'security.ip.add': 'أضف نطاقًا',
  'security.ip.remove': 'احذف {range}',
  'security.ip.empty': 'لا نطاقات بعد، لذا كل عنوان مسموح.',
  'security.session.title': 'مدة الجلسة',
  'security.session.body':
    'كم تدوم الجلسة قبل أن يلزم تجديدها. إغلاق المتصفح ينهي الجلسة عندما تكون المدة صفرًا.',
  'security.session.window': 'تدوم الجلسة',
  'security.session.hours':
    '{hours, plural, zero {# ساعة} one {ساعة واحدة} two {ساعتان} few {# ساعات} many {# ساعة} other {# ساعة}}',
  'security.session.browser': 'حتى إغلاق المتصفح',
  'security.password.title': 'قواعد كلمة المرور',
  'security.password.body':
    'ما يجب أن تجتازه كلمة مرور العضو. الطول هو القاعدة التي تجعل التخمين مكلفًا فعلاً.',
  'security.password.minLength': 'أدنى طول',
  'security.password.breachCheck': 'ارفض كلمات المرور المسرّبة المعروفة',
  'security.password.reuse': 'عدد كلمات المرور المحفوظة',
  'security.policy.refusal.ownerOnly': 'مالك مساحة العمل وحده يستطيع تغيير هذه الإعدادات.',
  'security.twoFactor.refusal.ownFactorFirst':
    'فعّل العامل الثاني لحسابك أولًا؛ لا يمكنك أن تطلبه من المساحة وأنت لا تملكه.',
  'security.twoFactor.refusal.graceDays': 'اختر مهلة سماح من {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}.',
  'security.ipAllowlist.refusal.invalidCidr': 'تُكتب الشبكة بصيغة CIDR، مثل 203.0.113.0/24.',
  'security.ipAllowlist.refusal.labelRequired': 'أضف اسمًا للشبكة حتى يبقى واضحًا لمن هي لاحقًا.',
  'security.ipAllowlist.refusal.alreadyListed': 'هذه الشبكة موجودة في القائمة بالفعل.',
}
