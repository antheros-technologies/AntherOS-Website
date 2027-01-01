import { useCallback, useState } from 'react';
import AnimatedContent from '../components/AnimatedContent/AnimatedContent';
import Breadcrumbs from '../components/Breadcrumbs';
import WallpaperLightbox, { type WallpaperEntry } from '../components/WallpaperLightbox';
import HudBadge from '../components/ui/HudBadge';
import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';
import { DownloadIcon, ImageIcon } from '../components/ui/icons';
import wallpaperManifest from '../data/wallpapers.json';
import { assetUrl } from '../lib/assets';
import { RELEASES_SNAPSHOT } from '../lib/releases';

const WALLPAPERS = wallpaperManifest.wallpapers as WallpaperEntry[];
const GENERATED = WALLPAPERS.filter((item) => item.kind === 'generated');
const COMMUNITY = WALLPAPERS.filter((item) => item.kind !== 'generated');
const MANIFEST_URL = `${wallpaperManifest.submission.repoUrl}/blob/main/${wallpaperManifest.submission.manifestPath}`;
const WALLPAPER_PACK = RELEASES_SNAPSHOT.releases.find((release) =>
  release.assets.some((asset) => /wallpaper.*\.zip$/i.test(asset.name)),
);

function WallpaperCard({
  wallpaper,
  index,
  onPreview,
}: {
  wallpaper: WallpaperEntry;
  index: number;
  onPreview: (id: string) => void;
}) {
  const sources = Object.entries(wallpaper.sources)
    .map(([width, path]) => [Number(width), path] as const)
    .sort((a, b) => a[0] - b[0]);
  const srcSet = sources.map(([width, path]) => `${assetUrl(path)} ${width}w`).join(', ');
  const fallback = sources[sources.length - 1]?.[1] ?? '';
  const full = assetUrl(fallback);
  const isCommunity = wallpaper.kind !== 'generated';

  return (
    <AnimatedContent
      distance={20}
      blur={4}
      duration={0.7}
      ease="power3.out"
      threshold={0.08}
      delay={Math.min(index * 0.05, 0.25)}
      once
      className="h-full"
    >
      <article
        id={wallpaper.id}
        data-wallpaper-card={wallpaper.id}
        className="hud-frame flex h-full scroll-mt-24 flex-col overflow-hidden rounded-xl border border-neutral-900 bg-neutral-950/60"
      >
        <button
          type="button"
          onClick={() => onPreview(wallpaper.id)}
          data-wallpaper-preview={wallpaper.id}
          className="group relative block aspect-video w-full overflow-hidden bg-black text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300"
          aria-label={`Preview ${wallpaper.title} in the gallery viewer`}
        >
          <img
            src={full}
            srcSet={srcSet}
            sizes="(min-width: 1024px) 30rem, (min-width: 640px) 45vw, 100vw"
            alt={wallpaper.alt}
            width={wallpaper.width}
            height={wallpaper.height}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.025]"
          />
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
          <span className="pointer-events-none absolute bottom-2.5 right-2.5 rounded border border-white/10 bg-black/65 px-2 py-1 mono-text text-[9px] font-semibold uppercase tracking-[0.14em] text-cyan-200">
            Preview
          </span>
        </button>
        <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white">{wallpaper.title}</h2>
              <p className="mt-0.5 mono-text text-[10px] uppercase tracking-[0.14em] text-slate-400">
                {wallpaper.resolution} · {wallpaper.accent}
              </p>
            </div>
            <HudBadge tone={isCommunity ? 'emerald' : 'cyan'} dot={false}>
              {isCommunity ? 'Community' : 'Generated original'}
            </HudBadge>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            By {wallpaper.author}.{' '}
            {isCommunity ? 'Submitted via pull request.' : 'Original HUD artwork made for this site — not a community submission.'}
          </p>
          <ul className="flex flex-wrap gap-1.5" aria-label="Wallpaper tags">
            {wallpaper.tags.map((tag) => (
              <li key={tag} className="hud-chip" data-tone={isCommunity ? 'emerald' : 'cyan'}>
                {tag}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
            <HudButton
              href={full}
              download={`${wallpaper.id}-${wallpaper.width}x${wallpaper.height}.webp`}
              variant="primary"
              size="sm"
              arrow="none"
            >
              <span className="inline-flex items-center gap-2">
                <DownloadIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Download WebP
              </span>
            </HudButton>
            <HudButton
              href={full}
              target="_blank"
              rel="noreferrer"
              variant="ghost"
              size="sm"
              arrow="external"
            >
              Full resolution
            </HudButton>
          </div>
        </div>
      </article>
    </AnimatedContent>
  );
}

export default function Wallpapers() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const openPreview = useCallback((id: string) => {
    const nextIndex = WALLPAPERS.findIndex((item) => item.id === id);
    if (nextIndex >= 0) setActiveIndex(nextIndex);
  }, []);

  const closePreview = useCallback(() => setActiveIndex(null), []);

  const navigatePreview = useCallback((delta: number) => {
    setActiveIndex((previous) => {
      if (previous === null) return previous;
      return (previous + delta + WALLPAPERS.length) % WALLPAPERS.length;
    });
  }, []);

  return (
    <>
      <div className="cyber-grid" />
      <div className="grid-fade" />
      <div className="fixed top-0 left-1/4 h-[300px] w-[300px] rounded-full bg-cyan-500/5 blur-[100px] pointer-events-none animate-pulse-glow -z-20 sm:h-[500px] sm:w-[500px] sm:blur-[140px]" />
      <div
        className="fixed bottom-0 right-1/4 h-[400px] w-[400px] rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none animate-pulse-glow -z-20 sm:h-[600px] sm:w-[600px] sm:blur-[160px]"
        style={{ animationDelay: '2s' }}
      />

      <header className="relative mx-auto w-full max-w-6xl px-4 pt-12 pb-10 sm:px-6 sm:pt-20 sm:pb-12">
        <Breadcrumbs
          items={[
            { name: 'Home', path: '/' },
            { name: 'Wallpapers', path: '/wallpapers/' },
          ]}
        />
        <HudButton to="/" variant="ghost" size="sm" arrow="left" className="mb-6">
          Return to Core Node
        </HudButton>
        <div className="mb-5">
          <HudBadge tone="cyan" ping className="px-3 py-1.5 text-[11px] sm:px-4 sm:text-xs">
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Wallpaper Gallery // PR-managed
          </HudBadge>
        </div>
        <h1 className="mb-4 text-3xl font-extrabold leading-[1.15] tracking-tight text-white sm:text-5xl md:text-6xl">
          Desktop <span className="brand-gradient-text">Wallpapers.</span>
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          A static, PR-managed wallpaper gallery served as optimized WebP images with responsive
          sources. Every listing here is either an original generated AntherOS HUD wallpaper or
          a real community submission present in the manifest.
        </p>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="relative z-10 mx-auto w-full max-w-6xl flex-grow space-y-10 px-4 pb-16 sm:px-6 sm:pb-24"
      >
        <section aria-labelledby="generated-wallpapers-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2
                id="generated-wallpapers-heading"
                className="text-xl font-extrabold tracking-tight text-white sm:text-2xl"
              >
                Original AntherOS HUD wallpapers
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {GENERATED.length} generated 1920×1080 wallpapers, exported at 640 / 1280 / 1920
                widths. Select any image to open the preview viewer.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {GENERATED.map((wallpaper, index) => (
              <WallpaperCard
                key={wallpaper.id}
                wallpaper={wallpaper}
                index={index}
                onPreview={openPreview}
              />
            ))}
          </div>
        </section>

        <section aria-labelledby="community-wallpapers-heading">
          <h2
            id="community-wallpapers-heading"
            className="text-xl font-extrabold tracking-tight text-white sm:text-2xl"
          >
            Community submissions
          </h2>
          {COMMUNITY.length > 0 ? (
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {COMMUNITY.map((wallpaper, index) => (
                <WallpaperCard
                  key={wallpaper.id}
                  wallpaper={wallpaper}
                  index={index}
                  onPreview={openPreview}
                />
              ))}
            </div>
          ) : (
            <HudPanel tone="slate" className="mt-4" innerClassName="p-5 sm:p-7">
              <p className="text-base font-bold text-white">
                No community wallpapers published yet
              </p>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
                This gallery does not invent contributors or submissions. Community entries
                appear here only after a pull request adds an optimized image to{' '}
                <code className="text-slate-300">public/wallpapers/</code> and an entry to{' '}
                <code className="text-slate-300">{wallpaperManifest.submission.manifestPath}</code>.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <HudButton
                  href={MANIFEST_URL}
                  target="_blank"
                  rel="noreferrer"
                  variant="secondary"
                  size="sm"
                  arrow="external"
                >
                  Open wallpaper manifest on GitHub
                </HudButton>
                <HudButton to="/contribute#wallpapers" variant="ghost" size="sm" arrow="right">
                  Submission guide
                </HudButton>
                <span className="mono-text text-[10px] uppercase tracking-[0.14em] text-slate-500">
                  Static manifest · no upload backend
                </span>
              </div>
            </HudPanel>
          )}
        </section>

        {WALLPAPER_PACK && (
          <section aria-labelledby="wallpaper-pack-heading">
            <HudPanel tone="emerald" innerClassName="p-5 sm:p-7">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2
                    id="wallpaper-pack-heading"
                    className="text-lg font-extrabold tracking-tight text-white sm:text-xl"
                  >
                    Prefer one download? {WALLPAPER_PACK.title}
                  </h2>
                  <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-400">
                    The published {WALLPAPER_PACK.title} release ships the wallpaper archive on
                    the GitHub release channel, with a SHA-256 checksum on its release page.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <HudButton
                    to={`/releases/${WALLPAPER_PACK.slug}`}
                    variant="primary"
                    size="sm"
                    arrow="right"
                  >
                    Release details
                  </HudButton>
                  {WALLPAPER_PACK.assets[0] && (
                    <HudButton
                      href={WALLPAPER_PACK.assets[0].downloadUrl}
                      target="_blank"
                      rel="noreferrer"
                      variant="secondary"
                      size="sm"
                      arrow="external"
                    >
                      Download {WALLPAPER_PACK.assets[0].name}
                    </HudButton>
                  )}
                </div>
              </div>
            </HudPanel>
          </section>
        )}
      </main>

      {activeIndex !== null && (
        <WallpaperLightbox
          wallpapers={WALLPAPERS}
          index={activeIndex}
          onClose={closePreview}
          onNavigate={navigatePreview}
        />
      )}
    </>
  );
}
