/** Spec 08 ambient focus, part 4: plugin loader (lib/plugins.ts) for pages 45, 48, 51, 53, 56. Type-level only. */
import { describe, expectTypeOf, it } from 'vitest'
import type { ensurePluginsLoaded } from '../src/lib/plugins'

describe('plugin loader (lib/plugins.ts)', () => {
  it('exposes ensurePluginsLoaded as a function (plugins.ts:1-29)', () => {
    expectTypeOf<typeof ensurePluginsLoaded>().toBeFunction()
  })
})

// Spec pages 45, 48, 51, 53, 56: every item is "[ ]" or unbuilt, so no runtime claim is made here.
describe('spec pages 45, 48, 51, 53, 56 (todo)', () => {
  describe("45-scene-discovery.md", () => {
    it.todo("AMB-4300 [ ] The scene list a user browses")
    it.todo("AMB-4301 [ ] Grouping scenes")
    it.todo("AMB-4302 [ ] Searching scenes by name")
    it.todo("AMB-4303 [ ] A scene that suits nothing in particular")
    it.todo("AMB-4304 [ ] Scenes suggested by the app")
  })

  describe("48-pack-checking.md", () => {
    it.todo("AMB-4600 [ ] Running the checks locally")
    it.todo("AMB-4601 [ ] Trying a pack before publishing")
    it.todo("AMB-4602 [ ] Checking how a pack sounds on other devices")
    it.todo("AMB-4603 [ ] A pack that fails the local check")
    it.todo("AMB-4604 [ ] What the local check does not prove")
  })

  describe("51-scene-count-limits.md", () => {
    it.todo("AMB-4900 [ ] A cap on installed scenes and packs")
    it.todo("AMB-4901 [ ] What happens at the cap")
    it.todo("AMB-4902 [ ] Scenes a user cannot remove")
    it.todo("AMB-4903 [ ] Counting scenes across devices")
    it.todo("AMB-4904 [ ] A cap and the marketplace")
    it.todo("AMB-4905 [ ] What the caps do not promise")
  })

  describe("53-damaged-pack-files.md", () => {
    it.todo("AMB-5100 [ ] A scene whose audio file is missing")
    it.todo("AMB-5101 [ ] A file that is present but wrong")
    it.todo("AMB-5102 [ ] A pack that fails to load at all")
    it.todo("AMB-5103 [ ] Telling the user what happened")
    it.todo("AMB-5104 [ ] A damaged pack and the user's data")
    it.todo("AMB-5105 [ ] What this handling does not promise")
  })

  describe("56-reinstall.md", () => {
    it.todo("AMB-5400 [ ] What survives a reinstall")
    it.todo("AMB-5401 [ ] Reinstalling and the first session")
    it.todo("AMB-5402 [ ] Removing the app with a session running")
    it.todo("AMB-5403 [ ] Installing on a new device")
    it.todo("AMB-5404 [ ] What a reinstall does not promise")
  })
})

