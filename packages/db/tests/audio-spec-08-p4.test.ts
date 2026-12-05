/** Spec 08 ambient focus, part 4: audio repository (repos/audio.ts) for page 389. Type-level only. */
import { describe, expectTypeOf, it } from 'vitest'
import type * as AudioRepo from '../src/repos/audio'

describe('audio repository module (repos/audio.ts)', () => {
  it('loads as a module object', () => {
    expectTypeOf<typeof AudioRepo>().toBeObject()
  })
})

// Spec page 389: the clamp to 1..200 (repos/audio.ts:93) is read but not run through a database here.
describe('spec page 389 (todo)', () => {
  describe("389-the-hands-free-card-queue-and-its-session-log.md", () => {
    it.todo("AMB-38900 [ ] A queue shorter than the number asked for")
    it.todo("AMB-38901 [x] A limit that is clamped to the range 1 to 200")
    it.todo("AMB-38902 [ ] A cloze blank that a voice would read as underscore")
    it.todo("AMB-38903 [ ] A session logged with odd numbers")
    it.todo("AMB-38904 [ ] Limits of the hands-free queue and log")
  })
})

