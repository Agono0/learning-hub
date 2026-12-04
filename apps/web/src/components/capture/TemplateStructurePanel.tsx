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

const SCHEMA: SchemaShape = {
  properties: ['title', 'author', 'topic'],
  renames: { writer: 'author' },
}

export function TemplateStructurePanel() {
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
    <Panel title="Template structure" actions={<Wrench className="h-4 w-4 text-indigo-400" />}>
      <div className="space-y-3">
        <div className="space-y-2 rounded-[16px] border border-black/10 dark:border-white/10 p-3">
          <p className="text-sm font-medium">Schema</p>
          <TextArea
            label="Template body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={blocked.blocked ? 'danger' : 'success'}>
              {blocked.blocked ? `${blocked.missing.length} broken` : 'matches the schema'}
            </Badge>
            <Button
              variant="secondary"
              onClick={() => {
                setMarkedAt(Date.now())
                setStatus(
                  markedWithin(0)
                    ? 'The template was marked the moment the schema changed.'
                    : 'The mark arrived late.',
                )
              }}
            >
              Simulate a schema change
            </Button>
          </div>
          {blocked.blocked && (
            <Callout tone="warning">
              Missing: {blocked.missing.join(', ')}. The template is blocked, not applied in part.
              {breakage.remapped.length > 0
                ? ` Renamed and remapped: ${breakage.remapped.map((r) => `${r.from} → ${r.to}`).join(', ')}.`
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
                    ? `Removed ${property} from the body; the previous version is kept for ${PREVIOUS_VERSION_DAYS} days.`
                    : `Removed ${property}.`,
                )
              }}
            >
              Remove {'{{'}
              {property}
              {'}}'} in one click
            </Button>
          ))}
          {previous !== null && (
            <p className="text-xs text-tertiary">
              {previous.kept
                ? `The previous version is kept until ${new Date(previous.expiresAt).toISOString().slice(0, 10)}.`
                : 'The previous version has expired.'}
            </p>
          )}
        </div>

        <div className="space-y-2 rounded-[16px] border border-black/10 dark:border-white/10 p-3">
          <p className="text-sm font-medium">Dynamic blocks</p>
          <ul className="space-y-1 text-sm">
            {blocks.map((block, index) => {
              const failed = failedLiveBlock(block)
              return (
                <li key={`${block.query}-${index}`} className="flex flex-wrap items-center gap-2">
                  <Badge tone={block.mode === 'live' ? 'warning' : 'neutral'}>{block.mode}</Badge>
                  <span className="flex-1">{block.query}</span>
                  {failed.stale && block.mode === 'live' && (
                    <span className="text-xs text-tertiary">
                      {failed.shows === '' ? 'no last result' : `last: ${failed.shows} (stale)`}
                    </span>
                  )}
                  <Button
                    variant="ghost"
                    onClick={() => {
                      const snapshot = exportSnapshot(block)
                      setStatus(`Exported as a static snapshot: "${snapshot.text}" with a note.`)
                    }}
                  >
                    Snapshot
                  </Button>
                </li>
              )
            })}
          </ul>
          <div className="flex flex-wrap items-end gap-2">
            <TextField
              label="New block query"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={explicitLive}
                onChange={(e) => setExplicitLive(e.target.checked)}
              />
              Make it live (labelled)
            </label>
            <Button
              variant="secondary"
              onClick={() => {
                if (explicitLive) {
                  const created = liveBlock(query)
                  setBlocks((prev) => [...prev, created.block])
                  setStatus('A live block stores the query and not the results.')
                } else {
                  setBlocks((prev) => [
                    ...prev,
                    { query, mode: live.mode, lastResult: 'expanded once' },
                  ])
                  setStatus('Expanded once: the block will not re-evaluate on open.')
                }
              }}
            >
              Add block
            </Button>
          </div>
          <p className="text-xs text-tertiary">
            {live.labelled
              ? 'A live block is labelled in the editor.'
              : 'Expand once is the default.'}{' '}
            {existingItemsUnchanged().changed === false
              ? 'Changing a block never reaches items already created.'
              : ''}
          </p>
        </div>

        <div className="space-y-2 rounded-[16px] border border-black/10 dark:border-white/10 p-3">
          <p className="text-sm font-medium">Defaults</p>
          <div className="flex flex-wrap items-end gap-2">
            <TextField
              label="Title"
              value={values.title ?? ''}
              onChange={(e) => setValues({ ...values, title: e.target.value })}
            />
            <Button
              variant="secondary"
              onClick={() => {
                setValues(appliedDefaults.values)
                setStatus(
                  appliedDefaults.applied.length === 0
                    ? 'Nothing was empty, so no default applied.'
                    : `Applied: ${appliedDefaults.applied.join(', ')}. A value you typed always wins.`,
                )
              }}
            >
              Apply defaults to a new row
            </Button>
          </div>
          <p className="text-xs text-tertiary">
            Changing a default affects {impact.futureRowsPerWeek} future rows a week and{' '}
            {impact.existingRows} existing rows.{' '}
            {defaultsOnUpdate() === false ? 'A default never fills a gap on an update.' : ''}
          </p>
          <Button
            variant="ghost"
            onClick={() =>
              setStatus(
                bulk.count === 0
                  ? 'No existing row is empty, so a bulk apply would change nothing.'
                  : `A bulk apply would change ${bulk.count} row(s): ${bulk.preview
                      .map((p) => `${p.id}.${p.property} ${p.from || '(empty)'} → ${p.to}`)
                      .join(', ')}.`,
              )
            }
          >
            Preview a bulk apply
          </Button>
          {orphan.cleared && (
            <Callout tone="warning">
              The default for {orphan.value === '' ? 'topic' : 'topic'} points at an option that no
              longer exists, so it is cleared before the next row is created.
            </Callout>
          )}
        </div>

        {status !== null && <Callout tone="neutral">{status}</Callout>}
      </div>
    </Panel>
  )
}
