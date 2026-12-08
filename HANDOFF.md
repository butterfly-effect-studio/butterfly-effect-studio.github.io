# Butterfly Effect: handoff for another Claude session

Paste this into the other chat. Attach `index.html`, `styles.css` and `app.js` from the same folder if that chat can't open the files itself.

## What the project is

RISD Food Design group project by Ashley, Chamonix and Christian. Butterfly pea flower (BPF, *Clitoria ternatea*) is the hero ingredient.

It began as an online photobooth called Pea Booth:
1. A visitor takes one photo with their camera.
2. They write a hidden message.
3. The site produces print files for a postcard. The message is printed in clear citric-acid ink, so the card arrives looking blank.
4. The recipient brushes or dips the card in butterfly pea tea. The paper stains blue and the acid letters turn pink.

The chemistry: BPF anthocyanins (ternatins) are blue near neutral pH, turn violet then pink in acid, and green toward yellow in base. Use citric acid rather than vinegar, because it stays active after drying. Avoid buffered paper, because calcium carbonate neutralizes the acid.

## Where it lives

- **Folder:** `~/Desktop/RISD/PORTFOLIO RISD/포폴 website/2026 new website/butterfly-effect`
- **GitHub:** public repo `butterfly-effect-studio/butterfly-effect-studio.github.io` in the `butterfly-effect-studio` organization (moved from `apaik08/butterfly-effect` Dec 8; the old address redirects), branch `main`
- **Live site:** https://butterfly-effect-studio.github.io/ (browsers cache files for 10 minutes, so when you change `styles.css` or a `.js` file, bump the `?v=` tag on its link in `index.html` so visitors get the new version right away) (GitHub Pages from `main`, rebuilds on every push; `.nojekyll` serves the files as is)
- **Run locally:** `~/.local/node/bin/node server.js`, then open http://localhost:3200. Node isn't on PATH. The camera needs localhost or https.
- **Stack:** a plain static site (`index.html`, `styles.css`, `app.js`, `server.js`) with no build step or dependencies. Keep it that way.

## Working rules

- `git pull` before editing. After each finished change, commit with a clear message and `git push`.
- If a pull conflicts with a teammate's work, stop and explain instead of overwriting.
- Never show classmates' faces in photos. Crop to hands and bodies.
- Use real photographed or scanned assets (paper, fabric, curtain, metal, wash) instead of code-drawn ornaments. Pinterest images are reference only.
- Only use quotes people actually said, from the decks, the classroom test, or anthotype artist Mary Kocol's reply. Never invent them.
- Use American spelling. Keep copy minimal, with lots of white space and small text.

## Product direction (after the Nov 16 critique and the Nov 19 user survey)

- The product is the **card**, not the photograph. Painting matters more than printing: the receiver paints the card with blue pea tea, and only a light hidden guide is printed.
- **Paint-by-pH:** zones pre-treated with citric acid bloom pink and soda zones go green, all from one blue tea.
- **Tiers:** an occasion card ($8: Birthday, Thank you, Holiday & family, Love, Moving & farewell) or your own words ($10). Included with every card: petal-paper envelope, brush, instructions and a pH swatch. Add-ons (Dec 8): butterfly pea flower ink vial +$2, acidic ink vial pen +$2, basic ink vial pen +$2, pea tea bag +$1, dried flowers +$1, knitted coaster +$12. The prices are placeholders kept under the survey's limit of about $10–15.
- **The booth is digital and two-person**, like a Photoism celebrity frame or the couple app's "house of us" booth. The sender shoots the left half of 4 frames, a QR code on the card's back opens the booth for the receiver, and they fill the right halves to make a 2×6 strip.
- **Removed:** the AI photo-to-stencil, the laser export and MediaPipe. Reviewers questioned turning photos into stencils with AI.
- **Survey (6 responses):** most want botanical and hand-illustrated designs; everyone wants extra ink vials, most want a pH swatch palette and dried flowers; birthdays are the top occasion. What makes a card special is handwriting, your own painting, and saying things you don't say out loud.

## Name and shop (Dec 1)

