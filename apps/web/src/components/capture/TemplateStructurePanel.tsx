'use client'

/**
 * The parts of a template that break quietly: its schema, its dynamic blocks and its defaults
 * (spec 17.04 TPL-003, TPL-004, TPL-007).
 *
 * - A schema change marks the affected templates within a second. A broken template names the
 *   missing property, is blocked rather than applied in part, and can be fixed in one click that
 *   keeps the previous version for thirty days.
 * - A dynamic block expands once unless the person chose live, a live block stores its query and
 *   never its results, and a failed live block shows the last result with a stale marker.
 * - A default applies at creation only, never on an update; changing one affects future rows and
 *   says how many; a bulk apply to existing rows is a separate action with a preview and a count;
 *   and a default pointing at a deleted option is cleared with a warning.
 */
import { useState } from 'react'
import { Wrench } from 'lucide-react'
import {
  PREVIOUS_VERSION_DAYS,
  applyBlocked,
  keepPreviousVersion,
  markedWithin,
  oneClickFix,
  schemaBreakage,
  type SchemaShape,
} from '@learning-hub/core/capture/template-schema'
import {
  blockModeDefault,
  chooseLiveBlock,
  existingItemsUnchanged,
  exportSnapshot,
  failedLiveBlock,
  liveBlock,
  type DynamicBlock,
} from '@learning-hub/core/capture/template-blocks'
import {
  applyDefaults,
  bulkApplyPlan,
  defaultImpact,
  defaultsOnUpdate,
  orphanDefault,
  type PropertyDefault,
} from '@learning-hub/core/capture/template-defaults'
import { Button } from '@/ui/Button'
import { Badge, Callout } from '@/ui/Feedback'
import { TextArea, TextField } from '@/ui/Field'
import { Panel } from '@/ui/Panel'

import { useAppTranslator } from '@/lib/use-app-translator'
import './capture-lane-catalogs'
const SCHEMA: SchemaShape = {
  properties: ['title', 'author', 'topic'],
  renames: { writer: 'author' },
}

