/**
 * Document schema tests (spec MKT-001).
 *
 * Three groups: the shape rules (unknown keys, unknown tokens, font keys), the
 * value rules (hostile strings, fuzzing, normalization) and the document rules
 * (size cap, round trip, version chain).
 */
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  DERIVATION_VERSION,
  DESIGN_DOC_MAX_BYTES,
  FORBIDDEN_VALUE_FRAGMENTS,
  designSystemBytes,
  hasForbiddenFragment,
  migrateDesignDocument,
  normalizeTokenValue,
  parseDesignSystem,
  serializeDesignSystem,
  validateDesignSystem,
  type DesignSystem,
} from '../src/design-systems'
import { tokenSpec } from '../src/design-systems'

/** A minimal valid document; tests mutate one field at a time. */
function fixture(overrides: Partial<DesignSystem> = {}): DesignSystem {
  return {
    v: 1,
    id: 'test-theme',
    name: 'Test theme',
    author: 'Tester',
    license: 'cc0',
    tags: ['warm'],
    seeds: {
      light: { bg: '#ffffff', surface: '#f7f7f7', text: '#141414', accent: '#4f46e5' },
      dark: { bg: '#0c0d1b', surface: '#141530', text: '#f4f4f8', accent: '#7c3aed' },
    },
    type: {
      display: 'heading',
      body: 'sans',
      mono: 'mono',
      arabicDisplay: 'arabic-sans',
      arabicBody: 'arabic-sans',
      scale: 1.2,
      bodySize: 17,
    },
    shape: { radius: 'soft', density: 'comfortable', elevation: 'subtle' },
    motion: { style: 'calm' },
    derivationVersion: DERIVATION_VERSION,
    ...overrides,
  }
}

function issuePaths(result: ReturnType<typeof validateDesignSystem>): string[] {
  return result.ok ? [] : result.issues.map((issue) => issue.path)
}

describe('document shape', () => {
  it('accepts a valid document', () => {
    const result = validateDesignSystem(fixture())
    expect(result.ok).toBe(true)
  })

  it('rejects an unknown top-level key and names it', () => {
    const result = validateDesignSystem({ ...fixture(), script: 'alert(1)' })
    expect(result.ok).toBe(false)
    const messages = result.ok ? [] : result.issues.map((issue) => issue.message)
    expect(messages.join(' ')).toContain('script')
  })

  it('rejects an unknown token name in overrides', () => {
    const result = validateDesignSystem({
      ...fixture(),
      overrides: { light: { '--hub-nope': '#ffffff' } },
    })
    expect(issuePaths(result)).toContain('overrides.light.--hub-nope')
  })

  it('rejects a token that exists but is not authorable', () => {
    const result = validateDesignSystem({
      ...fixture(),
      overrides: { light: { '--clay-shadow': 'none' } },
    })
    expect(issuePaths(result)).toContain('overrides.light.--clay-shadow')
  })

  it('rejects an unknown font key with the key in the message', () => {
    const doc = fixture()
    const result = validateDesignSystem({
      ...doc,
      type: { ...doc.type, body: 'comic-sans' },
    })
    expect(result.ok).toBe(false)
    expect(result.ok ? '' : result.issues.map((issue) => issue.message).join(' ')).toContain(
      'unknown font key',
    )
  })

  it('requires an Arabic face in the Arabic slots', () => {
    const doc = fixture()
    const result = validateDesignSystem({
      ...doc,
      type: { ...doc.type, arabicBody: 'sans' },
    })
    expect(issuePaths(result)).toContain('type.arabicBody')
  })

  it('rejects a malformed id', () => {
    expect(validateDesignSystem({ ...fixture(), id: 'Not An Id' }).ok).toBe(false)
    expect(validateDesignSystem({ ...fixture(), id: 'x' }).ok).toBe(false)
    expect(validateDesignSystem({ ...fixture(), id: 'ok-id-1' }).ok).toBe(true)
  })

  it('rejects duplicate tags', () => {
    expect(validateDesignSystem({ ...fixture(), tags: ['warm', 'warm'] }).ok).toBe(false)
  })

  it('rejects a body size outside 14-22 px', () => {
    const doc = fixture()
    expect(validateDesignSystem({ ...doc, type: { ...doc.type, bodySize: 9 } }).ok).toBe(false)
    expect(validateDesignSystem({ ...doc, type: { ...doc.type, bodySize: 30 } }).ok).toBe(false)
  })

  it('rejects a newer document version instead of dropping its fields', () => {
    const migrated = migrateDesignDocument({ ...fixture(), v: 2 })
    expect(migrated.ok).toBe(false)
    expect(migrated.ok ? '' : migrated.message).toContain('newer')
  })

  it('passes a current-version document through the migration chain untouched', () => {
    const migrated = migrateDesignDocument(fixture())
    expect(migrated.ok).toBe(true)
    expect(migrated.ok && migrated.applied).toEqual([])
  })
})

