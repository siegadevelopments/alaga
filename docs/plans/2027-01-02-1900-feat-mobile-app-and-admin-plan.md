---
title: Mobile App and Admin Dashboard - Plan
type: feat
date: 2027-01-02
topic: mobile-app-and-admin
builds_on: docs/plans/2027-01-01-2018-feat-family-health-assistant-plan.md
status: draft, waiting for the owner's answers under Open decisions
execution: code
---

# Mobile App and Admin Dashboard - Plan

## Goal Capsule

- **Objective:** Caregivers use Alaga as a native app on Android and iPhone. The web holds only the admin dashboard and the consent page.
- **Means:** A React Native (Expo) app, the existing Next.js server with an API, and the existing Supabase database.
- **What does not change:** Requirements R1-R19, the consent rules, row-level security and "nothing is saved until the caregiver confirms".
- **Stop conditions:** Stop and ask if a step would weaken consent, confirmation or data isolation, or would show an admin anyone's health details.
- **Finishing:** One pull request per unit. The owner reviews and merges each one.

---

## Product Contract

### Changes to the first plan

| First plan | Now |
|---|---|
| KTD1: one web app, installed on the home screen | The caregiver's app is native (MKTD1). The server stays Next.js |
| KTD8: web push | Native push (MKTD6). Web push stays until the web screens are retired |
| "Native store apps" deferred | In scope |
| "Mobile-first, used in a phone browser" | Replaced by this plan |
| Only the caregiver has an account | Still true for families. The owner also has an admin account |

All other requirements and decisions in the first plan still apply.

### Key decisions

- **Native app for Android and iPhone, released together** (owner, 2027-01-02).
- **Only the admin dashboard is web** (owner, 2027-01-02). **One exception: the consent page.** A parent must be able to agree from a link without installing anything (R11, KTD7).
- **The dashboard shows counts, not people** (owner approved the suggestion, 2027-01-02).
- **The web app keeps running until the native app can do everything it does.** Testing continues in the meantime.

### New requirements

**Mobile app**

- M1. Everything a caregiver can do on the web today, they can do in the app: account, family, consent links, Today, medicines, check-ups, errands, message entry, money, meals, export and deletion.
- M2. Reminders arrive with the app closed, on Android and iPhone, without a home screen step.
- M3. Before the first message or meal request is sent to the AI, the app asks for explicit permission and names the AI provider. Without it, the forms still work.
- M4. The caregiver can delete their account inside the app.

**Admin dashboard**

- M5. The owner sees totals: accounts, active caregivers in the last 7 and 30 days, and consent links by outcome.
- M6. The owner sees reminders sent and failed per day, and is told when the reminder job has stopped.
- M7. The owner sees AI requests and estimated cost per day.
- M8. The owner can disable and re-enable an account by typing its exact email. There is no list of people to browse.
- M9. The dashboard never shows family names, medicines, check-ups, errands, spending, food restrictions or message text.
- M10. Every admin sign-in and action is recorded.

### Out of scope for the first release

- Offline editing. The app shows its offline state, as the web does.
- Google sign-in in the app. Apple requires a second, privacy-friendly sign-in option beside it. Email and password or a code are enough to start.
- The 3D family circle. A simple, flat version takes its place.
- Tablets, widgets, subscriptions, shared access for siblings and Filipino-language screens.

---

## Open decisions (owner)

| # | Decision | Recommendation | Needed before |
|---|---|---|---|
| D1 | **Push delivery.** Expo's push service would receive each phone's push token and the fixed text "Alaga: you have a reminder." Sending straight to Google and Apple avoids Expo, but takes more work | Expo's service to start. The text holds no names or health details, and it can be replaced later | M-U5 |
| D2 | **Business registration.** Google requires an organization account for health apps, and that needs a D-U-N-S number. Apple is likely to expect a registered business too | Start now: registering may take weeks | M-U9 |
| D3 | **Admin access in the privacy notice.** The notice should say that the operator can see account totals and disable accounts | Add to the lawyer's review | M-U8 on real data |
| D4 | **Name.** The app's store ID (for example `com.company.alaga`) cannot change after the first release | Settle the name before the first store upload | M-U9 |
| D5 | **AI permission wording (M3)** | Claude drafts it, the lawyer reviews it | Real users |

---

## Planning Contract

### Key technical decisions

