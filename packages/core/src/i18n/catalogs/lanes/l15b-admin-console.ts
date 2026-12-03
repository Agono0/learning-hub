/**
 * Message keys owned by the workspace admin console (spec 15.09 RPT-001 with 11.18 DRS-001,
 * 15.09 DPA-001/DPA-002, 15.35 CSV-001/CSV-002, and 15.4 ADX-005). Add this lane's keys here,
 * in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'admin.title': 'Admin console',
  'admin.intro':
    'What this workspace is doing right now: its health, where its content lives, the agreement it accepted, a member import, and the security policies that apply to everyone in it.',

  'admin.health.title': 'Workspace health',
  'admin.health.refused':
    'This summary is for workspace admins. Your own usage is on the usage screen.',
  'admin.health.open': 'Open',
  'admin.health.computedAt': 'Computed at',
  'admin.health.unread': 'Not read by this screen yet, so shown as unavailable rather than healthy:',
  'admin.health.state.healthy': 'Healthy',
  'admin.health.state.attention': 'Needs attention',
  'admin.health.state.unavailable': 'Unavailable',

  'admin.residency.title': 'Where your content lives',
  'admin.residency.refused': 'The region could not be read for this workspace.',
  'admin.residency.current': 'Content region:',
  'admin.residency.assigned': 'assigned before regions were chosen at creation',
  'admin.residency.status': 'status',
  'admin.residency.fixed': 'The region is fixed for the life of the workspace.',
  'admin.residency.movePath': 'A move path exists for this workspace.',
  'admin.residency.noMovePath':
    'There is no move path in this release, so the region cannot be changed here.',

  'admin.agreements.title': 'Agreement',
  'admin.agreements.refused': 'The agreement record could not be read for this workspace.',
  'admin.agreements.signedCopy': 'Open the signed copy',
  'admin.agreements.history': 'Versions',
  'admin.agreements.current': 'current',
  'admin.agreements.once':
    'Acceptance is recorded once and is never backdated or re-attributed. Accepting records who did it, when, and which version.',
  'admin.agreements.accept': 'Accept version',
  'admin.agreements.confirm': 'Confirm version',
  'admin.agreements.cancel': 'Cancel',

  'admin.import.title': 'Import members from a file',
  'admin.import.body':
    'One address per line, with an optional role. Check the file first: the dry run classifies every row and creates nothing. Only the rows it would invite are sent.',
  'admin.import.example': 'File shape, with an optional header:',
  'admin.import.check': 'Check the file',
  'admin.import.send': 'Send invitations',
  'admin.import.counts': 'Row counts',
  'admin.import.createsNothing': 'The check creates nothing. Nothing has been sent yet.',
  'admin.import.line': 'Line',
  'admin.import.address': 'Address',
  'admin.import.role': 'Role',
  'admin.import.verdict': 'Verdict',
  'admin.import.sent': 'Import finished',
  'admin.import.sentCount': 'invitations sent',
  'admin.import.failedCount': 'refused',
  'admin.import.skippedCount': 'rows skipped',
  'admin.import.rowClass.would_invite': 'Would invite',
  'admin.import.rowClass.already_member': 'Already a member',
  'admin.import.rowClass.already_invited': 'Already invited',
  'admin.import.rowClass.invalid_address': 'Not an email address',
  'admin.import.rowClass.unknown_role': 'Unknown role',

  'admin.security.title': 'Security policies',
  'admin.security.body':
    'The five policies that apply to everyone in this workspace, on the same screen as the rest of its administration.',
}

export const ar: Record<string, string> = {
  'admin.title': 'لوحة الإدارة',
  'admin.intro':
    'ما تفعله مساحة العمل الآن: حالتها، وأين يعيش محتواها، والاتفاقية التي قبلتها، واستيراد الأعضاء، والسياسات الأمنية التي تنطبق على كل من فيها.',

  'admin.health.title': 'حالة مساحة العمل',
  'admin.health.refused': 'هذا الملخص لمشرفي مساحة العمل. استهلاكك الخاص في شاشة الاستهلاك.',
  'admin.health.open': 'افتح',
  'admin.health.computedAt': 'حُسبت في',
  'admin.health.unread': 'لم تقرأها هذه الشاشة بعد، لذلك تظهر غير متاحة بدل أن تظهر سليمة:',
  'admin.health.state.healthy': 'سليمة',
  'admin.health.state.attention': 'تحتاج انتباهًا',
  'admin.health.state.unavailable': 'غير متاحة',

  'admin.residency.title': 'أين يعيش محتواك',
  'admin.residency.refused': 'تعذّرت قراءة المنطقة لهذه المساحة.',
  'admin.residency.current': 'منطقة المحتوى:',
  'admin.residency.assigned': 'حُدِّدت قبل أن تصبح المناطق اختيارًا عند الإنشاء',
  'admin.residency.status': 'الحالة',
  'admin.residency.fixed': 'المنطقة ثابتة طوال عمر مساحة العمل.',
  'admin.residency.movePath': 'توجد طريقة نقل لهذه المساحة.',
  'admin.residency.noMovePath':
    'لا توجد طريقة نقل في هذا الإصدار، لذلك لا يمكن تغيير المنطقة من هنا.',

  'admin.agreements.title': 'الاتفاقية',
  'admin.agreements.refused': 'تعذّرت قراءة سجل الاتفاقية لهذه المساحة.',
  'admin.agreements.signedCopy': 'افتح النسخة الموقّعة',
  'admin.agreements.history': 'الإصدارات',
  'admin.agreements.current': 'الحالي',
  'admin.agreements.once':
    'يُسجَّل القبول مرة واحدة، ولا يُعاد تأريخه ولا يُنسب إلى شخص آخر. القبول يسجّل من فعله ومتى وأي إصدار.',
  'admin.agreements.accept': 'اقبل الإصدار',
  'admin.agreements.confirm': 'أكّد الإصدار',
  'admin.agreements.cancel': 'إلغاء',

  'admin.import.title': 'استيراد الأعضاء من ملف',
  'admin.import.body':
    'عنوان واحد في كل سطر، مع دور اختياري. افحص الملف أولًا: الفحص يصنّف كل سطر ولا ينشئ شيئًا. لا تُرسَل إلا السطور التي يصنّفها كدعوات.',
  'admin.import.example': 'شكل الملف، مع رأس اختياري:',
  'admin.import.check': 'افحص الملف',
  'admin.import.send': 'أرسل الدعوات',
  'admin.import.counts': 'عدد السطور',
  'admin.import.createsNothing': 'الفحص لا ينشئ شيئًا. لم يُرسَل شيء بعد.',
  'admin.import.line': 'السطر',
  'admin.import.address': 'العنوان',
  'admin.import.role': 'الدور',
  'admin.import.verdict': 'النتيجة',
  'admin.import.sent': 'انتهى الاستيراد',
  'admin.import.sentCount': 'دعوة أُرسلت',
  'admin.import.failedCount': 'رُفضت',
  'admin.import.skippedCount': 'سطرًا تم تجاوزه',
  'admin.import.rowClass.would_invite': 'سيُدعى',
  'admin.import.rowClass.already_member': 'عضو بالفعل',
  'admin.import.rowClass.already_invited': 'مدعو بالفعل',
  'admin.import.rowClass.invalid_address': 'ليس عنوان بريد',
  'admin.import.rowClass.unknown_role': 'دور غير معروف',

  'admin.security.title': 'السياسات الأمنية',
  'admin.security.body':
    'السياسات الخمس التي تنطبق على كل من في مساحة العمل، على الشاشة نفسها مع بقية إدارتها.',
}
