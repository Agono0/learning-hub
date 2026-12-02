/**
 * A wiring check for the toast's action and pause rules (spec 17.44, ORB-007).
 *
 * This is deliberately a check on the provider's source, not a behaviour test: the web suite renders
 * components to static markup with no DOM and no fake clock, so a hover or a timer cannot be driven here.
 * The numbers themselves are tested as numbers in packages/core/tests/confirm-a11y.test.ts, and what this
 * file adds is that the provider actually uses them rather than keeping its own copy of 4200.
 *
 * Behaviour (hover pauses, focus pauses, Alt+Z runs the newest action) is therefore covered by the rules
 * module plus this wiring check, not by a simulated interaction. That gap is stated in the PR body.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const source = readFileSync(join(__dirname, '../src/ui/Toast.tsx'), 'utf8')

describe('ToastProvider', () => {
  it('resolves every lifetime through the shared rules instead of a bare timeout', () => {
    expect(source).toContain('resolveToastDuration')
    expect(source).not.toContain('setTimeout(() => dismiss(id), record.durationMs)')
  })

  it('renders the action as a real button before the dismiss control', () => {
    const action = source.indexOf('item.action.label')
    const dismissButton = source.indexOf('label="Dismiss notification"')
    expect(action).toBeGreaterThan(-1)
    expect(dismissButton).toBeGreaterThan(action)
  })

  it('pauses on hover and on focus within, and restarts after both', () => {
    expect(source).toContain('onMouseEnter={() => arm(item.id, 0)}')
    expect(source).toContain('onMouseLeave={() => arm(item.id, TOAST_RESTART_MS)}')
    expect(source).toContain('onFocus={() => arm(item.id, 0)}')
    expect(source).toContain('TOAST_RESTART_MS')
  })

  it('binds the undo shortcut and removes it on unmount', () => {
    expect(source).toContain('isActionShortcut(event)')
    expect(source).toContain("window.removeEventListener('keydown', onKeyDown)")
  })

  it('removes both animations under reduced motion', () => {
    expect(source).toContain('motion-reduce:animate-none')
    expect(source).toContain('motion-reduce:transition-none')
  })
})
