'use client'

/**
 * TransportPanel — the copy-envelope / paste-result flow behind every AI
 * surface ("bring your own AI", works fully offline).
 *
 * Fetches the AI envelope for a feature from GET /api/ai/transport (large
 * payloads go through POST {feature, params}), shows it with a copy button,
 * and validates the pasted reply with POST {feature, result}. Also renders the
 * feature's manual mode steps when the user prefers no AI at all.
 */
import { useId, useRef, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ClipboardCopy, ClipboardPaste, Check } from 'lucide-react'

import { apiGet, apiSend } from '@/lib/transport'
import { localizedRecovery } from '@/lib/localized-failure'
import { reportWriteFailure } from '@/lib/write-failure'
import { useStoredSetting } from '@/lib/settings-store'
import {
  COPIED_TEXT_MS,
  copyStatusText,
  moreProblemsText,
  splitProblems,
  validationFailure,
  type CopyState,
} from '@/lib/transport-feedback'
import { useAppTranslator } from '@/lib/use-app-translator'
import { writeClipboardText } from '@/lib/clipboard'
import '@/ui/lane-catalogs/subsets/src-components--transport-panel'

interface AiStatus {
  provider: string
  configured: boolean
  features: { name: string; title: string; kind: string }[]
}

/** Manual-mode definition as served by /api/ai/transport (mirrors core's ManualMode). */
export interface ManualModeInfo {
  feature: string
  title: string
  summary: string
  steps: string[]
  rubric?: { key: string; label: string; hint: string }[]
}

interface TransportInfo {
  ok: boolean
  feature: string
  title: string
  kind: 'json' | 'text'
  envelope: { v: number; feature: string; system: string; prompt: string; schema?: string }
  manual: ManualModeInfo | null
  instructions?: string
  error?: string
}

interface TransportResult {
  ok: boolean
  kind?: 'json' | 'text'
  data?: unknown
  result?: string
  error?: string
}

/** GET /api/ai/transport without a feature: discovery + provider status. */
export function useAiStatus() {
  return useQuery<AiStatus>({
    queryKey: ['ai-status'],
    queryFn: () => apiGet<AiStatus>('/api/ai/transport'),
    staleTime: 30_000,
  })
}

/**
 * Copy with an honest outcome (TRP-003): a browser without the clipboard API, or a rejected write,
 * now says so instead of doing nothing at all.
 */
async function copyEnvelope(text: string, setState: (state: CopyState) => void): Promise<void> {
  const ok = await writeClipboardText(text)
  if (!ok) {
    setState('failed')
    return
  }
  setState('copied')
  setTimeout(() => setState(null), COPIED_TEXT_MS)
}

