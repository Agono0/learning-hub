'use client'

/**
 * The guided publish flow (product audit G1): pick a deck, describe it, choose
 * who can join, then get a link. No JSON, no ids to type. The raw manifest
 * forms stay under Advanced for power users.
 */
import { useMemo, useState } from 'react'
import { issueInviteToken } from '@learning-hub/core/share-channels'
import {
  MAX_UPDATE_NOTE_LENGTH,
  prepareUpdateNote,
} from '@learning-hub/core/share-channels/update-note'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, Panel, TextField, TextArea } from '@/ui'
import {
  newInviteSecret,
  readInviteSecret,
  shareLinkFor,
  writeInviteSecret,
} from '@/lib/share-links'
import { shareAction } from './api'
import { DeckPicker } from './DeckPicker'
import { InviteManager } from './InviteManager'
import { ShareLinkCard } from './ShareLinkCard'
import type { ChannelManifestView, ChannelVisibilityView, DeckOptionView } from './types'

const HANDLE_KEY = 'lh-share-handle'

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return slug === '' ? 'channel' : slug
}

function randomSuffix(): string {
  const bytes = new Uint8Array(3)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

type PublishResult = {
  manifest: ChannelManifestView
  link: string | null
  inviteLink: string | null
}

export function ShareWizard({ onPublished }: { onPublished?: () => void }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale ?? 'en'), [locale])
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [deck, setDeck] = useState<DeckOptionView | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [handle, setHandle] = useState(() => {
    try {
      return window.localStorage.getItem(HANDLE_KEY) ?? ''
    } catch {
      return ''
    }
  })
  const [visibility, setVisibility] = useState<ChannelVisibilityView>('link')
  const [changelog, setChangelog] = useState('')
  // The version-1 note is the same field as any later one (UPN-001): one line, capped, no links.
  const note = prepareUpdateNote(changelog)
  const [channelId, setChannelId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<PublishResult | null>(null)

  function chooseDeck(picked: DeckOptionView) {
    setDeck(picked)
    setTitle((current) => (current.trim() === '' ? picked.name : current))
    setChannelId(`${slugify(picked.name)}-${randomSuffix()}`)
  }

  async function publish() {
    if (!deck) return
    setBusy(true)
    setError(null)
    try {
      try {
        window.localStorage.setItem(HANDLE_KEY, handle.trim())
      } catch {
        /* not remembered, still used for this publish */
      }
      const published = await shareAction<{
        ok: boolean
        manifest?: ChannelManifestView
        error?: string
        skipped?: { cardId: number; reason: string }[]
      }>({
        action: 'publish-from-library',
        deckId: deck.id,
        channelId,
        title: title.trim(),
        authorHandle: handle.trim(),
        visibility,
        ...(description.trim() === '' ? {} : { description: description.trim() }),
        changelog: note.note ?? 'Initial publication',
      })
      if (!published.ok || !published.manifest) {
        setError(published.error ?? 'Could not publish that deck.')
        return
      }
      const hosted = await shareAction<{ ok: boolean; error?: string }>({
        action: 'host',
        manifest: published.manifest,
      })
      if (!hosted.ok) {
        setError(hosted.error ?? 'Published, but this hub could not host the channel.')
        return
      }
      const link = shareLinkFor({ channelId })
      let inviteLink: string | null = null
      if (visibility === 'invite') {
        let secret = readInviteSecret(channelId)
        if (!secret) {
          secret = newInviteSecret()
          writeInviteSecret(channelId, secret)
        }
        const token = issueInviteToken(channelId, secret)
        const registered = await shareAction<{ ok: boolean; error?: string }>({
          action: 'invite-register',
          channelId,
          token,
          label: 'First invite',
        })
        if (!registered.ok) {
          setError(registered.error ?? 'Published, but the invite could not be registered.')
        }
        inviteLink = shareLinkFor({ channelId, inviteToken: token })
      }
      setResult({ manifest: published.manifest, link, inviteLink })
      setStep(4)
      onPublished?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const steps = ['Choose material', 'Describe it', 'Who can join', 'Share']

  return (
    <Panel title="Share study materials">
      <ol className="flex flex-wrap gap-2 text-xs" aria-label="Publish steps">
        {steps.map((label, index) => {
          const number = (index + 1) as 1 | 2 | 3 | 4
          const active = step === number
          return (
            <li key={label}>
              <Badge tone={active ? 'accent' : 'neutral'}>
                {number}. {label}
              </Badge>
            </li>
          )
        })}
      </ol>

      {error && <Callout tone="warning">{error}</Callout>}

      {step === 1 && (
        <div className="space-y-3">
          <p className="text-sm text-secondary">
            Pick the deck to share. Subscribers get a copy they can study, and your later updates
            reach them without touching their notes, progress or schedule.
          </p>
          {/* NDL-001.3: the sheet says what a share reaches, so nobody mistakes it for a directory. */}
          <p className="text-xs text-tertiary">{t('l11b.share.reach')}</p>
          <DeckPicker selectedId={deck?.id ?? null} onSelect={chooseDeck} />
          <div className="flex justify-end">
            <Button disabled={!deck} onClick={() => setStep(2)}>
              Continue
            </Button>
          </div>
        </div>
      )}

      {step === 2 && deck && (
        <div className="space-y-3">
          <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <TextField
            label="Your public handle"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            hint="A nickname subscribers see. Never your real name unless you type it."
          />
          <TextArea
            label="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
          />
          <TextField
            label="Channel id"
            value={channelId}
            onChange={(e) => setChannelId(e.target.value)}
            hint="Used in the share link. Changing it later means a new link."
          />
          <div className="flex justify-between">
            <Button variant="secondary" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button
              disabled={title.trim() === '' || handle.trim() === '' || channelId.trim() === ''}
              onClick={() => setStep(3)}
            >
              Continue
            </Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-3">
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Who can join</legend>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="radio"
                name="visibility"
                checked={visibility === 'link'}
                onChange={() => setVisibility('link')}
              />
              <span>
                <span className="font-medium">Anyone with the link</span>
                <span className="block text-xs text-tertiary">
                  Good for a class or a public deck. You can still stop hosting it later.
                </span>
              </span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="radio"
                name="visibility"
                checked={visibility === 'invite'}
                onChange={() => setVisibility('invite')}
              />
              <span>
                <span className="font-medium">Invite only</span>
                <span className="block text-xs text-tertiary">
                  This hub checks every invite and refuses anyone without a live one. You can revoke
                  a link at any time.
                </span>
              </span>
            </label>
          </fieldset>
          {/* Spec 10.102 NDL-001.3: the sheet says the reach in plain words, so an owner sharing with a
              class never reads it as consent to a directory. */}
          <Callout tone="neutral">
            <span dir={dir}>{t('l6.share.linkOnly')}</span>
          </Callout>
          <TextField
            label="Changelog for version 1 (optional)"
            value={changelog}
            onChange={(e) => setChangelog(e.target.value)}
            placeholder="Initial publication"
          />
          <p className="text-xs text-tertiary">
            One line, {MAX_UPDATE_NOTE_LENGTH} characters at most, no links.
          </p>
          {!note.ok && (
            <p className="text-xs text-danger" role="alert">
              {note.error === 'too-long'
                ? `The note is longer than ${MAX_UPDATE_NOTE_LENGTH} characters.`
                : 'The note cannot contain a link. Say what changed instead.'}
            </p>
          )}
          <div className="flex justify-between">
            <Button variant="secondary" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button disabled={busy || !note.ok} onClick={() => void publish()}>
              {busy ? 'Publishing…' : 'Publish and get a link'}
            </Button>
          </div>
        </div>
      )}

      {step === 4 && result && (
        <div className="space-y-4">
          <Callout tone="success">
            "{result.manifest.title}" is published at version {result.manifest.currentVersion} and
            hosted on this hub.
          </Callout>
          <ShareLinkCard
            title={result.manifest.title}
            link={result.inviteLink ?? result.link}
            visibility={result.manifest.visibility}
            inviteLabel={result.inviteLink ? 'Send this one link' : undefined}
          />
          {result.manifest.visibility === 'invite' && (
            <div className="space-y-2 border-t border-neutral-100 pt-3 dark:border-(--hub-border)">
              <h3 className="text-sm font-medium">Invite links</h3>
              <InviteManager channelId={result.manifest.channelId} />
            </div>
          )}
          <p className="text-xs text-tertiary">
            When the deck changes, publish the next version from Hosting. Subscribers see it the
            next time they check.
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              setStep(1)
              setDeck(null)
              setResult(null)
              setTitle('')
              setDescription('')
              setChangelog('')
              setVisibility('link')
            }}
          >
            Share another deck
          </Button>
        </div>
      )}
    </Panel>
  )
}
