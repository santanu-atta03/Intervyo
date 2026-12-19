# SEO implementation report

**Implementation date:** 2026-12-19  
**Audit reference:** [SEO_AUDIT_2026-12-19.md](SEO_AUDIT_2026-12-19.md)  
**Canonical domain:** `https://intervyo.tech`  
**Deployment status:** Code and build artifacts changed locally; nothing was deployed.

## 1. Files modified

| Area | File |
|---|---|
| Shared metadata | `Frontend/src/components/shared/SEO.jsx` |
| Shared navigation | `Frontend/src/components/shared/Footer.jsx` |
| Static page HTML | `Frontend/index.html` |
| SEO manifest | `Frontend/src/data/seoPages.js` |
| SEO build generator | `Frontend/scripts/generate-seo-pages.js` |
| Robots file | `Frontend/public/robots.txt` |
| Public sitemap | `Frontend/public/sitemap.xml` |
| Hosting redirects/rewrites | `Frontend/vercel.json` |
| Blog metadata and structured data | `Frontend/src/components/Blogs/BlogPlatform.jsx` |
| Restored article fallback data | `Frontend/src/data/legacyBlogArticles.js` |
| Seeded articles | `Backend/data/blogs.seed.json` |
| Homepage metadata and H1 | `Frontend/src/pages/Landing.jsx` |
| FAQ metadata and heading structure | `Frontend/src/pages/FAQ.jsx` |
| Documentation metadata and headings | `Frontend/src/pages/Documentation.jsx` |
| Pricing metadata | `Frontend/src/pages/PricingPage.jsx` |
| About metadata | `Frontend/src/pages/AboutUs.jsx` |
| Contact metadata | `Frontend/src/pages/ContactUs.jsx` |
| Refund-policy metadata | `Frontend/src/pages/RefundPolicy.jsx` |
| Login metadata domain | `Frontend/src/pages/Login.jsx` |
| Public LLM index URLs | `Frontend/public/llms.txt` |
| Public AI catalog URLs | `Frontend/public/ai-catalog.json` |
| Backend API documentation URL | `Backend/docs/API.md` |
| Backend deployment documentation URL | `Backend/docs/DEPLOYMENT.md` |
| Career seed URLs | `Backend/scripts/seedCareer.js` |
| Vite commented sitemap example | `Frontend/vite.config.js` |

## 2. SEO issues fixed

### Canonical host and metadata

- Confirmed `intervyo.tech` as the preferred canonical host.
- Changed the shared React Helmet metadata from `intervyo.xyz` to `intervyo.tech`.
- Added route-specific canonical and Open Graph URLs.
- Normalized brand titles so ` | Intervyo` is not appended twice.
- Updated static `index.html` title, description, canonical, Open Graph, Twitter image/URL, and Organization JSON-LD.
- Updated the build-generated static metadata generator to use `intervyo.tech`.
- Updated article canonicals and Open Graph URLs to `intervyo.tech`.
- Updated public `llms.txt`, `ai-catalog.json`, login metadata, documentation, and public deployment references.
- Removed the unverified organization `sameAs` values from the Organization JSON-LD rather than retaining unverified company profiles.

### Redirect configuration

Permanent redirects were added for alternate hostnames:

| Source host | Destination |
|---|---|
| `intervyo.xyz` | `https://intervyo.tech/:path*` |
| `www.intervyo.xyz` | `https://intervyo.tech/:path*` |
| `www.intervyo.tech` | `https://intervyo.tech/:path*` |

This configuration is present in `Frontend/vercel.json` but has not been deployed or live-tested.

### Four GSC legacy article URLs

The audit's exact four missing article routes were restored instead of redirected:

| URL | Result |
|---|---|
| `/blog/top-50-coding-interview-questions-2026` | Added practical coding-interview guide content and static SEO metadata. |
| `/blog/how-to-prepare-for-coding-interviews-2026` | Added preparation-plan content and static SEO metadata. |
| `/blog/best-interview-prep-websites-2026` | Added transparent platform-comparison criteria rather than inventing current competitor rankings, prices, or reviews. |
| `/blog/how-to-use-ai-mock-interviews` | Added an AI mock-interview workflow guide with feedback limitations and practice steps. |

