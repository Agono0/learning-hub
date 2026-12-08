/**
 * The start summary, mounted.
 *
 * The five lines a person reads before a session starts now come from the rule module
 * (packages/core/src/focus/start/start-summary.ts): which lines exist and in what order is
 * SUMMARY_LINE_ORDER's answer, not this file's JSX order. This test pins both halves - the rule's
 * order and the words a person sees - so a change to either is visible.
 */
import { describe, expect, it, vi } from 'vitest'
import React from 'react'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { renderToString } from 'react-dom/server'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

vi.mock('@/lib/use-app-translator', async () => {
  const en = await import('@learning-hub/core/i18n/catalogs/en')
  const fill = (template: string, vars?: Record<string, unknown>) =>
    template.replace(/\{(\w+)\}/g, (_, k) => String(vars?.[k] ?? ''))
  return {
    useAppTranslator: () => ({
      t: (key: string, vars?: Record<string, unknown>) =>
        fill((en.en as Record<string, string>)[key] ?? key, vars),
      dir: 'ltr',
    }),
  }
})

const { SessionStartSummary } = await import('../src/components/focus/SessionStartSummary')
const { SUMMARY_LINE_ORDER } = await import('@learning-hub/core/focus/start/start-summary')

const draft = {
  plannedMinutes: 45,
  breakIntervalMin: 45,
  breakLengthMin: 5,
  countdownSeconds: 0,
  keepRecords: true,
  autoPause: true,
  dnd: false,
} as never

const render = (overrides: Record<string, unknown> = {}): string =>
  renderToString(
    React.createElement(SessionStartSummary, {
      draft,
      sceneName: 'Rain',
      soundSummary: 'Rain at 40%',
      onChange: () => {},
      locale: 'en',
      ...overrides,
    }),
  ).replace(/<!-- -->/g, '')

describe('the start summary', () => {
  it('states length, scene, sound, breaks and the record line', () => {
    const html = render()
    for (const text of ['Length', 'Scene', 'Sound', 'Breaks', 'Session record'])
      expect(html).toContain(text)
    expect(html).toContain('Rain at 40%')
    expect(html).toContain('45 min')
  })

  it('renders the five lines in the rule order, and nothing of them out of it', () => {
    const html = render()
    const labels = SUMMARY_LINE_ORDER.map((id) => {
      const text = {
        length: 'Length',
        scene: 'Scene',
        sound: 'Sound',
        breaks: 'Breaks',
        records: 'Session record',
      }[id]
      return html.indexOf(`>${text}<`)
    })
    expect(labels.every((at) => at >= 0)).toBe(true)
    expect([...labels].sort((a, b) => a - b)).toEqual(labels)
  })

  it('says the break rhythm in one line, and says "no breaks" out loud', () => {
    expect(render()).toContain('every 45 min, 5 min breaks')
    expect(render({ draft: { ...(draft as object), breakIntervalMin: 0 } })).toContain('no breaks')
  })

  it('starts nothing: the page has one start control and it runs the lifecycle (F1)', () => {
    // The summary states and edits; it holds no start action of its own.
    expect(render()).not.toContain('Start session')
    const page = readFileSync(join(WEB, 'app', 'focus', 'page.tsx'), 'utf8')
    // The block card's button presses the lifecycle's own begin through the handle it publishes,
    // so the controller, the block mark and the record all happen on the one press.
    expect(page).toContain('onStart={() => beginRef.current?.begin()}')
    // And the legacy start is asked for exactly once, from inside the lifecycle, after it has built
    // that controller: no second path reaches the timer.
    expect(page.match(/startSession\.mutate\(/g)).toHaveLength(1)
    expect(page).toContain('onRequestLegacyStart={(draft) =>')
  })

  it('starts the session with the draft the summary shows, not the page copy of it (F2)', () => {
    const page = readFileSync(join(WEB, 'app', 'focus', 'page.tsx'), 'utf8')
    expect(page).toContain('onRequestLegacyStart={(draft) =>')
    expect(page).toContain('plannedMinutes: draft.plannedMinutes')
  })
})
