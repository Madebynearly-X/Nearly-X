import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const productionOrigin = "https://nearly-x.co.za";
const pages = [
  ["index.html", "/"],
  ["landing-pages.html", "/landing-pages"],
  ["business-websites.html", "/business-websites"],
  ["website-care.html", "/website-care"],
  ["digital-presence.html", "/digital-presence"],
  ["pricing.html", "/pricing"],
  ["process.html", "/process"],
  ["contact.html", "/contact"],
  ["privacy.html", "/privacy"],
  ["concept-demos.html", "/concept-demos"],
  ["insights/index.html", "/insights/"],
  ["insights/website-cost-south-africa.html", "/insights/website-cost-south-africa"],
  ["insights/landing-page-vs-business-website.html", "/insights/landing-page-vs-business-website"],
  ["insights/monthly-vs-upfront-payments.html", "/insights/monthly-vs-upfront-payments"],
];
const servicePages = new Set([
  "business-websites.html",
  "landing-pages.html",
  "website-care.html",
  "digital-presence.html",
]);
const articlePages = new Set([
  "insights/website-cost-south-africa.html",
  "insights/landing-page-vs-business-website.html",
  "insights/monthly-vs-upfront-payments.html",
]);
const insightsHub = "insights/index.html";
const publicationDate = "2026-11-30";

assert.equal(articlePages.size, 3, "all three Insights articles must be covered");

function getMetaContent(markup, selector) {
  const match = markup.match(selector);
  assert.ok(match, `missing metadata matching ${selector}`);
  return match[1];
}

test("indexable public pages have unique metadata, canonical URLs, and one primary heading", async () => {
  const titles = new Set();
  const descriptions = new Set();
  let serviceBlocksFound = 0;

  for (const [filename, route] of pages) {
    const markup = await readFile(new URL(`../${filename}`, import.meta.url), "utf8");
    const head = markup.split("</head>")[0];
    const title = getMetaContent(head, /<title>([^<]+)<\/title>/i);
    const description = getMetaContent(head, /<meta\s+name="description"\s+content="([^"]+)"/i);
    const canonical = getMetaContent(head, /<link\s+rel="canonical"\s+href="([^"]+)"/i);
    const expectedUrl = `${productionOrigin}${route}`;

    assert.ok(!titles.has(title), `duplicate title: ${title}`);
    assert.ok(!descriptions.has(description), `duplicate description: ${description}`);
    titles.add(title);
    descriptions.add(description);
    assert.equal(canonical, expectedUrl, `${filename} canonical`);
    assert.equal(getMetaContent(head, /<meta\s+property="og:title"\s+content="([^"]+)"/i), title);
    assert.equal(getMetaContent(head, /<meta\s+property="og:description"\s+content="([^"]+)"/i), description);
    assert.equal(getMetaContent(head, /<meta\s+property="og:url"\s+content="([^"]+)"/i), expectedUrl);
    assert.equal(getMetaContent(head, /<meta\s+name="twitter:title"\s+content="([^"]+)"/i), title);
    assert.equal(getMetaContent(head, /<meta\s+name="twitter:description"\s+content="([^"]+)"/i), description);
    assert.equal((markup.match(/<h1(?:\s[^>]*)?>/gi) ?? []).length, 1, `${filename} primary heading`);
    assert.doesNotMatch(head, /nearly-x\.pages\.dev/i, `${filename} legacy domain in metadata`);

    const ogImage = getMetaContent(head, /<meta\s+property="og:image"\s+content="([^"]+)"/i);
    const twitterImage = getMetaContent(head, /<meta\s+name="twitter:image"\s+content="([^"]+)"/i);
    assert.equal(ogImage, `${productionOrigin}/og-card.png`);
    assert.equal(twitterImage, ogImage);

    const jsonLdBlocks = [...head.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
    if (filename === "index.html" || servicePages.has(filename) || filename === insightsHub || articlePages.has(filename)) {
      assert.equal(jsonLdBlocks.length, 1, `${filename} structured-data block count`);
    } else {
      assert.equal(jsonLdBlocks.length, 0, `${filename} unexpected structured-data block`);
    }

    for (const block of jsonLdBlocks) {
      const structuredData = JSON.parse(block[1]);
      assert.equal(structuredData["@context"], "https://schema.org", `${filename} JSON-LD context`);
      if (servicePages.has(filename)) {
        serviceBlocksFound += 1;
        assert.equal(structuredData["@type"], "Service", `${filename} structured-data type`);
        assert.equal(structuredData["@id"], `${expectedUrl}#service`, `${filename} service identifier`);
        assert.equal(structuredData.provider["@id"], `${productionOrigin}/#organization`);
      }
      if (filename === insightsHub) {
        assert.equal(structuredData["@type"], "CollectionPage");
        assert.equal(structuredData["@id"], `${productionOrigin}/insights/#page`);
        assert.equal(structuredData.url, `${productionOrigin}/insights/`);
        assert.equal(structuredData.mainEntity["@type"], "ItemList");
        assert.equal(structuredData.mainEntity.itemListElement.length, 3);
      }
      if (articlePages.has(filename)) {
        assert.equal(structuredData["@context"], "https://schema.org");
        const graphTypes = structuredData["@graph"].map((entity) => entity["@type"]);
        assert.ok(graphTypes.includes("BlogPosting"), `${filename} BlogPosting`);
        assert.ok(graphTypes.includes("BreadcrumbList"), `${filename} BreadcrumbList`);
        const article = structuredData["@graph"].find((entity) => entity["@type"] === "BlogPosting");
        assert.equal(article["@id"], `${expectedUrl}#article`);
        assert.equal(article.author["@id"], `${productionOrigin}/#organization`);
        assert.equal(article.publisher["@id"], `${productionOrigin}/#organization`);
        assert.equal(article.datePublished, publicationDate);
        assert.equal(article.dateModified, publicationDate);
        assert.match(markup, /30 November 2026/);
      }
    }
    if (filename === "index.html") {
      const graph = JSON.parse(jsonLdBlocks[0][1])["@graph"];
      const organizations = graph.filter((entity) => entity["@type"] === "Organization");
      const websites = graph.filter((entity) => entity["@type"] === "WebSite");
      assert.equal(organizations.length, 1);
      assert.equal(websites.length, 1);
      assert.equal(organizations[0]["@id"], `${productionOrigin}/#organization`);
      assert.equal(websites[0]["@id"], `${productionOrigin}/#website`);
      assert.ok(organizations[0].areaServed.includes("South Africa"));
      assert.deepEqual(organizations[0].address, {
        "@type": "PostalAddress",
        addressLocality: "Pretoria",
        addressRegion: "Gauteng",
        addressCountry: "ZA",
      });
      assert.match(head, /<meta\s+name="google-site-verification"\s+content="[^"]+"/i);
    }
  }
  assert.equal(serviceBlocksFound, 4);
});