Implementation details:

- Added both build-seed content and `Frontend/src/data/legacyBlogArticles.js`.
- The frontend article detail view now has a local fallback for these four slugs if the database does not contain them yet.
- The articles will remain fully usable after deployment once the database seed has also been run.
- The static SEO generator creates route HTML and sitemap entries for all four restored slugs.
- The backend seed JSON now contains all four articles.

### On-page SEO

- Updated the homepage title and meta description.
- Changed the homepage H1 from a slogan to a clearer product statement:
  - `Practice AI interviews. Build real confidence.`
- Updated FAQ title and description.
- Added a logical hidden H2 grouping for FAQ questions.
- Updated pricing title and description.
- Updated about and contact titles/descriptions.
- Updated refund-policy title, description, and canonical.
- Changed the documentation H1 to explicitly describe the Intervyo documentation.
- Fixed documentation content objects that had no title and duplicated the `Improve` category:
  - `Turn feedback into a focused next step`
  - `Track progress across practice sessions`
- Corrected social footer links from React Router `<Link>` elements to external `<a>` elements.
- Updated misleading footer destinations:
  - Features became `How It Works` linking to FAQ.
  - Integrations became `Practice Guides` linking to docs.
  - Changelog became `Blog Updates` linking to the blog.
  - Tutorials became `Guides` linking to docs.

### Technical SEO

- Robots now allows crawlers to reach public routes and only disallows `/api/`.
- The robots file now points to `https://intervyo.tech/sitemap.xml`.
- Removed private-route and login paths from robots disallow directives so they are not prevented from seeing noindex directives.
- Updated the public sitemap to the canonical host and removed stale private route entries.
- Added `refund-policy` to the indexable SEO manifest.
- Added `docs` to the indexable SEO manifest.
- Removed stale legacy URLs from the public static sitemap.
- The build generator now emits 32 indexable pages and 19 noindex pages.
- The generated sitemap contains all current seeded articles plus the four restored articles.
- Added article `BlogPosting` JSON-LD with visible title, description, image, dates, canonical URL, and Organization publisher.
- Added `BreadcrumbList` JSON-LD for article pages.
- No fabricated rating, review, author credential, or business fact was added.

## 3. Issues not fixed

- No live deployment or DNS/hosting configuration was changed.
- The `.xyz` redirects in `vercel.json` are code-only until deployed and verified.
- Google Search Console domain-property consolidation was not changed.
- Search ranking and indexing cannot be predicted or claimed.
- Target country and target-market strategy remain unspecified.
- The `/interview-room` exact route and live private-data response still require deployed-header verification.
- Core Web Vitals were not measured in this phase.
- A true HTTP 404/410 for arbitrary unknown routes is not implemented. The SPA currently uses client-side route handling and the route guard removes canonicals/adds `noindex` for unknown client paths.
- Real blog records still require a backend seed/import run before the local fallback is no longer needed.
- CWV/performance work remains outstanding. The build still reports a 767 KB raw `InterviewWrapper` chunk and a 484 KB raw main chunk.
- The full-project lint command has unrelated baseline failures. It reported 92 existing errors and 19 warnings across the repository.
- No structured author field was added because no verified author identities or credentials were available.
- No author schema is emitted for article pages.

## 4. Redirect mapping

Configured in `Frontend/vercel.json`:

| Exact source host/path pattern | Destination |
|---|---|
| `intervyo.xyz/*` | `intervyo.tech/*` |
| `www.intervyo.xyz/*` | `intervyo.tech/*` |
| `www.intervyo.tech/*` | `intervyo.tech/*` |

The configured redirects preserve the requested path and use permanent redirects.

No legacy article was redirected to the homepage. Missing unrelated articles still use the existing article-not-found view and noindex behavior.

## 5. Canonical domain configuration

The implementation now consistently uses `https://intervyo.tech` for:

