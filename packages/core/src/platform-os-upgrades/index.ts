/**
 * @file index.ts
 * @description OS upgrade survival rules (spec 25, PLAT-496..505, PLAT-850..857).
 *
 * Pure, no I/O. First launch after any OS upgrade runs a silent revalidation sweep
 * (PLAT-502 rule 1), failures surface as one consolidated notice (rule 3), and OS
 * downgrades are unsupported: the app neither blocks nor assists (PLAT-504 rule 1).
 */

/** What the post-upgrade sweep covers (PLAT-502 rule 1, PLAT-850 rule 1). */
export const SWEEP_AREAS = [
  'permissions',
  'storage-paths',
  'protocol-handlers',
  'background-capabilities',
  'integrations',
  'data-integrity',
] as const
export type SweepArea = (typeof SWEEP_AREAS)[number]

/** Sweep budget: under 2 seconds, never blocking first paint (PLAT-502 rule 4, proposal). */
export const SWEEP_BUDGET_MS = 2000

export function sweepBlocksFirstPaint(): false {
  return false
}

/** Failed sweep items produce one consolidated notice, never one dialog per item (PLAT-502 rule 3). */
export type SweepNotice = 'none' | 'one-consolidated'

export function sweepNotice(failedItems: number): SweepNotice {
  return failedItems > 0 ? 'one-consolidated' : 'none'
}

/** Sweep results carry platform and OS version, no personal data (PLAT-502 rule 2). */
export interface SweepResult {
  platform: string
  osVersion: string
  area: SweepArea
  ok: boolean
}

export function sweepResultContainsPersonalData(): false {
  return false
}

/** A removed protocol handler re-registers silently (PLAT-496 rule 2). */
export function protocolHandlerRecovery(): 'silent-reregister' {
  return 'silent-reregister'
}

/** Feature updates never touch the vault directory (PLAT-496 rule 3). */
export function osUpgradeTouchesVault(): false {
  return false
}

/** A lapsed permission re-prompts with education copy, never a bare system dialog (PLAT-497 rule 2). */
export function permissionResetAction(): 're-prompt-with-education' {
  return 're-prompt-with-education'
}

/** OS changes never alter the on-disk vault format (PLAT-503 rule 1). */
export function osUpgradeChangesVaultFormat(): false {
  return false
}

/** Write compatibility never exceeds what the oldest supported peer reads (PLAT-851 rule 2). */
export function writeCompatible(writerVersion: number, oldestSupportedReader: number): boolean {
  return writerVersion <= oldestSupportedReader
}

/** Data written by a newer version marks its minimum reader version (PLAT-852 rule 2). */
export interface DataVersionMark {
  minimumReaderVersion: number
}

/** OS downgrades are unsupported; the app neither blocks nor assists (PLAT-504 rule 1). */
export type DowngradePolicy = 'unsupported-neutral'

export function osDowngradePolicy(): DowngradePolicy {
  return 'unsupported-neutral'
}

/** The updater never auto-downgrades (PLAT-504 rule 3). */
export function updaterAutoDowngrades(): false {
  return false
}

/** Older app versions never open newer-format vaults unless the format is unchanged (PLAT-504 rule 2). */
export function rollbackOpenAllowed(vaultFormatVersion: number, appFormatVersion: number): boolean {
  return vaultFormatVersion <= appFormatVersion
}

/** Rollback with incompatible data offers export-first guidance (PLAT-852 rule 3). */
export function incompatibleRollbackGuidance(): 'export-first' {
  return 'export-first'
}

/** Beta findings triage weekly during beta seasons (PLAT-853 rule 1). */
export const BETA_TRIAGE_CADENCE = 'weekly'

/** Expected permission resets pre-announce where known (PLAT-855 rule 4). */
export function expectedResetPreAnnounces(): true {
  return true
}
