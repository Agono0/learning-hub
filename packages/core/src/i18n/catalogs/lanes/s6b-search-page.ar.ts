/**
 * Arabic (Egyptian) for the /search results frame. See s6b-search-page.ts for scope.
 *
 * Glossary voice (`docs/arabic-glossary.md`): نتيجة for a hit, مهمة for a task,
 * نطاق for a scope. Every count carries all six categories, and both numbers in
 * the capped-overview sentence arrive as placeholders.
 */
export const ar: Record<string, string> = {
  'srch.results.count':
    '{count, plural, zero {مفيش نتايج} one {نتيجة واحدة} two {نتيجتين} few {# نتايج} many {# نتيجة} other {# نتيجة}}',
  'srch.results.fallback': 'بحث تقريبي (البحث الكامل مش متاح)',
  'srch.results.loading': 'بيحمّل…',
  'srch.results.capped':
    'نظرة مختصرة: لحد {hits} نتيجة معرفة و{tasks} مهمة، مجمّعة بالنطاق. اختار نطاق، أو استخدم «شوف الكل»، توصل للنتايج اللي النظرة دي ما بتحتويهاش.',
  'srch.results.limit': 'وصلت لحد التصفح. ضيّق البحث تلاقي نتايج أدق.',
  'srch.tasks.heading': 'المهام',
  'srch.hit.done': 'خلصت',
  'srch.hit.untitled': '(بدون عنوان)',
}
