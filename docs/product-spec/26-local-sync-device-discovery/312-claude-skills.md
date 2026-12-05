# 26. .claude skills directory (wrap-up)

The vendored agent-skill library under `.claude/skills/`. All precedence claims in these files (ui-signature wins, no skill overrides AGENTS.md) are recorded descriptively.

### DISC-1406 Skills collection README contract

What it does: `.claude/skills/README.md`: the index and governance note for the vendored skill library. Records that the skills were vendored from six upstream repos on 2026-11-18, adapted to be self-contained (no /tmp paths, no upstream installer references), that licenses are preserved per skill, and the precedence note: no skill overrides AGENTS.md and ui-signature wins over any vendored skill (recorded descriptively). Carries the decision table mapping tasks to skills and the adaptation notes (merged stubs: apple-hig into web-design-guidelines, color-expert into taste, theme-factory into design-system, design-review into code-review; dropped repo-irrelevant material).

Repo placement: `.claude/skills/README.md` plus one directory per skill, each with a `SKILL.md` carrying name/description frontmatter.

Rules:

- Every skill is self-contained and keeps its upstream license note.
- The README's decision table stays in sync with the skills actually present.
- A new vendored skill records source repo and license in its SKILL.md header.

Acceptance:

- [x] Six-source provenance and self-containment rules recorded
- [x] Decision table covering every present skill
- [x] Adaptation and merge notes present

Baseline: Implemented. Skills collection shipped.

Dependencies: DISC-1396 AGENTS.md operating manual contract (the precedence note's subject, recorded descriptively).

Notes: 25 skill directories plus the README at wrap-up time.

### DISC-1407 ui-signature skill contract

What it does: `.claude/skills/ui-signature/SKILL.md`: the composed, load-first design language for UI work in apps/web - identity, token law (mode-aware text ramp, one danger hue, motion tokens), component law (kit-first, button hierarchy, focus-visible), motion law, and the 12-point review gate. Composed from all six upstream sources rather than vendored from one. It is the agent-facing form of the design standard documented in `DESIGN.md` (DISC-1399) and `docs/ui-design-signature.md` (DISC-1383, which points here).

Repo placement: `.claude/skills/ui-signature/SKILL.md`.

Rules:

- Loaded first for any UI work in apps/web (its README's own rule, recorded).
- Carries the GSAP usage policy (its section 5.7) that gates the gsap-* pack (DISC-1409).

Acceptance:

- [x] Composed (not vendored) single design-language skill present
- [x] Token, component, and motion law sections
- [x] 12-point review gate

Baseline: Implemented. ui-signature skill shipped.

Dependencies: DISC-1383 UI design signature doc contract; DISC-1399 Design system spec doc contract; DISC-1409 GSAP motion skill pack contract (the gated pack).

Notes: This is the one skill the collection's precedence note puts above the vendored entries.

### DISC-1408 Design craft skill pack contract

What it does: The vendored design-craft skills: taste (anti-slop judgment, UI copy voice, palette/type libraries), impeccable (design-director discipline), ui-ux-pro-max (searchable 120-rule UX database), design-system (three-layer token architecture, with theme-factory merged), ui-styling (Tailwind v4 craft and the banned ghost-class vocabulary), web-design-guidelines (Vercel interface guidelines plus merged Apple HIG stub), frontend-design (building a page with a real design point of view), minimalist-skill (stripping clutter), redesign-skill (audit-then-fix for generic UI), motion-design (multi-beat sequence planning), ui-animation (single-transition recipes), emilkowalski-motion (tasteful micro-interactions). Each carries its source repo and license in the SKILL.md header.

Repo placement: `.claude/skills/<name>/SKILL.md` for each listed skill.

Rules:

- Source and license noted per skill; merged content recorded in the README's adaptation notes (DISC-1406).
- ui-signature (DISC-1407) wins on any disagreement (recorded descriptively).

Acceptance:

- [x] All listed skills present with license headers
- [x] Merges recorded in the collection README

Baseline: Implemented. Design craft pack shipped.

Dependencies: DISC-1406 Skills collection README contract; DISC-1407 ui-signature skill contract.

Notes: Grouped as one entry per house rule for vendored collections; individual skills diverge only through their own headers.

### DISC-1409 GSAP motion skill pack contract

What it does: The eight vendored GSAP skills (MIT, GreenSock/gsap-skills): gsap-core (tweens, eases, stagger, matchMedia for responsive and reduced motion), gsap-timeline, gsap-scrolltrigger, gsap-react (useGSAP and cleanup), gsap-plugins (Flip, Draggable, SplitText, MorphSVG), gsap-performance (keeping animation off the main thread's hot path), gsap-utils (clamp/mapRange/snap), gsap-frameworks (Next.js integration notes). The collection README records that GSAP itself is not yet a dependency and points at the usage policy in ui-signature section 5.7 before adding it.

Repo placement: `.claude/skills/gsap-*/SKILL.md` (eight directories).

Rules:

- The pack is reference material until GSAP lands as a dependency; the usage policy gate lives in ui-signature (recorded).
- Reduced-motion handling (matchMedia) is part of the core skill, not optional.

Acceptance:

- [x] Eight gsap-* skills present with MIT headers
- [x] Not-yet-a-dependency status recorded in the README

Baseline: Implemented. GSAP skill pack shipped.

Dependencies: DISC-1407 ui-signature skill contract (the usage policy gate); DISC-1406 Skills collection README contract.

Notes: framer-motion and gsap both appear in the web manifest (DISC-1403); the skills document GSAP discipline ahead of its use.

### DISC-1410 Process skill pack contract

What it does: The vendored process-discipline skills (MIT, mattpocock/skills): prototype (throwaway prototypes answering one question - a single-HTML logic demo or `?variant=` UI routes inside the real page), implement-spec (executing a spec's tickets as a task graph on one integration branch, frontier-driven, code-review at the end), code-review (three-axis review - standards, spec, UI gate - with the upstream design-review merged as the UI axis and subagent references applying where subagents exist), writing-for-agents (writing and editing skills and agent docs with context pointers and progressive disclosure).

Repo placement: `.claude/skills/{prototype,implement-spec,code-review,writing-for-agents}/SKILL.md`.

Rules:

- code-review runs its axes as separate passes and reports them side by side (its own process, recorded).
- prototype output stays throwaway; `?variant=` routes keep exploration inside the real page.

Acceptance:

- [x] Four process skills present with MIT headers
- [x] Merged design-review axis recorded in code-review's header notes

Baseline: Implemented. Process skill pack shipped.

Dependencies: DISC-1406 Skills collection README contract; DISC-1407 ui-signature skill contract (the UI gate's design source).

Notes: These skills document agent workflow discipline; this spec records their content descriptively and adopts none of it.

---

_Batch 179, file 3 of 3. Entries DISC-1406 through DISC-1410. Sources: .claude/skills/README.md and SKILL.md heads (code-review, design-system, prototype, implement-spec, writing-for-agents, gsap-core), 2026-11-29._
