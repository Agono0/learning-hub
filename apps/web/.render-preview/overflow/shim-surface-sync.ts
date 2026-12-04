const rows = [
  { id: 1, sourceId: 1, text: 'Retrieval practice beats rereading because the effort of recalling is what strengthens the memory. Spacing the attempts makes it last. Interleaving topics feels harder and works better.', strength: 0.4, triaged: 0, lastReviewedAt: null },
  { id: 2, sourceId: 1, text: 'A second excerpt so the queue has more than one item to show in the count line.', strength: 0.3, triaged: 0, lastReviewedAt: null },
]
export function useSurfaceSync() {
  return {
    state: { rows, queue: null },
    status: { kind: 'synced', adopted: [] },
    hydrated: true,
    update: () => {},
    retry: () => {},
  }
}
