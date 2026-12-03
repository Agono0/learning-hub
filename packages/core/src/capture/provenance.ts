/**
 * Where a capture came from (spec 17.06, CAP-005).
 *
 * Provenance is written at creation and read only afterwards. A shared item records the app name or
 * "unknown app"; a mail item records the sender address and never the raw headers. It is shown in
 * the item properties, not in the body, and an export carries it in the metadata block.
 */

export interface Provenance {
  surface: string
  sourceApp: string
  senderAddress: string | null
  capturedAt: number
}

/** Fields are read only after creation (rule 1). */
export function provenanceWritableAt(afterCreation: boolean): boolean {
  return !afterCreation
}

/** The app name, or the words for an app the platform did not name (rule 2). */
export function sourceApp(name: string | null): { sourceApp: string; known: boolean } {
  const value = name === null ? '' : name.trim()
  if (value.length === 0) return { sourceApp: 'capture.provenance.unknownApp', known: false }
  return { sourceApp: value, known: true }
}

/** A mail item keeps the sender address and no headers (rule 3). */
export function mailProvenance(
  sender: string,
  headers: Record<string, string>,
): {
  senderAddress: string
  rawHeaders: null
  headerCount: number
} {
  return { senderAddress: sender, rawHeaders: null, headerCount: Object.keys(headers).length }
}

/** Provenance is shown in properties, never appended to the body (rule 4). */
export function shownIn(
  body: string,
  provenance: Provenance,
): { body: string; properties: Provenance } {
  return { body, properties: provenance }
}

/** An export carries provenance in its metadata block (rule 5). */
export function exportMetadata(provenance: Provenance): { metadata: Record<string, string> } {
  return {
    metadata: {
      surface: provenance.surface,
      source_app: provenance.sourceApp,
      sender: provenance.senderAddress ?? '',
      captured_at: String(provenance.capturedAt),
    },
  }
}
