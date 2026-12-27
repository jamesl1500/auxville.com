# Auxville

*Everybody gets the aux.*

A social network with MySpace's spirit: neighbors build a crib, paint it their way, and share music,
photos and words. Built with Next.js and Supabase.

## Words we use

| Auxville | Means |
| --- | --- |
| Neighbor | Member |
| Crib | Profile, at `/crib/<username>` |
| Paint Shop | Theme editor |
| Clique | Group, at `/clique/<slug>` |
| Block | City or HBCU page, at `/block/<slug>`. Neighbors who add it "rep" it, up to three |

## Run it

You need Node 22 and Docker.

```bash
npm install
npx supabase start            # local Supabase, with the migrations applied
cp .env.example .env.local    # then paste in PUBLISHABLE_KEY from the output above
npm run dev
```

## Check it

```bash
npm run lint
npm test                      # themes and redirect safety
npm run test:db               # row level security, against the local stack
```

## Where things live

- `supabase/migrations`: tables, security rules and storage buckets. The database enforces who can
  do what. The app's own checks are only there for friendlier messages.
- `src/lib/places.ts`: reads for Cliques and blocks. The list of blocks is seeded by a migration, so
  adding one means adding a migration.
- `src/lib/theme.ts`: Paint Shop presets, and `parseTheme`, which every saved theme passes through
  before it reaches CSS.
- `src/lib/upload.ts`: browser uploads. Photos are redrawn first, which removes GPS metadata.
- `src/components/player.tsx`: the player that follows neighbors from page to page.

## Go live

1. Apply the migrations to the hosted project: `npx supabase link`, then `npx supabase db push`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` on the host. Set
   `NEXT_PUBLIC_SITE_URL` to the site's address, such as `https://auxville.com`.
3. In Supabase under Authentication, set the same address as the Site URL and add
   `https://auxville.com/**` to the redirect URLs.
4. Connect an email provider (custom SMTP) in Supabase. Its built-in email is for testing only.
