/**
 * Message keys owned by the workspace security settings surface (spec 15.4 ADX-005 with 15.20
 * two-factor, 15.31 password policy, 15.40 SSO, 15.44 sessions and 15.46 IP allow-list). Add this
 * lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'security.title': 'Security',
  'security.intro':
    'Who can reach this workspace and what they must prove to get in. Changes apply to members at their next sign-in.',
  'security.adminOnly':
    'Only the workspace owner can change these policies. You can read them here, but the save buttons are disabled.',
  'security.saved': 'Saved.',
  'security.twoFactor.title': 'Two-factor sign-in',
  'security.twoFactor.body':
    'Require a second factor from every member. Existing members keep the grace window you choose before sign-in refuses them.',
  'security.twoFactor.required': 'Require a second factor',
  'security.twoFactor.grace': 'Grace window',
  'security.twoFactor.days': '{days, plural, one {# day} other {# days}}',
  'security.sso.title': 'Single sign-on',
  'security.sso.body':
    'Members sign in through your identity provider. An inactive connection never redirects anyone.',
  'security.sso.protocol': 'Protocol',
  'security.sso.active': 'Connection is live',
  'security.ip.title': 'Allowed addresses',
  'security.ip.body':
    'Only these addresses reach the workspace. An empty list allows everyone, and an entry that is not a valid CIDR address is refused.',
  'security.ip.entry': 'Address range',
  'security.ip.add': 'Add range',
  'security.ip.remove': 'Remove {range}',
  'security.ip.empty': 'No ranges yet, so every address is allowed.',
  'security.session.title': 'Session length',
  'security.session.body':
    'How long a sign-in lasts before it must be renewed. Closing the browser ends a session when the length is zero.',
  'security.session.window': 'Sign-in lasts',
  'security.session.hours': '{hours, plural, one {# hour} other {# hours}}',
  'security.session.browser': 'Until the browser closes',
  'security.password.title': 'Password rules',
  'security.password.body':
    'What a member password must pass. Length is the one rule that reliably makes guessing expensive.',
  'security.password.minLength': 'Minimum length',
  'security.password.breachCheck': 'Refuse known breached passwords',
  'security.password.reuse': 'Passwords remembered',
}

export const ar: Record<string, string> = {
  'security.title': 'الأمان',
  'security.intro':
    'من يستطيع الوصول إلى مساحة العمل هذه وما يجب أن يثبته للدخول. تُطبَّق التغييرات على الأعضاء عند تسجيل دخولهم التالي.',
  'security.adminOnly':
    'مالك مساحة العمل وحده يستطيع تغيير هذه السياسات. يمكنك قراءتها هنا، لكن أزرار الحفظ معطّلة.',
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
}
