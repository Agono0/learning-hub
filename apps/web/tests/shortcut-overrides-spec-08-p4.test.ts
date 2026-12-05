// @vitest-environment node
/** Spec 08 ambient focus, part 4: shortcut overrides (lib/shortcut-overrides.ts) for pages 108 and 133. */
import { describe, expect, it } from 'vitest'
import { clearShortcutOverride, loadShortcutOverrides, saveShortcutOverrides } from '../src/lib/shortcut-overrides'

describe('shortcut overrides off the browser (lib/shortcut-overrides.ts)', () => {
  it('loads no overrides when there is no window (shortcut-overrides.ts:13)', () => {
    expect(loadShortcutOverrides()).toEqual({})
  })

  it('saves nothing and does not throw when there is no window (shortcut-overrides.ts:26)', () => {
    expect(() => saveShortcutOverrides({})).not.toThrow()
  })

  it('clears to an empty set when there is no window (shortcut-overrides.ts:36-41)', () => {
    expect(clearShortcutOverride('anything')).toEqual({})
  })
})

// Spec pages 108 and 133: rules not built or not run in a browser.
describe('spec pages 108 and 133 (todo)', () => {
  describe("108-the-app-opened-from-a-shortcut.md", () => {
    it.todo("AMB-10700 [ ] A shortcut that starts a session")
    it.todo("AMB-10701 [ ] A keyboard shortcut for a session")
    it.todo("AMB-10702 [ ] A shortcut that arrives with a length")
    it.todo("AMB-10703 [ ] A shortcut pressed by mistake")
    it.todo("AMB-10704 [ ] What a shortcut does not promise")
  })

  describe("133-the-scene-list-s-order.md", () => {
    it.todo("AMB-13300 [ ] The order scenes are listed in")
    it.todo("AMB-13301 [ ] A chosen scene marked in the list")
    it.todo("AMB-13302 [ ] The list's first row")
    it.todo("AMB-13303 [ ] The order with the keyboard")
    it.todo("AMB-13304 [ ] What the order never does")
  })
})

