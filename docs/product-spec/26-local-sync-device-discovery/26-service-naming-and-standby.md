# 26. Local sync: service naming and standby behavior

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per service-registration concern.

### DISC-065 Service type and subtype registration

- **Parent / sub-features:** DISC-002.
- **What it does:** The DNS-SD service type the app registers and how subtypes are used.
- **Rules and edge cases:**
  1. One service type only (proposal `_lhub._udp.local.`); the name is registered in one constant shared by responder and querier so they can never drift (new rule).
  2. The final type string is provisional until the research provisional banner clears (`../research/local-discovery-sync-08.md` carries a provisional marker; treat the exact string as changeable before release).
  3. No subtypes in v1: filtering happens through the TXT feature bitfield (DISC-056), not DNS-SD subtypes (new rule).
  4. The type is fifteen characters or fewer per RFC 6763 naming rules (research section 4; verified limit).
  5. A name collision with an unrelated application using the same type is handled by the version field (DISC-008): incompatible peers are ignored, never paired (new rule).
- **Data:** Type constant (`new`).
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/constants.ts` (`new`).
- **Dependencies:** DISC-002, DISC-008, DISC-056.
- **Acceptance:**
  - [ ] One constant defines the type for both sides.
  - [ ] Incompatible same-type peers are ignored.
- **Test plan:** Constant-drift test; interop simulation.
- **Sources:** RFC 6763 via `../research/local-discovery-sync-08.md` section 4 (verified naming rules); type string provisional.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-066 Sleep and standby discovery behavior

- **Parent / sub-features:** DISC-015.
- **What it does:** Whether a sleeping device stays discoverable.
- **Rules and edge cases:**
  1. Apple platforms with a sleep proxy on the network may remain discoverable while asleep; the app registers its records so a sleep proxy can advertise them (platform behavior; unverified per OS version) (new rule).
  2. Android doze suspends advertising; discovery resumes on wake and the responder re-registers per DISC-004 (new rule).
  3. A peer discovered via a sleep proxy may be slow to answer the first session attempt; the connect timeout for a possibly-sleeping peer extends to proposal 15 seconds before failing (new rule).
  4. The Nearby sheet never distinguishes proxied from live advertisements; staleness is handled by connect failure, not display rules (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/scheduler.ts` (`new`).
- **Dependencies:** DISC-004, DISC-015.
- **Acceptance:**
  - [ ] Sleeping Apple devices stay discoverable where the platform supports it.
  - [ ] Doze wake re-registers records.
- **Test plan:** Sleep walkthroughs on both platforms.
- **Sources:** Platform sleep-proxy and doze conventions; details unverified per OS version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-067 Multiple app instances on one machine

- **Parent / sub-features:** DISC-003, PLAT-241.
- **What it does:** Discovery when one machine runs the app twice (for example stable and beta installs).
- **Rules and edge cases:**
  1. Each install has its own device identity (DISC-003); two installs on one machine appear as two devices (new rule).
  2. Instance names conflict per DISC-003 and rename with the -2 suffix; the user can rename each in settings (LSYN-023).
  3. Port allocation never collides: sessions use ephemeral ports from the OS, never fixed ports (aligns with DISC-021 rule on port selection).
  4. The two installs may pair with each other; nothing forbids same-machine pairing (new rule; useful for testing).
- **Data:** None new.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/` (`new`).
- **Dependencies:** DISC-003, PLAT-241.
- **Cross-references:** Overlapping but distinct: LSYN-190 covers the LAN-server single-instance angle of the same scenario; DISC-263 covers the two-profile (work plus personal) angle. This entry is canonical for the general two-installs case.
- **Acceptance:**
  - [ ] Two installs coexist without port or name conflicts.
- **Test plan:** Dual-install walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
