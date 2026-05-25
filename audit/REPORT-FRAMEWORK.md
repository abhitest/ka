# jasnit.com — Full Audit Report Framework

> This document is a **structured template** covering every area you asked
> for: performance, design, looks, SEO health, AEO, on-page, off-page.
> Run the tools listed in `QUICK-START.md`, paste the numbers into the
> `Score` and `Findings` cells, and you have a complete client-ready
> audit report.
>
> The Node script (`audit.js`) auto-fills sections 1, 4, 5, 6.1 and 6.2.
> Sections 2, 3, 6.3, 7 require either a real browser (Lighthouse) or
> third-party data (Ahrefs, Semrush, GSC) and are filled in manually.

---

## Executive summary

| | |
|---|---|
| Site | https://jasnit.com/ |
| Audit date | _YYYY-MM-DD_ |
| Auditor | _name_ |
| Overall grade | _A / B / C / D / F_ |
| Top 3 wins | 1. _…_  2. _…_  3. _…_ |
| Top 3 risks | 1. _…_  2. _…_  3. _…_ |

Score summary (0–100):

| Area | Score | Source |
|---|---:|---|
| 1. Performance (lab) | _ /100 | PageSpeed Insights — Performance |
| 1. Performance (field / CrUX) | _ /100 | PageSpeed Insights — Origin Summary |
| 2. Design & UX | _ /100 | Manual heuristic + Lighthouse Best Practices |
| 3. Looks / brand consistency | _ /100 | Manual review |
| 4. SEO health | _ /100 | `audit.js` + Lighthouse SEO + Search Console |
| 5. AEO | _ /100 | `audit.js` + Schema validator + LLM probes |
| 6.1 On-page | _ /100 | `audit.js` |
| 6.2 Technical SEO | _ /100 | `audit.js` + Screaming Frog |
| 7. Off-page / authority | _ /100 | Ahrefs / Moz / Semrush |

---

## 1. Performance

### 1.1 Core Web Vitals (field data — Chrome UX Report)

