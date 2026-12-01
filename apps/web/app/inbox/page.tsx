'use client'

/**
 * /inbox — triage the quick captures that arrive from the HUD, the extension and the CLI (ITG-001 to
 * ITG-005). Each capture can be accepted into a note or a card (the deck is always chosen here, there is
 * no default), deferred up to 30 days, or discarded. A discard can be undone right away, and stays
 * restorable from the Discarded tab.
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Inbox as InboxIcon } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import {
  Button,
  Callout,
  EmptyState,
  LoadFailure,
  PageHeader,
  SelectField,
  Skeleton,
  Tabs,
  TextArea,
  TextField,
  useToast,
} from '@/ui'
import { ClayIn } from '@/lib/motion'

type State = 'new' | 'deferred' | 'accepted' | 'discarded'

interface Item {
  id: number
  text: string
  sourceUrl: string | null
  sourceTitle: string | null
  tags: string[]
  createdAt: string
  state: State
  deferredUntil: string | null
  acceptedRef: string | null
}

interface DeckOption {
  id: number
  name: string
}

/** The caller's local calendar date, so a deferral returns on the user's day and not on the UTC day. */
function localDate(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function CaptureRow({
  item,
  decks,
  onChanged,
  onDiscarded,
}: {
  item: Item
  decks: DeckOption[]
  onChanged: () => void
  onDiscarded: (id: number) => void
}) {
  const { toast } = useToast()
  const [mode, setMode] = useState<'none' | 'card' | 'defer'>('none')
  const [deckId, setDeckId] = useState('')
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const [date, setDate] = useState(localDate(1))
  const [error, setError] = useState<string | null>(null)

  const run = useMutation({
    mutationFn: async (action: {
      kind: 'accept' | 'defer' | 'discard' | 'restore'
      body: Record<string, unknown>
    }) => {
      // One literal path per action: the route-safety scan resolves each call against the registered routes.
      const body = { today: localDate(), ...action.body }
      switch (action.kind) {
        case 'accept':
          return apiSend<{ item: Item }>(`/api/capture/items/${item.id}/accept`, 'POST', body)
        case 'defer':
          return apiSend<{ item: Item }>(`/api/capture/items/${item.id}/defer`, 'POST', body)
        case 'discard':
          return apiSend<{ item: Item }>(`/api/capture/items/${item.id}/discard`, 'POST', body)
        case 'restore':
          return apiSend<{ item: Item }>(`/api/capture/items/${item.id}/restore`, 'POST', body)
      }
    },
    onSuccess: (_r, action) => {
      setError(null)
      setMode('none')
      if (action.kind === 'discard') onDiscarded(item.id)
      else if (action.kind === 'accept') toast({ title: 'Capture accepted', tone: 'success' })
      else if (action.kind === 'defer') toast({ title: 'Capture deferred', tone: 'success' })
      onChanged()
    },
    onError: (e) => setError(e.message),
  })

  const open = item.state === 'new' || item.state === 'deferred'

  return (
    <li className="card space-y-3 p-4">
      <p dir="auto" className="whitespace-pre-wrap break-words text-sm">
        {item.text}
      </p>
      <p className="text-xs text-tertiary">
        {item.sourceTitle ?? item.sourceUrl ?? 'Quick capture'}
        {item.deferredUntil ? ` · back on ${item.deferredUntil}` : ''}
        {item.acceptedRef ? ` · ${item.acceptedRef.replace(':', ' #')}` : ''}
      </p>
      {error && <Callout tone="warning">{error}</Callout>}
      {open && mode === 'none' && (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            loading={run.isPending}
            onClick={() => run.mutate({ kind: 'accept', body: { destination: 'note' } })}
          >
            Accept as note
          </Button>
          <Button variant="secondary" onClick={() => setMode('card')}>
            Accept as card
          </Button>
          <Button variant="ghost" onClick={() => setMode('defer')}>
            Defer
          </Button>
          <Button variant="ghost" onClick={() => run.mutate({ kind: 'discard', body: {} })}>
            Discard
          </Button>
        </div>
      )}
      {open && mode === 'card' && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!deckId) return setError('Choose a deck first.')
            run.mutate({
              kind: 'accept',
              body: { destination: 'card', deckId: Number(deckId), front, back },
            })
          }}
        >
          <SelectField label="Deck" value={deckId} onChange={(e) => setDeckId(e.target.value)}>
            <option value="">Choose a deck</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </SelectField>
          <TextArea label="Front" value={front} onChange={(e) => setFront(e.target.value)} />
          <TextArea label="Back" value={back} onChange={(e) => setBack(e.target.value)} />
          <div className="flex gap-2">
            <Button type="submit" loading={run.isPending}>
              Create card
            </Button>
            <Button type="button" variant="ghost" onClick={() => setMode('none')}>
              Cancel
            </Button>
          </div>
        </form>
      )}
      {open && mode === 'defer' && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            run.mutate({ kind: 'defer', body: { date } })
          }}
        >
          <TextField
            type="date"
            label="Bring it back on"
            hint="Tomorrow up to 30 days from today."
            min={localDate(1)}
            max={localDate(30)}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit" loading={run.isPending}>
              Defer
            </Button>
            <Button type="button" variant="ghost" onClick={() => setMode('none')}>
              Cancel
            </Button>
          </div>
        </form>
      )}
      {item.state === 'discarded' && (
        <Button
          variant="secondary"
          loading={run.isPending}
          onClick={() => run.mutate({ kind: 'restore', body: {} })}
        >
          Restore
        </Button>
      )}
    </li>
  )
}

