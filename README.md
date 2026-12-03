# MyMumbai Fashion & Designs

## Local setup

1. Create a Neon project at https://console.neon.tech and copy its PostgreSQL connection string.
2. Copy `.env.example` to `.env.local` and set `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
3. Configure the Cloudinary variables to enable admin image uploads. Resend variables are optional and used for email notifications.
4. Run:
   ```bash
   npm install
   npx drizzle-kit push
   npm run migrate
   npm run admin:create
   npm run dev
   ```
5. Open http://localhost:3000.

Do not commit `.env.local`. Keep credentials private and use placeholders in `.env.example`. The admin dashboard and APIs require an authenticated Auth.js session. The `/login` page signs in against the existing `admins` table; passwords are verified with bcrypt and sessions expire after eight hours. There is no public admin registration. `npm run admin:create` creates only the initial admin record, stores a bcrypt hash, and never modifies an existing account or catalog data. Set a strong `ADMIN_PASSWORD` (at least 12 characters) in `.env.local` before running it. To rotate an existing account's password, set `ADMIN_EMAIL` and a new strong `ADMIN_PASSWORD`, then explicitly run `npm run admin:password`; this updates only that admin's hash. For first-time catalog initialization only, run `npm run seed` separately.

## Importing the catalog

After setting `DATABASE_URL` in `.env.local`, synchronize the Drizzle schema, apply the checked-in idempotent SQL migrations, then seed the existing categories:

```bash
npx drizzle-kit push
npm run migrate
npm run seed
npm run scrape
npm run import
```

`npm run migrate` applies all numbered SQL files in `drizzle/` in filename order. It is safe to rerun for the current idempotent migrations. The homepage editor stores draft and published section lists in `homepage_content`; publish applies the saved draft to the public homepage.

`npm run scrape -- kurtis-1` runs the scraper for only that source category path. Scraping can be resumed: completed local image files are skipped, progress is saved in `data/scraped.json`, and failures are recorded in `data/scrape-errors.log`.

## Vercel deployment

1. Import this repository in Vercel.
2. Add the required variables from `.env.example` in Project Settings -> Environment Variables.
3. Deploy.