test("sitemap is valid, canonical, and excludes private and non-indexable routes", async () => {
  const sitemap = await readFile(new URL("../sitemap.xml", import.meta.url), "utf8");
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">[\s\S]*<\/urlset>\s*$/);

  const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const expectedUrls = pages.map(([, route]) => `${productionOrigin}${route}`).sort();
  assert.equal(sitemapUrls.length, pages.length);
  assert.equal(new Set(sitemapUrls).size, sitemapUrls.length);
  assert.deepEqual(sitemapUrls.sort(), expectedUrls);
  assert.doesNotMatch(sitemap, /<lastmod>/i);
  for (const url of sitemapUrls) {
    assert.equal(new URL(url).origin, productionOrigin);
    assert.doesNotMatch(url, /(?:dashboard|client-login|client-portal|thanks|404|\/api)(?:\/|\.|$)/i);
  }

  const robots = await readFile(new URL("../robots.txt", import.meta.url), "utf8");
  assert.match(robots, /^User-agent:\s+\*\s*$/m);
  assert.match(robots, new RegExp(`^Sitemap:\\s+${productionOrigin}/sitemap\\.xml\\s*$`, "m"));
});

test("private, confirmation, and error pages retain noindex directives and stay out of the sitemap", async () => {
  for (const filename of ["dashboard.html", "client-login.html", "client-portal.html", "thanks.html", "404.html"]) {
    const markup = await readFile(new URL(`../${filename}`, import.meta.url), "utf8");
    const robots = getMetaContent(markup, /<meta\s+name="robots"\s+content="([^"]+)"/i);
    assert.match(robots, /noindex/i, filename);
    assert.doesNotMatch(markup.split("</head>")[0], /nearly-x\.pages\.dev/i, `${filename} legacy domain in metadata`);
  }

  const sitemap = await readFile(new URL("../sitemap.xml", import.meta.url), "utf8");
  assert.doesNotMatch(sitemap, /(?:dashboard|client-login|client-portal|thanks|404)(?:\.html|\/|<)/i);
});

test("concept catalogue cards use section-level headings under the page heading", async () => {
  const markup = await readFile(new URL("../concept-demos.html", import.meta.url), "utf8");
  const cards = [...markup.matchAll(/<div class="concept-copy">([\s\S]*?)<\/div>/g)];
  assert.equal(cards.length, 3);
  for (const [, card] of cards) {
    assert.match(card, /<h2>[^<]+<\/h2>/);
    assert.doesNotMatch(card, /<h[3-6](?:\s|>)/i);
  }
});

test("social sharing image exists and is a PNG asset", async () => {
  const image = await readFile(new URL("../og-card.png", import.meta.url));
  assert.deepEqual([...image.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
});

test("Insights layout handles tablet navigation, narrow tables, and reduced motion", async () => {
  const sharedStyles = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const insightsStyles = await readFile(new URL("../insights.css", import.meta.url), "utf8");
  assert.match(sharedStyles, /@media\s*\(min-width:\s*801px\)\s*and\s*\(max-width:\s*1100px\)/);
  assert.match(insightsStyles, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.insight-card:hover\s*\{\s*transform:\s*none;/);
  assert.match(insightsStyles, /\.article-body table\s*\{[^}]*overflow-x:\s*auto/);

  for (const filename of ["index.html", insightsHub, ...articlePages]) {
    const markup = await readFile(new URL(`../${filename}`, import.meta.url), "utf8");
    assert.match(markup, /styles\.css\?v=7/, `${filename} shared stylesheet version`);
    assert.match(markup, /insights\.css\?v=2/, `${filename} editorial stylesheet version`);
  }
});
