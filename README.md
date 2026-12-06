# ajis-learning-solutions-website
Official website for AJIS Learning Solutions — an educational consultancy providing personalised tuition, professional training, learning solutions and educational support. Built with a responsive design, preserving AJIS’s existing brand colours and identity, with a content management system for managing blog posts, testimonials and enquiries.

## Run locally

```bash
npm install
npm start
```

Copy `.env.example` to `.env` and configure the Supabase project URL, publishable key, server-only service role key, and two separate random secrets. Never commit `.env`; keep the service role key out of frontend files and browser-visible configuration.

Apply the SQL migration in `supabase/migrations/` to the Supabase project before starting the application. It creates application tables and row-level security policies only. Configure the editorial and private-document buckets separately by following `supabase/STORAGE_SETUP.md`; do not place enquiries or private documents in the public media bucket.

Open `http://localhost:3000` and visit `/admin` for the administrator area. The first administrator is created with the one-time setup token and a password of at least 12 characters. Configure all environment variables in the production host before deployment.

Tuition registrations are stored with an idempotency key before the email notification is attempted. Email uses the Resend API; configure `RESEND_API_KEY` and `AJIS_NOTIFICATION_FROM_EMAIL` in the server environment and verify the sender domain with Resend. After a successful save, the site opens a pre-filled WhatsApp click-to-chat handoff to AJIS. The applicant must review the message and tap Send; no WhatsApp API credentials or template approval are required. See `supabase/WHATSAPP_HANDOFF.md` for the manual-send and long-message behavior.

## Vercel preparation

Vercel detects the exported Express app in `server.js`; it serves files in `public/` through its static CDN. The project targets Node.js 22 or 24. Configure the required environment variables in Vercel's Production environment, and apply the Supabase migration before serving production traffic. Do not reuse production service-role credentials for Preview deployments; use an isolated Supabase project for previews.

The current administrator UI supports editorial image/video uploads only. Private student-document storage is configured separately as a private bucket, but no private-document upload or download API/UI is implemented. Do not store confidential documents in the editorial media bucket.

The public website contains exactly nine main pages:

- Home
- Tuition
- Training
- Consultation
- Insights / Blog
- Our Services
- About AJIS
- About the Founder
- Testimonials

## Project layout

- `public/` — website HTML, browser JavaScript, styles and images.
- `server.js` — Express application and local start entry point; Vercel detects its exported app.
- `src/` — server configuration, Supabase clients, persistent stores and API validation.
- `supabase/migrations/` — versioned application database schema and RLS.
- `supabase/STORAGE_SETUP.md` — dashboard steps for Storage buckets and access checks.
- `test/` — route, validation, persistent-store and migration-security tests.
- `scripts/` — static GitHub Pages preview builder.
- `preview/` — retained static preview snapshot; the Pages workflow generates its deploy artifact from `public/`.
- `.github/workflows/` — GitHub Pages preview deployment workflow.

Local secrets, uploads and local JSON data are excluded from Git. Production application data is accessed through Supabase APIs, not local JSON files.
