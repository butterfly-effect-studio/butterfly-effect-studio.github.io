# Butterfly Effect

An online photobooth for a butterfly pea food design project. You take one photo, write a hidden message, and get a postcard to print. The message is printed in clear acidic ink; when the recipient soaks the card in butterfly pea tea, the paper turns blue and the words appear pink.

## Run it

Needs [Node.js](https://nodejs.org) (any recent version).

```bash
node server.js
```

Then open http://localhost:3200 in Chrome or Safari and allow the camera. Open it through `localhost`. Opening `index.html` directly won't work, because browsers only allow the camera on localhost or https.

## Files

- `index.html`: all four scenes (outside the booth, inside, write the message, keepsake)
- `styles.css`: cyanotype and watercolor look; colour tokens are at the top
- `app.js`: camera, tone processing, brushed print edges, postcard rendering, soak animation
- `server.js`: tiny local server, no dependencies

## Working together

1. **Before you start:** pull the latest changes.
2. **When a feature works:** commit with a short message, then push.
3. Try to split the work so you aren't both editing the same part of a file at the same time.
