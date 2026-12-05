# 26. Local sync: network environments

**Status:** reachable - `packages/core/src/discovery/network-state.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per network situation that changes discovery or sync behavior.

### DISC-045 Captive portal networks

- **Parent / sub-features:** DISC-022.
- **What it does:** Behavior on networks that intercept traffic until a sign-in (hotels, cafes).
- **Rules and edge cases:**
  1. mDNS usually still works behind a captive portal because it is link-local; discovery proceeds but the Nearby sheet shows a "limited network" note when internet checks fail (new rule).
  2. Pairing codes work because the pairing session is link-local; no internet is required at any step of local pairing (DISC-011).
  3. Cloud sync features degrade per the offline lane; local sync must not depend on portal sign-in (new rule).
  4. The note dismisses and does not repeat for the same network within proposal 24 hours.
- **Data:** Dismissal per network ID in memory or settings (`new`).
- **API and events:** None.
- **UI:** Limited-network note in the sheet.
- **Repo placement:** `packages/core/src/discovery/network-state.ts` (`new`).
- **Dependencies:** DISC-022, DISC-011.
- **Acceptance:**
  - [ ] Pairing completes with zero internet.
  - [ ] The note shows when internet checks fail.
- **Test plan:** Portal simulation walkthrough.
- **Sources:** mDNS link-local behavior from `../research/local-discovery-sync-08.md` sections 1 and 4 (verified); detection design ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Note localized.

### DISC-046 VPN active on a device

- **Parent / sub-features:** DISC-022.
- **What it does:** Discovery and sync while a VPN tunnel is up.
- **Rules and edge cases:**
  1. Link-local mDNS is unaffected by most VPNs; discovery continues (research section 4; verified basis).
  2. Some VPN configurations capture all local traffic; when sessions fail and a VPN is detected, the error copy names the VPN as the likely cause with a pause-VPN suggestion, never a demand (new rule).
  3. The app never routes local sync traffic into the tunnel intentionally; bind addresses stay link-local (new rule).
  4. VPN detection is best-effort; a wrong guess never blocks syncing (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Error copy variant.
- **Repo placement:** `packages/core/src/discovery/network-state.ts` (`new`).
- **Dependencies:** DISC-022, LSYN-045.
- **Acceptance:**
  - [ ] VPN-related failure copy names the VPN as a likely cause.
  - [ ] No traffic binds to tunnel interfaces.
- **Test plan:** VPN walkthroughs on desktop and mobile.
- **Sources:** Our design; link-local basis as DISC-045.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Copy localized.

### DISC-047 Enterprise and isolated networks

- **Parent / sub-features:** DISC-022.
- **What it does:** Networks with client isolation or multicast filtering (offices, campuses).
- **Rules and edge cases:**
  1. Client isolation blocks peer traffic even when mDNS advertisements pass; detected when resolve succeeds but sessions cannot start, and the copy explains isolation in plain words (new rule).
  2. The fallback is Wi-Fi Direct or BLE pairing per LSYN-042; the user is offered that path directly from the error (new rule).
  3. The app never instructs the user to change router settings as the primary path; that is a last-resort footnote (new rule).
  4. Enterprise TLS interception does not affect local sync because sessions authenticate with pairing keys, not certificates from the network (DISC-012).
- **Data:** None.
- **API and events:** Detection event in the diagnostics log (LSYN-039).
- **UI:** Isolation error with fallback action.
- **Repo placement:** `packages/core/src/discovery/network-state.ts` (`new`).
- **Dependencies:** DISC-022, LSYN-042, DISC-012.
- **Acceptance:**
  - [ ] Isolation is detected and explained.
  - [ ] The error offers the direct-radio fallback.
- **Test plan:** Simulated isolation walkthrough.
- **Sources:** Our design; session security from DISC-012.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Copy localized.

### DISC-048 Phone hotspot as the network

- **Parent / sub-features:** DISC-022.
- **What it does:** Syncing when one device hosts a hotspot the other joined.
- **Rules and edge cases:**
  1. Hotspot networks are ordinary LANs for discovery purposes; no special case in the protocol (new rule).
  2. Some hotspots enable client isolation; behavior then follows DISC-047 (new rule).
  3. Metered-connection hints reduce background scanning duty per DISC-015; auto-sync still obeys the battery and saver gates (LSYN-005).
  4. The Nearby sheet shows no warning for hotspots; they are a valid sync network (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/network-state.ts` (`new`).
- **Dependencies:** DISC-015, DISC-047, LSYN-005.
- **Acceptance:**
  - [ ] Sync completes over a hotspot.
  - [ ] Metered hints reduce duty cycling.
- **Test plan:** Hotspot walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-049 Network change mid-session

- **Parent / sub-features:** LSYN-011, DISC-048.
- **What it does:** A device moving between networks while a session runs.
- **Rules and edge cases:**
  1. A network change that keeps both devices on the same new network resumes the session per LSYN-011; the responder re-registers on the new interface automatically (DISC-004).
  2. A change that separates the devices pauses the session; when discovery finds the peer again on any transport, resume is offered (new rule).
  3. Rapid flapping between networks (proposal: more than three changes in 60 seconds) pauses scanning for proposal 2 minutes and shows a note, to avoid churn (new rule).
  4. Chunk acknowledgments survive network changes; no received chunk is re-requested (LSYN-011).
- **Data:** Network change counter in memory.
- **API and events:** Session pause and resume events.
- **UI:** Pause note with resume.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** DISC-004, LSYN-011.
- **Acceptance:**
  - [ ] Same-network change resumes automatically.
  - [ ] Flapping pauses scanning with a note.
- **Test plan:** Network-switch walkthroughs; flap simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Note localized.
