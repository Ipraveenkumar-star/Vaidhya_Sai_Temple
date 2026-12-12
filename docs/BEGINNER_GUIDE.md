# Beginner guide: run it, edit it, put it on GitHub

Words in `code style` are things you type or click exactly. Lines starting with `$` are commands: type the part AFTER the `$` and press Enter.

## A. One-time installs (skip what you already have)
1. **Node.js (LTS)** — download from https://nodejs.org → run installer → keep defaults.
2. **Git** — https://git-scm.com/downloads → keep defaults.
3. **Visual Studio Code** — https://code.visualstudio.com
4. Check they work: open VS Code → menu **Terminal → New Terminal** → type:
   - `$ node --version`  (should show v20 or higher)
   - `$ git --version`
   Send me the outputs if either says "not recognized" (close and reopen VS Code first).

## B. Open the project
1. Unzip `sai-temple-website.zip` somewhere simple, e.g. `Documents`.
2. VS Code → **File → Open Folder…** → choose the `sai-temple-website` folder → **Yes, I trust the authors**.
3. Open the terminal: **Terminal → New Terminal**. It is already inside the project folder.

## C. Run the website
1. `$ npm install`  — downloads the libraries (1–3 minutes, once). Warnings in yellow are normal; red "ERR" is not.
2. `$ npm run dev`  — starts the site. Wait for "Ready".
3. Open http://localhost:3000 in your browser. Press **Ctrl + C** in the terminal to stop.
No API keys are needed in Phase 1.

## D. Check everything works (optional but recommended)
- `$ npm test` → should say "35 passed".
- `$ npm run lint` and `$ npm run typecheck` → should print no errors.

## E. Put it on GitHub
1. Create a free account at https://github.com.
2. Click **+ → New repository**. Name: `sai-temple-website`. Choose **Private** (safer while you work). **Do NOT** tick "Add a README" or ".gitignore". Click **Create repository**.
3. In the VS Code terminal, tell Git who you are (once per computer; use your own name and e-mail):
   - `$ git config --global user.name "Your Name"`
   - `$ git config --global user.email "you@example.com"`
4. Upload:
   ```
   $ git init
   $ git add .
   $ git commit -m "Phase 1: foundation, language chooser, home page"
   $ git branch -M main
   $ git remote add origin https://github.com/YOUR-USERNAME/sai-temple-website.git
   $ git push -u origin main
   ```
   Replace `YOUR-USERNAME`. A browser window may ask you to sign in to GitHub: allow it.
5. **Safety check:** on GitHub, confirm there is **no** `.env.local` file in the repository. (The `.gitignore` file already blocks it.)

## F. After each phase
```
$ git add .
$ git commit -m "Describe what changed"
$ git push
```

## G. Switching demo ↔ launch
- Demo (default): nothing to do.
- Launch: copy `.env.example` to `.env.local`, change the line to `NEXT_PUBLIC_SITE_MODE=launch`, fill `src/config/temple/launch.ts`, restart `npm run dev`.
  In launch mode there is no fake content: empty sections say "coming soon" and unverified details say "Please confirm with the temple".

## H. Common problems
| Problem | Fix |
|---|---|
| `npm is not recognized` | Close and reopen VS Code; if still failing, reinstall Node.js |
| `Port 3000 is in use` | Close the other terminal running the site, or `$ npm run dev -- -p 3001` |
| Tamil/Hindi shows boxes | Hard refresh with Ctrl + Shift + R |
| Anything else | Copy the red error text (never keys/passwords) and send it to me |

## I. If Windows blocks the project ("Application Control policy has blocked this file")
Some laptops (managed or with Smart App Control) refuse the compiled helper files Next.js needs. Use **GitHub Codespaces** instead:
1. Push the project to GitHub (section E).
2. On github.com open the repository → green **Code** button → **Codespaces** tab → **Create codespace on main**.
3. In the browser VS Code terminal run `npm install` then `npm run dev`, and click **Open in Browser** on the popup.
4. When finished, Codespaces menu → **Stop**; delete codespaces you no longer need. The free personal-account allowance is 120 core-hours per month (about 60 hours on a 2-core machine). Do not add a payment card unless you intend to pay.

## J. Updating to a new phase
Unzip the new ZIP into a NEW folder (never on top of the old one), copy your own edits in (for example `src/config/temple/launch.ts` and `.env.local`), then run the commands from section F.
