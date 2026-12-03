/**
 * @file telemetry.ts
 * @description Print telemetry limits (spec 25, PLAT-905). Telemetry records job success and page
 * counts only, never content; printer names never leave the device.
 *
 * Pure, no I/O. The diagnostics layer hands candidate fields here before anything is recorded.
 */

/** The only fields a print telemetry record may contain (PLAT-905 rule 1). */
export interface PrintTelemetry {
  success: boolean
  pageCount: number
  platform: string
}

/**
 * Build a telemetry record from a finished job. Content, titles, file names and printer names are
 * dropped here by construction (PLAT-905 rules 1 and 4); retention and opt-out follow the LSYN
 * rules the diagnostics layer applies separately (rules 2 and 3).
 */
export function printTelemetryRecord(job: {
  success: boolean
  pageCount: number
  platform: string
}): PrintTelemetry {
  return {
    success: job.success === true,
    pageCount: Number.isInteger(job.pageCount) && job.pageCount >= 0 ? job.pageCount : 0,
    platform: job.platform,
  }
}

/** Fields that must never appear in a print telemetry payload (PLAT-905 rules 1 and 4). */
export const PRINT_TELEMETRY_FORBIDDEN_FIELDS = [
  'content',
  'title',
  'fileName',
  'printerName',
  'author',
  'deviceId',
] as const

export function isForbiddenTelemetryField(field: string): boolean {
  return (PRINT_TELEMETRY_FORBIDDEN_FIELDS as readonly string[]).includes(field)
}
