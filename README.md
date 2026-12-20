# Food Expresso — Customer website

Customer login, catalogue, addresses, orders, meal plans, offers and enquiries use the shared Supabase database. The profile tab includes account switching.

## Run locally

Use the Node/npm versions supported by the repository.

```sh
npm ci
# Copy .env.example to .env.local if it doesn't exist
npm run typecheck
npm run dev   # port 3000
npm test
npm run build
```

The shared project URL and browser-safe publishable key are listed in .env.example. Set the relevant FOOD_TEST_ACCOUNTS flag to true in your local environment to show customer and rider test-account shortcuts. Test credentials are provided separately in the parent workspace and should be kept private. The service-role key and management access token are server-only.

Orders use pay on delivery. Live GPS requires foreground location permission and an actual delivery position. Admin can configure the kitchen pickup address and rider delivery earnings in Settings.

The database schema and server functions are maintained in the foodexpressoadmin repository under supabase/.
