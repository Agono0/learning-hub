/**
 * Turning a design document into a listing, and a listing into a catalog row.
 *
 * The contrast report is measured here with the same gate the editor uses, so
 * a listing can never claim "passes AA" for a document that does not.
 */
import {
  BUILTIN_DESIGNS,
  deriveDesign,
  serializeDesignSystem,
  type DesignSystem,
} from '../design-systems/index'
import { fontSpec } from '../fonts/registry'
import type { Listing, ListingSource } from './types'

/** An arabic-script font key in a document's pairing counts as Arabic support (MKT-300 rule 3). */
export function declaresArabic(doc: DesignSystem): boolean {
  const keys = [doc.type.arabicDisplay, doc.type.arabicBody]
  return keys.some((key) => fontSpec(key)?.script === 'arabic')
}

/** Failing pair names across both modes, `mode:pair`, worst first. */
export function failingPairs(doc: DesignSystem): { pass: boolean; failing: string[] } {
  const derived = deriveDesign(doc)
  const rows: Array<{ label: string; ratio: number }> = []
  for (const mode of ['light', 'dark'] as const) {
    for (const f of derived[mode].report.failures) {
      rows.push({ label: `${mode}:${f.pair.id}`, ratio: f.ratio })
    }
  }
  rows.sort((a, b) => a.ratio - b.ratio)
  return { pass: derived.pass, failing: rows.map((r) => r.label) }
}

/** Build the listing for a document. `now` is injected so tests and the repo agree on one clock. */
export function buildListing(input: {
  doc: DesignSystem
  version: number
  /** The publisher's own major for this version; 1 when the publisher said nothing. */
  major?: number
  source: ListingSource
  now: string
  publishedAt?: string
  installCount?: number
}): Listing {
  const { doc } = input
  const gate = failingPairs(doc)
  return {
    id: doc.id,
    kind: 'theme',
    version: input.version,
    major: input.major ?? 1,
    source: input.source,
    name: doc.name,
    author: doc.author,
    license: doc.license,
    description: doc.description ?? '',
    tags: [...doc.tags],
    passesAA: gate.pass,
    failingPairs: gate.failing,
    supportsArabic: declaresArabic(doc),
    sizeBytes: new TextEncoder().encode(serializeDesignSystem(doc)).byteLength,
    publishedAt: input.publishedAt ?? input.now,
    updatedAt: input.now,
    installCount: input.installCount ?? 0,
    doc,
  }
}

/** The seven built-in palettes as version 1 listings, dated to the app build, never to "now". */
export const BUILTIN_EPOCH = '2026-01-01T00:00:00.000Z'

export function builtinListings(): Listing[] {
  return BUILTIN_DESIGNS.map((doc) =>
    buildListing({ doc, version: 1, source: 'builtin', now: BUILTIN_EPOCH }),
  )
}
