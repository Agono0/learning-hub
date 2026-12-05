'use client'

/**
 * The marks whose stored anchor no longer lands, and a way to find them again (18/25 EPB-002, 18/03 ANN-002).
 *
 * The block-level resolver (`annotations/layer.ts`) answers with a status. `ok` is where it says it is and `moved`
 * already knows where it went, so neither belongs here: a book-wide search over a mark that is merely displaced will
 * find a plausible wrong sentence and call it recovered. Only `detached` and `ambiguous` are searched for, because
 * those are the two states where the reader genuinely cannot say where the mark is.
 *
 * A recovery reports a place. It does not write: the stored anchor keeps saying what it said, and the person decides
 * whether to go there. Silently relocating someone's highlight is worse than a mark that admits it is lost, because
 * they would have no way to notice it happened.
 */
import React from 'react'
import { recoverInBook } from '@learning-hub/core/reading/epub-anchor'

export type MarkStatus = 'ok' | 'moved' | 'ambiguous' | 'detached'

export interface LostMark {
  key: string
  quote: string
  status: MarkStatus
  note: string | null
}

const LOST: MarkStatus[] = ['detached', 'ambiguous']

export function ReaderLostMarks({
  marks,
  chapters,
  onJump,
  labels,
}: {
  marks: readonly LostMark[]
  chapters: readonly { id: string; title: string; markdown: string }[]
  onJump: (ordinal: number) => void
  labels: { title: string; find: string; found: string; missing: string; jump: string }
}) {
  const lost = React.useMemo(() => marks.filter((mark) => LOST.includes(mark.status)), [marks])
  const [found, setFound] = React.useState<
    Record<string, { chapterId: string; title: string; ordinal: number } | 'missing'>
  >({})

  if (lost.length === 0) return null

  const search = (mark: LostMark) => {
    const hit = recoverInBook(
      mark.quote,
      chapters.map((chapter) => ({ id: chapter.id, text: chapter.markdown })),
    )
    if (!hit) {
      setFound((current) => ({ ...current, [mark.key]: 'missing' }))
      return
    }
    const chapter = chapters.find((entry) => entry.id === hit.chapterId)
    const ordinal = chapters.findIndex((entry) => entry.id === hit.chapterId)
    setFound((current) => ({
      ...current,
      [mark.key]: { chapterId: hit.chapterId, title: chapter?.title ?? '', ordinal },
    }))
  }

  return (
    <section className="mx-auto mt-6 max-w-[68ch]" data-reader-lost-marks>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-secondary">
        {labels.title}
      </h3>
      <ul className="mt-2 space-y-2">
        {lost.map((mark) => {
          const result = found[mark.key]
          return (
            <li key={mark.key} className="text-sm text-secondary" data-lost-mark={mark.key}>
              <p dir="auto" className="italic">
                {mark.quote}
              </p>
              {result === undefined && (
                <button
                  type="button"
                  className="mt-1 text-xs underline"
                  onClick={() => search(mark)}
                >
                  {labels.find}
                </button>
              )}
              {result === 'missing' && <p className="mt-1 text-xs">{labels.missing}</p>}
              {result !== undefined && result !== 'missing' && (
                <p className="mt-1 text-xs">
                  {labels.found} {result.title}{' '}
                  <button
                    type="button"
                    className="underline"
                    onClick={() => onJump(result.ordinal)}
                  >
                    {labels.jump}
                  </button>
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
