/**
 * Regenerate, or check, the published curriculum artifacts from the code (single source of truth).
 *
 *   npm run docs:curriculum                       write both artifacts
 *   npx tsx scripts/gen-curriculum-docs.ts --check compare them with the committed copies
 *
 * Writes docs/curriculum/lhcf.schema.json (JSON Schema - use it in editors, validators, or give it
 * to an AI) and docs/curriculum/PROMPT.md (the copy-paste prompt).
 *
 * The check exists because this generator was the last of the four artifacts #6509 named that had
 * no way to say it was stale: the only path wrote, so a schema change that never regenerated them
 * reached main with nothing in the merge path to notice, and the committed artifacts said whatever
 * they last said. A stale artifact exits 1 and names the file and the first line that moved, which
 * is the generator's own verdict and what `check-land-ready` reads as a finding, not as a pass.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { lhcfJsonSchema, renderPromptDoc } from '../packages/core/src/curriculum/lhcf/publish'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'docs/curriculum')
const schemaPath = join(out, 'lhcf.schema.json')
const promptPath = join(out, 'PROMPT.md')
const check = process.argv.includes('--check')

/**
 * The schema as the committed artifact holds it: the same bytes, through the same prettier call, as
 * the write path below, so check and write cannot disagree about what "formatted" means. The
 * committed copy is prettier-formatted because `JSON.stringify(..., 2)` keeps every array expanded,
 * which turns a 16-line schema change into 235 lines of churn and hides the real diff in review.
 *
 * Prettier runs over a scratch copy, so a check writes nothing into the tree and leaves nothing in
 * `docs/curriculum/` for the next reader to mistake for an edit.
 */
function renderedSchema(): string {
  const scratch = mkdtempSync(join(tmpdir(), 'curriculum-docs-'))
  const path = join(scratch, 'lhcf.schema.json')
  try {
    writeFileSync(path, JSON.stringify(lhcfJsonSchema(), null, 2) + '\n')
    execFileSync(
      process.execPath,
      [
        join(root, 'node_modules/prettier/bin/prettier.cjs'),
        // The repo's config, by path. The scratch copy lives under the system temp directory, where
        // prettier's own lookup finds nothing and falls back to its defaults (printWidth 80, not
        // this repo's 100) - which expanded every enum array the committed copy keeps on one line
        // and made the check call a clean tree stale from line 200.
        '--config',
        join(root, '.prettierrc'),
        '--write',
        path,
      ],
      { stdio: 'ignore' },
    )
    return readFileSync(path, 'utf8')
  } finally {
    rmSync(scratch, { recursive: true, force: true })
  }
}

/** Where the two copies part, as a line number, or null when they are identical. */
function staleAt(name: string, path: string, next: string): string | null {
  const committed = readFileSync(path, 'utf8')
  if (committed === next) return null
  const was = committed.split('\n')
  const now = next.split('\n')
  let line = 0
  while (line < was.length && line < now.length && was[line] === now[line]) line += 1
  return `${name} is stale from line ${line + 1}: regenerate it with \`npm run docs:curriculum\``
}

if (check) {
  const findings = [
    staleAt('docs/curriculum/lhcf.schema.json', schemaPath, renderedSchema()),
    staleAt('docs/curriculum/PROMPT.md', promptPath, renderPromptDoc()),
  ].filter((finding): finding is string => finding !== null)
  if (findings.length) {
    for (const finding of findings) console.log(`[docs:curriculum] ${finding}`)
    process.exit(1)
  }
  console.log('[docs:curriculum] both committed artifacts match the code')
} else {
  mkdirSync(out, { recursive: true })
  writeFileSync(schemaPath, renderedSchema())
  writeFileSync(promptPath, renderPromptDoc())
  console.log('[docs:curriculum] wrote docs/curriculum/lhcf.schema.json and PROMPT.md')
}
