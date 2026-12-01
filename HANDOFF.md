# Butterfly Effect (formerly Pea Booth): handoff for another Claude session

Paste this into the other chat. Attach `index.html`, `styles.css` and `app.js` from the same folder if that chat can't open the files itself.

## What the project is

RISD Food Design group project by Ashley, Chamonix and Christian. Butterfly pea flower (BPF, *Clitoria ternatea*) is the hero ingredient.

Pea Booth is an online photobooth:
1. A visitor takes one photo with their camera.
2. They write a hidden message.
3. The site produces print files for a postcard. The message is printed in clear citric-acid ink, so the card arrives looking blank.
4. The recipient brushes or dips the card in butterfly pea tea. The paper stains blue and the acid letters turn pink.

The chemistry: BPF anthocyanins (ternatins) are blue near neutral pH, turn violet then pink in acid, and green toward yellow in base. Use citric acid rather than vinegar, because it stays active after drying. Avoid buffered paper, because calcium carbonate neutralizes the acid.

## Where it lives

- **Folder:** `~/Desktop/RISD/PORTFOLIO RISD/포폴 website/2026 new website/pea-booth`
- **GitHub:** private repo `apaik08/pea-booth`, branch `main`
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
- **Tiers:** an occasion card ($8: Birthday, Thank you, Holiday & family, Love, Moving & farewell) or your own words ($10). Envelope extras: ink vial +$2, pH swatch palette +$2, dried flowers +$1, brewing guide free. The prices are placeholders kept under the survey's limit of about $10–15.
- **The booth is digital and two-person**, like a Photoism celebrity frame or the couple app's "house of us" booth. The sender shoots the left half of 4 frames, a QR code on the card's back opens the booth for the receiver, and they fill the right halves to make a 2×6 strip.
- **Removed:** the AI photo-to-stencil, the laser export and MediaPipe. Reviewers questioned turning photos into stencils with AI.
- **Survey (6 responses):** most want botanical and hand-illustrated designs; everyone wants extra ink vials, most want a pH swatch palette and dried flowers; birthdays are the top occasion. What makes a card special is handwriting, your own painting, and saying things you don't say out loud.

## Name and shop (Dec 1)

- **Name:** the site is now **Butterfly Effect**. The repo and folder stay `pea-booth`.
- **Shop (`#shop`, top bar "Shop"):** an ivory boutique layout. Products float in thin outlined frames with numbered circles, then an ornament, a spaced serif name, the price and an underlined action. Tabs sit across the top (All / Cards / Coasters & yarn / Add-ons, with occasion tabs under Cards), and the landing shows a four-item "The Collection" row. Products are listed in `PRODUCTS` in `app.js`; prices are placeholders.
  - **Cards:** the preset designs are our scanned pea-ink paintings (`img/gallery/01–08`; shop tiles `img/shop/card-01–08.jpg`): Vase and Nebula (birthday), Lace and Tide (thank you), Flutter (love), Hearth (holiday & family), Window (moving & farewell), and Silhouette (your own words, $10). The names are placeholders. Clicking a card opens `#make` with its occasion and front preset.
  - **Coasters and yarn:** three crochet coasters and a yarn bundle, all dyed with butterfly pea. Other items, plus dried flowers, go into the bag; the top bar shows the count and the card total includes them.
- **Envelopes are not sold separately.** Every card comes in a handmade envelope pressed from recycled paper and spent petals. The process page has an "envelope" chapter with the pulp and drying photos and the scanned finished paper, front and back (`img/process/petal-*.jpg`).
- **Coaster and yarn photos** are retouched cut-outs of the real pieces: neutral light, a clean edge, and the red cloth removed from the holes. AI regeneration would need the Figma connector, which isn't signed in.

## Home page (Dec 1)

The shop is now the home page (`#shop`, which opens first). The old photobooth landing (the booth photo, `#outside`) has been removed.

Top to bottom:
1. A full-width painted header: Ashley's pink pea-ink painting (`img/hero-pink.jpg`, cropped from the Xerox scan) with *Butterfly Effect* in script and a "Shop the collection" button.
2. The invitation line.
3. The category tabs and the product grid, with the yarn feature block and the typewriter index line.
4. The "how it works" blue band.
5. The "Painted in pea ink" clothesline gallery.
6. The process teaser.
7. The "let the light in" closing band and the footer.

