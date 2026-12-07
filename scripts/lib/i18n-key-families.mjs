/**
 * Which template literals name a catalog family the subset generator cannot see.
 *
 * The generator reads a template written straight into a `t()` call, so that one reaches the
 * surface's subset. A template built anywhere else - into a variable, passed to a helper, stored on
 * an object - names the same family and reaches nothing: the subset drops it, `t()` returns the key,
 * and the component's fallback paints English. This finds that second population so a gate can fail
 * on it, and it lives here rather than inside the gate so its rules can be tested on their own.
 *
 * `hasKeysUnder` answers "is this a catalog namespace" - the caller passes a function backed by the
 * lane catalogs, so a template that happens to contain a dot and a substitution (a URL, a CSS
 * selector) is not mistaken for a key family.
 */
import { findDynamicKeyCalls, templateKeyStem } from './i18n-key-args.mjs'

/**
 * The catalog families this source names outside a `t()` call.
 *
 * Returns `{ stem, line }` per distinct family, first occurrence only, in source order. A template
 * with no substitution names one key rather than a family, and that case belongs to the generator's
 * literal rule, so it is not reported here.
 */
export function invisibleFamilyTemplates(text, hasKeysUnder) {
  // Templates the generator already reads: the ones written straight into a `t()` call. If the same
  // text also appears elsewhere in the file, the family is in the subset anyway, so it is skipped.
  const direct = new Set()
  for (const call of findDynamicKeyCalls(text)) {
    if (call.shape !== 'template') continue
    const end = call.argument.lastIndexOf('`')
    if (end <= 0) continue
    direct.add(call.argument.slice(1, end))
  }

  const out = []
  const seen = new Set()
  for (const m of text.matchAll(/`([^`]*)`/g)) {
    const body = m[1]
    if (!body.includes('${')) continue
    if (direct.has(body)) continue
    const spec = templateKeyStem(body)
    if (!spec || spec.kind !== 'prefix') continue
    if (!hasKeysUnder(spec.value)) continue
    if (seen.has(spec.value)) continue
    seen.add(spec.value)
    out.push({ stem: spec.value, line: text.slice(0, m.index).split('\n').length })
  }
  return out
}
