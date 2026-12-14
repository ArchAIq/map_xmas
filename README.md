# Map Gift

Personal map posters, designed in the browser and printed by verified local print shops.

- **Studio** (`apps/studio`) — Cartis-derived design editor: 73+ styles (35 Cartis artistic + 5 raster + 33 Map Gift packs: 3D city, vintage/historical OHM, GTA-inspired, LEGO, pinup, rave, comic, 8-bit, ukiyo-e, fantasy, bauhaus, art deco, watercolor, wood, metro, celestial, riso, thermal), full typography (30 fonts, per-element), free element positioning, poster masks (circle/heart/arch/split), canvas effect filters, 300 DPI PNG/PDF/SVG export.
- **Shop** (`apps/shop`) — Next.js 15 App Router + Drizzle SQLite + Stripe Checkout (mock mode without keys), live fulfillment quotes, webhook state machine.
- **Render worker** (`apps/render-worker`) — Playwright headless Chromium re-renders paid designs through the same `composePosterCanvas` pipeline; posts 300 DPI PDF/PNG + MD5 back to the shop.
- **Print providers** (`packages/print-providers`) — unified router + Cloudprinter Core v1.0 / Prodigi v5 / Gelato v4 adapters + keyless sandbox mock.
- **Map core** (`packages/map-core`) — design-state schema, font catalog, filter pipeline, style registry shared by studio + worker.

## Run (dev, keyless)

```bash
pnpm install
pnpm dev            # studio :5173 · shop :3000 · worker (separate terminal)
pnpm --filter @mapgift/render-worker dev
```

1. Open http://localhost:3000 → "Design your map" (embeds the studio).
2. Pick a style pack, drag elements, click **Order This Print**, fill the checkout form.
3. Mock checkout marks paid → render job → worker renders → mock provider fulfills.
4. Simulate provider events: `POST /api/webhooks/print?provider=mock` with `{type:"shipped", externalId:"mock_<orderId>", reference:"<orderId>", tracking:"..."}`.

## Production wiring (env)

| Var | Purpose |
|---|---|
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | real Stripe Checkout + webhook |
| `CLOUDPRINTER_API_KEY` / `CLOUDPRINTER_WEBHOOK_KEY` | Cloudprinter Core + CloudSignal |
| `PRODIGI_API_KEY` (`sandbox_` prefix = sandbox host) / `PRODIGI_CALLBACK_SECRET` | Prodigi v5 |
| `GELATO_API_KEY` / `GELATO_WEBHOOK_SECRET` / `GELATO_TEST_MODE=true` | Gelato v4 draft orders |
| `PUBLIC_BASE_URL` | webhook/callback + asset URLs |
| `RENDER_CALLBACK_TOKEN` | worker↔shop auth |
| `MAPGIFT_DATA_DIR` | SQLite + storage dir |

`variant.providerRefs` maps each internal SKU to `cloudprinter`/`prodigi`/`gelato` catalog ids — sync from each provider's catalog API at deploy time.

## Data & licensing

- Map data: OpenStreetMap (ODbL) + OpenHistoricalMap + AWS Terrain/Terrarium DEM. Prints are ODbL **Produced Works** — the only obligation is the visible `© OpenStreetMap contributors` credit, which the renderer bakes into every poster.
- Styles/palettes are original; vintage style adapted from viking2917/bookmap (MIT); paper texture + compass are generated (no third-party assets).
- Fonts: SIL OFL / Apache 2.0 via Google Fonts — vendor woff2 into `packages/map-core/fonts` before launch.
