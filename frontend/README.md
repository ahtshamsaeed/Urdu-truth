This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Supabase setup

Authentication and the first database table use Supabase. Create a Supabase
project, then copy `.env.example` to `.env.local` and fill in the project URL
and publishable key from the Supabase project API settings. Never put a
secret/service-role key in a `NEXT_PUBLIC_` variable or browser code.

Apply both SQL files in `supabase/migrations/` in timestamp order in the
Supabase SQL Editor. The migrations create the user profile table and
automatically create a profile when an Auth user signs up. They also create
the `checks` table used by fact-check history, with Row Level Security limiting
each user to their own checks.

In Supabase Authentication URL settings, add
`http://localhost:3000/auth/callback` as a redirect URL (and add the deployed
site's callback URL when deploying). Email signup uses this callback for
confirmation. The current signup and login screens use email only.

Signup confirmation and password-reset links display a 15-minute validity note
and a separate 60-second resend cooldown. For Supabase to enforce the same
link lifetime, open **Authentication → Providers → Email** in the dashboard
and set **Email OTP Expiration** to `900` seconds. Supabase Auth enforces actual
link expiry. Also check the email templates and redirect URL settings.

Fact-check requests are saved to the `checks` table. Set the server-only
`MODEL_API_URL` environment variable to enable model analysis. The endpoint
sends `POST` JSON with `input_text` and, when an image is submitted,
`image_data_url` (a base64 data URL). The model service must support this image
field to analyze images. It expects JSON containing `verdict` (`real`, `fake`,
or `uncertain`) and `confidence` (a number from 0 to 100). Text, an image, or
both may be submitted. Images are sent to the configured model service but are
not stored in Supabase. Without `MODEL_API_URL`, it saves and returns an
explicitly marked uncertain mock result; no real image or text analysis occurs.

To enable Google sign-in, create a **Web application** OAuth client in Google
Cloud Console. Add
`https://<your-project-ref>.supabase.co/auth/v1/callback` as an authorized
redirect URI in that client. Enable the Google provider in Supabase
Authentication, paste in the Google client ID and client secret, and allow
`http://localhost:3000/auth/callback` under Supabase's redirect URL settings.
Add the deployed site's callback URL there as well.

The login page's “Remember me” checkbox controls whether the auth cookies last
only for the browser session or persist across browser restarts.

The workspace is protected by Supabase sessions. This first integration
connects email login, email signup and confirmation, Google OAuth, and the user
profile shell. Fact-check records, evidence, settings, and other
screen-specific database tables are added in later screen-by-screen steps.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
