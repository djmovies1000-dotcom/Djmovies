# DJ Movies deployment notes

## Local development

Use Node.js with the pinned pnpm version in `package.json`.

```bash
pnpm install
pnpm db:migrate
pnpm dev
```

The app runs on port 3000 by default. The project is configured for the managed Webdev server and database, and the committed Drizzle migration creates the catalog, customer, purchase, payment, download, and watch-history tables.

## GitHub workflow

The canonical project remote is managed by Manus. To connect or mirror the source to a user-owned GitHub repository, use the project's GitHub integration rather than copying credentials into the codebase. Keep `.env` files and provider secrets out of Git. The frontend only consumes browser-safe values; server secrets belong in protected configuration.

## Production services still required

GitHub is source control, not a secure host for large movie files, a payment processor, or an account database. Before commercial launch, configure:

- An M-Pesa-capable payment gateway for Kenya, with server-side credentials and callback/webhook verification.
- A secure object/video host that supports signed playback URLs and protected downloads.
- Provider callback endpoints that persist idempotent payment events before granting the movie entitlement.
- A production domain, monitoring, backups, privacy policy, terms, and customer support workflow.

The application schema and server router already separate payment records from movie entitlements. The UI's checkout copy deliberately does not grant access from a browser-only success message. Wire provider-specific credentials through protected server configuration and keep the fulfillment step webhook-driven.

## Admin access

The first newly registered account is automatically assigned `role = 'admin'` by the server. Every later account remains a regular customer unless an existing administrator promotes it through a protected server-side operation. The starter's authenticated user records use the `role` field and the server exposes an `adminProcedure` boundary. Do not expose role changes to the browser. The admin studio UI is structured for movie/category/customer/transaction management and should be connected to those protected procedures before launch.
