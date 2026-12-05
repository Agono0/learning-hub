# 25. Platform specific: security hardening edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per hardening failure mode. Hardening basics live in 22-security-hardening; these entries cover screenshots, screen sharing, clipboard, rooted devices and SDK risk.

### PLAT-658 Screenshot and screen-record protection limits

- **Parent / sub-features:** 22-security-hardening.
- **What it does:** FLAG_SECURE-style protections and their limits.
- **Rules and edge cases:**
  1. Sensitive screens (recovery codes, pairing ceremonies) request capture protection per platform (unverified per platform) (new rule).
  2. Where protection is unsupported, the UI warns before showing secrets (new rule).
  3. Protection never applies to ordinary content; usability wins outside sensitive screens (new rule).
  4. Protection state is testable and tested per platform (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Warning on unprotected platforms.
- **Repo placement:** Platform layers (`unknown`).
- **Dependencies:** 22-security-hardening entries.
- **Acceptance:**
  - [ ] Sensitive screens protect or warn.
- **Test plan:** Capture attempt per platform.
- **Sources:** Platform support unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Warning localized.

### PLAT-659 Screen sharing leakage

- **Parent / sub-features:** PLAT-658.
- **What it does:** Vault content visible in screen shares and recordings.
- **Rules and edge cases:**
  1. Screen-share protection follows the same sensitive-screen rules (PLAT-658) where the platform distinguishes sharing (new rule).
  2. The app cannot detect all sharing; documentation says so honestly (new rule).
  3. Presentation mode (if any) filters sensitive surfaces deliberately (new rule).
  4. Video-call thumbnails and recents previews follow platform privacy APIs (unverified) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform layers (`unknown`).
- **Dependencies:** PLAT-658.
- **Acceptance:**
  - [ ] Sensitive screens handle shares per platform ability.
- **Test plan:** Share session inspection.
- **Sources:** Detection limits documented.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-660 Clipboard protection for secrets

- **Parent / sub-features:** PLAT-559.
- **What it does:** Secrets passing through the clipboard.
- **Rules and edge cases:**
  1. Copying secrets (recovery codes) marks the clipboard sensitive per platform conventions (unverified per platform) (new rule).
  2. Clipboard auto-clear offers as a setting (proposal 60 seconds) where the platform supports it (new rule).
  3. Clipboard managers are the user's domain; the app documents the risk (new rule).
  4. Universal-clipboard style sync treats secrets per the same marking (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Setting toggle.
- **Repo placement:** Platform layers (`unknown`).
- **Dependencies:** PLAT-559.
- **Acceptance:**
  - [ ] Secrets mark sensitive on copy.
- **Test plan:** Clipboard marking audit.
- **Sources:** Platform support unverified; timeout is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Setting localized.

### PLAT-661 Rooted and jailbroken device policy

- **Parent / sub-features:** 22-security-hardening.
- **What it does:** Running on compromised OSes.
- **Rules and edge cases:**
  1. The app runs on rooted devices with a one-time warning; blocking is not the policy (new rule).
  2. The warning states the concrete risk in plain words (new rule).
  3. Enterprise policy may mandate blocking (23-enterprise-policy) (new rule).
  4. Detection heuristics are best-effort and documented as such (unverified effectiveness) (new rule).
- **Data:** Warning dismissal.
- **API and events:** None.
- **UI:** One-time warning.
- **Repo placement:** Platform layers (`unknown`).
- **Dependencies:** 22-security-hardening entries.
- **Acceptance:**
  - [ ] Policy is warn-not-block by default.
- **Test plan:** Rooted device run.
- **Sources:** Detection effectiveness unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Warning localized.

### PLAT-662 Debugger and tamper detection

- **Parent / sub-features:** PLAT-661.
- **What it does:** Attached debuggers and modified binaries.
- **Rules and edge cases:**
  1. Release builds detect common debugger attachment where the platform supports it (unverified) (new rule).
  2. Detection degrades functionality for secrets display, never data destruction (new rule).
  3. Tampered-binary detection is the store and signature layer's job (PLAT-587) (new rule).
  4. Detection false positives log for support diagnostics (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform layers (`unknown`).
- **Dependencies:** PLAT-587, PLAT-661.
- **Acceptance:**
  - [ ] Detection never destroys data.
- **Test plan:** Debugger attachment test.
- **Sources:** Support unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-663 Memory scrubbing for secrets

- **Parent / sub-features:** 22-security-hardening.
- **What it does:** Clearing secrets from memory.
- **Rules and edge cases:**
  1. Encryption keys and vault secrets zeroize on lock and on free where the language runtime allows (unverified per runtime) (new rule).
  2. UI fields showing secrets clear on blur and lock (new rule).
  3. Crash dumps exclude secret regions where the crash framework allows (aligns with PLAT-533) (new rule).
  4. Scrubbing limits per runtime are documented honestly (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform layers (`unknown`).
- **Dependencies:** PLAT-533.
- **Acceptance:**
  - [ ] Lock scrubs what the runtime permits.
- **Test plan:** Memory inspection audit.
- **Sources:** Runtime guarantees unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-664 Third-party SDK risk management

- **Parent / sub-features:** 22-security-hardening.
- **What it does:** SDKs that could leak or misbehave.
- **Rules and edge cases:**
  1. Every SDK is inventoried with its data access documented (new rule).
  2. No SDK receives vault content unless it is the editor itself (new rule).
  3. SDK updates review changelogs for behavior changes (new rule).
  4. Telemetry SDKs follow the opt-out rules (LSYN-144) without exception (new rule).
- **Data:** SDK inventory.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Build tooling (`unknown`).
- **Dependencies:** LSYN-144.
- **Acceptance:**
  - [ ] No SDK touches vault content unjustifiably.
- **Test plan:** SDK audit per release.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-665 Accessibility versus security conflicts

- **Parent / sub-features:** PLAT-658, 45-accessibility.
- **What it does:** Where protections break assistive tech.
- **Rules and edge cases:**
  1. Capture protection that blocks screen readers is resolved in favor of accessibility where the platform forces a choice; the user is informed (new rule).
  2. Password fields work with screen readers and password managers per platform convention (new rule).
  3. Security prompts are fully operable per PLAT-484 through PLAT-495 (new rule).
  4. Conflicts log for review per release (new rule).
- **Data:** Conflict records.
- **API and events:** None.
- **UI:** Sensitive screens.
- **Repo placement:** Platform layers (`unknown`).
- **Dependencies:** PLAT-484, PLAT-658.
- **Acceptance:**
  - [ ] No security feature silently breaks assistive tech.
- **Test plan:** Screen reader on sensitive screens.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompts localized.
