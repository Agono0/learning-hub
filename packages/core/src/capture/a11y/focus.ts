/**
 * CAX-003: focus returns where the user left it. The extension never moves page focus; the popup
 * picks its own first field; the web capture sheet traps focus in a modal preview and returns to the
 * opener (spec 17.10).
 */
export function popupFirstFocus(input: { hasToken: boolean }): {
  target: 'token' | 'save-pairing'
  reason: string
} {
  return input.hasToken
    ? { target: 'save-pairing', reason: 'token_saved' }
    : { target: 'token', reason: 'no_token' }
}

/** Rule 4: no extension code calls focus on a page, because the page is not ours. */
export function movesPageFocus(): { extension: false; webSheet: true } {
  return { extension: false, webSheet: true }
}

/** Rule 4: a capture the user cannot see is a capture they cannot trust. */
export function resultSignal(ok: boolean): { badge: string; notification: boolean } {
  return { badge: ok ? 'OK' : '!', notification: !ok }
}

/** Rule 6: the web sheet's own focus contract. */
export function webSheetFocus(input: { modalOpen: boolean }): {
  trap: boolean
  onClose: 'opener'
  afterSave: 'status'
} {
  return { trap: input.modalOpen, onClose: 'opener', afterSave: 'status' }
}
