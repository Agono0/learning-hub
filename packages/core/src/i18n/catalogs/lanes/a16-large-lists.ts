/**
 * Message keys owned by lane 16.69 for long lists and heavy screens (LDG-001 to LDG-008).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'a16.large.count': 'Showing {from} to {to} of {total}',
  'a16.large.countEmpty': 'No items',
  'a16.large.loadMore': 'Load more ({loaded} shown)',
  'a16.large.loading': 'Loading more, {loaded} shown',
  'a16.large.retry': 'That page did not load. Try again ({loaded} shown)',
  'a16.large.done': 'All {loaded} items are shown',
  'a16.large.noResults': 'No results for {query}',
  'a16.large.resultCount':
    '{count, plural, =0 {No results} one {# result} other {# results}} for {query}',
  'a16.large.removeFilter': 'Remove the {filter} filter',
  'a16.large.summaryPlain': 'No filters, sorted as the list default',
  'a16.large.summarySortOnly': 'No filters, sorted by {sort}',
  'a16.large.summaryFilters': '{count, plural, one {# filter} other {# filters}} applied',
  'a16.large.summaryFiltersSort':
    '{count, plural, one {# filter} other {# filters}} applied, sorted by {sort}',
  'a16.large.clearFilters': 'Clear all filters',
  'a16.large.imageLoading': 'Loading image',
  'a16.large.undoSelection':
    '{count, plural, one {Undo, # row selected} other {Undo, # rows selected}}',
  'a16.large.selectAllLoaded': 'Select the {count} rows on screen',
  'a16.large.selectAllMatching': 'Select all {count} matching rows',
  'a16.large.selectAllWarning':
    'This selects {count} rows, most of them not on screen. You can undo it in one step.',
  'a16.large.selectAllCapped': 'Only the first {count} matching rows can be selected at once',
  'a16.large.searchHint': 'Search cannot find rows that are not loaded yet',
}

export const ar: Record<string, string> = {
  'a16.large.count': 'عرض {from} إلى {to} من {total}',
  'a16.large.countEmpty': 'لا عناصر',
  'a16.large.loadMore': 'تحميل المزيد ({loaded} معروض)',
  'a16.large.loading': 'جارٍ تحميل المزيد، {loaded} معروض',
  'a16.large.retry': 'لم تُحمّل هذه الصفحة. أعد المحاولة ({loaded} معروض)',
  'a16.large.done': 'كل العناصر البالغة {loaded} معروضة',
  'a16.large.noResults': 'لا نتائج عن {query}',
  'a16.large.resultCount':
    '{count, plural, =0 {لا نتائج} one {نتيجة واحدة} two {نتيجتان} few {# نتائج} other {# نتيجة}} عن {query}',
  'a16.large.removeFilter': 'إزالة مرشّح {filter}',
  'a16.large.summaryPlain': 'بلا مرشّحات، بالترتيب الافتراضي للقائمة',
  'a16.large.summarySortOnly': 'بلا مرشّحات، مرتّبة حسب {sort}',
  'a16.large.summaryFilters': '{count, plural, one {مرشّح واحد مطبّق} other {# مرشّحات مطبّقة}}',
  'a16.large.summaryFiltersSort':
    '{count, plural, one {مرشّح واحد مطبّق} other {# مرشّحات مطبّقة}}، مرتّبة حسب {sort}',
  'a16.large.clearFilters': 'إزالة كل المرشّحات',
  'a16.large.imageLoading': 'جارٍ تحميل الصورة',
  'a16.large.undoSelection':
    '{count, plural, one {تراجع، صف واحد محدّد} other {تراجع، # صفوف محدّدة}}',
  'a16.large.selectAllLoaded': 'تحديد الصفوف {count} المعروضة',
  'a16.large.selectAllMatching': 'تحديد كل الصفوف المطابقة البالغة {count}',
  'a16.large.selectAllWarning':
    'هذا يحدّد {count} صفًا، معظمها غير معروض. يمكنك التراجع بخطوة واحدة.',
  'a16.large.selectAllCapped': 'يمكن تحديد أول {count} صفًا مطابقًا فقط في المرة الواحدة',
  'a16.large.searchHint': 'البحث لا يجد الصفوف التي لم تُحمّل بعد',
}
