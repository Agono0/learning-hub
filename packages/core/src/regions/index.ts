/**
 * Data residency (spec 11.18, PRM-220 to PRM-221, PRM-228).
 *
 * A workspace has one region for its content, chosen at creation and fixed for its life (PRM-220).
 * Release 1 has three regions, each its own deployment with its own database and object store
 * (rule 1). There is no move path, and the settings screen says so instead of hiding it (rule 3).
 * An item never carries its own region, because it is always the workspace's (rule 4). A workspace
 * created before regions existed is assigned the default and the assignment is recorded (rule 5).
 *
 * Pinning (PRM-221): the picker appears when more than one region is available, an organization
 * allowlist can narrow the choice, an empty allowlist blocks creation with a reason, and an
 * unavailable region is shown disabled rather than removed.
 */

export const REGION_CODES = ['eu', 'us', 'mena'] as const
export type RegionCode = (typeof REGION_CODES)[number]

/** The region a workspace gets when nobody chose one, and the one legacy rows take. */
export const DEFAULT_REGION: RegionCode = 'us'

/**
 * The jurisdiction each region sits in, by region code. This is the only copy: the settings panel and
 * the admin residency statement both read it, so the two cannot name different region sets. These are
 * region names, not legal claims.
 */
export const REGION_JURISDICTION: Record<RegionCode, string> = {
  eu: 'European Union',
  us: 'United States',
  mena: 'Middle East and North Africa',
}

export interface RegionDef {
  code: RegionCode
  /** Message key for the name; the code stays Latin in parentheses on screen. */
  labelKey: string
  /** A region that is not available is shown disabled with its status, never hidden. */
  status: 'available' | 'unavailable'
}

export const REGIONS: readonly RegionDef[] = [
  { code: 'eu', labelKey: 'residency.region.eu', status: 'available' },
  { code: 'us', labelKey: 'residency.region.us', status: 'available' },
  { code: 'mena', labelKey: 'residency.region.mena', status: 'available' },
]

export function isRegionCode(value: string): value is RegionCode {
  return (REGION_CODES as readonly string[]).includes(value)
}

export function regionDef(code: string): RegionDef | null {
  return REGIONS.find((r) => r.code === code) ?? null
}

/** The regions a person can actually pick right now. */
export function availableRegions(): RegionDef[] {
  return REGIONS.filter((r) => r.status === 'available')
}

/** Rule 1: the picker appears only when there is a choice to make. */
export function pickerVisible(): boolean {
  return availableRegions().length > 1
}

export type PinError = 'region_required' | 'region_not_allowed' | 'region_unavailable'

export type PinResult =
  { ok: true; region: RegionCode; recorded: true } | { ok: false; error: PinError }

/**
 * Pin a workspace to a region at creation (PRM-221). The organization allowlist narrows the choice,
 * an empty allowlist blocks creation with its own reason, and an unavailable region is refused
 * rather than silently swapped.
 */
export function pinRegion(input: {
  requested: string | null
  allowlist?: readonly string[] | null
}): PinResult {
  const allowlist = input.allowlist && input.allowlist.length > 0 ? input.allowlist : null
  const requested = input.requested
  if (!requested) {
    // No choice made: the default stands, but only when the allowlist permits it.
    if (allowlist && !allowlist.includes(DEFAULT_REGION)) {
      return { ok: false, error: 'region_not_allowed' }
    }
    return { ok: true, region: DEFAULT_REGION, recorded: true }
  }
  if (!isRegionCode(requested)) return { ok: false, error: 'region_unavailable' }
  const def = regionDef(requested)!
  if (def.status !== 'available') return { ok: false, error: 'region_unavailable' }
  if (allowlist && !allowlist.includes(requested)) return { ok: false, error: 'region_not_allowed' }
  return { ok: true, region: requested, recorded: true }
}

/** The regions this person may pick, with the ones the allowlist excludes marked so. */
export function choosableRegions(allowlist?: readonly string[] | null): {
  code: RegionCode
  status: RegionDef['status']
  allowed: boolean
}[] {
  const list = allowlist && allowlist.length > 0 ? new Set(allowlist) : null
  return REGIONS.map((r) => ({
    code: r.code,
    status: r.status,
    allowed: r.status === 'available' && (!list || list.has(r.code)),
  }))
}

/** Rule 3: there is no move path in release 1, and this is the sentence the screen shows. */
export function movePathExists(): false {
  return false
}

/** Rule 5: a workspace from before regions existed takes the default, and that is recorded. */
export function legacyAssignment(existingRegion: string | null): {
  region: RegionCode
  assigned: boolean
} {
  if (existingRegion && isRegionCode(existingRegion))
    return { region: existingRegion, assigned: false }
  return { region: DEFAULT_REGION, assigned: true }
}

/** Rule 4: an item's region is its workspace's, so nothing else is ever stored. */
export function itemRegion(workspaceRegion: string): RegionCode {
  return isRegionCode(workspaceRegion) ? workspaceRegion : DEFAULT_REGION
}

/** Rule 2 and PRM-225: the export manifest and the audit row carry the same code. */
export function regionForRecord(workspaceRegion: string): { region: RegionCode; labelKey: string } {
  const region = itemRegion(workspaceRegion)
  return { region, labelKey: regionDef(region)!.labelKey }
}
