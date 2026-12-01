'use client'
/**
 * Learner host for a template (VTB-320): draws a page, runs validated tap actions through the
 * runner, and asks before opening an external link the first time. It keeps page navigation in
 * local state and shows the outcome of an action that has no visible effect of its own.
 */
import { useMemo, useState } from 'react'
import {
  checkAction,
  readNodeActions,
  type ActionPlan,
} from '@learning-hub/core/template-runtime/actions'
import type { TemplateDocument } from '@learning-hub/core/template-doc'
import { Button, Callout } from '@/ui'
import { TemplateRender, type TemplateRenderProps } from './TemplateRender'
import { rememberConfirmedLink, runAction, type ActionContext } from './action-runner'

export interface TemplateActionHostProps {
  doc: TemplateDocument
  width: number
  t: (key: string, values?: Record<string, string | number>) => string
  pageId?: string
  reducedMotion?: boolean
  /** Declared dependencies a startReview/openBlueprint action may name (VTB-420). */
  dependencies?: {
    decks?: readonly string[]
    tags?: readonly string[]
    blueprints?: readonly string[]
  }
  /** Data a learner's page may read; bindings fall back when a source fails (VTB-140). */
  data?: TemplateRenderProps['data']
  /** Saved learner values of the input widgets, by node id (VTB-510 rule 5). */
  initialInputs?: Record<string, unknown>
  /** Called on every change so the host can store the value; `undefined` clears it. */
  onInputChange?: (nodeId: string, value: unknown) => void
}

export function TemplateActionHost({
  doc,
  width,
  t,
  pageId,
  reducedMotion = false,
  dependencies,
  data,
  initialInputs,
  onInputChange,
}: TemplateActionHostProps) {
  const [inputValues, setInputValues] = useState<Record<string, unknown>>(initialInputs ?? {})
  const [current, setCurrent] = useState<string | undefined>(pageId)
  const [pending, setPending] = useState<{ url: string } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const deps = useMemo(() => dependencies ?? {}, [dependencies])

  const ctx: ActionContext = {
    navigate: (id) => setCurrent(id),
    startReview: (scope) => setNotice(t('template.action.startedReview', { scope })),
    startFocus: (minutes) => setNotice(t('template.action.startedFocus', { minutes })),
    setVariable: () => setNotice(t('template.action.saved')),
    toggleVariable: () => setNotice(t('template.action.saved')),
    markDone: () => setNotice(t('template.action.saved')),
    openBlueprint: () => setNotice(t('template.action.saved')),
  }

  const run = (nodeId: string, action: ReturnType<typeof readNodeActions>[number]) => {
    const checked = checkAction(doc, action, deps)
    if ('issue' in checked) {
      setNotice(t('template.action.refused', { reason: checked.issue.message }))
      return
    }
    const plan: ActionPlan = checked.plan
    const outcome = runAction(plan, ctx)
    if (outcome.kind === 'needs-confirmation') setPending({ url: outcome.url })
  }

  return (
    <div className="space-y-3">
      <div aria-live="polite" role="status">
        {notice && <Callout tone="success">{notice}</Callout>}
      </div>
      {pending && (
        <Callout tone="warning">
          <div className="space-y-2">
            <p dir="auto" className="break-all text-sm">
              {t('template.action.linkConfirm', { url: pending.url })}
            </p>
            <div className="flex gap-2">
              <Button
                onClick={() => {
                  rememberConfirmedLink(pending.url)
                  const again = runAction(
                    { kind: 'open-link', url: pending.url, needsConfirmation: false },
                    ctx,
                  )
                  if (again.kind === 'link-opened') setNotice(t('template.action.opened'))
                  setPending(null)
                }}
              >
                {t('template.action.allow')}
              </Button>
              <Button variant="ghost" onClick={() => setPending(null)}>
                {t('template.action.cancel')}
              </Button>
            </div>
          </div>
        </Callout>
      )}
      <TemplateRender
        doc={doc}
        width={width}
        pageId={current}
        t={t}
        reducedMotion={reducedMotion}
        data={data}
        onRunAction={run}
        inputs={{
          values: inputValues,
          onChange: (id, v) => {
            setInputValues((cur) => {
              const next = { ...cur }
              if (v === undefined) delete next[id]
              else next[id] = v
              return next
            })
            onInputChange?.(id, v)
          },
        }}
      />
    </div>
  )
}
