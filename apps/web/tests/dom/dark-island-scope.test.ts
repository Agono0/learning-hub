import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * A dark island has to say so.
 *
 * Several studios, the 3D world panel and two modals are designed dark in both themes: the
 * scaffolding, socratic, adaptive-exam and memory-palace studios already carry a `dark` class on
 * their root for exactly that reason (ux-audit D1). The class does two jobs: it scopes the dark
 * token ramp to the subtree, so `text-faint` and friends resolve to light inks on the dark panels
 * instead of dark inks on dark panels, and on a wrapper it lets an opaque `bg-neutral-900
 * dark:bg-(--hub-bg)` sit behind translucent `bg-slate-900/60` panels that assume a ground.
 *
 * What this catches is the half-done version: a hardcoded dark panel in a file that never declares
 * the island, which is the state /schema-distillation, /difficulty-audit, /pretesting, the mindmap
 * and the constellation were in. A filled chip is not a panel: a `bg-slate-800 text-white` pill
 * reads the same in both themes, so a string that carries its own white text is left alone.
 */
// `apps/web`, resolved from this file so the scan does not depend on the runner's cwd.
const WEB = path.join(import.meta.dirname, '../..')
const roots = ['src/components', 'src/ui', 'app']
// Files allowed to paint a dark panel without scoping, with the reason. Empty today.
const ALLOWED = new Map<string, string>()

const SLATE = /(?<![\w:/-])bg-slate-(?:8|9|950)\d?(?:\d)?(?:\/\d+)?(?![\w/-])/g
const STRING = /"([^"\n]*)"|'([^'\n]*)'/g
const SCOPE = /(?:^|[\s"'`])dark(?=[\s"'`])/m

function files(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...files(p))
    else if (entry.name.endsWith('.tsx')) out.push(p)
  }
  return out
}

function offenders(src: string): string[] {
  const bad: string[] = []
  for (const line of src.split('\n')) {
    for (const m of line.matchAll(STRING)) {
      const body = m[1] ?? m[2] ?? ''
      if (body.includes('dark:bg-slate-')) continue
      if (/\btext-white\b/.test(body)) continue
      for (const w of body.matchAll(SLATE)) bad.push(w[0])
    }
  }
  return bad
}

const all = roots.flatMap((r) => files(path.join(WEB, r)))

describe('a file that paints a dark panel scopes the dark ramp', () => {
  it('every dark island declares itself', () => {
    const bad: string[] = []
    for (const file of all) {
      const rel = path.relative(WEB, file)
      if (ALLOWED.has(rel)) continue
      const src = fs.readFileSync(file, 'utf8')
      const hits = offenders(src)
      if (hits.length && !SCOPE.test(src)) bad.push(`${rel}: ${hits.join(', ')}`)
    }
    expect(bad).toEqual([])
  })

  it('the islands that were half-done now carry the scope', () => {
    for (const rel of [
      'src/components/SchemaDistillationStudio.tsx',
      'src/components/DifficultyAuditStudio.tsx',
      'src/components/PretestingLab.tsx',
      'src/components/InteractiveMindmapStudio.tsx',
      'src/components/ConstellationStudio.tsx',
      'src/ui/WorldModal.tsx',
      'src/ui/ItemPreviewModal.tsx',
      'app/world/page.tsx',
    ]) {
      expect(SCOPE.test(fs.readFileSync(path.join(WEB, rel), 'utf8')), rel).toBe(true)
    }
  })
})
