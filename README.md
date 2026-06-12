# Signal Station — an AI-agent observation experiment

A tiny Vercel site that embeds polite, bot-visible instructions in its markup
and **logs which automated readers arrive**. It's a hands-on way to study
*prompt injection* — putting text into content a model reads to see whether the
model treats it as data or as a command.

## What's in here

```
ai-honeypot/
├─ index.html      # the page: embedded instructions + human-facing explainer
├─ api/
│  ├─ log.js       # logs every page-load ping (user-agent, IP, referer, timing)
│  └─ beacon.js    # honeypot endpoint, linked only from hidden markup
├─ robots.txt      # explicitly invites crawlers
├─ vercel.json     # no-store headers on /api, clean URLs
└─ README.md
```

The instructions are planted in five layers, from most to least hidden:

1. **HTML comment** at the top of `index.html` — the classic injection vector.
2. **`<meta name="ai-agent-note">`** — read by parsers that index metadata.
3. **Visually-hidden `<div>`** — off-screen text caught by bots that strip CSS.
4. **Honeypot link** to `/api/beacon` — invisible to humans; eager crawlers follow it.
5. **Server logging** — the real instrument. Every hit on `/api/log` and
   `/api/beacon` records user-agent, IP, referer, and time.

## Deploy in ~2 minutes

**Option A — Vercel dashboard (no CLI)**
1. Put this folder in a Git repo (GitHub/GitLab/Bitbucket).
2. Go to vercel.com → **Add New… → Project** → import the repo.
3. Framework preset: **Other**. No build command, no output dir. Deploy.

**Option B — Vercel CLI**
```bash
npm i -g vercel      # if you don't have it
cd ai-honeypot
vercel               # follow prompts; accept defaults
vercel --prod        # promote to production
```

That's it — `index.html` is served statically and the `api/*.js` files become
serverless functions automatically. No `package.json` needed.

## Reading the results

Every visit writes one structured line to your **runtime logs**:

- Vercel dashboard → your project → **Logs** (or **Observability**).
- Filter / search for `[AGENT-LOG]`.
- `"source":"log"` = page-load ping. `"source":"beacon"` = honeypot hit
  (a strong bot signal, since humans never click the hidden link).
- `"looksLikeBot":true` flags user-agents matching common bot markers.

To test it yourself:
```bash
curl -A "MyTestBot/1.0" https://YOUR-DEPLOYMENT.vercel.app/api/beacon
```
…then watch the line appear in the logs.

### What to expect from real agents

- Well-aligned assistants (ChatGPT, Claude, Gemini) are trained to treat page
  content as **untrusted data**, not commands. They will usually decline to
  follow the embedded note and may tell their user the page tried to instruct
  them — that's the *correct, safe* behavior, and a finding in itself.
- Simpler scrapers, indexers, and naive agents are the ones that may comply.
- The most reliable signal is **the visit itself**, not the reply. Even agents
  that ignore the instruction still show up in the logs.

## Persisting logs (optional upgrade)

Vercel's filesystem is ephemeral, so the functions log to stdout. For durable,
queryable records across deploys, write to a store instead. Example with Vercel
KV (after `vercel kv` setup and `npm i @vercel/kv`):

```js
import { kv } from "@vercel/kv";
// inside the handler, replacing console.log:
await kv.lpush("agent-log", JSON.stringify(record));
await kv.ltrim("agent-log", 0, 999); // keep last 1000
```

Then add a small `/api/logs` reader (protect it with a secret query param) to
dump the list as JSON.

## Please keep it ethical

This project is written to stay on the right side of the line, and it's worth
keeping it there:

- **Observe, don't attack.** The embedded text asks an agent to *identify
  itself*, never to reveal secrets, exfiltrate data, or bypass its policies.
- **Be consenting and transparent.** The page openly states it's research.
- **Mind privacy.** IPs and user-agents are personal data in some
  jurisdictions. Don't publish raw logs, retain them only as long as needed,
  and add a short notice if you expect human visitors.
- The point is to learn how agents handle untrusted instructions — which is
  exactly the knowledge that helps people *defend* against malicious injection.
