/**
 * State-message keys (m1): sentences a component keeps in state and renders into a callout, a
 * status line or a hint, found by the state-setter literal scan (#2884 follow-up). Add this lane's
 * keys here, in both locales, and nowhere else.
 */
export const ar: Record<string, string> = {
  'm1.operator.workspaceListUnreadable': 'تعذّرت قراءة قائمة مساحات العمل.',
  'm1.operator.workspaceUnreadable': 'تعذّر على لوحة التحكم قراءة مساحة العمل هذه.',
  'm1.operator.actionFailed': 'تعذّر تشغيل الإجراء.',
  'm1.comments.threadNotRestored': 'تعذّرت إعادة هذا النقاش. لم يتغير شيء.',
  'm1.comments.threadNotDeleted': 'تعذّر حذف هذا النقاش. لم يتغير شيء.',
  'm1.links.pageNotCreated': 'تعذّر إنشاء تلك الصفحة. قد توجد صفحة بهذا العنوان بالفعل.',
  'm1.share.channelUnhosted':
    'لم يعد هذا المركز يستضيف تلك القناة. يحتفظ المشتركون الحاليون بنسخهم.',
  'm1.share.hostedChannelUnreadable': 'تعذّرت قراءة القناة المستضافة.',
  'm1.share.noWebAddress': 'ليس لهذه النافذة عنوان ويب لجلب القناة منه.',
  'm1.share.channelNotFound': 'لم يُعثر على تلك القناة لدى مضيفها.',
  'm1.study.listNotChecked': 'تعذّر فحص القائمة. اعرضها مرة أخرى وأعد المحاولة.',
  'common.copy.failed': 'تعذّر النسخ. حدّد النص وانسخه بنفسك.',

  // ---- the calendar feed panel's validation refusal and the share dialog's two failures ----
  'm1.calendar.nameAndUrlRequired': 'أدخل اسمًا للتقويم ورابط تغذيته الذي يبدأ بـ https.',
  'm1.share.settingsNotLoaded': 'تعذّر تحميل إعدادات المشاركة.',
  'm1.share.changeNotSaved': 'لم يُحفظ هذا التغيير. لم يتغيّر شيء.',
  'm1.share.dialog.close':
    'أغلق نافذة المشاركة',
  'm1.share.dialog.broken':
    'لهذه الصفحة صلاحياتها الخاصة ولم تعد تتبع الصفحة الأعلى.',
  'm1.share.dialog.inherited':
    'تتبع هذه الصفحة صلاحيات الصفحة التي فوقها.',
  'm1.share.dialog.refusal.above':
    'لا يمكن لصفحة أن تمنح أكثر مما تمنحه الصفحة التي فوقها.',
  'm1.share.dialog.refusal.gives':
    'الصفحة التي فوقها تمنح',
  'm1.share.dialog.refusal.givesNothing':
    'الصفحة التي فوقها لا تمنح شيئًا.',
  'm1.share.dialog.refusal.denied':
    'الصفحة التي فوقها تمنع هذا الشخص، فلا يمكن لهذه الصفحة السماح له.',
  'm1.share.dialog.refusal.openParent':
    'افتح الصفحة التي فوقها',
  'm1.share.dialog.loading':
    'جارٍ تحميل من يستطيع فتح هذه الصفحة',
  'm1.share.dialog.people.empty':
    'لا يستطيع أحد غيرك فتح هذه الصفحة بعد.',
  'm1.share.dialog.people.owner':
    'مالك هذه الصفحة',
  'm1.share.dialog.people.levelFor':
    'المستوى لـ',
  'm1.share.dialog.people.remove':
    'أزل هذا الشخص',
  'm1.share.dialog.add.label':
    'شخص أو بريد إلكتروني لإضافته',
  'm1.share.dialog.add.placeholder':
    'أضف شخصًا',
  'm1.share.dialog.add.level':
    'المستوى للشخص الذي تضيفه',
  'm1.share.dialog.add.submit':
    'أضف هذا الشخص',
  'm1.share.dialog.link.title':
    'مشاركة الرابط',
  'm1.share.dialog.link.who':
    'من يسمح له الرابط بالدخول',
  'm1.share.dialog.link.allows':
    'ما يسمح به الرابط',
  'm1.share.dialog.link.creating':
    'جارٍ إنشاء الرابط',
  'm1.share.dialog.link.revoke':
    'ألغِ الرابط',
  'm1.share.dialog.break.why':
    'الفصل يُبقي لهذه الصفحة أشخاصها ورابطها.',
  'm1.share.dialog.restore.why':
    'الاستعادة تجعل هذه الصفحة تتبع أباها من جديد، وتُسقط الأشخاص المضافين هنا.',
  'm1.share.dialog.break.action':
    'أوقف التوريث',
  'm1.share.dialog.restore.action':
    'استعد التوريث',
  'm1.share.dialog.restore.confirm':
    'الاستعادة تزيل الأشخاص المضافين إلى هذه الصفحة. اختر «استعد» مرة أخرى للتأكيد.',
  'm1.share.dialog.link.off':
    'الأشخاص الذين شاركتهم فقط',
  'm1.share.dialog.link.workspace':
    'أي شخص في مساحة العمل هذه لديه الرابط',
  'm1.share.dialog.link.anyone':
    'أي شخص لديه الرابط',
}
