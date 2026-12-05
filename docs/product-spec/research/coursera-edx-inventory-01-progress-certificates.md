> PARTIAL QUARANTINE (Khan): any Khan-derived section in this file is quarantined, no credit and no reuse, pending bro inventory (2026-11-29). Other sections unchanged.

# Learning Hub research: Coursera/edX chunk 1 — Course progress, deadlines, certificates

Area: Coursera (coursera.support) and edX (support.edx.org) official help centers. Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary sources: official Coursera Learner Help Center (coursera.support) and edX Help Center (support.edx.org). No version pin available; retrieved 2026-11-29. [V][D]
- The 5 edX articles carry "Updated" stamps of 2026-11-15 through 2026-11-25; the Coursera deadlines article is stamped Jun 19, 2025. [V][D]
- No source was inaccessible.
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29): edX batch (5 pages): 01:06:22.632–01:06:23.521 (0.89 s). Coursera batch (4 pages): 01:06:23.522–01:06:24.027 (0.51 s). [V]

## 2. What Coursera documents

### 2.1 Personalized deadlines and progress

- Enrolled learners get deadlines on a personalized schedule. In public courses, missed deadlines do not affect the grade and late submission still counts toward the certificate. [V — Assessment deadlines]
- Deadlines auto-reset after either trigger: two consecutive missed assessment deadlines, or one deadline missed by two weeks. The reset builds a new schedule from progress so far; all graded work and progress is preserved. Reset deadlines resync to personal calendars within 12-48 hours. [V]
- Degree courses are the exception: hard deadlines, possible late penalties, no automatic reset; the remedy is switching to a new course session. Limited-availability courses may differ. [V]
- When deadlines reset, instructor content changes since enrollment become visible; a newly added graded assessment in an earlier module must be passed to complete the course. [V]
- Canceling and restarting a subscription resets deadlines but preserves progress. [V]

### 2.2 Certificates

- Requirements: name verification (some courses add photo + ID verification), pass all required assessments (most courses require at least 80% per assessment), and pay or get financial aid. Free previews cannot earn certificates; certificates from a subscription free trial are withheld until the first payment is charged. [V — Get a Course Certificate]
- Payment validity: after paying for a course or Guided Project, the learner has 180 days after payment or 180 days after the program start date, whichever is longer, to earn the certificate. After expiry, progress is saved and paying again resumes it. Degree programs may differ. [V]
- A Course Certificate includes: course name, instructor signature, partner institution logo (if provided), a verification URL, and an identity-confirmation statement. It explicitly excludes: academic credit, final grade, ID photo, hours spent, and any printed copy. [V — About Course Certificates]
- Discrepancy worth noting: the sharing article says the certificate displays "the approximate time you spent learning," while the About article says hours spent are not included. Both are official pages; the conflict is unresolved in the sources. [V — Share vs About articles]
- Sharing: PDF download from Accomplishments; LinkedIn "Add to profile" integration; a publicly accessible verification URL that never expires. Certificates are issued in the course's language and are not translated. Newly earned certificates can take 24-48 hours to appear, with manual issuance in 1-2 days. [V — Share article, Get a Course Certificate]

## 3. What edX documents

### 3.1 Tracks and completion

- Two enrollment tracks: free audit (readings, videos, discussions, practice problems, progress) and paid verified (adds graded assignments/exams, post-archive material access, certificate eligibility). Upgrade is only possible while the course is active and before its upgrade deadline. [V — verified track article]
- A verified certificate requires a passing total score before the course end date and passing proctoring where the course has proctored exams. After a course ends it is archived: no new certificates, scores freeze. Archived courses never award certificates. [V — verified track, certificate-after-end, types articles]
- Progress page: overall grade plus a chronological Detailed Grades table of every graded assignment, each linking to the assignment. [V — grade details article]
- Course Completion Chart: a radial chart on the new Progress experience showing the share of all content (not just graded work: readings, videos, practice assignments) marked complete with a green checkmark. It is decoupled from certificate eligibility; the documented check for that is passing the course. [V — completed article]

### 3.2 Certificate types

- Single-course certificates (fee varies by course, earned by passing in the paid track) and program certificates, which are derived: a program certificate is earned automatically once the learner holds a verified certificate for every course in the program. Documented program brands: MicroMasters, MicroBachelors, Professional Certificate, XSeries. Not all courses offer certificates. [V — types article]

