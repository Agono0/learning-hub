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
}
