/**
 * Rendered text with the bidi isolates taken out.
 *
 * The catalogs wrap every interpolated value in U+2068 (first strong isolate) and U+2069 (pop
 * directional isolate) so an RTL sentence keeps its number in the right place. That means a
 * rendered Arabic sentence never contains the bare substring its test is looking for: the visible
 * `منذ ٣ دقائق` is `\u2068منذ \u2068٣\u2069 دقائق\u2069` character by character, and
 * `toContain('منذ ٣ دقائق')` fails on text a reader sees exactly as written.
 *
 * Strip the isolates before matching. Do not match the wrapped form instead: which segments get
 * wrapped is the interpolator's business, so a test written against the wrapped form breaks the
 * next time the interpolator changes and proves nothing about the sentence.
 *
 * This is a test-side concern only. The isolates in the rendered output are the app doing the right
 * thing for RTL, not decoration to remove from the component.
 */
const ISOLATES = /[\u2066-\u2069]/g

export function plainText(value: string | null | undefined): string {
  return (value ?? '').replace(ISOLATES, '')
}
