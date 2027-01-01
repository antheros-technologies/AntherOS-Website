<div align="center">

<img src=".github/assets/hero.svg" alt="AntherOS Website — the official web presence for AntherOS" width="100%">

</div>

<p align="center">
  <a href="https://antheros.org"><img src="https://img.shields.io/badge/WEBSITE-ANTHEROS.ORG-22d3ee?style=for-the-badge&logo=googlechrome&logoColor=white&labelColor=050b12" alt="Live website: antheros.org"></a>
  <a href="https://github.com/antheros-technologies/AntherOS-Website/actions/workflows/deploy.yml"><img src="https://img.shields.io/badge/HOSTED%20ON-GITHUB%20PAGES-2dd4bf?style=for-the-badge&logo=githubpages&logoColor=white&labelColor=050b12" alt="Hosted on GitHub Pages"></a>
  <a href="https://github.com/antheros-technologies/AntherOS-Website/blob/main/LICENSE"><img src="https://img.shields.io/badge/LICENSE-MIT-818cf8?style=for-the-badge&logo=opensourceinitiative&logoColor=white&labelColor=050b12" alt="MIT License"></a>
</p>

<div align="center">

**The official web presence for [AntherOS](https://antheros.org)** — a Linux workspace built for competitive play.<br>
Explore real release artifacts, the source-build install guide, the Lab repository dashboard and a keyboard-first HUD.

<code>React</code> · <code>TypeScript</code> · <code>Vite</code> · <code>Tailwind&nbsp;CSS</code> · <code>PWA</code> · <code>Playwright</code> · <code>GitHub&nbsp;Pages</code>

</div>

<img src=".github/assets/h-preview.svg" alt="Preview" width="100%">

<p align="center">
  <a href="https://antheros.org">
    <img src=".github/assets/preview.webp" alt="AntherOS desktop environment — 1920×1080 workspace preview" width="100%">
  </a>
</p>

<p align="center"><sub>A look at the AntherOS desktop environment. <a href="https://antheros.org"><b>Explore the live site →</b></a></sub></p>

<img src=".github/assets/h-features.svg" alt="Features" width="100%">
<img src=".github/assets/feature-responsive.svg" alt="01 — Responsive by default: Optimized for desktop, tablet and mobile screens." width="100%">
<img src=".github/assets/feature-fast.svg" alt="02 — Fast by design: Static Vite build with route-level code splitting and lazy-loaded pages." width="100%">
<img src=".github/assets/feature-dynamic.svg" alt="03 — Dynamic where it counts: Client-side routing, animated reveals and interactive details — with reduced-motion support." width="100%">
<img src=".github/assets/feature-releases.svg" alt="04 — Release hub: Real GitHub release data, checksummed assets, detail pages and an Atom feed." width="100%">
<img src=".github/assets/feature-command.svg" alt="05 — Command deck: Ctrl+K quick jump, command mode, keyboard help and a navigable 404 terminal." width="100%">
<img src=".github/assets/feature-lab.svg" alt="06 — Lab insights: Searchable repos with featured picks, language mix, activity graph and deep links." width="100%">
<img src=".github/assets/feature-pwa.svg" alt="07 — Offline ready: Installable PWA with precached chunks and offline route shells." width="100%">
<img src=".github/assets/feature-quality.svg" alt="08 — Tested in CI: Static checks, Playwright + axe accessibility tests and Lighthouse budgets." width="100%">

<img src=".github/assets/h-stack.svg" alt="Tech stack" width="100%">
<img src=".github/assets/stack.svg" alt="Frontend: React, TypeScript, Vite, Tailwind CSS. Platform: React Router, Firebase, GitHub Pages, GitHub Actions." width="100%">

<p align="center"><sub>Static React build, deployed to GitHub Pages.</sub></p>

## What's inside

| Route | What it does |
| --- | --- |
| `/` | HUD landing page with the core stack, wallpaper previews and a real download flow backed by published GitHub release assets. Falls back to the source-build guide when no image artifact exists. |
| `/docs` | Step-by-step Pop!_OS 22.04+ source-build guide (wallpapers, Plymouth/initramfs, COSMIC skeleton, package reconcile, Flatpak export, cleanup) with a sticky “On this page” TOC with scroll-spy, copyable section permalinks, copyable commands, a print-friendly stylesheet, “Copy all build commands”, a localStorage build-progress tracker with per-stage estimates, a symptom decision tree, FAQ and HowTo + FAQPage structured data. |
| `/releases` and `/releases/:slug` | Release archive rendered from a build-time GitHub snapshot with live refresh, asset sizes, download counts, SHA-256 checksums, a copyable checksum verification helper, real download/release-cadence sparklines, BreadcrumbList/release JSON-LD and an Atom feed at `/releases.xml`. The editorial status cards state that MK2 is very close to releasing and strike through MK1 (taken down), with an accessible “Why?” dialog showing the owner-provided explanation verbatim — these cards are separate from the GitHub release snapshot. |
| `/lab` | Searchable public repository dashboard with owner/language filters, featured picks, per-account/organisation totals, featured + activity insights, language mix, a 12-month last-push activity graph, localStorage bookmarks, side-by-side comparison of two repositories with shareable `compareA`/`compareB` URLs and a copy-link action, and a shareable `?repo=owner/name` detail drawer with live language breakdown, bookmarks and HTTPS/SSH clone commands. |
| `/wallpapers` | Static PR-managed gallery of optimized responsive WebP wallpapers from `src/data/wallpapers.json`. The three originals are explicitly labelled generated AntherOS HUD artwork; community submissions show an honest empty state until a real pull request adds one. Cards open a keyboard-navigable lightbox (←/→ to browse, Esc to close) with download links and a copyable image URL; the empty state links to the submission guide. |
| `/contribute` | Contribution guide covering wallpapers (PR-managed manifest), docs fixes, website PRs and core pipeline changes, plus local setup commands, verification steps and a PR checklist. No upload backend or hidden form — contributions happen through GitHub pull requests and issues. |
| `/login` and `/account` | Firebase Authentication (email/password and Google) with password reset, email-verification resend and session controls. No push-messaging service worker is included. |
| `/404.html` | Pre-rendered fallback page with an interactive diagnostic terminal (`help`, `ls`, `open <route>` including `contribute`, `man <command>`, `shortcuts`, `find`, `neofetch`, `theme preview` / `theme apply`, `releases`, `download`, `copy-email`, `home`, command-history dropdown, …). |
| Every route | Dynamic title, description, canonical URL, Open Graph and JSON-LD metadata (Organization/SoftwareApplication/WebSite, Breadcrumbs, HowTo/FAQPage, release CreativeWork); skip link and focus-visible styles; keyboard palette with prebuilt site-wide search across docs, the Contribute guide, releases, Lab repos and wallpapers (`Ctrl+K`, `>` commands, `?` help); persisted cyan/amber/violet accent themes; offline status banner; a one-click service-worker update toast; reduced-motion support; installable PWA manifest and offline shell. |

## Release data & accuracy

- `scripts/fetch-releases.mjs` reads real releases from **`antheros-technologies/AntherOS-Core`** and writes `src/data/releases.json` during every build. The site displays only assets GitHub actually returns — no invented ISOs, mirrors, torrents or changelogs.
- The same script appends each changed snapshot to `src/data/release-history.json` as a **real GitHub observation**. Earlier values are never inferred or back-filled; when only one observation exists the history is shown honestly as a single starting point, and release cadence is derived from real publication dates in the release snapshot.
- When no ISO is attached to a release, download actions point to the published GitHub asset or the source-build guide in `/docs`. The currently published release is the wallpaper pack; checksums are shown exactly as recorded in the snapshot. The verification helper only compares a pasted digest client-side — it does not upload files or invent hashes.
- `scripts/fetch-github.mjs` refreshes the public Lab snapshot (`src/data/githubSnapshot.ts`). The activity graph is labelled **last-push** activity because the GitHub REST API exposes one `pushed_at` timestamp per repository. Lab bookmarks are stored in the visitor's browser only.
- `scripts/build-search-index.mjs` generates `src/data/search-index.json` from the same docs, release, Lab and wallpaper data files that power the pages plus the Contribute guide sections, so Ctrl+K site search works offline without a search backend.
- Wallpapers in `src/data/wallpapers.json` are a static PR-managed manifest. Only entries actually present in the manifest are rendered; the three built-in entries are labelled as generated original HUD artwork, and no community contributors or submissions are invented.
- The MK1/MK2 status cards on the Releases page are editorial notes. They do not alter the GitHub release snapshot, assets, SHA-256 checksums or download counts; the “Why?” dialog reproduces the owner-provided MK1 takedown notice verbatim.
- Set `GITHUB_TOKEN` when running build scripts to raise GitHub API rate limits (the deploy and CI workflows pass the repository token).

<img src=".github/assets/h-quickstart.svg" alt="Getting started" width="100%">

### Prerequisites

- [Node.js](https://nodejs.org) 20.19+ or 22.12+ (npm is included)

### Run locally

```bash
npm install
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)**.

### Build and verify

```bash
npm run build          # refresh snapshots/history, generate search index, type-check, Vite build + postbuild shells/feed/404/SW precache
npm run check:static   # validate generated routes, releases, feed, sitemap, PWA assets and guardrails
npm run lint           # oxlint
npm run test:e2e       # Playwright: routes, shortcuts, docs TOC, release Why dialog, wallpaper lightbox, 404 terminal, Lab drawer, Contribute hub, PWA, axe accessibility
npm run lighthouse     # Lighthouse CI budgets (accessibility, SEO, best practices, performance)
npm run preview        # serve dist/ at http://localhost:4173
```

- In CI, Playwright installs its bundled Chromium (`npx playwright install --with-deps chromium`). Locally you can reuse system Chrome with `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`.
- `npm run build` runs `postbuild` (`scripts/make-404.mjs`), which writes static HTML shells for every route and release, `sitemap.xml`, `releases.xml`, `404.html`, and injects the hashed build assets into `dist/sw.js` so lazy-loaded route chunks work offline.
- `npm run fetch-github` and `npm run fetch-releases` refresh the snapshots without building; `npm run build:search` regenerates the search index.

> **Don't `xdg-open dist/index.html`.** The site uses client-side routing and module scripts, which browsers block over `file://`. Use `npm run dev` or `npm run preview` instead.

### Offline & PWA

The service worker in `public/sw.js` resolves every path relative to its scope, so it works at the domain root and on a GitHub Pages project sub-path. Navigations are network-first with a cached shell fallback; hashed static assets are cache-first. The install step precaches the app shell, icons, manifest and every build chunk (including lazy route bundles) injected at build time, and deliberately does not call `skipWaiting()` automatically: when a new worker is waiting, the page shows a “New version ready” toast whose **Refresh now** button activates it and reloads once. When the browser reports offline, a status banner notes that cached pages remain usable and live GitHub refreshes resume on reconnect.

<img src=".github/assets/h-deploy.svg" alt="Deploy to GitHub Pages" width="100%">

1. **Push** the project to a GitHub repository on the `main` branch.
2. Open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
3. The included [deploy workflow](.github/workflows/deploy.yml) builds and publishes the site on every push to `main`.
4. *(Optional)* Add a custom domain under **Settings → Pages → Custom domain**, point its DNS records to GitHub Pages and enable **Enforce HTTPS**.

Your site goes live at `https://<user>.github.io/<repo>/` — or at your custom domain, like **[antheros.org](https://antheros.org)**.

The separate [CI workflow](.github/workflows/ci.yml) runs lint, build, static checks, Playwright + axe tests and Lighthouse budgets on every push and pull request. The scheduled [refresh workflow](.github/workflows/refresh-github.yml) refreshes the Lab snapshot, release snapshot and append-only release-history observations so the committed data stays current between deploys.

<img src=".github/assets/footer.svg" alt="AntherOS — the Linux workspace built for competitive play" width="100%">

<p align="center">
  <a href="https://antheros.org">Website</a> ·
  <a href="https://antheros.org/releases">Releases</a> ·
  <a href="https://antheros.org/contributors">Contributors</a> ·
  <a href="https://github.com/antheros-technologies">GitHub</a>
</p>
