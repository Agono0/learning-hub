'use client'

/**
 * Capture templates applied at save time (spec 17.04 TPL-001, TPL-002, TPL-005, TPL-006, TPL-008).
 *
 * A template is a body with a closed list of variables and a set of properties. This panel is where
 * one is written, previewed, installed from the gallery, applied to a capture, and carried between
 * workspaces as a file:
 * - only the templates the destination supports are offered, and a field already typed is never
 *   overwritten (`template-apply`);
 * - a required property with no value blocks the save and is named;
 * - the variable list is closed, and an unknown variable renders literally with its position named
 *   instead of disappearing (`template-vars`);
 * - the preview uses fixed samples and rebuilds at most every 200 ms (`template-preview`);
 * - installing from the gallery makes a copy, and an update is offered only when the version moved
 *   (`template-gallery`);
 * - the exported file names its schema by name and carries nothing about the person, and an import
 *   reports the properties it could not map instead of dropping them (`template-file`).
 */
import { useMemo, useRef, useState } from 'react'
import { FileText } from 'lucide-react'
import {
  applyTemplate,
  preselectedTemplate,
  templateBlockers,
  templatesForDestination,
  type CaptureTemplate,
  type TemplateField,
} from '@learning-hub/core/capture/template-apply'
import {
  TEMPLATE_VARIABLES,
  missingFieldNote,
  renderTemplate,
  unknownVariables,
} from '@learning-hub/core/capture/template-vars'
import {
  PREVIEW_CHAR_LIMIT,
  previewBody,
  previewCutParams,
  previewDebounce,
  previewDirection,
} from '@learning-hub/core/capture/template-preview'
import {
  galleryChangeReachesInstalled,
  installTemplate,
  refuseInstall,
  removeTemplate,
  updateAvailable,
  type GalleryEntry,
  type InstalledTemplate,
} from '@learning-hub/core/capture/template-gallery'
import {
  TEMPLATE_FILE_MAX_BYTES,
  TEMPLATE_FILE_VERSION,
  exportTemplate,
  fileTooLarge,
  importTemplate,
  nameCollision,
  renamedCopy,
  type TemplateFile,
} from '@learning-hub/core/capture/template-file'
import { Button } from '@/ui/Button'
import { Badge, Callout } from '@/ui/Feedback'
import { SelectField, TextArea, TextField } from '@/ui/Field'
import { Panel } from '@/ui/Panel'

const GALLERY: GalleryEntry[] = [
  {
    id: 'g-lecture',
    name: 'Lecture note',
    version: '1.0.0',
    body: '# {{title}}\n\nFrom {{site}} on {{date}}.\n\n{{selection}}',
    variables: ['title', 'site', 'date', 'selection'],
    paidDependency: null,
  },
  {
    id: 'g-paid',
    name: 'Paid theme note',
    version: '2.0.0',
    body: '# {{title}}',
    variables: ['title'],
    paidDependency: 'Pro pack',
  },
]

const KNOWN = TEMPLATE_VARIABLES.map((variable) => variable.name)
const DESTINATIONS = ['inbox', 'deck', 'course']

