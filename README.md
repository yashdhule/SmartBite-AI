# SmartBite AI

A campus canteen EDI demonstrator: React + Vinext/Vite frontend, Cloudflare Worker API, D1 (SQLite), Drizzle schema/migrations, Lucide and Recharts. Hosted privately via ChatGPT Sites. Food photo assets are original generated imagery.

## Run locally
Requires Node.js 22.13+, npm and Wrangler. Install with `npm ci`. Copy `.env.example` to a local environment config and choose a long random administrator code. Build with `npm run build`. Apply `drizzle/0000_young_the_stranger.sql` to the local D1 binding using the starter's Wrangler D1 command:
`npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_young_the_stranger.sql`
Then start `npm run dev` or `npm start`. The hosted deployment uses Sites-managed ChatGPT authentication. Portable dev preview can use its local mock identity; do not enable mock authorization in production.

## Architecture
- Student profiles and data are isolated by signed-in identity (server-injected ChatGPT user ID).
- Admin access is server-side, time-limited and requires `ADMIN_ACCESS_CODE` configured as a secret in Sites. Change that secret and redeploy to rotate access. Each admin endpoint checks the grant against the current secret.
- The database contains profiles, menu, orders, order items, reviews, inventory, support tickets and expiring admin grants. Cart state is browser-local; orders, stock, profile and support data are persistent. Portions decrement atomically with order creation.
- Surplus is a discounted menu item; reservations are order items marked surplus, tracked with available portions and a dated deadline in Indian time.
- Payment options are clearly marked simulations, except cash at pickup (recorded choice, not recorded collection). No actual payment/refund service.
- AI assistant is a transparent rule-based natural language matching engine, not an LLM. Demand forecast uses mean recorded daily demand or labeled sample values when no orders exist.
- Ingredient inventory is manually maintained; menu portions decrease with orders. Admin updates appear on polling.
- Initial menu and inventory are sample data; new user orders are actual application records.

## Demonstration
Sign in to the private Site; browse the menu, add to bag, apply CAMPUS10 and place a demo pickup order. From the footer open Admin portal, enter the provided secret, accept the order and advance status. Return to My orders to track it. Try rescue items, budget recommendations, favourites, and support request management.
