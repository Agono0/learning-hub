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

/** The three stored fields, as the capture row keeps them. `sourceApp` null reads as the unknown app. */
export interface StoredProvenance {
  surface: string
  sourceApp: string | null
  senderAddress: string | null
}

/**
 * What a creation path writes (CAP-35). A share records the app name, or null for the unknown app
 * (the words come from the catalog at read time, never stored); a mail item records the sender
 * address and drops every header; any other surface records the surface alone.
 */
export function creationProvenance(input: {
  surface: string
  appName?: string | null
  sender?: string | null
  headers?: Record<string, string>
}): StoredProvenance {
  const sender = input.sender?.trim() ?? ''
  const app = input.surface === 'share' ? sourceApp(input.appName ?? null) : null
  return {
    surface: input.surface,
    sourceApp: app !== null && app.known ? app.sourceApp : null,
    senderAddress:
      sender.length > 0 ? mailProvenance(sender, input.headers ?? {}).senderAddress : null,
  }
}

/** One line of the properties panel: a catalog key and the one value to put in it. */
export interface ProvenanceLine {
  key: string
  value: string
}

/**
 * The lines the item properties show (CAP-35 rule 4). A share says "Shared from <app>" or the
 * unknown app words; a mail item says the sender address. Other surfaces say nothing, so a quick
 * capture is not dressed up with a source it does not have.
 */
export function provenanceLines(stored: StoredProvenance | null): ProvenanceLine[] {
  if (stored === null) return []
  const lines: ProvenanceLine[] = []
  if (stored.surface === 'share') {
    const app = sourceApp(stored.sourceApp)
    lines.push({
      key: 'capture.provenance.sharedFrom',
      value: app.known ? app.sourceApp : '',
    })
    if (!app.known) lines[0] = { key: 'capture.provenance.sharedFromUnknown', value: '' }
  }
  if (stored.senderAddress !== null && stored.senderAddress.length > 0) {
    lines.push({ key: 'capture.provenance.mailFrom', value: stored.senderAddress })
  }
  return lines
}

/**
 * An item as an export writes it: the body untouched, provenance in a separate metadata block
 * (CAP-35 rule 5). The body never gains a "Shared from" line.
 */
export function exportRecord(
  item: { text: string },
  stored: (StoredProvenance & { capturedAt: string }) | null,
): { text: string; metadata?: Record<string, string> } {
  if (stored === null) return { text: item.text }
  const at = Date.parse(stored.capturedAt)
  return {
    text: item.text,
    ...exportMetadata({
      surface: stored.surface,
      sourceApp: stored.sourceApp ?? '',
      senderAddress: stored.senderAddress,
      capturedAt: Number.isNaN(at) ? 0 : at,
    }),
  }
}