export function CaptureTemplatesPanel() {
  const [installed, setInstalled] = useState<InstalledTemplate[]>([])
  const [name, setName] = useState('Lecture note')
  const [body, setBody] = useState('# {{title}}\n\nFrom {{site}} on {{date}}.')
  const [destination, setDestination] = useState('inbox')
  const [typed, setTyped] = useState<TemplateField[]>([{ name: 'title', value: '' }])
  const [status, setStatus] = useState<string | null>(null)
  const [contentDirection, setContentDirection] = useState<'rtl' | 'ltr' | null>(null)
  const [imported, setImported] = useState<TemplateFile | null>(null)
  const lastPreviewAt = useRef(0)
  const fileInput = useRef<HTMLInputElement | null>(null)
  // An installed copy records the gallery entry it came from, not the name: the name lives in the
  // gallery entry, so a collision is checked against the entries these copies were installed from.
  const installedNames = installed
    .map((t) => GALLERY.find((entry) => entry.id === t.galleryId)?.name)
    .filter((n): n is string => Boolean(n))

  const template: CaptureTemplate = useMemo(
    () => ({
      id: 'local-1',
      name,
      destinations: DESTINATIONS,
      // The placeholder is not a value. Seeding the field with '{{title}}' made the required-property
      // blocker unreachable: the string was non-empty, so the save was never blocked and the person
      // was never told the title was missing. An empty seed lets `applyTemplate` fill what the person
      // typed and lets `templateBlockers` name what is still missing.
      fields: [{ name: 'title', value: '' }],
      requiredProperties: ['title'],
    }),
    [name],
  )

  const offered = templatesForDestination([template], destination)
  const preselected = preselectedTemplate({ [destination]: template.id }, destination)
  const unknown = unknownVariables(body)
  const preview = previewBody(body)
  const previewClock = previewDebounce(lastPreviewAt.current, Date.now())
  const direction = previewDirection('rtl', contentDirection)
  const applied = applyTemplate(typed, template)
  const blockers = templateBlockers(
    template,
    Object.fromEntries(applied.fields.map((f) => [f.name, f.value])),
  )
  const rendered = renderTemplate(body, {
    title: typed.find((f) => f.name === 'title')?.value ?? '',
    site: 'example.com',
    date: '2026-12-03',
    selection: 'the quoted sentence',
  })

  const install = (entry: GalleryEntry) => {
    const refusal = refuseInstall(entry, KNOWN)
    if (refusal.refused) {
      setStatus(
        refusal.reason === 'capture.template.paidDependency'
          ? `${entry.name} needs a paid pack, so it was not installed.`
          : `${entry.name} uses a variable this app does not know, so it was not installed.`,
      )
      return
    }
    const result = installTemplate(entry, 'gallery', Date.now())
    setInstalled((prev) => [...prev.filter((t) => t.galleryId !== entry.id), result.template])
    setStatus(`${entry.name} installed as a copy; a later gallery change will not reach it.`)
  }

  const exportFile = () => {
    const result = exportTemplate(
      { name, body, properties: ['title'], variables: KNOWN },
      'capture',
    )
    const blob = new Blob([JSON.stringify(result.file, null, 2)], { type: 'application/json' })
    const href = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = href
    anchor.download = `${name.replace(/\s+/g, '-').toLowerCase()}.template.json`
    anchor.click()
    URL.revokeObjectURL(href)
    setStatus('Exported. The file names its schema and carries nothing about you.')
  }

  const importFromFile = async (file: File) => {
    const size = fileTooLarge(file.size)
    if (size.refused) {
      setStatus(
        `That file is over ${Math.round(TEMPLATE_FILE_MAX_BYTES / 1024)} KB, so it was refused.`,
      )
      return
    }
    try {
      const parsed = JSON.parse(await file.text()) as TemplateFile
      if (parsed.version !== TEMPLATE_FILE_VERSION) {
        setStatus(
          `The file is version ${parsed.version}; this app reads version ${TEMPLATE_FILE_VERSION}.`,
        )
        return
      }
      const target = { schemaName: 'capture', properties: ['title', 'site'] }
      const result = importTemplate(parsed, target)
      setImported(parsed)
      const collision = nameCollision(parsed, installedNames)
      setStatus(
        `Imported ${parsed.name}: ${result.mapped.length} properties mapped, ${result.unmapped.length} could not be mapped.` +
          (collision.collision
            ? ` A template called ${parsed.name} exists; rename to ${renamedCopy(
                parsed.name,
                installedNames,
              )} or replace it.`
            : ''),
      )
    } catch {
      setStatus('That file is not a template file this app can read.')
    }
  }

  return (
    <Panel title="Capture templates" actions={<FileText className="h-4 w-4 text-indigo-400" />}>
      <div className="space-y-3">
        <div className="space-y-2 rounded-[16px] border border-black/10 dark:border-white/10 p-3">
          <p className="text-sm font-medium">Gallery</p>
          <ul className="space-y-2 text-sm">
            {GALLERY.map((entry) => {
              const copy = installed.find((t) => t.galleryId === entry.id)
              const update = copy === undefined ? null : updateAvailable(copy, entry)
              return (
                <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {entry.name} · v{entry.version}
                    {entry.paidDependency !== null ? ' · needs a paid pack' : ''}
                  </span>
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => install(entry)}>
                      {copy === undefined ? 'Install' : 'Reinstall'}
                    </Button>
                    {update !== null && update.offered && (
                      <Button
                        variant="ghost"
                        onClick={() => {
                          install(entry)
                          setStatus(
                            galleryChangeReachesInstalled(true)
                              ? 'Updated to the gallery version.'
                              : 'The installed copy stays as it was.',
                          )
                        }}
                      >
                        Update{update.bodyChanged ? ' (body changed)' : ''}
                      </Button>
                    )}
                    {copy !== undefined && (
                      <Button
                        variant="ghost"
                        onClick={() => {
                          const removed = removeTemplate()
                          setInstalled((prev) => prev.filter((t) => t.galleryId !== entry.id))
                          setStatus(
                            removed.removesItems
                              ? 'Removed, and the items it made were removed too.'
                              : 'Removed. Items already made from it are untouched.',
                          )
                        }}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="space-y-2 rounded-[16px] border border-black/10 dark:border-white/10 p-3">
          <p className="text-sm font-medium">Write a template</p>
          <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <TextArea label="Body" value={body} onChange={(e) => setBody(e.target.value)} rows={4} />
          <p className="text-xs text-tertiary">
            Variables: {TEMPLATE_VARIABLES.map((v) => `{{${v.name}}}`).join(', ')}. An unknown one
            stays visible instead of turning blank.
          </p>
          {unknown.length > 0 && (
            <Callout tone="warning">
              Unknown variable{unknown.length === 1 ? '' : 's'}:{' '}
              {unknown.map((u) => `${u.name} at ${u.index}`).join(', ')}.
            </Callout>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={preview.cut ? 'warning' : 'neutral'}>
              preview {preview.text.length} / {previewCutParams().count}
            </Badge>
            <span className="text-xs text-tertiary">
              {previewClock.render
                ? 'Preview is up to date.'
                : `Next preview in ${previewClock.waitMs} ms.`}
            </span>
            <Button
              variant="ghost"
              onClick={() => setContentDirection(contentDirection === null ? 'ltr' : null)}
            >
              Content direction: {direction.direction}
              {direction.overridden ? ' (overridden)' : ' (interface)'}
            </Button>
          </div>
          <pre
            className="max-h-40 overflow-auto whitespace-pre-wrap rounded-[12px] border border-black/10 dark:border-white/10 p-3 text-xs"
            dir={direction.direction}
          >
            {preview.text}
          </pre>
          {preview.cut && (
            <Callout tone="warning">
              The preview stops at {PREVIEW_CHAR_LIMIT} characters; the template itself is not cut.
            </Callout>
          )}
        </div>

        <div className="space-y-2 rounded-[16px] border border-black/10 dark:border-white/10 p-3">
          <p className="text-sm font-medium">Apply it to a capture</p>
          <SelectField
            label="Destination"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
          >
            {DESTINATIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </SelectField>
          <p className="text-xs text-tertiary">
            {offered.length} template{offered.length === 1 ? '' : 's'} can be applied to{' '}
            {destination}
            {preselected !== null ? `, and ${name} is preselected from last time.` : '.'}
          </p>
          <TextField
            label="Title"
            value={typed.find((f) => f.name === 'title')?.value ?? ''}
            onChange={(e) =>
              setTyped([
                { name: 'title', value: e.target.value },
                ...typed.filter((f) => f.name !== 'title'),
              ])
            }
            hint="A field you typed keeps its value; a template only fills what is empty."
          />
          {blockers.blocked && (
            <Callout tone="warning">
              The save is blocked until {blockers.missing.join(', ')} has a value.
            </Callout>
          )}
          <pre className="whitespace-pre-wrap rounded-[12px] border border-black/10 dark:border-white/10 p-3 text-xs">
            {rendered.text}
          </pre>
          {rendered.missing.length > 0 && (
            <p className="text-xs text-tertiary">
              Missing at capture time: {missingFieldNote(rendered.missing).fields.join(', ')} — the
              item will carry that note.
            </p>
          )}
          <Button
            disabled={blockers.blocked}
            onClick={() => setStatus('Template applied to the capture.')}
          >
            Apply template
          </Button>
        </div>

        <div className="space-y-2 rounded-[16px] border border-black/10 dark:border-white/10 p-3">
          <p className="text-sm font-medium">Move it between workspaces</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={exportFile}>
              Export as a file
            </Button>
            <Button variant="ghost" onClick={() => fileInput.current?.click()}>
              Import a file
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file !== undefined) void importFromFile(file)
              }}
            />
          </div>
          {imported !== null && (
            <p className="text-xs text-tertiary">
              Last imported: {imported.name}, schema {imported.schemaName}, version{' '}
              {imported.version}.
            </p>
          )}
        </div>

        {status !== null && <Callout tone="neutral">{status}</Callout>}
      </div>
    </Panel>
  )
}
