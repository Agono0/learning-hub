'use client'

/**
 * The quick capture box on `/inbox` (spec 17.02 QCP-001).
 *
 * A box that opens fast, saves locally first and only then goes to the network. Everything it does
 * with a keystroke is decided by `@learning-hub/core/capture/quick`: what a save does, what Escape
 * does, what a failed local write does, and whether a spinner is allowed to appear (it is not,
 * before the text is safe).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Zap } from 'lucide-react'
import { enqueueCapture } from '@learning-hub/core/capture'
import {
  afterLocalWrite,
  emptyBox,
  opensWithinBudget,
  quickAction,
  shortcutAccepted,
  showsSpinner,
  type QuickBox,
} from '@learning-hub/core/capture/quick'
import { OUTBOX_ACCOUNT, drainLocalOutbox, localOutboxStore } from '@/lib/capture-outbox-store'
import { Button } from '@/ui/Button'
import { Badge, Callout } from '@/ui/Feedback'
import { TextField } from '@/ui/Field'
import { Panel } from '@/ui/Panel'
import { useToast } from '@/ui/Toast'

const CAPTURE_PATH = '/api/hud/capture'
const DRAFT_KEY = 'lh.quick.draft.v1'
const SHORTCUTS_KEY = 'lh.quick.shortcuts.v1'
const DEFAULT_SHORTCUTS = ['mod+shift+k', 'mod+shift+n']

function newClientId(): string {
  return `quick-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function QuickCaptureBox() {
  const { toast } = useToast()
  const openedAt = useRef<number>(typeof performance === 'undefined' ? 0 : performance.now())
  const [box, setBox] = useState<QuickBox>(emptyBox)
  const [openMs, setOpenMs] = useState<number | null>(null)
  const [shortcut, setShortcut] = useState('')
  const [conflict, setConflict] = useState<string | null>(null)

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setOpenMs(Math.round(performance.now() - openedAt.current))
    })
    try {
      const draft = window.localStorage.getItem(DRAFT_KEY)
      if (draft !== null) setBox({ ...emptyBox, draft, text: draft })
    } catch {
      // A storage that cannot be read is the same as no draft.
    }
    return () => window.cancelAnimationFrame(frame)
  }, [])

  const save = useCallback(async () => {
    const action = quickAction(box, 'save')
    if (action === null) return
    if (action.kind === 'refuse') {
      setBox({ ...box, state: 'failed', reason: action.reason })
      return
    }
    // A save only ever proceeds on save-local-first; escape's draft branch is not a save.
    if (action.kind !== 'save-local-first') return
    // The local write is the save. The network comes after, and the box never waits for it.
    let localOk = true
    try {
      window.localStorage.setItem(DRAFT_KEY, action.text)
    } catch {
      localOk = false
    }
    const next = afterLocalWrite(box, localOk, localOk ? null : 'storage-full')
    setBox(next)
    if (!localOk) return
    try {
      window.localStorage.removeItem(DRAFT_KEY)
    } catch {
      // The draft key is best effort; the item is queued either way.
    }
    await enqueueCapture(localOutboxStore, {
      clientId: newClientId(),
      accountId: OUTBOX_ACCOUNT,
      path: CAPTURE_PATH,
      body: { text: action.text, sourceUrl: '' },
      now: Date.now(),
    })
    await drainLocalOutbox()
    setBox(emptyBox)
    toast({ title: 'Captured', tone: 'success' })
  }, [box, toast])

  const escape = () => {
    const action = quickAction(box, 'escape')
    if (action === null) return
    if (action.kind === 'close-and-keep-draft') {
      try {
        window.localStorage.setItem(DRAFT_KEY, action.draft)
      } catch {
        // Keeping the draft is best effort; the text stays in the box regardless.
      }
      setBox({ ...box, text: '', draft: action.draft })
    }
  }

  const tryShortcut = () => {
    const existing = (() => {
      try {
        const raw = window.localStorage.getItem(SHORTCUTS_KEY)
        return raw === null ? DEFAULT_SHORTCUTS : (JSON.parse(raw) as string[])
      } catch {
        return DEFAULT_SHORTCUTS
      }
    })()
    const result = shortcutAccepted(existing, shortcut)
    setConflict(result.accepted ? null : `That combination is already taken by ${result.conflict}.`)
    if (result.accepted && shortcut.trim() !== '') {
      try {
        window.localStorage.setItem(SHORTCUTS_KEY, JSON.stringify([...existing, shortcut.trim()]))
      } catch {
        // A shortcut that cannot be stored is not a shortcut; the conflict line stays empty.
      }
      setShortcut('')
    }
  }

  return (
    <Panel
      title="Quick capture"
      actions={
        // Same as the share sheet: the open budget is a spec claim, so development builds only.
        process.env.NODE_ENV !== 'production' && openMs !== null ? (
          <Badge tone={opensWithinBudget('desktop', openMs) ? 'success' : 'warning'}>
            open in {openMs} ms
          </Badge>
        ) : null
      }
    >
      <div className="flex items-start gap-2">
        <Zap className="mt-2 h-4 w-4 shrink-0 text-amber-400" />
        <div className="min-w-0 flex-1 space-y-2">
          <TextField
            label="Capture"
            placeholder="Type it and press Enter. Escape keeps it as a draft."
            value={box.text}
            onChange={(e) => setBox({ ...box, text: e.target.value, state: 'editing' })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void save()
              }
              if (e.key === 'Escape') {
                e.preventDefault()
                escape()
              }
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => void save()} loading={showsSpinner(box.state)}>
              Save
            </Button>
            <Button variant="ghost" onClick={escape}>
              Keep as draft
            </Button>
            {box.state === 'saved' && <Badge tone="success">saved</Badge>}
          </div>
          {box.state === 'failed' && (
            <Callout tone="danger">
              The local write failed (
              {box.reason === 'storage-full' ? 'storage is full' : 'storage is unavailable'}). Your
              text is still in the box and was not cleared.
            </Callout>
          )}
          {box.draft !== null && box.text === '' && (
            <Callout tone="neutral">
              Draft kept: {box.draft.slice(0, 80)}
              {box.draft.length > 80 ? '…' : ''}{' '}
              <Button
                variant="ghost"
                onClick={() => setBox({ ...emptyBox, text: box.draft ?? '' })}
              >
                Reopen
              </Button>
            </Callout>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <TextField
              label="Shortcut"
              placeholder="mod+shift+j"
              value={shortcut}
              onChange={(e) => setShortcut(e.target.value)}
              hint="A combination already in use is reported, never taken silently."
            />
            <Button variant="secondary" onClick={tryShortcut}>
              Add shortcut
            </Button>
          </div>
          {conflict !== null && <Callout tone="warning">{conflict}</Callout>}
        </div>
      </div>
    </Panel>
  )
}
