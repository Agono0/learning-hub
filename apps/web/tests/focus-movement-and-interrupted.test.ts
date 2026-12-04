/**
 * The movement prompt on the break panel, and the interrupted wrap-up, mounted.
 *
 * AMB-2502: the prompt is off unless the session turned it on, and when it is on the break shows
 * one sentence with its seated alternative. AMB-1605 rule 2: a session the restore window closed
 * says it was interrupted instead of claiming it finished. Both are read from the rendered panel,
 * not from the rule module, so a panel that forgets to pass the choice through fails here.
 */
import { describe, expect, it, vi } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'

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

const { BreakPanel, WrapUpPanel } = await import('../src/components/focus/SessionOverlays')
const { SessionStartSummary } = await import('../src/components/focus/SessionStartSummary')
const { startBreak } = await import('@learning-hub/core/focus/breaks/break-state')
const { MOVEMENT_PROMPT_KEYS, promptAt } = await import(
  '@learning-hub/core/focus/breaks/movement'
)
const { en } = await import('@learning-hub/core/i18n/catalogs/en')

const render = (element: React.ReactElement): string =>
  renderToString(element).replace(/<!-- -->/g, '')

const breakOf = (minutes: number) => startBreak({ sessionSeconds: 600, lengthMinutes: minutes, keepSound: true })

const wrapUp = {
  focusedSeconds: 1200,
  breakSeconds: 300,
  breaks: 1,
  plannedMinutes: 25,
  taskLabel: 'Chapter 3',
  sceneName: 'Rain',
  todayTotalSeconds: 3600,
  shortVersion: false,
}

describe('the movement prompt on a break', () => {
  it('is absent unless the user opted in', () => {
    const html = render(
      React.createElement(BreakPanel, {
        state: breakOf(5),
        announceLengthReached: false,
        onResume: () => {},
        locale: 'en',
      }),
    )
    expect(html).not.toContain('data-movement-prompt')
    expect(html).not.toContain(en['c4c.movement.p1'])
  })

  it('shows one sentence and its seated alternative when it is on', () => {
    const prompt = promptAt(0)
    const html = render(
      React.createElement(BreakPanel, {
        state: breakOf(5),
        announceLengthReached: false,
        onResume: () => {},
        locale: 'en',
        movementPrompt: prompt,
      }),
    )
    expect(html).toContain('data-movement-prompt')
    expect(html).toContain(en[prompt.text])
    expect(html).toContain('Seated option')
    expect(html).toContain(en[prompt.seated])
    // Nothing is timed or scored: the prompt adds words, not a counter (rule 6).
    expect(html).not.toMatch(/\bcompleted\b|\bstreak\b|\bscore\b/i)
  })

  it('rotates: the second break shows a different prompt from the first', () => {
    expect(promptAt(1)).not.toEqual(promptAt(0))
    expect(MOVEMENT_PROMPT_KEYS).toHaveLength(20)
  })
})

describe('the wrap-up wording', () => {
  const panel = (interrupted?: boolean) =>
    render(
      React.createElement(WrapUpPanel, {
        wrapUp,
        locale: 'en',
        onSaveNote: () => {},
        onStartBreak: () => {},
        onStartAnother: () => {},
        onClose: () => {},
        interrupted,
      }),
    )

  it('says the session is complete when it completed', () => {
    const html = panel()
    expect(html).toContain('Session complete.')
    expect(html).not.toContain('This session was interrupted.')
  })

  it('says it was interrupted when the restore window closed it', () => {
    const html = panel(true)
    expect(html).toContain('This session was interrupted.')
    expect(html).not.toContain('Session complete.')
    // The numbers and the note stay: the line says what happened, it does not hide the session.
    expect(html).toContain('20')
    expect(html).toContain('wrapup-note')
  })
})

describe('the opt-in switch', () => {
  const draft = (overrides: Record<string, unknown> = {}) =>
    ({
      plannedMinutes: 45,
      breakIntervalMin: 45,
      breakLengthMin: 5,
      countdownSeconds: 0,
      keepRecords: true,
      ...overrides,
    }) as never

  const summary = (overrides: Record<string, unknown> = {}) =>
    render(
      React.createElement(SessionStartSummary, {
        draft: draft(overrides.draft as Record<string, unknown>),
        sceneName: 'Rain',
        soundSummary: 'Rain at 40%',
        onChange: () => {},
        onStart: () => {},
        starting: false,
        locale: 'en',
      }),
    )

  it('offers the switch, off, when the session takes breaks', () => {
    const html = summary()
    expect(html).toContain('Movement prompts on breaks')
    expect(html).toContain('Off. A break shows only its timer.')
    expect(html).not.toContain('One short sentence in each break')
  })

  it('reads as on once the user turns it on', () => {
    const html = summary({ draft: { movementPrompts: true } })
    expect(html).toContain('One short sentence in each break, with a seated option.')
  })

  it('does not offer it when breaks are off', () => {
    const html = summary({ draft: { breakIntervalMin: 0, breakLengthMin: null } })
    expect(html).not.toContain('Movement prompts on breaks')
  })
})
