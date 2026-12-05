/** The session runner lives in core so the desktop webview reaches it too; this keeps the old path. */
export {
  surfaceConflicts,
  encodeChangeSet,
  decodeChangeSet,
  runGuestSession,
  createHostSession,
} from '@learning-hub/core/local-sync/session-runner'
export type {
  ChunkCache,
  ObservedConflict,
  SurfacedConflict,
  SessionEndpoint,
  SessionRunFailure,
  SessionRunResult,
  GuestSessionOptions,
  HostSessionOptions,
  HostSession,
} from '@learning-hub/core/local-sync/session-runner'
