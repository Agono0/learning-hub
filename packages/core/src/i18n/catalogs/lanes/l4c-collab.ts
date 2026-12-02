/**
 * Message keys owned by L4c realtime collaboration: page presence, live cursors and comments
 * (spec 09-collaboration). Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'collab.presence.title': 'People on this page',
  'collab.presence.stack-label': '{count} people on this page',
  'collab.presence.only-you': 'Only you are here.',
  'collab.presence.you': 'You',
  'collab.presence.more': '+{count}',
  'collab.presence.devices': '{count} devices',
  'collab.presence.tabs': '{count} tabs',
  'collab.presence.state.active': 'Active',
  'collab.presence.state.idle': 'Idle',
  'collab.presence.state.away': 'Away',
  'collab.presence.state.viewing': 'Viewing',
  'collab.presence.state.editing': 'Editing',
  'collab.presence.state.offline': 'Offline',
  'collab.presence.hide': 'Do not show me to others on this page',
  'collab.presence.failed': 'Presence is unavailable right now. Your edits are not affected.',
  'collab.presence.loading': 'Checking who is here',
  'collab.search.source.library': 'your library',
  'collab.search.source.shared-page': 'shared page',
  'collab.search.source.comment': 'comment',
  'collab.search.source.attachment': 'attachment',
  'collab.search.result-revoked': 'You no longer have access to this page.',
  'collab.search.index-stale': 'Index updated {when}',
  'collab.search.rebuild-progress': 'Rebuilding the index: {percent}%',
  'collab.queue.title': 'Offline edits',
  'collab.queue.chip':
    '{count, plural, =0 {All edits are synced} one {1 edit waiting to sync} other {# edits waiting to sync}}',
  'collab.queue.empty': 'All edits are synced.',
  'collab.queue.stale':
    '{count, plural, one {1 edit is over a week old. Review it before it syncs.} other {# edits are over a week old. Review them before they sync.}}',
  'collab.queue.readonly-ops':
    'Read-only here: the offline queue holds its maximum number of edits. Sync or export to keep editing.',
  'collab.queue.readonly-bytes':
    'Read-only here: the offline queue is at its size limit. Sync or export to keep editing.',
  'collab.queue.dropped':
    '{count, plural, one {1 edit was dropped because its block no longer exists.} other {# edits were dropped because their block no longer exists.}}',
  'collab.queue.review': 'Review',
  'collab.presence.privacy.title': 'What others can see',
  'collab.presence.privacy.hint': 'Edits still sync when you hide.',
  'collab.presence.privacy.visible': 'Show me in the people list',
  'collab.presence.privacy.cursor': 'Share my cursor position',
  'collab.presence.privacy.block': 'Share the block I am working in',
  'collab.presence.privacy.readonly':
    'A read-only page never shares your cursor or current block.',
  'collab.presence.hidden-note': 'Your presence is hidden on this page.',
}

export const ar: Record<string, string> = {
  'collab.presence.title': 'الموجودون في هذه الصفحة',
  'collab.presence.stack-label': '{count} أشخاص في هذه الصفحة',
  'collab.presence.only-you': 'أنت وحدك هنا.',
  'collab.presence.you': 'أنت',
  'collab.presence.more': '+{count}',
  'collab.presence.devices': '{count} أجهزة',
  'collab.presence.tabs': '{count} علامات تبويب',
  'collab.presence.state.active': 'نشط',
  'collab.presence.state.idle': 'خامل',
  'collab.presence.state.away': 'بعيد',
  'collab.presence.state.viewing': 'يتصفح',
  'collab.presence.state.editing': 'يحرر',
  'collab.presence.state.offline': 'غير متصل',
  'collab.presence.hide': 'لا تُظهرني للآخرين في هذه الصفحة',
  'collab.presence.failed': 'الحضور غير متاح الآن. تعديلاتك لا تتأثر.',
  'collab.presence.loading': 'جار التحقق من الموجودين',
  'collab.search.source.library': 'مكتبتك',
  'collab.search.source.shared-page': 'صفحة مشتركة',
  'collab.search.source.comment': 'تعليق',
  'collab.search.source.attachment': 'مرفق',
  'collab.search.result-revoked': 'لم يعد لديك وصول إلى هذه الصفحة.',
  'collab.search.index-stale': 'تم تحديث الفهرس {when}',
  'collab.search.rebuild-progress': 'جار إعادة بناء الفهرس: {percent}%',
  'collab.queue.title': 'تعديلات دون اتصال',
  'collab.queue.chip':
    '{count, plural, zero {كل التعديلات متزامنة} one {تعديل واحد بانتظار المزامنة} two {تعديلان بانتظار المزامنة} few {# تعديلات بانتظار المزامنة} many {# تعديلًا بانتظار المزامنة} other {# تعديل بانتظار المزامنة}}',
  'collab.queue.empty': 'كل التعديلات متزامنة.',
  'collab.queue.stale':
    '{count, plural, zero {لا تعديلات قديمة} one {تعديل واحد أقدم من أسبوع. راجعه قبل المزامنة.} two {تعديلان أقدمان من أسبوع. راجعهما قبل المزامنة.} few {# تعديلات أقدم من أسبوع. راجعها قبل المزامنة.} many {# تعديلًا أقدم من أسبوع. راجعها قبل المزامنة.} other {# تعديل أقدم من أسبوع. راجعه قبل المزامنة.}}',
  'collab.queue.readonly-ops':
    'للقراءة فقط هنا: قائمة الانتظار بلغت الحد الأقصى لعدد التعديلات. زامن أو صدّر لتواصل التحرير.',
  'collab.queue.readonly-bytes':
    'للقراءة فقط هنا: قائمة الانتظار بلغت حد الحجم. زامن أو صدّر لتواصل التحرير.',
  'collab.queue.dropped':
    '{count, plural, one {حُذف تعديل واحد لأن فقرته لم تعد موجودة.} two {حُذف تعديلان لأن فقرتهما لم تعد موجودة.} few {حُذفت # تعديلات لأن فقراتها لم تعد موجودة.} many {حُذف # تعديلًا لأن فقراته لم تعد موجودة.} other {حُذف # تعديل لأن فقرته لم تعد موجودة.}}',
  'collab.queue.review': 'مراجعة',
  'collab.presence.privacy.title': 'ما يمكن للآخرين رؤيته',
  'collab.presence.privacy.hint': 'التعديلات تُزامَن حتى عندما تخفي وجودك.',
  'collab.presence.privacy.visible': 'أظهرني في قائمة الموجودين',
  'collab.presence.privacy.cursor': 'شارك موضع المؤشر',
  'collab.presence.privacy.block': 'شارك الفقرة التي أعمل فيها',
  'collab.presence.privacy.readonly':
    'الصفحة للقراءة فقط، فلا يُشارك مؤشرك ولا فقرتك الحالية.',
  'collab.presence.hidden-note': 'وجودك مخفي في هذه الصفحة.',
}
