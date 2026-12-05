/**
 * The ingest studio's field hints and its title placeholder (#2813, remainder).
 *
 * The labels and callout titles in this component already go through the translator; the three
 * field hints and the source-title placeholder stayed English literals, so an Arabic reader got
 * translated labels with English explanations under them. The two remaining placeholders are format
 * examples (a URL and a filename) and stay as they are.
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
  'capture.ingest.youtubeHint',
  'capture.ingest.fileNameHint',
  'capture.ingest.subjectTagsHint',
  'capture.ingest.titlePlaceholder',
]

describe('the ingest studio hints', () => {
  it('holds no hardcoded English hint', () => {
    expect(source.match(/hint="[A-Z]/g)).toBeNull()
    expect(source).not.toContain('Deep-links flashcards directly to video timestamp.')
    expect(source).not.toContain('Comma-separated tags for generated cards.')
  })

  it('asks the translator for each hint and placeholder, and both catalogs answer', () => {
    for (const key of KEYS) {
      expect(source).toContain(`t('${key}')`)
      expect(en[key], `en ${key}`).toBeTruthy()
      expect(ar[key], `ar ${key}`).toBeTruthy()
    }
  })
})
