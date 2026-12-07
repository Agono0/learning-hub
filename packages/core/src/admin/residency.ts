/**
 * Data residency (DRS-001 and DRS-002, spec 15.25).
 *
 * Where a workspace's data actually lives, stated in words an owner can act on,
 * with the exceptions named on the same screen.
 *
 * The rules this module holds:
 *
 * - The region is chosen at creation from the regions the deployment runs, never an
 *   aspirational map (DRS-001 rule 1), and the settings row states it with its
 *   jurisdiction, the date it was pinned and what the pin covers (rule 2).
 * - The region is a fact the API returns, so an owner's own tooling can check it
 *   (rule 3), and a workspace from before regions shows its measured region labelled
 *   as assigned with the date (rule 4).
 * - The statement never overclaims: what stays in the region and the named
 *   exceptions sit together (rule 5), because a half-stated residency is worse than
 *   none.
 */

import { REGION_CODES, REGION_JURISDICTION, type RegionCode } from '../regions/index'

/**
 * The region set and its jurisdictions come from `regions/index.ts`, the module the API and the
 * picker read. This file used to keep a second set (eu-central, us-east, uk-south) that no live
 * workspace carries.
 */
export const LIVE_REGIONS = REGION_CODES
export type Region = RegionCode
export { REGION_JURISDICTION }

/** DRS-002 rule 1: what the pin covers. */
export const RESIDENCY_COVERED = [
  'database rows',
  'uploaded files and images',
  'backups and snapshots',
  'exports while they wait for download',
] as const

/**
 * The stable ids behind the prose, so a screen can say the same thing in its own language instead
 * of printing these English words into an Arabic page. One id per entry, same order.
 */
export const RESIDENCY_COVERED_IDS = ['rows', 'files', 'backups', 'exports'] as const
export type ResidencyCoveredId = (typeof RESIDENCY_COVERED_IDS)[number]

/** DRS-002 rules 2 and 3: the exceptions, each with its reason. */
export const RESIDENCY_EXCEPTIONS = [
  {
    id: 'email',
    what: 'email delivery',
    why: 'mail transits our mail provider, which answers to its own region',
  },
  {
    id: 'payments',
    what: 'payment details',
    why: 'card data lives with the payment provider and never with us',
  },
  {
    id: 'integrations',
    what: 'connected integrations',
    why: 'a third-party integration the owner connected answers to its own region',
  },
  {
    id: 'metrics',
    what: 'operational metrics',
    why: 'aggregated telemetry contains no workspace content',
  },
] as const

export interface ResidencyRecord {
  region: Region
  chosen: boolean
  pinnedOn: string
}

export type RegionChoice = { ok: true; record: ResidencyRecord } | { ok: false; reason: string }

/** DRS-001 rule 1: only a region the deployment actually runs may be chosen. */
export function chooseRegion(input: { region: string; chosenOn: string }): RegionChoice {
  if (!LIVE_REGIONS.includes(input.region as Region)) {
    return {
      ok: false,
      reason: `This deployment runs in ${LIVE_REGIONS.join(', ')}. A region we do not run in would be a promise we cannot keep.`,
    }
  }
  return {
    ok: true,
    record: { region: input.region as Region, chosen: true, pinnedOn: input.chosenOn },
  }
}

/** DRS-001 rule 4: a pre-regions workspace shows the measured region, labelled as assigned. */
export function assignedRegion(input: { measured: Region; assignedOn: string }): ResidencyRecord {
  return { region: input.measured, chosen: false, pinnedOn: input.assignedOn }
}

/** DRS-001 rules 2, 3 and 5: the settings row and the API field, from one record. */
export function residencyRow(record: ResidencyRecord): {
  region: Region
  apiValue: Region
  line: string
  covered: readonly string[]
  exceptions: readonly { id: string; what: string; why: string }[]
} {
  const jurisdiction = REGION_JURISDICTION[record.region]
  const line = record.chosen
    ? `This workspace is pinned to ${record.region} (${jurisdiction}) since ${record.pinnedOn}.`
    : `This workspace was assigned to ${record.region} (${jurisdiction}) on ${record.pinnedOn}, before regions were chosen at creation.`
  return {
    region: record.region,
    apiValue: record.region,
    line,
    covered: RESIDENCY_COVERED,
    exceptions: RESIDENCY_EXCEPTIONS,
  }
}

/** DRS-002 rule 4: access from outside the region is an access event, not a residency claim. */
export function supportAccessEvent(input: {
  operatorId: string
  operatorRegion: string
  workspaceRegion: Region
  at: string
}): { logged: true; outsideRegion: boolean; note: string } {
  return {
    logged: true,
    outsideRegion: input.operatorRegion !== input.workspaceRegion,
    note: 'Residency is about where data is stored. Access is recorded as its own event, with the operator location.',
  }
}
