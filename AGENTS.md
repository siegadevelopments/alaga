# Alaga: instructions for coding agents

Alaga (working name) is a family health assistant for Filipino caregivers. One caregiver tracks medicines, check-ups, health spending and meals for their family.

## Read before working

| File | Read when |
|---|---|
| `docs/plans/2027-01-01-2018-feat-family-health-assistant-plan.md` | Always. It holds the requirements (R), decisions (KTD) and work units (U). |
| `docs/SECURITY.md` | Touching data, login, consent, AI calls, logs or notifications |
| `docs/DESIGN.md` | Touching any screen or user-facing text |
| `docs/STYLE.md` | Writing code |
| `docs/TESTING.md` | Writing or running tests |
| `docs/ROADMAP.md` | Starting or ending a day: check the plan, then record what was done |

## Never

1. Save an AI draft without the caregiver's confirmation (R8).
2. Write a health record, or send a member's details to the AI, without active consent (R11, R12, KTD5).
3. Add a table without row-level security and an isolation test.
4. Put health details, names or message text in logs, URLs, analytics or notifications.
5. Give medical advice in app text or prompts (R9).
6. Use real personal data in code, tests, fixtures or screenshots.
7. Commit secrets.
8. Weaken, skip or delete a failing test to make a check pass.

## Ask the owner first

- Adding a dependency that receives user data
- Changing a requirement, the consent notice or data retention
- Changing the AI model
- Running a migration or deletion against a shared or production database

## How to work

- Build one unit (U1-U8) at a time, in dependency order.
- Commands are created in U1: `npm run check`, `npm test`, `npm run test:db`, `npm run test:e2e`, `npm run test:load`, `npm run eval:ai`.
- A unit is done when its scenarios pass and you have run the checks. Report what failed or was skipped.
- `eval:ai` calls a paid API. Say so before running it.