## 4. Proposed Learning Hub design (proposal, not Coursera/edX documentation)

Per-capability data-model hints. All of section 4 is proposal.

- Deadlines as a personalized schedule that resets itself: track a per-learner schedule, auto-regenerate it from remaining work after defined miss triggers (2 consecutive misses / 2-week slip), never let deadlines block grading, and reserve hard deadlines for a distinct enrollment mode. [I — informed by 2.1]
- Two orthogonal progress metrics: a graded score (drives credentials) and a content-consumption percentage (drives a completion chart); documenting their separation prevents learners over-reading the chart. [I — informed by 3.1]
- Certificate as a credential object: pass threshold per assessment (80% documented), identity verification levels, a public never-expiring verification URL, and explicit include/exclude field lists (Coursera's "does not include" list is a good contract). [I — informed by 2.2, 3.2]
- Derived credentials: program-level certificates computed from the set of member-course certificates, no separate assessment. [I — informed by 3.2]
- Entitlement expiry with progress preservation: payment/access lapses freeze credential eligibility but never delete learner work. [I — informed by 2.2, 3.1]

## 5. Acceptance checks (proposed tests only)

- [ ] Missing two consecutive deadlines (or one by two weeks) regenerates the schedule from current progress without losing graded work. (Tests 2.1)
- [ ] In the public-course mode a late submission still counts toward the certificate; in Degree mode a hard deadline applies a penalty. (Tests 2.1)
- [ ] An assessment below the course's documented threshold (80%) blocks the certificate until passed. (Tests 2.2)
- [ ] A certificate carries a public verification URL that resolves without login and never expires. (Tests 2.2)
- [ ] The completion chart reaches 100% only when every content item (not only graded items) is checked, and certificate eligibility reads from passing, not from the chart. (Tests 3.1)
- [ ] Completing the last member course of a program issues the program certificate automatically. (Tests 3.2)
- [ ] After payment expiry, all progress survives and a renewed payment restores certificate eligibility. (Tests 2.2)

## 6. Overlap with already delivered chunks

Duplicates listed, not assumed absent:

- Progress/mastery scoring: Khan chunk owns exercise thresholds and level propagation; distinct here is the grade-vs-completion split and per-assessment pass thresholds.
- Auto-rescheduling: Readwise chunk 1 owns SRS resurfacing; Duolingo chunk 1 owns streak repair. Coursera's deadline auto-reset is a distinct calendar-schedule mechanic (miss triggers, progress-preserving regeneration), not spaced repetition.
- Credentials are new territory: no prior chunk covers certificates, verification URLs, identity verification, or derived program credentials.
- Duolingo's hearts/gems and Khan's energy points are motivational currencies. Whether Coursera or edX use any virtual currency was not verified, so overlap there is unknown.

Distinct content in this chunk: personalized deadline schedules with auto-reset triggers, Degree-mode hard deadlines, 180-day payment validity, certificate field include/exclude contract, never-expiring public verification URLs, identity verification tiers, grade table vs completion chart separation, derived program certificates, archived-course freeze semantics.

## 7. Source ledger (exact URLs)

Coursera Learner Help Center (no version pin available; retrieved 2026-11-29):

1. https://www.coursera.support/s/article/learner-000001570?language=en_US (Assessment deadlines)
2. https://www.coursera.support/s/article/learner-000001268?language=en_US (Get a Course Certificate)
3. https://www.coursera.support/s/article/learner-000001329?language=en_US (Share your Coursera certificates)
4. https://www.coursera.support/s/article/learner-000001187?language=en_US (About Course Certificates)

edX Help Center (no version pin available; retrieved 2026-11-29; per-article Updated stamps 2026-11-15 to 2026-11-25):

5. https://support.edx.org/hc/en-us/articles/1500003966461-What-is-the-verified-track-What-does-verified-mean
6. https://support.edx.org/hc/en-us/articles/360000297167-View-your-grade-details
7. https://support.edx.org/hc/en-us/articles/360010394254-How-can-my-course-be-marked-as-completed
8. https://support.edx.org/hc/en-us/articles/360039158233-Can-I-earn-a-certificate-after-the-end
9. https://support.edx.org/hc/en-us/articles/206212058-What-types-of-certificates-does-edX-offer
