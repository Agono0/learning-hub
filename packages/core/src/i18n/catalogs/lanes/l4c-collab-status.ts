/**
 * Message keys owned by the co-editing status line: the merge notice (COL-007), the divergence
 * counter a reconnect reports (COL-010 rule 7), and the recovery action beside a collaboration
 * error (COL-018). The error sentence itself is not here: core carries
 * one English and one Arabic sentence per code in `COLLAB_ERRORS`, and the surface shows that one.
 */
export const en: Record<string, string> = {
  'collab.status.merge.info':
    '{count, plural, one {1 change from another device was merged} other {# changes from another device were merged}}',
  'collab.status.merge.warning':
    '{count, plural, one {1 change was merged} other {# changes were merged}}, and {conflicts, plural, one {1 conflict needs a look} other {# conflicts need a look}}',
  'collab.status.merge.queued': 'Your changes will be merged when focus mode ends.',
  'collab.status.divergence':
    '{count, plural, one {Reconnected after a divergence; this page now shows the server version} other {Reconnected after # divergences; this page now shows the server version}}',
  'collab.status.dismiss': 'Dismiss',
  'collab.status.action.retry': 'Try again',
  'collab.status.action.join-read-only': 'Join read-only',
  'collab.status.action.update-app': 'Update the app',
  'collab.status.action.wait': 'Wait a moment',
  'collab.status.action.sign-in-again': 'Sign in again',
  'collab.status.action.export-and-free-space': 'Export and free space',
  'collab.status.action.open-read-only-copy': 'Open a read-only copy',
  'collab.status.action.leave': 'Leave this page',
}

export const ar: Record<string, string> = {
  'collab.status.merge.info':
    '{count, plural, zero {لم يُدمج أي تغيير من جهاز آخر} one {دُمج تغيير واحد من جهاز آخر} two {دُمج تغييران من جهاز آخر} few {دُمجت # تغييرات من جهاز آخر} many {دُمج # تغييرًا من جهاز آخر} other {دُمج # تغيير من جهاز آخر}}',
  'collab.status.merge.warning':
    '{count, plural, zero {لم يُدمج أي تغيير} one {دُمج تغيير واحد} two {دُمج تغييران} few {دُمجت # تغييرات} many {دُمج # تغييرًا} other {دُمج # تغيير}}، و{conflicts, plural, zero {ولا تعارض يحتاج مراجعة} one {تعارض واحد يحتاج مراجعة} two {تعارضان يحتاجان مراجعة} few {# تعارضات تحتاج مراجعة} many {# تعارضًا يحتاج مراجعة} other {# تعارض يحتاج مراجعة}}',
  'collab.status.merge.queued': 'ستُدمج تغييراتك عند انتهاء وضع التركيز.',
  'collab.status.divergence':
    '{count, plural, zero {أُعيد الاتصال بلا اختلاف مع نسخة الخادم} one {أُعيد الاتصال بعد اختلاف واحد، وتعرض الصفحة الآن نسخة الخادم} two {أُعيد الاتصال بعد اختلافين، وتعرض الصفحة الآن نسخة الخادم} few {أُعيد الاتصال بعد # اختلافات، وتعرض الصفحة الآن نسخة الخادم} many {أُعيد الاتصال بعد # اختلافًا، وتعرض الصفحة الآن نسخة الخادم} other {أُعيد الاتصال بعد # اختلاف، وتعرض الصفحة الآن نسخة الخادم}}',
  'collab.status.dismiss': 'إغلاق',
  'collab.status.action.retry': 'حاول مرة أخرى',
  'collab.status.action.join-read-only': 'انضم للقراءة فقط',
  'collab.status.action.update-app': 'حدّث التطبيق',
  'collab.status.action.wait': 'انتظر قليلًا',
  'collab.status.action.sign-in-again': 'سجّل الدخول مرة أخرى',
  'collab.status.action.export-and-free-space': 'صدّر وأفرغ مساحة',
  'collab.status.action.open-read-only-copy': 'افتح نسخة للقراءة فقط',
  'collab.status.action.leave': 'اترك هذه الصفحة',
}
