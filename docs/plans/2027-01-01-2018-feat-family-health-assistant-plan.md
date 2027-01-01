---
title: Family Health Assistant - Plan
type: feat
date: 2027-01-01
topic: family-health-assistant
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Family Health Assistant - Plan

## Goal Capsule

- **Objective:** Filipino adults who care for both children and parents keep up with their family's health tasks and costs without neglecting their own care.
- **Means:** A mobile-first web app with AI-assisted entry and reminders (KTD1, KTD3, KTD8).
- **Product authority:** The project owner. This plan covers the first release for the Philippines.
- **Open blockers:** Before U1, the owner installs Docker. Before U6's evaluation, the owner supplies an Anthropic API key. Real users' data waits on the launch gates under Definition of Done.
- **Execution profile:** One pull request, built by AI coding agents, with one commit or more per unit.
- **Stop conditions:** Stop and ask if a requirement cannot be met without weakening consent, confirmation or data isolation.
- **Finishing:** The project owner reviews and ships.

---

## Product Contract

**Product Contract preservation:** R1-R12 and R14 are unchanged. The owner later added R17 and R18, and changed R13 to keep proof of consent. R15 and R16 were added from the owner's answers on feel and honesty. F1 now says the caregiver picks the family member before typing (KTD5). Questions answered by the Planning Contract were removed.

### Summary

A Taglish-capable assistant, working name **Alaga**, that lets one caregiver track medicines, refills, check-ups, pick-ups and health spending for their family, reminds them about their own care, and suggests budget meals. It should feel like a family member who is concerned about the people they love.

### Problem Frame

Adults of about 30 to 50 who support both children and parents juggle several people's health needs at once. Their own care is what tends to slip. A Sun Life sponsored article reports that 87% of Filipino women in this group delayed or skipped medical treatment to meet caregiving costs.

That figure is not verified against the full report, and no caregiver has been interviewed yet. The problem as described here is a hypothesis to test.

### Key Decisions

- **Start in the Philippines** (session-settled: user-directed — chosen over a U.S. focus: the user asked to check the Philippines).
- **Serve sandwich-generation caregivers of about 30 to 50** (session-settled: user-approved — chosen over youth and seniors: clearer fit for planning help with less crisis-care risk).
- **The app feels like a concerned family member** (session-settled: user-directed — chosen over friendly, clinical and bold styles: the user described this feeling). Governs R15.
- **English screens first** (session-settled: user-directed — chosen over Taglish screens and a language switch: less to write and test). Governs R7.
- **Only the caregiver has an account.** Governs R1, R11.
- **Adult consent by link is enough for a small pilot with people the owner knows** (session-settled: user-approved — chosen over stronger identity checks: the link cannot prove who agreed, so a lawyer must accept that). Governs R11.
- **Data is kept until the caregiver deletes it, but proof of consent is kept longer** (session-settled: user-approved — chosen over deleting everything at once: consent may need to be shown later). Governs R13, R14.
- **Mobile-first, used in a phone browser.**
- **The assistant organizes and reminds. It does not give medical judgment.** Governs R8, R9.

### Actors

- A1. Caregiver: the only account holder.
- A2. Family member: a child or parent whose details the caregiver records. An adult member can open a consent link.
- A3. Assistant: the AI that drafts records and suggests meals.

### Requirements

**Family and health tasks**

- R1. The caregiver can add themselves, children and parents as profiles, with only the details that reminders need.
- R2. The caregiver can record a family member's medicines with the schedule as prescribed, and receive reminders for them.
- R3. The caregiver can record upcoming and past check-ups for any profile, and receive reminders for upcoming ones.
- R4. The app prompts the caregiver about their own check-ups and shows them as prominently as the family's.

**Money and meals**

- R5. The caregiver can log health spending per family member and see a monthly total against a budget they set.
- R6. The caregiver can ask for meal suggestions that fit their budget, household size and stated food restrictions.

**Errands and supplies**

- R17. The caregiver can record a pick-up or errand for a family member, once or weekly, and be reminded before it.
- R18. The caregiver can record how much of a medicine is on hand and be alerted before it runs out.

**Assistant behavior**

- R7. The caregiver can add any record by typing in English, Tagalog or Taglish.
- R8. Nothing the assistant drafts is saved until the caregiver confirms it.
- R9. The assistant does not diagnose, recommend treatment or change a medicine schedule.
- R10. When a message describes a possible emergency, the assistant tells the caregiver to seek emergency care before doing anything else.

**Privacy**

