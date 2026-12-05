# Findings ledger

Docs only. Nothing here changes code. Each finding says whether I verified it in source. Checked at repo commit 37105ab unless noted.

## Verified in source

### F-001 Focus lock release ignores its token

- **Where:** `apps/native/src-tauri/src/focus.rs`, `focus_lock_release(_token: String)` (line 357), registered in `apps/native/src-tauri/src/lib.rs` (line 167).
- **What:** the command takes a token argument but names it `_token` and never compares it. It sets the lock state to none for any caller. By contrast, the loopback HTTP path compares the token in constant time and treats an empty expected token as unauthorized (focus.rs, around line 115).
- **Why it matters:** any code that can call the Tauri command can end a focus lock without the token. The lock exists to hold a learner to a session, so the release path is weaker than the loopback path.
- **Raised by:** writer 25/26 in PLAT-935. Verified by the integrator by reading the function body.
- **Not claimed:** whether the webview can reach the command from untrusted content is a capability question (see 25/99-tauri-capability-files.md); not checked here.

## Reported by writers, not verified by the integrator

- BLK-081.2: speech-to-text client availability unverified (writer 02/03).
- SVG sanitizing: `html-scan.ts` appears to be a scanner, not a sanitizer (writer 02/03).
- `limits.ts` is only a row-limit guard (writer 02/03).
