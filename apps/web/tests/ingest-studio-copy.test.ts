/**
 * The ingest studio speaks the app's language (#2813).
 *
 * `UniversalIngestStudio` was 562 lines with four translator calls in it: the field labels, the two
 * callout titles, the card-preview heading, the empty deck option and the per-card edit and remove
 * labels were English literals, so the whole working surface of /ingest stayed English in Arabic.
 *
 * The first test fails when any of that copy is hardcoded again; the second fails when a string is
 * moved to the translator but its key is missing from one of the two catalogs.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/c1-capture-intake'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/c1-capture-intake.ar'

const source = readFileSync(
  new URL('../src/components/UniversalIngestStudio.tsx', import.meta.url),
  'utf8',
)

const KEYS = [
  'capture.ingest.sourceFormat',
  'capture.ingest.sourceTitle',
  'capture.ingest.youtubeUrl',
  'capture.ingest.fileName',
  'capture.ingest.subjectTags',
  'capture.ingest.failedTitle',
  'capture.ingest.targetDeck',
  'capture.ingest.tags',
  'capture.ingest.previewHeading',
  'capture.ingest.noDecks',
  'capture.ingest.savedTitle',
  'capture.ingest.saveFailedTitle',
  'capture.ingest.editCard',
  'capture.ingest.removeCard',
]

describe('the ingest studio copy', () => {
  it('holds no hardcoded English label, title or sentence', () => {
    expect(source.match(/label="[A-Z]/g)).toBeNull()
    expect(source.match(/title="[A-Z]/g)).toBeNull()
    expect(source).not.toContain('Generated Card Preview')
    expect(source).not.toContain('No decks found')
  })

  it('asks the translator for each string, and both catalogs answer', () => {
    for (const key of KEYS) {
      expect(source).toContain(`t('${key}')`)
      expect(en[key], `en ${key}`).toBeTruthy()
      expect(ar[key], `ar ${key}`).toBeTruthy()
    }
  })
})