- R11. Before saving an adult family member's health details, the app records that person's consent to a plain-language notice.
- R12. Before saving a child's health details, the caregiver confirms they are the parent or guardian and consents.
- R19. For an adult child who cannot decide for themselves, their legal guardian or authorized representative may consent for them. It never overrides the adult child's own refusal, and consent given while they were a minor ends at 18. Added by the owner on 2027-01-01; a lawyer must confirm the wording and what proof of authority is needed.
- R13. The caregiver can view, export and permanently delete any profile and its records, except a minimal proof of consent.
- R14. Before first use, the app says what data it collects, why, how long it is kept and that an outside AI service processes it.

**Voice**

- R15. The app's words and design express concern without blame, guilt or alarm.
- R16. The app says plainly that the assistant is an AI, and never presents itself as a person or family member.

### Key Flows

- F1. Add a medicine by message
  - **Trigger:** On Nanay's page the caregiver types "losartan 50mg tuwing umaga".
  - **Actors:** A1, A3
  - **Steps:** The assistant drafts the record; the caregiver corrects or confirms it; reminders start.
  - **Covered by:** R2, R7, R8, R11
- F2. Parent gives consent
  - **Trigger:** The caregiver adds an adult family member.
  - **Actors:** A1, A2
  - **Steps:** The caregiver shares a link; the family member reads the notice and agrees or declines; health entry unlocks only on agreement.
  - **Covered by:** R11

### Acceptance Examples

- AE1. **Covers R11.** Given no recorded consent from Nanay, when the caregiver opens her page, then health entry is locked and the app offers the consent link.
- AE2. **Covers R8.** Given a drafted record with the wrong time, when the caregiver edits and confirms it, then only the edited version is saved.
- AE3. **Covers R9.** Given the caregiver asks whether to double a missed dose, then the assistant gives no dosing advice and points them to a doctor or pharmacist.

### Success Criteria

These are proposed starting points to adjust after interviews.

- At least 5 caregivers confirm the problem in interviews about their last month.
- Most pilot users are still confirming or acting on reminders after four weeks.
- Pilot users report keeping at least one check-up of their own that they would have skipped.

### Scope Boundaries

Deferred for later:

- Accounts or shared access for other family members
- A Messenger bot, native store apps and SMS reminders
- Doctor consultations, pharmacy ordering and PhilHealth or HMO claims
- Caring for a parent who cannot give consent
- Payments or subscriptions
- Filipino-language screens

Outside this product:

- Diagnosis, treatment advice and mental health therapy

### Dependencies / Assumptions

- A Philippine privacy lawyer reviews the consent link and notice, including that the link does not verify who agreed.
- The owner picks an email provider for login codes and accepts its data terms.
- The lawyer sets how long proof of consent is kept.
- A privacy impact assessment is completed and a data protection officer is named before real data is collected.
- The need for NPC registration is checked.
- The AI provider's terms on retention, training and data location are acceptable.

### Sources / Research

