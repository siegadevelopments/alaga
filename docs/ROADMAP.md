# Roadmap and daily log

Updated every working day. Newest day first in the log. This repository is public, so keep secrets and real personal details out of this file.

## Plan for Sat, 2 Jan 2027

### 1. Sign in with Google
- [ ] Owner: create the OAuth client in Google Cloud Console (steps in `README.md`)
- [ ] Owner: put the client ID and secret in `.env`
- [ ] Turn the provider on and test a new account, a returning one, and an email that already has a password

### 2. Add real data
Before any real family details go in:
- [ ] Decide where it will be hosted (hosted Supabase and app server)
- [ ] Lawyer review of the consent notice, guardian declaration and privacy setup
- [ ] Decide: notice covers spending, food allergies and Google sign-in
- [ ] Decide: when the proof-of-consent retention period starts
- [ ] Decide: what happens to old records when someone declines at 18
- [ ] Set up backups and try a restore

Real data is entered through the app only. It never goes into code, tests or screenshots.

### 3. Cybersecurity
- [ ] CAPTCHA or per-visitor rate limit on sign-in
- [ ] Same password rules and email confirmation on the hosted project
- [ ] Fix the remaining code review items (done on `fix/review-items` except #34; waiting for CI to run the database and browser tests)
- [ ] #34: generate database types (needs the local database)
- [ ] Decide the review items only the owner can: #4 notice wording, #5 retention start, #16 notice when reminders pause at 18, #25 records after declining
- [ ] Run a security review of both pull requests
- [ ] Dependency and secret scanning on GitHub, and tests on every pull request (workflows written; not yet run)
- [x] Owner: turn on secret scanning with push protection in GitHub settings
- [ ] Owner: require the checks on `main` (after the first CI run)
- [ ] Two-step sign-in, required for any admin
- [ ] Plan for a data breach: who is told, and by when

### 4. Messaging and notifications
- [ ] Test phone notifications on a real Android phone and an iPhone
- [ ] Schedule the reminder job on the host
- [ ] Choose an email provider for codes
- [ ] Decide on other channels (SMS, Messenger, Viber): cost, consent and data terms

No health details or names in any notification.

### 5. Super admin dashboard
- [ ] Decide what an admin may see. Suggested: counts, system health and support actions, never health records
- [ ] Decide who is an admin and how that is granted
- [ ] Add it to the requirements, then build with an access log

### 6. New ideas
Nothing here is decided. Pick one to explore.
- A share view so a sibling can help with a parent's reminders
- A one-page summary to show the doctor at a check-up
- Scan a prescription or receipt to fill in a draft that the caregiver confirms
- Filipino and Taglish throughout the app
- Reminders that still show without internet

## Log

### Sat, 2 Jan 2027
**Done** (on `fix/review-items`, not committed yet)
- Fixed review items #12-15, #17, #20-24, #27-33, #35 and #36
- Added CI tests, secret scanning, dependency checks, code scanning and Dependabot
- Type check, lint, 82 unit tests and the build pass

**Not checked yet**
- Database, browser and load tests: Docker is not installed on the development machine
- The new GitHub workflows have never run

**Note**
- Pull requests #1 and #2 were merged on 1 January

### Fri, 1 Jan 2027
**Done**
- First release built: pull request #1
- New design, 3D family circle, guided setup, username or email sign-in: pull request #2
- Google sign-in built, switched off until credentials are added

**Not checked yet**
- AI quality against the real model
- Notifications on real phones
- 3D speed and battery use on a budget phone

**Open**
- The app has no final name.
