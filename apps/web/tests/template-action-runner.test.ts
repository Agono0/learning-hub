/**
 * VTB-320: the runner executes validated plans on the device, asks once per address before
 * opening an external link, and reports every outcome back to the caller.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  pruneConfirmedLinks,
  readConfirmedLinks,
  rememberConfirmedLink,
  runAction,
} from '../src/components/template-runtime/action-runner'
import { templateLinkConfirmationKey } from '@learning-hub/core/template-runtime/actions'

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
      templateId: 'tpl-1',
    }
    expect(runAction(plan, { openWindow: (u) => opened.push(u) })).toEqual({
      kind: 'needs-confirmation',
      templateId: 'tpl-1',
      url: 'https://example.com/a',
    })
    expect(opened).toEqual([])
    rememberConfirmedLink('tpl-1', 'https://example.com/a')
    expect(readConfirmedLinks().size).toBe(1)
    expect(runAction(plan, { openWindow: (u) => opened.push(u) })).toEqual({
      kind: 'link-opened',
      url: 'https://example.com/a',
    })
    expect(opened).toEqual(['https://example.com/a'])
  })

  it('does not reuse a confirmation from another template', () => {
    const opened: string[] = []
    rememberConfirmedLink('tpl-1', 'https://example.com/a')
    const plan = {
      kind: 'open-link' as const,
      url: 'https://example.com/a',
      needsConfirmation: true,
      templateId: 'tpl-2',
    }
    expect(runAction(plan, { openWindow: (u) => opened.push(u) }).kind).toBe('needs-confirmation')
    expect(opened).toEqual([])
  })

  it('forgets an address a template no longer uses, and keeps the other templates', () => {
    rememberConfirmedLink('tpl-1', 'https://example.com/a')
    rememberConfirmedLink('tpl-1', 'https://example.com/b')
    rememberConfirmedLink('tpl-2', 'https://example.com/a')
    pruneConfirmedLinks('tpl-1', ['https://example.com/b'])
    expect([...readConfirmedLinks()].sort()).toEqual(
      [
        templateLinkConfirmationKey('tpl-1', 'https://example.com/b'),
        templateLinkConfirmationKey('tpl-2', 'https://example.com/a'),
      ].sort(),
    )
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
