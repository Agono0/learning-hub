/**
 * The bundled font inventory (FNT-001, ABT-005, LGL-005, STG-001).
 *
 * next/font self-hosts every face at build time, so the app renders offline
 * and never asks a CDN for a font (FNT-001 rule 1). That makes the faces part
 * of the shipped bundle, and the spec asks for three things about them that
 * would otherwise be retyped in three places: attribution (ABT-005), the
 * license list (LGL-005) and a line of their own in the storage report
 * (STG-001 rule 2). This table is the single source those three read.
 *
 * Nothing here invents a byte count. `fontStorageLine` reports a total only
 * for the families it was given measurements for, and says "not measured"
 * otherwise, so the report cannot show a made-up number.
 */
import { ARABIC_FACES, type ArabicFace } from './appearance'

export type FontLicenseId = 'OFL-1.1'

export interface FontLicense {
  id: FontLicenseId
  /** License name as the license itself writes it, for the license list. */
  name: string
  url: string
  /** True when the license requires the copyright line to travel with the files. */
  attributionRequired: boolean
}

/** Every license any bundled face is under. One entry per license, not per face. */
export const FONT_LICENSES: Record<FontLicenseId, FontLicense> = {
  'OFL-1.1': {
    id: 'OFL-1.1',
    name: 'SIL Open Font License 1.1',
    url: 'https://openfontlicense.org/open-font-license-official-text/',
    attributionRequired: true,
  },
}

/** A face the app ships, and everything the app must be able to say about it. */
export interface BundledFont {
  /** The id the appearance setting and the CSS use. Latin faces have no picker id. */
  face: ArabicFace | 'latin'
  /** Family name as the foundry spells it (ABT-005 attribution). */
  family: string
  /** The next/font CSS variable that carries it. */
  cssVariable: string
  /** Weights bundled. A weight outside this set would be synthesised, so it is not offered. */
  weights: readonly number[]
  /** Script subsets bundled. */
  subsets: readonly string[]
  license: FontLicenseId
  /** The copyright line the license requires to travel with the files. */
  copyright: string
  /** Where the files come from, so the attribution can be checked. */
  sourceUrl: string
  /** Which script this face is the interface face for. */
  scripts: readonly ('arabic' | 'latin')[]
  /** True when the face covers the full Arabic diacritic set (FNT-001 rule 1). */
  fullDiacriticCoverage: boolean
}

export const BUNDLED_FONTS: readonly BundledFont[] = [
  {
    face: 'plex',
    family: 'IBM Plex Sans Arabic',
    cssVariable: '--font-arabic',
    weights: [400, 500, 600, 700],
    subsets: ['arabic', 'latin'],
    license: 'OFL-1.1',
    copyright: 'Copyright 2019 IBM Corporation. All rights reserved.',
    sourceUrl: 'https://github.com/IBM/plex',
    scripts: ['arabic', 'latin'],
    fullDiacriticCoverage: true,
  },
  {
    face: 'naskh',
    family: 'Noto Naskh Arabic',
    cssVariable: '--font-arabic-naskh',
    weights: [400, 700],
    subsets: ['arabic'],
    license: 'OFL-1.1',
    copyright: 'Copyright 2015-2022 Google LLC. All rights reserved.',
    sourceUrl: 'https://github.com/notofonts/arabic',
    scripts: ['arabic'],
    fullDiacriticCoverage: true,
  },
  {
    face: 'latin',
    family: 'Inter',
    cssVariable: '--font-body',
    weights: [400, 500, 600, 700],
    subsets: ['latin'],
    license: 'OFL-1.1',
    copyright: 'Copyright 2016 The Inter Project Authors.',
    sourceUrl: 'https://github.com/rsms/inter',
    scripts: ['latin'],
    fullDiacriticCoverage: false,
  },
  {
    face: 'latin',
    family: 'Sora',
    cssVariable: '--font-heading',
    weights: [500, 600, 700],
    subsets: ['latin'],
    license: 'OFL-1.1',
    copyright: 'Copyright 2019 The Sora Project Authors.',
    sourceUrl: 'https://github.com/sora-xor/sora-font',
    scripts: ['latin'],
    fullDiacriticCoverage: false,
  },
  {
    face: 'latin',
    family: 'Newsreader',
    cssVariable: '--font-serif',
    weights: [400, 500, 600],
    subsets: ['latin'],
    license: 'OFL-1.1',
    copyright: 'Copyright 2020 The Newsreader Project Authors.',
    sourceUrl: 'https://github.com/productiontype/Newsreader',
    scripts: ['latin'],
    fullDiacriticCoverage: false,
  },
]

/** The bundled face behind one Arabic choice, or null for the device stack. */
export function bundledArabicFace(face: unknown): BundledFont | null {
  if (!(ARABIC_FACES as readonly unknown[]).includes(face)) return null
  if (face === 'system') return null
  return BUNDLED_FONTS.find((f) => f.face === face) ?? null
}

/** The attribution line the picker shows for a choice (ABT-005). */
export interface FontAttribution {
  family: string
  licenseName: string
  licenseUrl: string
  copyright: string
}

export function fontAttribution(face: unknown): FontAttribution | null {
  const font = bundledArabicFace(face)
  if (!font) return null
  const license = FONT_LICENSES[font.license]
  return {
    family: font.family,
    licenseName: license.name,
    licenseUrl: license.url,
    copyright: font.copyright,
  }
}

/** Storage-report line id. One line for every bundled face (STG-001 rule 2). */
export const FONT_STORAGE_LINE_ID = 'fonts'

export interface FontStorageLine {
  id: typeof FONT_STORAGE_LINE_ID
  /** Catalog key of the line label. */
  labelKey: string
  /** Total bytes for the families that were measured, or null when none were. */
  bytes: number | null
  /** Families the total covers. */
  measured: string[]
  /** Families shipped but not measured in this build. */
  unmeasured: string[]
}

/**
 * The fonts line of the storage report. `sizes` is what the build measured per
 * family (the emitted next/font files); a family with no measurement is listed
 * as unmeasured instead of counted as zero, and a report with no measurements
 * at all shows no byte figure.
 */
export function fontStorageLine(sizes: Partial<Record<string, number>> = {}): FontStorageLine {
  const measured: string[] = []
  const unmeasured: string[] = []
  let bytes: number | null = null
  for (const font of BUNDLED_FONTS) {
    const size = sizes[font.family]
    if (typeof size === 'number' && Number.isFinite(size) && size >= 0) {
      measured.push(font.family)
      bytes = (bytes ?? 0) + size
    } else {
      unmeasured.push(font.family)
    }
  }
  return {
    id: FONT_STORAGE_LINE_ID,
    labelKey: 'settings.storage.line.fonts',
    bytes,
    measured,
    unmeasured,
  }
}
