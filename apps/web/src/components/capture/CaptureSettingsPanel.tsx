'use client'

/**
 * Settings → Capture (spec 17.07: CST-001 home, CST-002 destinations, and the CAP-010 diagnostics).
 *
 * The home lists each row with its value and one line of what it means. Destinations can be
 * pinned, renamed and dropped from memory; the share sheet reads the same preferences, so a pin
 * here changes the chips there. Diagnostics list the last twenty share attempts by kind, size and
 * code, never their content, and the report is text to copy that nothing uploads.
 *
 * Copy is English-only for now, like the other settings sections that have no strings yet.
 */
import { useEffect, useMemo, useState } from 'react'
import {
  diagnosticRow,
  recentAttempts,
  reportText,
  type Attempt,
} from '@learning-hub/core/capture/diagnostics'
import {
  pickerOrder,
  removeMemory,
  renameLabel,
  scopeOf,
  searchable,
} from '@learning-hub/core/capture/destination-settings'
import { resetPlan, row, type SettingRow } from '@learning-hub/core/capture/settings-home'
import { localOutboxStore } from '@/lib/capture-outbox-store'
import {
  destinationEntries,
  readDestinationPrefs,
  useDestinationPrefs,
  writeDestinationPrefs,
  type DestinationPrefs,
} from '@/lib/capture-destination-store'
import { apiGet } from '@/lib/transport'
import { CaptureMailPanel } from './CaptureMailPanel'
import { Button } from '@/ui/Button'
import { Panel } from '@/ui/Panel'

type Deck = { id: number; name: string }

/** The share outbox as attempts: kind, size and a code, with no content (CAP-010 rule 1). */
export function outboxAttempts(
  items: { clientId: string; path: string; body: unknown; state: string; tries: number }[],
): Attempt[] {
  return items.map((item) => ({
    id: item.clientId,
    kind: item.path,
    byteSize: JSON.stringify(item.body ?? '').length,
    timings: [],
    code: item.state === 'failed' ? `failed after ${item.tries}` : null,
  }))
}

