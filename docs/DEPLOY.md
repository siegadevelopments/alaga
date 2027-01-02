# Deploy: Vercel and Supabase (Singapore)

**This sets up a private test with made-up data.** Do not enter real family details until the launch checklist in `SECURITY.md` is complete.

Enter secrets only in Vercel, Supabase or an ignored `.env` file. Never in Git, chat or screenshots.

## 1. Supabase project

1. Create a project in **Southeast Asia (Singapore)**. The region cannot be changed later. Use Pro before real data: it has daily backups and does not pause.
2. Apply the database:

   ```sh
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase db push --remote
   ```

   Without `--remote`, only a local database is updated.

   Do not run `supabase config push`: `supabase/config.jsonc` holds local addresses and limits.

## 2. Sign-in settings (Supabase dashboard, Authentication)

Match the local settings:

| Setting | Value |
|---|---|
| Site URL | the app's address, `https://...` |
| Redirect URL | the same address followed by `/auth/callback` |
| Confirm email | on |
| Minimum password length | 10 |
| Password requirements | letters and digits |
| Email code length | 6 |
| Email code expiry | 3600 seconds |
| "Magic link" and "Confirm signup" templates | subject `Your Alaga code`, body from `supabase/templates/code.html` |

**Email:** set up your own SMTP provider. Supabase's built-in sender is only for trying things out: it sends very few emails, and only to your project's team members.

With Resend: verify a domain you own (a `vercel.app` address will not work), create an API key limited to sending, then in Supabase turn on custom SMTP with host `smtp.resend.com`, port `465`, username `resend`, the API key as the password, and a sender address on that domain. Resend stores email addresses and logs in the United States, so include it in the lawyer's review.

## 3. Vercel project

1. Import the GitHub repository. Framework: Next.js. Node.js version: 24.x.
2. `vercel.json` runs the app in Singapore (`sin1`).
3. Add these environment variables to **Production only**, so that preview builds of pull requests cannot reach the database.

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon or publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | service role or secret key. Mark as Sensitive |
| `APP_URL` | the app's address, no trailing slash |
| `CRON_SECRET` | output of `openssl rand -hex 32`. Sensitive |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | from `npx web-push generate-vapid-keys`. Private key Sensitive |
| `VAPID_SUBJECT` | `mailto:` followed by a contact address |
| `ANTHROPIC_API_KEY` | Sensitive. Set a monthly spending limit with the provider first |
| `PRIVACY_CONTACT` | shown on the consent page |

Leave `CONSENT_RETENTION_DAYS` empty until the lawyer sets it, and `GOOGLE_LOGIN` empty until Google sign-in is set up (`README.md`, using the redirect address Supabase shows).

Deploy. `NEXT_PUBLIC_` values are fixed at build time, so redeploy after changing any variable.

## 4. Reminder job

In the Supabase SQL editor, run `supabase/schedule-reminders.sql` once, after replacing `<APP_URL>` and `<CRON_SECRET>` with the values set in Vercel. Do not save the edited copy in Git.

After a few minutes, check that it is answered with status 200:

```sql
select status_code, created from net._http_response order by created desc limit 5;
```

A 401 means the two secrets differ, or a Vercel protection setting is blocking the request.

## 5. Check the test deployment

Anyone who finds the address can create an account. After creating your test accounts, turn off **Allow new users to sign up** in Supabase.

- [ ] Sign up with an emailed code, sign out, sign in with the password
- [ ] Add a parent and open the consent link on a second phone
- [ ] Add a medicine by form and by message
- [ ] Reminder arrives on an Android phone and an iPhone with the app closed
- [ ] Lock screen shows no health details
- [ ] Export, then delete the test account

## Rolling back

Use **Instant Rollback** in Vercel for the app. It does not undo database migrations.
