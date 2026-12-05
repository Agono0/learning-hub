/**
 * Token registry tests (spec MKT-100).
 *
 * The important one is the drift test: it reads the real `globals.css` and fails
 * when a themeable custom property exists in the stylesheet but not in the
 * registry, or the other way round. That is what keeps the allowlist honest as
 * the stylesheet grows.
 */
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { parseCssCustomProperties } from '../src/design-tokens'
import {
  HUB_TOKEN_NAMES,
  HUB_TOKEN_REGISTRY,
  THEMEABLE_TOKEN_NAMES,
  currentTokenName,
  deprecatedTokens,
  isThemeSurfaceProperty,
  isThemeableToken,
  registryDrift,
  tokenSpec,
  tokensByFamily,
} from '../src/design-systems'

const here = dirname(fileURLToPath(import.meta.url))
const CSS_PATH = resolve(here, '../../../apps/web/app/globals.css')
// globals.css @imports the generated theme-palettes.css on its first line, so the palette tokens
// live there; reading both in import order is the cascade the app sees.
const css =
  readFileSync(resolve(here, '../../../apps/web/app/theme-palettes.css'), 'utf8') +
  readFileSync(CSS_PATH, 'utf8')

/** Every custom property declared anywhere in the stylesheet. */
function cssPropertyNames(source: string): string[] {
  const names = new Set<string>()
  for (const block of parseCssCustomProperties(source)) {
    for (const name of Object.keys(block.decls)) names.add(name)
  }
  return [...names]
}

describe('registry drift against globals.css', () => {
  it('has no drift in either direction', () => {
    const drift = registryDrift(cssPropertyNames(css))
    expect(drift.missingFromRegistry).toEqual([])
    expect(drift.missingFromCss).toEqual([])
  })

  it('fails when a themeable property is added to the stylesheet', () => {
    // Simulates the exact mistake the test exists for: someone adds a token to
    // globals.css and forgets the registry.
    const mutated = css.replace(':root {', ':root {\n  --hub-glow: #ffffff;')
    const drift = registryDrift(cssPropertyNames(mutated))
    expect(drift.missingFromRegistry).toContain('--hub-glow')
  })

  it('ignores plumbing that is not part of the theme surface', () => {
    for (const name of ['--color-hub-bg', '--font-body', '--transition-duration-base']) {
      expect(isThemeSurfaceProperty(name)).toBe(false)
    }
    for (const name of ['--hub-bg', '--ac-text', '--n-500', '--text-faint', '--clay-radius']) {
      expect(isThemeSurfaceProperty(name)).toBe(true)
    }
  })

  it('only reports a missing CSS property for entries that claim to live there', () => {
    const drift = registryDrift(['--hub-bg'])
    // Everything else registered with definedInCss: true is reported, the
    // generator-only tokens (--theme-h1-size and friends) are not.
    expect(drift.missingFromCss).not.toContain('--theme-h1-size')
    expect(drift.missingFromCss).toContain('--hub-panel')
  })
})

describe('registry shape', () => {
  it('gives every entry a family and a type', () => {
    for (const token of HUB_TOKEN_REGISTRY) {
      expect(token.family, token.name).toBeTruthy()
      expect(token.type, token.name).toBeTruthy()
    }
  })

  it('has no duplicate names', () => {
    expect(new Set(HUB_TOKEN_REGISTRY.map((token) => token.name)).size).toBe(
      HUB_TOKEN_REGISTRY.length,
    )
  })

  it('bounds every length and duration, and leaves colors unbounded', () => {
    for (const token of HUB_TOKEN_REGISTRY) {
      if (token.type === 'length' || token.type === 'duration') {
        expect(token.min, `${token.name} min`).toBeTypeOf('number')
        expect(token.max, `${token.name} max`).toBeTypeOf('number')
        expect(token.max!).toBeGreaterThan(token.min!)
      }
      if (token.type === 'color') {
        expect(token.min, `${token.name} min`).toBeUndefined()
        expect(token.max, `${token.name} max`).toBeUndefined()
      }
    }
  })

  it('keeps shadow and gradient tokens out of the authorable set', () => {
    for (const name of ['--clay-shadow', '--clay-shadow-sm', '--clay-pressed', '--bento-sheen']) {
      expect(tokenSpec(name)?.themeable, name).toBe(false)
      expect(isThemeableToken(name), name).toBe(false)
    }
    // ...and the authorable set is exactly the themeable entries.
    expect(THEMEABLE_TOKEN_NAMES.size).toBe(
      HUB_TOKEN_REGISTRY.filter((token) => token.themeable).length,
    )
  })

  it('groups entries by family without losing any', () => {
    const families = new Set(HUB_TOKEN_REGISTRY.map((token) => token.family))
    const total = [...families].reduce((sum, family) => sum + tokensByFamily(family).length, 0)
    expect(total).toBe(HUB_TOKEN_REGISTRY.length)
  })

  it('looks up names exactly and returns undefined for unknown ones', () => {
    expect(tokenSpec('--hub-bg')?.type).toBe('color')
    expect(tokenSpec('--hub-bg-typo')).toBeUndefined()
    expect(HUB_TOKEN_NAMES.has('--hub-bg')).toBe(true)
  })

  it('resolves a deprecation chain to the current name', () => {
    // No deprecations exist yet; the mechanism must still be a no-op, not a crash.
    expect(deprecatedTokens()).toEqual([])
    expect(currentTokenName('--hub-bg')).toBe('--hub-bg')
    expect(currentTokenName('--not-a-token')).toBe('--not-a-token')
  })
})
