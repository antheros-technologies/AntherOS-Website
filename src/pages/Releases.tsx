import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import AnimatedContent from '../components/AnimatedContent/AnimatedContent';
import Breadcrumbs from '../components/Breadcrumbs';
import Mk1WhyDialog from '../components/Mk1WhyDialog';
import ReleaseHistory from '../components/ReleaseHistory';
import ShaBox from '../components/ShaBox';
import HudBadge from '../components/ui/HudBadge';
import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';
import { ArchiveIcon, DownloadIcon } from '../components/ui/icons';
import { assetUrl } from '../lib/assets';
import { ISO_SHA256 } from '../lib/firebase';
import {
  formatBytes,
  formatReleaseDate,
  useCoreReleases,
} from '../lib/releases';

const CORE_REPO = 'https://github.com/antheros-technologies/AntherOS-Core';

export default function Releases() {
  const { releases, live, failed, snapshotAt } = useCoreReleases();
  const [whyOpen, setWhyOpen] = useState(false);
  const closeWhy = useCallback(() => setWhyOpen(false), []);

  return (
    <div className="flex flex-col min-h-[70vh]">
      <div className="cyber-grid" />
      <div className="grid-fade" />
      <div className="fixed top-0 left-1/4 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] bg-cyan-500/5 rounded-full blur-[100px] sm:blur-[140px] pointer-events-none animate-pulse-glow -z-20" />
      <div
        className="fixed bottom-0 right-1/4 w-[400px] sm:w-[600px] h-[400px] sm:h-[600px] bg-indigo-500/5 rounded-full blur-[120px] sm:blur-[160px] pointer-events-none animate-pulse-glow -z-20"
        style={{ animationDelay: '2s' }}
      />

      <header className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-10 sm:pb-12 w-full">
        <Breadcrumbs
          items={[
            { name: 'Home', path: '/' },
            { name: 'Releases', path: '/releases/' },
          ]}
        />
        <HudButton to="/" variant="ghost" size="sm" arrow="left" className="mb-6">
          Return to Core Node
        </HudButton>
        <div>
          <HudBadge
            tone="cyan"
            ping
            className="mb-5 px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs"
          >
            System Architecture Vault
          </HudBadge>
        </div>
        <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white leading-[1.15] mb-4">
          Release <span className="brand-gradient-text">History.</span>
        </h1>
        <p className="text-sm sm:text-base text-slate-400 max-w-2xl font-normal leading-relaxed">
          Published artifacts, checksums and iteration status for AntherOS. Release assets are
          sourced from the AntherOS-Core GitHub release channel — verify every checksum before
          flashing or installing.
        </p>
        <p className="mt-4 inline-flex flex-wrap items-center gap-x-2 gap-y-1 mono-text text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-cyan-300/70">
          <span
            className="hud-status-dot hud-status-dot--pulse"
            data-tone={failed ? 'red' : 'cyan'}
            aria-hidden="true"
          />
          {failed
            ? 'Live refresh unavailable — showing last known snapshot'
            : live
              ? 'Live data from GitHub releases'
              : `Snapshot ${formatReleaseDate(snapshotAt)} · refreshing live data…`}
        </p>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-grow w-full max-w-5xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24 relative z-10 space-y-6"
      >
        {/* ANTHEROS MK2 (Currently Building Status) */}
        <AnimatedContent distance={28} blur={6} duration={0.9} ease="power3.out" threshold={0.12} once>
          <HudPanel tone="amber" data-mk2-card innerClassName="p-6 sm:p-8 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/90 to-transparent animate-scan"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent animate-scan"
              style={{ animationDelay: '1.6s', animationDuration: '6.5s' }}
            />
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 relative z-10">
              <div className="space-y-4 flex-grow">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-2xl font-bold text-white tracking-tight">AntherOS MK2</h2>
                  <HudBadge tone="amber" ping>
                    Very Close to Releasing
                  </HudBadge>
                </div>
                <div
                  className="hud-progress max-w-xs"
                  data-tone="amber"
                  role="progressbar"
                  aria-label="AntherOS MK2 build progress"
                  aria-valuetext="Very close to releasing — final checks"
                >
                  <span className="hud-progress__bar" />
                </div>
                <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
                  AntherOS MK2 is very close to releasing. The upcoming performance iteration is
                  finishing its final stability checks and will ship with advanced scheduling
                  models and driver packages.
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <span className="hud-chip" data-tone="amber">
                    Status: Final Checks
                  </span>
                  <span className="hud-chip" data-tone="amber">
                    Release: Very Close
                  </span>
                </div>
              </div>
              <div className="shrink-0 w-full md:w-auto">
                <HudButton
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled
                  className="w-full md:w-auto"
                >
                  Finalizing Release...
                </HudButton>
              </div>
            </div>
          </HudPanel>
        </AnimatedContent>

        {/* Published release channel */}
        <section aria-labelledby="published-releases-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="published-releases-heading"
                className="text-xl sm:text-2xl font-extrabold tracking-tight text-white"
              >
                Published releases
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                GitHub release assets with direct downloads and SHA-256 checksums.
              </p>
            </div>
            <a
              href={assetUrl('releases.xml')}
              className="mono-text text-[10px] uppercase tracking-[0.14em] text-cyan-300 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:text-cyan-200"
            >
              Atom feed ↗
            </a>
          </div>

          {releases.length > 0 ? (
            <ul className="space-y-4 list-none p-0 m-0">
              {releases.map((release, i) => (
                <li key={release.tag}>
                  <AnimatedContent
                    distance={24}
                    blur={6}
                    duration={0.8}
                    ease="power3.out"
                    threshold={0.1}
                    delay={Math.min(i * 0.06, 0.24)}
                    once
                  >
                    <HudPanel tone="emerald" innerClassName="p-5 sm:p-7">
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
                        <div className="min-w-0 flex-grow space-y-3">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <ArchiveIcon className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                            <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                              <Link
                                to={`/releases/${release.slug}`}
                                className="transition-colors hover:text-cyan-200 focus-visible:outline-none focus-visible:text-cyan-200"
                              >
                                {release.title}
                              </Link>
                            </h3>
                            <HudBadge tone="emerald" dot={false}>
                              tag {release.tag}
                            </HudBadge>
                            {release.isPrerelease && (
                              <HudBadge tone="amber" dot={false}>
                                Pre-release
                              </HudBadge>
                            )}
                          </div>
                          <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
                            {release.notes ||
                              `Release assets published under ${release.name}.`}
                          </p>
                          <p className="mono-text text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-slate-400">
                            Published {formatReleaseDate(release.publishedAt)}
                            {' · '}
                            {release.assets.length} asset
                            {release.assets.length === 1 ? '' : 's'}
                          </p>
                          {release.assets.length > 0 && (
                            <ul className="mt-3 space-y-2">
                              {release.assets.map((asset) => (
                                <li
                                  key={asset.name}
                                  className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-neutral-900/80 bg-neutral-950/50 px-3 py-2 text-xs text-slate-300"
                                >
                                  <span className="font-semibold text-white break-all">
                                    {asset.name}
                                  </span>
                                  <span className="text-slate-400">{formatBytes(asset.size)}</span>
                                  <span className="text-slate-400">
                                    {asset.downloadCount.toLocaleString()} downloads
                                  </span>
                                  {asset.sha256 && (
                                    <span className="mono-text text-[10px] uppercase tracking-[0.12em] text-emerald-300/90">
                                      SHA-256 verified
                                    </span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div className="shrink-0 flex flex-col gap-2 w-full md:w-auto">
                          {release.assets[0] && (
                            <HudButton
                              href={release.assets[0].downloadUrl}
                              target="_blank"
                              rel="noreferrer"
                              variant="primary"
                              size="sm"
                              arrow="external"
                              className="w-full md:w-auto"
                            >
                              <span className="inline-flex items-center gap-2">
                                <DownloadIcon className="h-4 w-4" aria-hidden="true" />
                                Download asset
                              </span>
                            </HudButton>
                          )}
                          <HudButton
                            to={`/releases/${release.slug}`}
                            variant="secondary"
                            size="sm"
                            arrow="right"
                            className="w-full md:w-auto"
                          >
                            Release details
                          </HudButton>
                        </div>
                      </div>
                    </HudPanel>
                  </AnimatedContent>
                </li>
              ))}
            </ul>
          ) : (
            <HudPanel tone="slate" innerClassName="p-6 text-sm text-slate-400">
              No published releases were found on GitHub. Check back soon or browse the source
              repository.
            </HudPanel>
          )}
        </section>

        <ReleaseHistory releases={releases} />

        {/* ANTHEROS MK1 (Legacy reference) */}
        <AnimatedContent distance={28} blur={6} duration={0.9} ease="power3.out" threshold={0.12} delay={0.08} once>
          <HudPanel tone="slate" data-mk1-card innerClassName="p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
              <div className="space-y-4 flex-grow">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2
                    data-mk1-title
                    className="text-xl font-bold tracking-tight text-slate-400 line-through decoration-rose-400/80 decoration-2"
                  >
                    AntherOS MK1
                  </h2>
                  <HudBadge tone="red" dot={false}>
                    Taken Down | Legacy
                  </HudBadge>
                  <HudButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setWhyOpen(true)}
                    aria-haspopup="dialog"
                    aria-expanded={whyOpen}
                    data-mk1-why
                  >
                    Why?
                  </HudButton>
                </div>
                <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
                  The original bare-metal proof of concept based heavily on the Pop!_OS core.
                  MK1 has been taken down by the owner and is no longer hosted — build the
                  current AntherOS pipeline from source instead.
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <span className="hud-chip" data-tone="cyan">
                    Kernel: 7.0.11-76070011-generic
                  </span>
                  <span className="hud-chip" data-tone="cyan">
                    Size: ~8.2 GB
                  </span>
                  <span className="hud-chip" data-tone="amber">
                    ISO: Taken down
                  </span>
                </div>
                <div className="max-w-xl mt-4">
                  <ShaBox label="MK1 ISO SHA256 Integrity Key (legacy reference)" hash={ISO_SHA256} collapsible />
                </div>
              </div>
              <div className="shrink-0 w-full md:w-auto flex flex-col gap-2">
                <HudButton
                  to="/docs"
                  variant="primary"
                  size="md"
                  arrow="right"
                  className="w-full md:w-auto"
                >
                  Build from Source
                </HudButton>
                <HudButton
                  href={CORE_REPO}
                  target="_blank"
                  rel="noreferrer"
                  variant="secondary"
                  size="md"
                  arrow="external"
                  className="w-full md:w-auto"
                >
                  AntherOS-Core
                </HudButton>
              </div>
            </div>
          </HudPanel>
        </AnimatedContent>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs text-slate-400">
          <span>Need installation steps?</span>
          <HudButton to="/docs" variant="ghost" size="sm" arrow="right">
            Open the Install Guide
          </HudButton>
        </div>
      </main>
      {whyOpen && <Mk1WhyDialog onClose={closeWhy} />}
    </div>
  );
}