export function TemplateStructurePanel() {
  const { t } = useAppTranslator()
  const k = (key: string, values?: Record<string, string | number>) =>
    t(`capture.i18n.structure.${key}`, values)
  const [body, setBody] = useState('# {{title}}\n\nBy {{writer}}\n\n{{pages}}')
  const [markedAt, setMarkedAt] = useState<number | null>(null)
  const [blocks, setBlocks] = useState<DynamicBlock[]>([
    { query: 'open tasks', mode: blockModeDefault(), lastResult: '3 open tasks' },
  ])
  const [query, setQuery] = useState('due this week')
  const [explicitLive, setExplicitLive] = useState(false)
  const [values, setValues] = useState<Record<string, string>>({ title: '', author: '' })
  const [status, setStatus] = useState<string | null>(null)

  const referenced = ['title', 'writer', 'pages']
  const breakage = schemaBreakage(referenced, SCHEMA)
  const blocked = applyBlocked(breakage)
  const previous = markedAt === null ? null : keepPreviousVersion(markedAt, Date.now())

  const defaults: PropertyDefault[] = [
    { property: 'topic', value: 'Biology' },
    { property: 'status', value: 'archived' },
  ]
  const appliedDefaults = applyDefaults(values, defaults)
  const impact = defaultImpact('topic', 40)
  const bulk = bulkApplyPlan(
    [
      { id: 'r1', values: { topic: '' } },
      { id: 'r2', values: { topic: 'History' } },
    ],
    defaults,
  )
  const orphan = orphanDefault({ property: 'topic', value: 'Biology' }, ['History', 'Physics'])
  const live = chooseLiveBlock(explicitLive)

  return (
    <Panel title={k('title')} actions={<Wrench className="h-4 w-4 text-indigo-400" />}>
      <div className="space-y-3">
        <div className="space-y-2 rounded-[16px] border border-neutral-200 dark:border-white/10 p-3">
          <p className="text-sm font-medium">{k('schema')}</p>
          <TextArea
            label={k('body')}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={blocked.blocked ? 'danger' : 'success'}>
              {blocked.blocked ? k('broken', { count: blocked.missing.length }) : k('matches')}
            </Badge>
            <Button
              variant="secondary"
              onClick={() => {
                setMarkedAt(Date.now())
                setStatus(markedWithin(0) ? k('markedNow') : k('markedLate'))
              }}
            >
              {k('simulate')}
            </Button>
          </div>
          {blocked.blocked && (
            <Callout tone="warning">
              {k('blocked', { list: blocked.missing.join(', ') })}
              {breakage.remapped.length > 0
                ? k('remapped', {
                    list: breakage.remapped.map((r) => `${r.from} → ${r.to}`).join(', '),
                  })
                : ''}
            </Callout>
          )}
          {blocked.missing.map((property) => (
            <Button
              key={property}
              variant="ghost"
              onClick={() => {
                const fixed = oneClickFix(body, property)
                setBody(fixed.body)
                setStatus(
                  fixed.keptPrevious
                    ? k('removedKept', { property, count: PREVIOUS_VERSION_DAYS })
                    : k('removed', { property }),
                )
              }}
            >
              {k('remove', { name: `{{${property}}}` })}
            </Button>
          ))}
          {previous !== null && (
            <p className="text-xs text-tertiary">
              {previous.kept
                ? k('prevKept', { date: new Date(previous.expiresAt).toISOString().slice(0, 10) })
                : k('prevExpired')}
            </p>
          )}
        </div>

        <div className="space-y-2 rounded-[16px] border border-neutral-200 dark:border-white/10 p-3">
          <p className="text-sm font-medium">{k('dynamic')}</p>
          <ul className="space-y-1 text-sm">
            {blocks.map((block, index) => {
              const failed = failedLiveBlock(block)
              return (
                <li key={`${block.query}-${index}`} className="flex flex-wrap items-center gap-2">
                  <Badge tone={block.mode === 'live' ? 'warning' : 'neutral'}>
                    {block.mode === 'live' ? k('modeLive') : k('modeOnce')}
                  </Badge>
                  <span className="flex-1">{block.query}</span>
                  {failed.stale && block.mode === 'live' && (
                    <span className="text-xs text-tertiary">
                      {failed.shows === '' ? k('noLast') : k('lastStale', { result: failed.shows })}
                    </span>
                  )}
                  <Button
                    variant="ghost"
                    onClick={() => {
                      const snapshot = exportSnapshot(block)
                      setStatus(k('snapshotDone', { text: snapshot.text }))
                    }}
                  >
                    {k('snapshot')}
                  </Button>
                </li>
              )
            })}
          </ul>
          <div className="flex flex-wrap items-end gap-2">
            <TextField
              label={k('newQuery')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={explicitLive}
                onChange={(e) => setExplicitLive(e.target.checked)}
              />
              {k('makeLive')}
            </label>
            <Button
              variant="secondary"
              onClick={() => {
                if (explicitLive) {
                  const created = liveBlock(query)
                  setBlocks((prev) => [...prev, created.block])
                  setStatus(k('liveStored'))
                } else {
                  setBlocks((prev) => [
                    ...prev,
                    { query, mode: live.mode, lastResult: 'expanded once' },
                  ])
                  setStatus(k('expandedOnce'))
                }
              }}
            >
              {k('add')}
            </Button>
          </div>
          <p className="text-xs text-tertiary">
            {live.labelled ? k('liveLabelled') : k('expandDefault')}{' '}
            {existingItemsUnchanged().changed === false ? k('unchanged') : ''}
          </p>
        </div>

        <div className="space-y-2 rounded-[16px] border border-neutral-200 dark:border-white/10 p-3">
          <p className="text-sm font-medium">{k('defaults')}</p>
          <div className="flex flex-wrap items-end gap-2">
            <TextField
              label={k('titleLabel')}
              value={values.title ?? ''}
              onChange={(e) => setValues({ ...values, title: e.target.value })}
            />
            <Button
              variant="secondary"
              onClick={() => {
                setValues(appliedDefaults.values)
                setStatus(
                  appliedDefaults.applied.length === 0
                    ? k('noDefault')
                    : k('applied', { list: appliedDefaults.applied.join(', ') }),
                )
              }}
            >
              {k('applyDefaults')}
            </Button>
          </div>
          <p className="text-xs text-tertiary">
            {k('impact', { future: impact.futureRowsPerWeek, existing: impact.existingRows })}{' '}
            {defaultsOnUpdate() === false ? k('noFill') : ''}
          </p>
          <Button
            variant="ghost"
            onClick={() =>
              setStatus(
                bulk.count === 0
                  ? k('bulkNone')
                  : k('bulkSome', {
                      count: bulk.count,
                      list: bulk.preview
                        .map((p) => `${p.id}.${p.property} ${p.from || k('empty')} → ${p.to}`)
                        .join(', '),
                    }),
              )
            }
          >
            {k('bulkPreview')}
          </Button>
          {orphan.cleared && <Callout tone="warning">{k('orphan')}</Callout>}
        </div>

        {status !== null && <Callout tone="neutral">{status}</Callout>}
      </div>
    </Panel>
  )
}
