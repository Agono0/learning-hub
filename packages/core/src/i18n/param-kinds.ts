/**
 * Which `t()` arguments are numbers, and which kind of number, per key.
 *
 * `MessageParams` is `Record<string, string | number>` and the translator formats only a number: a
 * string is passed through untouched. So `String(n)` at a call site silently opts out of the
 * reader's numeral preference, gets the same acceptance as passing the number, and nothing fails.
 *
 * The catalogs cannot supply the missing shape. Only an argument the template itself formats -
 * `{n, plural}`, `{x, selectordinal}`, `{n, number}` - is known to be a number, and every site that
 * pre-stringifies passes a plain `{name}` argument, which carries no type at all. So the shape is
 * declared here, per key, in two kinds:
 *
 *   quantity    a counted thing. Written in the reader's digits and grouped, like any other number.
 *   identifier  a number that is not a quantity - a year, a page, a position, a limit. Written in
 *               the reader's digits and never grouped: 2026 is ٢٠٢٦ under Arabic-Indic and 2026
 *               under Western, never ٢٬٠٢٦ and never 2,026.
 *   text        a string. Passed through exactly as written, as it always was.
 *
 * The kinds are a judgement per key, not something derivable: whether a number in a sentence is a
 * quantity is what the sentence means. A lesson position of 1024 must not print as 1,024, and a
 * count of 1024 tasks must.
 *
 * An argument this map does not name keeps today's behaviour exactly (`string | number`, string
 * passed through), so the map is a ratchet by key rather than a flag day: adding a key tightens that
 * key's call sites and touches nothing else. It is seeded with the keys whose call sites were
 * converted in the same change, so no entry here names a key that nothing paints.
 *
 * Widening it over the rest of the catalogs needs a scan of the call sites - a generator cannot
 * derive the kind from the catalog, only the argument names - which is its own row.
 */
export type ParamKind = 'quantity' | 'identifier' | 'text'

export const PARAM_KINDS = {
  'l9.outline.finding.untitled_module': { position: 'identifier' },
  'l9.outline.finding.duplicate_lesson_title': { title: 'text', first: 'identifier' },
  's4m.threshold.competencies': { count: 'quantity' },
  'boards.column.aria': { column: 'text', count: 'quantity' },
  'pageCanvas.hubOn': { pages: 'identifier', sections: 'identifier' },
  'l6d.layout.pair': { page: 'identifier' },
  'l6b.notes.background': { n: 'quantity', max: 'identifier' },
  'billing.plans.downgrade.area': {
    name: 'text',
    used: 'identifier',
    limit: 'identifier',
    over: 'identifier',
  },
} as const satisfies Record<string, Record<string, ParamKind>>

/**
 * The declared arguments of each mapped key, as types: `text` is a string, and the two number kinds
 * are numbers. The runtime side of the same table is `PARAM_KINDS`, so a kind cannot say one thing to
 * the compiler and another to the formatter.
 */
export type MessageParamsByKey = {
  [K in keyof typeof PARAM_KINDS]: {
    [A in keyof (typeof PARAM_KINDS)[K]]: (typeof PARAM_KINDS)[K][A] extends 'text' ? string : number
  }
}
