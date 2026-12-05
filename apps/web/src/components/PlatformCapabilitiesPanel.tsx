'use client'

/**
 * Platform capabilities (spec 25, T4). What this device's platform layer will do, stated by the
 * rules that decide it, with a bench under each section for the values a person types.
 *
 * The statements come from `GET /api/platform/capabilities`, which composes the same core rule
 * modules the app runs: the form factor and OS come from the user agent, the language and region
 * from Accept-Language, the notification permission and badge support from the browser, and the due
 * count from the database. The bench under each section posts one what-if value and shows the
 * rule's own answer, so a person can see what happens before anything is saved.
 *
 * Nothing here writes: the previews are the rules asked a question.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Gauge, RefreshCw } from 'lucide-react'
import { Badge, Button, Callout, Skeleton } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { loadFailureText } from '@/lib/load-failure'

interface CapabilityItem {
  id: string
  title: string
  statement: string
  detail?: string
}

interface CapabilitySection {
  id: string
  title: string
  summary: string
  items: CapabilityItem[]
}

interface CapabilityEnvelope {
  ok: boolean
  report: { sections: CapabilitySection[] }
  input: { formFactor: string; os: string; dueCount: number; permission: string }
}

type Permission = 'granted' | 'denied' | 'not-asked'

function browserPermission(): Permission {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'not-asked'
  const value = Notification.permission
  return value === 'granted' || value === 'denied' ? value : 'not-asked'
}

function badgeSupport(): boolean {
  if (typeof navigator === 'undefined') return false
  return 'setAppBadge' in navigator
}

/** One labelled bench row: an input, a button, and the rule's answer once asked. */
function Bench({
  label,
  children,
  onRun,
  result,
}: {
  label: string
  children: React.ReactNode
  onRun: () => void
  result: string | null
}) {
  return (
    <div className="mt-3 rounded-lg border border-(--ac-soft)/70 p-3">
      <p className="text-xs font-medium uppercase tracking-wider text-tertiary">{label}</p>
      <div className="mt-2 flex flex-wrap items-end gap-2">
        {children}
        <Button size="sm" variant="secondary" onClick={onRun}>
          Check
        </Button>
      </div>
      {result ? <p className="mt-2 font-mono text-xs text-secondary">{result}</p> : null}
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  min,
  max,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  min?: number
  max?: number
}) {
  return (
    <label className="flex flex-col gap-1 text-xs text-tertiary">
      {label}
      <input
        className="w-28 rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 text-sm"
        type={type}
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

export function PlatformCapabilitiesPanel() {
  const [data, setData] = useState<CapabilityEnvelope | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Bench state, one row per section.
  const [idleMinutes, setIdleMinutes] = useState('10')
  const [idleFor, setIdleFor] = useState('15')
  const [failures, setFailures] = useState('3')
  const [secretText, setSecretText] = useState('token=sk_abcdefghijklmnop')
  const [url, setUrl] = useState('https://example.com/lesson')
  const [timeText, setTimeText] = useState('٧:٣٠')
  const [dateFirst, setDateFirst] = useState('3')
  const [dateSecond, setDateSecond] = useState('4')
  const [pages, setPages] = useState('120')
  const [posts, setPosts] = useState('6')
  const [due, setDue] = useState('12')
  const [markup, setMarkup] = useState('<b>Bold</b> text with a <script>run()</script> tag')
  const [answers, setAnswers] = useState<Record<string, string>>({})

  const load = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        permission: browserPermission(),
        badges: badgeSupport() ? '1' : '0',
      })
      const result = await apiGet<CapabilityEnvelope>(
        `/api/platform/capabilities?${params.toString()}`,
      )
      setData(result)
      setDue(String(result.input.dueCount))
    } catch (err) {
      setError(loadFailureText(err, 'this'))
      setData(null)
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const ask = useCallback(async (key: string, body: Record<string, unknown>) => {
    try {
      const result = await apiSend<Record<string, unknown>>(
        '/api/platform/capabilities',
        'POST',
        body,
      )
      const value = result[key]
      setAnswers((prev) => ({ ...prev, [key]: JSON.stringify(value) }))
    } catch (err) {
      setAnswers((prev) => ({
        ...prev,
        [key]: err instanceof Error ? `error: ${err.message}` : 'error',
      }))
    }
  }, [])

  const sections = useMemo(() => data?.report.sections ?? [], [data])

  if (error) {
    return (
      <Callout tone="warning" title="The capability report is not available">
        <p dir="auto" className="text-sm">
          {error}
        </p>
        <p className="mt-1 text-sm text-tertiary">
          This is the report the screen reads from the app server. Nothing else on the page depends
          on it, so the rest of Settings still works.
        </p>
        <Button size="sm" variant="secondary" className="mt-2" onClick={() => void load()}>
          Try again
        </Button>
      </Callout>
    )
  }

  if (busy || !data) {
    return (
      <section className="space-y-3" aria-busy>
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </section>
    )
  }

  return (
    <section className="space-y-4" aria-labelledby="platform-capabilities-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="platform-capabilities-heading"
            className="flex items-center gap-2 text-lg font-semibold"
          >
            <Gauge aria-hidden className="size-5 text-tertiary" />
            What this device does
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-tertiary">
            Every line below is the answer of the rule the app runs on this device:{' '}
            {data.input.formFactor} on {data.input.os}, notifications {data.input.permission},{' '}
            {data.input.dueCount} cards due.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => void load()}>
          <RefreshCw aria-hidden className="size-4" />
          Re-read
        </Button>
      </div>

      {sections.map((section) => (
        <article key={section.id} className="panel space-y-3 p-4">
          <header>
            <h3 className="text-sm font-semibold">{section.title}</h3>
            <p className="mt-1 text-sm text-tertiary">{section.summary}</p>
          </header>
          <dl className="space-y-2">
            {section.items.map((item) => (
              <div key={item.id} className="panel-inset p-3">
                <dt className="text-xs font-medium uppercase tracking-wider text-tertiary">
                  {item.title}
                </dt>
                <dd className="mt-1 text-sm">{item.statement}</dd>
                {item.detail ? <dd className="mt-1 text-xs text-tertiary">{item.detail}</dd> : null}
              </div>
            ))}
          </dl>

          {section.id === 'lock' ? (
            <Bench
              label="Try the lock rules"
              onRun={() =>
                void ask('lock', {
                  idleTimeoutMinutes: Number(idleMinutes),
                  idleForMs: Number(idleFor) * 60_000,
                  failures: Number(failures),
                  backgroundDelayMs: 60_000,
                  backgroundedForMs: 0,
                  deviceIntegrity: 'unmodified',
                })
              }
              result={answers.lock ?? null}
            >
              <Field
                label="Idle minutes"
                value={idleMinutes}
                onChange={setIdleMinutes}
                type="number"
                min={1}
                max={60}
              />
              <Field
                label="Idle for (min)"
                value={idleFor}
                onChange={setIdleFor}
                type="number"
                min={0}
              />
              <Field
                label="Failed unlocks"
                value={failures}
                onChange={setFailures}
                type="number"
                min={0}
              />
            </Bench>
          ) : null}

          {section.id === 'security' ? (
            <>
              <Bench
                label="Check text for a secret"
                onRun={() => void ask('redaction', { action: 'redact', text: secretText })}
                result={answers.redaction ?? null}
              >
                <input
                  className="w-72 rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 text-sm"
                  value={secretText}
                  onChange={(event) => setSecretText(event.target.value)}
                  aria-label="Text to check"
                  lang="en"
                />
              </Bench>
              <Bench
                label="Where a link opens"
                onRun={() => void ask('navigation', { action: 'navigation', url })}
                result={answers.navigation ?? null}
              >
                <input
                  className="w-72 rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 text-sm"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  aria-label="Link to check"
                  lang="en"
                />
              </Bench>
            </>
          ) : null}

          {section.id === 'locale' ? (
            <>
              <Bench
                label="Read a typed time"
                onRun={() =>
                  void ask('time', {
                    action: 'time',
                    text: timeText,
                    localeUses12Hour: true,
                  })
                }
                result={answers.time ?? null}
              >
                <input
                  className="w-32 rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 text-sm"
                  value={timeText}
                  onChange={(event) => setTimeText(event.target.value)}
                  aria-label="Typed time"
                  lang="en"
                />
              </Bench>
              <Bench
                label="Read an ambiguous date"
                onRun={() =>
                  void ask('date', {
                    action: 'date',
                    first: Number(dateFirst),
                    second: Number(dateSecond),
                  })
                }
                result={answers.date ?? null}
              >
                <Field
                  label="First"
                  value={dateFirst}
                  onChange={setDateFirst}
                  type="number"
                  min={1}
                  max={31}
                />
                <Field
                  label="Second"
                  value={dateSecond}
                  onChange={setDateSecond}
                  type="number"
                  min={1}
                  max={31}
                />
              </Bench>
            </>
          ) : null}

          {section.id === 'print' ? (
            <Bench
              label="Plan a PDF"
              onRun={() => void ask('print', { action: 'print', pageCount: Number(pages) })}
              result={answers.print ?? null}
            >
              <Field label="Pages" value={pages} onChange={setPages} type="number" min={1} />
            </Bench>
          ) : null}

          {section.id === 'notifications' ? (
            <>
              <Bench
                label="Would a notification post now?"
                onRun={() =>
                  void ask('delivery', {
                    action: 'delivery',
                    cls: 'sharing',
                    postsInLastHour: Number(posts),
                  })
                }
                result={answers.delivery ?? null}
              >
                <Field
                  label="Posted this hour"
                  value={posts}
                  onChange={setPosts}
                  type="number"
                  min={0}
                />
              </Bench>
              <Bench
                label="Badge for a due count"
                onRun={() => void ask('badge', { action: 'badge', dueCount: Number(due) })}
                result={answers.badge ?? null}
              >
                <Field label="Due cards" value={due} onChange={setDue} type="number" min={0} />
              </Bench>
            </>
          ) : null}

          {section.id === 'input' ? (
            <Bench
              label="Paste markup into a plain-text field"
              onRun={() => void ask('paste', { action: 'paste', markup })}
              result={answers.paste ?? null}
            >
              <input
                className="w-72 rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 text-sm"
                value={markup}
                onChange={(event) => setMarkup(event.target.value)}
                aria-label="Markup to paste"
                lang="en"
              />
            </Bench>
          ) : null}
        </article>
      ))}

      <p className="flex items-center gap-2 text-xs text-tertiary">
        <Badge tone="neutral">read only</Badge>
        The bench asks the rules; it saves nothing and sends nothing anywhere else.
      </p>
    </section>
  )
}
