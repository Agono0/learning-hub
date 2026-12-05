/** Print token set and document surface tokens (MKT-600, MKT-601). */
import { describe, expect, it } from 'vitest'
import { contrastRatio, parseColor } from '../src/design-tokens/index'
import {
  ACCENT_MAX_HUE_SHIFT,
  MIN_BODY_PT,
  NEUTRAL_PRINT_SET,
  PAGE_SIZES,
  PRINT_LINE_HEIGHT,
  PRINT_MIN_CONTRAST,
  PRINT_ROLES,
  bumpPrintVersion,
  derivePrintSet,
  documentTypography,
  pageGeometry,
  resolvePrintSet,
  sectionOrientations,
  validatePrintSet,
  type PrintSet,
} from '../src/design-tokens/print'

const WHITE = parseColor('#ffffff')!

const PALETTES: Array<[string, Record<string, string>]> = [
  [
    'cool blue',
    {
      text: '#12213f',
      muted: '#5b6b8c',
      rule: '#d3dbea',
      accent: '#2f5bd0',
      surface: '#ffffff',
      'code-bg': '#eef2fa',
    },
  ],
  [
    'warm sand',
    {
      text: '#3a2a12',
      muted: '#8a7350',
      rule: '#e8dcc6',
      accent: '#b4622a',
      surface: '#fffdf8',
      'code-bg': '#f6efe2',
    },
  ],
  [
    'forest',
    {
      text: '#0f2a1c',
      muted: '#4d7a62',
      rule: '#cfe3d6',
      accent: '#1f7a4d',
      surface: '#fbfdfb',
      'code-bg': '#e9f4ee',
    },
  ],
  [
    'night theme on paper',
    {
      text: '#e8ecf5',
      muted: '#a8b3c9',
      rule: '#3a4358',
      accent: '#8fb4ff',
      surface: '#12151d',
      'code-bg': '#1b2030',
    },
  ],
  [
    'high chroma',
    {
      text: '#ff0000',
      muted: '#00ff88',
      rule: '#ffff00',
      accent: '#ff00ff',
      surface: '#ffffff',
      'code-bg': '#00ffff',
    },
  ],
  [
    'low contrast grey',
    {
      text: '#7a7a7a',
      muted: '#9a9a9a',
      rule: '#dddddd',
      accent: '#8a8a8a',
      surface: '#ffffff',
      'code-bg': '#f4f4f4',
    },
  ],
]

describe('print role list', () => {
  it('is closed and rejects extra roles', () => {
    expect(PRINT_ROLES).toHaveLength(6)
    const bad = validatePrintSet({ ...NEUTRAL_PRINT_SET, 'print.shadow': '#000' })
    expect(bad.ok).toBe(false)
    if (!bad.ok) expect(bad.unknown).toEqual(['print.shadow'])
  })

  it('accepts the neutral set unchanged', () => {
    const ok = validatePrintSet({ ...NEUTRAL_PRINT_SET })
    expect(ok.ok).toBe(true)
  })

  it('reports missing roles instead of filling them', () => {
    const partial = { ...NEUTRAL_PRINT_SET } as Record<string, unknown>
    delete partial['print.rule']
    const check = validatePrintSet(partial)
    expect(check.ok).toBe(false)
    if (!check.ok) expect(check.missing).toEqual(['print.rule'])
  })
})

