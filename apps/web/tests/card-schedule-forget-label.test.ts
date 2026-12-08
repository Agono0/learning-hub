/**
 * #2815: the forget panel's preview button carried the set-due label.
 *
 * Both footer branches rendered `t('l6c.cs.setDue.preview')`, so a reader who chose Forget read a
 * button about setting a date and pressed it to learn what forgetting costs. The two branches are
 * different questions and now say so.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l6c-card-schedule.ar'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l6c-card-schedule'

const studio = () =>
  readFileSync(resolve(__dirname, '../src/components/cards/CardScheduleStudio.tsx'), 'utf8')

describe('the card-schedule panels name their own preview', () => {
  it('the forget panel no longer borrows the set-due label', () => {
    const src = studio()
    const at = src.indexOf("panel?.kind === 'forget' && !preview")
    expect(at).toBeGreaterThan(-1)
    const branch = src.slice(at, at + 300)
    expect(branch).toContain("t('l6c.cs.forget.preview')")
    expect(branch).not.toContain('setDue.preview')
  })

  it('the set-due panel keeps its own', () => {
    const src = studio()
    const at = src.indexOf("panel?.kind === 'setDue' && !preview")
    expect(at).toBeGreaterThan(-1)
    const branch = src.slice(at, at + 300)
    expect(branch).toContain("t('l6c.cs.setDue.preview')")
  })

  it('the new label says what the panel is for, in both languages', () => {
    expect(en['l6c.cs.forget.preview']).toBeTruthy()
    expect(ar['l6c.cs.forget.preview']).toBeTruthy()
    expect(ar['l6c.cs.forget.preview']).not.toBe(en['l6c.cs.forget.preview'])
    expect(ar['l6c.cs.forget.preview']).not.toBe(ar['l6c.cs.setDue.preview'])
  })
})
