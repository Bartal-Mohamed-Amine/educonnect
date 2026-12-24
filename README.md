<img src="docs/logo.svg" width="72" alt="">

# EduConnect

**Study without going broke.** Scholarships, free courses and software, student discounts and a student community, for every country. A website and a mobile app from the same code, in English, French, Arabic, Spanish and Portuguese.

![The website home page](docs/site.png)

![The phone app: home, free software, deals](docs/ecrans.png)

## What it does

- **My matches**: a few questions, then the funding sorted into yes, to check and no, each with the reason. No account. Answers stay on the phone.
- **Applications**: documents to gather, notes, deadline, status. Reminders 14 days before, 3 days before and on the day.
- **Study abroad**: 18 country guides compared side by side: money to prove for the visa, fees, work rights, staying after graduation, and the scholarships to get there.
- **Catalogue**: funding, courses, certifications and free software for the student's country and worldwide. Every page has an official link and the date it was last reviewed.
- **Deals**, and French university restaurants nearby.
- **Forum and private messages**: student status verified by university email, reporting, blocking, moderation.
- **Offline**: the catalogue and applications already opened stay readable.
- **Personal data**: export and account deletion from inside the app.

## What is covered

| Where | What the student gets |
| --- | --- |
| France, Morocco | Detailed 2026-27 rules, with amounts when they can be calculated |
| Germany, Switzerland, Spain, Italy, Netherlands, Belgium, UK, Ireland, Sweden, USA, Canada, Australia, New Zealand, Japan, South Korea, Türkiye | Who can get each state aid (nationality, residence, age, level). Amounts calculated for Italy and the Netherlands |
| About 20 other countries | A link to the national student aid organisation. No calculated amount |
| Every other country | General help from the university |
| Everyone | 16 international scholarships, filtered by nationality, age, level and experience |

The app says which of these applies, and never shows an amount it cannot justify.

## Run it

You need Node 22 and Docker (or PostgreSQL 14+).

```bash
npm install
docker compose up -d

cp apps/api/.env.example apps/api/.env
# Set JWT_SECRET in apps/api/.env to the output of:
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"

npm run db:migrate
npm run db:demo      # catalogue + demo accounts
npm run api          # http://localhost:3001
npm run mobile       # in a second terminal
```

The website is the same app in a browser: press `w`. From 900 px wide it switches to the desktop layout in `apps/mobile/src/ui/site`.

Scan the QR code with Expo Go (phone and computer on the same Wi-Fi), or press `w` for the browser.

Demo accounts: `lina@demo.test` (France), `yanis@demo.test` (Morocco), `amara@demo.test` (Nigeria), `admin@demo.test`. Password: `demo-educonnect`. Without `SMTP_URL`, emails are printed in the API terminal.

For every university restaurant in France, run `npm run import:crous -w @educonnect/api` once (Cnous open data). Without it, four approximate Paris addresses serve as examples.

## Layout

```
packages/core    Funding rules, countries, translations, validation. Pure TypeScript.
apps/api         Express 5, PostgreSQL, Drizzle.
apps/mobile      Expo 58, expo-router, TanStack Query.
```

Matching lives in `core` so that it runs on the phone: the API has no route that accepts an income.

```bash
npm run typecheck
createdb educonnect_test   # once, or: docker compose exec db createdb -U educonnect educonnect_test
npm test
```

## Add a country

1. **Link only**: add its organisation to `NATIONAL_AID` in `packages/core/src/world.ts`.
2. **Guide and state aid**: add the country to `DESTINATIONS` and `STATE_AID` in `packages/core/src/destinations.ts`.
3. **Rules with amounts**: copy `packages/core/src/morocco.ts`, write the rules from official sources, and register the file in `PACKS` in `eligibility.ts`. Extra questions go in `apps/mobile/src/app/simulateur.tsx`.
4. Add its pages to `apps/api/src/db/catalog-data.ts`, with `countries: ['XX']`.

## Translations

French is the source text and the key. English is in `packages/core/src/en.ts`, the others in `ar.ts`, `es.ts` and `pt.ts`, with catalogue pages in `apps/api/src/db/catalog-*.ts`. A test fails when a sentence is missing in any language. `LIST_MISSING=1 npm test -w @educonnect/core` lists them. Arabic is laid out right to left.

The translations were written by an AI: have a native speaker read Arabic, Spanish and Portuguese before launch.

## Keep the facts right

| What | Where | When |
| --- | --- | --- |
| Scholarships and national organisations | `packages/core/src/world.ts` | when each call opens |
| Country guides: visa money, fees, work limits | `packages/core/src/destinations.ts` | January and July |
| Morocco | `packages/core/src/morocco.ts` | July |
| French grant ceilings and amounts | `packages/core/src/bourse.ts` | spring |
| Other French rules | `packages/core/src/france.ts` | September, and 1 April for health cover |
| Pages, texts and dates | `apps/api/src/db/catalog-data.ts`, or the app's Catalogue screen | all year |

**Before going live:**

- Run `npm run check:links -w @educonnect/api`. The links have not been checked automatically yet.
- Compare the French grant ceilings with the table on Légifrance. They come from a third-party site quoting the order of 26 March 2026.
- Reread the conditions of each scholarship on its official site.

The Catalogue screen flags pages not reviewed for 90 days.

## Deploy

1. **API**: the `Dockerfile` suits Render, Railway or Fly. Variables: `DATABASE_URL`, `JWT_SECRET`, `SMTP_URL`, `MAIL_FROM`, `CORS_ORIGINS`, `TRUST_PROXY=1`. Migrations run at startup. Then run `node dist/db/seed.js`, and `node dist/jobs/import-crous.js` weekly. Use a single instance: rate limits are kept in memory.
2. **First administrator**: `update users set role = 'admin' where email = '...';`
3. **Website**: `EXPO_PUBLIC_API_URL=https://your-api npm run build:web`, then publish `apps/mobile/dist` on Vercel, Netlify or Cloudflare Pages (their settings are included). Add the site's address to `CORS_ORIGINS`.
4. **App**: put the API address in `apps/mobile/eas.json`, then run `npx eas-cli init` and `npx eas-cli build --profile preview --platform android` in `apps/mobile`. You get an APK. Push notifications also need a Firebase project for Android.

## Security

Passwords use Argon2id. Access tokens last 15 minutes; session tokens are renewed on each use and revoked if replayed. Email codes allow five attempts. Limits per account and per network. Parameterised SQL. Private messages are not end-to-end encrypted.

## Independence

EduConnect is not a public service and has no link with **ÉduConnect**, the French Ministry of Education's account.

University domains: [Hipo university-domains-list](https://github.com/Hipo/university-domains-list) (MIT). MIT licence.