- MKTD1. **Expo (React Native) with TypeScript.** One codebase for both phones, in the language the project already uses. Use the latest stable Expo SDK at the start of M-U1, and pin it.
- MKTD2. **One repository.** The server stays where it is, so deployment does not change. The app goes in `mobile/`. Code that both use goes in `shared/`: schedules, dates, money, validation, emergency phrases, setup steps and on-screen text.
- MKTD3. **The app talks only to our API** (`/api/v1/...`), not to the database directly. The checks that exist today (ownership, consent, screening for other members' names, limits) stay in one place. Row-level security still guards the data behind it: the API acts as the signed-in caregiver and does not use the service role except where it does today.
- MKTD4. **Sign-in gives the app a Supabase session, sent as a bearer token.** It is kept in the phone's secure storage (Keychain or Keystore), never in plain storage. The API accepts only the token, not cookies, so other websites cannot call it on a caregiver's behalf. Username sign-in stays on the server, with one message for every failure.
- MKTD5. **Emergency phrases are checked on the phone**, before consent, network or AI, exactly as today (KTD10).
- MKTD6. **Push from the existing reminder job.** The job gains a second kind of subscription beside web push. Each reminder is still claimed once in `reminder_log`, so a second run of the job sends nothing again. When a caregiver turns on reminders in the app, their web push subscriptions are removed, so they are not reminded twice. A dead token is removed. Delivery receipts are checked, because a push can be accepted and then fail.
- MKTD7. **The admin dashboard is part of the Next.js server, under `/admin`.**
  - Admins are listed in a table that only the service role can read or change. There is no screen for adding one.
  - Sign-in needs a second factor (an authenticator app).
  - Figures come from database functions that return counts only. The dashboard has no way to read a health table.
  - A disabled account cannot sign in, its open sessions are refused and its reminders stop.
- MKTD8. **AI cost is counted without content.** Store tokens used per account per day beside today's request count. Never the message or the reply.
- MKTD9. **App updates go through the stores.** No over-the-air code updates in the first release: one less service, and every release is reviewed.

### Design

```mermaid
flowchart TB
  A[Caregiver app: Android and iPhone] -->|bearer token| API[Next.js API]
  F[Parent's phone browser] -->|consent link| W[Consent page]
  O[Owner's browser] -->|password and second factor| D[Admin dashboard]
  API --> DB[(Supabase, Singapore)]
  W --> DB
  D -->|counts only| DB
  API -->|drafts and meals| AI[Claude API]
  J[Scheduled job] --> API
  API -->|fixed text| P[Push service] --> A
```

### Output structure

```text
src/app/api/v1/     API for the app
src/app/admin/      dashboard
src/app/consent/    consent page (unchanged)
shared/             logic and text used by server and app
mobile/             Expo app
tests/api/          API tests
mobile/tests/       app tests
```

### What carries over

| Reused as is | Moved to `shared/` | Rebuilt |
|---|---|---|
| Database, security rules, consent functions | Schedules, dates, money, validation | Every caregiver screen |
| AI prompts, screening and limits | Emergency phrases, setup steps | Push registration |
| Reminder claiming and retries | On-screen text, colors | Session handling in the app |
| Consent page, export, deletion | | |

---

## Implementation Units

Build in order. Each ends with a working, tested state. The web app keeps working throughout.

### M-U1. Shared code and an empty app

- **Goal:** The app opens on both phones, and server and app use the same logic.
- **Requirements:** R15
- **Depends on:** nothing
- **Files:** `shared/`, `mobile/`, `package.json`, `tsconfig.json`, `.github/workflows/`, `docs/`
- **Approach:** Move the shared logic without changing behavior. Create the app with the colors and type sizes in `docs/DESIGN.md` and the four tabs. Update `AGENTS.md`, `docs/DESIGN.md`, `docs/SECURITY.md` and `docs/TESTING.md` for the new structure. Add the app to CI and Dependabot.
- **Test scenarios:**
  - Every existing test passes after the move, with no test changed except for import paths.
  - The app starts on an Android emulator and an iPhone simulator.
  - Text grows with the phone's text size setting and nothing is cut off at 360px width.

### M-U2. API and sign-in

- **Goal:** A caregiver signs in on the app and sees their family.
- **Requirements:** M1, M4, R1, R13, R14
- **Depends on:** M-U1
- **Files:** `src/app/api/v1/`, `src/lib/`, `mobile/app/(auth)/`, `tests/api/`
- **Approach:** Move each server action's logic into a function that both the web action and the API call, so there is one set of rules. Cover account creation, both kinds of sign-in, the first-use notice, settings, export, profile deletion and account deletion.
- **Execution note:** Write the isolation tests for the API first.
- **Test scenarios:**
  - For every route: no token, an expired token and another caregiver's ID are all refused.
  - A cookie without a token is refused.
  - A wrong username and a wrong password give the same answer.
  - Signing out removes the session from secure storage and this phone's push token.
  - Deleting the account in the app leaves only the proof of consent.
  - A test fails if an API route exists without an isolation test.

### M-U3. Family, consent and Today

- **Goal:** The daily view works on the phone.
- **Requirements:** M1, R1, R4, R11, R12, R19
- **Depends on:** M-U2
- **Files:** `mobile/app/family/`, `mobile/app/today/`, `src/app/api/v1/`
- **Approach:** Ask for consent once, in one card. Use the phone's share sheet for the consent link. Show one box per person on Today, the caregiver first. Guardian confirmation works as it does now.
- **Test scenarios:**
  - Before consent, the member's page shows one request and no health forms.
  - After the parent agrees in a browser, the forms appear when the caregiver returns to the app.
  - Marking an item and undoing it gives the same result as on the web.
  - A parent's refusal cannot be overridden from the app.

### M-U4. Medicines, check-ups and errands

- **Goal:** Every record can be added and changed with forms.
- **Requirements:** R2, R3, R17, R18
- **Depends on:** M-U3
- **Files:** `mobile/app/family/[id]/`, `mobile/components/`
- **Approach:** Use the phone's own date and time pickers. Show one time field with "Add another time", instead of four empty ones. Keep count, stop and delete controls behind each medicine's own page.
- **Test scenarios:**
  - A twice-daily medicine shows two entries today in Manila time, even when the phone is set to another time zone.
  - A failed save keeps what was typed.
  - The form refuses what the server refuses, with the same words.

### M-U5. Reminders

- **Goal:** Reminders arrive with the app closed.
- **Requirements:** M2, R2, R3, R17, R18
- **Depends on:** M-U4, D1
- **Files:** `supabase/migrations/`, `src/lib/reminders/`, `mobile/lib/push.ts`, `tests/load/`
- **Approach:** MKTD6. Explain why before the phone asks for permission. Tapping a reminder opens Today.
- **Test scenarios:**
  - A due reminder is sent once to each phone, even if the job runs twice.
  - The notification holds only the fixed text. A test fails if anything else is sent.
  - A dead token is removed, and the item still shows on Today.
  - With permission refused, Today still works and says how to turn reminders on.
  - Load: 5,000 reminders due in one minute are each sent once within 2 minutes.
- **Verification:** Tested on a real Android phone and a real iPhone, closed and locked.

### M-U6. Message entry

- **Goal:** Taglish messages become drafts the caregiver confirms.
- **Requirements:** M3, R7, R8, R9, R10, R16
- **Depends on:** M-U4
- **Files:** `mobile/app/family/[id]/`, `src/app/api/v1/drafts/`
- **Approach:** Same server path and limits as today. Ask permission once (M3), and let the caregiver withdraw it in Settings. The server refuses AI calls without it, so the rule does not depend on the app.
- **Test scenarios:**
  - Without AI permission or the member's consent, nothing is sent to the AI.
  - An emergency phrase shows the warning with the phone offline.
  - Closing the app on an unconfirmed draft saves nothing.
  - The text typed is not in logs, crash reports or the phone's storage.

### M-U7. Money and meals

- **Goal:** The app does everything the web does.
- **Requirements:** M1, R5, R6
- **Depends on:** M-U6
- **Files:** `mobile/app/money/`, `mobile/app/meals/`
- **Test scenarios:**
  - Totals match the web across a month boundary in Manila time.
  - Meal requests carry no names.
  - A checklist of every web feature is ticked against the app.

### M-U8. Admin dashboard

- **Goal:** The owner can see that the service is healthy without seeing anyone's records.
- **Requirements:** M5-M10
- **Depends on:** M-U1. It can be built alongside M-U3 to M-U7
- **Files:** `src/app/admin/`, `supabase/migrations/`, `tests/db/admin.test.ts`
- **Approach:** MKTD7, MKTD8. Three parts: totals, reminder and AI charts, and "disable an account". The first admin is added with an owner-run script.
- **Execution note:** Write the access tests first.
- **Test scenarios:**
  - A caregiver, a signed-out visitor and an admin without the second factor are all refused, on every page and function.
  - The admin functions return only counts and dates. A test fails if one returns a name, title or note.
  - Disabling an account blocks sign-in, refuses its open sessions and stops its reminders. Re-enabling restores them with no data lost.
  - Disabling needs a second confirmation and writes an audit entry.
  - An unknown email gives a plain "not found".
  - A warning shows when the reminder job has not run for 5 minutes.

### M-U9. Store release and retiring the web screens

- **Goal:** Families install the app from the stores.
- **Requirements:** M1, M2
- **Depends on:** M-U7, M-U8, D2, D4 and the launch checklist in `docs/SECURITY.md`
- **Files:** `mobile/app.json`, `mobile/store/`, `src/app/`
- **Approach:** Test with a small group first, through Google's closed testing and Apple's TestFlight. Complete both stores' privacy forms and Google's health apps declaration from the table in `docs/SECURITY.md`. Give reviewers a demo account with made-up data. Once testers have moved, remove the caregiver web screens, web push and the 3D circle. Keep the consent page and the dashboard.
- **Test scenarios:**
  - Old web addresses lead to a page with the store links.
  - Consent links sent before the change still work.
  - Each store form matches what the app collects.

---

## Security and privacy

- **New recipients of data:** the push service (token and fixed text), Google and Apple (push delivery, downloads). Add them to the notice and the lawyer's review.
- **Not added:** analytics, advertising or crash reporting services.
- **On the phone:** only the session is stored, in secure storage. Health records are held in memory and not written to disk. The app switcher preview is hidden on screens with health details.
- **Secrets:** signing keys and store credentials are never in Git. The app contains no secret: only the API address.
- **Old versions stay installed.** The API can tell an outdated app to update, and never drops a check because an old app does not send a field.

## Costs

| Item | Cost |
|---|---|
| Apple Developer Program | $99 a year |
| Google Play | $25 once |
| Expo app builds | Free tier to start. Local builds are possible on the owner's Mac |
| Expo push | Free |
| Hosting | Unchanged |

Check prices again before paying.

## Risks

- **Store review may reject or delay the app.** Health apps get closer attention. Test early through TestFlight and closed testing, and keep medical claims out of the listing.
- **Business registration may take longest.** D2 can hold up the release, but not the building.
- **Two versions to maintain** until M-U9. Add no new features to the web screens meanwhile.
- **Phones may delay notifications**, above all Android phones with strict battery saving. Today stays the backup, and the app says it is not the only safeguard.
- **The problem is still unproven.** No caregiver has been interviewed. Keep testing the web version with made-up data and talk to caregivers while the app is built, so the app is built around what they use.

## Verification

| Gate | Command | Proves |
|---|---|---|
| Existing gates | `npm run check`, `npm test`, `npm run test:db`, `npm run test:e2e`, `npm run test:load` | Nothing already working broke |
| API | `npm run test:api` (created in M-U2) | Isolation and consent on every route |
| App | `npm test` in `mobile/` (created in M-U1) | Screens and session handling |
| App, end to end | A scripted run on an emulator (tool chosen in M-U1) | Sign-in, consent, add a medicine, mark it taken |
| AI evaluation | `npm run eval:ai` (paid: ask first) | Only if the prompts or the model change |

## Definition of done

- Every unit's scenarios pass and all gates are green.
- Reminders confirmed on a real Android phone and a real iPhone.
- The owner has ticked the launch checklist in `docs/SECURITY.md`.
- No web screen for caregivers remains, apart from the consent page.

## Sources

- [Google Play: app types that need an organization account](https://support.google.com/googleplay/android-developer/answer/10788890?hl=en)
- [Google Play: choosing an account type, and D-U-N-S](https://support.google.com/googleplay/android-developer/answer/13634885?hl=en)
- [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/): account deletion, sign-in options, and permission before sharing data with third-party AI. The rule on who may submit health apps was not confirmed: check it under "highly regulated fields".
- [Expo: security of the push service](https://expo.dev/security)
- [Expo: sending push notifications](https://docs.expo.dev/push-notifications/sending-notifications/)
