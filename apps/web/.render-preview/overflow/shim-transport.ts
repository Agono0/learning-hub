const report = {
  checkedAt: '2026-12-05T01:00:00Z',
  limit: 500,
  summary: { problems: 16, repairable: 11, reported: 5, bytes: 5242880, failing: 4, scanIncomplete: false },
  report: {
    scanIncomplete: false,
    checks: [
      { id: 'orphan-bytes', count: 6, bytes: 5242880, mode: 'repair', reasons: [{ reason: 'no-live-file-row', count: 4 }, { reason: 'file-deleted', count: 2 }] },
      { id: 'broken-embed', count: 3, bytes: 0, mode: 'report', reasons: [{ reason: 'no-page', count: 3 }] },
      { id: 'stale-search-rows', count: 5, bytes: 0, mode: 'repair', reasons: [{ reason: 'trash-flag', count: 5 }] },
      { id: 'orphan-embeddings', count: 0, bytes: 0, mode: 'repair', reasons: [] },
      { id: 'orphan-bullets', count: 0, bytes: 0, mode: 'repair', reasons: [] },
      { id: 'dangling-note-links', count: 0, bytes: 0, mode: 'report', reasons: [] },
      { id: 'broken-relation-cell', count: 0, bytes: 0, mode: 'report', reasons: [] },
      { id: 'stale-link-index', count: 2, bytes: 0, mode: 'report', reasons: [{ reason: 'missing-link-row', count: 1 }, { reason: 'stale-link-row', count: 1 }] },
    ],
  },
}
export async function apiGet() { return report }
export async function apiSend() { return {} }
