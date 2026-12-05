/**
 * The wiring the resolver depends on: the page hands the studio's case slug to the resolver instead
 * of discarding it, and a case with no stored debate is opened with the action the handler already
 * has before the ruling is posted.
 *
 * Read from the source file, so reverting either line fails here even though the page cannot be
 * mounted in this suite.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const page = readFileSync(join(__dirname, '../app/debate/page.tsx'), 'utf8')

describe('/debate studio verdict target', () => {
  it('passes the studio case slug into the resolver rather than discarding it', () => {
    expect(page).toContain('resolveCaseDebateId(')
    expect(page).toContain('onSaveVerdict={(slug, verdictText) =>')
    expect(page).not.toContain('onSaveVerdict={(_slug, verdictText) =>')
    expect(page).toContain('studioVerdict.mutate({ slug, text: verdictText })')
  })

  it('opens a debate for a case that has none, then posts the ruling against that id', () => {
    expect(page).toContain("action: 'start_case'")
    expect(page).toContain('verdictBody(id, input.text)')
  })
})
