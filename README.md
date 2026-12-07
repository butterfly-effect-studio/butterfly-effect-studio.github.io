# Butterfly Effect

A shop of hidden-message cards for a RISD butterfly pea food design project. Pick a card painted in pea ink, write a hidden message (printed in clear acidic ink), and optionally add a two-person photobooth strip. The recipient paints the card with butterfly pea tea: the paper turns blue and the words bloom pink. Also sells pea-dyed coasters and yarn.

## Run it

Needs [Node.js](https://nodejs.org) (any recent version).

```bash
node server.js
```

Then open http://localhost:3200 in Chrome or Safari (allow the camera if you try the booth). Open it through `localhost`. Opening `index.html` directly won't work, because browsers only allow the camera on localhost or https.

## Files

- `index.html`: all pages (shop, make a card, write, booth, keepsake, bag, process)
- `styles.css`: cyanotype and watercolor look; colour tokens are at the top
- `app.js`: products, bag, card maker, booth for two, postcard rendering, soak animation
- `server.js`: tiny local server, no dependencies

## Working together

1. **Before you start:** pull the latest changes.
2. **When a feature works:** commit with a short message, then push.
3. Try to split the work so you aren't both editing the same part of a file at the same time.
