/**
 * DBA-101 rule 3: a ruling request carries the text it was given, not the text a component held
 * when it rendered. The page passes the studio's text straight into the mutation, so two saves in a
 * row send two different bodies and the second never carries the first.
 */
import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { verdictBody } from '../src/lib/debate-verdict'

describe('verdictBody', () => {
  it('carries the text it is given, trimmed, for the open debate', () => {
    expect(verdictBody(7, '  The cause was the second premise.  ')).toEqual({
      action: 'submit_verdict',
      id: 7,
      verdict: 'The cause was the second premise.',
    })
  })

  it('never carries an earlier call: two saves in a row send their own text', () => {
    const send = vi.fn()
    const save = (text: string) => send(verdictBody(7, text))
    save('First ruling, long enough to submit.')
    save('Second ruling, long enough to submit.')
    expect(send.mock.calls.map((c) => (c[0] as { verdict: string }).verdict)).toEqual([
      'First ruling, long enough to submit.',
      'Second ruling, long enough to submit.',
    ])
  })
})

describe('the debate page wiring', () => {
  const page = readFileSync(join(__dirname, '../app/debate/page.tsx'), 'utf8')

  it('hands the studio text to the mutation instead of reading state', () => {
    expect(page).toContain('submitVerdict.mutate(verdictText)')
    expect(page).toContain('submitVerdict.mutate(verdict)')
    expect(page).not.toMatch(/submitVerdict\.mutate\(\)/)
    expect(page).toContain('verdictBody(debateId, text)')
  })
})
