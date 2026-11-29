# SEO Phase 1 — domain and on-page launch checklist

## Baseline and scope

The preferred public origin is `https://nearly-x.co.za`. This change updates public-page search and sharing metadata, structured data, the sitemap, robots declaration, and current website guidance. It does not configure Cloudflare, change application routes, alter the enquiry flow, or deploy the site.

Baseline findings:

- The site already had page-specific titles and descriptions, but canonical, Open Graph and sitemap URLs used `nearly-x.pages.dev`.
- Social metadata was incomplete or inconsistent between pages. It now uses the page title/description, canonical URL, and the shared `og-card.png` asset.
- The homepage now has `Organization` and `WebSite` JSON-LD; four service pages have factual `Service` JSON-LD. The concept gallery remains described as fictional concept work, not client projects.
- The sitemap already contained the ten intended public pages and omitted private, confirmation, and error pages. It now lists those same routes on the preferred domain and has no invented `lastmod` values.
- `robots.txt` allows crawling and now names the new sitemap. Private pages retain `noindex`; robots directives are not access control.
- The existing Google verification token was preserved.
- Local source checks and HTTP availability checks do not measure Core Web Vitals. No Lighthouse, PageSpeed Insights, or browser performance run is claimed here.
- On 2026-11-29, HTTP checks returned `200` for the new-domain pages, sitemap, robots file, and social image. The live homepage still served `pages.dev` canonical/Open Graph URLs, and the old hostname returned `200` without redirecting. The repository changes are therefore not live yet; complete an authorized deployment and the redirect configuration before treating the migration as active.

The keyword targets below are proposed search intent, not measured search volume or ranking promises.

## Page targets and metadata

| Page | Proposed search intent | Title | Description |
| --- | --- | --- | --- |
| [Homepage](../index.html) | Web design South Africa | Web Design South Africa \| NEARLY Studio | NEARLY Studio designs mobile-first landing pages and business websites for South African businesses, with clear scope and a straightforward route to enquiries. |
| [Business websites](../business-websites.html) | Small business website design South Africa | Small Business Website Design South Africa \| NEARLY Studio | Small business website design in South Africa, with a mobile-first layout, clear scope and a straightforward process. Starter websites from R4,500. |
| [Landing pages](../landing-pages.html) | Landing page design South Africa | Landing Page Design South Africa \| NEARLY Studio | Landing page design for South African businesses. Clear messaging, mobile-first layouts and a simple route to enquiries. Projects from R2,500. |
| [Pricing](../pricing.html) | Website design prices South Africa | Website Design Prices South Africa \| NEARLY Studio | Compare website design prices in South Africa, including once-off builds and 3- or 6-month plans. See what is included before requesting a quote. |
| [Website care](../website-care.html) | Website maintenance South Africa | Website Maintenance South Africa \| NEARLY Studio | Website maintenance for South African small businesses: WordPress updates, monthly backups, basic security checks and small updates from R500/month. |
| [Digital presence](../digital-presence.html) | Digital presence services for small businesses | Digital Presence Support for Small Businesses \| NEARLY Studio | Digital presence support for small businesses: Google Business Profile and WhatsApp Business setup, contact-pathway checks and practical guidance. |
| [Concept demos](../concept-demos.html) | Web design portfolio and website examples | Web Design Portfolio and Website Examples \| NEARLY Studio | Explore NEARLY Studio's illustrative web design portfolio: four fictional website examples for home services, wellness, creative studios and live events. |
| [Process](../process.html) | Website design process | Website Design Process \| NEARLY Studio | See the NEARLY Studio website design process, from clarifying scope to design, testing, launch and handover. |
| [Contact](../contact.html) | Website design quotes South Africa | Website Design Quotes South Africa \| NEARLY Studio | Request a website design quote from NEARLY Studio. Share your goals for a landing page, business website or ongoing website care. |
| [Privacy](../privacy.html) | Privacy notice | Privacy Notice \| NEARLY Studio | Read how NEARLY Studio collects, uses and protects information submitted through the website enquiry form. |

