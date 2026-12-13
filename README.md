# Second-hand boutique demo (local name: SimioniYad2)

Static site (GitHub Pages) + "LumOU DB" schema `simioni_yad2`, bucket `simioni-yad2`.

- `index.html` / `app.js` / `styles.css`: the shop (English). Built-in catalog in `data.js` until the DB tables exist.
- `admin.html` / `admin.js`: Google login (LumOriUriya only). Items with several photos, each one optionally run through `bgremove.js`.
- `bgremove.js`: background replacement in the browser, ormbg int8 (Apache-2.0, 44 MB) on WASM, the one tested path. The item pixels are never edited.
- `tools/admintest.py`: full admin flow (upload, clean, save) against a fake session and a fake Supabase.
- `supabase/setup.sql`: run once, then add `simioni_yad2` to Exposed schemas.
- `content/` (local only, not for the repo): source screenshots and the WhatsApp chat text.
- Tests: `python -I -m http.server 8781`, then `python -I tools/sitetest.py` (Supabase blocked) and `tools/bgtest.py`.
