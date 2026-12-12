# Bash / Terminal guide (Windows + macOS/Linux)

## 1. Install these free tools
- Node.js LTS: https://nodejs.org/
- VS Code: https://code.visualstudio.com/
- Git: https://git-scm.com/
- Claude Code: follow the current official install instructions at https://docs.anthropic.com/en/docs/claude-code/overview

Restart the terminal after installing tools.

## 2. Create a workspace (Windows PowerShell)
Open PowerShell and run:
```powershell
mkdir $HOME\Projects -Force
cd $HOME\Projects
mkdir sai-temple-website
cd sai-temple-website
code .
```

## 3. macOS / Linux terminal
```bash
mkdir -p ~/Projects/sai-temple-website
cd ~/Projects/sai-temple-website
code .
```

## 4. Put the prompt in the project
Extract this ZIP. Copy `prompts/CLAUDE_MASTER_PROMPT.md` into the project root or open it in VS Code.
Start Claude Code from the project folder (use the current official Claude Code command/install instructions). Ask Claude to read the prompt and begin Phase 0. Do not run commands Claude suggests until you understand them; ask it to explain first.

## 5. Check installations
```bash
node --version
npm --version
git --version
```
If a command is not recognized, install the missing tool and restart the terminal.

## 6. After Claude creates the app
Claude should tell you the exact commands based on the generated files. Typical Next.js commands are:
```bash
npm install
npm run dev
```
Then open:
http://localhost:3000

Stop the local server with Ctrl+C in the terminal.

## 7. Initialize Git (only after reviewing generated files)
```bash
git init
git add .
git commit -m "Initial temple website project"
```
Do not commit `.env.local`, service-role keys, payment secrets, database passwords or private donor exports.

## 8. Supabase setup (only when Claude reaches the backend phase)
1. Visit https://supabase.com/ and create a project.
2. Choose a strong database password and store it in your own password manager.
3. In the Supabase project dashboard, open Project Settings / API (dashboard labels may change).
4. Copy the Project URL and publishable/anon key into your local `.env.local` only if the generated app requires them.
5. A service-role/secret key is server-only. Never put it in a `NEXT_PUBLIC_` variable or browser code.
6. Configure database schema and Row Level Security before storing real personal data.
7. For deployment, add the required variables in the hosting provider's environment-variable settings.
8. Do not paste keys into Claude chat, screenshots, GitHub, or this document.

## 9. Payment provider setup (test mode only)
1. Do not create a live donation account until the temple management authorizes it.
2. Visit https://razorpay.com/ and review current merchant onboarding requirements.
3. Use the provider's test/sandbox mode and test credentials.
4. In the provider dashboard, find API Keys / Test Keys (exact menu wording may change).
5. Put the Key ID and Key Secret in `.env.local` as server environment variables according to the app's `.env.example`.
6. Configure a webhook endpoint only after Claude has implemented the server endpoint.
7. Copy the webhook signing secret into `.env.local`; verify webhook signatures on the server.
8. Test success, failure, pending, invalid signature and duplicate webhook cases.
9. Never use live keys for the college demo. Never collect UPI PIN, OTP, CVV or card data yourself.

## 10. Google Maps
For a basic “Get Directions” link or a normal Google Maps embed URL, an API key may not be required.
Use the verified temple place pin/coordinates. Ask temple management to confirm the exact entrance.
If Claude proposes Google Maps JavaScript API:
- open https://console.cloud.google.com/
- create/select a Google Cloud project
- enable only the required Maps API
- configure billing only after checking current pricing and obtaining approval
- restrict the API key by HTTP referrer and API
- keep any server-side key out of browser code
Do not enable billing just to show a basic directions link.

## 11. Deploy demo (only after tests)
- Push the reviewed code to a private or public GitHub repository as appropriate.
- Visit https://vercel.com/ and import the repository.
- Add only the required environment variables in project settings.
- Deploy and test the production URL.
- Confirm provider free-tier terms and limits first.
- Use a free subdomain for the academic demo; a custom domain may cost money.

## Important
This ZIP is a project prompt and setup guide, not a prebuilt, production-ready website. Claude must generate the application, migrations, tests and documentation in your workspace. Never accept a “payment successful” screen as proof unless server-side gateway verification has passed.
