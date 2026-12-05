# 26. Local sync: protocol versioning edge cases

**Status:** reachable - `packages/core/src/local-sync/session.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per versioning failure mode. Versioning basics live in 19-protocol-versioning; these entries cover floor bumps, mixed versions and negotiation failures.

### DISC-144 Protocol floor bump process

- **Parent / sub-features:** 19-protocol-versioning.
- **What it does:** Raising the minimum supported protocol version.
- **Rules and edge cases:**
  1. Floor bumps ship with release notes naming the dropped versions (new rule).
  2. Devices below the floor get the upgrade-required messaging (DISC-104), never silent failure (new rule).
  3. Floor bumps are announced at least one release ahead in spec and notes (new rule).
  4. The enforced floor is recorded per device for support diagnostics (new rule).
- **Data:** Floor record.
- **API and events:** None.
- **UI:** Upgrade-required notice.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** DISC-104.
- **Acceptance:**
  - [ ] Floor bumps never strand a device silently.
- **Test plan:** Floor bump simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### DISC-145 Mixed-version vault operation

- **Parent / sub-features:** DISC-144.
- **What it does:** A vault whose devices run different protocol versions.
- **Rules and edge cases:**
  1. Mixed-version vaults keep working at the lowest common version (aligns with 19-protocol-versioning) (new rule).
  2. Features needing a newer version disable per session, never per vault (new rule).
  3. The device list shows protocol version per device on the verbose view (new rule).
  4. Persistent low-version devices surface a gentle upgrade suggestion in settings (new rule).
- **Data:** Version per device.
- **API and events:** None.
- **UI:** Verbose device list, upgrade suggestion.
- **Repo placement:** `packages/core/src/local-sync/devices.ts` (`new`).
- **Dependencies:** DISC-144.
- **Acceptance:**
  - [ ] Mixed vaults degrade per session, never break.
- **Test plan:** Mixed-version device set.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Suggestion localized.

### DISC-146 Capability flag negotiation

- **Parent / sub-features:** LSYN-132.
- **What it does:** Feature-level negotiation beyond version numbers.
- **Rules and edge cases:**
  1. Capabilities negotiate as flags, not versions, for features that can vary independently (aligns with LSYN-132) (new rule).
  2. Unknown flags are ignored; unknown-flag peers stay compatible (new rule).
  3. Flags are per session; a peer changing flags renegotiates on next session (new rule).
  4. Flag mismatches log flag names only (new rule).
- **Data:** Capability flags per session.
- **API and events:** Negotiation events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** LSYN-132.
- **Acceptance:**
  - [ ] Unknown flags never break negotiation.
- **Test plan:** Flag permutation matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-147 Negotiation failure handling

- **Parent / sub-features:** DISC-146.
- **What it does:** When version or capability negotiation itself fails.
- **Rules and edge cases:**
  1. Negotiation failure ends the session attempt with the reason logged (new rule).
  2. Failures retry per LSYN-083 backoff (new rule).
  3. Persistent negotiation failure surfaces the upgrade-required notice when versions explain it, otherwise a generic cannot-sync state (new rule).
  4. Negotiation never falls back to insecure modes to succeed (aligns with DISC-138) (new rule).
- **Data:** Failure reasons.
- **API and events:** Observability event.
- **UI:** Notice variants.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** DISC-138, DISC-146, LSYN-083.
- **Acceptance:**
  - [ ] Negotiation failures never degrade security.
- **Test plan:** Negotiation fault injection.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notices localized.

### DISC-148 Beta protocol testing

- **Parent / sub-features:** 19-protocol-versioning.
- **What it does:** New protocol versions before they ship.
- **Rules and edge cases:**
  1. Beta protocol versions negotiate only between devices opted into the beta channel (new rule).
  2. Beta sessions mark their metrics so comparisons stay clean (aligns with LSYN-133) (new rule).
  3. A beta bug never touches stable-channel peers; unknown versions refuse per DISC-147 (new rule).
  4. Beta flags live in developer options (folder 25, 37-developer-options) (new rule).
- **Data:** Beta flags.
- **API and events:** None.
- **UI:** Developer options.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** DISC-147, LSYN-133.
- **Acceptance:**
  - [ ] Beta protocols never leak to stable peers.
- **Test plan:** Beta-stable mixing rig.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-149 Forced upgrade messaging

- **Parent / sub-features:** DISC-144.
- **What it does:** Telling users a device must upgrade to keep syncing.
- **Rules and edge cases:**
  1. The message names the device and what to do, in plain words (new rule).
  2. The message appears on both sides: the old device and its peers (new rule).
  3. Messaging never exaggerates risk; it states capability, not danger (new rule).
  4. Dismissed messages resurface weekly (proposal) while the mismatch persists (new rule).
- **Data:** Dismissal state.
- **API and events:** None.
- **UI:** Upgrade message.
- **Repo placement:** Shared UI (`unknown`).
- **Dependencies:** DISC-144.
- **Acceptance:**
  - [ ] Messaging is clear, calm and periodic.
- **Test plan:** Mismatch scenario UX review.
- **Sources:** Resurface interval is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Message localized.

### DISC-150 Version telemetry

- **Parent / sub-features:** LSYN-158.
- **What it does:** Measuring protocol versions in the field.
- **Rules and edge cases:**
  1. Telemetry records negotiated version counts, no device identifiers (aligns with LSYN-040) (new rule).
  2. Version histograms feed floor-bump decisions (DISC-144) (new rule).
  3. Telemetry opt-out silences version telemetry too (LSYN-144) (new rule).
  4. Aggregation is daily (aligns with LSYN-158) (new rule).
- **Data:** Version histograms.
- **API and events:** Telemetry events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/telemetry.ts` (`new`).
- **Dependencies:** LSYN-144, LSYN-158.
- **Acceptance:**
  - [ ] Version telemetry carries no identifiers.
- **Test plan:** Telemetry capture review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-151 Version skew across app stores

- **Parent / sub-features:** DISC-144.
- **What it does:** Store rollout lag creating version skew.
- **Rules and edge cases:**
  1. Store review lag is assumed; floor bumps never depend on same-day availability everywhere (new rule).
  2. Rollout staging (36-rollout) sequences platforms to limit skew windows (new rule).
  3. Skew windows are measured via DISC-150 telemetry (new rule).
  4. Sideloaded and direct-download builds follow the same versioning rules (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Release process docs (`unknown`).
- **Dependencies:** DISC-144, DISC-150.
- **Acceptance:**
  - [ ] Floor bumps tolerate store lag.
- **Test plan:** Rollout dry run.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
