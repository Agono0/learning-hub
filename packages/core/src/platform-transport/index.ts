/**
 * @file index.ts
 * @description Network transport seam and GET-only retry policy (spec 25, PLAT-946, PLAT-954).
 *
 * Pure, no I/O. UI code reaches the backend only through the seam and never calls `fetch`
 * directly (PLAT-946 rule 1); both transports normalize into one response shape and throw the
 * same error (rule 3). Only GET is auto-retried, because a retried mutation can double-commit
 * (PLAT-954 rule 1), and the wrapper's attempt bound never exceeds core's retry cap (rule 3).
 */
import { RETRY_MAX_ATTEMPTS, nextRetryMs, type AppError } from '../errors'

/** The seam's entry points; UI code uses these instead of `fetch` (PLAT-946 rule 1). */
export const SEAM_ENTRY_POINTS = [
  'apiGet',
  'apiSend',
  'apiUpload',
  'apiStream',
  'apiDownload',
  'hubFetch',
] as const
export type SeamEntryPoint = (typeof SEAM_ENTRY_POINTS)[number]

/** The shared shape both transports normalize into (PLAT-946 rule 3). */
export interface HubTunnelResponse {
  status: number
  headers: Record<string, string>
  bodyText?: string
  bodyBytes?: Uint8Array
}

/** A non-2xx from either transport throws this, built from the server envelope (rule 3). */
export interface HubApiFailure {
  name: 'HubApiError'
  status: number
  message: string
  detail?: unknown
}

export function hubApiFailure(status: number, message: string, detail?: unknown): HubApiFailure {
  return { name: 'HubApiError', status, message, detail }
}

/** The webview marker and the static-export build both select the hub worker (rule 4). */
export function usesHubWorker(hasTauriInternals: boolean, staticExportBuild: boolean): boolean {
  return hasTauriInternals || staticExportBuild
}

/** The worker opens this fixed OPFS-scoped path (rule 5). */
export const HUB_WORKER_DB_PATH = '/learning-hub.db'

/** Any other path is a host filesystem path and must not reach the worker (rule 5). */
export function isHostFilesystemPath(path: string): boolean {
  return path !== HUB_WORKER_DB_PATH
}

/** Methods the seam carries. Only GET may be retried (PLAT-954 rule 1). */
export const TRANSPORT_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const
export type TransportMethod = (typeof TRANSPORT_METHODS)[number]

export function retryableMethod(method: TransportMethod): boolean {
  return method === 'GET'
}

/** The retry module ships no mutation helper at all (PLAT-954 acceptance 3). */
export function mutationRetryHelper(): null {
  return null
}

/**
 * Attempt bound for one GET (PLAT-954 rule 3). The spec prose names 3 as the wrapper default
 * while core's policy caps at 2; the lower of the two always wins, so the bound is core's cap
 * unless a caller asks for fewer.
 */
export function effectiveAttempts(override?: number): number {
  const requested = override ?? RETRY_MAX_ATTEMPTS
  return Math.max(1, Math.min(requested, RETRY_MAX_ATTEMPTS))
}

/** Exponential backoff between attempts, straight from core's policy (PLAT-954 rule 2). */
export function retryBackoffMs(attempt: number): number {
  return nextRetryMs(attempt)
}

/** What a caller renders after the final attempt (PLAT-954 rule 5). */
export interface RetryErrorSurface {
  code: string
  title: string
  recovery: string
  /** A retry button appears only where the classification allows one (acceptance 4). */
  showRetryButton: boolean
  detail?: unknown
}

export function retryErrorSurface(error: AppError): RetryErrorSurface {
  return {
    code: error.code,
    title: error.title,
    recovery: error.recovery,
    showRetryButton: error.canRetry,
    detail: error.detail,
  }
}

/** Classification uses the live connectivity value, online when off-browser (rule 4). */
export function onlineForClassification(navigatorOnline: boolean | null): boolean {
  return navigatorOnline ?? true
}
