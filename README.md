# Unwrapped

A parody "year in review" recap that starts out wholesome and slowly gets
creepy. The year shown follows the visitor's date: the current year, or the
previous one during January.

> You made **5 new friends** this year.
> You tried **4 new restaurants** in March.
> ...
> You looked over your shoulder **37 times**. *Good instincts.*
> You were watched when you thought you were alone. **Once every night.**

## How it works

- **Five tiers:** wholesome → oddly specific → unsettling → creepy → a finale
  that uses the visitor's real local time and device type. The colors go from
  light teal to navy, the font switches to a typewriter face, and the
  background blobs open their eyes and follow your cursor.
- **Random every time:** each visit gets a random seed, and every number,
  month, dish and the choice of slides come from it. About 16 slides are drawn
  from larger pools, so no two visits are the same.
- **Shareable:** the seed is in the URL (`?seed=abc123`), so a copied link
  replays the same recap. **Unwrap again** rolls a new one.
- **Nothing leaves the browser.** No tracking and no backend. The "creepy"
  personal details (time, weekday, device, time on page, time away from the
  tab) are read locally and never sent anywhere. The only outside request is
  Google Fonts.

Controls: tap the right side for next, the left side for back, and press and
hold to pause. On a keyboard, use ← / → and Space.

## Run locally

No build step, no dependencies:

```bash
python3 -m http.server 8000 --directory public
# open http://localhost:8000
```

## Deploy with Podium

The site lives in `public/`, so Podium serves only that folder and never the
repo's `.git`. Add this entry to Podium's `SITES` array:

```json
{"repo":"https://github.com/<you>/creepy-wrapped.git","port":8082,"build":"","output":"public"}
```

Then publish the port (for example `-p 8082:8082`).

## Editing content

All slides are in `public/app.js` under **Content**. Each tier has a pool of
functions that take a seeded random helper `r` (`r.int`, `r.float`, `r.pick`,
`r.clock`) and return a slide. Add an entry to a pool and it joins the
rotation. The `*_FEATURED` entries always appear.
