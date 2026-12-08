'use client'

/**
 * /rooms/:code - one live study room (spec SOC-1301 to SOC-1304, SOC-1306).
 *
 * The room screen has been in the tree since #3138 with nothing mounting it: its own docstring
 * names this address, `RoomScreen` reads `room.timer` and renders it through `SharedTimerChip` with
 * a measured offset, sends the host's start, pause and resume as `HostAction` frames, and writes the
 * room membership that the focus screen reads to name the room and to put its id on the session's
 * own record. All of that had no client, because the only room a person could reach was `/online`,
 * which carries its own socket.
 *
 * The code in the address is the whole credential, the same way a share token is: the room object
 * decides who is seated, and `RoomScreen` puts nobody in a room the server refused them.
 */
import { useParams } from 'next/navigation'
import { RoomScreen } from '@/components/rooms/RoomScreen'
// The lanes this route renders, in this route's own graph, so the words are there at first paint.
import '../rooms-lane-catalogs'

export default function RoomPage() {
  const params = useParams<{ code?: string | string[] }>()
  const raw = params?.code
  const code = Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? '')
  return <RoomScreen code={code} />
}
