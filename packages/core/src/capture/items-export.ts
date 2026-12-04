/**
 * The capture items export (CAP-27 rule 3, CAP-35 rule 5). Turns inbox rows into export records:
 * the body untouched, provenance in a metadata block through `exportRecord`, and items marked as
 * made in a private window left out unless the person turned the switch on.
 */
import { exportableItems } from './access/private-context'
import { exportRecord, type StoredProvenance } from './provenance'

export interface ExportableCapture {
  id: number
  text: string
  sourceUrl: string | null
  tags: string[]
  createdAt: string
  privateContext?: boolean | null
  provenance: (StoredProvenance & { capturedAt: string }) | null
}

export interface CaptureExportRecord {
  id: number
  text: string
  sourceUrl: string | null
  tags: string[]
  createdAt: string
  /** Present only when the export includes private items, so the file says which ones they are. */
  privateContext?: true
  metadata?: Record<string, string>
}

export interface CaptureItemsExport {
  records: CaptureExportRecord[]
  /** How many private items stayed out; the count only, never their text. */
  leftOutPrivate: number
}

export function buildItemsExport(
  items: readonly ExportableCapture[],
  includePrivate = false,
): CaptureItemsExport {
  const kept = exportableItems(items, includePrivate)
  const records = kept.map((item): CaptureExportRecord => {
    const rec = exportRecord({ text: item.text }, item.provenance)
    return {
      id: item.id,
      text: rec.text,
      sourceUrl: item.sourceUrl,
      tags: item.tags,
      createdAt: item.createdAt,
      ...(item.privateContext === true ? { privateContext: true as const } : {}),
      ...(rec.metadata === undefined ? {} : { metadata: rec.metadata }),
    }
  })
  return { records, leftOutPrivate: items.length - kept.length }
}
