'use client'

/**
 * The pack submission form (AUDIO-1, spec 08 file 35): the manifest, the declaration and the
 * harness measurements as separate fields, with a refusal named on the field it belongs to.
 *
 * The measurements are a labelled paste field on purpose: the local harness
 * (`pack-rules/harness.ts`) produces them and no screen runs it, so a form that pretended to take
 * them would be inventing numbers. The field rules below are the ones `validatePackManifest` and
 * the submit route already enforce; nothing is invented here.
 */
import type { Translator } from '@learning-hub/core/i18n/index'
import { useState } from 'react'

export interface PackSubmissionBody {
  manifest: unknown
  declaration: Record<string, unknown>
  peakDb: number
  maxTransientDb: number
  layerChecks?: unknown
  sceneCheck?: unknown
}

interface FileRow {
  path: string
  bytes: string
  sha256: string
}

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const SHA256 = /^[0-9a-f]{64}$/
const INPUT =
  'min-h-11 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-600'

export function AudioPackSubmitForm({
  t,
  busy,
  onSubmit,
}: {
  /** The form looks keys up, and passes `n` on the two sentences that carry it. */
  t: (key: string, params?: Record<string, string | number>) => string

  busy: boolean
  onSubmit: (body: PackSubmissionBody) => void
}) {
  const [id, setId] = useState('')
  const [name, setName] = useState('')
  const [version, setVersion] = useState('1')
  const [author, setAuthor] = useState('')
  const [description, setDescription] = useState('')
  const [license, setLicense] = useState('')
  const [files, setFiles] = useState<FileRow[]>([{ path: '', bytes: '', sha256: '' }])
  const [kind, setKind] = useState<'sound' | 'scene'>('sound')
  const [layerFiles, setLayerFiles] = useState('')
  const [stillFrame, setStillFrame] = useState('')
  const [movingLayers, setMovingLayers] = useState('0')
  const [frameBudget, setFrameBudget] = useState('16')
  const [measurements, setMeasurements] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const setFile = (index: number, patch: Partial<FileRow>) =>
    setFiles((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))

  const submit = () => {
    const next: Record<string, string> = {}
    if (!KEBAB.test(id)) next.id = t('audioPacks.form.errKebab')
    if (name.trim() === '') next.name = t('audioPacks.form.errRequired')
    if (!Number.isInteger(Number(version)) || Number(version) < 1)
      next.version = t('audioPacks.form.errVersion', { n: 1 })
    files.forEach((file, i) => {
      if (file.path.trim() === '' || file.path.includes('..'))
        next[`file.${i}.path`] = t('audioPacks.form.errPath')
      if (!(Number(file.bytes) > 0)) next[`file.${i}.bytes`] = t('audioPacks.form.errBytes')
      if (!SHA256.test(file.sha256))
        next[`file.${i}.sha256`] = t('audioPacks.form.errSha', { n: 64 })
    })
    if (license.trim() === '') next.license = t('audioPacks.form.errRequired')
    let parsed: Record<string, unknown> | null = null
    try {
      parsed =
        measurements.trim() === '' ? null : (JSON.parse(measurements) as Record<string, unknown>)
    } catch {
      next.measurements = t('audioPacks.form.errJson')
    }
    if (parsed === null && !next.measurements) next.measurements = t('audioPacks.form.errJson')
    if (parsed && (typeof parsed.peakDb !== 'number' || typeof parsed.maxTransientDb !== 'number'))
      next.measurements = t('audioPacks.form.errMeasurements')
    setErrors(next)
    if (Object.keys(next).length > 0) return
    const layers = layerFiles
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean)
      .map((file) => ({ file }))
    const measured = parsed as { peakDb: number; maxTransientDb: number }
    onSubmit({
      manifest: {
        id,
        name,
        version: Number(version),
        ...(author.trim() ? { author } : {}),
        ...(description.trim() ? { description } : {}),
        files: files.map((f) => ({
          path: f.path,
          bytes: Number(f.bytes),
          sha256: f.sha256,
          license,
        })),
      },
      declaration:
        kind === 'sound'
          ? { kind, ...(layers.length > 0 ? { layers } : {}) }
          : {
              kind,
              ...(stillFrame.trim() ? { stillFrame } : {}),
              movingLayerCount: Number(movingLayers),
              frameBudgetMs: Number(frameBudget),
            },
      peakDb: measured.peakDb,
      maxTransientDb: measured.maxTransientDb,
      ...(parsed && 'layerChecks' in parsed ? { layerChecks: parsed.layerChecks } : {}),
      ...(parsed && 'sceneCheck' in parsed ? { sceneCheck: parsed.sceneCheck } : {}),
    })
  }

  const field = (
    label: string,
    value: string,
    set: (v: string) => void,
    error?: string,
    hint?: string,
  ) => (
    <label className="grid gap-1 text-sm">
      {label}
      <input
        className={INPUT}
        value={value}
        onChange={(e) => set(e.target.value)}
        aria-invalid={error ? true : undefined}
      />
      {error ? (
        <span role="alert" className="text-xs text-danger-text">
          {error}
        </span>
      ) : hint ? (
        <span className="text-xs text-tertiary">{hint}</span>
      ) : null}
    </label>
  )

  return (
    <div className="grid gap-3">
      {field(t('audioPacks.form.id'), id, setId, errors.id, t('audioPacks.form.idHint'))}
      {field(t('audioPacks.form.name'), name, setName, errors.name)}
      {field(t('audioPacks.form.version'), version, setVersion, errors.version)}
      {field(t('audioPacks.form.author'), author, setAuthor)}
      {field(t('audioPacks.form.description'), description, setDescription)}
      {field(
        t('audioPacks.form.license'),
        license,
        setLicense,
        errors.license,
        t('audioPacks.form.licenseHint'),
      )}

      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">{t('audioPacks.form.files')}</legend>
        {files.map((file, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-3">
            {field(
              t('audioPacks.form.path'),
              file.path,
              (v) => setFile(index, { path: v }),
              errors[`file.${index}.path`],
            )}
            {field(
              t('audioPacks.form.bytes'),
              file.bytes,
              (v) => setFile(index, { bytes: v }),
              errors[`file.${index}.bytes`],
            )}
            {field(
              t('audioPacks.form.sha256'),
              file.sha256,
              (v) => setFile(index, { sha256: v }),
              errors[`file.${index}.sha256`],
            )}
          </div>
        ))}
        <button
          type="button"
          className="justify-self-start text-sm underline"
          onClick={() => setFiles((rows) => [...rows, { path: '', bytes: '', sha256: '' }])}
        >
          {t('audioPacks.form.addFile')}
        </button>
      </fieldset>

      <label className="grid gap-1 text-sm">
        {t('audioPacks.form.kind')}
        <select
          className={INPUT}
          value={kind}
          onChange={(e) => setKind(e.target.value as 'sound' | 'scene')}
        >
          <option value="sound">{t('audioPacks.form.kindSound')}</option>
          <option value="scene">{t('audioPacks.form.kindScene')}</option>
        </select>
      </label>
      {kind === 'sound' ? (
        field(
          t('audioPacks.form.layers'),
          layerFiles,
          setLayerFiles,
          undefined,
          t('audioPacks.form.layersHint'),
        )
      ) : (
        <>
          {field(t('audioPacks.form.stillFrame'), stillFrame, setStillFrame)}
          {field(t('audioPacks.form.movingLayers'), movingLayers, setMovingLayers)}
          {field(t('audioPacks.form.frameBudget'), frameBudget, setFrameBudget)}
        </>
      )}

      <label className="grid gap-1 text-sm">
        {t('audioPacks.form.measurements')}
        <textarea
          dir="ltr"
          className="min-h-32 rounded-lg border border-neutral-300 bg-transparent p-3 font-mono text-xs dark:border-neutral-600"
          value={measurements}
          onChange={(e) => setMeasurements(e.target.value)}
          aria-invalid={errors.measurements ? true : undefined}
        />
        {errors.measurements ? (
          <span role="alert" className="text-xs text-danger-text">
            {errors.measurements}
          </span>
        ) : (
          <span className="text-xs text-tertiary">{t('audioPacks.form.measurementsHint')}</span>
        )}
      </label>

      <button
        type="button"
        className="min-h-11 justify-self-start rounded-lg bg-neutral-900 px-4 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
        disabled={busy}
        onClick={submit}
      >
        {t('audioPacks.submit.action')}
      </button>
    </div>
  )
}
