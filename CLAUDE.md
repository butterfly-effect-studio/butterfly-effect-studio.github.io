# Butterfly Effect (repo: pea-booth): notes for Claude

Two people work on this repo, each with their own Claude. Read README.md for what the project is.

## Teamwork routine
- At the start of a session, run `git pull` before changing anything.
- When a change works, commit it with a clear message and `git push`, unless the person asks you not to.
- If a pull creates merge conflicts, resolve them by keeping both people's intent, and explain what you kept.
- Don't rewrite or reformat code you weren't asked to touch. It causes conflicts for the other person.

## Project
- Plain static site: `index.html`, `styles.css`, `app.js`. No build step and no dependencies. Keep it that way unless asked.
- Run with `node server.js`, which serves http://localhost:3200. The camera only works on localhost or https.
- Flow: shop (home) → pick a card → make a card (extras, optional booth for two) → write hidden message → booth for two (optional) → keepsake (flip, soak, print files, QR; card goes into the bag) → bag / checkout (demo). See HANDOFF.md for the full current state.
- Print files are 1800×1200 px (6×4 in @ 300 dpi): `front` (faint painting guide), `back` (regular ink, QR when the booth is on) and `message-acid-layer` (message only, black, printed with acidic ink). The corner registration crosses on back and acid must stay in the same place.

## Design rules
- Cyanotype / anthotype / watercolour look: prussian blues on cream paper, uneven brushed edges, pea-flower violet, and acid pink (`--bloom`) only for the revealed message and the acid tone.
- Colours live as CSS variables at the top of `styles.css`; reuse them rather than adding new hex values.
- Fonts: titles in Cormorant Garamond italic and Pinyon Script; all small text in Courier Prime with the `#typeink` and `#typeink-thin` ink filters; Caveat for the postcard handwriting.
- Keep copy minimal and small. Use real scanned or photographed assets, not code-drawn ornaments. Never show classmates' faces. Only use real quotes.
- The chemistry should stay accurate: butterfly pea anthocyanins are blue at neutral pH and shift to purple and then pink in acid.

## Testing
- Some in-app preview browsers block the camera. Test with the "no camera? use a photo" upload, or open the site in a regular browser.