Titles and descriptions are not guarantees that Google will display the supplied text unchanged. Keep visible page copy, heading hierarchy, internal links, and image alternatives accurate as the site evolves; do not add keywords unnaturally or represent concept demos as client work.

## Domain migration and Cloudflare checklist

No remote configuration has been changed. Complete these items in the owner-controlled Cloudflare account:

1. In **Workers & Pages → nearly-x → Custom domains**, confirm `nearly-x.co.za` is attached to the Pages project and active over HTTPS. For an apex domain, Cloudflare documents that the zone must be on the account and its nameservers configured; do not rely on a manually created CNAME alone.
2. Verify the deployed homepage and every sitemap route on the new hostname. Confirm TLS, assets, forms, and expected status codes before redirecting the old host.
3. Configure path-preserving permanent redirects from the exact legacy production hostname `nearly-x.pages.dev` to `https://nearly-x.co.za`, preserving the path and query string. Do not match all `*.pages.dev` hosts or preview deployments. Do not redirect the new hostname to itself.
4. Cloudflare Pages `_redirects` supports path redirects but not domain-level redirects. A Cloudflare Redirect Rule requires the incoming hostname to be proxied in a zone; the provider-owned `pages.dev` hostname is not an ordinary domain in the site's zone. For this host, use a root `functions/_middleware.js` (which Cloudflare documents as running in front of static assets as well as Functions) or another layer that actually receives the legacy request. An exact-host middleware can follow this pattern:

   ```js
   export async function onRequest(context) {
     const { request } = context;
     const url = new URL(request.url);
     if (url.hostname !== "nearly-x.pages.dev" || !["GET", "HEAD"].includes(request.method)) {
       return context.next();
     }
     const destination = new URL(`${url.pathname}${url.search}`, "https://nearly-x.co.za");
     return Response.redirect(destination, 301);
   }
   ```

   Test with a temporary `302` first, then use `301` once the mapping is confirmed. This exact hostname check avoids redirecting preview deployments; the method guard avoids redirecting enquiry/API `POST` requests; constructing the destination from the path and query preserves both without carrying the old host. Ensure protected destination paths are covered by Access before activating it.
5. Test representative legacy URLs (`/`, `/contact`, `/concept-demos`, a query-string URL, and a private path) for one permanent redirect to the matching new URL, with no loops, chain, preview impact, or loss of enquiry/API behavior. Keep the legacy host and redirects available for at least a year where possible and update external links you control.
6. Add `nearly-x.co.za` to the Turnstile widget's allowed hostnames and verify Siteverify accepts the new hostname. Keep `nearly-x.pages.dev` allowed only while it can still receive legitimate form submissions. Do not expose or change secrets as part of this SEO task.
7. Protect `/dashboard.html` and `/api/leads-summary` on the new hostname with Cloudflare Access and confirm the API still verifies the Access JWT. If the old host remains reachable before redirect or retirement, protect those paths there too. Keep the public pages public.
8. Review any other hostname allowlists or OAuth/integration callback settings that the business actually uses. This repository review did not make changes to remote settings.

Do not use `robots.txt` to hide private pages. Keep authentication and Access enforcement independent of indexing directives.

### Domain references deliberately not migrated in this change

The remaining references are operational or historical, not public canonical metadata:

- The [Agent integration guide](./INTEGRATION.md), `/agent` dashboard, migration seed, and Agent tests still use the old website URL in generated-content defaults or fixtures. Agent functionality was explicitly out of scope; migrate those defaults in a separate reviewed change before relying on generated links.
- [Platform setup history](./PLATFORM-SETUP-HISTORY.md) and [repository findings](./REPO-FINDINGS.md) are historical snapshots and were left intact.
- [Deployment status](./DEPLOYMENT_STATUS.md) is a legacy operations record and was left intact; use the current [Admin API guide](./ADMIN_API.md) for updated host examples. Treat old deployment instructions as historical, not as confirmation of the current production setup.
- `src/App.tsx` is an unreferenced, unbuilt prototype in this static-site repository; its comments still name the prior hostname. `CHANGES.patch`, `motion-update.patch`, and `nearly-motion.patch` are retained patch/history artifacts. They were not changed.
- The README retains the old hostname only where it explains legacy-host Access and the temporary Turnstile allowance during migration.

