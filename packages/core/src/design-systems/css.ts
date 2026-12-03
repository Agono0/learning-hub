/**
 * CSS generation from a design system (spec MKT-003).
 *
 * The generator is the last line of the allowlist: it walks the *registry*, not
 * the document, and prints a value only if it is one of the parsed forms the
 * validator produces. A document can therefore never introduce a property name,
 * a selector, an at-rule or a function call — a test feeds hostile documents and
 * asserts the output equals the allowlisted subset (MKT-003 acceptance 2).
 *
 * Two scopes, one generator (MKT-003 rule 1, MKT-105):
 * - `generateDesignCss(doc)` targets the document root: `[data-design="id"]`
 *   for light values and `[data-design="id"].dark, .dark [data-design="id"]`
 *   for dark values. `ThemeSync` sets `data-design` next to `data-theme`.
 * - `generateScopedCss(tokens, selector)` targets a subtree (a layout, a page
 *   header, an ambient scene) and inherits everything it does not set
 *   (MKT-106 rule 1).
 *
 * Removal is the revert path: delete the `<style id="lh-design">` element and
 * the app falls back to the built-in palette (MKT-003 rule 4).
 */
import { designSelector, sanitizeDesignId, DESIGN_STYLE_ELEMENT_ID } from './selector'
import { deriveTokens } from './derive'
import { HUB_TOKEN_NAMES, tokenSpec } from './registry'
import type { DesignMode, DesignSystem } from './schema'

export { DESIGN_STYLE_ELEMENT_ID }

/** Substrings a generated value may never contain, mirroring the validator. */
const UNSAFE_VALUE = /[;{}<>`\\]|\/\*|url\(|expression\(|@import/i

/** A generated declaration is safe when the name is registered and the value is plain. */
export function isSafeDeclaration(name: string, value: string): boolean {
  if (!HUB_TOKEN_NAMES.has(name)) return false
  if (value.length === 0 || value.length > 200) return false
  return !UNSAFE_VALUE.test(value)
}

/** Render one block of declarations, skipping anything off the allowlist. */
function block(selector: string, tokens: Record<string, string>): string {
  const lines: string[] = []
  for (const name of Object.keys(tokens)) {
    const value = tokens[name]
    if (!isSafeDeclaration(name, value)) continue
    lines.push(`  ${name}: ${value};`)
  }
  if (lines.length === 0) return ''
  return `${selector} {\n${lines.join('\n')}\n}\n`
}

/** `[data-design="x"]` plus its dark variants, in one rule. */
function darkSelector(selector: string): string {
  return `${selector}.dark, .dark ${selector}`
}

/**
 * CSS for one mode under a selector. The light block sets every token; the dark
 * block overrides the ones that change, so a theme switch repaints without a
 * re-render.
 */
export function generateTokensCss(
  tokens: Record<string, string>,
  selector: string,
  mode: DesignMode = 'light',
): string {
  const safeSelector = selector.trim()
  if (!/^[a-zA-Z0-9_\-.[\]="':()#\s,>+~*]+$/.test(safeSelector)) return ''
  return block(mode === 'light' ? safeSelector : darkSelector(safeSelector), tokens)
}

/**
 * The full stylesheet for a design: light tokens on the root selector, dark
 * tokens on the dark variants. Both modes are derived with the same code the
 * gate uses, so what ships is what was measured.
 */
export function generateDesignCss(doc: DesignSystem): string {
  const selector = designSelector(doc.id)
  const light = deriveTokens(doc, 'light')
  const dark = deriveTokens(doc, 'dark')
  // Both halves of the header are comment-safe: the name drops comment markers and
  // the id goes through the same sanitiser the selector uses, so header and
  // selector always name the same design.
  const header = `/* Learning HUB design "${doc.name.replace(/[*/]/g, '')}" (${sanitizeDesignId(doc.id)}) — generated, do not edit */\n`
  return (
    header + generateTokensCss(light, selector, 'light') + generateTokensCss(dark, selector, 'dark')
  )
}

/**
 * Scoped application for a layout, page header or ambient scene (MKT-106). The
 * caller passes the surface root's selector; everything not set is inherited
 * from the app theme.
 */
export function generateScopedCss(
  tokens: Record<string, string>,
  selector: string,
  mode: DesignMode = 'light',
): string {
  return generateTokensCss(tokens, selector, mode)
}

/**
 * Every custom property the generator would emit for a design — used by tests
 * and by the "what will be stored" preview in the import dialog (MKT-012).
 */
export function emittedTokenNames(doc: DesignSystem): string[] {
  const names = new Set([
    ...Object.keys(deriveTokens(doc, 'light')),
    ...Object.keys(deriveTokens(doc, 'dark')),
  ])
  return [...names].filter((name) => HUB_TOKEN_NAMES.has(name)).sort()
}

/** Registry families a design touches, for the editor's grouping (MKT-100 rule 7). */
export function touchedFamilies(doc: DesignSystem): string[] {
  const families = new Set<string>()
  for (const name of emittedTokenNames(doc)) {
    const spec = tokenSpec(name)
    if (spec) families.add(spec.family)
  }
  return [...families].sort()
}
