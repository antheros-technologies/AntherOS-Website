import { Link, useParams } from 'react-router-dom';
import AnimatedContent from '../components/AnimatedContent/AnimatedContent';
import Breadcrumbs from '../components/Breadcrumbs';
import ChecksumVerifier from '../components/ChecksumVerifier';
import JsonLd from '../components/JsonLd';
import ShaBox from '../components/ShaBox';
import HudBadge from '../components/ui/HudBadge';
import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';
import {
  ArchiveIcon,
  DownloadIcon,
  TerminalIcon,
} from '../components/ui/icons';
import { assetUrl } from '../lib/assets';
import {
  formatBytes,
  formatReleaseDate,
  RELEASES_SNAPSHOT,
  useCoreReleases,
  type CoreRelease,
} from '../lib/releases';
import NotFound from './NotFound';

const SITE_ORIGIN = 'https://antheros.org';
const CORE_REPO = 'https://github.com/antheros-technologies/AntherOS-Core';

function releaseJsonLd(release: CoreRelease) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: release.title,
    version: release.tag,
    datePublished: release.publishedAt,
    url: `${SITE_ORIGIN}/releases/${release.slug}/`,
    description:
      release.notes ||
      `Release assets for ${release.name} from the AntherOS GitHub release channel.`,
    author: {
      '@type': 'Organization',
      name: 'AntherOS Technologies',
      url: `${SITE_ORIGIN}/`,
    },
  };
}

