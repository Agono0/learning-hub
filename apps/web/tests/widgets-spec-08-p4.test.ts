/** Spec 08 ambient focus, part 4: dashboard widgets (components/dashboard/widgets.tsx) for pages 121, 135, 140, 144, 145, 147. Type-level only. */
import { describe, expectTypeOf, it } from 'vitest'
import type * as Widgets from '../src/components/dashboard/widgets'

describe('dashboard widgets module (components/dashboard/widgets.tsx)', () => {
  it('loads as a module object', () => {
    expectTypeOf<typeof Widgets>().toBeObject()
  })
})

// Spec pages 121, 135, 140, 144, 145, 147: widget and record items, none run here.
describe('spec pages 121, 135, 140, 144, 145, 147 (todo)', () => {
  describe("121-a-session-started-from-a-widget.md", () => {
    it.todo("AMB-12100 [ ] Starting a session from a widget")
    it.todo("AMB-12101 [ ] A widget while a session runs")
    it.todo("AMB-12102 [ ] A widget on a device with no scene chosen")
    it.todo("AMB-12103 [ ] A widget that starts a session with no sound")
    it.todo("AMB-12104 [ ] What a widget never does")
  })

  describe("135-a-session-started-from-a-planned-time.md", () => {
    it.todo("AMB-13500 [ ] A session the user plans for later today")
    it.todo("AMB-13501 [ ] A planned time that passes without a start")
    it.todo("AMB-13502 [ ] A session started from the widget at a planned time")
    it.todo("AMB-13503 [ ] A plan the user changes")
    it.todo("AMB-13504 [ ] What a planned session never does")
  })

  describe("140-how-a-session-s-length-is-written.md", () => {
    it.todo("AMB-14000 [ ] A length written as minutes")
    it.todo("AMB-14001 [ ] A length of an hour or more")
    it.todo("AMB-14002 [ ] A length in the record's own list")
    it.todo("AMB-14003 [ ] A length the user sets by a control")
    it.todo("AMB-14004 [ ] What a written length never does")
  })

  describe("144-the-minutes-one-scene-has-played.md", () => {
    it.todo("AMB-14400 [ ] The minutes a scene has played")
    it.todo("AMB-14401 [ ] A scene's minutes across two devices")
    it.todo("AMB-14402 [ ] A scene's minutes in the record's own view")
    it.todo("AMB-14403 [ ] A scene's minutes and a scene that was renamed")
    it.todo("AMB-14404 [ ] What a scene's minutes never do")
  })

  describe("145-the-record-when-the-device-has-no-room.md", () => {
    it.todo("AMB-14500 [ ] A session that cannot be written")
    it.todo("AMB-14501 [ ] The record when the device is full")
    it.todo("AMB-14502 [ ] A record taken out when the device is full")
    it.todo("AMB-14503 [ ] A session written after room comes back")
    it.todo("AMB-14504 [ ] What a full device never changes")
  })

  describe("147-the-record-on-a-wide-screen.md", () => {
    it.todo("AMB-14700 [ ] The record on a wide screen")
    it.todo("AMB-14701 [ ] The record and a session running beside it")
    it.todo("AMB-14702 [ ] The record with the app in a narrow window")
    it.todo("AMB-14703 [ ] The record on a very large screen")
    it.todo("AMB-14704 [ ] What a wide screen never changes")
  })
})

