# Quick-start: running the jasnit.com audit

Two paths. Use both — they complement each other.

## Path A — Run the script (5 minutes, automated)

Requires Node.js ≥ 18 on a machine that can reach `jasnit.com`
(the Kiro sandbox cannot — it's network-restricted).

```bash
cd audit
npm install
npm run audit
# or against any URL:
node audit.js https://jasnit.com/about
```

Output:
- `audit/reports/jasnit.com-<timestamp>.md` — human-readable report
- `audit/reports/jasnit.com-<timestamp>.json` — machine-readable for diffing

The script auto-fills:
- Section 1 (transport-level perf)
- Section 4.1 (indexability checks)
- Section 5.1 (structured-data inventory)
- Section 6.1, 6.2 (most on-page + technical SEO checks)

## Path B — Free hosted tools (everything else)

Click these in order. Each link is pre-filled with `jasnit.com`.

### Performance & Core Web Vitals
1. **PageSpeed Insights** — <https://pagespeed.web.dev/report?url=https%3A%2F%2Fjasnit.com%2F>
   Run for **mobile** and **desktop**. Save both scores.
2. **GTmetrix** — <https://gtmetrix.com/?url=https%3A%2F%2Fjasnit.com%2F>
   Use the waterfall to find the heaviest resources.
3. **WebPageTest** — <https://www.webpagetest.org/?url=https%3A%2F%2Fjasnit.com%2F>
   Set location = closest to the site's primary audience. Look at
   "Repeat View" for caching effectiveness.
4. **Mobile-Friendly Test** — <https://search.google.com/test/mobile-friendly?url=https%3A%2F%2Fjasnit.com>

### SEO health & technical
5. **Google Search Console** — <https://search.google.com/search-console>
   (Requires domain ownership verification.) The single most important tool.
6. **Bing Webmaster Tools** — <https://www.bing.com/webmasters>
   Bing also powers ChatGPT search and Copilot.
7. **Screaming Frog SEO Spider** (free up to 500 URLs) —
   <https://www.screamingfrog.co.uk/seo-spider/>
   Crawl the whole site for broken links, redirect chains, missing tags.
8. **Sitebulb Lite** (alternative crawler) — <https://sitebulb.com/>

### AEO / structured data
9. **Schema Markup Validator** — <https://validator.schema.org/#url=https%3A%2F%2Fjasnit.com%2F>
10. **Google Rich Results Test** — <https://search.google.com/test/rich-results?url=https%3A%2F%2Fjasnit.com%2F>
11. Manually probe answer engines:
    - Open <https://chat.openai.com> with browsing on, ask: "What is jasnit.com?"
    - Open <https://www.perplexity.ai>, ask the same.
    - Open <https://gemini.google.com>, ask the same.
    - Search Google for "jasnit" — note whether AI Overviews appear.

### Off-page / backlinks / authority
12. **Ahrefs Backlink Checker (free)** — <https://ahrefs.com/backlink-checker?input=jasnit.com>
13. **Moz Link Explorer (free 10/month)** — <https://moz.com/link-explorer?site=jasnit.com>
14. **Semrush Domain Overview (free 10/day)** — <https://www.semrush.com/analytics/overview/?q=jasnit.com>
15. **Ubersuggest** — <https://neilpatel.com/ubersuggest/>
16. **SimilarWeb** (traffic estimate) — <https://www.similarweb.com/website/jasnit.com/>

### Accessibility & looks
17. **WAVE** — <https://wave.webaim.org/report#/https://jasnit.com>
18. **axe DevTools** — Chrome extension, runs WCAG checks on the page you're viewing.
19. **Contrast checker** — <https://webaim.org/resources/contrastchecker/>

### Security
20. **Mozilla Observatory** — <https://observatory.mozilla.org/analyze/jasnit.com>
21. **SSL Labs** — <https://www.ssllabs.com/ssltest/analyze.html?d=jasnit.com>
22. **securityheaders.com** — <https://securityheaders.com/?q=https%3A%2F%2Fjasnit.com&followRedirects=on>

### Domain / WHOIS / history
23. **Wayback Machine** — <https://web.archive.org/web/*/jasnit.com> (visual history)
24. **WHOIS** — <https://who.is/whois/jasnit.com>
25. **DNSChecker** — <https://dnschecker.org/all-dns-records-of-domain.php?query=jasnit.com>

## Filling in the framework

Open `REPORT-FRAMEWORK.md`. Each table has one row per check —
paste the numbers from the tools above. Replace every `_` placeholder.
The result is a delivery-ready audit deck.