- **Name:** **Butterfly Effect** (formerly Pea Booth). The repo and folder are `butterfly-effect`.
- **Shop (`#shop`, top bar "Shop"):** an ivory boutique layout. Products float in thin outlined frames with numbered circles, then an ornament, a spaced serif name, the price and an underlined action. Tabs sit across the top (All / Cards / Coasters & yarn / Add-ons, with occasion tabs under Cards), and the landing shows a four-item "The Collection" row. Products are listed in `PRODUCTS` in `app.js`; prices are placeholders.
  - **Cards (Dec 7):** 13 high-quality scans of our pea-ink postcards in `img/gallery/01–13.webp`, used for the shop tiles, card fronts and clothesline. Three are for an occasion: Bouquet (congrats), Ornament (holiday & seasonal) and Bellflower (get well soon). The other ten are "Everyday". Card occasion filter: Every occasion / Congrats / Get well soon / Holiday & seasonal / Everyday. Names are placeholders. Clicking a card opens `#make` with its occasion and front preset; the "your own words" tier is still chosen there. `#make` also has an "Add to bag" button that adds the card with its occasion note, without writing one (Dec 8).
  - **Coasters and yarn:** three crochet coasters and a yarn bundle, all dyed with butterfly pea. Tapping one opens its own product page (`#item`: photo, price, note, quantity, Add to bag; Dec 8). These go into the bag (the dried-flowers shop item was removed Dec 7; dried flowers remain an envelope extra); the top bar shows the count and the card total includes them.
- **Envelopes are not sold separately.** Every card comes in a handmade envelope pressed from recycled paper and spent petals. The process page has an "envelope" chapter with the pulp and drying photos and the scanned finished paper, front and back (`img/process/petal-*.jpg`).
- **Coaster and yarn photos** are retouched cut-outs of the real pieces: neutral light, a clean edge, and the red cloth removed from the holes. AI regeneration would need the Figma connector, which isn't signed in.

## Home page (Dec 1)

The shop is now the home page (`#shop`, which opens first). The old photobooth landing (the booth photo, `#outside`) has been removed.

