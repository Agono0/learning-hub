'use client'

/**
 * CAP-35 in the item properties: where the item came from, as a line under the title. "Shared from
 * Chrome", the unknown app words, or the sender's address for mail. It is a property of the item,
 * never part of its body, and a surface with nothing to say shows nothing. The value sits in
 * `dir="auto"` so an Arabic app name or a Latin address does not move the sentence around it.
 */
import { provenanceLines, type StoredProvenance } from '@learning-hub/core/capture/provenance'
import { useAppTranslator } from '@/lib/use-app-translator'

export function ProvenanceRow({ provenance }: { provenance: StoredProvenance | null | undefined }) {
  const { t } = useAppTranslator()
  const lines = provenanceLines(provenance ?? null)
  if (lines.length === 0) return null
  return (
    <ul className="space-y-0.5 text-xs text-tertiary" aria-label={t('capture.provenance.label')}>
      {lines.map((line) => (
        <li key={line.key}>
          {t(line.key)}
          {line.value !== '' && (
            <>
              {' '}
              <bdi dir="auto" className="break-all">
                {line.value}
              </bdi>
            </>
          )}
        </li>
      ))}
    </ul>
  )
}
