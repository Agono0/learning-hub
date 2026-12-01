/**
 * Learning HUB: group key epochs, as a model only (ENC-065). The note is a
 * design record, so this holds membership and epoch transitions and no
 * cryptography. A new member gets the current epoch key only. A member who
 * leaves triggers a new epoch. A device that missed more than one epoch must
 * fetch the current one.
 */

export interface Epoch {
  id: number
  members: readonly string[]
}

export interface GroupKeys {
  current: Epoch
  /** Epoch ids a member holds a key for. */
  held: Readonly<Record<string, readonly number[]>>
}

export function createGroup(members: readonly string[]): GroupKeys {
  const sorted = [...new Set(members)].sort()
  return {
    current: { id: 1, members: sorted },
    held: Object.fromEntries(sorted.map((m) => [m, [1]])),
  }
}

/** A joiner receives the current epoch key only, so earlier content stays unreadable to them. */
export function addMember(g: GroupKeys, member: string): GroupKeys {
  if (g.current.members.includes(member)) return g
  const id = g.current.id
  return {
    current: { id, members: [...g.current.members, member].sort() },
    held: { ...g.held, [member]: [id] },
  }
}

/** A leaver triggers a new epoch, wrapped for the remaining members only. */
export function removeMember(g: GroupKeys, member: string): GroupKeys {
  if (!g.current.members.includes(member)) return g
  const next: Epoch = {
    id: g.current.id + 1,
    members: g.current.members.filter((m) => m !== member),
  }
  const held: Record<string, readonly number[]> = {}
  for (const m of next.members) held[m] = [...(g.held[m] ?? []), next.id]
  return { current: next, held }
}

export type CatchUp =
  { action: 'none' } | { action: 'fetch-current-epoch'; from: number; to: number }

/** A device that is behind by more than one epoch fetches the current epoch, never a stored message key. */
export function catchUp(deviceEpoch: number, g: GroupKeys): CatchUp {
  if (deviceEpoch >= g.current.id) return { action: 'none' }
  return { action: 'fetch-current-epoch', from: deviceEpoch, to: g.current.id }
}

/** May this member read content written in the given epoch? */
export function canRead(g: GroupKeys, member: string, epoch: number): boolean {
  return (g.held[member] ?? []).includes(epoch)
}
