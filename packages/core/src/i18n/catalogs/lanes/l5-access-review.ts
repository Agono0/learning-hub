/**
 * Message keys owned by the access review (spec 11.104, PRM-1080 to PRM-1089). Add this lane's keys
 * here, in both locales, and nowhere else. Integrated: `scripts/gen-lane-catalogs.mjs` reads this
 * directory and writes the registry `files.ts` and the two maps `en-lanes.ts` and `ar-lanes.ts`, so a
 * lane is added by adding its file and there is no line to add by hand. What this lane still needs is
 * a screen.
 *
 * Marked, not deleted: nothing renders these keys yet. The only code that names any of them is
 * `packages/core/src/permissions/review.ts`, which returns the seven limit sentences as message keys
 * and is imported by nothing but its own test, so the copy below ships in both locales with no
 * component asking for it. The spec area is unbuilt, not abandoned. The screen is tracked as "The
 * access review module is reachable from a route and a screen"
 * (todo-01M99SBJCTF8NHTQBTXV5PG0V9).
 *
 * The seven limit sentences are separate keys on purpose: the spec asks for each limit to be its own
 * Arabic sentence so the list survives translation in order.
 */
export const en: Record<string, string> = {
  'access.review.title': 'Access review',
  'access.review.subtitle':
    'Everyone in this workspace, the role they hold, and what they can change. Nothing changes until you record a decision.',
  'access.review.error.load': 'Could not load the review. Try again.',
  'access.review.start.action': 'Start a review',
  'access.review.start.archived': 'This workspace is archived, so a review cannot start.',
  'access.review.start.grant': 'Starting a review needs the member management capability.',
  'access.review.scope.workspace': 'Whole workspace',
  'access.review.scope.folder': 'Folder: {name}',
  'access.review.header.silent':
    '{count, plural, one {# person has not answered} other {# people have not answered}}',
  'access.review.header.snapshot': 'This is a snapshot taken at {time}.',
  'access.review.row.role': 'Role: {role}',
  'access.review.row.manageable':
    '{count, plural, one {# item they can change} other {# items they can change}}',
  'access.review.row.guest': 'Guest',
  'access.review.row.silent': 'Has not answered',
  'access.review.row.owner': 'The owner is outside the review. Only a transfer changes an owner.',
  'access.review.answer.still': 'Still needed',
  'access.review.answer.noLonger': 'No longer needed',
  'access.review.answer.none': 'No answer',
  'access.review.decision.keep': 'Keep',
  'access.review.decision.lower': 'Lower',
  'access.review.decision.remove': 'Remove',
  'access.review.decision.line': 'Write one line. The person will read it.',
  'access.review.decision.recommendation':
    'Recorded as a recommendation. Only the owner can apply it.',
  'access.review.close.action': 'Close the review',
  'access.review.close.confirm':
    '{applied, plural, one {# decision will apply} other {# decisions will apply}} together, and {kept, plural, one {# person stays} other {# people stay}} because no decision was recorded.',
  'access.review.close.skipped':
    'The workspace is archived, so this review closed without applying anything.',
  'access.review.record.heading': 'The record',
  'access.review.record.kept': 'Kept, no decision recorded',
  'access.review.record.retention': 'Kept for two years.',
  'access.review.export.action': 'Export the review',
  'access.review.export.warning': 'A table of ids, roles and decisions, with no item text.',
  'access.review.schedule.label': 'Review again every {days, plural, one {# day} other {# days}}',
  'access.review.limits.heading': 'What a review cannot promise',
  'access.review.limit.need':
    'It cannot check that a person still needs their access. The answer and the decision are both human.',
  'access.review.limit.owner':
    'It cannot decide anything about the owner. A transfer is the only path that changes an owner.',
  'access.review.limit.admins':
    'It cannot make two admins lower each other. The owner is the tie break.',
  'access.review.limit.archived':
    'It cannot run while the workspace is archived. A due review is skipped and recorded as skipped.',
  'access.review.limit.truth': 'It cannot stop a person from answering untruthfully.',
  'access.review.limit.vault':
    "It cannot reach a vault's content, because a review is about grants and not items.",
  'access.review.limit.security':
    'Nothing here weakens a permission check. A conflict between a quick review and a security rule resolves for the security rule, and the decision is recorded.',
}

