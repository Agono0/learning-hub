/**
 * Message keys owned by the collaboration package lane (P10: comments, history, links, groups,
 * leagues, tutoring). Add this lane's keys here, in both locales, and nowhere else. Keys must be
 * unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'diagnostics.table.caption': 'Index values, {count} measured',
  'diagnostics.column.label': 'Value',
  'diagnostics.column.value': 'Number',
  'diagnostics.column.measured': 'Read at',
  'diagnostics.avg-rows': 'Links per page',
  'diagnostics.last-build': 'Last full build',
  'diagnostics.last-prune': 'Last prune',
  'diagnostics.lag-writes': 'Pages written since the build',
  'diagnostics.lag-seconds': 'Oldest unindexed write (seconds)',
  'diagnostics.failed-pages': 'Pages that failed to index',
  'diagnostics.quarantined-rows': 'Rows set aside',
  'diagnostics.announce.busy': 'Working on the link index.',
  'diagnostics.announce.done': 'Done. {pages} pages were written.',
  'diagnostics.action.rebuild': 'Rebuild the index',
  'diagnostics.action.prune': 'Remove rows for deleted pages',
  'diagnostics.estimate.rebuild': 'Builds {count} pages.',
  'diagnostics.estimate.prune': 'Removes rows for {count} deleted pages.',
  'diagnostics.prune.confirm.title': 'Remove rows for deleted pages?',
  'diagnostics.prune.confirm.body':
    'Only index rows whose page is gone are removed. Page content is not touched.',
  'diagnostics.prune.confirm.yes': 'Remove the rows',
  'diagnostics.prune.confirm.no': 'Cancel',
  'diagnostics.no-workspace': 'Open a page first. The link index belongs to a workspace.',
  'diagnostics.member-note': 'Only the workspace owner or an admin can open the link index.',
}

export const ar: Record<string, string> = {
  'diagnostics.table.caption': 'قيم الفهرس، {count} مقيسة',
  'diagnostics.column.label': 'القيمة',
  'diagnostics.column.value': 'الرقم',
  'diagnostics.column.measured': 'وُقيس في',
  'diagnostics.avg-rows': 'روابط لكل صفحة',
  'diagnostics.last-build': 'آخر بناء كامل',
  'diagnostics.last-prune': 'آخر تنظيف',
  'diagnostics.lag-writes': 'صفحات كُتبت بعد البناء',
  'diagnostics.lag-seconds': 'أقدم كتابة غير مفهرسة (ثانية)',
  'diagnostics.failed-pages': 'صفحات تعذّر فهرستها',
  'diagnostics.quarantined-rows': 'صفوف معزولة',
  'diagnostics.announce.busy': 'جارٍ العمل على فهرس الروابط.',
  'diagnostics.announce.done': 'تم. كُتبت {pages} صفحة.',
  'diagnostics.action.rebuild': 'أعد بناء الفهرس',
  'diagnostics.action.prune': 'احذف صفوف الصفحات المحذوفة',
  'diagnostics.estimate.rebuild': 'يبني {count} صفحة.',
  'diagnostics.estimate.prune': 'يحذف صفوف {count} صفحة محذوفة.',
  'diagnostics.prune.confirm.title': 'حذف صفوف الصفحات المحذوفة؟',
  'diagnostics.prune.confirm.body':
    'تُحذف صفوف الفهرس التي اختفت صفحاتها فقط. محتوى الصفحات لا يُمسّ.',
  'diagnostics.prune.confirm.yes': 'احذف الصفوف',
  'diagnostics.prune.confirm.no': 'إلغاء',
  'diagnostics.no-workspace': 'افتح صفحة أولًا. فهرس الروابط يخص مساحة عمل.',
  'diagnostics.member-note': 'يفتح فهرس الروابط مالك مساحة العمل أو المشرف فقط.',
}
