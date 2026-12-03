import { describe, expect, it } from 'vitest'
import {
  ROOM_END_NOTICE_KEY,
  roomChip,
  roomExitPlan,
  roomLockModel,
} from '../src/focus-lock/room-lock'

describe('focus lock in a room (AMB-1304)', () => {
  it('never lets the host lock change a guest and never notifies the host', () => {
    const guest = roomLockModel({
      host: false,
      selfLocked: true,
      hostLocked: true,
      roomEnded: false,
    })
    expect(guest.ownLockAllowed).toBe(true)
    expect(guest.notifyHost).toBe(false)
    expect(guest.roomKeepsWorking).toBe(true)
    expect(guest.roomEndNoticeKey).toBeNull()
  })

  it('lets a guest lock their own screen at any time', () => {
    expect(
      roomLockModel({ host: false, selfLocked: false, hostLocked: false, roomEnded: false })
        .ownLockAllowed,
    ).toBe(true)
  })

  it('ends membership before the lock and keeps the session if the user chose to', () => {
    const plan = roomExitPlan('end-and-keep')
    expect(plan.steps).toEqual(['leave-room', 'exit-lock'])
    expect(plan.sessionKept).toBe(true)
    expect(roomExitPlan('end').sessionKept).toBe(false)
    expect(plan.audioTransferAvailable).toBe(false)
  })

  it('tells a locked guest the room ended and leaves their own session running', () => {
    const ended = roomLockModel({
      host: false,
      selfLocked: true,
      hostLocked: false,
      roomEnded: true,
    })
    expect(ended.roomEndNoticeKey).toBe(ROOM_END_NOTICE_KEY)
    expect(ended.guestSessionContinues).toBe(true)
    const host = roomLockModel({ host: true, selfLocked: true, hostLocked: true, roomEnded: true })
    expect(host.roomEndNoticeKey).toBe(ROOM_END_NOTICE_KEY)
    expect(host.guestSessionContinues).toBe(false)
  })

  it('shows the room chip only inside a room', () => {
    expect(roomChip(true)).toEqual({ show: true, key: 'ambient.room.chip' })
    expect(roomChip(false).show).toBe(false)
  })
})
