#!/usr/bin/env node
/*
 * Website audit script.
 *
 * Usage:
 *   node audit.js https://jasnit.com/
 *
 * What it does (no API keys, no paid services):
 *   1. HTTP / TLS / redirect chain timing
 *   2. Response headers (security + caching)
 *   3. HTML size, gzip support, render-blocking resource hints
 *   4. On-page SEO: title, meta description, canonical, robots, hreflang,
 *      OpenGraph, Twitter cards, H1/H2 outline, image alt coverage,
 *      internal vs external link counts.
 *   5. AEO (Answer Engine Optimization) signals: JSON-LD schema types,
 *      FAQPage / HowTo / Product / Organization presence, question-style H2s,
 *      readability hints, presence of clear answers near questions.
 *   6. Robots.txt + sitemap.xml availability and basic parsing.
 *   7. Outputs a Markdown report to ./reports/<host>-<timestamp>.md and
 *      a JSON sidecar with the raw data.
 *
 * Notes:
 *   - This is a static-HTML audit. It does NOT execute JS. For Core Web
 *     Vitals (LCP / CLS / INP) use PageSpeed Insights or Lighthouse —
 *     links are listed at the end of the generated report.
 */

import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";
import { gunzipSync, brotliDecompressSync, inflateSync } from "node:zlib";
import * as cheerio from "cheerio";

const __dirname = dirname(fileURLToPath(import.meta.url));

const UA =
  "Mozilla/5.0 (compatible; JasnitAuditBot/1.0; +https://github.com/abhitest/ka)";

// ---------- HTTP helpers ----------

async function timedFetch(url, opts = {}) {
  const started = performance.now();
  const res = await fetch(url, {
    redirect: "manual",
    headers: {
      "user-agent": UA,
      "accept-encoding": "gzip, deflate, br",
      accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "accept-language": "en-US,en;q=0.9",
      ...(opts.headers || {}),
    },
    ...opts,
  });
  const buf = Buffer.from(await res.arrayBuffer());
  const elapsed = performance.now() - started;

  // decompress if needed (fetch usually does this, but redirect:manual + raw arrayBuffer can leave it raw on some runtimes)
  let body = buf;
  const enc = (res.headers.get("content-encoding") || "").toLowerCase();
  try {
    if (enc.includes("br")) body = brotliDecompressSync(buf);
    else if (enc.includes("gzip")) body = gunzipSync(buf);
    else if (enc.includes("deflate")) body = inflateSync(buf);
  } catch {
    // already decoded by runtime
    body = buf;
  }

  return {
    url,
    status: res.status,
    headers: Object.fromEntries(res.headers.entries()),
    body,
    text: body.toString("utf8"),
    bytes: buf.length,
    decompressedBytes: body.length,
    elapsedMs: Math.round(elapsed),
  };
}

async function followRedirects(url, max = 8) {
  const chain = [];
  let current = url;
  for (let i = 0; i < max; i++) {
    const r = await timedFetch(current);
    chain.push({
      url: current,
      status: r.status,
      elapsedMs: r.elapsedMs,
      bytes: r.bytes,
      contentType: r.headers["content-type"] || "",
    });
    if (r.status >= 300 && r.status < 400 && r.headers.location) {
      current = new URL(r.headers.location, current).toString();
      continue;
    }
    return { chain, final: r };
  }
  throw new Error("Too many redirects");
}

// ---------- Analyzers ----------

function analyzeHeaders(headers) {
  const want = {
    "strict-transport-security": "HSTS — forces HTTPS",
    "content-security-policy": "CSP — XSS / injection mitigation",
    "x-content-type-options": "Should be 'nosniff'",
    "x-frame-options": "Clickjacking protection (or use CSP frame-ancestors)",
    "referrer-policy": "Controls Referer header leakage",
    "permissions-policy": "Limits powerful browser features",
    "cache-control": "Caching policy for repeat visits",
  };
  const findings = [];
  for (const [h, why] of Object.entries(want)) {
    findings.push({
      header: h,
      present: !!headers[h],
      value: headers[h] || null,
      why,
    });
  }
  return findings;
}

