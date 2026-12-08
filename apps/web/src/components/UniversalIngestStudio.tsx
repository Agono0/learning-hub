'use client'

/**
 * Universal Ingest Studio — Advanced multi-modal card extraction & curation workbench.
 * Supports lecture transcripts, academic papers, syntax codebases, and markdown study notes.
 */
import { useEffect, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import {
  BookOpen,
  CheckCircle2,
  Code2,
  Copy,
  Edit2,
  FileText,
  Save,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import { Badge, Button, Callout, IconButton, Panel, SelectField, TextArea, TextField } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { MathText } from '@/ui/MathText'
import { useAppTranslator } from '@/lib/use-app-translator'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { trackEvent } from '@/lib/analytics'
import { bucketCount } from '@learning-hub/core/telemetry'
import '@/ui/lane-catalogs/subsets/src-components--c1-capture-intake'
import '@/ui/lane-catalogs/subsets/src-components--l10c-studios'

/** The extract button waits for this many characters, and the panel now says so (#2813). */
/**
 * Minimum paste length the extract button accepts. The panel says the number in words
 * ("at least ten characters"), so `studios.ingest.minLength` carries it in both locales:
 * change the constant and the two catalog values together.
 */
const MIN_EXTRACT_CHARS = 10

export type IngestMediaType = 'youtube' | 'pdf' | 'code' | 'notes'

export interface EditableIngestedCard {
  id: string
  front: string
  back: string
  format: 'basic' | 'cloze' | 'mcq'
  sourceReference?: string
  selected: boolean
}

export interface IngestResponse {
  ok: boolean
  kind: string
  cardCount: number
  segmentCount?: number
  cards: Array<{
    front: string
    back: string
    format: 'basic' | 'cloze' | 'mcq'
    sourceReference?: string
  }>
  items: Array<{ type: string; content: unknown }>
}

const KIND_MAP: Record<
  IngestMediaType,
  'youtube_transcript' | 'academic_paper' | 'code_files' | 'markdown_notes'
> = {
  youtube: 'youtube_transcript',
  pdf: 'academic_paper',
  code: 'code_files',
  notes: 'markdown_notes',
}

/** A refusal from the bulk write carries no error object of its own; this stands in for one so the
 *  shared write-failure wording can name the card that did not save, as every other write does. */
const REFUSED_CARD = new Error('a card the bulk write refused')

const SAMPLE_DATA: Record<IngestMediaType, { title: string; content: string; urlOrFile?: string }> =
  {
    youtube: {
      title: 'MIT 6.006 - Intro to Algorithms',
      urlOrFile: 'https://youtube.com/watch?v=ZaK6c0u3dYI',
      content: `00:00:30.000
In this lecture we formally define asymptotic notation and worst-case running time.

00:01:45.000
Merge sort operates by divide and conquer, recursively splitting arrays in halves.

00:03:10.000
The master theorem provides a cookbook solution for recurrences of the form T(n) = aT(n/b) + f(n).`,
    },
    pdf: {
      title: 'Attention Is All You Need (Vaswani et al.)',
      content: `In this work we propose the Transformer, a model architecture eschewing recurrence.

Definition 1.1: Scaled Dot-Product Attention is an attention mechanism computed by dividing dot products of queries and keys by the square root of their dimension.
$$Attention(Q, K, V) = softmax(\\frac{QK^T}{\\sqrt{d_k}})V$$

Theorem 2.1 (Multi-Head Projection): Multi-head attention allows the model to jointly attend to information from different representation subspaces.
$$MultiHead(Q, K, V) = Concat(head_1, ..., head_h)W^O$$`,
    },
    code: {
      title: 'FSRS-6 Algorithm Implementation',
      urlOrFile: 'fsrs.ts',
      content: `export interface FSRSCard {
  stability: number
  difficulty: number
  due: string
}

export function nextInterval(stability: number, desiredRetention: number): number {
  return Math.round(9 * stability * (1 / desiredRetention - 1))
}

export function retrievability(elapsedDays: number, stability: number): number {
  return Math.pow(1 + elapsedDays / (9 * stability), -1)
}`,
    },
    notes: {
      title: 'Cognitive Science & Memory Consolidation',
      content: `# Memory Consolidation Highlights

- **Long-term Potentiation**: A persistent strengthening of synapses based on recent patterns of activity.
- The neurotransmitter {{c1::Glutamate}} binds to AMPA and NMDA receptors to trigger synaptic plasticity.

Q: What is the testing effect according to Roediger & Karpicke (2006)?
A: Active retrieval practice produces stronger, longer-lasting memory traces than passive restudy.

Desirable Difficulties :: Learning tasks that require effortful processing and enhance long-term retention.`,
    },
  }

export function UniversalIngestStudio() {
  const { t } = useAppTranslator()
  const [media, setMedia] = useState<IngestMediaType>('youtube')
  // Empty on purpose: the sample material is one button away (`studios.ingest.loadSample`), and a form
  // that opens holding a lecture nobody pasted invites the reader to submit a source that does not
  // exist.
  const [title, setTitle] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [filename, setFilename] = useState('main.ts')
  const [rawText, setRawText] = useState('')
  const [deckId, setDeckId] = useState<number | ''>('')
  const [customTags, setCustomTags] = useState('ingest')

  const [cards, setCards] = useState<EditableIngestedCard[]>([])
  // #2813: the bulk write already answers with the index of every card it refused, and the screen
  // threw that away, so a save that lost one card of twenty said one sentence for the whole run.
  // The ids are kept so the card that did not land can say so on itself.
  const [refusedCardIds, setRefusedCardIds] = useState<string[]>([])
  const [editingCardId, setEditingCardId] = useState<string | null>(null)

  const decks = useQuery<{ decks: Array<{ id: number; name: string }> }>({
    queryKey: ['decks-for-ingest'],
    queryFn: () => apiGet('/api/decks'),
  })

  useEffect(() => {
    if (deckId === '' && decks.data?.decks[0]) {
      setDeckId(decks.data.decks[0].id)
    }
  }, [decks.data, deckId])

  const ingestMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.import'),
    mutationFn: () =>
      apiSend<IngestResponse>('/api/ingest/multimodal', 'POST', {
        kind: KIND_MAP[media],
        rawContent: rawText,
        title: title.trim() || 'Ingested Source',
        sourceUrl: media === 'youtube' && sourceUrl.trim() ? sourceUrl.trim() : undefined,
        filename: media === 'code' ? filename.trim() || 'code.ts' : undefined,
      }),
    onSuccess: (data) => {
      const formatted: EditableIngestedCard[] = data.cards.map((c, index) => ({
        id: `ingest-${Date.now()}-${index}`,
        front: c.front,
        back: c.back,
        format: c.format,
        sourceReference: c.sourceReference,
        selected: true,
      }))
      setCards(formatted)
    },
  })

  const saveMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.import'),
    mutationFn: (cardsToSave: EditableIngestedCard[]) => {
      const tagList = customTags
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)

      const items = cardsToSave.map((c) => {
        if (c.format === 'cloze') {
          return {
            type: 'cloze',
            content: {
              cloze: {
                text: c.front,
                answers: [c.back],
                mode: 'basic',
              },
            },
            tags: [...tagList, media],
            source: c.sourceReference ?? (title.trim() || 'ingest'),
          }
        }
        return {
          type: 'basic',
          content: {
            basic: {
              front: c.front,
              back: c.back,
            },
          },
          tags: [...tagList, media],
          source: c.sourceReference ?? (title.trim() || 'ingest'),
        }
      })

      return apiSend<{ ok?: boolean; created: number; cardIds: number[]; rejected: unknown[] }>(
        '/api/cards?bulk=1',
        'PUT',
        {
          deckId: Number(deckId),
          items,
        },
      )
    },
    onMutate: () => setRefusedCardIds([]),
    onSuccess: (data, cardsToSave) => {
      // #2813: `rejected` names the index of each card the bulk write refused, in the order it was
      // sent, so the card it belongs to can be marked instead of the whole save being reported as
      // one failure. The index is read against the cards this call sent, not the current list.
      const refused = (data.rejected ?? []) as Array<{ index?: number }>
      setRefusedCardIds(
        refused
          .map((entry) => cardsToSave[entry.index ?? -1]?.id)
          .filter((id): id is string => typeof id === 'string'),
      )
      // The ingest kind is the one the request already carried, not a second vocabulary invented
      // for the event; the card count is a band because the exact number is one person's session.
      void trackEvent('ingest.completed', '/capture/ingest', {
        kind: KIND_MAP[media],
        cards: bucketCount(data.created),
      })
    },
  })

  const handleMediaChange = (newMedia: IngestMediaType) => {
    setMedia(newMedia)
    // Switching medium clears rather than refills: filling it with the sample would put invented
    // material back in the form the reader just emptied.
    setTitle('')
    setSourceUrl('')
    setRawText('')
    setCards([])
    ingestMutation.reset()
    saveMutation.reset()
  }

  const loadSample = () => {
    const sample = SAMPLE_DATA[media]
    setTitle(sample.title)
    setRawText(sample.content)
    if (media === 'youtube') setSourceUrl(sample.urlOrFile ?? '')
    if (media === 'code') setFilename(sample.urlOrFile ?? 'code.ts')
  }

  // #2813: after a successful save the button stayed disabled, so a second pass - a different
  // deck, or the cards left unselected - meant pasting and extracting the whole document again.
  // Any edit after a save starts a new save, so the guard clears on the first change and still
  // holds until then, which is what stops a double write.
  const startNewSave = () => {
    if (saveMutation.isSuccess) saveMutation.reset()
    // An edit starts a new save, so a card the last one refused stops being marked here.
    if (refusedCardIds.length > 0) setRefusedCardIds([])
  }

  const toggleSelectCard = (id: string) => {
    startNewSave()
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, selected: !c.selected } : c)))
  }

  const selectAll = (selected: boolean) => {
    startNewSave()
    setCards((prev) => prev.map((c) => ({ ...c, selected })))
  }

  const updateCardContent = (id: string, front: string, back: string) => {
    startNewSave()
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, front, back } : c)))
  }

  const removeCard = (id: string) => {
    startNewSave()
    setCards((prev) => prev.filter((c) => c.id !== id))
  }

  const selectedCount = cards.filter((c) => c.selected).length
  const savedDeckName = decks.data?.decks.find((d) => d.id === deckId)?.name ?? ''
  const isYoutube = media === 'youtube'
  const isCode = media === 'code'

  return (
    <div className="space-y-6">
      <Tabs
        label={t('studios.ingest.formatLabel')}
        value={media}
        onChange={handleMediaChange}
        items={[
          {
            key: 'youtube',
            label: t('studios.ingest.format.youtube'),
            icon: <Video className="h-4 w-4" />,
          },
          {
            key: 'pdf',
            label: t('studios.ingest.format.pdf'),
            icon: <FileText className="h-4 w-4" />,
          },
          {
            key: 'code',
            label: t('studios.ingest.format.code'),
            icon: <Code2 className="h-4 w-4" />,
          },
          {
            key: 'notes',
            label: t('studios.ingest.format.notes'),
            icon: <BookOpen className="h-4 w-4" />,
          },
        ]}
      />

      <Panel>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
              {t('studios.ingest.sourceHeading')}
            </h3>
            <button
              type="button"
              onClick={loadSample}
              className="text-xs text-ac-text hover:text-ac-text dark:text-indigo-400 font-medium flex items-center gap-1"
            >
              <Copy className="h-3 w-3" /> {t('studios.ingest.loadSample')}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              label={t('studios.ingest.titleLabel')}
              value={title}
              maxLength={200}
              placeholder={t('studios.ingest.titlePlaceholder')}
              onChange={(e) => setTitle(e.target.value)}
            />
            {isYoutube ? (
              <TextField
                label={t('studios.ingest.youtubeLabel')}
                hint={t('studios.ingest.youtubeHint')}
                type="url"
                value={sourceUrl}
                placeholder={t('studios.ingest.youtubePlaceholder')}
                onChange={(e) => setSourceUrl(e.target.value)}
              />
            ) : isCode ? (
              <TextField
                label={t('studios.ingest.fileNameLabel')}
                hint={t('studios.ingest.fileNameHint')}
                value={filename}
                maxLength={200}
                placeholder={t('studios.ingest.fileNamePlaceholder')}
                onChange={(e) => setFilename(e.target.value)}
              />
            ) : (
              <TextField
                label={t('studios.ingest.tagsLabel')}
                hint={t('studios.ingest.tagsHint')}
                value={customTags}
                placeholder={t('studios.ingest.tagsPlaceholder')}
                onChange={(e) => {
                  startNewSave()
                  setCustomTags(e.target.value)
                }}
              />
            )}
          </div>

          <TextArea
            label={
              media === 'youtube'
                ? t('studios.ingest.input.youtube')
                : media === 'pdf'
                  ? t('studios.ingest.input.pdf')
                  : media === 'code'
                    ? t('studios.ingest.input.code')
                    : t('studios.ingest.input.notes')
            }
            className="font-mono text-xs leading-relaxed"
            value={rawText}
            rows={10}
            onChange={(e) => setRawText(e.target.value)}
          />

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-tertiary">
              {t('capture.intake.characters', { count: rawText.length })} ·{' '}
              {t('capture.intake.lines', {
                count: rawText.split(/\r?\n/).filter(Boolean).length,
              })}
            </span>

            <Button
              icon={<Sparkles className="h-4 w-4" />}
              loading={ingestMutation.isPending}
              disabled={rawText.trim().length < MIN_EXTRACT_CHARS}
              onClick={() => {
                saveMutation.reset()
                ingestMutation.mutate()
              }}
            >
              {t('studios.ingest.extract')}
            </Button>
          </div>

          {/* #2813: the button was disabled under ten characters with nothing on the panel saying
              why, so a reader with a short paste saw a dead control and no reason for it. */}
          {rawText.length > 0 && rawText.trim().length < MIN_EXTRACT_CHARS ? (
            <p className="text-xs text-tertiary" role="status">
              {t('studios.ingest.minLength')}
            </p>
          ) : null}

          {ingestMutation.isError ? (
            <Callout tone="danger" title={t('studios.ingest.ingestFailed')}>
              {writeFailureText(ingestMutation.error, 'failure.what.material')}
            </Callout>
          ) : null}
        </div>
      </Panel>

      {/* Generated Cards Curation HUD */}
      {cards.length > 0 ? (
        <Panel
          title={
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2">
                <span>{t('studios.ingest.previewHeading')}</span>
                <Badge tone="cyan">{cards.length} extracted</Badge>
                <Badge tone={selectedCount > 0 ? 'success' : 'neutral'}>
                  {selectedCount} selected
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => selectAll(true)}
                  className="text-xs text-ac-text hover:underline"
                >
                  {t('studios.ingest.selectAll')}
                </button>
                <span className="text-faint">·</span>
                <button
                  type="button"
                  onClick={() => selectAll(false)}
                  className="text-xs text-tertiary hover:underline"
                >
                  {t('studios.ingest.deselectAll')}
                </button>
              </div>
            </div>
          }
        >
          <div className="space-y-4">
            {/* The deck select's options are this read. A failed read drew "no decks" inside the
                select and left Save disabled, with nothing saying the read had failed. */}
            {decks.isError ? (
              <LocalizedLoadFailure
                error={decks.error}
                what={t('failure.what.decks')}
                onRetry={() => void decks.refetch()}
              />
            ) : null}
            <div className="panel-inset flex flex-col gap-3 sm:flex-row sm:items-end p-4">
              <SelectField
                label={t('studios.ingest.deckLabel')}
                className="flex-1"
                value={deckId}
                onChange={(e) => {
                  startNewSave()
                  setDeckId(e.target.value ? Number(e.target.value) : '')
                }}
              >
                {decks.data !== undefined && decks.data.decks.length === 0 ? (
                  <option value="">{t('studios.ingest.noDecks')}</option>
                ) : null}
                {(decks.data?.decks ?? []).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </SelectField>

              <TextField
                label={t('studios.ingest.tagsFieldLabel')}
                className="flex-1"
                value={customTags}
                placeholder={t('studios.ingest.tagsPlaceholder')}
                onChange={(e) => setCustomTags(e.target.value)}
              />

              <Button
                icon={<Save className="h-4 w-4" />}
                loading={saveMutation.isPending}
                disabled={
                  deckId === '' ||
                  selectedCount === 0 ||
                  // #2813: a save that refused cards keeps the button live. The refused cards are
                  // still selected, so pressing it again is the retry rather than a second write.
                  (saveMutation.isSuccess && refusedCardIds.length === 0)
                }
                onClick={() => saveMutation.mutate(cards.filter((c) => c.selected))}
              >
                {t('studios.ingest.save', { count: selectedCount })}
              </Button>
            </div>

            {saveMutation.isSuccess && saveMutation.data ? (
              <Callout tone="success" title={t('studios.ingest.saved')}>
                <div className="flex items-center gap-2 text-xs">
                  <CheckCircle2 className="h-4 w-4 text-status-success-text" />
                  <span>
                    {t('studios.ingest.savedTo', {
                      count: saveMutation.data.created ?? 0,
                      deck: savedDeckName || t('studios.ingest.selectedDeck'),
                    })}
                  </span>
                </div>
              </Callout>
            ) : null}

            {saveMutation.isError ? (
              <Callout tone="danger" title={t('studios.ingest.saveFailed')}>
                {writeFailureText(saveMutation.error, 'failure.what.cards')}
              </Callout>
            ) : null}

            <div className="space-y-3">
              {cards.map((card, idx) => {
                const isEditing = editingCardId === card.id
                const isRefused = refusedCardIds.includes(card.id)
                return (
                  <div
                    key={card.id}
                    className={`rounded-xl border p-4 transition text-xs space-y-2.5 ${
                      isRefused
                        ? 'border-danger-text'
                        : card.selected
                          ? 'border-indigo-300 dark:border-indigo-800/80 bg-(--glass-bg) dark:bg-neutral-900 shadow-xs'
                          : 'border-neutral-200 dark:border-neutral-800 opacity-60 bg-neutral-50 dark:bg-neutral-900/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <label className="inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
                          <input
                            type="checkbox"
                            checked={card.selected}
                            onChange={() => toggleSelectCard(card.id)}
                            className="rounded border-neutral-300 text-ac-text focus:ring-indigo-500"
                          />
                        </label>
                        <span className="font-semibold text-neutral-600 dark:text-faint">
                          {t('studios.ingest.cardLabel')} #{idx + 1}
                        </span>
                        <Badge tone={card.format === 'cloze' ? 'accent' : 'neutral'}>
                          {card.format.toUpperCase()}
                        </Badge>
                        {card.sourceReference ? (
                          <span className="text-10 text-faint font-mono">
                            {card.sourceReference}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <IconButton
                          label={t('studios.ingest.editCard')}
                          size="sm"
                          variant="bare"
                          onClick={() => setEditingCardId(isEditing ? null : card.id)}
                          className="rounded hover:text-ac-text dark:hover:text-indigo-400"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </IconButton>
                        <IconButton
                          label={t('studios.ingest.removeCard')}
                          size="sm"
                          variant="bare"
                          onClick={() => removeCard(card.id)}
                          className="rounded hover:text-danger-text dark:hover:text-danger-text"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </IconButton>
                      </div>
                    </div>

                    {isRefused ? (
                      // #2813: the shared write-failure wording for one card, not the server's own
                      // refusal text, so the sentence reads the same in every locale.
                      <p className="text-xs text-danger-text" role="status">
                        {writeFailureText(REFUSED_CARD, 'failure.what.card')}
                      </p>
                    ) : null}

                    {isEditing ? (
                      <div className="space-y-2 pt-1 border-t border-neutral-100 dark:border-neutral-800">
                        <div>
                          <label className="text-10 font-semibold text-tertiary uppercase">
                            {t('studios.ingest.cardFront')}
                          </label>
                          <textarea
                            value={card.front}
                            rows={2}
                            onChange={(e) => updateCardContent(card.id, e.target.value, card.back)}
                            className="w-full text-xs font-mono rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 p-2 text-neutral-900 dark:text-neutral-100"
                          />
                        </div>
                        <div>
                          <label className="text-10 font-semibold text-tertiary uppercase">
                            {t('studios.ingest.cardBack')}
                          </label>
                          <textarea
                            value={card.back}
                            rows={2}
                            onChange={(e) => updateCardContent(card.id, card.front, e.target.value)}
                            className="w-full text-xs font-mono rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 p-2 text-neutral-900 dark:text-neutral-100"
                          />
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="whitespace-pre-wrap break-words font-medium text-neutral-900 dark:text-neutral-100">
                          <MathText text={card.front} />
                        </div>
                        <div className="whitespace-pre-wrap break-words rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40 p-2 font-mono text-status-success-text">
                          <MathText text={card.back} />
                        </div>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </Panel>
      ) : null}
    </div>
  )
}
