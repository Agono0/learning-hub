/**
 * The break panel and the wrap-up panel, mounted.
 *
 * This file pins what a person sees at the end of a session and during a break before the panels
 * were moved onto the core rule modules (packages/core/src/focus/end/*, .../breaks/*). The rules
 * were implemented a second time inside the panels, so the swap has to leave the screen saying the
 * same thing: the same labels, the same numbers, the same actions in the same order, the same
 * limit on the note, and nothing from the wrap-up's prohibited list.
 *
 * It also reads /focus to prove the panel chain is mounted on a page someone opens.
 */
import { describe, expect, it, vi } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

vi.mock('@/lib/use-app-translator', async () => {
  const en = await import('@learning-hub/core/i18n/catalogs/en')
  const { formatMessage, hasMessageBlock } = await import('@learning-hub/core/i18n/plural')
  // A plural template goes through the real renderer: a plain `{name}` fill leaves the block on the
  // screen as its own source, so an assertion about a sentence that carries a count could never
  // pass, and would never fail for the reason it claims either.
  const fill = (template: string, vars?: Record<string, unknown>) =>
    hasMessageBlock(template)
      ? formatMessage(template, (vars ?? {}) as Record<string, string | number>, 'en')
      : template.replace(/\{(\w+)\}/g, (_, k) => String(vars?.[k] ?? ''))
  return {
    useAppTranslator: () => ({
      t: (key: string, vars?: Record<string, unknown>) =>
        fill((en.en as Record<string, string>)[key] ?? key, vars),
      dir: 'ltr',
    }),
  }
})

const { BreakPanel, WrapUpPanel } = await import('../src/components/focus/SessionOverlays')
const { startBreak } = await import('@learning-hub/core/focus/breaks/break-state')

/** A fixed-length break of `minutes`, as the flow builds it when the break begins. */
const fixedBreak = (minutes: number, elapsedSeconds = 0) => {
  const base = startBreak({ sessionSeconds: 600, lengthMinutes: minutes, keepSound: true })
  return {
    ...base,
    breakSeconds: elapsedSeconds,
    remainingSeconds:
      base.remainingSeconds === null ? null : Math.max(0, base.remainingSeconds - elapsedSeconds),
  }
}

const wrapUp = (focusedSeconds: number, shortVersion: boolean) => ({
  focusedSeconds,
  breakSeconds: 300,
  breaks: 1,
  plannedMinutes: 25,
  taskLabel: 'Chapter 3',
  sceneName: 'Rain',
  todayTotalSeconds: 3600,
  shortVersion,
})

const render = (element: React.ReactElement): string =>
  renderToString(element).replace(/<!-- -->/g, '')

describe('the wrap-up panel', () => {
  it('states length, today, task and scene, with the four actions in order', () => {
    const html = render(
      React.createElement(WrapUpPanel, {
        wrapUp: wrapUp(1500, false),
        onSaveNote: () => {},
        onStartBreak: () => {},
        onStartAnother: () => {},
        onClose: () => {},
        locale: 'en',
        notes: [],
      }),
    )
    expect(html).toContain('Session wrap-up')
    expect(html).toContain('Focused')
    expect(html).toContain('25 min')
    expect(html).toContain('Today')
    expect(html).toContain('60 min')
    expect(html).toContain('Chapter 3')
    expect(html).toContain('Rain')
    expect(html).toContain('1 breaks, 5 min')
    expect(html).toContain('One line about the session (optional)')
    // The note is plain text, capped at the rule's limit, and saved by an explicit press.
    expect(html).toContain('maxLength="500"')
    // The break action now names the length it will take (break-offer.ts: a fifth of the session,
    // capped at 15) instead of a bare "Start a break". Everything else is in the same order.
    const order = ['Save note', 'Start a 5 min break', 'Start another session', 'Close'].map(
      (label) => html.indexOf(label),
    )
    expect(order.every((at) => at >= 0)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })

  it('shows the short version with no statistics and one action', () => {
    const html = render(
      React.createElement(WrapUpPanel, {
        wrapUp: wrapUp(60, true),
        onSaveNote: () => {},
        onStartBreak: () => {},
        onStartAnother: () => {},
        onClose: () => {},
        locale: 'en',
        notes: [],
      }),
    )
    expect(html).toContain('Session ended.')
    expect(html).not.toContain('Focused')
    expect(html).toContain('Close')
    expect(html).not.toContain('Start another session')
  })

  it('carries nothing from the wrap-up prohibited list', () => {
    const html = render(
      React.createElement(WrapUpPanel, {
        wrapUp: wrapUp(1500, false),
        onSaveNote: () => {},
        onStartBreak: () => {},
        onStartAnother: () => {},
        onClose: () => {},
        locale: 'en',
        notes: [],
      }),
    ).toLowerCase()
    for (const phrase of [
      'rate us',
      'rating',
      'newsletter',
      'upgrade',
      'streak',
      'share',
      'compare',
      'confetti',
    ])
      expect(html).not.toContain(phrase)
  })
})

describe('the break panel', () => {
  it('counts a fixed-length break down', () => {
    const html = render(
      React.createElement(BreakPanel, {
        state: fixedBreak(5, 180),
        announceLengthReached: true,
        onResume: () => {},
        locale: 'en',
      }),
    )
    expect(html).toContain('Break')
    expect(html).toContain('2:00')
    expect(html).toContain('Resume')
  })

  it('says the length is up and still waits for the user', () => {
    const html = render(
      React.createElement(BreakPanel, {
        state: fixedBreak(5, 300),
        announceLengthReached: true,
        onResume: () => {},
        locale: 'en',
      }),
    )
    expect(html).toContain('Break time is up')
    expect(html).toContain('Resume')
  })

  it('never ends an open-ended break by itself', () => {
    const html = render(
      React.createElement(BreakPanel, {
        state: startBreak({ sessionSeconds: 600, lengthMinutes: null, keepSound: true }),
        announceLengthReached: false,
        onResume: () => {},
        locale: 'en',
      }),
    )
    expect(html).toContain('resume when you are ready')
  })
})

describe('the /focus page mounts the lifecycle that renders both panels', () => {
  const page = readFileSync(join(WEB, 'app', 'focus', 'page.tsx'), 'utf8')

  it('imports and renders FocusLifecycle', () => {
    expect(page).toContain("from '@/components/focus/FocusLifecycle'")
    expect(page).toContain('<FocusLifecycle')
  })

  it('the lifecycle renders both panels', () => {
    const lifecycle = readFileSync(
      join(WEB, 'src', 'components', 'focus', 'FocusLifecycle.tsx'),
      'utf8',
    )
    expect(lifecycle).toContain('<BreakPanel')
    expect(lifecycle).toContain('<WrapUpPanel')
  })
})
