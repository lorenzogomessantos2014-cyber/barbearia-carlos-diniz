# Project memory

## Product intent & audience

- Agenda/scheduling platform for a service business (barbershop, inferred from legal copy): client portal with bookings, admin dashboard with revenue, weekly appointments, clients, and services.
- Admin panel accessed via a separate gate at `/admin` accepting any email plus a specific shared password (value must not be stored in memory).
- Audience: end clients booking appointments; a single owner/admin managing operations.
- Legal pages added for user request "to avoid any kind of problem": `/termos` (terms of use: registration, bookings, cancellations, payments, acceptable use) and `/privacidade` (privacy policy: data collected — name, phone, email, booking history — usage, protection, LGPD rights). Cookie consent banner on first visit with "Aceitar cookies" / "Só os essenciais" options and a link to the privacy policy; choice persisted so banner doesn't reappear.

## Brand personality & voice

- Portuguese (pt-BR) UI copy; friendly, plain, reassuring tone ("Senha incorreta", "Esse e-mail já tem uma conta").
- Cookie banner uses casual, friendly phrasing.
- Error/success messaging should be explicit and user-facing rather than generic failures; when a flow fails, user wants a clear explanation of the cause and a direct fix confirmation.

## Visual design & UX direction

- Vite + React, JSX, Tailwind CSS, lucide-react icons; modules imported via `@/` alias (see `.bolt/prompt` for global instructions).
- Admin gate is a dedicated styled screen with its own form styling, visually distinct from client login.
- Forms should render each field exactly once (a duplicated password field broke client signup before): name, phone, email, password, confirm password.
- Client portal homepage doubles as the client dashboard: metrics, history, and bookings visible immediately after login — no intermediate "enter portal" step or repeated credential prompts.
- Cookie banner is a small corner element, not a full-screen modal; legal pages linked from footer.

## Decisions, constraints & rationale

- Admin auth: any email accepted at the gate with a single shared password; the password lives in client-side code — user is aware this is weak and may want a stronger mechanism later.
- A real admin account with role `admin` exists in the database; server verifies role for the dashboard.
- Client signup: duplicate-email check returns a friendly message; after account creation, auto-login is attempted, with fallback redirect to login plus a clear message.
- Fixed auth loop (post-signup/login asked for portal entry and credentials again): root cause was a database permission error — "permission denied for function is_admin" — blocking profile fetch; fixed by granting the permission. Post-login/signup now lands directly in the client panel.
- Logout from admin truly ends the session.
- Previously fixed internal breakages: missing `ReferenceBoard` in routing; missing `getNextBooking`; stray `}` in stylesheet. Build passes clean.
- Keep authentication requirements and references to secure storage; never write the shared password or tokens into memory.
- Cookie consent preference is stored locally; no real tracking infrastructure behind it yet.

## Open questions & assumptions

- Whether the admin password should eventually move to proper env/server-side auth with a stronger secret.
- Legal texts are a well-written standard template, not lawyer-reviewed; user may want legal review.
- Cookie consent only stores the choice — whether it should gate actual analytics/tracking scripts later is unresolved.
- Database-level permissions (RLS/function grants) can silently break the auth flow — check if similar permission errors reappear.
- Exact branding (name, colors, full service catalog) still not specified; barbershop identity inferred from legal copy.
- Assume a single admin; multi-admin roles unconfirmed.