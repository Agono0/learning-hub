/**
 * @file apps/web/tests/detox-status.test.ts
 * @description The detox wizard's missing words (spec 16.90 DTW-002).
 *
 * The wizard posted a step and said nothing: a failed save looked like a successful one, a
 * finished list looked like any other list, and nothing told a screen reader that a toggle landed.
 * These tests pin the progress arithmetic, the two status sentences, the one calm finished line,
 * and the wiring in the component.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  FINISHED_LINE,
  LOAD_ERROR_TEXT,
  retryTarget,
  toggleStatusText,
  TOGGLE_ERROR_TEXT,
  TOGGLE_RETRY_TEXT,
  wizardProgress,
} from '../src/lib/detox-status'

const steps = Array.from({ length: 10 }, (_, i) => ({
  id: `step-${i + 1}`,
  label: `Step ${i + 1}`,
}))

const wizardSource = readFileSync(
  fileURLToPath(new URL('../src/components/DetoxWizard.tsx', import.meta.url)),
  'utf8',
)

describe('progress counts what the server has', () => {
  it('is 0 of 10 before anything is done', () => {
    expect(wizardProgress({}, steps)).toEqual({ completed: 0, total: 10, done: false })
  })

  it('counts three done as 3 of 10', () => {
    const state = { 'step-1': true, 'step-2': true, 'step-3': true }
    expect(wizardProgress(state, steps)).toEqual({ completed: 3, total: 10, done: false })
  })

  it('ignores a state entry the server no longer lists', () => {
    const state = { 'step-1': true, 'gone-step': true }
    expect(wizardProgress(state, steps).completed).toBe(1)
  })

  it('is done only when every step is done, and never for an empty list', () => {
    const all = Object.fromEntries(steps.map((s) => [s.id, true]))
    expect(wizardProgress(all, steps)).toEqual({ completed: 10, total: 10, done: true })
    expect(wizardProgress({}, [])).toEqual({ completed: 0, total: 0, done: false })
  })
})

describe('a toggle says what it did', () => {
  it('says a step is done and where that leaves the wizard', () => {
    const progress = wizardProgress({ 'step-1': true, 'step-2': true, 'step-3': true }, steps)
    expect(toggleStatusText(2, true, progress)).toBe('Step 3 done, 3 of 10.')
  })

  it('says a step was reopened', () => {
    const progress = wizardProgress({ 'step-1': true }, steps)
    expect(toggleStatusText(1, false, progress)).toBe('Step 2 reopened, 1 of 10.')
  })

  it('never claims a reward or a streak', () => {
    const progress = wizardProgress({}, steps)
    for (const text of [toggleStatusText(0, true, progress), FINISHED_LINE]) {
      expect(text.toLowerCase()).not.toContain('streak')
      expect(text.toLowerCase()).not.toContain('points')
      expect(text.toLowerCase()).not.toContain('reward')
    }
  })
})

describe('failure and retry are named, not hidden', () => {
  it('has a sentence for a save that failed', () => {
    expect(TOGGLE_ERROR_TEXT).toBe('That step did not save.')
    expect(TOGGLE_RETRY_TEXT).toBe('Try again')
    expect(LOAD_ERROR_TEXT).toBe('Could not load the wizard.')
  })

  it('retries the step that failed', () => {
    expect(retryTarget('step-4', steps)?.id).toBe('step-4')
  })

  it('has nothing to retry when no step failed, or the step is gone', () => {
    expect(retryTarget(null, steps)).toBeNull()
    expect(retryTarget('step-99', steps)).toBeNull()
  })
})

describe('the component wires all of it', () => {
  it('has an error handler on the toggle, which it never had', () => {
    expect(wizardSource).toContain('onError:')
    expect(wizardSource).toContain('setLastAttempt(step)')
  })

  it('renders a polite status line and two alert lines', () => {
    expect(wizardSource).toContain('role="status"')
    expect(wizardSource).toContain('role="alert"')
  })

  it('offers a retry on the load failure', () => {
    expect(wizardSource).toContain('q.refetch()')
  })

  it('uses the shared helpers instead of counting inline', () => {
    expect(wizardSource).toContain('wizardProgress(')
    expect(wizardSource).toContain('toggleStatusText(')
    expect(wizardSource).not.toContain('steps.filter((s) => state[s.id] === true).length')
  })
})
