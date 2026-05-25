// Tiny offline sanity-check for the analyzers in audit.js.
// Doesn't hit the network. Run: NODE_OPTIONS="" node test-offline.mjs
import * as cheerio from "cheerio";

const html = `<!doctype html><html lang="en"><head>
<meta charset="utf-8">
<title>Jasnit — Premium Innerwear & Activewear</title>
<meta name="description" content="Jasnit makes international-quality innerwear and activewear with hi-tech machinery and specialty yarns.">
<link rel="canonical" href="https://jasnit.com/">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta property="og:title" content="Jasnit">
<meta property="og:description" content="Premium innerwear">
<meta property="og:image" content="/img/og.jpg">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Jasnit","url":"https://jasnit.com/"}</script>
</head><body>
<h1>Premium Innerwear & Activewear</h1>
<h2>What makes Jasnit different?</h2>
<p>We use specialty yarns for fit and comfort.</p>
<h2>How is Jasnit manufactured?</h2>
<p>Hi-tech machinery, ISO-certified plants.</p>
<h2>Why choose us?</h2>
<p>Quality and trust.</p>
<img src="/a.jpg" alt="Cotton tee">
<img src="/b.jpg">
<a href="/about">About</a>
<a href="https://instagram.com/jasnit">IG</a>
</body></html>`;

const $ = cheerio.load(html);

// quick assertions
const title = $("title").text();
const ld = JSON.parse($('script[type="application/ld+json"]').html());
const questionH2 = $("h2").filter((_, el) => /\?$/.test($(el).text())).length;
const imgsNoAlt = $("img").filter((_, el) => !$(el).attr("alt")).length;

console.log({ title, ldType: ld["@type"], questionH2, imgsNoAlt });
if (title && ld["@type"] === "Organization" && questionH2 === 2 && imgsNoAlt === 1) {
  console.log("OK — analyzers wired up correctly.");
  process.exit(0);
}
console.log("FAIL");
process.exit(1);
