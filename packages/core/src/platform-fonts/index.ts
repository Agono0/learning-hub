/**
 * @file index.ts
 * @description Font and text rendering rules (spec 25, PLAT-290..293).
 *
 * Pure, no I/O. The platform system font renders UI text; no bundled display font ships
 * (PLAT-290 rule 1), and user content is direction-isolated from UI chrome (PLAT-292 rule 1).
 */

/** Font stacks: system first everywhere, monospace for code, IDs and pairing codes (PLAT-290). */
export const UI_FONT_STACK = 'system-ui, sans-serif'
export const MONOSPACE_FONT_STACK = 'ui-monospace, monospace'

export type TextKind = 'ui' | 'arabic' | 'code'

export function fontStack(kind: TextKind): string {
  return kind === 'code' ? MONOSPACE_FONT_STACK : UI_FONT_STACK
}

/** Arabic never falls back to a font that breaks shaping (PLAT-290 rule 2). */
export function arabicShapingSafe(stack: string): boolean {
  return stack.includes('system-ui') || stack.includes('sans-serif')
}

/** Font loading never blocks first paint (PLAT-290 rule 4). */
export function fontLoadingBlocksPaint(): false {
  return false
}

/** Layouts survive 200 percent text scale; content may scroll, critical actions never truncate (PLAT-291 rule 2). */
export const MAX_TEXT_SCALE_PERCENT = 200

export function layoutSurvivesTextScale(scalePercent: number): boolean {
  return scalePercent <= MAX_TEXT_SCALE_PERCENT
}

/** Code and tabular data may pin size when scaling breaks alignment (PLAT-291 rule 3). */
export function sizePinningAllowed(surface: 'prose' | 'code' | 'table'): boolean {
  return surface !== 'prose'
}

/** No fixed pixel heights on text containers (PLAT-291 rule 4). */
export function fixedTextHeightAllowed(): false {
  return false
}

/**
 * Bidi (PLAT-292): user content is direction-isolated from chrome (rule 1), mixed strings use
 * isolates never bare embedding (rule 2), truncation happens after bidi resolution (rule 3).
 */
export function bidiWrapping(): 'isolate' {
  return 'isolate'
}

export function truncateAfterBidiResolution(): true {
  return true
}

/** Arabic never hyphenates; Latin hyphenation follows the locale dictionary (PLAT-293 rule 2). */
export function hyphenationAllowed(script: 'arabic' | 'latin'): boolean {
  return script === 'latin'
}

/** Long unbroken strings break with an explicit opportunity, never overflow (PLAT-293 rule 3). */
export function unbrokenStringHandling(): 'break-opportunity' {
  return 'break-opportunity'
}

/** Arabic is never justified with Latin-style spacing; kashida or left alignment (PLAT-293 rule 4). */
export type ArabicAlignment = 'kashida' | 'left'

export function arabicJustification(kashidaSupported: boolean): ArabicAlignment {
  return kashidaSupported ? 'kashida' : 'left'
}
