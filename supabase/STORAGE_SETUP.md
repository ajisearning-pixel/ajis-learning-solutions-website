# Supabase Storage setup

Configure Storage in the Supabase Dashboard. The application migration intentionally does not read or modify Supabase-managed `storage.buckets` or `storage.objects`.

## Create or verify buckets

In **Storage → Buckets**, create these buckets or verify that existing buckets have the specified settings:

| Bucket ID | Visibility | File limit | Allowed MIME types |
|---|---|---:|---|
| `ajis-media` | Public | 25 MB | `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/avif`, `video/mp4`, `video/webm`, `video/quicktime` |
| `ajis-private-documents` | Private | 25 MB | `application/pdf`, `image/jpeg`, `image/png`, `image/webp` |

Do not change or delete existing objects when verifying bucket settings. Public visibility means editorial objects in `ajis-media` can be downloaded by anyone who has their URL.

## Review Storage policies

Open **Storage → Policies** and review policies applying to these bucket IDs. Do not run `ALTER TABLE`, `CREATE POLICY`, or `DROP POLICY` against `storage.objects` from the application migration or SQL Editor role that received the ownership error.

- **`ajis-media`:** The backend uploads with its server-only service-role client. Do not add `anon` or `authenticated` policies that permit insert, update, or delete. A public bucket already allows public downloads; a client `SELECT` policy is not needed for those downloads.
- **`ajis-private-documents`:** Keep the bucket private and do not add `anon` or `authenticated` policies for select, insert, update, or delete. With no granting client policy, access remains denied by default. Never make this bucket public.
- Check for broad pre-existing policies that apply to every bucket. Restrict them to their intended bucket IDs so they do not grant client access to `ajis-private-documents` or client writes to `ajis-media`. Do not remove policies for unrelated buckets.

The backend currently has no private-document upload, download, or metadata API. Until that feature is implemented and tested, keep the private bucket unused by the website. Any future document endpoint must authenticate an administrator and use server-side authorization before accessing this bucket.
