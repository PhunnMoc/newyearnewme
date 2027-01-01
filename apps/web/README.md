This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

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

## Deploy on Cloudflare Pages (Free, Unlimited Bandwidth, Commercial Allowed)

`apps/web` is configured for Next.js Static Export (`output: "export"`) with Cloudflare Pages Functions under `functions/__/` to proxy Firebase Auth (`/__/auth/*` and `/__/firebase/init.json`) on the same origin.

1. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select this repository.
2. Configure the build settings:
   - **Root directory:** `apps/web`
   - **Build command:** `npm run build`
   - **Build output directory:** `out`
3. Add environment variables in Cloudflare Pages (**Settings → Variables and Secrets**):
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
   - `NEXT_PUBLIC_GOOGLE_CLIENT_ID` *(optional — for Google Calendar sync)*
4. Add your Cloudflare Pages domain (e.g. `*.pages.dev` or custom domain) to **Firebase Console → Authentication → Settings → Authorized domains**.
