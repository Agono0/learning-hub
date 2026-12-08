'use client'

/**
 * The owner's embed settings (EMB-001, spec 14.10): who may frame the published
 * form — only the listed origins (the default) or anyone over HTTPS — and the
 * snippet to paste (EMB-002), offered once at least one origin is listed
 * (rule 5). The allow-list rule is stated next to the snippet, so an owner who
 * pastes it into an unlisted site knows why it fails (EMB-002 rule 8), and the
 * panel says that removing embedding takes effect on the next load (EMB-001
 * rule 8). A form that collects file uploads cannot be embedded; the reason is
 * shown, not just the refusal (rule 7).
 *
 * The same panel carries the per-question option (EMB-004): each question gets
 * its own snippet, a question that cannot be embedded alone says why (a
 * conditional one, or a file one), and the owner chooses whether the answer
 * page offers the full form afterwards (rule 4).
 */
import React, { useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { writeClipboardText } from '@/lib/clipboard'
import { Button, Callout, SelectField, TextArea, Toggle } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './forms-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'
import { LoadFailure } from '@/ui/LoadFailure'

/** One question's own embed state, as the settings route reports it. */
interface QuestionEmbed {
  id: string
  label: string
  embeddable: boolean
  refusal: 'question_gone' | 'file_upload' | 'conditional' | null
  snippet: string | null
}

interface EmbedState {
  mode: 'restricted' | 'anyone'
  origins: string[]
  hasFileUpload: boolean
  embeddable: boolean
  refusal: 'file_upload' | 'empty_list' | null
  frameAncestors: string
  snippet: string | null
  singleQuestionFullLink: boolean
  questions: QuestionEmbed[]
}

/** Why a question cannot be embedded alone, in the owner's words (rule 6, rule 7). */
function refusalKey(refusal: QuestionEmbed['refusal']): string {
  if (refusal === 'conditional') return 'l7.forms.embed.refusal.conditional'
  if (refusal === 'file_upload') return 'l7.forms.embed.refusal.file'
  return 'l7.forms.embed.refusal.other'
}

export function FormEmbedPanel({ formId }: { formId: string }) {
  const { t, dir } = useAppTranslator()
  const [state, setState] = useState<EmbedState | null>(null)
  const [mode, setMode] = useState<'restricted' | 'anyone'>('restricted')
  const [origins, setOrigins] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  // The embed read that did not happen, as the error itself, so `LoadFailure` owns the sentence,
  // the tone and the retry. `error` stays the write path's string.
  const [loadError, setLoadError] = useState<unknown>(null)
  // A read that failed offers a retry; the effect is the only place the request is made, so the
  // retry asks for it again rather than repeating the call here.
  const [readAgain, setReadAgain] = useState(0)
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  // Which snippet was copied last, so one question's button does not light up
  // the whole form's copy button and vice versa.
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [copyFailedId, setCopyFailedId] = useState<string | null>(null)
  const [fullLink, setFullLink] = useState(true)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    // `readAgain` is the retry trigger: read here so a retry re-runs this read.
    void readAgain
    let live = true
    apiGet<{ embed: EmbedState }>(`/api/forms/${formId}/embed`).then(
      ({ embed }) => {
        if (!live) return
        setState(embed)
        setMode(embed.mode)
        setOrigins(embed.origins.join('\n'))
        setFullLink(embed.singleQuestionFullLink)
        setLoadError(null)
      },
      (e) => {
        if (!live) return
        setLoadError(e)
      },
    )
    return () => {
      live = false
    }
  }, [formId, readAgain])

  async function save(event: React.FormEvent) {
    event.preventDefault()
    // The PATCH sends `origins` as the textarea's lines, and an empty textarea
    // sends an empty list. Before the read lands (or after it failed) that list
    // is not the owner's: saving would clear the allow-list they cannot see.
    if (!state) return
    setBusy(true)
    setMessage('')
    setError('')
    try {
      const { embed } = await apiSend<{ embed: EmbedState }>(
        `/api/forms/${formId}/embed`,
        'PATCH',
        {
          mode,
          origins: origins
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
          // EMB-004 rule 4: the switch that decides whether a single-question
          // answer offers the rest of the form.
          singleQuestionFullLink: fullLink,
        },
      )
      setState(embed)
      setFullLink(embed.singleQuestionFullLink)
      setMessage(t('l7.forms.embed.saved'))
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }

  async function copySnippet() {
    if (!state?.snippet) return
    // The copy button copies exactly the text shown (EMB-002 rule 5).
    const ok = await writeClipboardText(state.snippet)
    setCopied(ok)
    setCopyFailed(!ok)
    setTimeout(() => {
      setCopied(false)
      setCopyFailed(false)
    }, 2000)
  }

  async function copyQuestion(question: QuestionEmbed) {
    if (!question.snippet) return
    const ok = await writeClipboardText(question.snippet)
    setCopiedId(ok ? question.id : null)
    setCopyFailedId(ok ? null : question.id)
    setTimeout(() => {
      setCopiedId(null)
      setCopyFailedId(null)
    }, 2000)
  }

  return (
    <form onSubmit={save} aria-labelledby="fe-title" dir={dir} className="space-y-4">
      <h2 id="fe-title" className="text-lg font-semibold">
        {t('l7.forms.embed.title')}
      </h2>
      {loadError ? (
        <LoadFailure
          error={loadError}
          what="failure.what.this"
          onRetry={() => setReadAgain((n) => n + 1)}
        />
      ) : null}
      {error ? <Callout tone="danger">{error}</Callout> : null}
      {message ? <Callout tone="success">{message}</Callout> : null}
      {state?.hasFileUpload ? (
        <Callout tone="warning">{t('l7.forms.embed.fileUpload')}</Callout>
      ) : null}

      <fieldset className="panel min-w-0 space-y-3" disabled={!state}>
        <legend className="font-semibold">{t('l7.forms.embed.who.title')}</legend>
        <SelectField
          label={t('l7.forms.embed.mode.label')}
          value={mode}
          onChange={(e) => setMode(e.target.value as typeof mode)}
          hint={t('l7.forms.embed.mode.hint')}
        >
          <option value="restricted">{t('l7.forms.embed.mode.restricted')}</option>
          <option value="anyone">{t('l7.forms.embed.mode.anyone')}</option>
        </SelectField>
        {mode === 'restricted' ? (
          <TextArea
            label={t('l7.forms.embed.origins.label')}
            value={origins}
            onChange={(e) => setOrigins(e.target.value)}
            placeholder={'https://school.example\nhttps://district.example'}
            hint={t('l7.forms.embed.origins.hint')}
          />
        ) : null}
      </fieldset>

      <Button type="submit" disabled={busy || !state || state.hasFileUpload}>
        {busy ? t('l7.forms.embed.saving') : t('l7.forms.embed.save')}
      </Button>

      {state?.snippet ? (
        <fieldset className="panel min-w-0 space-y-3">
          <legend className="font-semibold">{t('l7.forms.embed.snippet.title')}</legend>
          <p className="text-sm">{t('l7.forms.embed.snippet.body')}</p>
          {/* The code reads left to right whatever the interface direction (EMB-002, RTL note). */}
          <pre
            className="overflow-x-auto rounded border border-subtle p-3 text-xs"
            dir="ltr"
            data-testid="embed-snippet"
          >
            {state.snippet}
          </pre>
          <Button type="button" variant="ghost" onClick={copySnippet}>
            {copied
              ? t('l7.forms.embed.copied')
              : copyFailed
                ? t('clipboard.copyFailed')
                : t('l7.forms.embed.copy')}
          </Button>
        </fieldset>
      ) : (
        <p className="text-sm text-tertiary">
          {state?.refusal === 'empty_list' ? t('l7.forms.embed.snippet.emptyList') : null}
        </p>
      )}

      {state && state.questions.length > 0 ? (
        <fieldset className="panel min-w-0 space-y-3">
          <legend className="font-semibold">{t('l7.forms.embed.single.title')}</legend>
          <p className="text-sm">{t('l7.forms.embed.single.body')}</p>
          <Toggle
            checked={fullLink}
            onChange={setFullLink}
            label={t('l7.forms.embed.single.fullLink')}
            description={t('l7.forms.embed.single.fullLink.hint')}
          />
          <ul className="space-y-3">
            {state.questions.map((question) => (
              <li key={question.id} className="space-y-2 rounded border border-subtle p-3">
                <p className="font-medium" dir="auto">
                  {question.label}
                </p>
                {question.snippet ? (
                  <>
                    {/* The code reads left to right whatever the interface direction. */}
                    <pre
                      className="overflow-x-auto rounded border border-subtle p-3 text-xs"
                      dir="ltr"
                      data-testid={`embed-question-snippet-${question.id}`}
                    >
                      {question.snippet}
                    </pre>
                    <Button type="button" variant="ghost" onClick={() => copyQuestion(question)}>
                      {copiedId === question.id
                        ? t('l7.forms.embed.copied')
                        : copyFailedId === question.id
                          ? t('clipboard.copyFailed')
                          : t('l7.forms.embed.copyQuestion')}
                    </Button>
                  </>
                ) : (
                  <p className="text-sm text-tertiary">{t(refusalKey(question.refusal))}</p>
                )}
              </li>
            ))}
          </ul>
        </fieldset>
      ) : null}
    </form>
  )
}