describe('derivation', () => {
  it('keeps every text role at AA against print.surface', () => {
    for (const [name, screen] of PALETTES) {
      const { print } = derivePrintSet(screen)
      const surface = parseColor(print['print.surface'])!
      for (const role of ['print.text', 'print.muted', 'print.accent'] as const) {
        const fg = parseColor(print[role])!
        expect(contrastRatio(fg, surface), `${name} ${role}`).toBeGreaterThanOrEqual(
          PRINT_MIN_CONTRAST,
        )
      }
    }
  })

  it('prints on white paper, so text also clears AA against pure white', () => {
    for (const [, screen] of PALETTES) {
      const { print } = derivePrintSet(screen)
      for (const role of ['print.text', 'print.muted', 'print.accent'] as const) {
        expect(contrastRatio(parseColor(print[role])!, WHITE), role).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('clamps lightness into the print band and records darkening steps', () => {
    const cool = derivePrintSet(PALETTES[0][1])
    // #12213f starts darker than the 20 percent floor, so it lifts into the band and
    // already clears AA without any darkening step.
    expect(cool.steps['print.text']).toBe(0)
    expect(cool.print['print.text']).toMatch(/^#[0-9a-f]{6}$/)
    // A bright accent has no lightness band, so it is darkened step by step until AA.
    const highChroma = derivePrintSet(PALETTES[4][1])
    expect(highChroma.steps['print.accent']).toBeGreaterThan(0)
    // A light-on-dark theme lifts its text into the band rather than keeping #e8ecf5.
    const night = derivePrintSet(PALETTES[3][1])
    expect(night.print['print.text']).not.toBe('#e8ecf5')
    expect(contrastRatio(parseColor(night.print['print.text'])!, WHITE)).toBeGreaterThanOrEqual(4.5)
  })

  it('never moves the accent hue by more than ten degrees', () => {
    for (const [name, screen] of PALETTES) {
      const { hueShift } = derivePrintSet(screen)
      expect(hueShift['print.accent'], name).toBeLessThanOrEqual(ACCENT_MAX_HUE_SHIFT + 1e-9)
    }
  })

  it('survives random colours without breaking contrast', () => {
    let seed = 42
    const rand = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return seed / 2147483648
    }
    const hex = () => {
      const part = () =>
        Math.floor(rand() * 256)
          .toString(16)
          .padStart(2, '0')
      return `#${part()}${part()}${part()}`
    }
    for (let i = 0; i < 200; i += 1) {
      const screen = {
        text: hex(),
        muted: hex(),
        rule: hex(),
        accent: hex(),
        surface: hex(),
        'code-bg': hex(),
      }
      const { print } = derivePrintSet(screen)
      const surface = parseColor(print['print.surface'])!
      for (const role of ['print.text', 'print.muted', 'print.accent'] as const) {
        expect(
          contrastRatio(parseColor(print[role])!, surface),
          `${role} on ${print['print.surface']}`,
        ).toBeGreaterThanOrEqual(PRINT_MIN_CONTRAST)
      }
    }
  })

  it('records fallbacks when a theme has no source token for a role', () => {
    const { print, fallbacks } = derivePrintSet({ surface: '#ffffff' })
    expect(fallbacks).toContain('print.accent')
    expect(print['print.accent']).toBe(NEUTRAL_PRINT_SET['print.accent'])
  })

  it('is deterministic, so the value can be stored at install time', () => {
    const a = derivePrintSet(PALETTES[1][1])
    const b = derivePrintSet(PALETTES[1][1])
    expect(a.print).toEqual(b.print)
  })
})

describe('storage, inheritance and versioning', () => {
  it('inherits the neutral set and says so when a theme has none', () => {
    const resolved = resolvePrintSet(undefined)
    expect(resolved.inherited).toBe(true)
    expect(resolved.note).toBeTruthy()
    expect(resolved.print).toEqual(NEUTRAL_PRINT_SET)
  })

  it('treats a malformed stored set as missing rather than half-using it', () => {
    const resolved = resolvePrintSet({ print: { 'print.text': '#000' } as Partial<PrintSet> })
    expect(resolved.inherited).toBe(true)
    expect(resolved.print).toEqual(NEUTRAL_PRINT_SET)
  })

  it('bumps printVersion only when the derived set moved', () => {
    const first = derivePrintSet(PALETTES[0][1])
    const created = bumpPrintVersion(undefined, first)
    expect(created.printVersion).toBe(1)
    const again = bumpPrintVersion(
      { print: created.print, printVersion: 1 },
      derivePrintSet(PALETTES[0][1]),
    )
    expect(again.changed).toBe(false)
    expect(again.printVersion).toBe(1)
    const moved = bumpPrintVersion(
      { print: created.print, printVersion: 1 },
      derivePrintSet(PALETTES[1][1]),
    )
    expect(moved.changed).toBe(true)
    expect(moved.printVersion).toBe(2)
  })
})

describe('document surfaces', () => {
  it('rounds millimetres correctly for A4 and Letter', () => {
    for (const size of Object.keys(PAGE_SIZES) as Array<keyof typeof PAGE_SIZES>) {
      for (const margin of ['narrow', 'normal', 'wide'] as const) {
        const geo = pageGeometry({ pageSize: size, margin })
        expect(geo.contentWidthMm).toBe(Math.round((geo.widthMm - geo.marginMm * 2) * 10) / 10)
        expect(geo.contentWidthMm).toBeGreaterThan(0)
      }
    }
    const letter = pageGeometry({ pageSize: 'Letter', margin: 'normal' })
    expect(letter.widthMm).toBe(215.9)
    expect(letter.heightMm).toBe(279.4)
    expect(letter.contentWidthMm).toBe(175.9)
  })

  it('swaps sides for landscape without changing the paper', () => {
    const portrait = pageGeometry({ pageSize: 'A4', margin: 'normal' })
    const landscape = pageGeometry({ pageSize: 'A4', margin: 'normal', orientation: 'landscape' })
    expect(landscape.widthMm).toBe(portrait.heightMm)
    expect(landscape.heightMm).toBe(portrait.widthMm)
  })

  it('never lets body text drop below ten points', () => {
    expect(documentTypography(7).bodyPt).toBe(MIN_BODY_PT)
    expect(documentTypography(11).bodyPt).toBe(11)
  })

  it('scales headings by 1.2 and caps the top level at 1.6', () => {
    const typo = documentTypography(10)
    expect(typo.headings[1]).toBe(10)
    expect(typo.headings[2]).toBe(12)
    expect(typo.headings[3]).toBe(14.4)
    expect(typo.headings[4]).toBe(16)
    expect(typo.lineHeight).toBe(PRINT_LINE_HEIGHT)
  })

  it('switches only wide-table sections to landscape', () => {
    const orientations = sectionOrientations([
      { id: 'intro' },
      { id: 'results', hasWideTable: true },
      { id: 'appendix' },
    ])
    expect(orientations).toEqual({ intro: 'portrait', results: 'landscape', appendix: 'portrait' })
  })
})
