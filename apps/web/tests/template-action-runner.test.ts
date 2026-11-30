/**
 * VTB-320: the runner executes validated plans on the device, asks once per address before
 * opening an external link, and reports every outcome back to the caller.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  readConfirmedLinks,
  rememberConfirmedLink,
  runAction,
} from '../src/components/template-runtime/action-runner'

const store = new Map<string, string>()
vi.stubGlobal('window', {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  },
  open: vi.fn(),
})

beforeEach(() => store.clear())

describe('runAction', () => {
  it('navigates and reports the page', () => {
    const navigate = vi.fn()
    expect(runAction({ kind: 'navigate', pageId: 'p2' }, { navigate })).toEqual({
      kind: 'navigated',
      pageId: 'p2',
    })
    expect(navigate).toHaveBeenCalledWith('p2')
  })

  it('asks once per external address, then opens it', () => {
    const opened: string[] = []
    const plan = {
      kind: 'open-link' as const,
      url: 'https://example.com/a',
      needsConfirmation: true,
    }
    expect(runAction(plan, { openWindow: (u) => opened.push(u) })).toEqual({
      kind: 'needs-confirmation',
      url: 'https://example.com/a',
    })
    expect(opened).toEqual([])
    rememberConfirmedLink('https://example.com/a')
    expect(readConfirmedLinks().has('https://example.com/a')).toBe(true)
    expect(runAction(plan, { openWindow: (u) => opened.push(u) })).toEqual({
      kind: 'link-opened',
      url: 'https://example.com/a',
    })
    expect(opened).toEqual(['https://example.com/a'])
  })

  it('starts a review and sets variables through the app context', () => {
    const startReview = vi.fn()
    const setVariable = vi.fn()
    expect(runAction({ kind: 'start-review', scope: 'bio' }, { startReview })).toEqual({
      kind: 'review-started',
      scope: 'bio',
    })
    expect(startReview).toHaveBeenCalledWith('bio')
    runAction({ kind: 'set-variable', id: 'v1', value: true }, { setVariable })
    expect(setVariable).toHaveBeenCalledWith('v1', true)
  })
})
