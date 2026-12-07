# Editing Butterfly Effect together: setup for a teammate

We share one GitHub repo. Each person edits on their own laptop (with their own Claude Code if they like), and we stay in sync with **pull before, push after**.

Repo: https://github.com/apaik08/butterfly-effect (private, so Ashley has to invite you first)

## 1. One-time setup (about 10 minutes)

1. **Get access.** Send Ashley your GitHub username. Accept the invite email, or open https://github.com/apaik08/butterfly-effect/invitations.
2. **Install the tools:**
   - Git (Mac: run `xcode-select --install` in Terminal)
   - Node.js LTS from https://nodejs.org
   - Optional: GitHub Desktop (https://desktop.github.com) if you prefer buttons to Terminal
3. **Download the project.** In Terminal, run:
   ```bash
   cd ~/Desktop
   git clone https://github.com/apaik08/butterfly-effect.git
   cd butterfly-effect
   ```
   If it asks you to log in, use GitHub Desktop, or install the GitHub CLI (`brew install gh`, then `gh auth login`).
4. **Run it:**
   ```bash
   node server.js
   ```
   Then open http://localhost:3200. Stop the server with Ctrl+C.

## 2. Every time you edit

```bash
git pull                                   # 1. get the latest first
# … make your changes, check them at localhost:3200 …
git add -A
git commit -m "Short note of what you changed"
git push                                   # 2. share it
```

In GitHub Desktop, this is **Fetch/Pull**, then edit, then write a summary, then **Commit**, then **Push**.

## 3. Using Claude Code

Open the `butterfly-effect` folder in Claude Code. It reads `CLAUDE.md` automatically, which tells it to pull before and commit and push after each change. For the full picture of the project, ask it to read `HANDOFF.md`.

## 4. Avoiding clashes

- Tell each other in the group chat what you're working on, for example "I'm doing the process page" or "I'm doing the shop".
- Try not to edit the same part of `styles.css` or `index.html` at the same time.
- If `git pull` says **conflict**, don't force anything. Ask Claude to "resolve the merge conflict keeping both changes", or message Ashley.

## Where things are

| What | Where |
|---|---|
| Page content and text | `index.html` |
| Look (colors, fonts, layout) | `styles.css`. Tokens are at the top; newer rules are near the bottom. |
| Products, prices, bag, booth, card rendering | `app.js`. Look for `PRODUCTS` near the top. |
| Images | `img/`: `shop/` (product PNGs), `gallery/` (paintings), `process/`, `tex/` (textures) |
| Project brief and open to-dos | `HANDOFF.md` |
