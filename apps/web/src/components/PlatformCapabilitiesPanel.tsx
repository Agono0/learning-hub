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
import { Badge, Button, Skeleton } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { LoadFailure } from '@/ui/LoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatAppNumber } from '@/lib/format'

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
  const t = useAppTranslator().t
  return (
    <div className="mt-3 rounded-lg border border-(--ac-soft)/70 p-3">
      <p className="text-xs font-medium uppercase tracking-wider text-tertiary">{label}</p>
      <div className="mt-2 flex flex-wrap items-end gap-2">
        {children}
        <Button size="sm" variant="secondary" onClick={onRun}>
          {t('platform.caps.ask')}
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
  const t = useAppTranslator().t
  const [data, setData] = useState<CapabilityEnvelope | null>(null)
  const [error, setError] = useState<{ cause: unknown } | null>(null)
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
      setError({ cause: err })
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
    return <LoadFailure error={error.cause} what="failure.what.this" onRetry={() => void load()} />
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
            {t('platform.caps.title')}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-tertiary">
            {t('platform.caps.preamble')} {data.input.formFactor}{' '}
            {t('platform.caps.runningOn')} {data.input.os},{' '}
            {t('platform.caps.notifications')} {data.input.permission},{' '}
            {formatAppNumber(data.input.dueCount)} {t('platform.caps.cardsDue')}.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => void load()}>
          <RefreshCw aria-hidden className="size-4" />
          {t('platform.caps.reread')}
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
              label={t('platform.caps.bench.lock')}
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
                label={t('platform.caps.field.idleMinutes')}
                value={idleMinutes}
                onChange={setIdleMinutes}
                type="number"
                min={1}
                max={60}
              />
              <Field
                label={t('platform.caps.field.idleFor')}
                value={idleFor}
                onChange={setIdleFor}
                type="number"
                min={0}
              />
              <Field
                label={t('platform.caps.field.failedUnlocks')}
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
                label={t('platform.caps.bench.secret')}
                onRun={() => void ask('redaction', { action: 'redact', text: secretText })}
                result={answers.redaction ?? null}
              >
                <input
                  className="w-72 rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 text-sm"
                  value={secretText}
                  onChange={(event) => setSecretText(event.target.value)}
                  aria-label={t('c6.platform.capabilities.text.aria')}
                />
              </Bench>
              <Bench
                label={t('platform.caps.bench.navigation')}
                onRun={() => void ask('navigation', { action: 'navigation', url })}
                result={answers.navigation ?? null}
              >
                <input
                  className="w-72 rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 text-sm"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  aria-label={t('c6.platform.links.link.aria')}
                />
              </Bench>
            </>
          ) : null}

          {section.id === 'locale' ? (
            <>
              <Bench
                label={t('platform.caps.bench.time')}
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
                  aria-label={t('c6.platform.capabilities.typedTime.aria')}
                />
              </Bench>
              <Bench
                label={t('platform.caps.bench.date')}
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
                  label={t('platform.caps.field.first')}
                  value={dateFirst}
                  onChange={setDateFirst}
                  type="number"
                  min={1}
                  max={31}
                />
                <Field
                  label={t('platform.caps.field.second')}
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
              label={t('platform.caps.bench.print')}
              onRun={() => void ask('print', { action: 'print', pageCount: Number(pages) })}
              result={answers.print ?? null}
            >
              <Field
                label={t('platform.caps.field.pages')}
                value={pages}
                onChange={setPages}
                type="number"
                min={1}
              />
            </Bench>
          ) : null}

          {section.id === 'notifications' ? (
            <>
              <Bench
                label={t('platform.caps.bench.notification')}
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
                  label={t('platform.caps.field.postedThisHour')}
                  value={posts}
                  onChange={setPosts}
                  type="number"
                  min={0}
                />
              </Bench>
              <Bench
                label={t('platform.caps.bench.badge')}
                onRun={() => void ask('badge', { action: 'badge', dueCount: Number(due) })}
                result={answers.badge ?? null}
              >
                <Field
                  label={t('platform.caps.field.dueCards')}
                  value={due}
                  onChange={setDue}
                  type="number"
                  min={0}
                />
              </Bench>
            </>
          ) : null}

          {section.id === 'input' ? (
            <Bench
              label={t('platform.caps.bench.paste')}
              onRun={() => void ask('paste', { action: 'paste', markup })}
              result={answers.paste ?? null}
            >
              <input
                className="w-72 rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 text-sm"
                value={markup}
                onChange={(event) => setMarkup(event.target.value)}
                aria-label={t('c6.platform.capabilities.markup.aria')}
              />
            </Bench>
          ) : null}
        </article>
      ))}

      <p className="flex items-center gap-2 text-xs text-tertiary">
        <Badge tone="neutral">{t('platform.caps.readOnly')}</Badge>
        {t('platform.caps.benchNote')}
      </p>
    </section>
  )
}