export const ar: Record<string, string> = {
  'access.review.title': 'مراجعة الوصول',
  'access.review.subtitle':
    'كل من في هذه المساحة، ودوره فيها، وما يمكنه تغييره. لا شيء يتغيّر حتى تسجّل قرارًا.',
  'access.review.error.load': 'تعذّر تحميل المراجعة. حاول مرة أخرى.',
  'access.review.start.action': 'ابدأ مراجعة',
  'access.review.start.archived': 'هذه المساحة مؤرشفة، لذلك لا يمكن بدء مراجعة.',
  'access.review.start.grant': 'بدء المراجعة يحتاج صلاحية إدارة الأعضاء.',
  'access.review.scope.workspace': 'المساحة كاملة',
  'access.review.scope.folder': 'المجلد: {name}',
  'access.review.header.silent':
    '{count, plural, zero {لم يجب أحد} one {شخص واحد لم يجب} two {شخصان لم يجيبا} few {# أشخاص لم يجيبوا} many {# شخصًا لم يجب} other {# شخص لم يجب}}',
  'access.review.header.snapshot': 'هذه صورة مأخوذة في {time}.',
  'access.review.row.role': 'الدور: {role}',
  'access.review.row.manageable':
    '{count, plural, zero {لا شيء يمكنه تغييره} one {عنصر واحد يمكنه تغييره} two {عنصران يمكنه تغييرهما} few {# عناصر يمكنه تغييرها} many {# عنصرًا يمكنه تغييره} other {# عنصر يمكنه تغييره}}',
  'access.review.row.guest': 'ضيف',
  'access.review.row.silent': 'لم يجب',
  'access.review.row.owner': 'المالك خارج المراجعة. نقل الملكية وحده يغيّر المالك.',
  'access.review.answer.still': 'ما زال مطلوبًا',
  'access.review.answer.noLonger': 'لم يعد مطلوبًا',
  'access.review.answer.none': 'لا إجابة',
  'access.review.decision.keep': 'الإبقاء',
  'access.review.decision.lower': 'التخفيض',
  'access.review.decision.remove': 'الإزالة',
  'access.review.decision.line': 'اكتب سطرًا واحدًا. الشخص سيقرأه.',
  'access.review.decision.recommendation': 'سُجّل كتوصية. المالك وحده يستطيع تطبيقه.',
  'access.review.close.action': 'أغلق المراجعة',
  'access.review.close.confirm':
    '{applied, plural, zero {لن يُطبَّق أي قرار} one {سيُطبَّق قرار واحد} two {سيُطبَّق قراران معًا} few {ستُطبَّق # قرارات معًا} many {سيُطبَّق # قرارًا معًا} other {سيُطبَّق # قرار معًا}}، و{kept, plural, zero {لا أحد يبقى} one {شخص واحد يبقى} two {شخصان يبقىان} few {# أشخاص يبقون} many {# شخصًا يبقى} other {# شخص يبقى}} لأن أي قرار لم يُسجَّل.',
  'access.review.close.skipped': 'المساحة مؤرشفة، لذلك أُغلقت هذه المراجعة دون تطبيق أي شيء.',
  'access.review.record.heading': 'السجل',
  'access.review.record.kept': 'بقي، دون تسجيل قرار',
  'access.review.record.retention': 'يُحفظ لمدة سنتين.',
  'access.review.export.action': 'صدّر المراجعة',
  'access.review.export.warning': 'جدول بالمعرّفات والأدوار والقرارات، دون نص أي عنصر.',
  'access.review.schedule.label':
    'أعد المراجعة كل {days, plural, zero {يوم واحد} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}',
  'access.review.limits.heading': 'ما لا يمكن أن تَعِد به المراجعة',
  'access.review.limit.need':
    'لا تستطيع التحقق من أن شخصًا ما زال يحتاج صلاحيته. الإجابة والقرار كلاهما بشري.',
  'access.review.limit.owner':
    'لا تستطيع أن تقرّر شيئًا عن المالك. نقل الملكية هو الطريق الوحيد لتغيير مالك.',
  'access.review.limit.admins': 'لا تستطيع أن تجعل مشرفين يخفّضان بعضهما. المالك هو الفاصل.',
  'access.review.limit.archived': 'لا تعمل والمساحة مؤرشفة. المراجعة المستحقة تُتخطّى ويُسجَّل التخطي.',
  'access.review.limit.truth': 'لا تستطيع منع شخص من أن يجيب بغير الصدق.',
  'access.review.limit.vault': 'لا تصل إلى محتوى الخزنة، لأن المراجعة عن الصلاحيات لا عن العناصر.',
  'access.review.limit.security':
    'لا شيء هنا يُضعف فحص الصلاحية. إن تعارضت مراجعة سريعة مع قاعدة أمان، فالقاعدة تُرجَّح ويُسجَّل القرار.',
}
