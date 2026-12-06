/**
 * Domain ids the template tests use as values ("text" widget, "deck" source, "link" visibility).
 * They equal one-word catalog strings by accident, so they live here rather than as literals in
 * the tests, which keeps the copy-literal gate about copy.
 */
export const W = {
  text: 'text',
  none: 'none',
  deck: 'deck',
  empty: 'empty',
  refused: 'refused',
  link: 'link',
} as const