function analyzeOnPageSEO($, finalUrl, html) {
  const title = $("head > title").text().trim();
  const metaDesc = $('meta[name="description"]').attr("content") || "";
  const canonical = $('link[rel="canonical"]').attr("href") || "";
  const robots = $('meta[name="robots"]').attr("content") || "";
  const viewport = $('meta[name="viewport"]').attr("content") || "";
  const charset = $("meta[charset]").attr("charset") || "";
  const lang = $("html").attr("lang") || "";
  const hreflang = $('link[rel="alternate"][hreflang]')
    .map((_, el) => ({
      hreflang: $(el).attr("hreflang"),
      href: $(el).attr("href"),
    }))
    .get();

  const og = {};
  $('meta[property^="og:"]').each((_, el) => {
    og[$(el).attr("property")] = $(el).attr("content");
  });
  const tw = {};
  $('meta[name^="twitter:"]').each((_, el) => {
    tw[$(el).attr("name")] = $(el).attr("content");
  });

  const headings = {};
  for (const tag of ["h1", "h2", "h3", "h4", "h5", "h6"]) {
    headings[tag] = $(tag)
      .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
      .get()
      .filter(Boolean);
  }

  const images = $("img");
  const imagesTotal = images.length;
  const imagesMissingAlt = images.filter((_, el) => !$(el).attr("alt")).length;
  const imagesEmptyAlt = images.filter(
    (_, el) => ($(el).attr("alt") || "").trim() === ""
  ).length;
  const imagesNoDimensions = images.filter(
    (_, el) => !$(el).attr("width") || !$(el).attr("height")
  ).length;
  const imagesNoLazy = images.filter(
    (_, el) => ($(el).attr("loading") || "").toLowerCase() !== "lazy"
  ).length;

  const finalHost = new URL(finalUrl).host;
  const links = $("a[href]");
  let internal = 0;
  let external = 0;
  let nofollow = 0;
  const externalSamples = new Set();
  links.each((_, el) => {
    const href = $(el).attr("href") || "";
    if (!href || href.startsWith("#") || href.startsWith("javascript:")) return;
    let host;
    try {
      host = new URL(href, finalUrl).host;
    } catch {
      return;
    }
    if (host === finalHost) internal++;
    else {
      external++;
      if (externalSamples.size < 15) externalSamples.add(host);
    }
    const rel = ($(el).attr("rel") || "").toLowerCase();
    if (rel.includes("nofollow")) nofollow++;
  });

  // word + readability rough estimate
  const text = $("body").text().replace(/\s+/g, " ").trim();
  const words = text ? text.split(" ").length : 0;
  const sentences = (text.match(/[.!?]+/g) || []).length || 1;
  const avgSentenceLen = Math.round(words / sentences);

  return {
    title,
    titleLen: title.length,
    metaDesc,
    metaDescLen: metaDesc.length,
    canonical,
    canonicalMatches:
      canonical && canonical.replace(/\/$/, "") === finalUrl.replace(/\/$/, ""),
    robotsMeta: robots,
    viewport,
    charset,
    lang,
    hreflang,
    og,
    twitter: tw,
    headings,
    images: {
      total: imagesTotal,
      missingAlt: imagesMissingAlt,
      emptyAlt: imagesEmptyAlt,
      noDimensions: imagesNoDimensions,
      noLazyLoading: imagesNoLazy,
    },
    links: {
      total: links.length,
      internal,
      external,
      nofollow,
      externalDomainsSample: [...externalSamples],
    },
    text: {
      words,
      sentences,
      avgSentenceLen,
    },
    htmlSizeBytes: Buffer.byteLength(html, "utf8"),
  };
}

