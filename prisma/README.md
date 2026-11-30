# Prisma setup

Run these commands from the project root:

```sh
npx prisma db push
npx prisma generate
npx prisma studio
```

Studio opens at http://localhost:5555. To run it without opening a browser:

```sh
npx prisma studio --browser none
```

The CLI loads the same environment files as Next.js, including `.env.local` and
`.env`. Set `DATABASE_URL` to the PostgreSQL connection string. Optionally set
`DIRECT_URL` for CLI schema operations and Studio; the application client uses
`DATABASE_URL`. Do not put credentials in the schema or commit environment files.

The schema was introspected from the existing database and contains all 40
current tables, including certificates, lesson completion, subscriptions, and
the retained homework tables. It preserves database column names, foreign keys,
timestamps, defaults, and indexes. The `partialIndexes` preview feature preserves
the existing conditional unique index on student copyright codes. Existing
PostgreSQL check constraints remain enforced by the database, although Prisma
does not represent them in the schema. When creating a separate empty database,
the original check constraints need to be applied through the SQL setup scripts.

Prisma 7.10.1 is pinned for the CLI, Client, and PostgreSQL adapter. Client output
is generated under `generated/prisma` and is ignored by Git. `postinstall` runs
generation; it can also be run explicitly using `npm run db:generate`.
`npm run build` also regenerates the client through `prebuild`, so deploying a
new schema without reinstalling dependencies cannot leave stale model types.

Import the server-side singleton to write Prisma queries:

```ts
import { prisma } from "@/lib/prisma";

const courses = await prisma.course.findMany({
  where: { isPublished: true },
});
```

The current application queries in `lib/db.ts` still use Neon SQL. They operate
on the same database and are compatible with this Prisma setup; this change
does not rewrite the application's data layer. Keep the Prisma schema updated
when adding database columns in those SQL helpers. After intentional database
changes outside Prisma, run `npm run db:pull` and `npm run db:generate`.

Useful scripts:

- `npm run db:validate`: validate the schema.
- `npm run db:diff`: show the SQL needed to bring the configured database in sync, without applying it.
- `npm run db:push`: sync schema changes without migrations.
- `npm run db:generate`: regenerate Prisma Client.
- `npm run db:studio`: open Studio.
- `npm run db:check`: run a read-only Prisma Client connection check.

`db push` and `generate` are separate commands in Prisma 7. The existing database
was already in sync when this setup was verified; no data-loss flags were used.
For schema changes requiring tracked deployment history, establish a migration
baseline before using `prisma migrate`. Do not reset an existing database to
create that baseline.

## Academy updates and server deployment

The schema includes `SiteContent`, `AccountToken`, `MailOutbox`, `BlogPost`, and
the email verification columns on `User`. Image alt text, FAQs, the Google
verification token, teacher bios/social links, course intro videos, graduates,
and page SEO are properties of the JSON document in `SiteContent.data`. Adding
these properties does not require separate database columns.

From the project directory on the server, after uploading the updated source
and installing the locked dependencies with `npm ci`, run:

```sh
npm run db:validate
npm run db:diff
npm run db:push
npm run db:generate
npm run db:check
npm run build
```

An empty migration from `db:diff` means the database schema is already in sync.
These commands use `DIRECT_URL` when present, otherwise `DATABASE_URL`, as
configured in `prisma.config.ts`. Restart the existing application service after
the build; use its actual process manager/service name.

`db push` updates database structure. It does not upload source files, publish
assets, build/restart Next.js, or copy CMS rows between databases. If local and
server environments use different databases, content must be transferred
separately. This update does not run seed scripts or overwrite existing CMS
content. The application merges newly introduced CMS defaults on read.
