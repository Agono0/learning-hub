import { describe, expect, it } from 'vitest'
import { installBackHandler, resolveBack, type BackEventTarget } from '../src/lib/back-handler'
import type { BackContext } from '@learning-hub/core/platform-back'

const base: BackContext = {
  layer: 'none',
  focusSession: false,
  pairingOrSync: false,
  unsavedChanges: false,
  historyDepth: 0,
  surface: 'root',
}

describe('web back handling (PLAT-008)', () => {
  it('routes a press through the documented order and says when to confirm', () => {
    expect(resolveBack({ ...base, layer: 'sheet' })).toEqual({
      action: 'dismiss-layer',
      confirm: false,
    })
    expect(resolveBack({ ...base, focusSession: true })).toEqual({
      action: 'focus-gate',
      confirm: false,
    })
    expect(resolveBack(base)).toEqual({ action: 'exit-confirm', confirm: true })
  })

  it('listens for back and stops listening when uninstalled', () => {
    const added: string[] = []
    const removed: string[] = []
    const target: BackEventTarget = {
      addEventListener: (type) => added.push(type),
      removeEventListener: (type) => removed.push(type),
    }
    const seen: string[] = []
    const uninstall = installBackHandler({
      read: () => base,
      onAction: (decision) => {
        seen.push(decision.action)
        return true
      },
      target,
    })
    expect(added).toEqual(['popstate'])
    expect(seen).toEqual([])
    uninstall()
    expect(removed).toEqual(['popstate'])
  })

  it('installs nothing when there is no target (server render)', () => {
    // Nothing to attach to, so nothing is attached, and the uninstall it hands back is still
    // callable and returns nothing. That is the whole contract on a server render.
    const uninstall = installBackHandler({ read: () => base, onAction: () => true })
    expect(uninstall()).toBeUndefined()
    expect(uninstall()).toBeUndefined()
  })
})
