/** Spec 08 ambient focus, part 4: focus-extras repository (repos/focus-extras.ts) for pages 183 and 186. Type-level only. */
import { describe, expectTypeOf, it } from 'vitest'
import type * as FocusExtras from '../src/repos/focus-extras'

describe('focus-extras repository module (repos/focus-extras.ts)', () => {
  it('loads as a module object', () => {
    expectTypeOf<typeof FocusExtras>().toBeObject()
  })
})

// Spec pages 183 and 186: wrong-clock and mistaken-session rules are "[ ]" and not run here.
describe('spec pages 183 and 186 (todo, focus-extras is cited)', () => {
  describe("183-a-device-whose-clock-is-wrong.md", () => {
    it.todo("AMB-18300 [ ] A device whose clock is wrong")
    it.todo("AMB-18301 [ ] A session's record on a wrong clock")
    it.todo("AMB-18302 [ ] A session that crosses a clock change for daylight")
    it.todo("AMB-18303 [ ] A time left shown on a wrong clock")
    it.todo("AMB-18304 [ ] What a wrong clock never does")
  })

  describe("186-a-session-started-by-mistake.md", () => {
    it.todo("AMB-18600 [ ] A session started by mistake")
    it.todo("AMB-18601 [ ] A session started by mistake in a study room")
    it.todo("AMB-18602 [ ] A session started twice by mistake")
    it.todo("AMB-18603 [ ] A session the user starts and leaves at once")
    it.todo("AMB-18604 [ ] What a mistaken session never does")
  })
})

