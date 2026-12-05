/** Spec 08 ambient focus, part 4: speech helpers (lib/speech.ts) for pages 50 and 101. Type-level only. */
import { describe, expectTypeOf, it } from 'vitest'
import type { isSpeechAvailable, speak, stopSpeaking } from '../src/lib/speech'

describe('speech helpers (lib/speech.ts)', () => {
  it('types the helpers as they are exported (speech.ts exports)', () => {
    expectTypeOf<typeof isSpeechAvailable>().toBeFunction()
    expectTypeOf<typeof speak>().parameters.toEqualTypeOf<[text: string, lang?: string]>()
    expectTypeOf<typeof stopSpeaking>().toBeFunction()
  })
})

// Spec pages 50 and 101: "[ ]" items with no spoken-output test. Not proven.
describe('spec pages 50 and 101 (todo)', () => {
  describe("50-scene-list-accessibility.md", () => {
    it.todo("AMB-4800 [ ] The scene list with a screen reader")
    it.todo("AMB-4801 [ ] Moving through the list with a keyboard")
    it.todo("AMB-4802 [ ] Choosing a scene without seeing it")
    it.todo("AMB-4803 [ ] Starting a session from the list")
    it.todo("AMB-4804 [ ] Text size and contrast in the scene list")
    it.todo("AMB-4805 [ ] What this list does not claim")
  })

  describe("101-the-first-run.md", () => {
    it.todo("AMB-10000 [ ] The first screen of the app")
    it.todo("AMB-10001 [ ] A first session that ends")
    it.todo("AMB-10002 [ ] A device with no sound")
    it.todo("AMB-10003 [ ] The app opened on a phone for the first time")
    it.todo("AMB-10004 [ ] What the first run does not promise")
  })
})

