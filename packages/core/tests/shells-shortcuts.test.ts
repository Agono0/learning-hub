/** Shortcuts that differ per shell (AMB-3602). */
import { describe, expect, it } from 'vitest'
import {
  forShell,
  mapIsConsistent,
  phoneHelp,
  remap,
  remapsSync,
  withAlternative,
  type Shortcut,
} from '../src/shells/shortcuts'

const map: Shortcut[] = [
  { action: 'pause', keys: 'space', shells: ['tab', 'desktop'], alternative: null },
  { action: 'note', keys: 'n', shells: ['tab', 'desktop'], alternative: null },
]

describe('AMB-3602 shortcuts', () => {
  it('shows a shell only the shortcuts it can receive', () => {
    expect(forShell(map, 'tab')).toHaveLength(2)
    expect(forShell(map, 'phone')).toHaveLength(0)
  })

  it('uses a documented alternative where the browser reserves a combination', () => {
    const entry = withAlternative('close', 'ctrl+w', 'ctrl+shift+w')
    expect(entry.alternative).toBe('ctrl+shift+w')
  })

  it('refuses a conflicting remap and names the conflict', () => {
    expect(remap(map, 'note', 'space')).toEqual({ ok: false, conflict: 'pause' })
    expect(remap(map, 'note', 'm').ok).toBe(true)
  })

  it('keeps remaps on the device', () => {
    expect(remapsSync()).toBe(false)
  })

  it('lists a menu path instead of a shortcut on the phone shell', () => {
    expect(phoneHelp('Pause')).toEqual({ kind: 'menu-path', text: 'Pause is in the session menu.' })
  })

  it('checks the map for entries no shell can receive', () => {
    expect(mapIsConsistent(map).ok).toBe(true)
    const broken = mapIsConsistent([{ action: 'ghost', keys: 'g', shells: [], alternative: null }])
    expect(broken.ok).toBe(false)
    expect(broken.problems[0]).toContain('ghost')
  })
})