The booth for two is still available as an option in the card maker.

## Bag and checkout

The "Bag (n)" link opens `#bag`, a real cart:
- **Finished cards:** a card goes into the bag automatically once you reach the keepsake page. It shows the recipient, a "hidden note" tag, a booth-for-two tag if used, and its envelope extras.
- **Shop items:** coasters, yarn and dried flowers, with quantity +/−.
- **Lines:** each has a Remove button.
- **Order summary:** subtotal, then shipping ($4, free over $25; placeholder), then the total.
- **Checkout button:** demo only. It shows a "class prototype, no payment taken" note.

All bag logic is in `bagLines` and `syncBag` in `app.js`.

## Site structure (scenes in `index.html`, switched by `curtainTo(id)` in `app.js`)

1. **`#outside` (landing):** the booth photo hero, with "Step inside" going to `#make`. Below it: "A card that keeps a secret until it is steeped", three steps (choose a card / hide your words / steep and paint), our pea-ink paintings on the clothesline (`img/gallery/01–08`), a process teaser, and a "Make a card" close.
2. **`#make`:** pick a tier and occasion, a front painting (from `img/gallery`), envelope extras, and the optional booth for two. Shows a running total.
3. **`#write`:** the hidden message. Occasion notes are preset and read-only, with a "write my own instead" link. Fields are to, from and handwriting.
4. **`#inside` (the booth for two):** a split frame with the live camera on one half; pose prompts; 4 lamps; one press shoots all 4 poses; the strip slides out of the slot. Its roles:
   - **sender:** shoots the left halves and saves them under a booth id
   - **receiver:** opened by `#booth=<id>`; fills the right halves and saves the strip
5. **`#keep`:**
   - the card flips, and soaking turns the faint guide into the full painting
   - print files: `front` (faint guide), `back` (with a QR code when the booth is on), `message-acid-layer`
   - a share panel with the QR code, copy link and "try their side"
6. **`#process`:** as before, plus a "Paint by pH: one blue paint, three colors" explainer in the chemistry chapter.

Storage is **demo only** for now. `store.save` and `store.load` in `app.js` use localStorage, so the receiver must use the same browser. Swapping those two calls to Supabase (storage plus a table, with photos deleted after the strip is done) makes the QR work across phones; that's the next step before publishing. The QR code is drawn with `qrcode-generator` from cdnjs.

## Visual system (tokens at the top of `styles.css`)

- **Paper sections:** ivory `--paper #f5f2eb`, text `--ink-deep #1c2333`, BPF highlight `--ink #2c54b3`, with faint blue watercolor washes (`img/tex/wash.jpg`) bleeding in at the edges.
- **Blue bands (`.tone-blue`):** `--band #6a87b2` with real paper and dyed-fabric textures (`img/tex/paper.jpg`, `fabric.jpg`) blended over it. Text is pink: `--pink #ffe6f1`, highlights `--pink-hi #ffc2de`.
- **Type:**
  - headlines: Cormorant Garamond italic, some as watercolor script (`.wc`)
  - body: EB Garamond (`--book`)
  - small caps captions: Bodoni Moda (`--sans`, `.cap`)
  - letterpress labels: IM Fell English
  - handwritten asides: Sue Ellen Francisco (`--marker`)
- **Photos:**
  - process photos have a soft vintage grade baked into the files
  - some are lifted cut-outs (`img/process/cut/*.png`) floating with drop shadows
  - framed ones have masking tape and lifted shadows
- **Acid pink is reserved for the revealed message.** The revealed print is textured pea blue with pink, slightly wobbly painted lettering.
- **Transitions:** a real blue velvet curtain (`img/curtain.jpg`) closes and opens between scenes.

## Open items

- The three "how it works" stamp images (`img/keepsakes/08, 06, 02`) are other artists' work. Ashley will send replacements.
- The curtain and some textures are borrowed. Replace them before going public.
- Connect Supabase for the booth, then deploy (GitHub Pages) for a public https link.
- Occasion notes and prices are placeholders for the team to rewrite.
