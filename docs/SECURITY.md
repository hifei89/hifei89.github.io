# Security Notes

This project is a static Vue site. It has no self-hosted server and no browser-accessible GitHub write token.

## Public and protected data

- Public resume text lives in `content/resume.json` and is safe to ship in the static build.
- `public.site_settings` is intentionally readable with the Supabase publishable key. Anonymous writes are not granted.
- Email, phone and salary values live only in `resume_private.sensitive_content` in the local/hosted Supabase database.
- `resume_private` is not in the exposed API schema list. The only read bridge is `public.get_sensitive_content()`, a `security definer` SQL function with a fixed empty `search_path`; execute permission is granted only to `service_role`.
- The public `public-sensitive` Edge Function uses Supabase's server-side runtime credentials, reads the settings and protected payload, and returns only values allowed by `show / mask / hide`.
- The function rejects `Origin` headers outside the project allowlist. Supabase's hosted/local gateway may still attach a wildcard `Access-Control-Allow-Origin` header and answer preflight requests itself; CORS is therefore **not** treated as an authorization boundary. The confidentiality boundary is the protected table plus server-side filtering: anonymous callers only ever receive values that the owner has configured to show or mask.

Never put real contact details or salary values in Git, `.env.example`, migrations, seeds, tests, logs, screenshots or build output.

## Entering real protected values

Use the Supabase dashboard (SQL editor or table editor) or an equivalent owner-only server-side operation after deployment. Do not commit the filled statement. For example, replace the placeholders locally:

```sql
insert into resume_private.sensitive_content (id, payload)
values (
  1,
  jsonb_build_object(
    'schemaVersion', 1,
    'contacts', jsonb_build_object(
      'email', 'YOUR_EMAIL',
      'phone', 'YOUR_PHONE'
    ),
    'compensation', jsonb_build_object(
      'inspur-hcm-2023', 'YOUR_SALARY'
    )
  )
)
on conflict (id) do update set payload = excluded.payload;
```

The Edge Function expects this payload shape: `schemaVersion` must be `1`, `contacts.email` and `contacts.phone` must be non-empty strings, and `compensation` is an optional object of experience IDs to salary display strings. Invalid or missing data fails closed: no sensitive value is returned.

## Public browser configuration

- `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are public build configuration. Vite embeds them in the browser bundle.
- Never configure `VITE_*` variables with a Supabase secret key, GitHub PAT or any other credential.
- Supabase secret/service-role keys belong only in the server-side Edge Function runtime. The static frontend never needs them.

## Local verification

Requires Docker and the pinned Supabase CLI in `package.json`:

```text
pnpm exec supabase start
pnpm exec supabase db reset
pnpm test:supabase:settings
pnpm test:supabase:sensitive
```

Both scripts refuse non-local URLs unless `SUPABASE_ALLOW_REMOTE_TEST=true` is explicitly set. The sensitive-data test uses only fixture values and restores the previous local payload in a `finally` block.

The remote Supabase project and its server-side secrets are configured by the owner outside this repository; they are not required to run local tests.
