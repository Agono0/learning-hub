/**
 * Two devices, one setting, two values (BIN-006).
 *
 * When the same toggle is changed on two devices before either has heard from the other, the later
 * write wins and the losing device is told, so the reader is not left with a switch that looks right
 * and a value that is not.
 *
 * What it does not do: it does not talk to a server. It resolves a list of writes.
 */

/** One write, with the device that made it and when. */
export interface SettingWrite {
  device: string
  key: string
  value: string
  /** Milliseconds since the epoch, from the server when it has one. */
  at: number
}

/** The outcome of merging writes for one key. */
export interface MergeResult {
  key: string
  winner: SettingWrite
  /** Writes that lost, in time order, so each losing device can be corrected. */
  losers: SettingWrite[]
  /** True when the devices disagreed, which is what the interface reports. */
  conflicted: boolean
}

/**
 * Resolve the writes for one key (rules 1 to 3).
 *
 * The last write in time wins. Ties go to the device name, so two devices with the same timestamp
 * still converge instead of each keeping its own value.
 */
export function mergeWrites(writes: readonly SettingWrite[]): MergeResult | null {
  if (writes.length === 0) return null
  const sorted = [...writes].sort((a, b) =>
    a.at === b.at ? a.device.localeCompare(b.device) : a.at - b.at,
  )
  const winner = sorted[sorted.length - 1]!
  const losers = sorted.slice(0, -1).filter((w) => w.value !== winner.value)
  return { key: winner.key, winner, losers, conflicted: losers.length > 0 }
}

/** The label a settings row shows for where its value came from (rule 1). */
export function syncLabel(opts: { synced: boolean; overriddenLocally: boolean }): { key: string } {
  if (opts.overriddenLocally) return { key: 'a16.state.syncLocalOnly' }
  if (opts.synced) return { key: 'a16.state.syncSynced' }
  return { key: 'a16.state.syncPending' }
}
