'use client'

/**
 * Capture from a selection and from the address bar (spec 17.02 QCP-008, TXD-002 rule 9).
 *
 * Two entry points, one item: a selection on a page (with the selected HTML when there is one) and
 * the `lh ` keyword typed into the address bar. The front of the card is built by
 * `@learning-hub/core/capture/selection`, which keeps a table or a code block as structure instead of
 * collapsing it into one line of text, and the selection rules in `selection-capture` state the
 * 5,000 character limit and keep the source quote.
 */
import { useState } from 'react'
import { TextSelect } from 'lucide-react'
import { enqueueCapture } from '@learning-hub/core/capture'
import {
  OMNIBOX_KEYWORD,
  SELECTION_MAX_CHARS,
  TOAST_UNDO_MS,
  captureFromOmnibox,
  captureSelection,
  toastUndo,
  trimMessage,
  type SelectionCapture,
} from '@learning-hub/core/capture/selection-capture'
import { selectionFront, selectionHasStructure } from '@learning-hub/core/capture/selection'
import { OUTBOX_ACCOUNT, drainLocalOutbox, localOutboxStore } from '@/lib/capture-outbox-store'
import { Button } from '@/ui/Button'
import { Badge, Callout } from '@/ui/Feedback'
import { TextArea, TextField } from '@/ui/Field'
import { Panel } from '@/ui/Panel'
import { useToast } from '@/ui/Toast'

const CAPTURE_PATH = '/api/hud/capture'

function newClientId(): string {
  return `selection-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function SelectionCapturePanel() {
  const { toast } = useToast()
  const [selection, setSelection] = useState('')
  const [html, setHtml] = useState('')
  const [pageUrl, setPageUrl] = useState('')
  const [omnibox, setOmnibox] = useState('')
  const [saved, setSaved] = useState<SelectionCapture | null>(null)
  const [savedId, setSavedId] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)

  const front = selectionFront(selection, html || null)
  const trimmed = selection.length > SELECTION_MAX_CHARS
  const omniboxResult = captureFromOmnibox(omnibox)

  const saveSelection = async () => {
    if (selection.trim() === '') {
      setStatus('A selection of only white space is refused with a reason, not saved silently.')
      return
    }
    const item = captureSelection(selection, pageUrl)
    const clientId = newClientId()
    await enqueueCapture(localOutboxStore, {
      clientId,
      accountId: OUTBOX_ACCOUNT,
      path: CAPTURE_PATH,
      body: {
        text: front.front,
        sourceUrl: item.sourceUrl,
        sourceTitle: front.hasStructure ? 'Selection (structured)' : 'Selection',
        quote: item.sourceQuote,
      },
      now: Date.now(),
    })
    await drainLocalOutbox()
    setSaved(item)
    setSavedId(clientId)
    setStatus(
      item.trimmed === null
        ? 'Saved with its source and quote.'
        : `Saved. ${trimMessage(item.trimmed.limitChars).limitChars} characters kept; the full text is offered as an attachment.`,
    )
    toast({ title: 'Selection saved', tone: 'success' })
  }

  const saveOmnibox = async () => {
    if (omniboxResult.kind === 'none') {
      setStatus(`Type ${OMNIBOX_KEYWORD.trim()} and then the text, or a URL to save a link.`)
      return
    }
    await enqueueCapture(localOutboxStore, {
      clientId: newClientId(),
      accountId: OUTBOX_ACCOUNT,
      path: CAPTURE_PATH,
      body: {
        text: omniboxResult.text,
        sourceUrl: omniboxResult.kind === 'link' ? omniboxResult.text : '',
      },
      now: Date.now(),
    })
    await drainLocalOutbox()
    setOmnibox('')
    setStatus(
      omniboxResult.kind === 'link'
        ? 'Saved as a link from the address bar.'
        : 'Saved as text from the address bar.',
    )
  }

  const undo = toastUndo(savedId ?? '', true)

  return (
    <Panel title="From a selection" actions={<TextSelect className="h-4 w-4 text-indigo-400" />}>
      <div className="space-y-3">
        <TextArea
          label="Selected text"
          value={selection}
          onChange={(e) => setSelection(e.target.value)}
          rows={4}
          hint={`Up to ${SELECTION_MAX_CHARS} characters; the source URL and the quote are kept with it.`}
        />
        <TextArea
          label="Selected HTML (optional)"
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          rows={3}
          hint="A table or a code block here becomes the card front as structure, up to 4,000 characters."
        />
        <TextField
          label="Page address"
          value={pageUrl}
          onChange={(e) => setPageUrl(e.target.value)}
          placeholder="https://example.com/article"
        />
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={front.hasStructure ? 'success' : 'neutral'}>
            {front.hasStructure ? 'structure kept' : 'plain text front'}
          </Badge>
          {selectionHasStructure(html) && !front.hasStructure && (
            <Badge tone="warning">structure found but empty</Badge>
          )}
          <span className="text-xs text-tertiary">{front.front.length} characters</span>
        </div>
        {front.front !== '' && (
          <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded-[12px] border border-black/10 dark:border-white/10 p-3 text-xs">
            {front.front}
          </pre>
        )}
        {trimmed && (
          <Callout tone="warning">
            The selection is longer than {SELECTION_MAX_CHARS} characters, so it was cut and the
            full text is offered as an attachment.
          </Callout>
        )}
        <Button onClick={() => void saveSelection()}>Save selection</Button>

        {saved !== null && savedId !== null && (
          <Callout tone="success">
            Saved. Undo is available for {Math.round(TOAST_UNDO_MS / 1000)} seconds.{' '}
            <Button
              variant="ghost"
              onClick={() => {
                if (!undo.removesItem) return
                void localOutboxStore.remove(undo.itemId).then(() => {
                  setSaved(null)
                  setSavedId(null)
                  setStatus('Selection removed.')
                })
              }}
            >
              Undo
            </Button>
          </Callout>
        )}

        <div className="flex flex-wrap items-end gap-2">
          <TextField
            label="Address bar"
            value={omnibox}
            onChange={(e) => setOmnibox(e.target.value)}
            placeholder={`${OMNIBOX_KEYWORD}the thought, or ${OMNIBOX_KEYWORD}https://…`}
            hint={`Keyword ${OMNIBOX_KEYWORD.trim()}: text saves text, a URL after it saves a link.`}
          />
          <Button variant="secondary" onClick={() => void saveOmnibox()}>
            Save from address bar
          </Button>
        </div>
        {omniboxResult.kind !== 'none' && (
          <p className="text-xs text-tertiary">
            This would save a {omniboxResult.kind}: {omniboxResult.text.slice(0, 80)}
          </p>
        )}
        {status !== null && <Callout tone="neutral">{status}</Callout>}
      </div>
    </Panel>
  )
}
