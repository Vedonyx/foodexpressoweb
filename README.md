# Food Expresso — Customer website

Food Expresso brings everyday Indian meals to homes and workplaces. The design pairs familiar thalis and tiffins with warm reds, clear typography and quick ordering.

Use Node 24 and npm 11. Run these commands from the repository root.

~~~sh
npm ci
npm run typecheck
npm test
npm run dev
~~~

Open http://localhost:3000/. Run npm run build to generate the static site in out/.

This standalone prototype uses local state. Orders, accounts and payments are simulated. There is no shared backend or production authentication. 

Set NEXT_PUBLIC_ADMIN_URL before building to point dashboard links to your admin site.
