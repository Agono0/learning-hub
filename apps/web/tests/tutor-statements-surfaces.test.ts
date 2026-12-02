/** The statement reads the same on every surface the spec names (SOC-1108 rules 1 and 6). */
import React from 'react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { STATEMENT_KEYS, TutorStatements } from '../src/components/TutorStatementsNote'
import { TutorSessionsPanel } from '../src/components/TutorSessionsPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

describe('the statement on every surface', () => {
  for (const locale of ['en', 'ar']) {
    it(`says the same four sentences on the ask screen and the session record (${locale})`, () => {
      const t = createTranslator(locale)
      const sentences = STATEMENT_KEYS.map((k) => t.t(k))
      const askScreen = html(React.createElement(TutorStatements, { locale }))
      const sessionRecord = html(React.createElement(TutorSessionsPanel, { alias: 'ann', locale }))
      for (const sentence of sentences) {
        expect(askScreen).toContain(sentence)
        expect(sessionRecord).toContain(sentence)
      }
    })
  }

  it('mounts the same component above the tutor list, so the profile surface is not a third copy', () => {
    const page = readFileSync(join(__dirname, '..', 'app', 'online', 'page.tsx'), 'utf8')
    expect(page).toContain('<TutorStatementsNote')
    expect(page).toContain("import { TutorStatementsNote } from '@/components/TutorStatementsNote'")
  })

  it('has one home for the sentences: the keys list is the only source', () => {
    expect(STATEMENT_KEYS).toHaveLength(4)
    const t = createTranslator('en')
    expect(new Set(STATEMENT_KEYS.map((k) => t.t(k))).size).toBe(4)
  })
})
