/** Spec 08 ambient focus, part 4: focus-lock repository (repos/focus-lock.ts) for pages 390 and 396. Type-level only. */
import { describe, expectTypeOf, it } from 'vitest'
import type * as FocusLockRepo from '../src/repos/focus-lock'

describe('focus-lock repository module (repos/focus-lock.ts)', () => {
  it('loads as a module object', () => {
    expectTypeOf<typeof FocusLockRepo>().toBeObject()
  })
})

// Spec pages 390 and 396: close-on-expiry and standard-session rules, not run here.
describe('spec pages 390 and 396 (todo)', () => {
  describe("390-a-max-focus-lock-that-ran-out-while-the-app-was-closed.md", () => {
    it.todo("AMB-39000 [x] A lock that ran out with nobody watching")
    it.todo("AMB-39001 [ ] Actual minutes set to the planned minutes")
    it.todo("AMB-39002 [x] An open session is not completed and not ended")
    it.todo("AMB-39003 [ ] A session with no readable end time")
    it.todo("AMB-39004 [ ] Limits of the lock close")
  })

  describe("396-the-standard-session-start-finish-and-abandon.md", () => {
    it.todo("AMB-39600 [ ] A finish call that can end a max focus lock")
    it.todo("AMB-39601 [x] Reward for a session that lasted no time")
    it.todo("AMB-39602 [x] More than one session open at once")
    it.todo("AMB-39603 [x] What the minutes and the friction counts mean")
    it.todo("AMB-39604 [x] Limits of the standard session")
  })
})

