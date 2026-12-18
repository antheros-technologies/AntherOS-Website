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
Explore releases, downloads, contributors and support on a fast, responsive React site.

<code>React</code> · <code>TypeScript</code> · <code>Vite</code> · <code>Tailwind&nbsp;CSS</code> · <code>GitHub&nbsp;Pages</code>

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

<img src=".github/assets/h-stack.svg" alt="Tech stack" width="100%">
<img src=".github/assets/stack.svg" alt="Frontend: React, TypeScript, Vite, Tailwind CSS. Platform: React Router, Firebase, GitHub Pages, GitHub Actions." width="100%">

<p align="center"><sub>Static React build, deployed to GitHub Pages.</sub></p>

<img src=".github/assets/h-quickstart.svg" alt="Getting started" width="100%">

### Prerequisites

- [Node.js](https://nodejs.org) 20.19+ or 22.12+ (npm is included)

### Run locally

```bash
npm install
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)**.

### Build for production

```bash
npm run build      # builds the static site into dist/
npm run preview    # serves the build locally
```

The local preview is served at **http://localhost:4173**.

> **Don't `xdg-open dist/index.html`.** The site uses client-side routing and module scripts, which browsers block over `file://`. Use `npm run dev` or `npm run preview` instead.

<img src=".github/assets/h-deploy.svg" alt="Deploy to GitHub Pages" width="100%">

1. **Push** the project to a GitHub repository on the `main` branch.
2. Open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
3. The included [workflow](.github/workflows/deploy.yml) builds and publishes the site on every push to `main`.
4. *(Optional)* Add a custom domain under **Settings → Pages → Custom domain**, point its DNS records to GitHub Pages and enable **Enforce HTTPS**.

Your site goes live at `https://<user>.github.io/<repo>/` — or at your custom domain, like **[antheros.org](https://antheros.org)**.

<img src=".github/assets/footer.svg" alt="AntherOS — the Linux workspace built for competitive play" width="100%">

<p align="center">
  <a href="https://antheros.org">Website</a> ·
  <a href="https://antheros.org/releases">Releases</a> ·
  <a href="https://antheros.org/contributors">Contributors</a> ·
  <a href="https://github.com/antheros-technologies">GitHub</a>
</p>