export default function InboxPage() {
  const qc = useQueryClient()
  const [tab, setTab] = useState<State>('new')
  const [undoId, setUndoId] = useState<number | null>(null)

  const items = useQuery<{ items: Item[] }>({
    queryKey: ['capture-items', tab],
    queryFn: () =>
      apiGet<{ items: Item[] }>(`/api/capture/items?state=${tab}&today=${localDate()}`),
  })
  const decks = useQuery<{ decks: DeckOption[] }>({
    queryKey: ['decks'],
    queryFn: () => apiGet<{ decks: DeckOption[] }>('/api/decks'),
  })
  const refresh = () => qc.invalidateQueries({ queryKey: ['capture-items'] })

  const undo = useMutation({
    mutationFn: (id: number) =>
      apiSend(`/api/capture/items/${id}/restore`, 'POST', { today: localDate() }),
    onSuccess: () => {
      setUndoId(null)
      refresh()
    },
  })

  return (
    <ClayIn as="div" className="space-y-5 pb-8">
      <PageHeader
        title="Inbox"
        subtitle="Captures waiting for a decision: make a note or a card, bring them back later, or let them go."
        icon={<InboxIcon className="h-5 w-5" />}
      />
      <Tabs<State>
        label="Capture state"
        value={tab}
        onChange={setTab}
        items={[
          { key: 'new', label: 'New' },
          { key: 'deferred', label: 'Deferred' },
          { key: 'accepted', label: 'Accepted' },
          { key: 'discarded', label: 'Discarded' },
        ]}
      />
      {undoId !== null && (
        <Callout tone="neutral">
          Capture discarded.{' '}
          <Button variant="ghost" loading={undo.isPending} onClick={() => undo.mutate(undoId)}>
            Undo
          </Button>
        </Callout>
      )}
      {items.isLoading ? (
        <Skeleton className="h-32" />
      ) : items.isError ? (
        // An inbox that failed to load is not an empty inbox.
        <LoadFailure error={items.error} what="your inbox" onRetry={() => void items.refetch()} />
      ) : items.data && items.data.items.length > 0 ? (
        <ul className="space-y-3">
          {items.data.items.map((item) => (
            <CaptureRow
              key={item.id}
              item={item}
              decks={decks.data?.decks ?? []}
              onChanged={refresh}
              onDiscarded={setUndoId}
            />
          ))}
        </ul>
      ) : (
        <EmptyState icon={<InboxIcon className="h-6 w-6" aria-hidden />} title="Nothing here">
          Captures from the quick HUD, the browser extension and the CLI show up in New.
        </EmptyState>
      )}
    </ClayIn>
  )
}
