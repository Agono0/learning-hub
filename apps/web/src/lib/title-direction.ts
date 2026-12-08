/**
 * The direction a title should be laid out in, for the surfaces that truncate it or isolate it.
 *
 * `dir="auto"` and core's `textDirection` take the direction from the first strong letter. That is
 * right for a paragraph and wrong for a title whose first token is a Latin parenthetical:
 * `(How memory works) كيف تعمل الذاكرة؟` starts Latin and is an Arabic title, so first-strong lays
 * it out LTR and the row reads as if the Latin part came first (#5753). Counting the strong letters
 * in each script and letting the majority decide is the rule a title needs.
 *
 * A tie returns `undefined`, which leaves the decision to the inherited direction (or to
 * `dir="auto"` at a caller that wants it) rather than picking a side on a coin flip.
 *
 * Numbers, punctuation and Markdown markers are not strong characters and do not vote. Arabic-Indic
 * digits (U+0660-U+0669) fall inside the RTL block, which is harmless: a title made only of digits
 * is the one case where the count and the inherited direction agree on nothing at all.
 */
const RTL_STRONG = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/
const LTR_STRONG = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF]/

export function titleDirection(text: string | null | undefined): 'ltr' | 'rtl' | undefined {
  if (!text) return undefined
  let rtl = 0
  let ltr = 0
  for (const ch of text) {
    if (RTL_STRONG.test(ch)) rtl += 1
    else if (LTR_STRONG.test(ch)) ltr += 1
  }
  if (rtl === ltr) return undefined
  return rtl > ltr ? 'rtl' : 'ltr'
}
