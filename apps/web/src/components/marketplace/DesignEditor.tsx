'use client'

/**
 * Design editor (spec 06.03, 07 MKT-010): list of built-ins and the learner's designs, an editor for seeds,
 * type, shape and motion with a live contrast verdict from the server gate, auto-fix, save, save and use,
 * publish to the marketplace, share string export and import. Built-ins are read-only: "Copy" opens an
 * editable duplicate.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { UnsavedChanges } from '@/components/settings/UnsavedChanges'
import { Check, Copy, Save, Share2, ShieldAlert, ShieldCheck, Sparkles, Upload } from 'lucide-react'
import {
  duplicateDesignSystem,
  BUILTIN_DESIGNS,
  type DesignSystem,
} from '@learning-hub/core/design-systems'
import { FONT_KEYS } from '@learning-hub/core/fonts'
import {
  Badge,
  Button,
  Callout,
  Panel,
  SelectField,
  Skeleton,
  TextArea,
  TextField,
  useToast,
} from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { reportWriteFailure } from '@/lib/write-failure'
import { PublishPreviewPanel, type PublishPreviewFacts } from './PublishPreviewPanel'
import { ExportMetaPanel, type ExportFacts } from './ExportMetaPanel'
import { GrayscalePanel, type GrayscaleFacts } from './GrayscalePanel'
import { PrintSetPanel, type PrintSetFacts } from './PrintSetPanel'
import './marketplace-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

interface Summary {
  id: string
  name: string
  author: string
  isActive?: boolean
  builtin?: boolean
  /** The row's save stamp; the editor sends it back so a second device's save is a conflict, not a silent overwrite. */
  updatedAt?: string
}
interface ListResponse {
  builtins: Summary[]
  designs: Summary[]
  active: { id: string } | null
  /** The print set exports will judge, read from the applied design (MKT-600 rule 5). */
  print: PrintSetFacts | null
}
interface PreviewResponse {
  pass: boolean
  light: { report: { failures: Array<{ pair: { id: string }; ratio: number }> } }
  dark: { report: { failures: Array<{ pair: { id: string }; ratio: number }> } }
}

const SEED_KEYS = ['bg', 'surface', 'text', 'accent'] as const
const RADII = ['sharp', 'soft', 'round', 'clay'] as const
const DENSITIES = ['compact', 'comfortable', 'spacious'] as const
const ELEVATIONS = ['flat', 'subtle', 'layered'] as const
const MOTIONS = ['none', 'calm', 'lively'] as const

function hex6(v: string | undefined): string {
  return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : '#808080'
}

function freshId(taken: string[], base: string): string {
  const root =
    base
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'my-design'
  let id = root.length >= 3 ? root : `${root}-design`
  for (let n = 2; taken.includes(id); n++) id = `${root}-${n}`
  return id
}

