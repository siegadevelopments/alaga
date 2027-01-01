# Security and privacy

Health details are sensitive personal information under the Data Privacy Act of 2012 (RA 10173). This file is engineering guidance, not legal advice.

## Data we keep

| Data | Why | Removed |
|---|---|---|
| Caregiver email | Login | Account deletion |
| Username and password (stored only as a hash by the login service) | Login | Account deletion |
| Google account email and name, if that sign-in is used | Login | Account deletion |
| Member nickname, relation, birth year | Reminders, adult or child | Profile deletion |
| Medicines, supply counts, check-ups, taken or done marks, spending | The product | Profile deletion |
| Pick-ups and errands (title, time, short place name) | Reminders | Profile deletion |
| Food restrictions (per member) | Meals | Profile deletion |
| Household size, budget | Meals and totals | Account deletion |
| Proof of consent (opaque profile ID, notice version, outcome, times) | Show consent was given | After a period the lawyer sets |
| Push subscription | Reminders | When turned off, signed out or dead |
| Reminder log (record IDs and times) | Send each reminder once | Account deletion |
| Daily count of AI requests | Limit use and cost | Account deletion |

Data is otherwise kept until the caregiver deletes it. Do not collect anything else (no full birthdate, home address, ID numbers or photos). Message text is not stored.

## Access

- Row-level security on every table, keyed to the signed-in caregiver.
- The service-role key is server-only, and used only by the reminder job, the consent page and deletion. Each such use must filter by owner itself, because it bypasses row-level security.
- Check ownership on the server for every ID received from a browser.
- Sign-in is by username or email with a password, by emailed code, or with Google. One-time codes expire and are rate-limited.
- A new password account proves its email with a code before the password is set, which replaces any password someone else set on that address (`tests/db/signin.test.ts`).
- A failed password sign-in gives one message for every cause. Only the server can turn a username into an email address.
- Before launch: add a CAPTCHA or per-visitor rate limit. The login service sees the app server's address, so its limits are shared by everyone. Sessions use secure, HTTP-only cookies.

## Consent

- The database rejects health records without active consent (KTD6). Caregivers cannot write adult consent, with one exception: a guardian may declare that their adult child cannot decide for themselves (R19). It is refused after the adult child's own no, and consent from their childhood ends at 18.
- A link does not prove who agreed. Do not describe it as verification. It is accepted for a small pilot with people the owner knows, subject to legal advice.
- Links: random token of at least 128 bits, stored only as a hash, single use, 7 days.
- The consent page is not indexed and sends no referrer.
- A family member can withdraw by contacting the owner. The notice says how. The owner runs the withdrawal script (U3), which deletes that member's health records and blocks new ones.

## AI

- Check consent and screen for other members' names before the call (KTD5).
- Send only the message and the date, or for meals the budget, household size and restrictions. Do not add names or account details.
- The AI gets no tools and no database access. Its output is untrusted until validated and confirmed.
- Claude Opus 5.6 requires 30-day data retention by the provider. The privacy notice must say that data is processed outside the Philippines and retained.
- Limit requests per account and set a monthly spending limit with the provider.

## Logs and notifications

- Log event types and IDs only. Never message text, medicine names or member names.
- Lock-screen text is generic: "Alaga: you have a reminder." No names, medicines or conditions.

## App

- HTTPS only. Set Content-Security-Policy and other standard security headers.
- Secrets live in environment variables. `.env*` is ignored; `.env.example` has names only.
- The reminder job requires a secret.
- Run a dependency audit before each release.
- No advertising or tracking scripts.

## If something goes wrong

1. Stop the leak: revoke keys or turn off the affected feature.
2. Record what happened, when, and whose data.
3. Tell the data protection officer immediately. A notifiable breach must reach the NPC and affected people within 72 hours of knowledge.

## Launch checklist (owner)

- [ ] Lawyer reviewed the notice and consent link, including consent for children
- [ ] Data protection officer named
- [ ] Email provider for login codes chosen and its terms accepted
- [ ] Retention periods set and stated in the notice
- [ ] Privacy impact assessment done
- [ ] NPC registration checked
- [ ] AI and hosting providers' data terms accepted
- [ ] Backups on, and a restore tried once
- [ ] Deletion and export tried on a test account
- [ ] Breach contact and steps written down
