# Alaga (working name)

A family health assistant for Filipino caregivers: medicines, check-ups, pick-ups, health spending and meal ideas, with reminders. Installable on a phone from the browser.

Rules for changing it are in `AGENTS.md`. The plan is in `docs/plans/`.

## Run it on your computer

Needs Node 24 or newer and Docker.

```sh
npm install
npx supabase start          # local database and a test mailbox at http://127.0.0.1:54324
cp .env.example .env.local  # fill in the values `npx supabase status` prints
npm run dev
```

Login codes arrive in the test mailbox. Message entry and meal ideas need `ANTHROPIC_API_KEY`. Reminders need VAPID keys (`npx web-push generate-vapid-keys`).

## Checks

`npm run check`, `npm test`, `npm run test:db`, `npm run test:e2e`, `npm run test:load`. `npm run eval:ai` calls the paid AI service.

## Owner tasks

- Before real users: complete the launch checklist in `docs/SECURITY.md`.
- Hosted database: apply the migrations, then run `supabase/schedule-reminders.sql` once.
- Withdraw a family member's consent: `node --env-file=<env file> scripts/withdraw-consent.ts <profile-id>`. The profile ID is in their exported file.
