'use client'

/**
 * What one reading item stores, what its marks look like, and how to remove it (spec 18/09 RDX-001,
 * RDX-003; 18/22 ARV-007).
 *
 * Three jobs that were rules with no screen, kept together because they are the same question asked
 * three ways about one item:
 *
 * - the data map, generated from the model rather than written by hand, with the consequence of each
 *   category stated in words instead of implied;
 * - the cleanup plan for its marks: duplicates, empty notes and marks that no longer appear in the
 *   document, each shown with its count before anything runs, and a mark that feeds review never in
 *   the delete list;
 * - deleting the item, which asks about its annotations, the cards made from it and its notes
 *   separately. Keeping a card removes the source link and keeps the card, because a card someone
 *   wrote is theirs.
 *
 * "No longer appears in the document" is checked with the same Arabic fold the search uses, so a
 * vocalized quote is not reported as lost because the stored text lost its marks.
 */
import React, { useMemo, useState } from 'react'
import { Eraser, HardDrive, Trash2 } from 'lucide-react'
import { apiSend } from '@/lib/transport'
import { Button } from '@/ui'
import {
  readingErrorDetail,
  readingErrorMessage,
} from '@/components/reading/reading-errors'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { foldForSearch } from '@learning-hub/core/reading/diacritics'
import {
  cleanupPlan,
  isClean,
  recoverableUntil,
  runCleanup,
  type CleanupAnnotation,
} from '@learning-hub/core/reading/cleanup'
import { DATA_CATEGORIES, dataMap, type DataCategory } from '@learning-hub/core/reading/data-map'
import {
  DELETE_KINDS,
  planDelete,
  emptyMemory,
  rememberChoice,
  suggestedChoices,
  type DeleteChoice,
  type DeleteCounts,
  type DeletePlan,
  type SessionMemory,
  sourceGoneNoteKey,
  trashNoteKey,
  trashNoteParams,
  type DeleteChoices,
  type DeleteKind,
} from '@learning-hub/core/reading/delete'

export interface SourceForTools {
  id: number
  title: string
  kind: string
  content: string
  position: number
  status: string
  lastReadAt?: string | null
}

export interface HighlightForTools {
  id: number
  text: string
  note?: string | null
  cardId?: number | null
}

const bytes = (value: string): number =>
  typeof TextEncoder === 'undefined' ? value.length : new TextEncoder().encode(value).length

/** The sizes the map shows, from what this item actually holds. */
export function sizesFor(
  source: SourceForTools,
  highlights: readonly HighlightForTools[],
): Partial<Record<DataCategory, number>> {
  const annotations = highlights.reduce(
    (total, row) => total + bytes(row.text) + bytes(row.note ?? ''),
    0,
  )
  return {
    extractedText: bytes(source.content),
    annotations,
    positions: source.position > 0 || source.lastReadAt ? 16 : 0,
    file: 0,
    statistics: 0,
    transcripts: 0,
    cachedImages: 0,
  }
}

/** The cleanup rows for this item, with anchoring decided by whether the quote is still in the text. */
export function cleanupRowsFor(
  source: SourceForTools,
  highlights: readonly HighlightForTools[],
): CleanupAnnotation[] {
  const haystack = foldForSearch(source.content)
  return highlights.map((row) => ({
    id: String(row.id),
    kind:
      row.note !== null && row.note !== undefined && row.note.trim() !== '' ? 'note' : 'highlight',
    text: row.text,
    note: row.note ?? null,
    tags: [],
    // The highlights API carries no offsets today, so two rows of the same quote in one document are
    // the same quote: that is what the duplicate group reports, and the count is shown first.
    range: { start: 0, end: 0 },
    anchorOk: haystack.includes(foldForSearch(row.text)),
    feedsPrompts: row.cardId !== null && row.cardId !== undefined,
  }))
}

/** What was answered for the last delete, kept for this page session only (RDX-003): a reload asks afresh. */
let sessionMemory: SessionMemory = emptyMemory()

const ASK_AGAIN: DeleteChoice = 'keep'

