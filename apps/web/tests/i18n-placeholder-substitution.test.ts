/**
 * A catalog sentence is resolved with its values, never patched afterwards (#3126).
 *
 * `t(key, params)` formats a number through the app's own formatter and, in an Arabic sentence,
 * isolates it; a `.replace('{n}', ...)` on the already-resolved string does neither, and against an
 * Arabic plural message it does nothing at all, so the reader sees the ICU source. Twelve call sites
 * did this and the sweep that fixed them is `fix/lh-i18n-params-sweep`; this test is what keeps the
 * next one from being written.
 *
 * The allowlist is the substitutions that are not this defect, each with the reason it is not: a
 * value that is already formatted, a cloze blank, an already-translated word. Adding an entry is a
 * decision, not a formality.
 *
 * Scope: the app's own code (`src/` and `app/`). The packages keep their own word tables outside the
 * app translator (`packages/core/src/sites/no-script.ts`, for one), and a rule about the translator
 * cannot speak for them.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOTS = ['src', 'app']
const PATTERN = /\.replace\(\s*['"]\{/

const ALLOWED: Record<string, string> = {
  'src/lib/count-format.ts': 'substitutes an already formatted count into a label built outside a catalog',
  'src/components/backup/safety-strings.ts':
    'the same, for the safety copies table, which is not a catalog',
  'src/components/WorkedExampleStudio.tsx': 'substitutes a cloze blank, not a value',
  'src/lib/failure-words.ts': 'substitutes an already translated word',
  // Remove this line when fix/lh-vault-note-params merges: that branch makes the same fix there, and
  // two branches changing one file would conflict in the merge lane.
  'src/components/VaultMetadataNote.tsx': 'fixed on fix/lh-vault-note-params, not on this branch',
}

function sources(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '__tests__') continue
      sources(path, out)
      continue
    }
    if (!/\.tsx?$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name)) continue
    out.push(path)
  }
  return out
}

describe('placeholder substitution', () => {
  it('happens inside the translator, not on the resolved string', () => {
    const offenders = ROOTS.flatMap((root) => sources(root))
      .filter((path) => !ALLOWED[path.replace(/\\/g, '/')])
      .filter((path) => PATTERN.test(readFileSync(path, 'utf8')))

    expect(offenders).toEqual([])
  })
})
