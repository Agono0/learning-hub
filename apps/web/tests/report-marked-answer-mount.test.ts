/**
 * ReportWrongAnswer's mount point (LMS-219): the course exam result, one report link per bank item.
 *
 * The exam route returns each question's bank item key; the page mounts `ReportMarkedAnswer` on a
 * marked question with that key, and the wrapper opens the existing `ReportWrongAnswer` for exactly
 * that item. These are contract checks on the wiring, because the control itself needs a browser
 * workspace id in localStorage.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ReportMarkedAnswer } from '@/components/course-authoring/ReportMarkedAnswer'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p: string) => readFileSync(join(WEB, p), 'utf8')

describe('ReportWrongAnswer mount point', () => {
  it('the exam route sends the bank item key of every question, and null for a non-bank exam', () => {
    const route = read('src/server/handlers/curriculum/courses/[id]/exam/route.ts')
    expect(route).toContain('itemKeys: bank.items.map((i) => i.key)')
    expect(route).toContain('itemKeys: null')
    expect(route).toContain('itemKeys: exam.itemKeys')
  })

  it('the exam page mounts the report link on a marked question with its own key', () => {
    const page = read('app/courses/exam/page.tsx')
    expect(page).toContain('data.itemKeys?.[i]')
    expect(page).toContain('<ReportMarkedAnswer itemId={data.itemKeys[i]!} />')
  })

  it('the wrapper opens ReportWrongAnswer for the given item, not a typed id', () => {
    const wrapper = read('src/components/course-authoring/ReportMarkedAnswer.tsx')
    expect(wrapper).toContain('<ReportWrongAnswer itemId={itemId} />')
  })

  it('renders nothing until a workspace is known, so there is no control that cannot send', () => {
    expect(renderToStaticMarkup(createElement(ReportMarkedAnswer, { itemId: 'k1' }))).toBe('')
  })
})