export default function ReleaseDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { releases, live, failed } = useCoreReleases();

  const needle = (slug ?? '').toLowerCase();
  const release =
    releases.find(
      (item) =>
        item.slug.toLowerCase() === needle || item.tag.toLowerCase() === needle,
    ) ??
    RELEASES_SNAPSHOT.releases.find(
      (item) =>
        item.slug.toLowerCase() === needle || item.tag.toLowerCase() === needle,
    );

  if (!release) return <NotFound />;

  const totalAssetDownloads = release.assets.reduce(
    (sum, asset) => sum + asset.downloadCount,
    0,
  );
  const primaryAsset = release.assets[0];

  return (
    <>
      <JsonLd id="release" data={releaseJsonLd(release)} />
      <div className="cyber-grid" />
      <div className="grid-fade" />
      <div className="fixed top-0 left-1/4 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] bg-cyan-500/5 rounded-full blur-[100px] sm:blur-[140px] pointer-events-none animate-pulse-glow -z-20" />
      <div
        className="fixed bottom-0 right-1/4 w-[400px] sm:w-[600px] h-[400px] sm:h-[600px] bg-indigo-500/5 rounded-full blur-[120px] sm:blur-[160px] pointer-events-none animate-pulse-glow -z-20"
        style={{ animationDelay: '2s' }}
      />

      <header className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-8 sm:pb-10 w-full">
        <Breadcrumbs
          items={[
            { name: 'Home', path: '/' },
            { name: 'Releases', path: '/releases/' },
            { name: release.title, path: `/releases/${release.slug}/` },
          ]}
        />
        <HudButton to="/releases" variant="ghost" size="sm" arrow="left" className="mb-6">
          Back to Release Archive
        </HudButton>
        <div className="flex flex-wrap items-center gap-2 mb-5">
          <HudBadge tone="cyan" ping className="px-3 py-1.5 text-[11px] sm:text-xs">
            Release Channel // tag {release.tag}
          </HudBadge>
          {release.isPrerelease && (
            <HudBadge tone="amber" dot>
              Pre-release
            </HudBadge>
          )}
          <span className="mono-text text-[10px] uppercase tracking-[0.16em] text-slate-400">
            {failed
              ? 'Snapshot data'
              : live
                ? 'Live from GitHub'
                : 'GitHub snapshot'}
          </span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.15] mb-4">
          {release.title}
        </h1>
        <p className="text-sm sm:text-base text-slate-400 max-w-2xl leading-relaxed">
          Published {formatReleaseDate(release.publishedAt)} ·{' '}
          <span className="text-slate-300">{release.name}</span> ·{' '}
          {release.assets.length} asset{release.assets.length === 1 ? '' : 's'} ·{' '}
          {totalAssetDownloads.toLocaleString()} downloads
        </p>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-grow w-full max-w-5xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24 relative z-10"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-6 min-w-0">
            <AnimatedContent distance={24} blur={6} duration={0.8} ease="power3.out" threshold={0.1} once>
              <HudPanel tone="cyan" innerClassName="p-5 sm:p-7">
                <h2 className="text-lg sm:text-xl font-bold text-white mb-3">Release notes</h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed whitespace-pre-line">
                  {release.notes ||
                    `No release notes were attached to ${release.name} on GitHub. Download the assets below and verify their checksums before use.`}
                </p>
                <p className="mt-3 mono-text text-[10px] uppercase tracking-[0.14em] text-slate-500">
                  {release.notes
                    ? 'Notes source: GitHub release body'
                    : 'No release body on GitHub — fallback notice shown'}
                </p>
                {primaryAsset && (
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <HudButton
                      href={primaryAsset.downloadUrl}
                      target="_blank"
                      rel="noreferrer"
                      variant="primary"
                      size="md"
                      arrow="external"
                      data-cursor-label="Download"
                    >
                      <span className="inline-flex items-center gap-2">
                        <DownloadIcon className="h-4 w-4" aria-hidden="true" />
                        Download {primaryAsset.name}
                      </span>
                    </HudButton>
                    <HudButton
                      href={release.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      variant="secondary"
                      size="md"
                      arrow="external"
                    >
                      View on GitHub
                    </HudButton>
                  </div>
                )}
              </HudPanel>
            </AnimatedContent>

            <HudPanel tone="emerald" innerClassName="overflow-hidden">
              <div className="hud-terminal__bar">
                <ArchiveIcon className="h-3.5 w-3.5 shrink-0 text-emerald-300/80" aria-hidden="true" />
                <span className="truncate">release-assets // {release.tag}</span>
                <span className="ml-auto shrink-0 text-emerald-300/80">
                  {release.assets.length} file{release.assets.length === 1 ? '' : 's'}
                </span>
              </div>
              {release.assets.length > 0 ? (
                <ul className="divide-y divide-neutral-900/80 list-none p-0 m-0">
                  {release.assets.map((asset) => (
                    <li key={asset.name} className="p-5 sm:p-6 space-y-4">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <h3 className="text-base sm:text-lg font-bold text-white break-all">
                            {asset.name}
                          </h3>
                          <p className="mt-1 mono-text text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-slate-400">
                            {formatBytes(asset.size)} · {asset.contentType} ·{' '}
                            {asset.downloadCount.toLocaleString()} downloads
                          </p>
                        </div>
                        <HudButton
                          href={asset.downloadUrl}
                          target="_blank"
                          rel="noreferrer"
                          variant="primary"
                          size="sm"
                          arrow="external"
                          className="shrink-0"
                        >
                          Download
                        </HudButton>
                      </div>
                      {asset.sha256 ? (
                        <ShaBox label={`${asset.name} SHA-256`} hash={asset.sha256} />
                      ) : (
                        <p className="text-xs text-slate-400 leading-relaxed">
                          A SHA-256 checksum has not been recorded for this asset yet.
                          Verify it locally with{' '}
                          <code className="text-slate-300">sha256sum {asset.name}</code>{' '}
                          and compare against the{' '}
                          <a
                            href={release.htmlUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-cyan-300 underline underline-offset-2 hover:text-cyan-200"
                          >
                            GitHub release
                          </a>
                          .
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-6 text-sm text-slate-400">
                  This release has no downloadable assets attached on GitHub.
                </div>
              )}
            </HudPanel>

            {release.assets.length > 0 && (
              <HudPanel tone="slate" innerClassName="p-5 sm:p-6">
                <h2 className="flex items-center gap-2 text-base font-bold text-white mb-3">
                  <TerminalIcon className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  Verify your download
                </h2>
                <p className="text-sm text-slate-400 mb-4 leading-relaxed">
                  Run the checksum command for your downloaded asset, then paste the digest your
                  terminal prints into the helper below. It compares the value against the
                  published SHA-256 character for character.
                </p>
                <ChecksumVerifier assets={release.assets} />
              </HudPanel>
            )}
          </div>

          <aside className="space-y-5 min-w-0" aria-label="Release details">
            <HudPanel tone="purple" innerClassName="p-5">
              <h2 className="mono-text text-[11px] font-semibold uppercase tracking-[0.18em] text-purple-300 mb-4">
                Release facts
              </h2>
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-400">Tag</dt>
                  <dd className="mono-text text-white">{release.tag}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-400">Published</dt>
                  <dd className="text-white">{formatReleaseDate(release.publishedAt)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-400">Assets</dt>
                  <dd className="text-white">{release.assets.length}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-400">Downloads</dt>
                  <dd className="text-white">{totalAssetDownloads.toLocaleString()}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-400">Channel</dt>
                  <dd className="text-white">
                    {release.isPrerelease ? 'Pre-release' : 'Stable'}
                  </dd>
                </div>
              </dl>
            </HudPanel>

            <HudPanel tone="cyan" innerClassName="p-5 space-y-3">
              <h2 className="mono-text text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-300">
                Source &amp; feeds
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                AntherOS-Core is a reproducible Pop!_OS transformation pipeline. Grab the
                latest source or subscribe to new releases.
              </p>
              <div className="flex flex-col gap-2">
                <HudButton
                  href={`${CORE_REPO}/archive/refs/heads/main.zip`}
                  target="_blank"
                  rel="noreferrer"
                  variant="secondary"
                  size="sm"
                  arrow="external"
                  block
                >
                  Source archive (.zip)
                </HudButton>
                <HudButton
                  href={`${CORE_REPO}/archive/refs/heads/main.tar.gz`}
                  target="_blank"
                  rel="noreferrer"
                  variant="secondary"
                  size="sm"
                  arrow="external"
                  block
                >
                  Source archive (.tar.gz)
                </HudButton>
                <HudButton to="/docs" variant="ghost" size="sm" arrow="right" block>
                  Install Guide
                </HudButton>
                <a
                  href={assetUrl('releases.xml')}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-800 px-3 py-2 mono-text text-[10px] uppercase tracking-[0.14em] text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  Atom release feed
                </a>
              </div>
            </HudPanel>

            <div className="rounded-xl border border-neutral-900 bg-neutral-950/50 p-4">
              <p className="mono-text text-[10px] uppercase tracking-[0.16em] text-amber-300 mb-2">
                Looking for an ISO?
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                No installable ISO is attached to this release. AntherOS is currently
                distributed as a source transformation pipeline — see the{' '}
                <Link
                  to="/docs"
                  className="text-cyan-300 underline underline-offset-2 hover:text-cyan-200"
                >
                  Install Guide
                </Link>{' '}
                to build it from source.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
