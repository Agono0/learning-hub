import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l10c-studios'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l10c-studios.ar'

/**
 * #2813: the /ingest studio was English from the first control down - the format tabs, the panel
 * heading, the sample button, the input label, the extract and save buttons and the sentence after
 * a save - inside a shell that already had a translator. It also disabled the extract button under
 * ten characters with nothing on the panel saying there was a minimum, so a short paste left the
 * reader with a dead control and no reason for it.
 */
const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel: string): string => readFileSync(join(WEB, rel), 'utf8')
const studio = read('src/components/UniversalIngestStudio.tsx')

const KEYS = [
  'studios.ingest.format.youtube',
  'studios.ingest.format.pdf',
  'studios.ingest.format.code',
  'studios.ingest.format.notes',
  'studios.ingest.sourceHeading',
  'studios.ingest.loadSample',
  'studios.ingest.input.youtube',
  'studios.ingest.input.pdf',
  'studios.ingest.input.code',
  'studios.ingest.input.notes',
  'studios.ingest.extract',
  'studios.ingest.minLength',
  'studios.ingest.save',
  'studios.ingest.savedTo',
  'studios.ingest.selectedDeck',
]

/** The English that used to be in the component, word for word. */
const GONE = [
  'Extract & Generate Flashcards',
  'Cards to Deck',
  'Load Sample Material',
  'Source Details & Raw Input',
  'Video Transcript (VTT, SRT or timestamped cues)',
  'Paper Text (Definitions, Theorems, LaTeX equations)',
  'Source Code (Functions, Interfaces, Classes)',
  'Markdown Notes (Headings, Q&A blocks, Bold definitions, Clozes)',
  "label: 'Video Transcript'",
  "label: 'Academic Paper / LaTeX'",
  "label: 'Codebase / Syntax'",
  "label: 'Markdown & Study Notes'",
  "|| 'the selected deck'",
]

describe('/ingest studio copy (#2813)', () => {
  it('names every control from the catalog', () => {
    for (const key of KEYS) {
      expect(studio, `${key} is not read by the component`).toContain(`t('${key}'`)
    }
  })

  it('ships no English literal on the controls it used to', () => {
    for (const literal of GONE) {
      expect(studio, `"${literal}" is still a literal in the component`).not.toContain(literal)
    }
  })

  it('carries both locales for every key', () => {
    for (const key of KEYS) {
      expect(en[key], `en is missing ${key}`).toBeTruthy()
      expect(ar[key], `ar is missing ${key}`).toBeTruthy()
      expect(ar[key], `ar repeats the English for ${key}`).not.toBe(en[key])
    }
  })

  it('tells the reader why the extract button is disabled', () => {
    expect(studio).toContain('MIN_EXTRACT_CHARS')
    expect(studio).toContain('rawText.trim().length < MIN_EXTRACT_CHARS')
    expect(studio).toContain('role="status"')
    expect(studio).toContain("t('studios.ingest.minLength')")
  })
})
