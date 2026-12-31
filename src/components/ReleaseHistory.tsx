import { useMemo } from 'react';
import Sparkline from './Sparkline';
import HudPanel from './ui/HudPanel';
import { formatReleaseDate, RELEASE_HISTORY, type CoreRelease } from '../lib/releases';

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}`;
}

export default function ReleaseHistory({ releases }: { releases: CoreRelease[] }) {
  const observations = RELEASE_HISTORY.observations;
  const downloadValues = observations.map((item) => item.totalDownloads);
  const first = observations[0];
  const latest = observations[observations.length - 1];
  const total = latest?.totalDownloads ?? 0;

  const cadence = useMemo(() => {
    const now = new Date();
    const dates = releases
      .map((release) => new Date(release.publishedAt))
      .filter((date) => !Number.isNaN(date.getTime()));
    const latestDate = dates.reduce(
      (best, date) => (date.getTime() > best.getTime() ? date : best),
      now,
    );
    const months: { key: string; label: string; fullLabel: string; count: number }[] = [];
    for (let i = 11; i >= 0; i -= 1) {
      const end = new Date(latestDate.getFullYear(), latestDate.getMonth() - i + 1, 0, 23, 59, 59);
      const key = monthKey(end);
      months.push({
        key,
        label: end.toLocaleDateString(undefined, { month: 'short' }),
        fullLabel: end.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
        count: dates.filter((date) => date.getTime() <= end.getTime()).length,
      });
    }
    return { months, total: dates.length };
  }, [releases]);

  const cadenceValues = cadence.months.map((month) => month.count);
  const lastObservedDate = latest ? formatReleaseDate(latest.observedAt) : '—';
  const firstObservedDate = first ? formatReleaseDate(first.observedAt) : '—';
  const downloadLabel =
    observations.length <= 1
      ? `Download history: one recorded observation of ${total.toLocaleString()} downloads on ${lastObservedDate}. History begins with this snapshot.`
      : `Download history: ${downloadValues.join(', ')} total downloads across ${observations.length} recorded GitHub observations.`;
  const cadenceLabel = `Release cadence over the last 12 months: ${cadence.months
    .map((month) => `${month.fullLabel} ${month.count}`)
    .join(', ')} cumulative releases.`;

  return (
    <section aria-labelledby="release-history-heading" className="space-y-4">
      <div>
        <h2
          id="release-history-heading"
          className="text-xl sm:text-2xl font-extrabold tracking-tight text-white"
        >
          Release history
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Real GitHub observations only — no reconstructed or estimated series.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <HudPanel tone="cyan" innerClassName="p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-bold text-white">Download count over time</h3>
            <span className="mono-text text-[10px] uppercase tracking-[0.14em] text-cyan-300/80">
              {observations.length} observation{observations.length === 1 ? '' : 's'}
            </span>
          </div>
          <Sparkline
            values={downloadValues.length ? downloadValues : [0]}
            label={downloadLabel}
            className="mt-4 text-cyan-300"
          />
          <p className="mt-3 text-xs text-slate-400 leading-relaxed">
            {observations.length <= 1 ? (
              <>
                History begins {lastObservedDate} at{' '}
                <strong className="text-slate-200">{total.toLocaleString()}</strong> recorded
                downloads. New points are appended only when a real GitHub snapshot changes the
                counts — earlier values are never inferred.
              </>
            ) : (
              <>
                Spanning {firstObservedDate} → {lastObservedDate}. Each point is a real GitHub
                release-API snapshot recorded in{' '}
                <code className="text-slate-300">release-history.json</code>.
              </>
            )}
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
            <div className="hud-meta">
              <dt className="hud-meta__label">Baseline</dt>
              <dd className="hud-meta__value">
                {first ? first.totalDownloads.toLocaleString() : '0'} downloads
              </dd>
            </div>
            <div className="hud-meta">
              <dt className="hud-meta__label">Latest recorded</dt>
              <dd className="hud-meta__value">{total.toLocaleString()} downloads</dd>
            </div>
          </dl>
        </HudPanel>

        <HudPanel tone="purple" innerClassName="p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-bold text-white">Release cadence</h3>
            <span className="mono-text text-[10px] uppercase tracking-[0.14em] text-purple-300/80">
              Last 12 months
            </span>
          </div>
          <Sparkline
            values={cadenceValues}
            label={cadenceLabel}
            className="mt-4 text-purple-300"
          />
          <p className="mt-3 text-xs text-slate-400 leading-relaxed">
            Cumulative published releases derived from the real publication dates in the release
            snapshot ({cadence.total} release{cadence.total === 1 ? '' : 's'} on record).
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
            <div className="hud-meta">
              <dt className="hud-meta__label">Window starts</dt>
              <dd className="hud-meta__value">{cadence.months[0]?.fullLabel ?? '—'}</dd>
            </div>
            <div className="hud-meta">
              <dt className="hud-meta__label">Published on record</dt>
              <dd className="hud-meta__value">{cadence.total}</dd>
            </div>
          </dl>
        </HudPanel>
      </div>
    </section>
  );
}
