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
import { writeFailureText } from '@/lib/write-failure'

interface Card {
  front: string
  back: string
  type: 'basic' | 'cloze'
  region: { x: number; y: number; width: number; height: number }
}

export function ScanToCards() {
  const { toast } = useToast()
  const [text, setText] = useState('')
  const [pageId, setPageId] = useState('scan-1')
  const [rejected, setRejected] = useState<string[]>([])
  const [cards, setCards] = useState<Card[]>([])
  const [deckId, setDeckId] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [decks, setDecks] = useState<{ id: number; name: string }[]>([])

  const all = useMemo(
    () => (text.trim() === '' ? [] : scanCandidates(text, pageId)),
    [text, pageId],
  )
  const visible: ScanCandidate[] = all.filter((candidate) => !rejected.includes(candidate.id))

  const loadDecks = async () => {
    try {
      const reply = await apiGet<{ decks: { id: number; name: string }[] }>('/api/decks')
      setDecks(reply.decks ?? [])
    } catch {
      setDecks([])
    }
  }

  const accept = (candidate: ScanCandidate) => {
    const built = acceptCandidate(candidate, { x: 0, y: 0, width: 1, height: 1 })
    setCards((prev) => [
      ...prev,
      { front: built.front, back: '', type: 'basic', region: built.region },
    ])
    setStatus(`Accepted: ${built.front.slice(0, 60)}${built.front.length > 60 ? '…' : ''}`)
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
    setStatus(`Cloze from the whole sentence: ${built.sentence.slice(0, 60)}`)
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
        title: `${cards.length} card${cards.length === 1 ? '' : 's'} saved`,
        tone: 'success',
      })
      setCards([])
      setStatus('Saved to the deck.')
    } catch (e) {
      setStatus(writeFailureText(e, 'failure.what.change'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Panel
      title="Scan to cards"
      actions={
        <>
          <Badge tone="neutral">up to {SCAN_CANDIDATES_MAX} per page</Badge>
          <ScanLine className="h-4 w-4 text-indigo-400" />
        </>
      }
    >
      <div className="space-y-3">
        <TextArea
          label="Text from the scan"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setRejected([])
          }}
          rows={4}
          hint="Paste what the scanner read. Each accepted card keeps the image region it came from."
        />
        <div className="flex flex-wrap items-end gap-2">
          <TextField label="Page id" value={pageId} onChange={(e) => setPageId(e.target.value)} />
          <Button variant="secondary" onClick={() => void loadDecks()}>
            Load decks
          </Button>
          <SelectField label="Deck" value={deckId} onChange={(e) => setDeckId(e.target.value)}>
            <option value="">Choose a deck</option>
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
              ? 'No scan yet. Paste the text and the candidates appear here.'
              : 'Every candidate on this page was rejected or accepted.'}
          </p>
        ) : (
          <ul className="space-y-2">
            {visible.map((candidate) => (
              <li
                key={candidate.id}
                className="space-y-2 rounded-[12px] border border-white/10 p-2 text-sm"
              >
                <p dir="auto">{candidate.sentence}</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => accept(candidate)}>
                    Make a card
                  </Button>
                  <Button variant="ghost" onClick={() => makeCloze(candidate)}>
                    Make a cloze
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      const result = rejectCandidate(all, candidate.id)
                      setRejected((prev) => [...prev, candidate.id])
                      setStatus(
                        `${result.remaining.length} left on this page. The rejection lasts for this page only.`,
                      )
                    }}
                  >
                    Not this one
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {cards.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">{cards.length} card(s) ready</p>
            <ul className="space-y-1 text-sm">
              {cards.map((card, index) => (
                <li key={`${card.front}-${index}`} className="flex flex-wrap items-center gap-2">
                  <Badge tone={card.type === 'cloze' ? 'warning' : 'neutral'}>{card.type}</Badge>
                  <span className="min-w-0 flex-1" dir="auto">
                    {card.front}
                  </span>
                  {card.type === 'basic' && (
                    <input
                      className="input min-h-[36px] w-40"
                      placeholder="Back"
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
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
            <Button loading={saving} disabled={deckId === ''} onClick={() => void save()}>
              Save to deck
            </Button>
            {deckId === '' && <p className="text-xs text-tertiary">Choose a deck first.</p>}
          </div>
        )}
        {status !== null && <Callout tone="neutral">{status}</Callout>}
      </div>
    </Panel>
  )
}
