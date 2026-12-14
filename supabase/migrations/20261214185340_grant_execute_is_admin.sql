/*
# Grant execute permission on is_admin

1. Security changes
- The `is_admin()` helper function is called by the row level security policies of
  `profiles`, `bookings`, `payments`, `services` and others. It was created with
  EXECUTE revoked from every role, which made every policy that calls it fail with
  "permission denied for function is_admin", so clients (even signed-in customers
  reading their own rows) received permission-denied errors instead of data.
- Grant EXECUTE on `is_admin()` to `anon` and `authenticated`. The function is safe
  to expose: it is SECURITY DEFINER, reads only `profiles.role` for the current
  session user, and returns a boolean. It does not leak any other data.

2. Notes
- This fixes customer login: after signing in, loading the customer's own profile
  and bookings now succeeds, so the client portal opens directly.
*/

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