export function TransportPanel({
  feature,
  params,
  onValidated,
  defaultOpen = true,
}: {
  feature: string
  params?: Record<string, string | number | undefined>
  /** Called with the validated structured result (json) or text reply. */
  onValidated?: (data: unknown, kind: 'json' | 'text') => void
  /** Start expanded (default) or collapsed to just the header row. */
  defaultOpen?: boolean
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [open, setOpen] = useState(defaultOpen)
  const cleanParams: Record<string, string> = {}
  for (const [k, v] of Object.entries(params ?? {})) {
    if (v !== undefined && v !== null && String(v).trim() !== '') cleanParams[k] = String(v)
  }
  const big = JSON.stringify(cleanParams).length > 3000 // GET query strings have header-size limits

  const info = useQuery<TransportInfo>({
    queryKey: ['ai-transport', feature, cleanParams],
    queryFn: async () => {
      if (!big) {
        const qs = new URLSearchParams({ feature, ...cleanParams }).toString()
        return apiGet<TransportInfo>(`/api/ai/transport?${qs}`)
      }
      return apiSend<TransportInfo>('/api/ai/transport', 'POST', { feature, params: cleanParams })
    },
  })

  const [pasted, setPasted] = useState('')
  const [copyState, setCopyState] = useState<CopyState>(null)
  const [showSteps, setShowSteps] = useState(false)
  const pasteId = useId()
  const pasteRef = useRef<HTMLTextAreaElement>(null)

  const validate = useMutation({
    mutationFn: (result: string) =>
      apiSend<TransportResult>('/api/ai/transport', 'POST', { feature, result }),
    onSuccess: (r) => {
      if (r.ok && onValidated) onValidated(r.data ?? r.result, r.kind ?? 'text')
    },
    onError: (err) => {
      reportWriteFailure(err, 'failure.what.transportSetting')
      // A schema failure keeps the pasted text in the box and puts the cursor back in it (TRP-002).
      pasteRef.current?.focus()
    },
  })

  // The server's own sentence, which names the field and the problem, not "network error".
  const failure = validate.isError ? validationFailure(validate.error, t) : null
  const split = failure ? splitProblems(failure.text) : null

  if (info.isLoading) {
    return (
      <div role="status" className="text-xs text-tertiary">
        {t('transport.loading')}
      </div>
    )
  }
  if (info.isError || !info.data?.ok) {
    // The server's own sentence is English, and this panel speaks the reader's language: say what
    // failed from the classified failure, never the raw message (#6445). A read that never
    // answered also says what to do next; a server that answered `ok: false` already said why in
    // the envelope this panel cannot translate, so it keeps the catalog sentence alone.
    const loadFailure = info.isError
      ? `${t('transport.loadFailed')} ${localizedRecovery(info.error, t)}`
      : t('transport.loadFailed')
    return (
      <div role="status" className="text-xs text-status-warning-text">
        <span>{loadFailure}</span>
        {/* A server that answered `ok: false` gave its own reason, which is an answer and not a
            failed read; only a read that never answered gets the retry. */}
        {info.isError ? (
          <button
            type="button"
            className="ms-2 min-h-9 rounded-lg border border-current/30 px-2"
            onClick={() => void info.refetch()}
          >
            {t('transport.retry')}
          </button>
        ) : null}
      </div>
    )
  }

  const tp = info.data

  return (
    <div className="space-y-2 rounded-lg border border-neutral-200 p-3 text-sm dark:border-(--hub-border)">
      <div className="flex flex-wrap items-center gap-2">
        <span className="label mb-0">{t('transport.title', { title: tp.title })}</span>
        <button
          className="btn-ghost text-xs"
          onClick={() => void copyEnvelope(JSON.stringify(tp.envelope, null, 2), setCopyState)}
          title={t('transport.copyHint')}
        >
          {copyState === 'copied' ? (
            <Check className="h-3.5 w-3.5 text-status-success-text" />
          ) : (
            <ClipboardCopy className="h-3.5 w-3.5" />
          )}
          {t('transport.copy')}
        </button>
        {open && tp.manual && (
          <button
            className="btn-ghost text-xs"
            aria-expanded={showSteps}
            onClick={() => setShowSteps((v) => !v)}
          >
            {showSteps ? t('transport.manual.hide') : t('transport.manual.show')}
          </button>
        )}
        <button
          className="btn-ghost ms-auto text-xs"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? t('transport.prompt.hide') : t('transport.prompt.show')}
        </button>
      </div>

      {/* Copy outcome as text, in a polite live region, so a screen reader hears it (TRP-003). */}
      <div role="status" aria-live="polite" className="text-xs text-secondary">
        {copyStatusText(copyState, t)}
      </div>

      {open && (
        <>
          <pre
            aria-label={t('transport.promptLabel')}
            className="max-h-40 overflow-y-auto rounded bg-neutral-100 p-2 text-11 whitespace-pre-wrap text-neutral-600 dark:bg-(--hub-sunken) dark:text-secondary"
          >
            {tp.envelope.system}
            {'\n\n── user ──\n'}
            {tp.envelope.prompt}
          </pre>
          {tp.envelope.schema && (
            <p className="text-11 text-tertiary">
              {t('transport.schema')} <code>{tp.envelope.schema}</code>
            </p>
          )}

          <label htmlFor={pasteId} className="label mb-0 block">
            {t('transport.replyLabel')}
          </label>
          <textarea
            id={pasteId}
            ref={pasteRef}
            className="input min-h-20 text-xs"
            placeholder={t('transport.pastePlaceholder')}
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
          />
          <div className="flex items-center gap-2">
            <button
              className="btn text-xs"
              disabled={!pasted.trim() || validate.isPending}
              onClick={() => validate.mutate(pasted)}
            >
              <ClipboardPaste className="h-3.5 w-3.5" />{' '}
              {validate.isPending ? t('transport.validating') : t('transport.validate')}
            </button>
            {validate.data?.ok === true && (
              <span className="text-xs text-status-success-text">
                {validate.data.kind === 'json'
                  ? t('transport.validatedJson')
                  : t('transport.validated')}
              </span>
            )}
          </div>

          {/* Always in the DOM so the change is announced when it happens (TRP-002 rule 6). */}
          <div
            role="status"
            aria-live="polite"
            className="space-y-0.5 text-xs text-status-warning-text"
          >
            {failure ? (
              <>
                {split?.problems.map((problem) => (
                  <div key={problem}>{problem}</div>
                ))}
                {split && split.more > 0 && <div>{moreProblemsText(split.more, t)}</div>}
              </>
            ) : validate.data?.ok === false ? (
              <div dir="auto">{validate.data.error}</div>
            ) : null}
          </div>

          {showSteps && tp.manual && (
            <div className="space-y-1 text-xs text-faint">
              <div className="font-medium text-secondary">{tp.manual.title}</div>
              <p>{tp.manual.summary}</p>
              <ol className="list-decimal space-y-1 pl-5">
                {tp.manual.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>
          )}
        </>
      )}
    </div>
  )
}
