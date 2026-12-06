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
import { Button, Callout, SelectField, TextArea, Toggle } from '@/ui'
import { writeFailureText } from '@/lib/write-failure'
import { loadFailureText } from '@/lib/load-failure'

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
function refusalReason(refusal: QuestionEmbed['refusal']): string {
  if (refusal === 'conditional')
    return 'This question only shows when an earlier answer calls for it, so an embed could sometimes have nothing to ask. Embed the full form instead.'
  if (refusal === 'file_upload')
    return 'This question asks for a file, and an upload does not work reliably inside a frame on another site.'
  return 'This question cannot be embedded on its own.'
}

export function FormEmbedPanel({ formId }: { formId: string }) {
  const [state, setState] = useState<EmbedState | null>(null)
  const [mode, setMode] = useState<'restricted' | 'anyone'>('restricted')
  const [origins, setOrigins] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  // Which snippet was copied last, so one question's button does not light up
  // the whole form's copy button and vice versa.
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [fullLink, setFullLink] = useState(true)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let live = true
    apiGet<{ embed: EmbedState }>(`/api/forms/${formId}/embed`).then(
      ({ embed }) => {
        if (!live) return
        setState(embed)
        setMode(embed.mode)
        setOrigins(embed.origins.join('\n'))
        setFullLink(embed.singleQuestionFullLink)
      },
      (e) => setError(loadFailureText(e, 'failure.what.this')),
    )
    return () => {
      live = false
    }
  }, [formId])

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
      setMessage('Saved. The change takes effect on the next load of the embedded page.')
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }

  async function copySnippet() {
    if (!state?.snippet) return
    // The copy button copies exactly the text shown (EMB-002 rule 5).
    await navigator.clipboard.writeText(state.snippet)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function copyQuestion(question: QuestionEmbed) {
    if (!question.snippet) return
    await navigator.clipboard.writeText(question.snippet)
    setCopiedId(question.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <form onSubmit={save} aria-labelledby="fe-title" className="space-y-4">
      <h2 id="fe-title" className="text-lg font-semibold">
        Embed this form
      </h2>
      {error ? <Callout tone="danger">{error}</Callout> : null}
      {message ? <Callout tone="success">{message}</Callout> : null}
      {state?.hasFileUpload ? (
        <Callout tone="warning">
          This form collects file uploads, so embedding is off: the upload permission prompt is
          unreliable inside a frame on someone else's site.
        </Callout>
      ) : null}

      <fieldset className="panel space-y-3" disabled={!state}>
        <legend className="font-semibold">Who may embed</legend>
        <SelectField
          label="Embedding"
          value={mode}
          onChange={(e) => setMode(e.target.value as typeof mode)}
          hint="The app itself never allows framing; only the published form's embed page does, and only for the origins you name."
        >
          <option value="restricted">Only the origins I list</option>
          <option value="anyone">Anyone over HTTPS</option>
        </SelectField>
        {mode === 'restricted' ? (
          <TextArea
            label="Allowed origins, one per line"
            value={origins}
            onChange={(e) => setOrigins(e.target.value)}
            placeholder={'https://school.example\nhttps://district.example'}
            hint="An origin is a scheme and a host only: no path, no wildcard. An empty list means nobody may embed, and no snippet is offered."
          />
        ) : null}
      </fieldset>

      <Button type="submit" disabled={busy || !state || state.hasFileUpload}>
        {busy ? 'Saving…' : 'Save embed settings'}
      </Button>

      {state?.snippet ? (
        <fieldset className="panel space-y-3">
          <legend className="font-semibold">The snippet</legend>
          <p className="text-sm">
            Paste this into a page on an allowed origin. On any other site the frame refuses to
            load. The snippet carries no key and no token; the form is public or it is not
            embeddable.
          </p>
          {/* The code reads left to right whatever the interface direction (EMB-002, RTL note). */}
          <pre
            className="overflow-x-auto rounded border border-subtle p-3 text-xs"
            dir="ltr"
            data-testid="embed-snippet"
          >
            {state.snippet}
          </pre>
          <Button type="button" variant="ghost" onClick={copySnippet}>
            {copied ? 'Copied' : 'Copy snippet'}
          </Button>
        </fieldset>
      ) : (
        <p className="text-sm text-tertiary">
          {state?.refusal === 'empty_list'
            ? 'List at least one origin to get the embed snippet.'
            : null}
        </p>
      )}

      {state && state.questions.length > 0 ? (
        <fieldset className="panel space-y-3">
          <legend className="font-semibold">One question on its own</legend>
          <p className="text-sm">
            Each question below can be embedded alone. Its answer lands in this same form and is
            marked as a single-question answer, so it is counted apart from whole responses.
          </p>
          <Toggle
            checked={fullLink}
            onChange={setFullLink}
            label="Offer the full form after the answer"
            description="A person who answered one question gets a link to the rest of the form."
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
                      {copiedId === question.id ? 'Copied' : 'Copy this question'}
                    </Button>
                  </>
                ) : (
                  <p className="text-sm text-tertiary">{refusalReason(question.refusal)}</p>
                )}
              </li>
            ))}
          </ul>
        </fieldset>
      ) : null}
    </form>
  )
}
