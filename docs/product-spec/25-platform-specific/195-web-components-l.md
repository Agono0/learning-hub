# Platform UI: web components L (emergency dialer, onboarding, quick HUD, circadian studio, identity label)

Grounded in `apps/web/src/components/{EmergencyDialerTile,OnboardingWizard,QuickHudModal,CircadianAlertnessStudio,OnlineIdentityLabel}.tsx` (read this session).

### PLAT-1386 Emergency dialer tile contract

- **What it does:** EmergencyDialerTile.tsx (31 lines) is the always-reachable dialer tile for Max Focus sessions.
- **Repo placement:** `apps/web/src/components/EmergencyDialerTile.tsx` over core EMERGENCY_DIALER_URI.
- **Rules:**
  - Opens the platform dialer via a plain tel: link with no number pre-filled: regional emergency numbers stay the user's and the platform's business.
  - The tile is part of the session surface (the focus page Max Focus tab and the lock windows load the same shell).
  - The app allowlist sent to native enforcers is always the enforced list from core mergeAllowlists: SYSTEM_ALLOWED_APPS can never be filtered out, so the dialer stays usable even while the foreground guard refocuses everything else.
  - The tile meets the 44px touch rule and carries an explicit aria-label; the header cites the repo's M2-15, M2-07, and M2-09 tickets, recorded descriptively.
- **Acceptance:**
  - [ ] The dialer tile renders inside a locked Max Focus session.
  - [ ] The link carries no pre-filled number.
- **Baseline:** [x] Implemented: `apps/web/src/components/EmergencyDialerTile.tsx` shipped.
- **Dependencies:** PLAT-1303, DISC-880.
- **Notes:** A lock that blocks emergency calls would be unsafe; this tile plus the unfilterable allowlist is the structural guarantee.

### PLAT-1387 Onboarding wizard contract

- **What it does:** OnboardingWizard.tsx (783 lines) is the first-run flow: profile questionnaire or preset, theme, and the task-system first-run step.
- **Repo placement:** `apps/web/src/components/OnboardingWizard.tsx` over core learner-profile (PROFILE_QUESTIONS, LEARNER_PRESETS, deriveProfile, profileFromPreset, applyProfile, knobsToRecord).
- **Rules:**
  - The profile derives only through core: questionnaire answers through deriveProfile, presets through profileFromPreset, application through applyProfile with knobsToRecord shaping the write.
  - Theme preference normalizes through normalizeThemePreference and applies through applyThemePreference.
  - Server calls route through apiGet and apiSend; state flows through react-query.
  - The profile persists into the learner_profile column (DISC-877).
- **Acceptance:**
  - [ ] A preset path and a questionnaire path produce profiles through the same applyProfile.
  - [ ] Knob writes shape through knobsToRecord.
- **Baseline:** [x] Implemented: `apps/web/src/components/OnboardingWizard.tsx` shipped.
- **Dependencies:** DISC-877, PLAT-946, DISC-852.
- **Notes:** The wizard is a thin shell over the core profile engine: the questions and the math are core's.

### PLAT-1388 Quick HUD modal contract

- **What it does:** QuickHudModal.tsx (456 lines) is the global quick-access overlay: quick review, quick capture, and semantic search in spotlight, tray, or palette styles.
- **Repo placement:** `apps/web/src/components/QuickHudModal.tsx` over apiGet and apiSend with getEmbeddingEngine from the embeddings client.
- **Rules:**
  - HudStyle is exactly spotlight, tray, or palette; the active tab is review, capture, or search.
  - Semantic search runs against the on-device embedding engine (PLAT-960); results carry cardId, score, front, and back.
  - Due cards load through the transport; captures post through the transport.
  - Server state flows through apiGet and apiSend, never raw fetch.
- **Acceptance:**
  - [ ] Search results come from the local embedding engine.
  - [ ] All three HUD styles render the same three tabs.
- **Baseline:** [x] Implemented: `apps/web/src/components/QuickHudModal.tsx` shipped.
- **Dependencies:** PLAT-960, PLAT-1318, PLAT-946.
- **Notes:** One overlay, three jobs, zero page navigation: the HUD exists so a thought or a review never costs context.

### PLAT-1389 Circadian alertness studio contract

- **What it does:** CircadianAlertnessStudio.tsx (809 lines) is the circadian scheduling and autonomic entrainment studio.
- **Repo placement:** `apps/web/src/components/CircadianAlertnessStudio.tsx` over core simulateCircadianAlertness and simulateCaffeineDecay.
- **Rules:**
  - Simulations compute in core (alertness curves, caffeine clearance); the studio renders and schedules.
  - Binaural entrainment runs through the shared audio graph as a dual-channel procedural generator, never a raw AudioContext.
  - The header cites Borbély 1982, Dijk and Czeisler 1994, Schmidt et al. 2007, Wieth and Zacks 2011, Drake et al. 2013, and Herrmann 2001 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Displayed alertness values equal the core simulation output.
  - [ ] Entrainment audio registers with the shared audio graph.
- **Baseline:** [x] Implemented: `apps/web/src/components/CircadianAlertnessStudio.tsx` shipped.
- **Dependencies:** DISC-798, DISC-817, PLAT-1383.
- **Cross-references:** PLAT-1102 pins the test file.
- **Notes:** Pairs with the circadian and physio repos: those persist, this simulates and renders.

### PLAT-1390 Online identity label contract

- **What it does:** OnlineIdentityLabel.tsx (29 lines) renders a participant or sender name with an explicit guest tag unless a registered device key verified them.
- **Repo placement:** `apps/web/src/components/OnlineIdentityLabel.tsx`.
- **Rules:**
  - verified strictly true hides the tag; every other value (false, undefined) renders "(guest)" with the title "Not verified: anyone can pick this name" and a stable data-testid.
  - The tag exists because a guest can type any name: it is what keeps a guest from looking like the registered person they copied the name from.
- **Acceptance:**
  - [ ] An unverified alias always renders the guest tag.
  - [ ] verified true renders the bare alias.
- **Baseline:** [x] Implemented: `apps/web/src/components/OnlineIdentityLabel.tsx` shipped.
- **Dependencies:** DISC-845, DISC-815, PLAT-1126.
- **Notes:** Twenty-nine lines of anti-impersonation: the default rendering is distrust, and only server-side key verification removes it.