Pull from [PageSpeed Insights](https://pagespeed.web.dev/report?url=https%3A%2F%2Fjasnit.com%2F).
"Origin Summary" is the truth — it's what Google ranks on.

| Metric | Mobile | Desktop | Threshold (Good) | Pass? |
|---|---:|---:|---:|:---:|
| LCP — Largest Contentful Paint | _s | _s | ≤ 2.5 s | |
| INP — Interaction to Next Paint | _ms | _ms | ≤ 200 ms | |
| CLS — Cumulative Layout Shift | _ | _ | ≤ 0.1 | |
| FCP — First Contentful Paint | _s | _s | ≤ 1.8 s | |
| TTFB — Time to First Byte | _ms | _ms | ≤ 800 ms | |

> If "Origin Summary" says **insufficient real-world data**, the site
> doesn't get enough Chrome traffic for CrUX. Use lab data below and
> add traffic-acquisition to the roadmap.

### 1.2 Lab data (Lighthouse / PageSpeed)

| Metric | Mobile | Desktop |
|---|---:|---:|
| Performance score | / 100 | / 100 |
| Speed Index | _s | _s |
| Total Blocking Time | _ms | _ms |
| Time to Interactive | _s | _s |

### 1.3 Asset breakdown (from WebPageTest waterfall)

| Resource type | Requests | Transfer size | Notes |
|---|---:|---:|---|
| HTML | | | |
| CSS | | | render-blocking? |
| JS (1st-party) | | | |
| JS (3rd-party) | | | analytics, chat, ads |
| Images | | | webp/avif coverage |
| Fonts | | | preloaded? swap? |
| Video | | | |

### 1.4 Performance findings & fixes (priority order)

| # | Finding | Impact | Effort | Fix |
|---|---|:---:|:---:|---|
| 1 | _e.g._ Hero image is 1.4 MB JPEG, no responsive `srcset` | High | Low | Convert to AVIF, add `srcset`, set width/height |
| 2 | Render-blocking CSS bundle 320 KB | High | Med | Inline critical CSS, defer rest |
| 3 | jQuery + 5 plugins loaded but unused on mobile | Med | Med | Conditional load or migrate to vanilla JS |
| 4 | No CDN — TTFB 1.4 s from EU | High | Low | Put in front of Cloudflare / Fastly |
| 5 | Brotli not enabled | Med | Low | Turn on at CDN |

---

## 2. Design (UX, IA, conversion)

A design audit is judgement-driven. Score each on 1–5, total / 50.

| Heuristic (Nielsen-style) | Score | Notes |
|---|:---:|---|
| Visibility of system status (loading, success, error states) | / 5 | |
| Match between system and real world (language, mental model) | / 5 | |
| User control & freedom (back, undo, escape) | / 5 | |
| Consistency & standards (nav, buttons, patterns) | / 5 | |
| Error prevention (form validation, confirmations) | / 5 | |
| Recognition over recall (clear labels, no jargon) | / 5 | |
| Flexibility & efficiency (search, shortcuts) | / 5 | |
| Aesthetic & minimalist design (whitespace, focus) | / 5 | |
| Help users recover from errors (404, form errors) | / 5 | |
| Help & documentation (FAQ, contact, support) | / 5 | |

### 2.1 Information architecture

- Primary nav structure: _list it_
- Depth to key pages (home → product page): _N clicks_
- Are taxonomies obvious to a first-time visitor? _y / n_
- Search box present and useful? _y / n_

### 2.2 Conversion path

| Funnel step | Friction observed |
|---|---|
| Land on homepage | |
| Find a product / service | |
| Add to cart / fill enquiry form | |
| Checkout / submit | |
| Confirmation / follow-up | |

### 2.3 Mobile UX

- Tap targets ≥ 48×48 px? _y / n_
- Horizontal scroll anywhere? _y / n_
- Forms usable with thumb? _y / n_
- Sticky CTA on long pages? _y / n_

---

## 3. Looks (visual / brand)

| Element | Observation | Recommendation |
|---|---|---|
| Logo quality (SVG?) | | |
| Color palette consistency | | |
| Typography pairing & hierarchy | | |
| Image style consistency (stock vs custom, treatment) | | |
| Whitespace & rhythm | | |
| Hero clarity (one message, one CTA) | | |
| Trust signals (reviews, logos, certifications) | | |
| Above-the-fold value prop in <5 s | | |
| Dark-pattern check (sneaky upsells, hidden costs) | | |
| Favicon + 180×180 apple-touch-icon present | | |

---

## 4. SEO health

### 4.1 Indexability

| Check | Status |
|---|---|
| Site is HTTPS | |
| Canonical URL pattern (www vs apex, trailing slash) | |
| robots.txt does NOT block important paths | |
| Meta robots is `index, follow` on canonical pages | |
| XML sitemap present and submitted in GSC | |
| sitemap declared in robots.txt | |
| Pagination handled (rel=next/prev OR self-canonical) | |
| Faceted nav doesn't create infinite URLs | |
| 404s are real 404s (not soft 200) | |
| 301 redirect chains ≤ 1 hop | |

### 4.2 Crawl budget & log signals

(Requires Search Console + server logs)

| Metric | Value |
|---|---|
| Pages discovered | |
| Pages indexed | |
| Index/discover ratio | |
| "Crawled — currently not indexed" count | |
| "Discovered — currently not indexed" count | |
| Avg. crawl frequency for top pages | |

### 4.3 Search Console health

| Report | Last check | Issue count |
|---|---|---|
| Coverage / Pages | | |
| Core Web Vitals | | |
| Mobile Usability | | |
| Manual Actions | | |
| Security Issues | | |
| Enhancements (schema reports) | | |

---

## 5. AEO (Answer Engine Optimization)

AEO = being the source LLMs and answer engines (Google AI Overviews,
ChatGPT search, Perplexity, Bing Copilot) cite when answering questions.

### 5.1 Structured data

| Schema type | Present? | Pages | Validator status |
|---|:---:|---|---|
| Organization | | / | |
| WebSite (with potentialAction) | | / | |
| BreadcrumbList | | category, product | |
| Product + Offer + AggregateRating | | product pages | |
| Article / BlogPosting | | blog | |
| FAQPage | | FAQ pages | |
| HowTo | | guide pages | |
| LocalBusiness (if physical store) | | contact | |
| VideoObject | | pages with video | |

Validate at: <https://validator.schema.org/#url=https%3A%2F%2Fjasnit.com%2F>
Rich Results Test: <https://search.google.com/test/rich-results?url=https%3A%2F%2Fjasnit.com%2F>

### 5.2 Content patterns LLMs love

| Pattern | Present? | Notes |
|---|:---:|---|
| Question-style H2 followed by 40–80 word direct answer | | |
| TL;DR / summary box at top of long pages | | |
| Comparison tables with consistent column structure | | |
| Definition pages ("What is X?") with clear first-sentence definition | | |
| Author bio + E-E-A-T signals (credentials, sources) | | |
| Last-updated date visible on content pages | | |
| Internal links use descriptive anchor text | | |
| Pages cite primary sources (links + footnotes) | | |

### 5.3 Brand presence in answer engines

Run these prompts and record the result:

| Prompt | ChatGPT | Perplexity | Gemini | Google AI Overview |
|---|---|---|---|---|
| "What is jasnit?" | | | | |
| "Where can I buy [primary product] online?" | | | | |
| "Best [primary product] brands in [region]" | | | | |
| "jasnit.com reviews" | | | | |

**Score AEO out of 100:**
- 30 pts — schema coverage
- 25 pts — answer-shaped content (Q→A patterns, summaries)
- 25 pts — citations / E-E-A-T (about page, author bios, sources)
- 20 pts — actually cited by ≥1 answer engine

---

## 6. On-page & technical SEO

### 6.1 On-page elements (per template)

For each page template (home, category, product, blog post, contact):

| Element | Spec | Home | Category | Product | Blog | Contact |
|---|---|:---:|:---:|:---:|:---:|:---:|
| Unique `<title>` 50–60 chars | | | | | | |
| Unique meta description 140–160 chars | | | | | | |
| One `<h1>` matching intent | | | | | | |
| Logical H2/H3 outline | | | | | | |
| `<link rel="canonical">` self-referencing | | | | | | |
| OpenGraph (og:title, og:description, og:image, og:url) | | | | | | |
| Twitter card | | | | | | |
| Image `alt` coverage ≥ 95% | | | | | | |
| Image dimensions set (no CLS) | | | | | | |
| Internal links to/from other relevant pages | | | | | | |
| Word count appropriate to intent | | | | | | |

### 6.2 Technical SEO

| Check | Status |
|---|---|
| HTTPS + valid cert + auto-renew | |
| HTTP → HTTPS 301 | |
| `www` vs apex consistent (one canonical, the other 301s) | |
| Trailing-slash policy consistent | |
| `<html lang="..."`> present on every page | |
| hreflang correct (if multi-language) | |
| Mobile-first responsive (no separate m. subdomain) | |
| No mixed content warnings | |
| No JS errors in console | |
| 4xx/5xx scan clean (Screaming Frog) | |
| Average page weight < 1.5 MB | |
| Total requests < 80 per page | |
| HTTP/2 or HTTP/3 enabled | |
| CDN serving static assets | |
| Brotli / gzip enabled | |
| Long-cache (1 year) for hashed static assets | |
| Security headers: HSTS, CSP, X-Content-Type-Options, Referrer-Policy | |

### 6.3 Content & keywords

(Requires Ahrefs / Semrush / Ubersuggest)

| Metric | Value |
|---|---|
| Total ranking keywords | |
| Top 3 positions count | |
| Top 10 positions count | |
| Estimated organic traffic / month | |
| Top 10 traffic-driving pages | |
| Top 10 highest-opportunity keywords (high vol, low KD) | |
| Content gaps vs top competitors | |
| Cannibalization check (multiple pages ranking for same KW) | |

---

## 7. Off-page SEO (authority, links, brand)

### 7.1 Backlink profile

(Ahrefs free / Moz / Semrush)

| Metric | Value | Notes |
|---|---|---|
| Domain Rating (Ahrefs) | / 100 | |
| Domain Authority (Moz) | / 100 | |
| Authority Score (Semrush) | / 100 | |
| Referring domains | | |
| Total backlinks | | |
| Dofollow / nofollow ratio | | |
| Toxic / spam score | | |
| New referring domains last 90 days | | |
| Lost referring domains last 90 days | | |

### 7.2 Anchor-text distribution

| Anchor type | % | Healthy range |
|---|---:|---|
| Branded ("jasnit", "jasnit.com") | | 40–60% |
| Naked URL | | 10–20% |
| Generic ("click here", "site") | | < 10% |
| Exact-match keyword | | < 5% |
| Partial-match keyword | | 10–20% |

### 7.3 Top backlinks by authority

| Source domain | DR | Page | Anchor |
|---|---:|---|---|
| | | | |

### 7.4 Citations / NAP (if local business)

- Name / Address / Phone consistent across:
  Google Business Profile, Bing Places, Apple Business Connect,
  Justdial, IndiaMART, Sulekha (or regional equivalents),
  industry directories.

### 7.5 Brand mentions (linked + unlinked)

- Unlinked mentions to convert into links: _list_
- Press / PR coverage: _list_
- Social profiles claimed and active:
  - [ ] Instagram
  - [ ] Facebook
  - [ ] LinkedIn
  - [ ] X / Twitter
  - [ ] YouTube
  - [ ] Pinterest
  - [ ] Threads

### 7.6 Competitor benchmark

| Competitor | DR | Ref. domains | Top KW | Why they outrank |
|---|---:|---:|---|---|
| | | | | |
| | | | | |
| | | | | |

---

## 8. 90-day action plan

Group findings into a prioritized roadmap. RICE = Reach × Impact × Confidence ÷ Effort.

### Sprint 1 — weeks 1–2 (quick wins, no-regret)
- [ ] Fix all missing `<title>` and meta description tags
- [ ] Compress hero images, add `width`/`height`, switch to AVIF
- [ ] Enable Brotli on the CDN
- [ ] Add Organization + WebSite JSON-LD
- [ ] Submit sitemap in GSC + Bing Webmaster Tools
- [ ] Fix top 5 broken internal links

### Sprint 2 — weeks 3–6 (structure & schema)
- [ ] Add BreadcrumbList on category/product pages
- [ ] Add Product + Offer schema with reviews
- [ ] Build /faq page with FAQPage schema
- [ ] Refactor render-blocking CSS (inline critical, defer rest)
- [ ] Audit and remove unused 3rd-party scripts
- [ ] Implement security headers (HSTS, CSP report-only, etc.)

### Sprint 3 — weeks 7–12 (content & authority)
- [ ] Publish 6–8 long-form answer-shaped articles targeting bottom-of-funnel keywords
- [ ] Internal-link refresh: every page reachable in ≤ 3 clicks from home
- [ ] Digital PR: 3 outreach campaigns to industry publications
- [ ] Reclaim top 20 unlinked brand mentions
- [ ] Set up monthly Search Console + Ahrefs review cadence

---

## 9. Appendix — measurement cadence

| Metric | Tool | Frequency |
|---|---|---|
| Core Web Vitals | PageSpeed Insights / CrUX | Weekly |
| Indexed pages | Search Console | Weekly |
| Organic traffic | GA4 + Search Console | Weekly |
| Keyword rankings | Ahrefs / Semrush | Weekly |
| Backlinks net change | Ahrefs | Monthly |
| Schema validity | Rich Results Test | After every release |
| Lighthouse CI on main pages | GitHub Actions | Every PR |
| Uptime | UptimeRobot / BetterStack | Continuous |
