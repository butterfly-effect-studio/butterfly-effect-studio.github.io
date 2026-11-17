# Pea Booth: handoff for another Claude session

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

## Site structure (scenes in `index.html`, switched by `curtainTo(id)` in `app.js`)

1. **`#outside` (landing):**
   - A full-screen gallery photo of a vintage booth (`img/booth-wide.webp`). The garbled AI lettering is replaced with real type on a canvas. A weathered steel "Step inside" plate sits in the doorway, with a watercolor ink bloom.
   - Below the photo: an invitation line, a three-step ritual on perforated stamps (blue band), and featured keepsakes on a clothesline (`img/keepsakes/01–08.webp`, other artists' work, so private use only).
   - A teaser for the process page, a "let the light in" closing (blue band), and the footer.
2. **`#inside` (camera):**
   - Velvet-curtain backdrop and an aged blue painted-metal panel.
   - A chrome camera window, jewel lamps for tone (cyanotype / pea blue / acid bloom), a typed instruction card, an enamel shutter, a 3-2-1 countdown, and the print sliding out of a chrome slot.
   - A "no camera? use a photo" upload fallback.
3. **`#write` (message):** the back of the postcard, with three previews: as printed (invisible), while writing, and soak. Fields are to, message and from, plus a choice of handwriting.
4. **`#keep` (keepsake):**
   - A postcard that flips, and a soak animation.
   - Print files, all 1800×1200 px (6×4 in at 300 dpi): `front`, `back`, and `message-acid-layer`. Registration crosses on back and acid must stay aligned.
   - A laser-cut stencil of the portrait (`stencil-cut.png`, plus `.svg` and `.pdf` with red RGB 255,0,0 0.001 in cut lines). It uses face landmarks from MediaPipe, loaded on demand, with bridges so the paper stays in one piece.
5. **`#process` (how it developed):**
   - A title sheet with a cut-out steeping bowl.
   - i. The flower: a map of South and Southeast Asia where BPF is used, a short history, and the table below.
   - The guiding question (blue band) and swim lanes.
   - ii. Kitchen-table pH tests: the cut-out of glasses, photos, method and findings.
   - iii. "Your turn": the classroom test (blue band) and its turning point.
   - iv. Kind words: anonymous real quotes.
   - v. Prototypes: stamps, then the surprise letter.
   - vi. Why it works: pH bar, then print / steep / bloom cards.
   - What comes next (blue band), and works cited.

The flower chapter's table pairs each traditional meaning with what it becomes in the project:

| | Traditionally | In Pea Booth |
|---|---|---|
| Memory | kept for remembrance | the card is made to be kept |
| Calm | a soothing tonic | the reveal is slow, steeped by hand |
| Ritual | poured for prayer and offering | opening the card is a small ritual |
| Color | a natural blue that answers to acid | the flower is our ink |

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

## Open items and known limits

- The keepsake prints, curtain texture and some textures come from other artists' photos. That's fine for class, but replace them before anything goes public.
- The site isn't deployed yet. GitHub Pages or Netlify would give a public https link where the camera works.