describe('value safety', () => {
  const hostile = [
    'url(https://evil.example/x.png)',
    'expression(alert(1))',
    '#fff; background: red',
    '#fff } body { display: none',
    '/* injected */',
    'javascript:alert(1)',
    '#fff\\}',
    '<script>',
    '@import "x.css"',
    'image-set(url(x) 1x)',
  ]

  it('rejects every hostile fragment in a color value', () => {
    for (const value of hostile) {
      const result = validateDesignSystem({
        ...fixture(),
        overrides: { light: { '--hub-bg': value } },
      })
      expect(result.ok, value).toBe(false)
    }
  })

  it('rejects hostile fragments in free text too', () => {
    for (const value of hostile) {
      expect(validateDesignSystem({ ...fixture(), name: value }).ok, value).toBe(false)
    }
  })

  it('flags each forbidden fragment it knows about', () => {
    for (const fragment of FORBIDDEN_VALUE_FRAGMENTS) {
      expect(hasForbiddenFragment(`prefix${fragment}suffix`), fragment).toBe(true)
    }
    expect(hasForbiddenFragment('#4f46e5')).toBe(false)
  })

  it('normalizes every accepted value to a parsed form', () => {
    const spec = tokenSpec('--hub-bg')
    if (!spec) throw new Error('registry missing --hub-bg')
    const mixed = normalizeTokenValue('color-mix(in oklab, #4f46e5 50%, white)', spec)
    expect(mixed).toEqual({ ok: true, value: expect.stringMatching(/^#[0-9a-f]{6}$/) })
    const alpha = normalizeTokenValue('rgba(225, 29, 72, 0.15)', spec)
    expect(alpha).toEqual({ ok: true, value: 'rgb(225 29 72 / 0.15)' })
    const oklch = normalizeTokenValue('oklch(0.62 0.12 250)', spec)
    expect(oklch.ok && oklch.value.startsWith('#')).toBe(true)
  })

  it('enforces registry bounds on lengths and durations', () => {
    const radius = tokenSpec('--clay-radius')
    const duration = tokenSpec('--ease-enter')
    if (!radius || !duration) throw new Error('registry missing tokens')
    expect(normalizeTokenValue('400px', radius).ok).toBe(false)
    expect(normalizeTokenValue('16px', radius).ok).toBe(true)
    expect(normalizeTokenValue('2s', duration).ok).toBe(false)
    expect(normalizeTokenValue('cubic-bezier(0.2, 1.4, 0.3, 1)', duration).ok).toBe(true)
  })

  it('fuzzes override values: anything accepted is safe to print', () => {
    const spec = tokenSpec('--ac-strong')
    if (!spec) throw new Error('registry missing --ac-strong')
    fc.assert(
      fc.property(fc.string({ maxLength: 40 }), (value) => {
        const normalized = normalizeTokenValue(value, spec)
        if (!normalized.ok) return true
        return (
          !hasForbiddenFragment(normalized.value) &&
          /^(#[0-9a-f]{6}|rgb\(\d{1,3} \d{1,3} \d{1,3} \/ [\d.]+\))$/.test(normalized.value)
        )
      }),
      { numRuns: 500 },
    )
  })

  it('fuzzes whole documents: an accepted document never carries a forbidden value', () => {
    fc.assert(
      fc.property(
        fc.string({ maxLength: 60 }),
        fc.string({ maxLength: 60 }),
        fc.string({ maxLength: 60 }),
        (name, tag, tokenValue) => {
          const result = validateDesignSystem({
            ...fixture(),
            name,
            tags: [tag],
            overrides: { light: { '--hub-panel': tokenValue } },
          })
          if (!result.ok) return true
          const serialized = serializeDesignSystem(result.value)
          return FORBIDDEN_VALUE_FRAGMENTS.every((fragment) => !serialized.includes(fragment))
        },
      ),
      { numRuns: 300 },
    )
  })
})

describe('document rules', () => {
  it('refuses a document over the byte cap before parsing it', () => {
    const huge = JSON.stringify({ ...fixture(), description: 'x'.repeat(DESIGN_DOC_MAX_BYTES) })
    const result = parseDesignSystem(huge)
    expect(result.ok).toBe(false)
    expect(issuePaths(result)).toEqual(['(document)'])
  })

  it('refuses invalid JSON with a readable issue', () => {
    const result = parseDesignSystem('{ not json')
    expect(result.ok ? '' : result.issues[0].message).toContain('not valid JSON')
  })

  it('round trips through serialize and parse', () => {
    const first = parseDesignSystem(fixture())
    if (!first.ok) throw new Error('fixture should be valid')
    const text = serializeDesignSystem(first.value)
    const second = parseDesignSystem(text)
    expect(second.ok).toBe(true)
    expect(second.ok && second.value).toEqual(first.value)
    expect(second.ok && serializeDesignSystem(second.value)).toBe(text)
  })

  it('reports the serialized size for the publish preview', () => {
    expect(designSystemBytes(fixture())).toBeGreaterThan(100)
  })

  it('normalizes names and de-duplicates tags after trimming', () => {
    const result = validateDesignSystem({
      ...fixture(),
      name: '  Spaced  ',
      tags: [' warm ', 'warm'],
    })
    expect(result.ok).toBe(true)
    expect(result.ok && result.value.name).toBe('Spaced')
    expect(result.ok && result.value.tags).toEqual(['warm'])
  })

  it('keeps unknown-but-valid colours out of the document by normalizing them', () => {
    const result = validateDesignSystem({
      ...fixture(),
      overrides: { dark: { '--ac-strong': 'color-mix(in oklab, #7c3aed 40%, white)' } },
    })
    expect(result.ok).toBe(true)
    expect(result.ok && result.value.overrides?.dark?.['--ac-strong']).toMatch(/^#[0-9a-f]{6}$/)
  })
})
