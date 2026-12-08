'use client'

/**
 * A scan turned into cards (spec 17.05 OCR-005) on `/ingest`.
 *
 * The candidates come from the reading pipeline's own extractor, so a sentence worth a card from a
 * page is worth a card from a photo: ten per page, each accepted one keeping the image region it came
 * from, a cloze keeping the whole sentence as its context, and a rejection lasting for this page only.
 * The accepted cards are written through the same bulk endpoint the ingest studio uses.
 */
import { useMemo, useState } from 'react'
import { ScanLine } from 'lucide-react'
import {
  SCAN_CANDIDATES_MAX,
  acceptCandidate,
  clozeFromScan,
  rejectCandidate,
  scanCandidates,
  type ScanCandidate,
} from '@learning-hub/core/capture/scan-to-card'
import { apiGet, apiSend } from '@/lib/transport'
import { Button } from '@/ui/Button'
import { Badge, Callout } from '@/ui/Feedback'
import { SelectField, TextArea, TextField } from '@/ui/Field'
import { Panel } from '@/ui/Panel'
import { useToast } from '@/ui/Toast'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useReadResult } from '@/lib/read-state'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { writeFailureText } from '@/lib/write-failure'
import { trackEvent } from '@/lib/analytics'
import { bucketCount } from '@learning-hub/core/telemetry'
import './capture-lane-catalogs'

interface Card {
  front: string
  back: string
  type: 'basic' | 'cloze'
  region: { x: number; y: number; width: number; height: number }
}

