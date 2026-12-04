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
  'admin.health.computedAt': 'Computed at',
  'admin.health.unread':
    'Not read by this screen yet, so shown as unavailable rather than healthy:',
  'admin.health.state.healthy': 'Healthy',
  'admin.health.state.attention': 'Needs attention',
  'admin.health.state.unavailable': 'Unavailable',

  'admin.residency.title': 'Where your content lives',
  'admin.residency.refused': 'The region could not be read for this workspace.',
  'admin.sessions.title': 'Member sessions',
  'admin.sessions.body':
    'How many sessions each member has open, and when they were last active. Places and devices are never shown here.',
  'admin.sessions.refused': 'The session counts could not be read for this workspace.',
  'admin.sessions.active': 'Active sessions',
  'admin.sessions.lastActive': 'Last active',
  'admin.sessions.none': 'No active sessions',
  'admin.sessions.end': 'End sessions',
  'admin.sessions.endNotAllowed': "Only an owner or an admin can end a member's sessions.",
  'admin.sessions.endConfirm':
    'End every active session for {name}? They will be signed out on all devices, and they are emailed with the reason you give.',
  'admin.sessions.endReason': 'Reason (sent to the member)',
  'admin.sessions.endGo': 'End sessions for {name}',
  'admin.sessions.endCancel': 'Cancel',
  'admin.sessions.ended': '{count} sessions ended for {name}.',
  'admin.residency.changeable': 'This workspace can be moved to another region.',
  'admin.import.createNeedsCheck':
    'Check the file first; invitations are created only for the rows the check would invite.',
  'admin.health.row.db': 'Database',
  'admin.health.row.push': 'Push notifications',
  'admin.health.source.seat': 'the seat count',
  'admin.plan.studio': 'Studio',
  'admin.meter.members': 'Members',
  'admin.residency.state.current': 'current region',
  'admin.residency.state.available': 'available to move to',
  'admin.residency.current': 'Content region:',
  'admin.residency.assigned': 'assigned before regions were chosen at creation',
  'admin.residency.status': 'status',
  'admin.residency.state.live': 'live',
  'admin.residency.state.planned': 'planned',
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
  'admin.import.counts': 'Row counts',
  'admin.import.createsNothing': 'The check creates nothing. Nothing has been sent yet.',
  'admin.import.line': 'Line',
  'admin.import.address': 'Address',
  'admin.import.role': 'Role',
  'admin.import.verdict': 'Verdict',
  'admin.import.sent': 'Import finished',
  'admin.import.sentCount':
    '{count, plural, one {# invitation created} other {# invitations created}}',
  'admin.import.failedCount': '{count, plural, one {# refused} other {# refused}}',
  'admin.import.skippedCount': '{count, plural, one {# row skipped} other {# rows skipped}}',
  'admin.import.rowClass.would_invite': 'Would invite',
  'admin.import.rowClass.already_member': 'Already a member',
  'admin.import.rowClass.already_invited': 'Already invited',
  'admin.import.rowClass.invalid_address': 'Not an email address',
  'admin.import.rowClass.unknown_role': 'Unknown role',
  'admin.import.create': 'Create invitations',
  'admin.import.noEmail':
    'Invitations are created here and are not emailed. Copy each link and share it yourself; until it is accepted the person sees the invitation page for this workspace.',
  'admin.import.link': 'Invitation link',
  'admin.import.copyHint': 'Copy this link and send it to:',

  'admin.health.row.plan_and_trial': 'Plan and trial',
  'admin.health.row.meters': 'Meters',
  'admin.health.row.retention': 'Retention',
  'admin.health.row.webhooks': 'Webhooks',
  'admin.health.row.backup': 'Backup',
  'admin.health.row.members': 'Members',
  'admin.health.source.local-default': 'the local settings on this install',
  'admin.health.source.billing': 'billing',
  'admin.health.source.cached': 'the last resolved billing answer',
  'admin.health.source.fallback-free': 'the free plan, after billing stayed unreachable',
  'admin.health.source.unknown': 'a source this screen does not name',
  'admin.plan.free': 'free',
  'admin.plan.paid': 'paid',
  'admin.health.plan.line': 'The {plan} plan resolved from {source}.',
  'admin.health.plan.warnings':
    '{count, plural, one {# resolution warning is open.} other {# resolution warnings are open.}}',
  'admin.health.meters.none': 'No meter is at or over its limit.',
  'admin.health.meters.some':
    '{count, plural, one {# meter is at or over its limit:} other {# meters are at or over their limits:}}',
  'admin.health.members.seats':
    '{count, plural, one {# billable seat in use} other {# billable seats in use}}',
  'admin.health.members.invited':
    '{count, plural, one {# pending invitation} other {# pending invitations}}',
  'admin.health.unavailable.line': 'This source could not be read.',
  'admin.meter.ai_requests_monthly': 'AI requests this month',
  'admin.meter.hosted_storage_bytes': 'Hosted storage',
  'admin.meter.published_pages': 'Published pages',
  'admin.meter.automation_runs_monthly': 'Automation runs this month',
  'admin.meter.workspace_seats': 'Workspace seats',

  'admin.security.title': 'Security policies',
  'admin.security.body':
    'The five policies that apply to everyone in this workspace, on the same screen as the rest of its administration.',

  'admin.runtime.title': 'Database and switches',
  'admin.runtime.intro':
    'What the database file has applied and what a seed would do to it, read from the rows the migration runner writes and from the seed guard itself.',
  'admin.runtime.version': 'Schema version (file / this build)',
  'admin.runtime.applied': 'Applied migrations',
  'admin.runtime.pending': 'Registry steps not run',
  'admin.runtime.none': 'None',
  'admin.runtime.seed.allowed': 'A seed would run on this target.',
  'admin.runtime.seed.refused': 'A seed would be refused on this target.',
  'admin.runtime.unavailable': 'Not read: the database state could not be loaded.',
}

