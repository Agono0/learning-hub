'use client'

/**
 * Choosing a file to read, with the EPUB looked at before it is uploaded (spec 18/25 EPB-001).
 *
 * A protected book used to be uploaded, parsed on the server and only then refused, and a book
 * whose navigation is broken imported as one untitled chapter with nothing said. The archive is
 * read here instead, on the device, by `preflightEpub`: the mimetype, anything encrypted, the
 * chapters the navigation document names in its own order, the images that live inside the book
 * and the ones that would reach out to another server, and the scripts that will never run.
 *
 * A refusal is a sentence, not a failure: DRM, too large and "not an EPUB" each say which one it
 * is. An accepted book shows what was found and waits for the reader to say import, so nobody
 * discovers the chapter list after the upload.
 *
 * The summary also says what the conversion will do to the first chapter, from the import's own
 * `convertChapter`: how many notes it carries, whether a link would leave the book, and how many
 * notes lose their text. A loss counted here is a loss the reader was told about before the book
 * landed in their library, which is the difference between a summary and an apology.
 */
import React, { useRef, useState } from 'react'
import { FileText, Upload } from 'lucide-react'
import { preflightEpub, type EpubPreflight } from '@learning-hub/core/reading/epub-preflight'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './reading-lane-catalogs'

export function EpubImportCheck({
  busy,
  onAccepted,
}: {
  busy: boolean
  onAccepted: (file: File) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [check, setCheck] = useState<EpubPreflight | null>(null)
  const [pending, setPending] = useState<File | null>(null)
  const [reason, setReason] = useState<string | null>(null)
  const [name, setName] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const choose = async (file: File) => {
    setName(file.name)
    setReason(null)
    setCheck(null)
    setPending(null)
    const looksEpub = /\.epub$/i.test(file.name) || file.type === 'application/epub+zip'
    if (!looksEpub) {
      onAccepted(file)
      return
    }
    const bytes = new Uint8Array(await file.arrayBuffer())
    const result = preflightEpub(bytes)
    if (!result.accept.ok) {
      setReason(t(result.accept.reasonKey))
      return
    }
    setCheck(result)
    setPending(file)
  }

  return (
    <div className="space-y-2 rounded-xl border-2 border-dashed border-neutral-300 p-6 text-center dark:border-(--hub-border)">
      <Upload className="mx-auto h-6 w-6 text-faint" aria-hidden />
      <div className="text-sm font-medium">{t('l6.epub.preflight.choose')}</div>
      <p className="text-xs text-tertiary">{t('l6.epub.preflight.hint')}</p>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.epub,.md,.markdown,.txt"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void choose(file)
          event.target.value = ''
        }}
      />

      <Button variant="primary" disabled={busy} onClick={() => inputRef.current?.click()}>
        {busy ? t('l6.epub.preflight.extracting') : t('l6.epub.preflight.pick')}
      </Button>

      {name !== '' && (
        <p className="flex items-center justify-center gap-1 text-xs text-secondary">
          <FileText className="h-3.5 w-3.5" aria-hidden />
          {name}
        </p>
      )}

      {reason !== null && (
        <p role="alert" className="text-sm" data-epub-refusal>
          {reason}
        </p>
      )}

      {check !== null && pending !== null && (
        <div className="space-y-1 text-start text-xs" data-epub-summary>
          <p>
            {t('l6.epub.preflight.chapters', { count: check.chapters.length })}
            {check.chapters.length > 0 &&
              `: ${check.chapters
                .slice(0, 4)
                .map((c) => c.title || c.href)
                .join(' · ')}`}
          </p>
          <p>
            {t('l6.epub.preflight.images', {
              inside: check.images.inside ?? 0,
              external: check.images.external ?? 0,
            })}
          </p>
          {check.scriptFiles > 0 && (
            <p>{t('l6.epub.preflight.scripts', { count: check.scriptFiles })}</p>
          )}
          {check.preview !== null && (
            <p data-epub-preview>
              {t('s5.reading-callers.epub.notes', { count: check.preview.notes })}
              {check.preview.hasExternalLink ? ` · ${t('s5.reading-callers.epub.leaving')}` : ''}
            </p>
          )}
          {check.preview !== null && check.preview.losses.length > 0 && (
            <p role="note" data-epub-losses>
              {t('s5.reading-callers.epub.losses', { count: check.preview.losses.length })}
            </p>
          )}
          <Button
            variant="primary"
            disabled={busy}
            className="mt-2"
            onClick={() => {
              onAccepted(pending)
              setCheck(null)
              setPending(null)
            }}
          >
            {t('l6.epub.preflight.import')}
          </Button>
        </div>
      )}
    </div>
  )
}
