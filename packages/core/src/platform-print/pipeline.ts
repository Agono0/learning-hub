/**
 * @file pipeline.ts
 * @description Print pipeline choice, cancellation, spooler handoff and offline behavior (spec 25,
 * PLAT-250..252, PLAT-634, PLAT-635, PLAT-641, PLAT-898, PLAT-901, PLAT-903).
 *
 * Pure, no I/O. Every print path hands off to the platform; there is no bundled print engine and
 * the app never scans for printers.
 */

export type PrintPlatform = 'desktop' | 'web' | 'android' | 'ios'

/** How a print request is served (PLAT-250 rule 1, PLAT-252 rule 1, PLAT-901 rule 1). */
export type PrintPath = 'system-dialog' | 'browser-print' | 'platform-sheet'

/** The print path per platform; no custom preview or driver anywhere (PLAT-252 rule 1). */
export function printPath(platform: PrintPlatform): PrintPath {
  switch (platform) {
    case 'desktop':
      return 'system-dialog'
    case 'web':
      return 'browser-print'
    default:
      return 'platform-sheet'
  }
}

/**
 * Where a print request goes when no printer exists: save-as-PDF (PLAT-635 rule 1). A printer
 * that vanishes between dialog and job routes to the OS with an explanation, never silently
 * retargets (PLAT-635 rule 2, PLAT-898 rule 3).
 */
export type PrintDestination = 'printer' | 'save-as-pdf' | 'os-error'

export function chooseDestination(printerAvailable: boolean): PrintDestination {
  return printerAvailable ? 'printer' : 'save-as-pdf'
}

export function handleVanishedPrinter(): PrintDestination {
  return 'os-error'
}

/**
 * Prune remembered printers that no longer exist (PLAT-635 rule 3). Never picks a substitute;
 * re-selection is the user's choice (PLAT-898 rule 3).
 */
export function pruneRememberedPrinters(
  remembered: readonly string[],
  existing: readonly string[],
): string[] {
  return remembered.filter((id) => existing.includes(id))
}

/**
 * What canceling at each stage must clean up. A canceled dialog or render leaves no spool jobs or
 * temp files (PLAT-634 rule 1); a canceled export leaves no partial file (PLAT-251 rule 4). Only
 * already-spooled jobs belong to the OS and are left alone.
 */
export type PrintStage = 'dialog' | 'rendering' | 'exporting' | 'spooled'

export interface CancelCleanup {
  removeTempFiles: boolean
  removePartialFile: boolean
  cancelSpoolJob: boolean
}

export function cancelCleanup(stage: PrintStage): CancelCleanup {
  switch (stage) {
    case 'dialog':
      return { removeTempFiles: false, removePartialFile: false, cancelSpoolJob: false }
    case 'rendering':
      return { removeTempFiles: true, removePartialFile: false, cancelSpoolJob: false }
    case 'exporting':
      return { removeTempFiles: true, removePartialFile: true, cancelSpoolJob: false }
    case 'spooled':
      return { removeTempFiles: true, removePartialFile: false, cancelSpoolJob: false }
  }
}

/**
 * What app quit cancels mid-print (PLAT-641 rule 4): rendering stops, handed-off spooler jobs
 * survive, backgrounding alone never cancels anything (PLAT-641 rule 1).
 */
export function onAppQuit(stage: PrintStage): 'cancel-render' | 'leave-to-os' {
  return stage === 'spooled' ? 'leave-to-os' : 'cancel-render'
}

export function onAppBackgrounded(): 'continue' {
  return 'continue'
}

/**
 * Whether a print request can proceed offline (PLAT-903). Local content never needs the network
 * (rule 1); cloud-only content explains and offers local alternatives (rule 2); queues report
 * honestly and never claim success (rule 3).
 */
export type OfflinePrintDecision = 'print' | 'explain-cloud-only'

export function decideOfflinePrint(content: { local: boolean }): OfflinePrintDecision {
  return content.local ? 'print' : 'explain-cloud-only'
}

/** Whether the lock blocks printing (PLAT-638 rule 4, PLAT-904 rule 4). */
export function canPrintContent(content: { locked: boolean }, unlocked: boolean): boolean {
  return !content.locked || unlocked
}
