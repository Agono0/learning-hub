/**
 * CSS generator tests (spec MKT-003, MKT-105).
 *
 * The generator is the last allowlist: whatever a document says, the output may
 * only contain registered properties and parsed values. These tests feed it
 * documents that bypassed validation (cast through `unknown`) to prove that.
 */
import { describe, expect, it } from 'vitest'
import { parseCssCustomProperties } from '../src/design-tokens'
import {
  BUILTIN_DESIGNS,
  DESIGN_STYLE_ELEMENT_ID,
  HUB_TOKEN_NAMES,
  designSelector,
  emittedTokenNames,
  generateDesignCss,
  generateScopedCss,
  generateTokensCss,
  isSafeDeclaration,
  isDesignResetRequested,
  sanitizeDesignId,
  touchedFamilies,
  type DesignSystem,
} from '../src/design-systems'

const design = BUILTIN_DESIGNS[0]

describe('generated stylesheet', () => {
  it('declares only registered custom properties', () => {
    const css = generateDesignCss(design)
    for (const block of parseCssCustomProperties(css)) {
      for (const name of Object.keys(block.decls)) {
        expect(HUB_TOKEN_NAMES.has(name), name).toBe(true)
      }
    }
  })

  it('emits both modes with the dark variants scoped to the design', () => {
    const css = generateDesignCss(design)
    const selectors = parseCssCustomProperties(css).map((block) => block.selector)
    expect(selectors.some((selector) => selector.includes(designSelector(design.id)))).toBe(true)
    expect(selectors.some((selector) => selector.includes('.dark'))).toBe(true)
  })

  it('contains no value that could escape its declaration', () => {
    const css = generateDesignCss(design)
    for (const block of parseCssCustomProperties(css)) {
      for (const value of Object.values(block.decls)) {
        expect(value).not.toMatch(/[;{}<>`\\]|\/\*|url\(|expression\(|@import/i)
      }
    }
  })

  it('prints the token names the derivation produced, and nothing else', () => {
    const css = generateDesignCss(design)
    const declared = new Set(
      parseCssCustomProperties(css).flatMap((block) => Object.keys(block.decls)),
    )
    for (const name of emittedTokenNames(design)) {
      expect(declared.has(name), name).toBe(true)
    }
  })

  it('reports which registry families a design touches', () => {
    const families = touchedFamilies(design)
    expect(families).toContain('surface')
    expect(families).toContain('accent')
    expect(families).toContain('font')
  })
})

describe('hostile documents', () => {
  it('drops a value that carries an injection attempt', () => {
    const hostile = {
      ...design,
      id: 'hostile',
      overrides: {
        light: { '--hub-bg': '#fff; } body { display: none', '--ac-strong': 'url(x)' },
      },
    } as unknown as DesignSystem
    const css = generateDesignCss(hostile)
    expect(css).not.toContain('display: none')
    expect(css).not.toContain('url(')
    // the rest of the theme still renders
    expect(css).toContain('--hub-panel')
  })

  it('refuses to emit an unregistered property even if it is in the map', () => {
    const css = generateTokensCss({ '--evil': 'red', '--hub-bg': '#123456' }, '[data-design="x"]')
    expect(css).toContain('--hub-bg')
    expect(css).not.toContain('--evil')
  })

  it('rejects a selector that tries to break out of the rule', () => {
    expect(generateTokensCss({ '--hub-bg': '#fff' }, 'body { display: none }')).toBe('')
    expect(generateTokensCss({ '--hub-bg': '#fff' }, '[data-design="x"]')).toContain('--hub-bg')
  })

  it('validates a single declaration the same way the block writer does', () => {
    expect(isSafeDeclaration('--hub-bg', '#ffffff')).toBe(true)
    expect(isSafeDeclaration('--hub-bg', '#fff;}')).toBe(false)
    expect(isSafeDeclaration('--not-registered', '#ffffff')).toBe(false)
  })
})

describe('scoping and revert', () => {
  it('scopes a surface override to a selector', () => {
    const css = generateScopedCss({ '--ac-strong': '#123456' }, '.layout-a')
    expect(css.startsWith('.layout-a {')).toBe(true)
    expect(css).toContain('--ac-strong: #123456;')
  })

  it('sanitizes ids before they reach a selector', () => {
    expect(sanitizeDesignId('ab"c]')).toBe('abc')
    expect(designSelector('my-theme')).toBe('[data-design="my-theme"]')
  })

  it('knows the style element id and the reset escape', () => {
    expect(DESIGN_STYLE_ELEMENT_ID).toBe('lh-design')
    expect(isDesignResetRequested('?theme=reset')).toBe(true)
    expect(isDesignResetRequested('?theme=dark')).toBe(false)
    expect(isDesignResetRequested('')).toBe(false)
  })
})

describe('the header comment', () => {
  it('names the design on one line, before the rules', () => {
    const lines = generateDesignCss(design).split('\n')
    expect(lines[0]).toBe(
      `/* Learning HUB design "${design.name}" (${design.id}) — generated, do not edit */`,
    )
    expect(lines[1]).toBe(`${designSelector(design.id)} {`)
  })

  it('keeps a hostile name and id inside the comment', () => {
    const hostile = {
      ...design,
      id: 'x*/ body{background:red} /*',
      name: 'ok */ bad',
    } as unknown as DesignSystem
    const css = generateDesignCss(hostile)
    expect(css).not.toContain('background:red')
    expect(css.split('\n')[0]).toBe(
      '/* Learning HUB design "ok  bad" (xbodybackgroundred) — generated, do not edit */',
    )
    // The header names the same design the selector scopes.
    expect(css).toContain('[data-design="xbodybackgroundred"] {')
  })
})

describe('the edges of a declaration', () => {
  it('refuses an empty value and a value over 200 characters', () => {
    expect(isSafeDeclaration('--hub-bg', '')).toBe(false)
    expect(isSafeDeclaration('--hub-bg', 'a'.repeat(200))).toBe(true)
    expect(isSafeDeclaration('--hub-bg', 'a'.repeat(201))).toBe(false)
  })

  it('writes one line per registered token and nothing for a block it refuses', () => {
    expect(generateTokensCss({ '--hub-bg': '#ffffff' }, '[data-design="x"]')).toBe(
      '[data-design="x"] {\n  --hub-bg: #ffffff;\n}\n',
    )
    expect(generateTokensCss({ '--evil': 'red' }, '[data-design="x"]')).toBe('')
  })
})