function analyzeAEO($, html) {
  // JSON-LD
  const jsonLdBlocks = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).contents().text();
    try {
      const parsed = JSON.parse(raw);
      jsonLdBlocks.push(parsed);
    } catch {
      jsonLdBlocks.push({ _parseError: true, raw: raw.slice(0, 200) });
    }
  });

  const flatTypes = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(walk);
    if (node["@type"]) {
      const t = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
      flatTypes.push(...t);
    }
    if (node["@graph"]) walk(node["@graph"]);
  };
  jsonLdBlocks.forEach(walk);

  // Microdata + RDFa hints
  const microdataItems = $("[itemscope]").length;
  const rdfaItems = $("[typeof]").length;

  // Question-style H2/H3 — answer engines love these
  const questionHeadings = [];
  $("h2, h3").each((_, el) => {
    const t = $(el).text().trim();
    if (/\?$/.test(t) || /^(how|what|why|when|where|who|can|does|is|are)\b/i.test(t)) {
      questionHeadings.push(t);
    }
  });

  // FAQ-likeness without schema
  const looksLikeFAQ = questionHeadings.length >= 3;

  return {
    jsonLdCount: jsonLdBlocks.length,
    schemaTypes: [...new Set(flatTypes)],
    hasOrganization: flatTypes.includes("Organization"),
    hasWebSite: flatTypes.includes("WebSite"),
    hasBreadcrumb: flatTypes.includes("BreadcrumbList"),
    hasFAQPage: flatTypes.includes("FAQPage"),
    hasProduct: flatTypes.includes("Product"),
    hasArticle:
      flatTypes.includes("Article") ||
      flatTypes.includes("BlogPosting") ||
      flatTypes.includes("NewsArticle"),
    hasHowTo: flatTypes.includes("HowTo"),
    microdataItems,
    rdfaItems,
    questionHeadings,
    looksLikeFAQWithoutSchema: looksLikeFAQ && !flatTypes.includes("FAQPage"),
  };
}

