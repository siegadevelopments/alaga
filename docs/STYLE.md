# Code style

## TypeScript

- Strict mode. No `any`; use `unknown` and validate.
- Validate every input at the server boundary with a Zod schema. One schema per record, shared by form, draft and database write.
- Named exports, except where Next.js requires a default.
- Files in `kebab-case`, components in `PascalCase`, database names in `snake_case`.
- Prefer small plain functions over classes and layers of abstraction.

## Structure

- `src/app/`: screens and routes. Keep logic out of them.
- `src/lib/<area>/`: business logic, testable without the browser.
- `src/components/`: shared UI.
- All AI calls live in `src/lib/ai/`. All consent checks go through `src/lib/consent/`.
- Server-only modules must be marked so they cannot be bundled into the browser.

## Data

- Every schema change is a new migration. Never edit an applied one.
- Store times in UTC and show them in `Asia/Manila`.
- Store money as integer centavos.

## AI code

- Use the official `@anthropic-ai/sdk`. No raw HTTP.
- Model ID and effort come from one configuration file (KTD3).
- Use structured outputs, and validate the result again before use.
- Check `stop_reason` before reading content. Treat `refusal` and schema failures as "use the form".
- Include server-side refusal fallbacks. Check the current SDK documentation for their exact shape.
- Keep prompts in files, with a version.

## Habits

- User-facing text lives in one messages file, so Filipino can be added later.
- Comments explain why, not what.
- Handle errors where you can act on them. Never swallow one silently.
- Add a dependency only when writing it yourself would be clearly worse.
- Commit messages: `feat:`, `fix:`, `test:`, `docs:`, `chore:`.
