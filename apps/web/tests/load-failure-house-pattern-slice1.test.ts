/**
 * #3953 load-failure adoption, slice 1: eight files stopped building the notice themselves.
 *
 * Each of these rendered its own sentence from `loadFailureText` in a hand-made paragraph, so the
 * retry the house component offers was missing and the same button had a second wording. Worse, the
 * load failure and the action failure shared one string state, so a read that failed and a save
 * that failed were the same sentence - and `write-failure.ts` is explicit that reporting a load
 * failure through the write path tells the person their change did not save when nothing changed.
 *
 * The fix splits them: `loadError` is the caught error, rendered by `<LoadFailure error what
 * onRetry>`; the action failure keeps its own string and its own `writeFailureText`, which already
 * speaks the reader's language.
 *
 * Every assertion fails on the pre-change tree: the file calls `loadFailureText`, and there is no
 * `loadError` to render.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadFailureAdoptionFindings } from '../../../scripts/check-load-failure-adoption.mjs'

const FILES = [
  'src/components/forms/FormVersions.tsx',
  'src/components/forms/FormResponses.tsx',
  'src/components/forms/FormAbusePanel.tsx',
  'src/components/forms/FormEmbedPanel.tsx',
  'src/components/forms/FormFieldsEditor.tsx',
  'src/components/history/VersionList.tsx',
  'src/components/pages/PrintView.tsx',
  'src/components/pages/designer/PageDesigner.tsx',
]

const read = (rel: string) => readFileSync(resolve(__dirname, '..', rel), 'utf8')

describe('the load-failure slice renders the house component', () => {
  it.each(FILES)('%s no longer builds the sentence itself', (rel) => {
    const src = read(rel)
    expect(src).not.toMatch(/\bloadFailureText\b/u)
    expect(src).toContain('<LoadFailure')
    expect(src).toContain('loadError')
  })

  it('keeps a load failure and an action failure apart', () => {
    // Both states exist, so a failed read can no longer be reported as a failed save.
    for (const rel of FILES) {
      const src = read(rel)
      expect(src).toContain('actionError')
    }
  })

  it('is clean under the gate that found these eight', () => {
    const source = new Map(FILES.map((rel) => [`apps/web/${rel}`, read(rel)]))
    expect(loadFailureAdoptionFindings(source)).toEqual([])
  })
})
