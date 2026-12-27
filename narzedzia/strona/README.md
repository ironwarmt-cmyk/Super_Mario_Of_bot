# Strona jembezpiecznie.com – źródła

Od 27.12.2026 źródła strony są tutaj. Pliki binarne (media/, video/, audio/, og/) są tylko na produkcji (Cloudflare, Worker muddy-dew-6bf1).

- `src/index.html`: jeden szablon dla 16 stron. Teksty po polsku.
- `src/pages.json`: tytuły i opisy polskich podstron. `en-meta.json`: angielskie adresy, tytuły i opisy.
- `d-site.js`: słownik polski → angielski. Nowy tekst w szablonie = nowy wpis tutaj.
- `buduj.mjs <folder site>`: tworzy 8 stron polskich, 8 angielskich (`/en/...`), sitemap, 404 i `/en/library.json`.
- `braki.mjs src/index.html`: lista tekstów ze skryptów, których słownik nie zna.
- `worker.js`, `wrangler.jsonc`: wdrożenie (`npx wrangler deploy` w folderze, w którym leży też `site/`).

Ceny w tabelach mają `data-pln`. Kwoty w euro i funtach: `public/i18n/i18n.js` (PRICES) i `lib/ceny.js`.