export function ReadingSourceTools({
  source,
  highlights,
  onChanged,
  onDeleted,
}: {
  source: SourceForTools
  highlights: readonly HighlightForTools[]
  onChanged: () => void
  onDeleted: () => void
}) {
  const { t } = useReadingTranslator()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [noteDetail, setNoteDetail] = useState<string | undefined>(undefined)
  const [confirmCleanup, setConfirmCleanup] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [choices, setChoices] = useState<DeleteChoices>(
    () =>
      suggestedChoices(sessionMemory) ?? {
        annotations: ASK_AGAIN,
        cards: ASK_AGAIN,
        notes: ASK_AGAIN,
      },
  )
  const [remember, setRemember] = useState(false)

  const map = useMemo(() => dataMap(sizesFor(source, highlights)), [source, highlights])
  const plan = useMemo(() => cleanupPlan(cleanupRowsFor(source, highlights)), [source, highlights])
  const counts = useMemo<DeleteCounts>(
    () => ({
      annotations: highlights.length,
      cards: highlights.filter((row) => row.cardId !== null && row.cardId !== undefined).length,
      notes: highlights.filter((row) => (row.note ?? '').trim() !== '').length,
    }),
    [highlights],
  )
  const deletePlan: DeletePlan = useMemo(() => planDelete(counts, choices), [counts, choices])

  const clean = async () => {
    const result = runCleanup(plan, { confirmed: confirmCleanup })
    if (!result.ok) {
      setConfirmCleanup(true)
      return
    }
    if (result.deleted.length === 0) return
    setBusy(true)
    try {
      for (const id of result.deleted) {
        await apiSend('/api/reading/highlights', 'DELETE', { id: Number(id) })
      }
      setNoteDetail(undefined)
      setNote(
        t('l6.rcopy.srcRemoved', {
          count: result.deleted.length,
          date: recoverableUntil(new Date().toISOString()).slice(0, 10),
        }),
      )
      setConfirmCleanup(false)
      onChanged()
    } catch (error) {
      setNote(readingErrorMessage(error, t, 'l6.rcopy.srcCleanFail'))
      setNoteDetail(readingErrorDetail(error))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      // A card that is kept loses its link to the source it came from, and says so on the card.
      if (deletePlan.detachCards) {
        for (const row of highlights) {
          if (row.cardId === null || row.cardId === undefined) continue
          await apiSend('/api/reading/highlights', 'PATCH', { id: row.id, cardId: null })
        }
      }
      await apiSend(`/api/reading/${source.id}`, 'DELETE')
      sessionMemory = rememberChoice(sessionMemory, deletePlan, remember)
      setNoteDetail(undefined)
      setNote(
        deletePlan.detachCards
          ? t('l6.rcopy.srcDeletedDetach', { title: source.title })
          : t('l6.rcopy.srcDeleted', { title: source.title }),
      )
      setConfirmDelete(false)
      onDeleted()
    } catch (error) {
      setNote(readingErrorMessage(error, t, 'l6.rcopy.srcDeleteFail'))
      setNoteDetail(readingErrorDetail(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-neutral-200 p-3 text-sm dark:border-(--hub-border)">
      <section aria-labelledby="source-data-map">
        <h3 id="source-data-map" className="mb-2 flex items-center gap-1.5 text-xs font-semibold">
          <HardDrive className="h-3.5 w-3.5" aria-hidden />
          {t('l6.rcopy.srcStores')}
        </h3>
        <ul className="space-y-1 text-xs" data-data-map>
          {map.map((row) => (
            <li key={row.category} className="flex items-start justify-between gap-3">
              <span>
                <span className="font-medium">{t(`l6.data.category.${row.category}`)}</span>{' '}
                <span className="text-tertiary" title={row.fields.join(', ')}>
                  (
                  {row.fields.length > 0
                    ? t('l6.rcopy.srcFieldCount', { count: row.fields.length })
                    : t('l6.rcopy.srcNothingStored')}
                  )
                </span>
                <span className="block text-tertiary">
                  {row.sizeBytes > 0
                    ? t('l6.rcopy.srcSizeKb', { size: Math.ceil(row.sizeBytes / 1024) })
                    : t('l6.rcopy.srcEmpty')}{' '}
                  ·{' '}
                  {t(row.consequenceKey)}
                </span>
              </span>
              <span className="text-tertiary">
                {row.deletable ? t('l6.rcopy.srcRemovable') : t('l6.rcopy.srcPart')}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="source-cleanup">
        <h3 id="source-cleanup" className="mb-2 flex items-center gap-1.5 text-xs font-semibold">
          <Eraser className="h-3.5 w-3.5" aria-hidden />
          {t('l6.rcopy.srcMarks')}
        </h3>
        {isClean(plan) ? (
          <p className="text-xs text-tertiary">{t('l6.cleanup.clean')}</p>
        ) : (
          <ul className="space-y-1 text-xs" data-cleanup-plan>
            {plan.map((group) => (
              <li key={group.kind} className="flex items-center justify-between gap-2">
                <span>{t(group.labelKey)}</span>
                <span className="font-medium">{group.count}</span>
              </li>
            ))}
          </ul>
        )}
        {!isClean(plan) && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              className="text-xs"
              disabled={busy}
              onClick={() => (confirmCleanup ? void clean() : setConfirmCleanup(true))}
            >
              {confirmCleanup ? t('l6.rcopy.srcRemoveThem') : t('l6.rcopy.srcReview')}
            </Button>
            <span className="text-xs text-tertiary">
              {t('l6.rcopy.srcFeedsReview')}
            </span>
          </div>
        )}
      </section>

      <section aria-labelledby="source-delete">
        <h3 id="source-delete" className="mb-2 flex items-center gap-1.5 text-xs font-semibold">
          <Trash2 className="h-3.5 w-3.5" aria-hidden />
          {t('l6.rcopy.srcDeleteHeading')}
        </h3>
        {!confirmDelete ? (
          <Button variant="ghost" className="text-xs" onClick={() => setConfirmDelete(true)}>
            {t('l6.rcopy.srcDeleteTitle', { title: source.title })}
          </Button>
        ) : (
          <div className="space-y-2 text-xs" data-delete-plan>
            <p>
              {t('l6.rcopy.srcDeleteIntro', {
                annotations: counts.annotations,
                cards: counts.cards,
                notes: counts.notes,
              })}
            </p>
            {DELETE_KINDS.map((kind: DeleteKind) => (
              <div key={kind} className="flex items-center justify-between gap-2">
                <span>
                  {t(`l6.rcopy.srcKind.${kind}`)} ({counts[kind]})
                </span>
                <span className="flex gap-1">
                  {(['keep', 'delete'] as const).map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      className={`min-h-9 rounded-full border border-neutral-300 px-3 dark:border-neutral-600 ${
                        choices[kind] === choice ? 'font-semibold' : ''
                      }`}
                      aria-pressed={choices[kind] === choice}
                      onClick={() => setChoices({ ...choices, [kind]: choice })}
                    >
                      {t(`l6.rcopy.srcChoice.${choice}`)}
                    </button>
                  ))}
                </span>
              </div>
            ))}
            <p className="text-tertiary">
              {t(trashNoteKey(), trashNoteParams())}
              {deletePlan.detachCards ? ` ${t(sourceGoneNoteKey())}` : ''}
            </p>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
                data-delete-remember
              />
              {t('l6.rcopy.srcRemember')}
            </label>
            <div className="flex gap-2">
              <Button variant="ghost" disabled={busy} onClick={() => setConfirmDelete(false)}>
                {t('l6.rcopy.srcCancel')}
              </Button>
              <Button variant="primary" disabled={busy} onClick={() => void remove()}>
                {busy ? t('l6.rcopy.srcDeleting') : t('l6.rcopy.srcDelete')}
              </Button>
            </div>
          </div>
        )}
      </section>

      {note !== null && (
        <p role="status" className="text-xs" data-source-tools-note data-error-detail={noteDetail}>
          {note}
        </p>
      )}
    </div>
  )
}

export { DATA_CATEGORIES }
