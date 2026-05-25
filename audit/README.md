# jasnit.com audit toolkit

Self-contained website-audit kit for **https://jasnit.com/**.
Covers all seven areas requested:

1. Performance
2. Design
3. Looks
4. SEO health
5. AEO (Answer Engine Optimization)
6. On-page
7. Off-page

## What's in here

| File | Purpose |
|---|---|
| `audit.js` | Node.js script — fetches the site, parses HTML, runs checks, writes a Markdown + JSON report |
| `package.json` | Dependencies (`cheerio`) |
| `REPORT-FRAMEWORK.md` | Full client-ready report template, all 7 areas, with scoring tables |
| `QUICK-START.md` | How to run the script + direct links to every free auditing tool |
| `reports/` | Generated reports land here (gitignored) |

## Why a script + a manual framework?

Two reasons:

1. **The Kiro sandbox can't reach jasnit.com** (the network is locked
   to internal integrations only), so I can't generate live numbers
   from inside this environment. The script does it the moment you run
   it on any machine with internet.
2. **Some things only humans can score** — design quality, brand
   coherence, conversion friction, off-page authority. The framework
   gives those a structured rubric.

## Run it

```bash
cd audit
npm install
npm run audit                       # audits jasnit.com
node audit.js https://jasnit.com/contact   # or any other URL
```

Outputs `reports/jasnit.com-<timestamp>.md` (and `.json`).

## Read it

Start with `QUICK-START.md` for the workflow, then use
`REPORT-FRAMEWORK.md` as the deliverable template.