All changed public page metadata, current launch-post examples, current Admin API examples, sitemap URLs, and the active business website reference use `nearly-x.co.za`.

## Structured data

The homepage's JSON-LD graph uses stable `https://nearly-x.co.za/#organization` and `https://nearly-x.co.za/#website` identifiers. The business specification identifies Pretoria as NEARLY's location, and the platform setup handoff specifies Pretoria, Gauteng, South Africa; the schema uses only those locality-level fields and does not invent a street address. The Organization details are limited to the business name, existing contact information, service area, and already-published starting prices. The business and service pages reference that Organization and describe services shown on the site.

No review, rating, opening hours, street address, client project, or performance claim was added. Validate the deployed structured data with Google's Rich Results Test and Schema Markup Validator after deployment; valid JSON alone does not guarantee a rich result.

## Sitemap, robots, and noindex

The sitemap contains the ten canonical public routes, all on the HTTPS preferred domain. It omits dashboard, client login/portal, enquiry confirmation, API, and error routes. It has no `lastmod` dates because no reliable per-page publication/update dates are maintained. The robots declaration points to the new sitemap. Existing noindex directives on dashboard, login, portal, confirmation, and 404 pages are preserved.

After deployment, fetch `/robots.txt` and `/sitemap.xml` from the production origin and confirm each sitemap location returns its canonical page without a redirect to another hostname.

## Search Console and indexing launch

1. Add and verify a Google Search Console **Domain property** for `nearly-x.co.za` using its DNS TXT record. Keep the existing HTML verification token in the homepage; do not replace it.
2. Verify the old Pages hostname property if it was previously set up and remains available to the owner. Check both old and new properties during migration.
3. Once the new domain is live, test representative pages with URL Inspection: live-test the URL, confirm crawl access and the user-declared canonical, then request indexing for priority pages. Indexing requests are not guarantees.
4. Submit `https://nearly-x.co.za/sitemap.xml` in the new property's Sitemaps report. Review processing errors and indexed-page counts.
5. Check canonical selection, crawl and indexing reports, and query/page performance over time. Do not interpret an initial lack of data as zero traffic or a guaranteed indexing failure.
6. Use Search Console's Change of Address tool only if its current eligibility requirements are met. Google requires verified old and new domain-level properties and recommends permanent redirects first. Because `nearly-x.pages.dev` is provider-owned, the owner may not be able to verify it as a domain property; if the tool rejects the source property, do not claim the move there—retain redirects, canonical signals, sitemap submission, and monitoring instead.

## Bing and local presence

