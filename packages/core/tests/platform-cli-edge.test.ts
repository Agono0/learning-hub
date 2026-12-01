import { describe, expect, it } from 'vitest'
import {
  CLI_EXIT,
  CLI_LOCK_TIMEOUT_MS,
  EXTENSION_STORAGE_WARN_RATIO,
  SW_WAKEUP_BUDGET_MS,
  browserBranchingInFeatureCode,
  cliOutputMode,
  colorEnabled,
  credentialStorage,
  credentialsInArgv,
  evalPatternsAllowed,
  headlessAuthFlow,
  headlessLocaleDefault,
  lockTimeoutExitCode,
  midCaptureTabClose,
  offlineCommandAllowed,
  offlineResultMetadata,
  orphanMessageResponse,
  progressOnNonTty,
  readOnlyCommandsLock,
  restrictedPageInjection,
  schemaFieldRemovalNeedsMajor,
  storageOverflowBehavior,
  suspendFlushesState,
} from '../src/platform-cli-edge'

describe('cli output and exit codes', () => {
  it('is machine-readable off TTY and honors force flags (PLAT-690)', () => {
    expect(cliOutputMode(true, false, false)).toBe('human')
    expect(cliOutputMode(false, false, false)).toBe('json')
    expect(cliOutputMode(true, true, false)).toBe('json')
    expect(cliOutputMode(false, false, true)).toBe('human')
    expect(colorEnabled(true, false)).toBe(true)
    expect(colorEnabled(true, true)).toBe(false)
    expect(colorEnabled(false, false)).toBe(false)
    expect(progressOnNonTty()).toBe(false)
  })

  it('documents stable exit codes (PLAT-691)', () => {
    expect(CLI_EXIT).toEqual({ success: 0, userError: 1, systemError: 2, partial: 3, sigint: 130 })
  })
})

describe('credentials, offline and locking', () => {
  it('stores credentials safely with a headless fallback (PLAT-692, PLAT-697)', () => {
    expect(credentialStorage(true)).toBe('os-keychain')
    expect(credentialStorage(false)).toBe('file-0600')
    expect(credentialsInArgv()).toBe(false)
    expect(headlessAuthFlow()).toBe('print-url-out-of-band')
    expect(headlessLocaleDefault()).toBe('utc-with-log')
  })

  it('allows read-only offline commands with stale metadata (PLAT-693)', () => {
    expect(offlineCommandAllowed(false)).toBe(true)
    expect(offlineCommandAllowed(true)).toBe(false)
    expect(offlineResultMetadata()).toEqual({ stale: true })
  })

  it('locks mutations only with a named timeout failure (PLAT-695)', () => {
    expect(CLI_LOCK_TIMEOUT_MS).toBe(30000)
    expect(lockTimeoutExitCode()).toBe(2)
    expect(readOnlyCommandsLock()).toBe(false)
    expect(schemaFieldRemovalNeedsMajor()).toBe(true)
  })
})

describe('extension edge', () => {
  it('fails restricted pages silently and drops orphan responses (PLAT-683, PLAT-684)', () => {
    expect(restrictedPageInjection()).toBe('fail-silent-with-log')
    expect(orphanMessageResponse()).toBe('drop-with-log')
  })

  it('fails storage overflow visibly (PLAT-685)', () => {
    expect(EXTENSION_STORAGE_WARN_RATIO).toBe(0.8)
    expect(storageOverflowBehavior()).toBe('visible-error')
  })

  it('never branches on browser or allows eval patterns (PLAT-686, PLAT-687)', () => {
    expect(browserBranchingInFeatureCode()).toBe(false)
    expect(evalPatternsAllowed()).toBe(false)
  })

  it('records partial captures and flushes before suspend (PLAT-688, PLAT-689)', () => {
    expect(midCaptureTabClose()).toBe('partial-capture-state')
    expect(SW_WAKEUP_BUDGET_MS).toBe(500)
    expect(suspendFlushesState()).toBe(true)
  })
})
