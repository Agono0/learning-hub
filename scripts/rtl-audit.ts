/**
 * Direction audit - report physical-direction utilities with the logical class
 * that replaces each one, and optionally rewrite them in place.
 *
 *   npx tsx scripts/rtl-audit.ts apps/web/src apps/web/app
 *   npx tsx scripts/rtl-audit.ts --write apps/web/src/components/graph
 *   npx tsx scripts/rtl-audit.ts --json apps/web/src
 *
 * Reads the same rule table as the per-file ratchet (packages/core/src/i18n/
 * rtl-audit.ts), so a report, a rewrite and the ratchet can never disagree.
 * Exit code 1 when anything was found and --write was not passed, so it can be
 * used as a gate on a path that must stay logical.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { auditSource, rewriteSource } from '../packages/core/src/i18n/rtl-audit'

const args = process.argv.slice(2)
const json = args.includes('--json')
const write = args.includes('--write')
const roots = args.filter((a) => !a.startsWith('--'))
if (!roots.length) roots.push('apps/web')

const FILES = /\.(tsx|ts)$/
const SKIP = new Set(['node_modules', '.next', 'dist', 'out', '.turbo'])

function walk(dir: string, out: string[] = []): string[] {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    if (SKIP.has(entry.name)) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) walk(path, out)
    else if (FILES.test(entry.name)) out.push(path)
  }
  return out
}

const files = roots.flatMap((root) => {
  try {
    return statSync(root).isDirectory() ? walk(root) : [root]
  } catch {
    return []
  }
})

const report: { file: string; line: number; column: number; token: string; logical: string }[] = []
let rewritten = 0

for (const file of files) {
  const source = readFileSync(file, 'utf8')
  const findings = auditSource(source)
  if (!findings.length) continue
  const name = relative(process.cwd(), file).split('\\').join('/')
  for (const finding of findings) {
    report.push({
      file: name,
      line: finding.line,
      column: finding.column,
      token: finding.token,
      logical: finding.logical,
    })
  }
  if (write) {
    const result = rewriteSource(source)
    if (result.changed) {
      writeFileSync(file, result.source)
      rewritten += result.changed
    }
  }
}

if (json) {
  process.stdout.write(JSON.stringify({ findings: report, rewritten }, null, 2) + '\n')
} else {
  for (const item of report) {
    console.log(`${item.file}:${item.line}:${item.column}  ${item.token} -> ${item.logical}`)
  }
  const filesWith = new Set(report.map((r) => r.file)).size
  console.log(
    `\n${report.length} physical direction utilities in ${filesWith} of ${files.length} files` +
      (write ? `, ${rewritten} rewritten` : ''),
  )
}

if (!write && report.length) process.exitCode = 1
