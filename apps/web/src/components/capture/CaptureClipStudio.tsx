'use client'

/**
 * The clipper's server side, shown (spec 17.01 CLP-004, CLP-005, CLP-006, CLP-009, CLP-011).
 *
 * A clip here sends a URL and a title and nothing else: no cookie, no header and no page body
 * (`page-policy` refuses a request that carries any of them). The server fetches the page as an
 * anonymous visitor, so a walled page comes back partial and is labelled partial instead of being
 * worked around. The reply maps to exactly one outcome (`preview`), an extraction failure offers the
 * bookmark fallback, and the fragment that does arrive is filtered by `sanitize` before anything is
 * stored. Tags and properties are the ones the destination can hold, and a new tag waits for a
 * confirm.
 *
 * The extension disclosure at the bottom is the table the install screen shows, with the clip-only
 * mode that needs no all-sites access.
 */
import { useEffect, useMemo, useState } from 'react'
import { Link2 } from 'lucide-react'
import {
  CLIP_MAX_BYTES,
  cannotSaveThisPage,
  clipTooLarge,
  outcomeForReply,
  outcomeMessage,
  placeholderPreview,
  publicPageNote,
  readerIngestFor,
  retriesOnSecondBase,
  type ClipOutcome,
} from '@learning-hub/core/capture/preview'
import {
  archiveNote,
  attemptsBypass,
  defaultAccess,
  looksPaywalled,
  partialLabel,
  requestIsClean,
  wallNotice,
} from '@learning-hub/core/capture/page-policy'
import { removalNotice, sanitizeClip, type ClipNode } from '@learning-hub/core/capture/sanitize'
import {
  clearPendingTag,
  numberIsValid,
  offeredTags,
  resolveTag,
  selectOptions,
  visibleProperties,
  type ClipProperty,
} from '@learning-hub/core/capture/properties'
import {
  ALL_SITES_DISCLOSURE,
  EXTENSION_HOST_PERMISSIONS,
  EXTENSION_PERMISSIONS,
  blockedPageExposure,
  clipOnlyMode,
  hasPreviewPermissions,
} from '@learning-hub/core/capture/permissions'
import { isSameCaptureUrl, normalizeCaptureUrl } from '@learning-hub/core/capture/url-normalize'
import { HubApiError, apiSend } from '@/lib/transport'
import { Button } from '@/ui/Button'
import { Badge, Callout } from '@/ui/Feedback'
import { TextArea, TextField } from '@/ui/Field'
import { Panel } from '@/ui/Panel'
import { Toggle } from '@/ui/Toggle'
import {
  CAPTURE_MODES,
  defaultFor,
  failureNotice,
  modeLabelKey,
  previewAllowed,
  setSurfaceMode,
  setPreview,
  type CaptureModeName,
} from '@learning-hub/core/capture/surface-defaults'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useCaptureSettings } from './settings/store'

const INGEST_PATH = '/api/reading/ingest'
/** The same list the clip queue reads, so the two tabs cannot disagree about what is saved. */
const SAVED_KEY = 'lh.clip.saved.v1'
const EXISTING_TAGS = ['reading', 'lecture', 'exam', 'biology']
const PROPERTIES: ClipProperty[] = [
  { id: 'p1', name: 'Author', type: 'text' },
  { id: 'p2', name: 'Published', type: 'date' },
  { id: 'p3', name: 'Pages', type: 'number' },
  { id: 'p4', name: 'Topic', type: 'select', options: ['Biology', 'History', 'Physics'] },
]

function readSavedUrls(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_KEY)
    return raw === null ? [] : (JSON.parse(raw) as string[])
  } catch {
    return []
  }
}

/** The fragment the reply carried, as nodes the sanitizer can filter. */
function nodesFromHtml(html: string): ClipNode[] {
  if (typeof window === 'undefined') return []
  const doc = new window.DOMParser().parseFromString(html, 'text/html')
  const nodes: ClipNode[] = []
  const walk = (parent: Element) => {
    for (const child of Array.from(parent.childNodes)) {
      if (child.nodeType === 3) {
        nodes.push({ kind: 'text' })
        continue
      }
      if (child.nodeType !== 1) continue
      const element = child as Element
      const attrs: Record<string, string> = {}
      for (const attribute of Array.from(element.attributes))
        attrs[attribute.name] = attribute.value
      nodes.push({ kind: 'element', tag: element.tagName.toLowerCase(), attrs })
      walk(element)
    }
  }
  walk(doc.body)
  return nodes
}