export const ar: Record<string, string> = {
  'admin.title': 'لوحة الإدارة',
  'admin.intro':
    'ما تفعله مساحة العمل الآن: حالتها، وأين يعيش محتواها، والاتفاقية التي قبلتها، واستيراد الأعضاء، والسياسات الأمنية التي تنطبق على كل من فيها.',

  'admin.health.title': 'حالة مساحة العمل',
  'admin.health.refused': 'هذا الملخص لمشرفي مساحة العمل. استهلاكك الخاص في شاشة الاستهلاك.',
  'admin.health.computedAt': 'حُسبت في',
  'admin.health.unread': 'لم تقرأها هذه الشاشة بعد، فتعرض كل منها «تعذّرت القراءة» بدل «سليمة»:',
  'admin.health.state.healthy': 'لا مشكلة',
  'admin.health.state.attention': 'بحاجة إلى انتباه',
  'admin.health.state.unavailable': 'تعذّرت القراءة',

  'admin.residency.title': 'أين يعيش محتواك',
  'admin.residency.refused': 'تعذّرت قراءة المنطقة لهذه المساحة.',
  'admin.sessions.title': 'جلسات الأعضاء',
  'admin.sessions.body':
    'كم جلسة مفتوحة لكل عضو، ومتى كان آخر نشاط. لا تُعرض الأماكن ولا الأجهزة هنا.',
  'admin.sessions.refused': 'تعذّرت قراءة عدد الجلسات لهذه المساحة.',
  'admin.sessions.active': 'الجلسات النشطة',
  'admin.sessions.lastActive': 'آخر نشاط',
  'admin.sessions.none': 'لا جلسات نشطة',
  'admin.sessions.end': 'إنهاء الجلسات',
  'admin.sessions.endNotAllowed': 'إنهاء جلسات عضو متاح للمالك أو المدير فقط.',
  'admin.sessions.endConfirm':
    'إنهاء كل جلسات {name} النشطة؟ سيُسجَّل خروجه من كل الأجهزة، ويصله بريد بالسبب الذي تكتبه.',
  'admin.sessions.endReason': 'السبب (يُرسل إلى العضو)',
  'admin.sessions.endGo': 'إنهاء جلسات {name}',
  'admin.sessions.endCancel': 'إلغاء',
  'admin.sessions.ended': 'تم إنهاء {count} جلسة لـ {name}.',
  'admin.residency.changeable': 'يمكن نقل هذه المساحة إلى منطقة أخرى.',
  'admin.import.createNeedsCheck': 'افحص الملف أولًا؛ لا تُنشأ الدعوات إلا للصفوف التي يقبلها الفحص.',
  'admin.health.row.db': 'قاعدة البيانات',
  'admin.health.row.push': 'الإشعارات الفورية',
  'admin.health.source.seat': 'عدد المقاعد',
  'admin.plan.studio': 'الاستوديو',
  'admin.meter.members': 'الأعضاء',
  'admin.residency.state.current': 'المنطقة الحالية',
  'admin.residency.state.available': 'متاحة للانتقال إليها',
  'admin.residency.current': 'منطقة المحتوى:',
  'admin.residency.assigned': 'حُدِّدت قبل أن تصبح المناطق اختيارًا عند الإنشاء',
  'admin.residency.status': 'الحالة',
  'admin.residency.state.live': 'مباشرة',
  'admin.residency.state.planned': 'مخطّط لها',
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
    'يسجل القبول مرة واحدة، ولا يمكن تغيير تاريخه ولا نسبته إلى شخص آخر. ويسجّل القبول من قام به ومتى وأي إصدار.',
  'admin.agreements.accept': 'اقبل الإصدار',
  'admin.agreements.confirm': 'أكّد الإصدار',
  'admin.agreements.cancel': 'إلغاء',

  'admin.import.title': 'استيراد الأعضاء من ملف',
  'admin.import.body':
    'عنوان واحد في كل سطر، مع دور اختياري. افحص الملف أولًا: الفحص يصنّف كل سطر ولا ينشئ شيئًا. لا تُرسَل إلا السطور التي يصنّفها كدعوات.',
  'admin.import.example': 'شكل الملف، مع رأس اختياري:',
  'admin.import.check': 'افحص الملف',
  'admin.import.counts': 'عدد السطور',
  'admin.import.createsNothing': 'الفحص لا ينشئ شيئًا. لم يُرسَل شيء بعد.',
  'admin.import.line': 'السطر',
  'admin.import.address': 'العنوان',
  'admin.import.role': 'الدور',
  'admin.import.verdict': 'النتيجة',
  'admin.import.sent': 'اكتمل الاستيراد',
  'admin.import.sentCount':
    '{count, plural, zero {لم تُنشأ أي دعوة} one {أُنشئت دعوة واحدة} two {أُنشئت دعوتان} few {أُنشئت # دعوات} many {أُنشئت # دعوة} other {أُنشئت # دعوة}}',
  'admin.import.failedCount':
    '{count, plural, zero {لم تُرفض أي دعوة} one {رُفضت دعوة واحدة} two {رُفضت دعوتان} few {رُفضت # دعوات} many {رُفضت # دعوة} other {رُفضت # دعوة}}',
  'admin.import.skippedCount':
    '{count, plural, zero {لم يتم تجاوز أي سطر} one {تم تجاوز سطر واحد} two {تم تجاوز سطرين} few {تم تجاوز # سطور} many {تم تجاوز # سطرًا} other {تم تجاوز # سطر}}',
  'admin.import.rowClass.would_invite': 'سيُدعى',
  'admin.import.rowClass.already_member': 'عضو بالفعل',
  'admin.import.rowClass.already_invited': 'مدعو بالفعل',
  'admin.import.rowClass.invalid_address': 'ليس عنوان بريد',
  'admin.import.rowClass.unknown_role': 'دور غير معروف',
  'admin.import.create': 'إنشاء الدعوات',
  'admin.import.noEmail':
    'تُنشأ الدعوات هنا ولا تُرسَل بالبريد. انسخ كل رابط وشاركه بنفسك؛ وإلى أن تُقبل الدعوة، يرى الشخص صفحة الدعوة لهذه المساحة.',
  'admin.import.link': 'رابط الدعوة',
  'admin.import.copyHint': 'انسخ هذا الرابط وأرسله إلى:',

  'admin.health.row.plan_and_trial': 'الخطة والتجربة',
  'admin.health.row.meters': 'العدّادات',
  'admin.health.row.retention': 'مدة الاحتفاظ',
  'admin.health.row.webhooks': 'الويب هوك',
  'admin.health.row.backup': 'النسخ الاحتياطي',
  'admin.health.row.members': 'الأعضاء',
  'admin.health.source.local-default': 'الإعدادات المحلية على هذا التنصيب',
  'admin.health.source.billing': 'الفوترة',
  'admin.health.source.cached': 'آخر نتيجة محفوظة من الفوترة',
  'admin.health.source.fallback-free': 'الخطة المجانية بعد تعذّر الوصول إلى الفوترة',
  'admin.health.source.unknown': 'مصدر لا تسمّيه هذه الشاشة',
  'admin.plan.free': 'مجانية',
  'admin.plan.paid': 'مدفوعة',
  'admin.health.plan.line': 'الخطة {plan}، محسومة من {source}.',
  'admin.health.plan.warnings':
    '{count, plural, zero {لا تحذيرات مفتوحة.} one {تحذير واحد مفتوح.} two {تحذيران مفتوحان.} few {# تحذيرات مفتوحة.} many {# تحذيرًا مفتوحًا.} other {# تحذير مفتوح.}}',
  'admin.health.meters.none': 'لا عدّاد بلغ حدّه أو تجاوزه.',
  'admin.health.meters.some':
    '{count, plural, zero {لا عدّاد بلغ حدّه.} one {عدّاد واحد بلغ حدّه أو تجاوزه:} two {عدّادان بلغا حدّهما أو تجاوزاه:} few {# عدّادات بلغت حدّها أو تجاوزته:} many {# عدّادًا بلغ حدّه أو تجاوزه:} other {# عدّاد بلغ حدّه أو تجاوزه:}}',
  'admin.health.members.seats':
    '{count, plural, zero {لا مقاعد محسوبة} one {مقعد واحد محسوب} two {مقعدان محسوبان} few {# مقاعد محسوبة} many {# مقعدًا محسوبًا} other {# مقعد محسوب}}',
  'admin.health.members.invited':
    '{count, plural, zero {لا دعوات معلّقة} one {دعوة واحدة معلّقة} two {دعوتان معلّقتان} few {# دعوات معلّقة} many {# دعوة معلّقة} other {# دعوة معلّقة}}',
  'admin.health.unavailable.line': 'تعذّرت قراءة هذا المصدر.',
  'admin.meter.ai_requests_monthly': 'طلبات الذكاء الاصطناعي هذا الشهر',
  'admin.meter.hosted_storage_bytes': 'التخزين المستضاف',
  'admin.meter.published_pages': 'الصفحات المنشورة',
  'admin.meter.automation_runs_monthly': 'تشغيلات الأتمتة هذا الشهر',
  'admin.meter.workspace_seats': 'مقاعد مساحة العمل',

  'admin.security.title': 'السياسات الأمنية',
  'admin.security.body':
    'السياسات الخمس التي تنطبق على كل من في مساحة العمل، على الشاشة نفسها مع بقية إدارتها.',

  'admin.runtime.title': 'قاعدة البيانات والمفاتيح',
  'admin.runtime.intro':
    'ما طبّقته قاعدة البيانات وما سيفعله البذر بها، مقروءًا من الصفوف التي يكتبها مشغّل الترحيلات ومن حارس البذر نفسه.',
  'admin.runtime.version': 'إصدار المخطط (الملف / هذا البناء)',
  'admin.runtime.applied': 'الترحيلات المطبّقة',
  'admin.runtime.pending': 'خطوات السجل غير المنفّذة',
  'admin.runtime.none': 'لا شيء',
  'admin.runtime.seed.allowed': 'سيعمل البذر على هذا الهدف.',
  'admin.runtime.seed.refused': 'سيُرفض البذر على هذا الهدف.',
  'admin.runtime.unavailable': 'لم يُقرأ: تعذّر تحميل حالة قاعدة البيانات.',
}
