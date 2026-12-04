import fs from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CANONICAL_SKILLS } from '@learning-hub/core/skills/skills-engine'
import { SkillsHUD } from '@/ui/SkillsHUD'

const dir = path.join(import.meta.dirname, '../../src/ui')
// SleepConsolidationHUD is an intentional dark island (`dark` scope on its own root).
const files = fs
  .readdirSync(dir)
  .filter((f) => /HUD\.tsx$|Hud\.tsx$/.test(f) && f !== 'SleepConsolidationHUD.tsx')
const DARK_ONLY =
  /(?<![\w:/-])(?:bg-black\/\d+|bg-slate-(?:8|9)\d\d(?:\/\d+)?|border-white\/\d+|bg-white\/(?:5|10|20)|text-slate-(?:100|200|300))(?![\w/-])/g
const SOLID =
  /bg-(?:indigo|emerald|red|rose|sky|violet|amber|blue)-[5-9]00(?![\d/])|bg-\(--ac-strong\)/

describe('shared HUDs keep a light variant for every dark-only utility', () => {
  it.each(files)('%s', (file) => {
    const bad = fs
      .readFileSync(path.join(dir, file), 'utf8')
      .split('\n')
      .flatMap((line, i) =>
        SOLID.test(line) ? [] : (line.match(DARK_ONLY) ?? []).map((t) => `${i + 1}: ${t}`),
      )
    expect(bad).toEqual([])
  })

  it('SkillsHUD renders light text and tiles with dark: counterparts', () => {
    const skill = Object.values(CANONICAL_SKILLS)[0]!
    const html = renderToStaticMarkup(<SkillsHUD skill={skill} currentPhaseIndex={1} />)
    expect(html).toContain('text-neutral-900 dark:text-white')
    expect(html).toContain('bg-neutral-100 dark:bg-black/20')
    expect(html).toContain('border-neutral-200 dark:border-white/10')
  })
})
