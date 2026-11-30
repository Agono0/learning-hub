'use client'
/**
 * Automation rules (AUE-001, AUE-009). Lists rules with their state and recent runs, and a
 * small builder for one trigger, one optional condition and one action. The builder never
 * saves an enabled rule: a new rule starts off, and "Test with a sample" runs the server's
 * dry run so the author sees what would happen before turning it on.
 */
import React, { useCallback, useEffect, useState } from 'react'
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
import { l7, type DryRunView, type RuleView, type RunView } from '@/lib/l7-api'

const RUN_TONE: Record<string, 'success' | 'danger' | 'warning' | 'neutral'> = {
  success: 'success',
  failed: 'danger',
  partial: 'warning',
  retrying: 'warning',
  running: 'neutral',
}

export function RulesPanel({ t }: { t: Translator['t'] }) {
  const [rules, setRules] = useState<RuleView[] | null>(null)
  const [error, setError] = useState(false)
  const [open, setOpen] = useState(false)
  const [runs, setRuns] = useState<Record<string, RunView[]>>({})
  const { ask, confirmDialog } = useConfirm()

  const load = useCallback(() => {
    l7.rules().then(setRules, () => setError(true))
  }, [])
  useEffect(load, [load])

  const toggle = async (r: RuleView, enabled: boolean) => {
    try {
      await l7.setRuleEnabled(r.id, enabled)
      load()
    } catch {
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
    await l7.deleteRule(r.id).catch(() => setError(true))
    load()
  }
  const showRuns = async (r: RuleView) => {
    const list = await l7.runs(r.id).catch(() => [])
    setRuns((m) => ({ ...m, [r.id]: list }))
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setOpen(true)}>{t('l7.rules.new')}</Button>
      </div>
      {error && <Callout tone="danger">{t('l7.common.error')}</Callout>}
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
                <div className="text-xs text-tertiary" dir="ltr">
                  {r.triggerEvent || r.triggerKind}
                </div>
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
              <Button variant="ghost" onClick={() => void remove(r)}>
                {t('l7.common.delete')}
              </Button>
            </div>
            {runs[r.id] && (
              <ul className="mt-2 space-y-1 text-sm">
                {runs[r.id]!.length === 0 && (
                  <li className="text-tertiary">{t('l7.rules.runs.none')}</li>
                )}
                {runs[r.id]!.map((run) => (
                  <li key={run.id} className="flex items-center gap-2">
                    <Badge tone={RUN_TONE[run.status] ?? 'neutral'}>
                      {t(`l7.run.${run.status}`)}
                    </Badge>
                    <span className="text-tertiary" dir="ltr">
                      {new Date(run.startedAt).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      {open && (
        <RuleSheet
          t={t}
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
  onClose,
  onSaved,
}: {
  t: Translator['t']
  onClose: () => void
  onSaved: () => void
}) {
  const [events, setEvents] = useState<string[]>([])
  const [name, setName] = useState('')
  const [event, setEvent] = useState('')
  const [path, setPath] = useState('')
  const [value, setValue] = useState('')
  const [kind, setKind] = useState<'send_notification' | 'wait' | 'add_tag'>('send_notification')
  const [title, setTitle] = useState('')
  const [msgBody, setMsgBody] = useState('')
  const [pageId, setPageId] = useState('')
  const [tag, setTag] = useState('')
  const [seconds, setSeconds] = useState('5')
  const [sample, setSample] = useState('{"payload":{}}')
  const [dry, setDry] = useState<DryRunView | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    l7.catalog().then(
      (e) => {
        setEvents(e)
        setEvent((cur) => cur || e[0] || '')
      },
      () => setError(t('l7.common.error')),
    )
  }, [t])

  const draft = () => ({
    name,
    trigger: { type: 'event', event },
    conditions: path ? [{ path, operator: 'is', value }] : [],
    actions: [
      kind === 'wait'
        ? { type: 'wait', params: { seconds: Number(seconds) } }
        : kind === 'add_tag'
          ? { type: 'add_tag', params: { objectId: pageId.trim(), tag: tag.trim() } }
          : {
              type: 'send_notification',
              params: msgBody.trim() ? { title, body: msgBody } : { title },
            },
    ],
  })

  const test = async () => {
    setError(null)
    try {
      setDry(await l7.dryRun(draft(), JSON.parse(sample) as Record<string, unknown>))
    } catch {
      setDry(null)
      setError(t('l7.common.error'))
    }
  }
  const save = async () => {
    setError(null)
    try {
      await l7.createRule(draft())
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
          onChange={(e) => setKind(e.target.value as 'wait' | 'send_notification' | 'add_tag')}
        >
          <option value="send_notification">{t('l7.rules.action.notification')}</option>
          <option value="add_tag">{t('l7.rules.action.tag')}</option>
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
