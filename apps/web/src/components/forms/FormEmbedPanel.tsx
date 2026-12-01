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
 */
import React, { useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { Button, Callout, SelectField, TextArea } from '@/ui'

interface EmbedState {
  mode: 'restricted' | 'anyone'
  origins: string[]
  hasFileUpload: boolean
  embeddable: boolean
  refusal: 'file_upload' | 'empty_list' | null
  frameAncestors: string
  snippet: string | null
}

export function FormEmbedPanel({ formId }: { formId: string }) {
  const [state, setState] = useState<EmbedState | null>(null)
  const [mode, setMode] = useState<'restricted' | 'anyone'>('restricted')
  const [origins, setOrigins] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let live = true
    apiGet<{ embed: EmbedState }>(`/api/forms/${formId}/embed`).then(
      ({ embed }) => {
        if (!live) return
        setState(embed)
        setMode(embed.mode)
        setOrigins(embed.origins.join('\n'))
      },
      (e) => setError(e instanceof Error ? e.message : 'The embed settings could not be loaded'),
    )
    return () => {
      live = false
    }
  }, [formId])

  async function save(event: React.FormEvent) {
    event.preventDefault()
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
        },
      )
      setState(embed)
      setMessage('Saved. The change takes effect on the next load of the embedded page.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The embed settings could not be saved')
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

      <fieldset className="panel space-y-3">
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

      <Button type="submit" disabled={busy || state?.hasFileUpload}>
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
    </form>
  )
}
