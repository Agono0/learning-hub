import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { SENTENCE_ALLOWED, loadFailureAdoptionFindings } from './check-load-failure-adoption.mjs'

const source = (entries) => new Map(entries)

describe('loadFailureAdoptionFindings', () => {
  it('flags a component that builds the notice out of the sentence', () => {
    assert.deepEqual(
      loadFailureAdoptionFindings(
        source([
          [
            'apps/web/src/components/Thing.tsx',
            "import { loadFailureText } from '@/lib/load-failure'\nsetError(loadFailureText(e, 'failure.what.this'))",
          ],
        ]),
      ),
      ['apps/web/src/components/Thing.tsx'],
    )
  })

  it('allows the modules that own the sentence', () => {
    assert.deepEqual(
      loadFailureAdoptionFindings(
        source(SENTENCE_ALLOWED.map((path) => [path, 'loadFailureText'])),
      ),
      [],
    )
  })

  it('does not flag a file that only reports write failures', () => {
    assert.deepEqual(
      loadFailureAdoptionFindings(
        source([
          [
            'apps/web/src/components/Thing.tsx',
            'setError(writeFailureText(e, "failure.what.change"))',
          ],
        ]),
      ),
      [],
    )
  })

  it('flags a re-export, which is a caller as much as a call is', () => {
    assert.deepEqual(
      loadFailureAdoptionFindings(
        source([['apps/web/src/lib/thing.ts', 'export { loadFailureText } from "./load-failure"']]),
      ),
      ['apps/web/src/lib/thing.ts'],
    )
  })

  it('flags a component that renders the shared component and still builds the sentence', () => {
    assert.deepEqual(
      loadFailureAdoptionFindings(
        source([
          [
            'apps/web/src/components/Thing.tsx',
            '<LoadFailure error={error} what="failure.what.this" />\nconst text = loadFailureText(error, "failure.what.this")',
          ],
        ]),
      ),
      ['apps/web/src/components/Thing.tsx'],
    )
  })

  it('does not match an identifier that merely ends in the same letters', () => {
    assert.deepEqual(
      loadFailureAdoptionFindings(
        source([['apps/web/src/components/Thing.tsx', 'myLoadFailureTextHelper()']]),
      ),
      [],
    )
  })
})