export function ScanToCards() {
  const { t } = useAppTranslator()
  const { toast } = useToast()
  const [text, setText] = useState('')
  const [pageId, setPageId] = useState('scan-1')
  const [rejected, setRejected] = useState<string[]>([])
  const [cards, setCards] = useState<Card[]>([])
  const [deckId, setDeckId] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  // A deck list that failed to read is not an empty deck list: the picker says the read failed
  // instead of offering a dropdown with nothing in it (#2995). `deckAttempt` is the read's key, so
  // the button both starts the read and retries it.
  const [deckAttempt, setDeckAttempt] = useState(0)
  const decksRead = useReadResult(
    () => apiGet<{ decks: { id: number; name: string }[] }>('/api/decks'),
    String(deckAttempt),
    { enabled: deckAttempt > 0 },
  )
  const decks = decksRead.state.status === 'ready' ? (decksRead.state.data.decks ?? []) : []

  const all = useMemo(
    () => (text.trim() === '' ? [] : scanCandidates(text, pageId)),
    [text, pageId],
  )
  const visible: ScanCandidate[] = all.filter((candidate) => !rejected.includes(candidate.id))

  const accept = (candidate: ScanCandidate) => {
    const built = acceptCandidate(candidate, { x: 0, y: 0, width: 1, height: 1 })
    setCards((prev) => [
      ...prev,
      { front: built.front, back: '', type: 'basic', region: built.region },
    ])
    setStatus(
      t('capture.scan.cards.accepted', {
        text: `${built.front.slice(0, 60)}${built.front.length > 60 ? '…' : ''}`,
      }),
    )
  }

  const makeCloze = (candidate: ScanCandidate) => {
    const words = candidate.sentence.split(' ').filter((word) => word.length > 3)
    const blank = words[0] ?? candidate.sentence
    const built = clozeFromScan(candidate, blank)
    setCards((prev) => [
      ...prev,
      {
        front: built.front,
        back: built.back,
        type: 'cloze',
        region: { x: 0, y: 0, width: 1, height: 1 },
      },
    ])
    setStatus(t('capture.scan.cards.cloze', { text: built.sentence.slice(0, 60) }))
  }

  const save = async () => {
    if (deckId === '' || cards.length === 0) return
    setSaving(true)
    try {
      await apiSend<{ created: number }>('/api/cards?bulk=1', 'PUT', {
        deckId: Number(deckId),
        items: cards.map((card) =>
          card.type === 'cloze'
            ? {
                type: 'cloze',
                content: { cloze: { text: card.front, answers: [card.back], mode: 'basic' } },
                tags: ['scan'],
                source: pageId,
              }
            : {
                type: 'basic',
                content: { basic: { front: card.front, back: card.back } },
                tags: ['scan'],
                source: pageId,
              },
        ),
      })
      toast({
        title: t('capture.scan.cards.saved', { n: cards.length }),
        tone: 'success',
      })
      void trackEvent('ingest.completed', '/capture/scan', {
        kind: 'scan',
        cards: bucketCount(cards.length),
      })
      setCards([])
      setStatus(t('capture.scan.cards.savedStatus'))
    } catch (e) {
      setStatus(writeFailureText(e, 'failure.what.change'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Panel
      title={t('capture.scan.cards.title')}
      actions={
        <>
          <Badge tone="neutral">
            {t('capture.scan.cards.limit', { max: SCAN_CANDIDATES_MAX })}
          </Badge>
          <ScanLine className="h-4 w-4 text-indigo-400" />
        </>
      }
    >
      <div className="space-y-3">
        <TextArea
          label={t('capture.scan.cards.input')}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setRejected([])
          }}
          rows={4}
          hint={t('capture.scan.cards.inputHint')}
        />
        <div className="flex flex-wrap items-end gap-2">
          <TextField
            label={t('capture.scan.cards.pageId')}
            value={pageId}
            onChange={(e) => setPageId(e.target.value)}
          />
          <Button variant="secondary" onClick={() => setDeckAttempt((n) => n + 1)}>
            {t('capture.scan.cards.loadDecks')}
          </Button>
          {decksRead.state.status === 'failed' ? (
            <LocalizedLoadFailure
              error={decksRead.state.error}
              what={t('capture.scan.cards.deck')}
              onRetry={() => setDeckAttempt((n) => n + 1)}
            />
          ) : null}
          <SelectField
            label={t('capture.scan.cards.deck')}
            value={deckId}
            onChange={(e) => setDeckId(e.target.value)}
          >
            <option value="">{t('capture.scan.cards.deckChoose')}</option>
            {decks.map((deck) => (
              <option key={deck.id} value={deck.id}>
                {deck.name}
              </option>
            ))}
          </SelectField>
        </div>
        {visible.length === 0 ? (
          <p className="text-sm text-tertiary">
            {text.trim() === ''
              ? t('capture.scan.cards.empty')
              : all.length === 0
                ? // Nothing was extracted, so nothing was rejected or accepted. Saying the person
                  // turned every candidate down describes a decision they never made (#5757).
                  t('capture.scan.cards.noneFound')
                : t('capture.scan.cards.emptyAll')}
          </p>
        ) : (
          <ul className="space-y-2">
            {visible.map((candidate) => (
              <li
                key={candidate.id}
                className="space-y-2 rounded-[12px] border border-neutral-200 dark:border-white/10 p-2 text-sm"
              >
                <p dir="auto">{candidate.sentence}</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => accept(candidate)}>
                    {t('capture.scan.cards.makeCard')}
                  </Button>
                  <Button variant="ghost" onClick={() => makeCloze(candidate)}>
                    {t('capture.scan.cards.makeCloze')}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      const result = rejectCandidate(all, candidate.id)
                      setRejected((prev) => [...prev, candidate.id])
                      setStatus(t('capture.scan.cards.left', { n: result.remaining.length }))
                    }}
                  >
                    {t('capture.scan.cards.reject')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {cards.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">
              {t('capture.scan.cards.ready', { n: cards.length })}
            </p>
            <ul className="space-y-1 text-sm">
              {cards.map((card, index) => (
                <li key={`${card.front}-${index}`} className="flex flex-wrap items-center gap-2">
                  <Badge tone={card.type === 'cloze' ? 'warning' : 'neutral'}>
                    {t(
                      card.type === 'cloze'
                        ? 'capture.scan.cards.type.cloze'
                        : 'capture.scan.cards.type.basic',
                    )}
                  </Badge>
                  <span className="min-w-0 basis-full sm:flex-1 sm:basis-0" dir="auto">
                    {card.front}
                  </span>
                  {card.type === 'basic' && (
                    <input
                      className="input min-h-[36px] w-40"
                      placeholder={t('capture.scan.cards.back')}
                      value={card.back}
                      onChange={(e) =>
                        setCards((prev) =>
                          prev.map((entry, i) =>
                            i === index ? { ...entry, back: e.target.value } : entry,
                          ),
                        )
                      }
                    />
                  )}
                  <Button
                    variant="ghost"
                    onClick={() => setCards((prev) => prev.filter((_, i) => i !== index))}
                  >
                    {t('capture.scan.cards.remove')}
                  </Button>
                </li>
              ))}
            </ul>
            <Button loading={saving} disabled={deckId === ''} onClick={() => void save()}>
              {t('capture.scan.cards.save')}
            </Button>
            {deckId === '' && (
              <p className="text-xs text-tertiary">{t('capture.scan.cards.deckFirst')}</p>
            )}
          </div>
        )}
        {status !== null && <Callout tone="neutral">{status}</Callout>}
      </div>
    </Panel>
  )
}
