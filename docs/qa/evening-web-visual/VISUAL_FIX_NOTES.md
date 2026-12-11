# Evening WEB visual fix notes (71ba999f → this commit)

## Root causes
1. Catalog cover: `object-fit: cover` + `transform: scale(1.08)` cropped the sill (key / snowflake / vinyl).
2. Subtitle: dark pack ink sat on purple hero band; cream + soft depth on mid-purple (≥4.5:1 sampled).
3. Sound: `volume` / `volume-off` missing from WEB `ICONS` → empty green circle.
4. Invisible CTAs: theme isolation forced `#193c30` on all `.yr-button`, including `.yr-primary` (cream-on-green wiped by `-webkit-text-fill-color`).

## Gallery
See `gallery.html`. Focus checks: catalog-cover, hub, hub-sound-*, year-review-next, mystery, snowflake.