export function CaptureClipStudio() {
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [outcome, setOutcome] = useState<ClipOutcome | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pageText, setPageText] = useState('')
  const [fragment, setFragment] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [pendingTags, setPendingTags] = useState<string[]>([])
  const [nested, setNested] = useState(false)
  const [pages, setPages] = useState('')
  const [topic, setTopic] = useState('')
  const [noarchive, setNoarchive] = useState(false)
  const [noindex, setNoindex] = useState(false)
  const [savedUrls, setSavedUrls] = useState<string[]>([])
  const [forceDuplicate, setForceDuplicate] = useState(false)
  const { t } = useAppTranslator()
  const { settings, save } = useCaptureSettings()
  // The studio is the extension's surface: its mode and preview are the extension's defaults, so a
  // choice here is the same choice the settings section shows (CAP-31). The stored default lands
  // after mount, so a local override wins until the reader touches the control.
  const [modeOverride, setModeOverride] = useState<CaptureModeName | null>(null)
  const [previewOverride, setPreviewOverride] = useState<boolean | null>(null)
  const extensionDefault = defaultFor(settings.defaults, 'extension')
  const mode: CaptureModeName = modeOverride ?? extensionDefault.mode
  const preview = previewOverride ?? extensionDefault.preview

  const ingest = useMemo(() => readerIngestFor(url, title), [url, title])
  const request = useMemo(
    () => ({ mode: 'url' as const, url: ingest?.url ?? '', title: ingest?.title }),
    [ingest],
  )
  const clean = requestIsClean({ mode: request.mode, url: request.url, title: request.title })
  // CLP-007: the address is stored in its canonical form - lowercase host, no default port, no
  // credentials, no tracking parameters, the rest sorted - so the same page cannot be saved twice
  // under two spellings.
  const cleaned = normalizeCaptureUrl(url)
  const alreadySaved =
    !forceDuplicate &&
    cleaned !== null &&
    savedUrls.some((saved) => isSameCaptureUrl(saved, cleaned))
  const wall = pageText === '' ? null : partialLabel(pageText)
  const archive = archiveNote({ noarchive, noindex })
  const sanitized = useMemo(
    () => (fragment.trim() === '' ? null : sanitizeClip(nodesFromHtml(fragment))),
    [fragment],
  )
  const keptProperties = visibleProperties('page', PROPERTIES)
  const siteTags = offeredTags({ bySite: { 'example.com': ['reading', 'biology'] } }, 'example.com')

  useEffect(() => {
    setSavedUrls(readSavedUrls())
  }, [])

  const runClip = async () => {
    setMessage(null)
    // A bookmark is the lossy mode that never fetches: with the preview off it saves straight away.
    if (mode === 'bookmark' && cleaned !== null) {
      const savedNow = [...readSavedUrls(), cleaned].slice(-100)
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(savedNow))
      setSavedUrls(savedNow)
      setOutcome('saved-to-reader')
      setMessage(t('capture.settings.clip.bookmarkSaved'))
      return
    }
    if (ingest === null) {
      const refusal = cannotSaveThisPage(url)
      setOutcome(refusal.outcome)
      setMessage(
        'That address is not one the clipper can save: only http and https pages are fetched.',
      )
      return
    }
    if (!clean) {
      setMessage('The request carried a field it must never carry, so it was not sent.')
      return
    }
    try {
      const target = cleaned ?? ingest.url
      const reply = await apiSend<Record<string, unknown>>(INGEST_PATH, 'POST', {
        mode: 'url',
        url: target,
        title: ingest.title,
      })
      const decided = outcomeForReply(200, ingest.title !== undefined)
      setOutcome(decided.outcome)
      const text =
        typeof reply.markdown === 'string'
          ? reply.markdown
          : typeof reply.text === 'string'
            ? reply.text
            : ''
      setPageText(text)
      if (typeof reply.html === 'string') setFragment(reply.html)
      // Record it where the queue already looks, so a second clip of the same page is caught in
      // both tabs rather than only in the one that made it.
      const savedNow = [...readSavedUrls(), target].slice(-100)
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(savedNow))
      setSavedUrls(savedNow)
      setForceDuplicate(false)
      setMessage(
        decided.offerBookmark
          ? 'The page could not be read, so the bookmark fallback is offered.'
          : 'Saved to the reader.',
      )
    } catch (e) {
      const status = e instanceof HubApiError ? e.status : 'network-error'
      const decided = outcomeForReply(status, ingest.title !== undefined)
      setOutcome(decided.outcome)
      if (retriesOnSecondBase(status) && status === 'network-error') {
        // One second base for a transport failure, and only one.
        try {
          await apiSend(INGEST_PATH, 'POST', { mode: 'url', url: ingest.url })
          setOutcome('saved-to-reader')
          setMessage('Saved on the second attempt.')
          return
        } catch {
          // The retry is spent; the outcome below is the honest one.
        }
      }
      // With the preview off a failure has no preview to explain it, so the lossy-mode line says what
      // happened instead of leaving the studio quiet (CST-004 rule 3).
      if (!preview) {
        setMessage(t(failureNotice(false).template))
        return
      }
      setMessage(
        decided.offerBookmark
          ? 'The server could not extract this page. Save it as a bookmark instead.'
          : outcomeMessage(decided.outcome).outcome === 'page-too-large'
            ? `The page is over ${Math.round(CLIP_MAX_BYTES / (1024 * 1024))} MB, which is the limit a clip hits first.`
            : 'Nothing was saved. The outcome is shown once, not retried in a loop.',
      )
    }
  }

  return (
    <Panel title="Clip a page" actions={<Link2 className="h-4 w-4 text-indigo-400" />}>
      <div className="space-y-3">
        <div className="flex flex-wrap items-end gap-2">
          <TextField
            label="Page address"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/article"
          />
          <TextField
            label="Title (optional)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Button disabled={alreadySaved} onClick={() => void runClip()}>
            Clip it
          </Button>
        </div>
        <div data-testid="clip-mode" className="flex flex-col gap-2">
          <label className="flex flex-wrap items-center gap-2 text-sm">
            {t('capture.settings.clip.mode')}
            <select
              aria-label={t('capture.settings.clip.mode')}
              value={mode}
              onChange={(event) => {
                const next = event.target.value as CaptureModeName
                setModeOverride(next)
                save({ defaults: setSurfaceMode(settings.defaults, 'extension', next) })
              }}
              className="max-w-full rounded border px-2 py-1 [@media(pointer:coarse)]:min-h-11"
            >
              {CAPTURE_MODES.map((entry) => (
                <option key={entry} value={entry}>
                  {t(modeLabelKey(entry))}
                </option>
              ))}
            </select>
          </label>
          <Toggle
            checked={preview}
            disabled={!previewAllowed(mode)}
            onChange={(next) => {
              setPreviewOverride(next)
              save({ defaults: setPreview(settings.defaults, 'extension', next).defaults })
            }}
            label={t('capture.settings.clip.preview')}
            description={
              previewAllowed(mode)
                ? t('capture.settings.clip.default')
                : t('capture.settings.previewNeedsLossyMode')
            }
          />
        </div>
        {cleaned !== null && cleaned !== url.trim() && (
          <Callout tone="neutral">
            The address is cleaned before it is sent: {cleaned}. A default port, anything before the
            @ and the tracking parameters are dropped, and the rest is sorted.
          </Callout>
        )}
        {alreadySaved && (
          <Callout tone="warning">
            This page is already saved, so clipping it again would make a second item.{' '}
            <Button variant="ghost" onClick={() => setForceDuplicate(true)}>
              Clip it anyway
            </Button>
          </Callout>
        )}
        {ingest !== null && (
          <p className="text-xs text-tertiary">
            The server fetches {placeholderPreview(ingest.url, ingest.title ?? null).url} as an
            anonymous visitor.{' '}
            {publicPageNote().template === 'capture.note.publicPage'
              ? 'What it sees is what is saved, not what you see.'
              : ''}
          </p>
        )}
        {outcome !== null && (
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={outcome === 'saved-to-reader' ? 'success' : 'warning'}>{outcome}</Badge>
            <span className="text-xs text-tertiary">{outcomeMessage(outcome).template}</span>
          </div>
        )}
        {message !== null && <Callout tone="neutral">{message}</Callout>}
        {clipTooLarge(pageText.length) && (
          <Callout tone="warning">This page is over the 5 MB article cap.</Callout>
        )}
        {wall !== null && (
          <Callout tone="warning">
            This page shows a wall ({wall.template}), so the clip is labelled partial. The wall is
            respected:{' '}
            {attemptsBypass() === false ? 'no cookie, header or captcha is ever used' : ''}.{' '}
            {wallNotice().template}
          </Callout>
        )}
        {looksPaywalled(pageText) && wall === null && (
          <Callout tone="warning">The page text mentions a paywall marker.</Callout>
        )}
        {archive !== null && (
          <Callout tone="neutral">
            The page opts out of archiving, which is honoured as a note rather than a refusal.
          </Callout>
        )}

        <div className="space-y-2 rounded-[16px] border border-white/10 p-3">
          <p className="text-sm font-medium">Tags and properties</p>
          <p className="text-xs text-tertiary">
            Only the properties a page can hold are shown:{' '}
            {keptProperties.map((p) => p.name).join(', ')}.
          </p>
          <div className="flex flex-wrap items-end gap-2">
            <TextField
              label="Tag"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              hint="An exact match is reused; a new tag waits for a confirm."
            />
            <Button
              variant="secondary"
              onClick={() => {
                const resolution = resolveTag(tagInput, EXISTING_TAGS, nested)
                if (resolution === null) return
                if (resolution.kind === 'nested-blocked') {
                  setMessage('Nested tags are off, so a slash does not nest this tag.')
                  return
                }
                if (resolution.kind === 'existing') {
                  setPendingTags((prev) => [...new Set([...prev, resolution.tag])])
                  setTagInput('')
                  return
                }
                setMessage(`New tag "${resolution.tag}" — press confirm to create it.`)
                setPendingTags((prev) => [...new Set([...prev, resolution.tag])])
                setTagInput('')
              }}
            >
              Add tag
            </Button>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={nested}
                onChange={(e) => setNested(e.target.checked)}
              />
              Allow nested tags
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            {pendingTags.map((tag) => (
              <Button
                key={tag}
                variant="ghost"
                onClick={() => {
                  const cleared = clearPendingTag(pendingTags, tag, EXISTING_TAGS)
                  setPendingTags([...cleared.pending])
                }}
              >
                {tag} ×
              </Button>
            ))}
          </div>
          {siteTags.length > 0 && (
            <p className="text-xs text-tertiary">
              Last used on this site: {siteTags.join(', ')} — one tap reuses them.
            </p>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <TextField
              label="Pages"
              value={pages}
              onChange={(e) => setPages(e.target.value)}
              error={numberIsValid(pages) ? undefined : 'A number, or leave it empty.'}
            />
            <TextField
              label="Topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              hint={selectOptions(PROPERTIES[3], topic).join(' / ') || 'No option matches.'}
            />
          </div>
        </div>

        <div className="space-y-2 rounded-[16px] border border-white/10 p-3">
          <p className="text-sm font-medium">The fragment that would be stored</p>
          <TextArea
            label="Paste the page fragment (optional)"
            value={fragment}
            onChange={(e) => setFragment(e.target.value)}
            rows={3}
            hint="Scripts, forms, iframes, tracking pixels and positioning styles are removed here."
          />
          {sanitized !== null && (
            <p className="text-xs text-tertiary">
              {sanitized.kept.length} nodes kept, {sanitized.removedCount} removed.
              {removalNotice(sanitized) !== null
                ? ' More than a fifth of the nodes were removed, so the clip says so.'
                : ''}
            </p>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={noarchive}
              onChange={(e) => setNoarchive(e.target.checked)}
            />
            The page says noarchive
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={noindex}
              onChange={(e) => setNoindex(e.target.checked)}
            />
            The page says noindex
          </label>
        </div>

        <div className="space-y-2 rounded-[16px] border border-white/10 p-3">
          <p className="text-sm font-medium">What the extension asks for</p>
          <ul className="list-disc space-y-1 ps-5 text-xs">
            {EXTENSION_PERMISSIONS.map((line) => (
              <li key={line.name}>
                <span className="font-medium">{line.name}</span>: {line.plainWords}
              </li>
            ))}
          </ul>
          <p className="text-xs text-tertiary">
            Host access: {EXTENSION_HOST_PERMISSIONS.join(', ')}.{' '}
            {ALL_SITES_DISCLOSURE.readsAllWebsites
              ? 'All sites is declared, and the install screen says it reads every website.'
              : ''}
          </p>
          <p className="text-xs text-tertiary">
            Clip only mode: {clipOnlyMode().permissions.join(', ')} on{' '}
            {clipOnlyMode().hosts.join(', ')}, with no all-sites access.
          </p>
          <p className="text-xs text-tertiary">
            {hasPreviewPermissions(EXTENSION_PERMISSIONS.map((line) => line.name))
              ? 'A page-reading permission is described in this table.'
              : 'This table describes no page-reading permission, so nothing here needs the page body. The manifest still declares scripting, which is a gap between the two.'}
          </p>
          <p className="text-xs text-tertiary">
            Default access is {defaultAccess().hostAccess};{' '}
            {blockedPageExposure().template === 'capture.permission.blockedPage'
              ? 'the blocked page is reachable from every site, which the disclosure says.'
              : ''}
          </p>
        </div>
      </div>
    </Panel>
  )
}
