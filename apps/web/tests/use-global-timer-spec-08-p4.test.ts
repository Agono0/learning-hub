/** Spec 08 ambient focus, part 4: global timer (lib/use-global-timer.tsx) and pages that cite it. Type-level only. */
import { describe, expectTypeOf, it } from 'vitest'
import type * as GlobalTimer from '../src/lib/use-global-timer'

describe('global timer module (lib/use-global-timer.tsx)', () => {
  it('loads as a module object', () => {
    expectTypeOf<typeof GlobalTimer>().toBeObject()
  })
})

// Spec pages citing the global timer: the "[ ]" items need a clock, a screen wake lock and a second device; none is run here.
describe('spec pages citing the global timer (todo)', () => {
  describe("115-the-session-with-the-screen-off.md", () => {
    it.todo("AMB-11500 [ ] A session that keeps counting with the screen off")
    it.todo("AMB-11501 [ ] A session ended while the phone slept")
    it.todo("AMB-11502 [ ] A break with the screen off")
    it.todo("AMB-11503 [ ] A page that wakes after a long time")
    it.todo("AMB-11504 [ ] What a sleeping device never changes")
  })

  describe("117-a-timer-that-drifts.md", () => {
    it.todo("AMB-11700 [ ] A session's time taken from the clock")
    it.todo("AMB-11701 [ ] A record whose length does not match its times")
    it.todo("AMB-11702 [ ] A clock that jumps forward")
    it.todo("AMB-11703 [ ] A clock that jumps back")
    it.todo("AMB-11704 [ ] What the app never does about drift")
  })

  describe("177-changing-the-length-while-a-session-runs.md", () => {
    it.todo("AMB-17700 [ ] Changing the length while a session runs")
    it.todo("AMB-17701 [ ] A length changed on a second device")
    it.todo("AMB-17702 [ ] A length changed just before the end")
    it.todo("AMB-17703 [ ] A length the user sets for every session")
    it.todo("AMB-17704 [ ] What a length change never does")
  })

  describe("183-a-device-whose-clock-is-wrong.md", () => {
    it.todo("AMB-18300 [ ] A device whose clock is wrong")
    it.todo("AMB-18301 [ ] A session's record on a wrong clock")
    it.todo("AMB-18302 [ ] A session that crosses a clock change for daylight")
    it.todo("AMB-18303 [ ] A time left shown on a wrong clock")
    it.todo("AMB-18304 [ ] What a wrong clock never does")
  })

  describe("185-a-session-with-no-network.md", () => {
    it.todo("AMB-18500 [ ] A session with no network")
    it.todo("AMB-18501 [ ] Two sessions run offline on two devices")
    it.todo("AMB-18502 [ ] A scene the user has not downloaded and no network")
    it.todo("AMB-18503 [ ] A session that ends while offline")
    it.todo("AMB-18504 [ ] What a missing network never does")
  })

  describe("186-a-session-started-by-mistake.md", () => {
    it.todo("AMB-18600 [ ] A session started by mistake")
    it.todo("AMB-18601 [ ] A session started by mistake in a study room")
    it.todo("AMB-18602 [ ] A session started twice by mistake")
    it.todo("AMB-18603 [ ] A session the user starts and leaves at once")
    it.todo("AMB-18604 [ ] What a mistaken session never does")
  })

  describe("190-a-session-where-the-screen-dims.md", () => {
    it.todo("AMB-19000 [ ] A session where the screen dims")
    it.todo("AMB-19001 [ ] A session whose screen stays on")
    it.todo("AMB-19002 [ ] A session where the user turns the screen off by hand")
    it.todo("AMB-19003 [ ] A dimmed screen in a study room")
    it.todo("AMB-19004 [ ] What a dimmed screen never does")
  })

  describe("410-the-global-timer-provider-and-the-completion-it-can-send-twice.md", () => {
    it.todo("AMB-41000 [x] Two listeners that both settle one finished block")
    it.todo("AMB-41001 [x] A completed block that always reports its planned minutes and no leaks")
    it.todo("AMB-41002 [x] Cancelling a break that closes the finished block as not completed")
    it.todo("AMB-41003 [x] Notification prefs that are read once and a cap that never counts")
    it.todo("AMB-41004 [x] A restore that a development double mount can wipe")
  })
})

