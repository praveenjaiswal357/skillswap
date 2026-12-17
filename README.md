# SkillSwap

SkillSwap is a peer-to-peer student skill exchange demo. Students can offer and discover skills, request sessions, and exchange teaching time using credits rather than money.

## Features

- Marketplace with skill search, category filters, sorting, mentor profiles, and reviews.
- Student wallets with a 10-credit welcome balance and transaction history.
- Booking requests, mentor acceptance or rejection, student confirmation, cancellation/refunds, and session completion rewards.
- Student and mentor session views, status filters, and post-session ratings/reviews.
- Student roll number display and selectable demo members.
- Browser `localStorage` persistence for member, wallet, booking, review, and marketplace preferences.

## Technology

- React 19, TypeScript, and Vite 6.
- Tailwind CSS 4 through the Vite plugin, with the existing CSS design system.
- Lucide icons.
- Browser localStorage; no server or environment variables are required for local use.

Use Node.js 20 or newer and npm.

## Installation

Use Node.js 20 or newer and npm.

```sh
npm ci
```

If you are installing dependencies without a strict lockfile sync, `npm install` also works.

## Local development

```sh
npm run dev
```

Vite prints the local URL, usually `http://localhost:5173`.

## Testing and build

```sh
npm test
npm run typecheck
npm run build
npm run preview
```

`npm test` runs the Node test suite (`src/services/storage.test.ts`, `src/services/wallet.test.ts`, `src/services/bookings.test.ts`, `src/utils/marketplace.test.ts`). `npm run typecheck` runs strict TypeScript checking, `npm run build` compiles TypeScript and builds the production bundle into `dist/`, and `npm run preview` serves `dist/` locally.

## Deployment (Vercel & GitHub CI)

The repository includes `vercel.json` with the Vite preset, `npm run build` build command, `dist` output directory, and a single-page application rewrite (`/(.*) -> /index.html`). `.github/workflows/ci.yml` runs `npm ci`, `npm test`, `npm run typecheck`, and `npm run build` on pushes and pull requests. To deploy:

1. Push this project to a GitHub repository.
2. Import that repository in Vercel and choose the Vite preset (the checked-in configuration provides the build and output settings).
3. Deploy. Vercel will build `npm run build` and publish `dist`; subsequent pushes to the configured production branch deploy production, and pull requests get preview deployments.

There are no required Vercel environment variables or API keys in this frontend project. Do not add secrets to Vite client variables; any `VITE_*` values are included in browser assets.

## Known limitations

- This is a local demo with selectable sample members. All data is stored in the current browser profile and is not shared between users or devices.
- localStorage is not an authentication, authorization, or concurrency boundary. A backend is required before using this for real students or relying on cross-device availability, booking locks, or wallet integrity.
- Mentor skill creation and support/help resources are not implemented.
