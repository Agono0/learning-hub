/** The short "what this course never keeps" section on the course page (LMS-206). */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { MINIMISATION_LINES } from '@learning-hub/core/courses'
import { CourseKeepsSection } from '../src/components/CourseKeepsSection'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

describe('CourseKeepsSection', () => {
  it('states every line in English, as sentences', () => {
    const t = createTranslator('en')
    const out = html(React.createElement(CourseKeepsSection, { locale: 'en' }))
    expect(out).toContain(t.t('l9.keep.title'))
    expect(out).toContain(t.t('l9.keep.intro'))
    for (const line of MINIMISATION_LINES) expect(out).toContain(t.t(line.key))
    // A learner reads it on the page: no link to a policy page, no table.
    expect(out).not.toContain('<table')
  })

  it('says the same in Arabic, sentence by sentence', () => {
    const tAr = createTranslator('ar')
    const out = html(React.createElement(CourseKeepsSection, { locale: 'ar' }))
    expect(out).toContain(tAr.t('l9.keep.title'))
    for (const line of MINIMISATION_LINES) expect(out).toContain(tAr.t(line.key))
    expect(out).not.toContain('l9.keep.')
  })

  it('names every key it paints, so the surface derivation can carry its lane (#5492)', () => {
    // The keys arrive as data from core. A key handed to the translator as a variable is invisible to
    // the derivation, which is why this section pulled the whole lane registry and the committed
    // subset carried one of its eight keys. Both halves are held here: no blanket registration, and
    // every key the section paints written as a literal the derivation can read.
    const src = readFileSync(join(__dirname, '../src/components/CourseKeepsSection.tsx'), 'utf8')
    expect(src).not.toMatch(/^\s*import[^\n]*shared-lane-catalogs/m)
    const named = new Set([...src.matchAll(/\bt\(\s*'([^']+)'/g)].map((match) => match[1]))
    const painted = ['l9.keep.title', 'l9.keep.intro', ...MINIMISATION_LINES.map((line) => line.key)]
    expect(painted.filter((key) => !named.has(key))).toEqual([])
  })
})