export function DesignEditor({ t }: { t: T }) {
  const { toast } = useToast()
  const [list, setList] = useState<ListResponse | null>(null)
  const [doc, setDoc] = useState<DesignSystem | null>(null)
  const [saved, setSaved] = useState<string | null>(null) // id of a saved row, null for an unsaved copy
  const [stamp, setStamp] = useState<string | null>(null) // the row's updatedAt when this copy was loaded
  const [verdict, setVerdict] = useState<PreviewResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [importText, setImportText] = useState('')
  const [shareText, setShareText] = useState('')
  const [preview, setPreview] = useState<PublishPreviewFacts | null>(null)
  const [previewing, setPreviewing] = useState(false)
  const [exportFacts, setExportFacts] = useState<ExportFacts | null>(null)
  const [grayOn, setGrayOn] = useState(false)
  const [grayFacts, setGrayFacts] = useState<GrayscaleFacts | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const dirty = useRef(false)
  // The same list the settings page hands UnsavedChanges: it is what the warning counts and what
  // arms the tab-close guard (#2603).
  const [dirtyKeys, setDirtyKeys] = useState<string[]>([])
  const [switchBlocked, setSwitchBlocked] = useState(false)

  const [loadFailed, setLoadFailed] = useState(false)
  const refresh = useCallback(async () => {
    try {
      setList(await apiGet<ListResponse>('/api/designs'))
      setLoadFailed(false)
    } catch {
      setLoadFailed(true)
    }
  }, [])
  useEffect(() => {
    void refresh()
  }, [refresh])

  // Live verdict: debounce edits, measure on the server gate (never a client copy of the rules).
  useEffect(() => {
    if (!doc) return
    const id = setTimeout(async () => {
      try {
        setVerdict(
          await apiSend<PreviewResponse>('/api/designs', 'POST', { action: 'preview', doc }),
        )
      } catch {
        setVerdict(null)
      }
    }, 250)
    return () => clearTimeout(id)
  }, [doc])

  // The grayscale check runs on the server against the derived tokens, and only while the toggle
  // is on: a check nobody asked for should not be in the edit loop.
  useEffect(() => {
    if (!doc || !grayOn) return
    const id = setTimeout(async () => {
      try {
        setGrayFacts(
          await apiSend<GrayscaleFacts>('/api/designs', 'POST', { action: 'grayscale', doc }),
        )
      } catch {
        setGrayFacts(null)
      }
    }, 250)
    return () => clearTimeout(id)
  }, [doc, grayOn])

  const taken = useMemo(
    () => [...(list?.builtins ?? []), ...(list?.designs ?? [])].map((d) => d.id),
    [list],
  )

  /** One place marks the copy dirty, so the warning and the guard cannot disagree with the ref. */
  function markDirty(): void {
    dirty.current = true
    setDirtyKeys(['design'])
  }

  function markClean(): void {
    dirty.current = false
    setDirtyKeys([])
    setSwitchBlocked(false)
  }

  /**
   * Runs a switch only when there is nothing unsaved to lose (#2603). Opening another design, a
   * built-in copy or a new document all replace the document in place, and they used to do it
   * without a word; the reader is told what is pending instead.
   */
  function requestSwitch(go: () => void): void {
    if (dirty.current) {
      setSwitchBlocked(true)
      return
    }
    setSwitchBlocked(false)
    go()
  }

  /** Back to the stored values: the saved row if there is one, a fresh copy otherwise. */
  function resetToLoaded(): void {
    markClean()
    if (saved) {
      void open(saved, false)
      return
    }
    startNew()
  }

  function edit(next: DesignSystem) {
    markDirty()
    setDoc(next)
  }

  async function open(id: string, builtin: boolean) {
    if (builtin) {
      const src = BUILTIN_DESIGNS.find((d) => d.id === id)!
      const copyId = freshId(taken, `${src.name} copy`)
      markDirty()
      setSaved(null)
      setStamp(null)
      setDoc(duplicateDesignSystem(src, copyId, t('design.copyName', { name: src.name })))
      return
    }
    let res: { document: DesignSystem }
    try {
      res = await apiSend<{ document: DesignSystem }>('/api/designs', 'POST', {
        action: 'export',
        id,
      })
    } catch (err) {
      reportWriteFailure(err, 'that design')
      return
    }
    markClean()
    setSaved(id)
    setStamp(list?.designs.find((d) => d.id === id)?.updatedAt ?? null)
    setDoc(res.document)
    setShareText('')
  }

  function startNew() {
    const base = BUILTIN_DESIGNS[0]
    const name = t('design.newName')
    markDirty()
    setSaved(null)
    setStamp(null)
    setDoc(duplicateDesignSystem(base, freshId(taken, name), name))
  }

  async function save(activate: boolean) {
    if (!doc) return
    setBusy(true)
    try {
      if (saved) {
        const res = await apiSend<{ summary: { updatedAt: string } }>('/api/designs', 'POST', {
          action: 'update',
          id: saved,
          doc,
          expectedUpdatedAt: stamp ?? undefined,
        })
        setStamp(res.summary.updatedAt)
        if (activate) await apiSend('/api/designs', 'POST', { action: 'activate', id: saved })
      } else {
        const res = await apiSend<{ summary: { updatedAt: string } }>('/api/designs', 'POST', {
          action: 'create',
          doc,
          activate,
        })
        setSaved(doc.id)
        setStamp(res.summary.updatedAt)
      }
      markClean()
      toast({ tone: 'success', title: activate ? t('design.savedActive') : t('design.saved') })
      await refresh()
    } catch (e) {
      toast({
        tone: 'danger',
        title: t('design.saveFailed'),
        description: e instanceof Error ? e.message : String(e),
      })
    } finally {
      setBusy(false)
    }
  }

  async function autoFix() {
    if (!doc) return
    let res: { design: DesignSystem; adjustments: unknown[] }
    try {
      res = await apiSend<{ design: DesignSystem; adjustments: unknown[] }>(
        '/api/designs',
        'POST',
        { action: 'fix', doc },
      )
    } catch (err) {
      reportWriteFailure(err, 'that design fix')
      return
    }
    edit(res.design)
    toast({ tone: 'neutral', title: t('design.fixed', { n: res.adjustments.length }) })
  }

  /** Ask the server what would leave this device, and show it before anything is sent. */
  async function openPreview() {
    if (!doc || !saved) return
    setPreviewing(true)
    try {
      const facts = await apiSend<PublishPreviewFacts>('/api/marketplace', 'POST', {
        action: 'preview',
        doc,
      })
      setConfirmed(false)
      setPreview(facts)
    } catch (e) {
      toast({
        tone: 'danger',
        title: t('design.publishFailed'),
        description: e instanceof Error ? e.message : String(e),
      })
    } finally {
      setPreviewing(false)
    }
  }

  async function publish() {
    if (!doc || !saved) return
    setBusy(true)
    try {
      await apiSend('/api/marketplace', 'POST', { action: 'publish', doc })
      setPreview(null)
      toast({ tone: 'success', title: t('design.published') })
    } catch (e) {
      toast({
        tone: 'danger',
        title: t('design.publishFailed'),
        description: e instanceof Error ? e.message : String(e),
      })
    } finally {
      setBusy(false)
    }
  }

  async function share() {
    if (!saved) return
    let res: ExportFacts & { shareString: string | null }
    try {
      res = await apiSend<ExportFacts & { shareString: string | null }>('/api/designs', 'POST', {
        action: 'export',
        id: saved,
      })
    } catch (err) {
      reportWriteFailure(err, 'that share link')
      return
    }
    setShareText(res.shareString ?? '')
    setExportFacts(res)
  }

  async function doImport() {
    setBusy(true)
    try {
      await apiSend('/api/designs', 'POST', { action: 'import', doc: importText.trim() })
      setImportText('')
      toast({ tone: 'success', title: t('design.imported') })
      await refresh()
    } catch (e) {
      toast({
        tone: 'danger',
        title: t('design.importFailed'),
        description: e instanceof Error ? e.message : String(e),
      })
    } finally {
      setBusy(false)
    }
  }

  if (!list && loadFailed) {
    return (
      <Callout tone="danger">
        <p>{t('design.loadFailed')}</p>
        <Button variant="secondary" onClick={() => void refresh()}>
          {t('marketplace.stale.retry')}
        </Button>
      </Callout>
    )
  }
  if (!list) return <Skeleton className="h-72" />
  const failing = [
    ...(verdict?.light.report.failures ?? []).map((f) => `light:${f.pair.id}`),
    ...(verdict?.dark.report.failures ?? []).map((f) => `dark:${f.pair.id}`),
  ]
  const setSeed = (mode: 'light' | 'dark', key: (typeof SEED_KEYS)[number], value: string) =>
    doc && edit({ ...doc, seeds: { ...doc.seeds, [mode]: { ...doc.seeds[mode], [key]: value } } })

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      {/* Unsaved edits are stated before they can be lost: the warning the settings page already
          uses, which also guards the tab (#2603). */}
      <div className="lg:col-span-2">
        <UnsavedChanges dirty={dirtyKeys} onReset={resetToLoaded} pageId="design.editor" />
        {switchBlocked && (
          <p role="status" className="mt-1 text-sm text-danger-text">
            {t('design.switchBlocked')}
          </p>
        )}
      </div>
      <Panel
        title={t('design.list.title')}
        actions={
          <Button variant="secondary" onClick={() => requestSwitch(startNew)}>
            {t('design.new')}
          </Button>
        }
      >
        <h3 className="text-xs font-semibold uppercase text-secondary">{t('design.list.mine')}</h3>
        {list.designs.length === 0 ? (
          <p className="text-sm text-secondary">{t('design.list.empty')}</p>
        ) : (
          <ul className="space-y-1">
            {list.designs.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => requestSwitch(() => void open(d.id, false))}
                  className="flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-start text-sm hover:bg-black/5 dark:hover:bg-white/5"
                  aria-current={saved === d.id}
                >
                  <span dir="auto" className="truncate">
                    {d.name}
                  </span>
                  {list.active?.id === d.id && (
                    <Badge tone="success" icon={<Check size={12} aria-hidden />}>
                      {t('design.active')}
                    </Badge>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
        <h3 className="pt-2 text-xs font-semibold uppercase text-secondary">
          {t('design.list.builtin')}
        </h3>
        <ul className="space-y-1">
          {list.builtins.map((d) => (
            <li
              key={d.id}
              className="flex items-center justify-between rounded-xl px-2 py-1.5 text-sm"
            >
              <span dir="auto" className="truncate">
                {d.name}
              </span>
              <Button
                variant="ghost"
                icon={<Copy size={14} aria-hidden />}
                onClick={() => requestSwitch(() => void open(d.id, true))}
              >
                {t('design.copy')}
              </Button>
            </li>
          ))}
        </ul>
        <div className="space-y-2 pt-3">
          <TextArea
            label={t('design.import.label')}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder={t('design.import.placeholder')}
          />
          <Button
            variant="secondary"
            icon={<Upload size={14} aria-hidden />}
            disabled={!importText.trim() || busy}
            onClick={() => void doImport()}
          >
            {t('design.import.action')}
          </Button>
        </div>
      </Panel>

      <PrintSetPanel t={t} facts={list?.print ?? null} />

      {!doc ? (
        <Panel>
          <p className="text-sm text-secondary">{t('design.editor.pick')}</p>
        </Panel>
      ) : (
        <Panel title={doc.name}>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label={t('design.field.name')}
              value={doc.name}
              maxLength={80}
              onChange={(e) => edit({ ...doc, name: e.target.value })}
            />
            <TextField
              label={t('design.field.author')}
              value={doc.author}
              maxLength={80}
              onChange={(e) => edit({ ...doc, author: e.target.value })}
            />
            <SelectField
              label={t('design.field.license')}
              value={doc.license}
              onChange={(e) => edit({ ...doc, license: e.target.value as DesignSystem['license'] })}
            >
              {['cc0', 'cc-by', 'all-rights'].map((l) => (
                <option key={l} value={l}>
                  {t(`marketplace.license.${l}`)}
                </option>
              ))}
            </SelectField>
            <TextField
              label={t('design.field.description')}
              value={doc.description ?? ''}
              maxLength={400}
              onChange={(e) => edit({ ...doc, description: e.target.value })}
            />
          </div>

          {(['light', 'dark'] as const).map((mode) => (
            <fieldset
              key={mode}
              className="rounded-2xl border border-black/5 p-3 dark:border-white/10"
            >
              <legend className="px-1 text-xs font-semibold uppercase text-secondary">
                {t(`marketplace.preview.${mode}`)}
              </legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {SEED_KEYS.map((k) => (
                  <label key={k} className="flex flex-col gap-1 text-xs">
                    <span>{t(`design.seed.${k}`)}</span>
                    <input
                      type="color"
                      className="h-10 w-full cursor-pointer rounded-lg"
                      value={hex6(doc.seeds[mode][k])}
                      onChange={(e) => setSeed(mode, k, e.target.value)}
                    />
                  </label>
                ))}
              </div>
            </fieldset>
          ))}

          <div className="grid gap-3 sm:grid-cols-3">
            <SelectField
              label={t('design.type.display')}
              value={doc.type.display}
              onChange={(e) => edit({ ...doc, type: { ...doc.type, display: e.target.value } })}
            >
              {FONT_KEYS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={t('design.type.body')}
              value={doc.type.body}
              onChange={(e) => edit({ ...doc, type: { ...doc.type, body: e.target.value } })}
            >
              {FONT_KEYS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={t('design.type.arabic')}
              value={doc.type.arabicBody}
              onChange={(e) =>
                edit({
                  ...doc,
                  type: { ...doc.type, arabicBody: e.target.value, arabicDisplay: e.target.value },
                })
              }
            >
              {FONT_KEYS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={t('design.shape.radius')}
              value={doc.shape.radius}
              onChange={(e) =>
                edit({
                  ...doc,
                  shape: {
                    ...doc.shape,
                    radius: e.target.value as DesignSystem['shape']['radius'],
                  },
                })
              }
            >
              {RADII.map((k) => (
                <option key={k} value={k}>
                  {t(`design.radius.${k}`)}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={t('design.shape.density')}
              value={doc.shape.density}
              onChange={(e) =>
                edit({
                  ...doc,
                  shape: {
                    ...doc.shape,
                    density: e.target.value as DesignSystem['shape']['density'],
                  },
                })
              }
            >
              {DENSITIES.map((k) => (
                <option key={k} value={k}>
                  {t(`design.density.${k}`)}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={t('design.shape.elevation')}
              value={doc.shape.elevation}
              onChange={(e) =>
                edit({
                  ...doc,
                  shape: {
                    ...doc.shape,
                    elevation: e.target.value as DesignSystem['shape']['elevation'],
                  },
                })
              }
            >
              {ELEVATIONS.map((k) => (
                <option key={k} value={k}>
                  {t(`design.elevation.${k}`)}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={t('design.motion.label')}
              value={doc.motion.style}
              onChange={(e) =>
                edit({
                  ...doc,
                  motion: { style: e.target.value as DesignSystem['motion']['style'] },
                })
              }
            >
              {MOTIONS.map((k) => (
                <option key={k} value={k}>
                  {t(`design.motion.${k}`)}
                </option>
              ))}
            </SelectField>
          </div>

          {verdict &&
            (verdict.pass ? (
              <Callout tone="success" title={t('design.contrast.pass')}>
                <ShieldCheck size={14} className="inline" aria-hidden />{' '}
                {t('design.contrast.passBody')}
              </Callout>
            ) : (
              <Callout tone="warning" title={t('design.contrast.fail')}>
                <ShieldAlert size={14} className="inline" aria-hidden />{' '}
                {t('design.contrast.failBody', { n: failing.length })}
                <ul className="mt-1 list-disc ps-5 text-xs">
                  {failing.slice(0, 6).map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </Callout>
            ))}

          {preview && (
            <PublishPreviewPanel
              t={t}
              facts={preview}
              confirmed={confirmed}
              busy={busy}
              onConfirm={setConfirmed}
              onCancel={() => setPreview(null)}
              onPublish={() => void publish()}
            />
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              icon={<Save size={16} aria-hidden />}
              loading={busy}
              onClick={() => void save(false)}
            >
              {t('design.save')}
            </Button>
            <Button variant="secondary" loading={busy} onClick={() => void save(true)}>
              {t('design.saveUse')}
            </Button>
            <Button
              variant="secondary"
              icon={<Sparkles size={16} aria-hidden />}
              onClick={() => void autoFix()}
            >
              {t('design.autofix')}
            </Button>
            <Button
              variant="ghost"
              loading={previewing}
              disabled={!saved || dirty.current || busy}
              onClick={() => void openPreview()}
            >
              {t('design.publish')}
            </Button>
            <Button
              variant="ghost"
              icon={<Share2 size={16} aria-hidden />}
              disabled={!saved}
              onClick={() => void share()}
            >
              {t('design.share')}
            </Button>
          </div>
          {!saved && <p className="text-xs text-secondary">{t('design.publishAfterSave')}</p>}
          {shareText && (
            <TextArea
              label={t('design.shareString')}
              readOnly
              value={shareText}
              onFocus={(e) => e.currentTarget.select()}
            />
          )}

          <GrayscalePanel
            t={t}
            facts={grayFacts}
            on={grayOn}
            onToggle={(next) => {
              setGrayOn(next)
              if (!next) setGrayFacts(null)
            }}
          />

          <ExportMetaPanel t={t} facts={exportFacts} />
        </Panel>
      )}
    </div>
  )
}