export function CaptureSettingsPanel() {
  const prefs = useDestinationPrefs()
  const [decks, setDecks] = useState<Deck[]>([])
  const [loadFailed, setLoadFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [confirming, setConfirming] = useState<string | null>(null)
  const [resetting, setResetting] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let live = true
    apiGet<{ decks: Deck[] }>('/api/decks')
      .then((reply) => live && setDecks(reply.decks ?? []))
      .catch(() => live && setLoadFailed(true))
    void localOutboxStore.list().then((items) => live && setAttempts(outboxAttempts(items)))
    return () => {
      live = false
    }
  }, [])

  const entries = useMemo(() => destinationEntries(decks, prefs), [decks, prefs])
  const remembered = pickerOrder(entries.filter((entry) => entry.remembered))
  const forgotten = entries.filter((entry) => !entry.remembered)
  const found = query.trim() === '' ? [] : searchable(entries, query)

  const save = (next: DestinationPrefs, message: string) => {
    setNote(
      writeDestinationPrefs(next)
        ? message
        : 'This device could not store that change, so it applies to this visit only.',
    )
  }
  const update = (id: string, patch: Partial<DestinationPrefs[string]>) => {
    const current = readDestinationPrefs()
    return { ...current, [id]: { ...current[id], ...patch } }
  }

  const pinned = remembered.filter((entry) => entry.pinned).length
  const rows: SettingRow[] = [
    row(
      'destinations',
      `${remembered.length} remembered, ${pinned} pinned`,
      `Pinned destinations come first in the share sheet. Order is kept per ${scopeOf('order')}, pins per ${scopeOf('pinned')}.`,
    ),
    row(
      'diagnostics',
      `${recentAttempts(attempts).length} recent attempts`,
      'The list shows kind, size and result, never what you captured.',
    ),
  ]

  const labelChanges = Object.fromEntries(
    entries.flatMap((entry) => [
      [`pinned:${entry.id}`, String(entry.pinned)],
      [`label:${entry.id}`, entry.label],
      [`remembered:${entry.id}`, String(entry.remembered)],
    ]),
  )
  const defaults = Object.fromEntries(
    entries.flatMap((entry) => [
      [`pinned:${entry.id}`, 'false'],
      [`label:${entry.id}`, entry.pageTitle],
      [`remembered:${entry.id}`, 'true'],
    ]),
  )
  const plan = resetPlan(labelChanges, defaults)
  const report = reportText(attempts)

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
      <Panel title="Capture settings">
        <ul className="flex flex-col gap-2">
          {rows.map((entry) => (
            <li key={entry.key} data-testid={`capture-row-${entry.key}`}>
              <strong>{entry.key}</strong>: {entry.value}
              <p className="text-sm opacity-70">{entry.consequence}</p>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm opacity-70">
          A change applies to the next capture, not one in progress.
        </p>
        {note !== null && (
          <p role="status" className="mt-2 text-sm">
            {note}
          </p>
        )}
      </Panel>

      <CaptureMailPanel />

      <Panel title="Destinations">
        {loadFailed && <p role="alert">Could not load your decks.</p>}
        {!loadFailed && remembered.length === 0 && <p>No destinations yet.</p>}
        <ul className="flex flex-col gap-2">
          {remembered.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center gap-2">
              <input
                aria-label={`Label for ${entry.pageTitle}`}
                defaultValue={entry.label}
                className="rounded border px-2 py-1"
                onBlur={(event) => {
                  const next = renameLabel(entry, event.target.value).label
                  if (next !== entry.label && next !== '')
                    save(update(entry.id, { label: next }), 'Renamed. The deck title is unchanged.')
                }}
              />
              <Button
                variant="ghost"
                aria-pressed={entry.pinned}
                onClick={() =>
                  save(
                    update(entry.id, { pinned: !entry.pinned }),
                    entry.pinned ? 'Unpinned.' : 'Pinned.',
                  )
                }
              >
                {entry.pinned ? 'Unpin' : 'Pin'}
              </Button>
              {confirming === entry.id ? (
                <>
                  <span className="text-sm">
                    {removeMemory(entry).deletesItems === false &&
                      'This forgets the destination. Nothing is deleted.'}
                  </span>
                  <Button
                    onClick={() => {
                      setConfirming(null)
                      save(
                        update(entry.id, { forgotten: true }),
                        'Forgotten. You can still find it by search.',
                      )
                    }}
                  >
                    Forget
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirming(null)}>
                    Cancel
                  </Button>
                </>
              ) : (
                <Button variant="ghost" onClick={() => setConfirming(entry.id)}>
                  Forget
                </Button>
              )}
            </li>
          ))}
        </ul>

        <label className="mt-4 block text-sm">
          Find a destination
          <input
            aria-label="Find a destination"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="ms-2 rounded border px-2 py-1"
          />
        </label>
        <ul className="mt-2">
          {found.map((entry) => (
            <li key={entry.id} className="flex items-center gap-2">
              {entry.label}
              {!entry.remembered && (
                <Button
                  variant="ghost"
                  onClick={() => save(update(entry.id, { forgotten: false }), 'Remembered again.')}
                >
                  Remember again
                </Button>
              )}
            </li>
          ))}
        </ul>
        {forgotten.length > 0 && (
          <p className="mt-2 text-sm opacity-70">
            {forgotten.length} forgotten, still reachable by search.
          </p>
        )}

        {plan.changes.length > 0 && (
          <div className="mt-4">
            {!resetting ? (
              <Button variant="ghost" onClick={() => setResetting(true)}>
                Reset destinations
              </Button>
            ) : (
              <div role="group" aria-label="Reset destinations">
                <p className="text-sm">
                  This changes {plan.changes.length} values in this section only:
                </p>
                <ul className="text-sm">
                  {plan.changes.map((change) => (
                    <li key={change.key}>
                      {change.key}: {change.from} to {change.to}
                    </li>
                  ))}
                </ul>
                <Button
                  onClick={() => {
                    setResetting(false)
                    save({}, 'Destinations are back to their defaults.')
                  }}
                >
                  Reset
                </Button>
                <Button variant="ghost" onClick={() => setResetting(false)}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
        )}
      </Panel>

      <Panel title="Diagnostics">
        {attempts.length === 0 ? (
          <p>No attempts waiting or failed on this device.</p>
        ) : (
          <ul className="text-sm">
            {recentAttempts(attempts).map((attempt) => {
              const line = diagnosticRow(attempt)
              return (
                <li key={attempt.id}>
                  {line.kind}, {line.byteSize} bytes, {line.code ?? 'waiting'}
                </li>
              )
            })}
          </ul>
        )}
        <Button
          variant="ghost"
          onClick={() => {
            void navigator.clipboard?.writeText(report.text).then(() => setCopied(true))
          }}
        >
          Copy report
        </Button>
        {copied && <span role="status"> Copied. Nothing was uploaded.</span>}
      </Panel>
    </div>
  )
}
