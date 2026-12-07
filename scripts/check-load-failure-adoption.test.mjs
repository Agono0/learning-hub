import assert from 'node:assert/strict'
import { readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import {
  NOT_SCANNED_ROOTS,
  SENTENCE_ALLOWED,
  SOURCE_ROOTS,
  failureNounFindings,
  loadFailureAdoptionFindings,
} from './check-load-failure-adoption.mjs'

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

describe('failureNounFindings', () => {
  const scan = (code) => failureNounFindings(source([['apps/web/src/components/Thing.tsx', code]]))

  it('flags English prose on the component that takes the noun already translated', () => {
    assert.equal(scan('<LocalizedLoadFailure error={e} what="the ratings" />').length, 1)
  })

  it('flags a catalog key on the component that cannot resolve one', () => {
    assert.match(
      scan('<LocalizedLoadFailure error={e} what="failure.what.ratings" />')[0],
      /failure\.what\.ratings/,
    )
  })

  it('flags a plain noun on the component that translates the noun itself', () => {
    assert.equal(scan('<LoadFailure error={e} what="your channels" />').length, 1)
  })

  it('passes a translated noun, which is what the localized component takes', () => {
    assert.deepEqual(scan("<LocalizedLoadFailure error={e} what={t('bookmarks.title')} />"), [])
  })

  it('passes a key on the component that resolves one', () => {
    assert.deepEqual(scan('<LoadFailure error={e} what="failure.what.channels" />'), [])
  })

  it('passes a noun it cannot see through, rather than guessing', () => {
    assert.deepEqual(scan('<LocalizedLoadFailure error={e} what={noun} />'), [])
  })

  it('reads a what= on a later line of the tag', () => {
    assert.equal(scan('<LocalizedLoadFailure\n  error={e}\n  what="the ratings"\n/>').length, 1)
  })

  it('does not mistake a longer component name for either one', () => {
    assert.deepEqual(scan('<LocalizedLoadFailureProbe error={e} what="the ratings" />'), [])
  })
})

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..', 'apps/web')

/** Whether any `.ts`/`.tsx` file lives under `dir`, so a root that ships code can be named. */
function holdsCode(dir) {
  let entries
  try {
    entries = readdirSync(dir)
  } catch {
    return false
  }
  for (const name of entries) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      if (holdsCode(path)) return true
    } else if (/\.(ts|tsx)$/.test(name)) return true
  }
  return false
}

describe('the roots the guard reads', () => {
  it('names every directory under apps/web that holds code, so a new root cannot be added silently', () => {
    const found = readdirSync(WEB, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
      .filter((entry) => holdsCode(join(WEB, entry.name)))
      .map((entry) => entry.name)
      .sort()
    // A directory that appears here and in neither list is a root the gate does not read: add it to
    // SOURCE_ROOTS, or excuse it in NOT_SCANNED_ROOTS with the reason it ships nothing.
    assert.deepEqual(found, [...SOURCE_ROOTS, ...Object.keys(NOT_SCANNED_ROOTS)].sort())
  })

  it('gives every unscanned root a reason', () => {
    for (const [root, reason] of Object.entries(NOT_SCANNED_ROOTS)) {
      assert.ok(reason.length > 20, `${root}: the reason is too short to be one`)
    }
  })
})