- Shared canonical and Open Graph URLs.
- Static index metadata.
- Sitemap URLs.
- Robots sitemap reference.
- Article canonicals and Open Graph URLs.
- Blog JSON-LD URLs.
- Public `llms.txt` and `ai-catalog.json`.
- Public backend documentation references.

The backend CORS/configuration still retains both domains because `.xyz` must remain available temporarily for the 301 redirect. No page is canonically emitted to `.xyz`.

## 6. Metadata changes

Static metadata updated for:

- Homepage.
- About.
- Contact.
- FAQ.
- Documentation.
- Refund policy.
- Pricing.
- Blog article routes.

The build manifest and React metadata now use aligned titles and descriptions. Route HTML was verified for canonical, robots, title, and Open Graph URL.

## 7. Technical SEO changes

- Canonical host consistency.
- Sitemap regenerated during production build.
- Robots noindex/disallow conflict reduced.
- Alternate-host permanent redirect configuration.
- Route-level static metadata.
- Article JSON-LD and breadcrumb JSON-LD.
- Footer/internal-link fixes.
- Documentation heading/H1 cleanup.
- Restored legacy article URL content.
- Missing article route noindex behavior.

## 8. Tests and build results

### JSON validation

- `Backend/data/blogs.seed.json`: valid JSON.
- `Frontend/vercel.json`: valid JSON.

### Production build

`npm run build`

Result: passed.

Generated:

- 32 indexable static pages.
- 19 noindex static pages.
- `dist/sitemap.xml`.
- Route-specific static HTML.

### Lint

Full `npm run lint`

Result: failed with 92 existing errors and 19 warnings across unrelated repository files.

Focused lint:

`npx eslint src/components/shared/SEO.jsx src/components/shared/Footer.jsx src/components/Blogs/BlogPlatform.jsx src/data/legacyBlogArticles.js src/data/seoPages.js src/pages/Documentation.jsx src/pages/RefundPolicy.jsx`

Result: passed.

### Local route validation

The preview server returned HTTP 200 for:

- `/`
- `/faq`
- `/docs`
- `/blog/top-50-coding-interview-questions-2026`
- `/sitemap.xml`
- `/robots.txt`

Generated static HTML exists for:

- `/`
- `/faq`
- `/docs`
- `/refund-policy`
- `/blog/top-50-coding-interview-questions-2026`
- `/blog/how-to-prepare-for-coding-interviews-2026`
- `/blog/best-interview-prep-websites-2026`
- `/blog/how-to-use-ai-mock-interviews`

Static metadata verification passed for homepage, FAQ, docs, pricing, and refund policy.

## 9. Remaining manual tasks

1. Deploy and verify the Vercel host redirects.
2. Run the backend blog seed/import so the four restored articles exist in MongoDB in production.
3. Confirm DNS and TLS for `intervyo.tech` and `www.intervyo.tech`.
4. Update Google Search Console to the final preferred property and submit the canonical sitemap.
5. Add an exact-date comparison report and query-by-page export in Google Search Console.
6. Verify live headers and private-route noindex behavior after deployment.
7. Run a post-deployment crawler for broken links, duplicate canonicals, redirect chains, and sitemap URLs.
8. Measure field Core Web Vitals using Search Console and lab data with PageSpeed Insights.
9. Review and, if desired, improve author attribution with verified information.
10. Decide whether `/refund-policy` should remain indexable or noindex after its business/legal policy is reviewed.

## 10. Recommended next phase

- Deploy without changing unrelated application behavior.
- After deployment, verify all redirect and metadata outputs using real hostnames.
- Seed and verify the four restored articles in production.
- Submit the canonical sitemap to Google Search Console.
- Use URL Inspection for the four restored pages and key public routes.
- Add server-side handling for true 404/410 responses only if the framework/deployment supports it cleanly.
- Split app-only JS from public marketing/blog routes to reduce large chunk sizes.
- Run a mobile and Core Web Vitals audit.
- Revisit keyword/content priorities only after a comparison period and query/page mapping are available.
