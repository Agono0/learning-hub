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
import { quotaShare } from '@learning-hub/core/platform-storage/quota'
import { OUTBOX_ACCOUNT, drainLocalOutbox, localOutboxStore } from '@/lib/capture-outbox-store'
import { formatAppPercent } from '@/lib/format'
import { Button } from '@/ui/Button'
import { Badge, Callout } from '@/ui/Feedback'
import { TextField } from '@/ui/Field'
import { Panel } from '@/ui/Panel'
import { useAppTranslator } from '@/lib/use-app-translator'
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
  const { t } = useAppTranslator()
  const openedAt = useRef<number>(typeof performance === 'undefined' ? 0 : performance.now())
  const [box, setBox] = useState<QuickBox>(emptyBox)
  const [openMs, setOpenMs] = useState<number | null>(null)
  const [shortcut, setShortcut] = useState('')
  const [conflict, setConflict] = useState<string | null>(null)
  /**
   * How full the browser's storage is, read once. The warning this feeds is the only one in the
   * capture surfaces that is useless late: by the time a write fails the person has already lost
   * the capture they were making, so the line has to be on screen before they press Save.
   */
  const [storage, setStorage] = useState<{ share: number; warn: boolean } | null>(null)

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

  // The quota share, once per mount: the browser answers it asynchronously and a capture box that
  // waited for it would not open fast. `quotaShare` is the same rule the settings row reads, so the
  // two surfaces cannot disagree about what 80 percent means.
  useEffect(() => {
    let cancelled = false
    const store = typeof navigator === 'undefined' ? undefined : navigator.storage
    if (store === undefined || typeof store.estimate !== 'function') return
    void store
      .estimate()
      .then((estimate) => {
        if (cancelled) return
        const { share, warn } = quotaShare(estimate)
        if (share === null) return
        setStorage({ share, warn })
      })
      .catch(() => {
        // A browser that refuses the estimate has nothing to warn about yet.
      })
    return () => {
      cancelled = true
    }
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
    toast({ title: t('capture.i18n.quick.captured'), tone: 'success' })
  }, [box, toast, t])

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
    setConflict(
      result.accepted ? null : t('capture.i18n.quick.conflict', { combo: String(result.conflict) }),
    )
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
      title={t('capture.i18n.quick.title')}
      actions={
        // Same as the share sheet: the open budget is a spec claim, so development builds only.
        process.env.NODE_ENV !== 'production' && openMs !== null ? (
          <Badge tone={opensWithinBudget('desktop', openMs) ? 'success' : 'warning'}>
            {t('capture.i18n.quick.openBudget', { ms: openMs })}
          </Badge>
        ) : null
      }
    >
      <div className="flex items-start gap-2">
        <Zap className="mt-2 h-4 w-4 shrink-0 text-amber-400" />
        <div className="min-w-0 flex-1 space-y-2">
          <TextField
            label={t('capture.i18n.quick.field')}
            placeholder={t('capture.i18n.quick.placeholder')}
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
          {storage?.warn === true && (
            <Callout tone="warning">
              {t('capture.storage.warnConsequence', { percent: formatAppPercent(storage.share) })}
            </Callout>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => void save()} loading={showsSpinner(box.state)}>
              {t('capture.i18n.quick.save')}
            </Button>
            <Button variant="ghost" onClick={escape}>
              {t('capture.i18n.quick.keepDraft')}
            </Button>
            {box.state === 'saved' && <Badge tone="success">{t('capture.i18n.quick.saved')}</Badge>}
          </div>
          {box.state === 'failed' && (
            <Callout tone="danger">
              {t('capture.i18n.quick.failed', {
                why: t(
                  box.reason === 'storage-full'
                    ? 'capture.i18n.quick.storageFull'
                    : 'capture.i18n.quick.storageUnavailable',
                ),
              })}
            </Callout>
          )}
          {box.draft !== null && box.text === '' && (
            <Callout tone="neutral">
              {t('capture.i18n.quick.draftKept')}{' '}
              <span dir="auto">
                {box.draft.slice(0, 80)}
                {box.draft.length > 80 ? '…' : ''}
              </span>{' '}
              <Button
                variant="ghost"
                onClick={() => setBox({ ...emptyBox, text: box.draft ?? '' })}
              >
                {t('capture.i18n.quick.reopen')}
              </Button>
            </Callout>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <TextField
              label={t('capture.i18n.quick.shortcut')}
              placeholder="mod+shift+j"
              value={shortcut}
              onChange={(e) => setShortcut(e.target.value)}
              hint={t('capture.i18n.quick.shortcutHint')}
            />
            <Button variant="secondary" onClick={tryShortcut}>
              {t('capture.i18n.quick.addShortcut')}
            </Button>
          </div>
          {conflict !== null && <Callout tone="warning">{conflict}</Callout>}
        </div>
      </div>
    </Panel>
  )
}
