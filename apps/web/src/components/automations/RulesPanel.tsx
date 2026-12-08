'use client'
/**
 * Automation rules (AUE-001, AUE-009). Lists rules with their state and recent runs, and a
 * small builder for one trigger, one optional condition and one action. The builder never
 * saves an enabled rule: a new rule starts off, and "Test with a sample" runs the server's
 * dry run so the author sees what would happen before turning it on.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { formatAppClock } from '@/lib/format'
import type { Translator } from '@learning-hub/core/i18n/index'
import {
  Badge,
  Button,
  Callout,
  EmptyState,
  SelectField,
  Sheet,
  TextArea,
  TextField,
  Toggle,
} from '@/ui'
import { useConfirm } from '@/components/ui/use-confirm'
import { fetchAutomationUsage, runsFor, type AutomationUsageView } from '@/lib/automation-usage-api'
import { instantiateTemplate } from '@learning-hub/core/automations'
import {
  l7,
  L7Error,
  type DateSourceView,
  type BackfillPreviewView,
  type DryRunView,
  type RuleTemplateView,
  type RuleView,
  type RunStepView,
  type RunView,
  type UpcomingView,
} from '@/lib/l7-api'
import './automations-lane-catalogs'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'

const RUN_TONE: Record<string, 'success' | 'danger' | 'warning' | 'neutral'> = {
  success: 'success',
  failed: 'danger',
  partial: 'warning',
  retrying: 'warning',
  running: 'neutral',
}

export function RulesPanel({
  t,
  workspaceId,
}: {
  t: Translator['t']
  /** The workspace whose rules, endpoints or keys this panel shows. */
  workspaceId: string
}) {
  const [rules, setRules] = useState<RuleView[] | null>(null)
  const [error, setError] = useState(false)
  const [open, setOpen] = useState(false)
  const [templatesOpen, setTemplatesOpen] = useState(false)
  // The backfill offer for the rule just enabled, when it has a history to meet (ARH-001).
  const [backfillRule, setBackfillRule] = useState<RuleView | null>(null)
  const [runs, setRuns] = useState<Record<string, RunView[]>>({})
  const [upcoming, setUpcoming] = useState<Record<string, UpcomingView>>({})
  const { ask, confirmDialog } = useConfirm()
  // Runs this month per rule and the enable cap, from the one usage response (AUE-009 rule 9).
  const [usage, setUsage] = useState<AutomationUsageView | null>(null)
  // The plan's count cap said no to the last switch-on: which refusal, and the numbers it named.
  const [enableRefusal, setEnableRefusal] = useState<string | null>(null)

  const load = useCallback(() => {
    setError(false)
    l7.rules(workspaceId).then(setRules, () => setError(true))
    // The counts are an extra: a failed usage read leaves the list as it was, with no counts.
    fetchAutomationUsage(workspaceId).then(setUsage, () => setUsage(null))
  }, [])
  useEffect(load, [load])

  const toggle = async (r: RuleView, enabled: boolean) => {
    setEnableRefusal(null)
    try {
      await l7.setRuleEnabled(workspaceId, r.id, enabled)
      load()
      // Enabling arms future triggers only; history is a separate, confirmed act (ARH-001
      // rule 1). Offer the counted backfill when this rule can meet it.
      if (enabled && r.triggerKind === 'form_submitted') setBackfillRule(r)
    } catch (err) {
      // The plan's count cap is a stated refusal, not a failure: say which rule limit it was and
      // how many are on, so the person knows to turn one off (ACL-001).
      if (
        err instanceof L7Error &&
        err.status === 409 &&
        (err.code === 'automation_limit' || err.code === 'limit_unreadable')
      ) {
        // The numbers come from the usage read below, so the line and the counter agree.
        setEnableRefusal(err.code)
        load()
        return
      }
      setError(true)
    }
  }
  const remove = async (r: RuleView) => {
    if (
      !(await ask({
        title: t('l7.rules.delete.title'),
        description: t('l7.rules.delete.body'),
        confirmLabel: t('l7.common.delete'),
        cancelLabel: t('l7.common.cancel'),
        destructive: true,
      }))
    )
      return
    await l7.deleteRule(workspaceId, r.id).catch(() => setError(true))
    load()
  }
  const showUpcoming = async (r: RuleView) => {
    const view = await l7.upcoming(workspaceId, r.id).catch(() => ({ zone: null, fires: [] }))
    setUpcoming((m) => ({ ...m, [r.id]: view }))
  }
  const [runsFailed, setRunsFailed] = useState<Record<string, unknown>>({})
  const showRuns = async (r: RuleView) => {
    try {
      const list = await l7.runs(workspaceId, r.id)
      setRuns((m) => ({ ...m, [r.id]: list }))
      setRunsFailed((m) => {
        const next = { ...m }
        delete next[r.id]
        return next
      })
    } catch (err) {
      // A failed read used to arrive as an empty list, and the row then said there were no runs.
      setRunsFailed((m) => ({ ...m, [r.id]: err }))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={() => setTemplatesOpen(true)}>
          {t('l7.templates.new')}
        </Button>
        <Button onClick={() => setOpen(true)}>{t('l7.rules.new')}</Button>
      </div>
      {error && <Callout tone="danger">{t('l7.common.error')}</Callout>}
      {enableRefusal && (
        <Callout tone="warning">
          <span data-testid="automation-enable-refusal">
            {enableRefusal === 'automation_limit'
              ? t('automation.usage.enableRefused', {
                  count: usage?.enabled?.count ?? 0,
                  cap: usage?.enabled?.cap ?? 0,
                })
              : t('automation.usage.enableUnreadable')}
          </span>
        </Callout>
      )}
      {usage && !usage.enabled.unreadable && enableRefusal === null && (
        <p className="text-sm text-tertiary" data-testid="automation-enabled-count">
          {usage.enabled.cap === null
            ? t('automation.usage.enabledUncapped', { count: usage.enabled.count })
            : t('automation.usage.enabledCount', {
                count: usage.enabled.count,
                cap: usage.enabled.cap,
              })}
        </p>
      )}
      {rules === null && !error && (
        <p className="text-sm text-tertiary">{t('l7.common.loading')}</p>
      )}
      {rules?.length === 0 && (
        <EmptyState title={t('l7.rules.empty.title')}>{t('l7.rules.empty.body')}</EmptyState>
      )}
      <ul className="space-y-3">
        {rules?.map((r) => (
          <li
            key={r.id}
            data-testid="l7-rule"
            className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate font-medium" dir="auto">
                  {r.name}
                </div>
                <div className="text-xs text-tertiary" dir="auto">
                  {r.triggerKind === 'date_field'
                    ? t('l7.date.kind.label')
                    : r.triggerEvent || r.triggerKind}
                </div>
                {usage && (
                  <div className="text-xs text-tertiary" data-testid="automation-rule-runs">
                    {t('automation.usage.perRule', { n: runsFor(usage, r.id) ?? 0 })}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {r.pausedReason && (
                  <Badge tone="warning">
                    {t('l7.rules.state.paused', { reason: t(`l7.rules.reason.${r.pausedReason}`) })}
                  </Badge>
                )}
                <Toggle
                  checked={r.enabled}
                  onChange={(v: boolean) => void toggle(r, v)}
                  label={r.enabled ? t('l7.common.on') : t('l7.common.off')}
                />
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <Button variant="ghost" onClick={() => void showRuns(r)}>
                {t('l7.rules.runs')}
              </Button>
              {r.triggerKind === 'date_field' && (
                <Button variant="ghost" onClick={() => void showUpcoming(r)}>
                  {t('l7.date.upcoming')}
                </Button>
              )}
              <Button variant="ghost" onClick={() => void remove(r)}>
                {t('l7.common.delete')}
              </Button>
            </div>
            {upcoming[r.id] && <UpcomingList t={t} view={upcoming[r.id]!} />}
            {runsFailed[r.id] ? (
              <LocalizedLoadFailure
                error={runsFailed[r.id]}
                what={t('l7.rules.runs')}
                onRetry={() => void showRuns(r)}
              />
            ) : null}
            {!runsFailed[r.id] && runs[r.id] && (
              <ul className="mt-2 space-y-1 text-sm">
                {runs[r.id]!.length === 0 && (
                  <li className="text-tertiary">{t('l7.rules.runs.none')}</li>
                )}
                {runs[r.id]!.map((run) => (
                  <li key={run.id}>
                    <div className="flex items-center gap-2">
                      <Badge tone={RUN_TONE[run.status] ?? 'neutral'}>
                        {t(`l7.run.${run.status}`)}
                      </Badge>
                      {run.kind === 'backfill' && (
                        <Badge tone="neutral">{t('l7.run.backfill')}</Badge>
                      )}
                      <span className="text-tertiary" dir="ltr">
                        {formatMoment(new Date(run.startedAt), currentAppLocale(), 'date-time') ??
                          ''}
                      </span>
                    </div>
                    <RunSteps t={t} steps={run.steps ?? []} />
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      {backfillRule && (
        <BackfillSheet
          t={t}
          workspaceId={workspaceId}
          rule={backfillRule}
          onClose={() => setBackfillRule(null)}
          onDone={() => {
            setBackfillRule(null)
            load()
          }}
        />
      )}
      {templatesOpen && (
        <TemplateSheet
          t={t}
          workspaceId={workspaceId}
          onClose={() => setTemplatesOpen(false)}
          onSaved={() => {
            setTemplatesOpen(false)
            load()
          }}
        />
      )}
      {open && (
        <RuleSheet
          t={t}
          workspaceId={workspaceId}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false)
            load()
          }}
        />
      )}
      {confirmDialog}
    </div>
  )
}

function RuleSheet({
  t,
  workspaceId,
  onClose,
  onSaved,
}: {
  workspaceId: string
  t: Translator['t']
  onClose: () => void
  onSaved: () => void
}) {
  const [events, setEvents] = useState<string[]>([])
  const [name, setName] = useState('')
  const [event, setEvent] = useState('')
  const [path, setPath] = useState('')
  const [value, setValue] = useState('')
  const [kind, setKind] = useState<ActionKind>('send_notification')
  // The write actions (AUA-002): each names its target and takes already-rendered text.
  const [parentId, setParentId] = useState('')
  const [databaseId, setDatabaseId] = useState('')
  const [rowValues, setRowValues] = useState('{"Title":"{{payload.title}}"}')
  const [rowId, setRowId] = useState('')
  const [rowProperty, setRowProperty] = useState('')
  const [cellValue, setCellValue] = useState('')
  const [deckId, setDeckId] = useState('')
  const [cardFront, setCardFront] = useState('')
  const [cardBack, setCardBack] = useState('')
  const [title, setTitle] = useState('')
  const [msgBody, setMsgBody] = useState('')
  const [pageId, setPageId] = useState('')
  const [tag, setTag] = useState('')
  const [seconds, setSeconds] = useState('5')
  const [sample, setSample] = useState('{"payload":{}}')
  const [dry, setDry] = useState<DryRunView | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Date watcher setup (ADT-001): which form and date question, and the whole-day offset.
  const [mode, setMode] = useState<'event' | 'date_field'>('event')
  const [sources, setSources] = useState<DateSourceView[] | null>(null)
  const [formId, setFormId] = useState('')
  const [field, setField] = useState('')
  const [offset, setOffset] = useState('1')
  const [direction, setDirection] = useState<'before' | 'after'>('before')
  const [hour, setHour] = useState('9')
  const source = sources?.find((x) => x.id === formId) ?? null

  useEffect(() => {
    if (mode !== 'date_field' || sources) return
    l7.dateSources(workspaceId).then(
      (list) => {
        setSources(list)
        setFormId((cur) => cur || list[0]?.id || '')
        setField((cur) => cur || list[0]?.fields[0]?.id || '')
      },
      () => setError(t('l7.common.error')),
    )
  }, [mode, sources, t])

  useEffect(() => {
    l7.catalog(workspaceId).then(
      (e) => {
        setEvents(e)
        setEvent((cur) => cur || e[0] || '')
      },
      () => setError(t('l7.common.error')),
    )
  }, [t])

  /** The action the builder is editing, as the engine expects it. */
  const actionDraft = () => {
    switch (kind) {
      case 'wait':
        return { type: 'wait', params: { seconds: Number(seconds) } }
      case 'add_tag':
        return { type: 'add_tag', params: { objectId: pageId.trim(), tag: tag.trim() } }
      case 'create_page':
        return {
          type: 'create_page',
          params: parentId.trim() ? { parentId: parentId.trim(), title } : { title },
        }
      case 'create_row':
        return {
          type: 'create_row',
          params: { databaseId: databaseId.trim(), values: rowValues },
        }
      case 'update_row':
        return {
          type: 'update_row',
          params: { rowId: rowId.trim(), property: rowProperty.trim(), value: cellValue },
        }
      case 'add_card':
        return {
          type: 'add_card',
          params: { deckId: Number(deckId), front: cardFront, back: cardBack },
        }
      default:
        return {
          type: 'send_notification',
          params: msgBody.trim() ? { title, body: msgBody } : { title },
        }
    }
  }

  const trigger = () =>
    mode === 'date_field'
      ? {
          type: 'date_field',
          formId,
          field,
          offsetDays: Number(offset),
          direction,
          hour: Number(hour),
        }
      : { type: 'event', event }

  const draft = () => ({
    name,
    trigger: trigger(),
    conditions: path ? [{ path, operator: 'is', value }] : [],
    actions: [actionDraft()],
  })

  const test = async () => {
    setError(null)
    try {
      setDry(await l7.dryRun(workspaceId, draft(), JSON.parse(sample) as Record<string, unknown>))
    } catch {
      setDry(null)
      setError(t('l7.common.error'))
    }
  }
  const save = async () => {
    setError(null)
    try {
      await l7.createRule(workspaceId, draft())
      onSaved()
    } catch {
      setError(t('l7.common.error'))
    }
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={t('l7.rules.new')}
      closeLabel={t('l7.common.close')}
      footer={
        <>
          <Button variant="ghost" onClick={() => void test()}>
            {t('l7.rules.dryrun')}
          </Button>
          <Button onClick={() => void save()}>{t('l7.common.create')}</Button>
        </>
      }
    >
      <div className="space-y-3">
        <TextField
          label={t('l7.rules.name')}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <SelectField
          label={t('l7.date.trigger.kind')}
          value={mode}
          onChange={(e) => {
            const next = e.target.value as 'event' | 'date_field'
            setMode(next)
            // The sample the test sends must look like what the trigger delivers.
            setSample(next === 'date_field' ? '{"payload":{"day":"2026-12-10"}}' : '{"payload":{}}')
          }}
        >
          <option value="event">{t('l7.date.trigger.event')}</option>
          <option value="date_field">{t('l7.date.trigger.date')}</option>
        </SelectField>
        {mode === 'event' && (
          <SelectField
            label={t('l7.rules.event')}
            value={event}
            onChange={(e) => setEvent(e.target.value)}
          >
            {events.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </SelectField>
        )}
        {mode === 'date_field' && sources === null && !error && (
          <p className="text-sm text-tertiary">{t('l7.common.loading')}</p>
        )}
        {mode === 'date_field' && sources?.length === 0 && (
          <EmptyState title={t('l7.date.none.title')}>{t('l7.date.none.body')}</EmptyState>
        )}
        {mode === 'date_field' && source && (
          <div className="space-y-3" data-testid="l7-date-setup">
            <SelectField
              label={t('l7.date.form')}
              value={formId}
              onChange={(e) => {
                setFormId(e.target.value)
                setField(sources?.find((x) => x.id === e.target.value)?.fields[0]?.id ?? '')
              }}
            >
              {sources!.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={t('l7.date.field')}
              value={field}
              onChange={(e) => setField(e.target.value)}
            >
              {source.fields.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </SelectField>
            <div className="grid grid-cols-2 gap-3">
              <TextField
                label={t('l7.date.offset')}
                type="number"
                min={0}
                max={365}
                dir="ltr"
                value={offset}
                onChange={(e) => setOffset(e.target.value)}
              />
              <SelectField
                label={t('l7.date.direction')}
                value={direction}
                onChange={(e) => setDirection(e.target.value as 'before' | 'after')}
              >
                <option value="before">{t('l7.date.before')}</option>
                <option value="after">{t('l7.date.after')}</option>
              </SelectField>
            </div>
            <SelectField
              label={t('l7.date.hour')}
              value={hour}
              onChange={(e) => setHour(e.target.value)}
            >
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={String(h)}>
                  {formatAppClock(h * 60)}
                </option>
              ))}
            </SelectField>
            <Callout tone="neutral">
              {Number(offset) === 0
                ? t('l7.date.summary.same', { hour, zone: source.zone })
                : t('l7.date.summary', {
                    offset: offset || '0',
                    direction: t(`l7.date.${direction}`),
                    hour,
                    zone: source.zone,
                  })}
            </Callout>
          </div>
        )}
        <TextField
          label={t('l7.rules.condition.path')}
          hint={t('l7.rules.condition.path.hint')}
          dir="ltr"
          value={path}
          onChange={(e) => setPath(e.target.value)}
        />
        {path && (
          <TextField
            label={t('l7.rules.condition.value')}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        )}
        <SelectField
          label={t('l7.rules.action')}
          value={kind}
          onChange={(e) => setKind(e.target.value as ActionKind)}
        >
          <option value="send_notification">{t('l7.rules.action.notification')}</option>
          <option value="add_tag">{t('l7.rules.action.tag')}</option>
          <option value="create_page">{t('l7.rules.action.create_page')}</option>
          <option value="create_row">{t('l7.rules.action.create_row')}</option>
          <option value="update_row">{t('l7.rules.action.update_row')}</option>
          <option value="add_card">{t('l7.rules.action.add_card')}</option>
          <option value="wait">{t('l7.rules.action.wait')}</option>
        </SelectField>
        {kind === 'send_notification' && (
          <>
            <TextField
              label={t('l7.rules.action.title')}
              hint={t('l7.rules.action.title.hint')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <TextField
              label={t('l7.rules.action.body')}
              hint={t('l7.rules.action.body.hint')}
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
            />
          </>
        )}
        {kind === 'add_tag' && (
          <>
            <TextField
              label={t('l7.rules.action.pageId')}
              hint={t('l7.rules.action.pageId.hint')}
              dir="ltr"
              value={pageId}
              onChange={(e) => setPageId(e.target.value)}
            />
            <TextField
              label={t('l7.rules.action.tagName')}
              hint={t('l7.rules.action.tagName.hint')}
              dir="auto"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
            />
          </>
        )}
        {kind === 'wait' && (
          <TextField
            label={t('l7.rules.action.seconds')}
            type="number"
            dir="ltr"
            value={seconds}
            onChange={(e) => setSeconds(e.target.value)}
          />
        )}
        {kind === 'create_page' && (
          <>
            <TextField
              label={t('l7.rules.action.title')}
              hint={t('l7.rules.action.title.hint')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <TextField
              label={t('l7.rules.action.parentId')}
              hint={t('l7.rules.action.parentId.hint')}
              dir="ltr"
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
            />
          </>
        )}
        {kind === 'create_row' && (
          <>
            <TextField
              label={t('l7.rules.action.databaseId')}
              hint={t('l7.rules.action.databaseId.hint')}
              dir="ltr"
              value={databaseId}
              onChange={(e) => setDatabaseId(e.target.value)}
            />
            <TextArea
              label={t('l7.rules.action.rowValues')}
              hint={t('l7.rules.action.rowValues.hint')}
              dir="ltr"
              value={rowValues}
              onChange={(e) => setRowValues(e.target.value)}
            />
          </>
        )}
        {kind === 'update_row' && (
          <>
            <TextField
              label={t('l7.rules.action.rowId')}
              hint={t('l7.rules.action.rowId.hint')}
              dir="ltr"
              value={rowId}
              onChange={(e) => setRowId(e.target.value)}
            />
            <TextField
              label={t('l7.rules.action.property')}
              hint={t('l7.rules.action.property.hint')}
              value={rowProperty}
              onChange={(e) => setRowProperty(e.target.value)}
            />
            <TextField
              label={t('l7.rules.action.value')}
              hint={t('l7.rules.action.title.hint')}
              value={cellValue}
              onChange={(e) => setCellValue(e.target.value)}
            />
          </>
        )}
        {kind === 'add_card' && (
          <>
            <TextField
              label={t('l7.rules.action.deckId')}
              hint={t('l7.rules.action.deckId.hint')}
              type="number"
              dir="ltr"
              value={deckId}
              onChange={(e) => setDeckId(e.target.value)}
            />
            <TextField
              label={t('l7.rules.action.front')}
              hint={t('l7.rules.action.title.hint')}
              value={cardFront}
              onChange={(e) => setCardFront(e.target.value)}
            />
            <TextArea
              label={t('l7.rules.action.back')}
              hint={t('l7.rules.action.title.hint')}
              value={cardBack}
              onChange={(e) => setCardBack(e.target.value)}
            />
          </>
        )}
        <TextArea
          label={t('l7.rules.dryrun.sample')}
          dir="ltr"
          value={sample}
          onChange={(e) => setSample(e.target.value)}
        />
        {dry && (
          <Callout tone={dry.wouldRun ? 'success' : 'warning'}>
            {dry.wouldRun
              ? t('l7.rules.dryrun.yes')
              : t('l7.rules.dryrun.no', { reason: dry.reason ?? '' })}
            {dry.unresolved.length > 0 && (
              <div>{t('l7.rules.dryrun.missing', { paths: dry.unresolved.join(', ') })}</div>
            )}
          </Callout>
        )}
        {error && <Callout tone="danger">{error}</Callout>}
      </div>
    </Sheet>
  )
}

/**
 * Create a rule from a starter template (AUA-003). The picker explains each template in one
 * line, names each placeholder, and warns when the rule writes on every event (rule 5).
 * "Preview" replays the template's sample through the server's dry run with the owner's
 * fills (rule 4); the created rule starts disabled like any new rule and never links back
 * to the template (rule 8), so it edits and pauses like an authored one.
 */
function TemplateSheet({
  t,
  workspaceId,
  onClose,
  onSaved,
}: {
  workspaceId: string
  t: Translator['t']
  onClose: () => void
  onSaved: () => void
}) {
  const [templates, setTemplates] = useState<RuleTemplateView[] | null>(null)
  const [selectedId, setSelectedId] = useState('')
  const [fills, setFills] = useState<Record<string, string>>({})
  const [dry, setDry] = useState<DryRunView | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    l7.templates(workspaceId).then(
      (list) => {
        setTemplates(list)
        setSelectedId((cur) => cur || list[0]?.id || '')
      },
      () => setError(t('l7.common.error')),
    )
  }, [t])

  const selected = templates?.find((x) => x.id === selectedId) ?? null

  // The draft the preview and the server both check: same template code as the create
  // route, so a fill the form accepts cannot fail creation.
  const draft = () => (selected ? instantiateTemplate(selected.id, fills).draft : null)

  const preview = async () => {
    setError(null)
    try {
      const d = draft()
      if (!d || !selected) return
      setDry(await l7.dryRun(workspaceId, d, selected.sample))
    } catch {
      setDry(null)
      setError(t('l7.templates.fill.error'))
    }
  }
  const save = async () => {
    setError(null)
    if (!selected) return
    try {
      await l7.createFromTemplate(workspaceId, selected.id, fills)
      onSaved()
    } catch {
      setError(t('l7.templates.fill.error'))
    }
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={t('l7.templates.new')}
      closeLabel={t('l7.common.close')}
      footer={
        <>
          <Button variant="ghost" onClick={() => void preview()}>
            {t('l7.templates.preview')}
          </Button>
          <Button onClick={() => void save()}>{t('l7.common.create')}</Button>
        </>
      }
    >
      <div className="space-y-3">
        {templates === null && !error && (
          <p className="text-sm text-tertiary">{t('l7.common.loading')}</p>
        )}
        {templates?.length === 0 && (
          <EmptyState title={t('l7.templates.none.title')}>
            {t('l7.templates.none.body')}
          </EmptyState>
        )}
        {templates && templates.length > 0 && (
          <SelectField
            label={t('l7.templates.pick')}
            value={selectedId}
            onChange={(e) => {
              setSelectedId(e.target.value)
              setFills({})
              setDry(null)
            }}
          >
            {templates.map((x) => (
              <option key={x.id} value={x.id}>
                {t(x.nameKey)}
              </option>
            ))}
          </SelectField>
        )}
        {selected && (
          <div className="space-y-3" data-testid="l7-template-setup">
            <p className="text-sm text-tertiary">{t(selected.descriptionKey)}</p>
            {selected.writesPerEvent && (
              <Callout tone="warning">{t('l7.templates.writes')}</Callout>
            )}
            {selected.placeholders.map((ph) => (
              <TextField
                key={ph.key}
                label={t(ph.labelKey)}
                hint={t(ph.hintKey)}
                type={ph.kind === 'number' ? 'number' : 'text'}
                min={ph.min}
                max={ph.max}
                dir={ph.kind === 'string' ? 'auto' : 'ltr'}
                value={fills[ph.key] ?? ph.default ?? ''}
                onChange={(e) => setFills((f) => ({ ...f, [ph.key]: e.target.value }))}
              />
            ))}
            {dry && (
              <Callout tone={dry.wouldRun ? 'success' : 'warning'}>
                {dry.wouldRun
                  ? t('l7.rules.dryrun.yes')
                  : t('l7.rules.dryrun.no', { reason: dry.reason ?? '' })}
              </Callout>
            )}
          </div>
        )}
        {error && <Callout tone="danger">{error}</Callout>}
      </div>
    </Sheet>
  )
}

/**
 * The one-time backfill offer (ARH-001): how many existing responses match, what the first
 * send will say (the oldest match rendered by the same planner that sends, ARH-002), and a
 * confirm that runs them under the rule's normal idempotency keys and quota. Declining
 * changes nothing: the rule simply fires from now on (rule 1).
 */
function BackfillSheet({
  t,
  workspaceId,
  rule,
  onClose,
  onDone,
}: {
  workspaceId: string
  t: Translator['t']
  rule: RuleView
  onClose: () => void
  onDone: () => void
}) {
  const [preview, setPreview] = useState<BackfillPreviewView | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    l7.backfillPreview(workspaceId, rule.id).then(setPreview, () => setError(true))
  }, [rule.id])

  const runBackfill = async () => {
    setBusy(true)
    try {
      await l7.backfill(workspaceId, rule.id)
      onDone()
    } catch {
      setBusy(false)
      setError(true)
    }
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={t('l7.backfill.title')}
      closeLabel={t('l7.common.close')}
      footer={
        preview?.eligible && (preview.runnable ?? 0) > 0 ? (
          <Button onClick={() => void runBackfill()} disabled={busy}>
            {t('l7.backfill.confirm', { count: preview.runnable ?? 0 })}
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-3" data-testid="l7-backfill">
        {preview === null && !error && (
          <p className="text-sm text-tertiary">{t('l7.common.loading')}</p>
        )}
        {preview && !preview.eligible && (
          <p className="text-sm text-tertiary">{t('l7.backfill.none')}</p>
        )}
        {preview?.eligible && (
          <>
            {(preview.runnable ?? 0) === 0 ? (
              <p className="text-sm text-tertiary">{t('l7.backfill.done')}</p>
            ) : (
              <p className="text-sm">{t('l7.backfill.count', { count: preview.runnable ?? 0 })}</p>
            )}
            {(preview.remaining ?? 0) > 0 && (
              <Callout tone="warning">
                {t('l7.backfill.quota', { count: preview.remaining ?? 0 })}
              </Callout>
            )}
            {preview.sample && (
              <div className="rounded-xl bg-neutral-50 p-3 text-sm dark:bg-white/5">
                <div className="font-medium">{t('l7.backfill.sample')}</div>
                {preview.sample.actions.map((a, i) => (
                  <div key={i} className="mt-1" dir="auto">
                    {String(a.params['title'] ?? a.type)}
                    {a.params['body'] !== undefined && (
                      <div className="text-tertiary">{String(a.params['body'])}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
        {error && <Callout tone="danger">{t('l7.common.error')}</Callout>}
      </div>
    </Sheet>
  )
}

/** The next fires of a date watcher, soonest first, in the form's zone (ADT-002). */
function UpcomingList({ t, view }: { t: Translator['t']; view: UpcomingView }) {
  return (
    <div
      className="mt-3 rounded-xl bg-neutral-50 p-3 text-sm dark:bg-white/5"
      data-testid="l7-upcoming"
    >
      <div className="font-medium">{t('l7.date.upcoming.title')}</div>
      {view.fires.length === 0 ? (
        <p className="mt-1 text-tertiary">{t('l7.date.upcoming.none')}</p>
      ) : (
        <ul className="mt-1 space-y-1">
          {view.fires.map((f) => (
            <li key={`${f.rowId}|${f.day}`} className="flex justify-between gap-3" dir="ltr">
              <span>{f.day}</span>
              <span className="text-tertiary">
                {formatMoment(f.at, currentAppLocale(), 'date-time', {
                  timeZone: view.zone ?? 'UTC',
                }) ?? ''}
              </span>
            </li>
          ))}
        </ul>
      )}
      {view.zone && (
        <p className="mt-2 text-xs text-tertiary">
          {t('l7.date.upcoming.zone', { zone: view.zone })}
        </p>
      )}
    </div>
  )
}

/** The actions the builder offers, in the order the picker lists them. */
type ActionKind =
  | 'send_notification'
  | 'add_tag'
  | 'create_page'
  | 'create_row'
  | 'update_row'
  | 'add_card'
  | 'wait'

/** The i18n key naming each action type in a run's step list. */
const ACTION_LABEL: Record<string, string> = {
  send_notification: 'l7.rules.action.notification',
  add_tag: 'l7.rules.action.tag',
  create_page: 'l7.rules.action.create_page',
  create_row: 'l7.rules.action.create_row',
  update_row: 'l7.rules.action.update_row',
  add_card: 'l7.rules.action.add_card',
  wait: 'l7.rules.action.wait',
}

/**
 * The steps of one run (AUA-001 rule 8): what each action did, why one failed, and a link to
 * the page a write action made, so a run can be traced to what it changed. Row actions link to
 * the row's own page, the same place a person opens a row.
 */
function RunSteps({ t, steps }: { t: Translator['t']; steps: RunStepView[] }) {
  if (steps.length === 0) return null
  return (
    <ul className="ms-6 mt-1 space-y-1 text-xs text-tertiary">
      {steps.map((step) => {
        const pageId = typeof step.output?.pageId === 'string' ? step.output.pageId : null
        return (
          <li key={step.index} className="flex flex-wrap items-center gap-2">
            <span>{t(ACTION_LABEL[step.type] ?? 'l7.rules.action')}</span>
            {step.outcome === 'failed' ? (
              <span role="alert" className="text-rose-600 dark:text-rose-400">
                {step.message ?? t('l7.run.failed')}
              </span>
            ) : step.outcome === 'not-run' ? (
              <span>{t('l7.run.step.skipped')}</span>
            ) : (
              pageId && (
                <a
                  className="underline decoration-dotted"
                  href={`/p?pageId=${encodeURIComponent(pageId)}`}
                >
                  {t('l7.run.step.open')}
                </a>
              )
            )}
          </li>
        )
      })}
    </ul>
  )
}
