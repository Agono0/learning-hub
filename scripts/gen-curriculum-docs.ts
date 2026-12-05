/**
 * Regenerate the published curriculum artifacts from the code (single source
 * of truth). Run after changing the LHCF schema, exercise types or prompts:
 *
 *   npm run docs:curriculum
 *
 * Writes docs/curriculum/lhcf.schema.json (JSON Schema — use it in editors,
 * validators, or give it to an AI) and docs/curriculum/PROMPT.md (the
 * copy-paste prompt). packages/core/tests/curriculum-docs.test.ts fails when
 * they are stale.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { lhcfJsonSchema, renderPromptDoc } from '../packages/core/src/curriculum/lhcf/publish'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'docs/curriculum')
mkdirSync(out, { recursive: true })
const schemaPath = join(out, 'lhcf.schema.json')
writeFileSync(schemaPath, JSON.stringify(lhcfJsonSchema(), null, 2) + '\n')
// The committed artifact is prettier-formatted, so format it here. `JSON.stringify(…, 2)` keeps
// every array expanded, which turns a 16-line schema change into 235 lines of churn and hides the
// real diff in review. PROMPT.md is written exactly as `renderPromptDoc()` returns it, because the
// test compares it byte for byte.
execFileSync(
  process.execPath,
  [join(root, 'node_modules/prettier/bin/prettier.cjs'), '--write', schemaPath],
  { stdio: 'ignore' },
)
writeFileSync(join(out, 'PROMPT.md'), renderPromptDoc())
console.log('[docs:curriculum] wrote docs/curriculum/lhcf.schema.json and PROMPT.md')