- Add and verify the site in [Bing Webmaster Tools](https://www.bing.com/webmasters/about); submit the same new-domain sitemap and review crawl/indexing diagnostics.
- Create or update a Google Business Profile only if the business meets Google's current eligibility rules for in-person customer contact or service-area businesses. Do not invent a storefront or expose a residential address that should be hidden. The profile's public details must match the actual business.

## Performance and mobile checks

No Core Web Vitals or browser screenshots were collected for this phase. Run [PageSpeed Insights](https://pagespeed.web.dev/) for the homepage, service pages, pricing, and contact page on mobile and desktop after the production deployment. Record actual LCP, INP, CLS, and test date before making performance claims.

Source inspection found responsive breakpoints and reduced-motion handling in the existing stylesheet, lazy-loaded homepage concept imagery with intrinsic dimensions, and Google Fonts imported from CSS. These observations are not performance measurements. Prioritise fixes only after field data or repeatable lab evidence identifies an issue; retest mobile navigation, image loading, form usability, horizontal overflow, and both saved themes in a real browser.

## NEARLY Insights

The NEARLY Insights resource centre is part of the public sitemap and uses the same canonical domain, shared theme, navigation, typography and footer as the service pages. Cloudflare Pages serves the hub at `https://nearly-x.co.za/insights/` because the directory's `index.html` resolves to the trailing-slash directory route. Article files resolve to extensionless routes:

- `https://nearly-x.co.za/insights/website-cost-south-africa`
- `https://nearly-x.co.za/insights/landing-page-vs-business-website`
- `https://nearly-x.co.za/insights/monthly-vs-upfront-payments`

The articles use the actual South African publication date of 2026-11-30, Organization-author attribution, BlogPosting structured data, BreadcrumbList structured data, estimated reading times, internal service links and contextual enquiry calls to action. Future editorial drafts should retain the reusable article structure and owner-review gate; no AI generation or publishing automation is implemented in this phase.

The payment article reflects the current pricing page: landing-page plans at R700 per month for six months (about R4,200 total) or about R1,283 per month for three months (about R3,850 total); a R3,500 once-off landing page with a 50% deposit and balance before launch; plan inclusions, the five-day grace period, pause/reconnection terms, 50% Website Care discount after the six-month plan, and ownership of code, design assets and domain within five business days of final payment. Re-check these details against the live pricing page before republishing after any price or terms change.

## Future content ideas

Build useful, original pages or articles only when NEARLY can provide accurate, practical guidance:

- Choosing between a landing page and a multi-page business website.
- What to prepare before commissioning a small-business website.
- Website care and WordPress maintenance: scope, backups, updates, and responsibilities.
- How to make a business website's contact path clear on mobile.
- Website design process and scope: discovery, review, testing, and handover.

Do not publish generic keyword pages, invented case studies, or unsupported outcome claims.

## Monthly monitoring checklist

- Check Search Console coverage/indexing, sitemap processing, canonical selection, and query/page trends.
- Check Bing Webmaster Tools crawl reports and sitemap processing.
- Test the homepage, priority service pages, contact form, sitemap, robots file, and legacy redirects.
- Review broken links, missing images, title/description duplication, and any unexpected `noindex`.
- Re-run PageSpeed Insights on priority templates and record values rather than claiming unmeasured improvement.
- Verify that public business details, prices, concept disclosures, privacy notice, and structured data remain accurate.
- Confirm Cloudflare Access still protects the dashboard and that the legacy host does not expose protected routes.

## Official references checked

Checked 2026-11-29. Google Search Central is the primary reference for search behavior; platform settings must still be confirmed in the owner's account before launch.

- Google: [Site moves with URL changes](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes)
- Google: [Canonical URLs and consolidation](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)
- Google: [Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- Google: [Robots.txt introduction](https://developers.google.com/search/docs/crawling-indexing/robots/intro)
- Google: [Title links](https://developers.google.com/search/docs/appearance/title-link)
- Google: [Control snippets](https://developers.google.com/search/docs/appearance/snippet)
- Google: [Structured data introduction](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data)
- Google: [Organization structured data](https://developers.google.com/search/docs/appearance/structured-data/organization)
- Google: [Change of Address tool](https://support.google.com/webmasters/answer/9370220?hl=en)
- Google: [Verify site ownership](https://support.google.com/webmasters/answer/9008080?hl=en)
- Google: [Google Business Profile eligibility](https://support.google.com/business/answer/3038177?hl=en)
- Cloudflare: [Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- Cloudflare: [Pages redirects](https://developers.cloudflare.com/pages/configuration/redirects/)
- Cloudflare: [Pages Functions middleware](https://developers.cloudflare.com/pages/functions/middleware/)
- Cloudflare: [Create a Single Redirect rule](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/create-dashboard/)
