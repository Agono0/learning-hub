'use client'

/**
 * The notes a chapter defines, shown under the chapter body (18/25 EPB-002).
 *
 * `convertChapter` moves each EPUB footnote into a `[^id]: text` definition at the end of its chapter, so a book's
 * notes exist as text and the reader has to show them somewhere. They are collapsed to their label until a person
 * opens one, because a note is a digression and not part of the paragraph. Enter and space open, Escape closes:
 * `footnoteKeyAction` is the module's own answer to which key does which, so the keyboard cannot drift from it.
 *
 * A note that carries a web address shows the address as a link, and the address is offered with its host before
 * anything opens: a book can point anywhere, and a note is not a reason to leave the reader without being told where.
 */
import React from 'react'
import { ConfirmDialog } from '@/ui/ConfirmDialog'
import {
  chapterNotes,
  externalLinkPrompt,
  footnoteKeyAction,
  type ChapterNote,
} from '@learning-hub/core/reading/epub-links'

const firstUrl = (text: string): string | null => {
  const match = /https?:\/\/[^\s)]+/.exec(text)
  return match ? match[0] : null
}

export function ReaderNotes({
  markdown,
  direction,
  title,
  openLinkLabel,
  cancelLabel,
}: {
  markdown: string
  direction: 'rtl' | 'ltr'
  title: string
  openLinkLabel: string
  cancelLabel: string
}) {
  const notes = React.useMemo<ChapterNote[]>(() => chapterNotes(markdown), [markdown])
  const [open, setOpen] = React.useState<string | null>(null)
  const [pendingLink, setPendingLink] = React.useState<{ url: string; host: string } | null>(null)

  if (notes.length === 0) return null

  return (
    <section className="mx-auto mt-6 max-w-[68ch]" dir={direction} data-reader-notes>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-secondary">{title}</h3>
      <ol className="mt-2 space-y-1">
        {notes.map((note) => {
          const url = firstUrl(note.text)
          const prompt = url ? externalLinkPrompt(url) : null
          return (
            <li key={note.id} data-note={note.id}>
              <button
                type="button"
                className="text-start text-sm text-secondary underline decoration-dotted"
                aria-expanded={open === note.id}
                onClick={() => setOpen(open === note.id ? null : note.id)}
                onKeyDown={(event) => {
                  const action = footnoteKeyAction(event.key)
                  if (action === 'none') return
                  event.preventDefault()
                  setOpen(action === 'open' ? note.id : null)
                }}
              >
                {note.label}
              </button>
              {open === note.id && (
                <div className="mt-1 text-sm text-secondary">
                  <p dir="auto">{note.text}</p>
                  {url && prompt && (
                    <button
                      type="button"
                      className="mt-1 text-xs underline"
                      onClick={() => setPendingLink({ url, host: prompt.host })}
                    >
                      {prompt.host}
                    </button>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ol>
      <ConfirmDialog
        open={pendingLink !== null}
        title={openLinkLabel}
        description={pendingLink?.host}
        confirmLabel={openLinkLabel}
        cancelLabel={cancelLabel}
        dir={direction}
        onConfirm={() => {
          if (pendingLink) window.open(pendingLink.url, '_blank', 'noopener,noreferrer')
          setPendingLink(null)
        }}
        onCancel={() => setPendingLink(null)}
      />
    </section>
  )
}
