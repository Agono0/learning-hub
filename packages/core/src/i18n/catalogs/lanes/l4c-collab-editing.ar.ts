/**
 * Arabic side of the co-editing catalog in ./l4c-collab-editing. Split out for the reason
 * scripts/gen-lane-catalogs.mjs gives: a bundler splits by module, and Arabic is loaded on demand.
 */
export const ar: Record<string, string> = {
  'collab.hint.one': '{name} يحرر الآن',
  'collab.hint.plural':
    '{count, plural, zero {لا أحد يحرر} one {شخص واحد يحرر} two {شخصان يحرران} few {# أشخاص يحررون} many {# شخصًا يحرر} other {# شخص يحرر}}',
  'collab.hint.overlap-one': 'أنت و{name}',
  'collab.hint.overlap-plural':
    '{count, plural, zero {أنت وحدك} one {أنت وشخص واحد} two {أنت وشخصان} few {أنت و# أشخاص} many {أنت و# شخصًا} other {أنت و# شخص}}',
  'collab.hint.dot-label':
    '{count, plural, zero {لا أحد يحرر} one {شخص واحد يحرر} two {شخصان يحرران} few {# أشخاص يحررون} many {# شخصًا يحرر} other {# شخص يحرر}}',
  'collab.conflict.title': 'التعارضات',
  'collab.conflict.empty': 'لا تعارضات في هذه الصفحة.',
  'collab.conflict.row-field': '{row} · {field}',
  'collab.conflict.kept': 'المحتفظ به: {value}',
  'collab.conflict.replaced': 'المستبدل: {value}',
  'collab.conflict.by': '{name}',
  'collab.conflict.keep': 'أبقِ هذا',
  'collab.conflict.restore': 'استرجع هذا',
  'collab.undo.title': 'التراجع حسب الفقرة',
  'collab.undo.empty': 'لا شيء للتراجع عنه بعد.',
  'collab.undo.group':
    '{count, plural, zero {لا تعديلات} one {تعديل واحد} two {تعديلان} few {# تعديلات} many {# تعديلًا} other {# تعديل}}',
  'collab.undo.latest': 'الأحدث: {text}',
  'collab.undo.undo': 'تراجع',
  'collab.review.title': 'مراجعة التحرير المشترك',
  'collab.review.hint':
    'التعارضات المحفوظة من الدمج، والتعديلات التي يمكن التراجع عنها، حسب الفقرة.',
}
