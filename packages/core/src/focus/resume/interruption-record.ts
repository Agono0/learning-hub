/**
 * What is recorded about an interruption (spec 08 file 29, AMB-2905). Count,
 * total and longest, with no type, no app and no contact anywhere.
 */

/** Rule 1: everything the session record keeps about interruptions. */
export interface InterruptionRecord {
  count: number
  totalAwaySeconds: number
  longestAwaySeconds: number
}

/** Rule 7: the record schema carries no interruption type field. */
export const RECORD_FIELDS = ['count', 'totalAwaySeconds', 'longestAwaySeconds'] as const

export function emptyRecord(): InterruptionRecord {
  return { count: 0, totalAwaySeconds: 0, longestAwaySeconds: 0 }
}

/** Rule 1: each interruption adds to the count and the totals. */
export function addInterruption(
  record: InterruptionRecord,
  awaySeconds: number,
): InterruptionRecord {
  const away = Math.max(0, Math.floor(awaySeconds))
  return {
    count: record.count + 1,
    totalAwaySeconds: record.totalAwaySeconds + away,
    longestAwaySeconds: Math.max(record.longestAwaySeconds, away),
  }
}

/** Rule 2: the type lives only in local diagnostics, for a day, and never syncs. */
export const DIAGNOSTIC_TYPE_RETENTION_HOURS = 24

export function typeIsSynced(): false {
  return false
}

/** Rule 3: no field can hold a call, a contact, an app name or a notification. */
export function forbiddenFieldPresent(fields: string[]): string[] {
  const forbidden = ['call', 'contact', 'appName', 'notification', 'type', 'source']
  return fields.filter((field) => forbidden.includes(field))
}

/** Rule 4: away time is time, never a score or a deduction. */
export function awayTimeFraming(): 'time' {
  return 'time'
}

/** Rule 6: interruption records go when the session record goes. */
export function deletedWithSession(): true {
  return true
}