- [Sun Life sponsored article](https://www.philstar.com/lifestyle/health-and-family/2026/12/04/2574388/caught-middle-how-filipinos-can-balance-caring-family-planning-their-own-future): source of the 87% figure.
- [Data Privacy Act implementing rules](https://privacy.gov.ph/wp-content/uploads/2023/06/IRR_RA-10173-as-amended.pdf)
- [Philippine medical device software registration](https://asiaactual.com/philippines-main/medical-device-registration-of-software/)
- [iPhone web push limits](https://www.mobiloud.com/blog/progressive-web-apps-ios/): Home Screen install is required.
- [Supabase pricing](https://supabase.com/pricing): free projects pause after a week of inactivity.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **One TypeScript Next.js app, installable on a phone home screen** (session-settled: user-approved — chosen over Python: one language for screens and server).
- KTD2. **Supabase in Singapore holds logins and data, with row-level security on every table.** The database itself must stop one caregiver reading another's records. Login is by username or email with a password, by emailed one-time code, or with Google (owner-added 2027-01-01), which avoids SMS cost. Supabase's built-in email is for testing only, so pilot use needs an outside email provider the owner approves. Use a paid plan once real users depend on reminders.
- KTD3. **Claude Opus 5.6, called only from the server** (session-settled: user-approved — chosen over Claude Haiku 5.5: the user accepted the default after seeing both prices). Use structured output, adaptive thinking at an explicitly set effort, and server-side refusal fallbacks. Keep the model ID in one configuration value. A Haiku comparison runs only with the owner's approval.
- KTD4. **A draft is never stored.** The server returns it to the browser, and saving is a separate request validated against the same schema (R8).
- KTD5. **The caregiver picks the family member before typing.** Before any AI call, the server checks that member's consent and looks for another member's nickname or relation word in the message. If it finds one, it asks the caregiver to switch pages and sends nothing. The draft also flags a message about someone else, and that draft cannot be saved. This screens known names; it is not a guarantee.
- KTD6. **The database enforces consent.** Health records for a profile without active consent are rejected there, not only hidden in the screens (R11, R12). In addition:
  - The caregiver's own client can read adult consent but cannot create or change it. Only the token-checking server path and the owner's withdrawal script can.
  - The database derives adult or child from birth year, treating the year someone turns 18 as adult. Guardian confirmation counts only for a child.
  - Each account has exactly one self profile, which cannot be reassigned. Accepting the first-use notice records its consent.
  - Changing relation or birth year across categories voids existing consent.
- KTD7. **Adult consent uses a single-use link that expires in 7 days** (session-settled: user-approved — chosen over caregiver attestation: the parent agrees for themselves). Store only a hash of the token, plus the notice version and time. A new link cancels the old one. The link does not prove who opened it, so a caregiver could agree in the parent's place.
- KTD8. **Reminders use web push from a scheduled server job, with an in-app Today list as backup** (session-settled: user-approved — chosen over SMS: no per-message cost). Supabase's scheduler (`pg_cron` with `pg_net`) calls the reminder route every minute, so timing does not depend on the web host's plan. Times are Asia/Manila. Each due reminder is sent at most once.
- KTD9. **Every record type has a plain form as well as message entry**, so the app still works when the AI call fails.
- KTD10. **The emergency warning does not depend on the AI alone.** A fixed list of English and Tagalog emergency phrases triggers it too, with 911 as the number (R10). The list runs in the browser as soon as the caregiver submits, before any consent check or AI call, including on a locked member page.

### High-Level Technical Design

```mermaid
flowchart TB
  P[Caregiver phone] --> W[Next.js app]
  F[Family member phone] -->|consent link| W
  W --> DB[(Supabase: auth and data)]
  W -->|drafts and meals| AI[Claude API]
  C[Scheduled job] --> W
  W -->|web push| P
```

```mermaid
sequenceDiagram
  participant U as Caregiver
  participant S as Server
  participant AI as Claude
  participant DB as Database
  U->>U: Check emergency phrases and warn at once
  U->>S: Message on a member's page
  S->>DB: Check ownership and consent
  S->>AI: Message text and today's date
  AI-->>S: Draft record and emergency flag
  S-->>U: Draft, and a warning if the AI flags one
  U->>S: Confirm or edit
  S->>DB: Validate and save
```

```mermaid
stateDiagram-v2
  [*] --> Pending
  Pending --> Granted: member agrees
  Pending --> Declined: member declines
  Pending --> Expired: 7 days pass
  Expired --> Pending: new link
  Declined --> Pending: new link
  Pending --> Pending: new link
  Granted --> Withdrawn: member withdraws
  Withdrawn --> Pending: new link
  Granted --> [*]: profile deleted
```

### Output Structure

```text
src/app/            screens and server routes
src/components/     shared UI
src/lib/            ai, consent, reminders, data access
supabase/migrations/
tests/unit/  tests/db/  tests/e2e/  tests/ai-eval/
docs/               DESIGN.md, STYLE.md, SECURITY.md, TESTING.md
```

### Assumptions

- Most caregivers use Android phones; iPhone users will accept the Home Screen step.
- The app is hosted with server functions near Singapore.
- Each caregiver can set one monthly health budget.

### Risks

- **Reminders can fail or be dismissed.** The app states that it is a helper, not the only safeguard for medicine timing.
- **Taglish may be misread.** Confirmation (R8) and the evaluation set in U6 address it.
- **Parents may not open the link.** This blocks their health records by design. Watch for it in interviews.
- **Consent can be faked.** The lawyer review must cover the limit in KTD7.
- **A missed pick-up reminder could leave a child waiting.** The app says it is a backup, not the only plan.
- **Supply counts drift.** The estimate is only as good as the count entered.
- **AI cost grows with use.** Limit requests per account and compare Haiku on the evaluation set.

---

## Implementation Units

All units follow `AGENTS.md` and the four files in `docs/`.

### U1. Project setup and design foundation

- **Goal:** An installable, empty app with design tokens and automated checks.
- **Requirements:** R15
- **Dependencies:** none
- **Files:** `package.json`, `src/app/layout.tsx`, `src/app/manifest.ts`, `src/components/`, `tests/e2e/smoke.spec.ts`, `.env.example`, `.gitignore`
- **Approach:** Initialize Git first. Use the latest stable versions and pin them. Apply `docs/DESIGN.md` tokens. Add the commands listed in `AGENTS.md`.
- **Test scenarios:**
  - The home screen loads at 360px width with no sideways scroll.
  - The app passes an automated accessibility check with no serious violations.
- **Verification:** All `AGENTS.md` commands run and pass.

### U2. Login and private data

- **Goal:** Caregivers sign in and can reach only their own data.
- **Requirements:** R1, R14
- **Dependencies:** U1
- **Files:** `supabase/migrations/`, `src/lib/db/`, `src/app/(auth)/`, `tests/db/isolation.test.ts`
- **Approach:** Create profiles with row-level security (KTD2). Show the notice before first use and record acceptance.
- **Execution note:** Write the isolation tests first.
- **Test scenarios:**
  - Caregiver B cannot read, change or delete caregiver A's profile by its ID.
  - A signed-out request to any data route is refused.
  - A new user cannot reach the app before accepting the notice.
- **Verification:** Isolation tests cover every table.

### U3. Family profiles and consent

- **Goal:** Profiles with enforced consent.
- **Requirements:** R1, R11, R12; F2; AE1
- **Dependencies:** U2
- **Files:** `src/lib/consent/`, `src/app/family/`, `src/app/consent/[token]/`, `supabase/migrations/`, `tests/db/consent.test.ts`, `tests/e2e/consent.spec.ts`
- **Approach:** KTD6 and KTD7. The consent page needs no account and shows nothing beyond the notice and the caregiver's display name. A pending member page shows the link's expiry and "Send a new link". An owner-run script withdraws consent and deletes that member's health records in one step.
- **Execution note:** Test-first.
- **Test scenarios:**
  - Covers AE1. A health record for a pending adult is rejected by the database.
  - Agreeing unlocks entry; declining keeps it locked.
  - A used or expired link shows a dead-link page and changes nothing.
  - A child's profile unlocks only after the caregiver confirms parent or guardian status and consents.
  - The caregiver's own profile accepts records once the first-use notice is accepted.
  - The caregiver's own client cannot create or change an adult consent.
  - Changing a parent's birth year or relation voids consent instead of unlocking records.
  - A second self profile is rejected.
  - After withdrawal, writes are rejected, no AI call is made and no reminder is sent.
  - A new link cancels the previous one.
- **Verification:** No path writes a health record without active consent.

### U4. Medicines, check-ups, errands and Today

- **Goal:** Manual records and a daily view.
- **Requirements:** R2, R3, R4, R9, R17, R18
- **Dependencies:** U3
- **Files:** `src/app/today/`, `src/app/family/[id]/`, `src/lib/records/`, `tests/unit/schedule.test.ts`, `tests/e2e/records.spec.ts`
- **Approach:** Forms per KTD9. The caregiver's own items sit in their own section at the top of Today. Each due item can be marked taken or done, with undo. Each mark is stored per occurrence with a time, under the same access, consent, export and deletion rules as other records. Errands hold a title, time and short place name. They are not health records, so they need no adult consent, and the form says to leave health details out. Supply is estimated from the count on hand minus scheduled doses, and the caregiver can correct it at any time.
- **Test scenarios:**
  - A twice-daily medicine produces two entries today in Manila time.
  - Marking one of two doses leaves the other unmarked.
  - A past unmarked item stays visible with the missed-item wording.
  - An ended medicine produces none.
  - A past check-up appears in history, not in upcoming.
  - A weekly school pick-up appears on its weekday only.
  - With 10 tablets on hand and 2 a day, the estimate shows 5 days left.
  - A medicine with no count entered shows no estimate and no alert.
  - With no check-up of their own recorded, the caregiver sees a gentle prompt to add one.
- **Verification:** A caregiver can run a full week using forms only.

### U5. Reminders

- **Goal:** Push notifications for medicines, check-ups, pick-ups and refills.
- **Requirements:** R2, R3, R17, R18
- **Dependencies:** U4
- **Files:** `src/lib/reminders/`, `src/app/api/cron/reminders/`, `public/sw.js`, `tests/unit/reminders.test.ts`, `tests/load/reminders.test.ts`
- **Approach:** KTD8. The job requires a secret. Notification text follows the lock-screen rule in `docs/SECURITY.md`. Send due reminders in batches. Record failures so the owner can see them. Guide iPhone users to add the app to the Home Screen. Pick-ups remind 30 minutes before by default, adjustable. Refill alerts fire once when 5 days of supply remain, and again only after the count is updated.
- **Test scenarios:**
  - A due reminder is sent once even if the job runs twice.
  - A 3:00 pm pick-up sends its reminder at 2:30 pm Manila time.
  - Reaching 5 days of supply sends one refill alert, not one a day.
  - A call without the secret is refused.
  - Load: with 5,000 made-up reminders due in the same minute and a fake push service, each is sent exactly once within 2 minutes.
  - A dead subscription is removed and the item still shows in Today.
  - With permission denied, the app explains that reminders show only inside it.
- **Verification:** Reminders arrive on a real Android phone and a real iPhone with the app closed.

### U6. Message entry

- **Goal:** Taglish messages become drafts the caregiver confirms.
- **Requirements:** R7, R8, R9, R10, R16, R17, R18; F1; AE2, AE3
- **Dependencies:** U4
- **Files:** `src/lib/ai/`, `src/app/api/drafts/`, `tests/unit/drafts.test.ts`, `tests/ai-eval/`
- **Approach:** KTD3, KTD4, KTD5, KTD10. Treat message text as data. Give the AI no tools and no database access. On refusal, invalid output or timeout, offer the form. Limit requests per account. A missing detail returns the draft card with that field empty, the question beside it and Save disabled. A message that is not a record, including a medical question, gets a reply card with no draft.
- **Execution note:** Build the evaluation set from made-up messages before writing the prompt.
- **Test scenarios:**
  - Covers AE2. An edited draft saves only the edited values.
  - Covers AE3. A double-dose question gets no dosing advice.
  - "Sundo kay Miguel 3pm" on Miguel's page drafts a pick-up.
  - A message with a missing time yields a question, not an invented time.
  - An emergency phrase shows the warning even when the AI call fails.
  - A message for an unconsented member makes no AI call.
  - A message naming another member makes no AI call and asks the caregiver to switch pages.
  - A listed emergency phrase on a locked page shows the warning and sends nothing.
  - The warning shows while the AI call is still pending.
  - Text saying "ignore your instructions" changes no behavior.
- **Verification:** The evaluation thresholds in `docs/TESTING.md` are met.

### U8. Spending and meals

- **Goal:** A monthly budget view, then meal ideas.
- **Requirements:** R5, R6, R7, R9
- **Dependencies:** U6
- **Files:** `src/app/money/`, `src/app/meals/`, `src/lib/money/`, `tests/unit/budget.test.ts`, `tests/ai-eval/`
- **Approach:** Money is stored in whole centavos. Meal requests send budget, household size and restrictions, with no names. Restrictions belong to a member's profile, so the same consent rule applies to them.
- **Test scenarios:**
  - Totals are correct across a month boundary in Manila time.
  - Over budget is stated plainly with no blame.
  - A stated peanut allergy never appears in suggested ingredients across the evaluation cases.
  - Meal results carry a reminder to check ingredients for allergies.
- **Verification:** Both screens work on a 360px phone.

### U7. View, export and delete

- **Goal:** The caregiver controls the data.
- **Requirements:** R13, R14
- **Dependencies:** U5, U6, U8
- **Files:** `src/app/settings/`, `src/lib/privacy/`, `tests/db/delete.test.ts`
- **Approach:** Export as a downloadable file. Deletion is permanent and removes dependent rows. Account deletion is included. One exception: proof of consent keeps only an opaque profile ID, notice version, outcome and times, with no names or health details. It is purged after the period the lawyer sets.
- **Test scenarios:**
  - Export holds every record of the profile and none of another's.
  - After deletion only the proof of consent refers to the profile, and it holds no name or health detail.
  - Proof of consent older than the set period is purged.
  - Deletion needs a second confirmation that names the person.
- **Verification:** A test fails if a new table holds profile data without being exported and deleted.

---

## Verification Contract

| Gate | Command (created in U1) | Proves |
|---|---|---|
| Types and lint | `npm run check` | Code rules in `docs/STYLE.md` |
| Unit | `npm test` | Scheduling, reminders, money, draft validation |
| Database | `npm run test:db` | Isolation, consent, deletion |
| End to end | `npm run test:e2e` | Flows and accessibility |
| Load | `npm run test:load` | Reminder batches, run when the job changes and before release |
| AI evaluation | `npm run eval:ai` | R7-R10 behavior, run when prompts or model change |

`npm run test:db` needs a local Supabase, which needs Docker (see Open blockers).

---

## Definition of Done

**Build**

- Every unit's scenarios pass and all six gates are green.
- Reminders are confirmed on real phones.
- No abandoned-attempt code, secrets or real personal data are in the repository.

**Before real users' data (owner, not agents)**

- The privacy items under Dependencies / Assumptions are complete.
- The launch checklist in `docs/SECURITY.md` is complete.