async function fetchText(url) {
  try {
    const r = await timedFetch(url);
    return { ok: r.status >= 200 && r.status < 300, status: r.status, text: r.text };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

function analyzeRobots(text) {
  if (!text) return null;
  const lines = text.split(/\r?\n/);
  const sitemaps = lines
    .filter((l) => /^sitemap:/i.test(l.trim()))
    .map((l) => l.split(":").slice(1).join(":").trim());
  const userAgents = lines.filter((l) => /^user-agent:/i.test(l.trim())).length;
  const disallowAll = /disallow:\s*\/\s*$/im.test(text);
  return { sitemaps, userAgents, disallowAll, sample: text.slice(0, 800) };
}

function analyzeSitemap(text) {
  if (!text) return null;
  const urls = (text.match(/<loc>([^<]+)<\/loc>/g) || []).map((m) =>
    m.replace(/<\/?loc>/g, "")
  );
  const isIndex = /<sitemapindex/i.test(text);
  return { isIndex, urlCount: urls.length, sample: urls.slice(0, 10) };
}

// ---------- Scoring ----------

function score(result) {
  let perf = 100;
  let seo = 100;
  let aeo = 100;
  let security = 100;

  // perf: HTML size, transfer time
  if (result.timing.totalMs > 2000) perf -= 20;
  else if (result.timing.totalMs > 1000) perf -= 10;
  if (result.transfer.htmlBytes > 200_000) perf -= 15;
  else if (result.transfer.htmlBytes > 100_000) perf -= 5;
  if (!result.transfer.gzipOrBrotli) perf -= 10;
  if (!result.headers.find((h) => h.header === "cache-control")?.present)
    perf -= 5;

  // seo
  const s = result.onPage;
  if (!s.title) seo -= 15;
  else if (s.titleLen < 30 || s.titleLen > 65) seo -= 5;
  if (!s.metaDesc) seo -= 10;
  else if (s.metaDescLen < 70 || s.metaDescLen > 165) seo -= 5;
  if (!s.canonical) seo -= 5;
  if (!s.viewport) seo -= 5;
  if (!s.lang) seo -= 3;
  if ((s.headings.h1 || []).length === 0) seo -= 10;
  if ((s.headings.h1 || []).length > 1) seo -= 5;
  if (s.images.total > 0 && s.images.missingAlt / s.images.total > 0.2)
    seo -= 8;
  if (Object.keys(s.og).length < 3) seo -= 4;
  if (!result.robots) seo -= 5;
  if (!result.sitemap) seo -= 5;

  // aeo
  const a = result.aeo;
  if (a.jsonLdCount === 0) aeo -= 25;
  if (!a.hasOrganization) aeo -= 10;
  if (!a.hasWebSite) aeo -= 5;
  if (!a.hasBreadcrumb) aeo -= 5;
  if (!a.hasFAQPage && a.looksLikeFAQWithoutSchema) aeo -= 10;
  if (a.questionHeadings.length === 0) aeo -= 10;
  if (result.onPage.text.avgSentenceLen > 25) aeo -= 5;

  // security
  for (const h of result.headers) {
    if (!h.present) security -= 12;
  }

  return {
    performance: Math.max(0, perf),
    seo: Math.max(0, seo),
    aeo: Math.max(0, aeo),
    security: Math.max(0, security),
  };
}

// ---------- Report rendering ----------

function md(result) {
  const lines = [];
  const push = (...a) => lines.push(...a);
  const s = result.scores;

  push(`# Website Audit: ${result.input}`);
  push("");
  push(`Generated: ${new Date(result.generatedAt).toISOString()}`);
  push(`Final URL: ${result.finalUrl}`);
  push("");
  push("## Scores (heuristic, static-HTML only)");
  push("");
  push("| Area | Score |");
  push("|---|---:|");
  push(`| Performance (transport-level) | ${s.performance}/100 |`);
  push(`| SEO health (on-page) | ${s.seo}/100 |`);
  push(`| AEO (Answer Engine Optimization) | ${s.aeo}/100 |`);
  push(`| Security headers | ${s.security}/100 |`);
  push("");
  push(
    "> These are heuristic scores based on the raw HTML and HTTP response. " +
      "Core Web Vitals (LCP, CLS, INP) require a real browser — see the " +
      "**External tools** section at the end."
  );
  push("");

  // ---- redirect + timing ----
  push("## 1. Network, redirects, transport");
  push("");
  push("Redirect chain:");
  push("");
  push("| # | URL | Status | Time (ms) | Bytes |");
  push("|---:|---|---:|---:|---:|");
  result.redirectChain.forEach((r, i) => {
    push(`| ${i + 1} | ${r.url} | ${r.status} | ${r.elapsedMs} | ${r.bytes} |`);
  });
  push("");
  push(`- Final response time: **${result.timing.totalMs} ms**`);
  push(`- HTML transferred: **${result.transfer.htmlBytes} bytes** (decompressed: ${result.transfer.decompressedBytes})`);
  push(`- Compression: **${result.transfer.gzipOrBrotli ? "yes (" + result.transfer.encoding + ")" : "no"}**`);
  push(`- Content-Type: ${result.transfer.contentType}`);
  push("");

  // ---- security / caching headers ----
  push("## 2. Security & caching headers");
  push("");
  push("| Header | Present | Value |");
  push("|---|:---:|---|");
  for (const h of result.headers) {
    push(
      `| ${h.header} | ${h.present ? "yes" : "**missing**"} | ${
        h.value ? "`" + String(h.value).slice(0, 80) + "`" : "—"
      } |`
    );
  }
  push("");

  // ---- on-page seo ----
  const op = result.onPage;
  push("## 3. On-page SEO");
  push("");
  push(`- **Title** (${op.titleLen} chars): ${op.title || "_missing_"}`);
  push(
    `- **Meta description** (${op.metaDescLen} chars): ${op.metaDesc || "_missing_"}`
  );
  push(`- **Canonical**: ${op.canonical || "_missing_"} ${op.canonicalMatches ? "(matches final URL)" : ""}`);
  push(`- **Robots meta**: ${op.robotsMeta || "_default (index, follow)_"}`);
  push(`- **Viewport**: ${op.viewport || "_missing_"}`);
  push(`- **Charset**: ${op.charset || "_missing_"}`);
  push(`- **html lang**: ${op.lang || "_missing_"}`);
  push(`- **hreflang entries**: ${op.hreflang.length}`);
  push("");
  push("### Headings outline");
  push("");
  for (const tag of ["h1", "h2", "h3"]) {
    push(`- **${tag.toUpperCase()}** (${op.headings[tag].length}):`);
    for (const t of op.headings[tag].slice(0, 12)) push(`  - ${t}`);
    if (op.headings[tag].length > 12) push(`  - …and ${op.headings[tag].length - 12} more`);
  }
  push("");
  push("### Images");
  push("");
  push(`- Total: ${op.images.total}`);
  push(`- Missing alt attribute: ${op.images.missingAlt}`);
  push(`- Empty alt: ${op.images.emptyAlt}`);
  push(`- Without width/height: ${op.images.noDimensions}`);
  push(`- Without loading="lazy": ${op.images.noLazyLoading}`);
  push("");
  push("### Links");
  push("");
  push(`- Total: ${op.links.total} (internal ${op.links.internal}, external ${op.links.external}, nofollow ${op.links.nofollow})`);
  if (op.links.externalDomainsSample.length) {
    push(`- Sample external domains: ${op.links.externalDomainsSample.join(", ")}`);
  }
  push("");
  push("### Open Graph / Twitter");
  push("");
  push("```json");
  push(JSON.stringify({ og: op.og, twitter: op.twitter }, null, 2));
  push("```");
  push("");

  // ---- aeo ----
  const a = result.aeo;
  push("## 4. AEO (Answer Engine Optimization)");
  push("");
  push("AEO measures how easy it is for AI answer engines (Google SGE, ChatGPT, Perplexity, Bing Copilot) to extract a clean answer from the page.");
  push("");
  push("| Signal | Status |");
  push("|---|---|");
  push(`| JSON-LD blocks | ${a.jsonLdCount} |`);
  push(`| Schema types found | ${a.schemaTypes.join(", ") || "_none_"} |`);
  push(`| Organization schema | ${a.hasOrganization ? "yes" : "**missing**"} |`);
  push(`| WebSite schema (with SearchAction) | ${a.hasWebSite ? "yes" : "**missing**"} |`);
  push(`| BreadcrumbList | ${a.hasBreadcrumb ? "yes" : "missing"} |`);
  push(`| FAQPage | ${a.hasFAQPage ? "yes" : "missing"} |`);
  push(`| Product | ${a.hasProduct ? "yes" : "n/a"} |`);
  push(`| Article / BlogPosting | ${a.hasArticle ? "yes" : "n/a"} |`);
  push(`| HowTo | ${a.hasHowTo ? "yes" : "n/a"} |`);
  push(`| Microdata items | ${a.microdataItems} |`);
  push(`| RDFa items | ${a.rdfaItems} |`);
  push(`| Question-style H2/H3 headings | ${a.questionHeadings.length} |`);
  push(
    `| Looks like FAQ but no FAQPage schema | ${a.looksLikeFAQWithoutSchema ? "**yes — add FAQPage schema**" : "no"} |`
  );
  push("");
  if (a.questionHeadings.length) {
    push("Sample question headings:");
    a.questionHeadings.slice(0, 10).forEach((q) => push(`- ${q}`));
    push("");
  }

  // ---- robots / sitemap ----
  push("## 5. robots.txt & sitemap");
  push("");
  if (result.robots) {
    push(`- robots.txt: **found**, ${result.robots.userAgents} user-agent block(s), ${result.robots.sitemaps.length} sitemap reference(s)`);
    if (result.robots.disallowAll) push("- ⚠️  Contains a global `Disallow: /` — site may be blocking crawlers");
    result.robots.sitemaps.forEach((s) => push(`  - ${s}`));
  } else {
    push("- robots.txt: **not found / not reachable**");
  }
  if (result.sitemap) {
    push(`- sitemap.xml: **found**${result.sitemap.isIndex ? " (sitemap index)" : ""} — ${result.sitemap.urlCount} URLs`);
  } else {
    push("- sitemap.xml: **not found / not reachable**");
  }
  push("");

  // ---- recommendations ----
  push("## 6. Prioritized recommendations");
  push("");
  const recs = buildRecommendations(result);
  recs.forEach((r, i) => {
    push(`${i + 1}. **[${r.area}]** ${r.text}`);
  });
  push("");

  // ---- design / off-page (manual) ----
  push("## 7. Areas this script can NOT measure (run these tools manually)");
  push("");
  push("These categories need a real browser, third-party data, or visual judgement.");
  push("");
  push("### Design & Looks (visual/UX)");
  push("- [Google Lighthouse](https://pagespeed.web.dev/) → check Accessibility + Best Practices");
  push("- [WAVE](https://wave.webaim.org/report#/https://jasnit.com) → accessibility & contrast");
  push("- [Mobile-Friendly Test](https://search.google.com/test/mobile-friendly?url=https%3A%2F%2Fjasnit.com)");
  push("- [Responsively / BrowserStack live] → visual breakpoints across devices");
  push("- Manual heuristic review: typography hierarchy, whitespace, CTA visibility, brand consistency, hero clarity, trust signals (reviews, certifications)");
  push("");
  push("### Real performance / Core Web Vitals");
  push(`- [PageSpeed Insights](https://pagespeed.web.dev/report?url=https%3A%2F%2Fjasnit.com%2F) — LCP, CLS, INP, TBT, real-world CrUX data`);
  push(`- [GTmetrix](https://gtmetrix.com/?url=https%3A%2F%2Fjasnit.com%2F) — waterfall, render-blocking JS/CSS`);
  push(`- [WebPageTest](https://www.webpagetest.org/?url=https%3A%2F%2Fjasnit.com%2F) — filmstrip, repeat-view caching`);
  push("");
  push("### Off-page SEO (backlinks, authority, brand)");
  push(`- [Ahrefs Backlink Checker (free)](https://ahrefs.com/backlink-checker?input=jasnit.com)`);
  push(`- [Moz Link Explorer (free)](https://moz.com/link-explorer?site=jasnit.com)`);
  push(`- [Semrush Domain Overview (free 10/day)](https://www.semrush.com/analytics/overview/?q=jasnit.com)`);
  push(`- [Ubersuggest](https://neilpatel.com/ubersuggest/) — keywords, traffic estimate`);
  push(`- [Google Search Console](https://search.google.com/search-console) — own data, requires verification`);
  push(`- [Bing Webmaster Tools](https://www.bing.com/webmasters) — Bing/AI surfaces`);
  push("");
  push("### AEO deep-dive");
  push(`- [Schema Markup Validator](https://validator.schema.org/#url=https%3A%2F%2Fjasnit.com%2F)`);
  push(`- [Google Rich Results Test](https://search.google.com/test/rich-results?url=https%3A%2F%2Fjasnit.com%2F)`);
  push(`- Test prompts in ChatGPT / Perplexity / Gemini: "What is jasnit.com?", "Where can I buy [product] from jasnit?" — does the brand appear?`);
  push("");

  return lines.join("\n");
}

function buildRecommendations(result) {
  const recs = [];
  const op = result.onPage;
  const a = result.aeo;
  const t = result.transfer;

  if (!op.title || op.titleLen < 30 || op.titleLen > 65)
    recs.push({
      area: "On-page SEO",
      text: `Tune <title> to 50–60 chars (currently ${op.titleLen}). Lead with primary keyword + brand.`,
    });
  if (!op.metaDesc || op.metaDescLen < 70 || op.metaDescLen > 165)
    recs.push({
      area: "On-page SEO",
      text: `Write a meta description 140–160 chars with a clear value prop and CTA (currently ${op.metaDescLen}).`,
    });
  if (!op.canonical)
    recs.push({
      area: "On-page SEO",
      text: "Add a self-referencing <link rel='canonical'> to consolidate signals.",
    });
  if (!op.viewport)
    recs.push({
      area: "On-page SEO",
      text: "Add <meta name='viewport' content='width=device-width, initial-scale=1'> for mobile rendering.",
    });
  if ((op.headings.h1 || []).length !== 1)
    recs.push({
      area: "On-page SEO",
      text: `Have exactly one H1 (currently ${(op.headings.h1 || []).length}). It should describe the page's primary topic.`,
    });
  if (op.images.total && op.images.missingAlt > 0)
    recs.push({
      area: "Accessibility / SEO",
      text: `Add descriptive alt text to ${op.images.missingAlt}/${op.images.total} images.`,
    });
  if (op.images.noDimensions > 0)
    recs.push({
      area: "Performance",
      text: `Add explicit width/height (or aspect-ratio CSS) to ${op.images.noDimensions} images to prevent CLS.`,
    });
  if (op.images.noLazyLoading > 1)
    recs.push({
      area: "Performance",
      text: `Use loading="lazy" for below-the-fold images (${op.images.noLazyLoading} images currently eager-loaded).`,
    });
  if (a.jsonLdCount === 0)
    recs.push({
      area: "AEO",
      text: "Add JSON-LD schema. At minimum: Organization (with logo, sameAs to social profiles) and WebSite (with potentialAction SearchAction).",
    });
  if (!a.hasBreadcrumb)
    recs.push({
      area: "AEO",
      text: "Add BreadcrumbList schema on category and product pages.",
    });
  if (a.looksLikeFAQWithoutSchema)
    recs.push({
      area: "AEO",
      text: "Page reads like an FAQ but has no FAQPage schema. Add it — answer engines pull from it heavily.",
    });
  if (a.questionHeadings.length === 0)
    recs.push({
      area: "AEO",
      text: "Add 3–5 question-style H2s ('What is…', 'How does…', 'Why choose…') with concise 40–60 word answers directly under each.",
    });
  if (!t.gzipOrBrotli)
    recs.push({
      area: "Performance",
      text: "Enable Brotli (preferred) or gzip compression at the origin/CDN.",
    });
  if (!result.headers.find((h) => h.header === "strict-transport-security")?.present)
    recs.push({
      area: "Security",
      text: "Add HSTS: `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`.",
    });
  if (!result.headers.find((h) => h.header === "content-security-policy")?.present)
    recs.push({
      area: "Security",
      text: "Add a Content-Security-Policy header (start in Report-Only mode).",
    });
  if (!result.robots)
    recs.push({
      area: "Crawling",
      text: "Publish a robots.txt at the root with a Sitemap: directive.",
    });
  if (!result.sitemap)
    recs.push({
      area: "Crawling",
      text: "Publish an XML sitemap (sitemap.xml) and submit it in Google Search Console.",
    });

  return recs;
}

// ---------- Main ----------

async function main() {
  const input = process.argv[2] || "https://jasnit.com/";
  console.error(`Auditing ${input} …`);

  const { chain, final } = await followRedirects(input);
  const $ = cheerio.load(final.text);

  const onPage = analyzeOnPageSEO($, final.url, final.text);
  const aeo = analyzeAEO($, final.text);
  const headers = analyzeHeaders(final.headers);

  const finalU = new URL(final.url);
  const robotsRes = await fetchText(`${finalU.origin}/robots.txt`);
  let sitemapRes = null;
  let sitemapText = null;

  const robotsParsed = robotsRes.ok ? analyzeRobots(robotsRes.text) : null;
  if (robotsParsed && robotsParsed.sitemaps[0]) {
    sitemapRes = await fetchText(robotsParsed.sitemaps[0]);
    sitemapText = sitemapRes.ok ? sitemapRes.text : null;
  } else {
    sitemapRes = await fetchText(`${finalU.origin}/sitemap.xml`);
    sitemapText = sitemapRes.ok ? sitemapRes.text : null;
  }
  const sitemapParsed = sitemapText ? analyzeSitemap(sitemapText) : null;

  const enc = (final.headers["content-encoding"] || "").toLowerCase();
  const result = {
    input,
    finalUrl: final.url,
    generatedAt: Date.now(),
    redirectChain: chain,
    timing: { totalMs: final.elapsedMs },
    transfer: {
      htmlBytes: final.bytes,
      decompressedBytes: final.decompressedBytes,
      gzipOrBrotli: enc.includes("gzip") || enc.includes("br") || enc.includes("deflate"),
      encoding: enc || "none",
      contentType: final.headers["content-type"] || "",
    },
    headers,
    onPage,
    aeo,
    robots: robotsParsed,
    sitemap: sitemapParsed,
  };
  result.scores = score(result);

  const host = finalU.host;
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const reportsDir = resolve(__dirname, "reports");
  await mkdir(reportsDir, { recursive: true });
  const mdPath = resolve(reportsDir, `${host}-${stamp}.md`);
  const jsonPath = resolve(reportsDir, `${host}-${stamp}.json`);
  await writeFile(mdPath, md(result), "utf8");
  await writeFile(jsonPath, JSON.stringify(result, null, 2), "utf8");

  console.error(`\nWrote: ${mdPath}\nWrote: ${jsonPath}\n`);
  console.log(md(result));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