Top to bottom:
1. A full-width painted header: Ashley's pea-ink watercolor, from the 300 dpi Dec 6 scan (`img/hero-scan.jpg`) with *Butterfly Effect* in white watercolor script, a small serif tagline ("A card that keeps a secret until it is steeped.") and a "Shop the collection" button.
2. The "how it works" blue band with the card demo GIF (moved up Dec 7; the white invitation section was removed), running straight on (Dec 8, same blue, no seam) into the petal-note band: see 7.
3. The category tabs and the product grid (the typewriter index line was removed Dec 8; a plain gap keeps the space).
4. The "how it works" blue band: a stop-motion GIF (`img/process/card-demo.gif`) of a blank card leaving its envelope, being brushed with pea ink and blooming into the painting, beside three short steps. It replaced the borrowed stamp images. The plain envelope-opening GIFs (`envelope-open-*.gif`) are kept as backups.
5. The "Painted in pea ink" clothesline gallery.
6. The process teaser.
7. The petal-note band (now directly under the demo band, item 2; the "let the light in" title was removed Dec 8): a stop motion (`petal-word.js`) where our real petal letters (`img/petal-letters/`, small copies from the font's source) tear into pieces, lie scattered and gather letter by letter, in reading order like typing, into "dear you, / say it in petals..." at 12 fps (all petals stay on the band; the second line waits until the first is written), then drift back to the same spots so the loop is seamless, then a "Type your own message" button to Petal type. Then the footer.

The booth for two is still available as an option in the card maker.

## Header watercolor hover (Dec 7)

`hero-bloom.js` turns the pointer into a wet brush over the header painting (WebGL2). Water soaks out through a paper-fibre noise and dries slowly; it pushes the painting's pigment outward and leaves a pale, mottled bloom with a soft edge (no dark tide line). The bloom fades and the painting settles back to the original within several seconds. The header's bottom edge fades out over the blue band (a CSS mask; the band slides up under it), so the painting melts into the blue. Without WebGL2 or with reduced motion, the plain image shows. Tuning numbers (brush size, drying rate, edge darkness) are commented in the shaders.

## Bag and checkout

The "Bag (n)" link opens `#bag`, a real cart:
- **Finished cards:** a card goes into the bag automatically once you reach the keepsake page. It shows the recipient, a "hidden note" tag, a booth-for-two tag if used, and its envelope extras.
- **Shop items:** coasters and yarn, with quantity +/−.
- **Lines:** each has a Remove button.
- **Order summary:** subtotal, then shipping ($4, free over $25; placeholder), then the total.
- **Checkout button:** demo only. It shows a "class prototype, no payment taken" note.

All bag logic is in `bagLines` and `syncBag` in `app.js`.

## Site structure (scenes in `index.html`, switched by `curtainTo(id)` in `app.js`)

1. **`#shop` (home):**
   - a full-width painted header (`img/hero-scan.jpg`) with *Butterfly Effect* in white watercolor script (`#wash-white` filter)
   - the invitation line, the category tabs and the product grid
   - the "how it works" blue band, the "Painted in pea ink" clothesline, the process teaser, and the "let the light in" closing band
2. **`#make`:** "Your card" (the chosen design), envelope extras, the optional booth for two, and a running total.
3. **`#write`:** the hidden message. Occasion notes are preset, with a "write my own instead" link. Fields are to, from and handwriting.
4. **`#inside` (the booth for two):**
   - the sender shoots the left halves of 4 frames
   - the receiver opens `#booth=<id>` and fills the right halves to make a 2×6 strip
5. **`#keep`:**
   - the card flips, and soaking turns the faint guide into the full painting
   - print files: front, back (with a QR code when the booth is on) and the acid layer
   - the finished card is added to the bag
6. **`#bag`:** the checkout page (see "Bag and checkout" above).
7. **`#process`:** the project story, the chemistry, kind words from testers, the petal-paper envelope, prototypes and works cited.

**Transitions:** the velvet curtain plays only when entering or leaving the booth. Every other page fades.

**Top bar:** sticky. White text over the painting, and dark grey on a cream bar once you scroll.

**Storage is demo only.** `store.save` and `store.load` in `app.js` use localStorage, so the receiver must use the same browser. Swapping those two calls to Supabase makes the QR work across phones; that's the next step before publishing.

## Visual system (tokens at the top of `styles.css`)

- **Paper:** `--paper #faf8f1` with a real paper texture overlaid (`img/tex/cream-paper.jpg`), plus our own butterfly pea paper (`img/tex/pea-paper.jpg`, a grey seamless tile from scan 0009: real fibers and specks, broad dye stains removed, wrinkles lifted with a raking light) blended on top with hard-light (specks toned down), plus a rough cream paper photo (`img/tex/rough-paper.jpg`, built by `rough-paper-build.py` from `rough-paper-source.webp`) in soft-light for tooth and fibres. The paper and the film grain scroll with the page; only the soft edge vignette is fixed. Rebuild it with `img/tex/pea-paper-build.py`.
- **Blue bands (`.tone-blue`):** `--band #6a87b2` with real paper and fabric textures, and pink text (`--pink`, `--pink-hi`).
- **Type:**
  - big titles: Cormorant Garamond italic and Pinyon Script (`--script`), some in watercolor
  - all small text (names, prices, labels, buttons, captions): Courier Prime (`--tw`) with an ink-bleed filter. Use `#typeink` for labels and `#typeink-thin` for captions and paragraphs.
- **Product images:** transparent PNG cut-outs in `img/shop/`, so there are no white boxes.
- **Acid pink is reserved for the revealed message.**

## Open items

- The three "how it works" stamp images (`img/keepsakes/08, 06, 02`) are other artists' work. Ashley will send replacements.
- The curtain and some textures are borrowed. Replace them before going public.
- Connect Supabase for the booth so its QR works across phones (the site itself is live on GitHub Pages).
- Occasion notes and prices are placeholders for the team to rewrite.

## Pea Petal font (Dec 6)

`fonts/pea-petal/` holds a color font made from Ashley's a–z alphabet of real butterfly pea petals: `PeaPetal.otf` to install, `PeaPetal.woff2` for the web, a type tester at `/fonts/pea-petal/`, and `build_font.py` to rebuild it. The source is `source/letters/` (full-resolution cut-outs of each letter from the original scan) plus a 2000 px copy of the whole sheet; the original scan file is lost. Every letter is scaled to shared heights (x-height 470, ascenders 690, descenders -220) on one baseline. The photographic petals live in the `sbix` table (Apple, Chrome) and the `SVG ` table (Firefox, Adobe). Apps without color-font support fall back to traced solid outlines. Capitals type as the same lowercase petals, and `.` is the i's dot.

## Petal type page (Dec 7)

Top bar "Petal type" opens `#type`: visitors type straight onto a 6×4 cream postcard in Pea Petal (an editable layer over the paper canvas), set the size, and download it as an 1800×1200 PNG. All of its code is in `petal.js`, its styles are the last block of `styles.css`, and the 4 MB font loads only when the page is opened.
