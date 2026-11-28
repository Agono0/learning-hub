# Learning Hub research: Quizlet chunk 2 — Sets, organization, sharing, classes, pricing

Area: Quizlet (docs-only, public help center). Self-contained; numbering starts at 1. Chunk 1 of this Quizlet series covered study modes and spaced repetition.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Quizlet Help Center (help.quizlet.com, Zendesk). No version pin available; retrieved 2026-11-29 (freshness metadata, not a pin). Platform-tab repetitions collapsed. [V][D]
- No source was inaccessible. Actual subscription prices are not stated on the Subscribing page itself (it links out to pricing pages); numbers were not fetched from third-party articles, so exact prices are [U] here. [V]
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29):
  - Batch R2, 5 pages (Test, Sharing sets and folders, Creating flashcard sets, Folders, Subscribing): 01:00:11.145–01:00:11.375 (0.23 s). [V]
  - Batch R3, 4 pages (Spaced Repetition, Progress, Class Progress, Creating a class): 01:00:21.984–01:00:22.384 (0.40 s). [V]

## 2. What Quizlet documents

### 2.1 Creating sets

- A set is a term/definition (or question/answer) list that can include words, images, and audio. Creation: title, then term/definition pairs with per-side language selection, including Chemistry and Math/Symbols special keyboards. [V — Creating flashcard sets]
- Import routes: Word/Spreadsheet documents organized as term/definition, pasting text, uploading an unorganized file, or "Smart Assist" topic/prompt entry. Autosave drafts exist; publishing makes the set live. quizlet.new is a creation shortcut. Suggested terms appear while typing (toggleable). [V]
- Published sets are public by default; visibility is changeable; password-protected sets exist (share link plus separately sent password). Rich text (highlight, bold, italic, underline) in sets is a paid-tier feature; images can be uploaded or picked from a free gallery. [V — Creating flashcard sets, Sharing sets and folders]
- Age gating: users under their region's age of consent need parental confirmation before creating/editing sets. [V]

### 2.2 Organization

- Folders hold any study content; a folder is visible to others unless every set in it is private; tags organize content within folders by topic/subject/exam/custom labels. Folder creation is age-gated like sets. [V — Organizing study content with folders]

### 2.3 Sharing

- Only public sets and folders can be shared. Share-sheet channels differ by account type: teacher-identified accounts get email, Google Classroom, Remind, Microsoft Teams; student-identified accounts get email, Facebook, Twitter (X); both can copy a link. Under-age-of-consent users cannot share at all. [V — Sharing sets and folders]

### 2.4 Classes

- Teacher-only creation (students use folders and tags instead). Class creation captures name, whether members may add sets and new members, and school affiliation. Members studying class sets get free Learn and Test access for those sets. [V — Creating a class]
- Class Progress (Plus for teachers): per-student study-mode completion states and a Mastery view of most-missed terms; two-week default window; students must be class members and logged in while studying; an option includes starred-only sessions in completion. [V — Using Class Progress]

### 2.5 Subscription tiers (as documented)

- Free account: flashcards, practice questions, interactive diagrams, activities; limited Learn rounds per set; one Test practice test per set; limited Practice Tests access. [V — Subscribing to Quizlet, chunk 1 sources]
- Quizlet Plus: extended access to premium tools "with monthly usage limits"; annual or monthly, auto-renewing. [V — Subscribing to Quizlet]
- Quizlet Plus Unlimited: unlimited access; custom study paths, Progress tracking, smart grading named as included; annual or monthly, auto-renewing. [V]
- Quizlet Plus for teachers: enhanced creation, formative assessment (Class Progress), Study Guides, Learn, Test, Expert Solutions; annual only, auto-renewing. [V]
- Family Plan: annual, shareable premium access under one plan; no free trial; only free users can purchase or join; US, Canada, Australia, UK only. [V]
- Group subscriptions: discounted multi-seat one-year purchases that start at purchase date and do not auto-renew. [V]
- Exact prices: not stated on the help page; [U].

## 3. Proposed Learning Hub design (proposal, not Quizlet documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Set as a two-sided card list with per-side language metadata (drives TTS and special keyboards); rich text as a gated formatting layer on the same fields. [I — informed by 2.1]
- Import pipeline accepting structured (spreadsheet) and unstructured (file/topic prompt) input into the same set entity, with autosaved drafts before publish. [I — informed by 2.1]
- Visibility model: public-by-default on publish, per-set visibility switch, optional password gate; folders inherit effective visibility from their contents. [I — informed by 2.1, 2.2]
- Role-typed accounts (teacher/student) driving different sharing channels and creation rights (classes teacher-only). [I — informed by 2.3, 2.4]
- Class as a membership container that grants feature entitlements (free Learn/Test for class sets) rather than content ownership. [I — informed by 2.4]
- Tiered entitlements: free with per-set usage caps, a metered mid tier, an unlimited tier, a role tier (teachers), a family plan, and non-renewing group seats. [I — informed by 2.5]

## 4. Acceptance checks (proposed tests only)

- [ ] A published set is public by default; switching visibility revokes link access. (Tests 2.1, 2.3)
- [ ] A password-protected set opens with link + password but not link alone. (Tests 2.1)
- [ ] Importing a two-column spreadsheet produces one card per row with languages attached. (Tests 2.1)
- [ ] A folder containing any public set is visible; a folder of only private sets is not. (Tests 2.2)
- [ ] A student-identified account cannot create a class; a teacher-identified one can, and its members unlock Learn/Test for class sets without a subscription. (Tests 2.4)
- [ ] Free tier hits the Learn round cap on a set but can still use Flashcards. (Tests 2.5)
- [ ] A group-purchase seat expires after one year without auto-renewing. (Tests 2.5)

## 5. Overlap with already delivered chunks

- Anytype chunk 3 (mine): role ladders and invite links are Anytype's model; Quizlet's teacher/student role-typed sharing is disjoint and kept separate.
- Notion sharing chunk (512): different product's sharing; no repetition.
- Obsidian tags chunk: generic tagging lives there; Quizlet tags noted only as folder-scoped labels.
- Quizlet chunk 1 (mine): study modes, Progress, Class Progress there; this chunk covers the content and account side only.

## 6. Source ledger (exact URLs)

Official Quizlet Help Center, retrieved 2026-11-29:

1. https://help.quizlet.com/hc/en-us/articles/360029780752-Creating-flashcard-sets
2. https://help.quizlet.com/hc/en-us/articles/360030986151-Organizing-study-content-with-folders
3. https://help.quizlet.com/hc/en-us/articles/360030254831-Sharing-sets-and-folders
4. https://help.quizlet.com/hc/en-us/articles/360030513392-Creating-a-class
5. https://help.quizlet.com/hc/en-us/articles/360030512432-Using-Class-Progress
6. https://help.quizlet.com/hc/en-us/articles/360041181691-Subscribing-to-Quizlet
