import { describe, expect, it } from 'vitest'
import {
  APP_DEFAULT_TITLE,
  hookFormatsTitle,
  readsClockAtRender,
  tabTitle,
  titleOnUnmount,
  writesTitleAtRender,
} from '../src/platform-tracked-title'
import { DEFAULT_TAB_TITLE, trackedTitle } from '../src/tasks/work-context'

describe('PLAT-996 tracked window title hook', () => {
  it('acceptance 1: the tab title is core trackedTitle for the same inputs', () => {
    const input = {
      currentTaskTitle: 'Write the spec',
      currentTaskMs: 12 * 60_000,
      todayTotalMs: 0,
    }
    expect(tabTitle(input)).toBe(trackedTitle(input))
  })

  it('rule 2: tracking shows the compact form; an idle day shows the total', () => {
    expect(
      tabTitle({ currentTaskTitle: 'Write', currentTaskMs: 12 * 60_000, todayTotalMs: 0 }),
    ).toBe('12m · Write')
    expect(tabTitle({ currentTaskTitle: null, currentTaskMs: 0, todayTotalMs: 65 * 60_000 })).toBe(
      'Today 1h 5m',
    )
  })

  it('rule 2: an empty day is the app default', () => {
    expect(tabTitle({ currentTaskTitle: null, currentTaskMs: 0, todayTotalMs: 0 })).toBe(
      DEFAULT_TAB_TITLE,
    )
  })

  it('acceptance 2: unmount restores the default, not a stale task', () => {
    expect(titleOnUnmount()).toBe(DEFAULT_TAB_TITLE)
    expect(APP_DEFAULT_TITLE).toBe('Learning HUB')
  })

  it('acceptance 3: the write never happens at render', () => {
    expect(writesTitleAtRender()).toBe(false)
  })

  it('rule 5: the clock is not read during render', () => {
    expect(readsClockAtRender()).toBe(false)
  })

  it('rule 1: the hook formats nothing of its own', () => {
    expect(hookFormatsTitle()).toBe(false)
  })
})
