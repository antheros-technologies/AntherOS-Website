import { useMemo, useState } from 'react';
import CodeBlock from './CodeBlock';
import { CheckIcon } from './ui/icons';

interface VerifiableAsset {
  name: string;
  sha256?: string;
}

const SHA256_RE = /^[a-f0-9]{64}$/;

function extractDigest(input: string): string {
  const lower = input.trim().toLowerCase();
  const match = lower.match(/[a-f0-9]{64}/);
  return match ? match[0] : lower.replace(/\s+/g, '');
}

/**
 * Client-side checksum helper: paste the output of `sha256sum` (or just the
 * digest) and compare it with the published SHA-256 for a release asset.
 */
export default function ChecksumVerifier({ assets }: { assets: VerifiableAsset[] }) {
  const verifiable = useMemo(
    () =>
      assets.filter(
        (asset): asset is Required<VerifiableAsset> =>
          typeof asset.sha256 === 'string' && SHA256_RE.test(asset.sha256.toLowerCase()),
      ),
    [assets],
  );
  const [selectedName, setSelectedName] = useState(verifiable[0]?.name ?? '');
  const [pasted, setPasted] = useState('');

  if (verifiable.length === 0) {
    return (
      <p className="text-sm text-slate-400 leading-relaxed">
        No SHA-256 digest has been recorded for this release's assets yet. Verify downloads
        against the GitHub release page before use.
      </p>
    );
  }

  const selected = verifiable.find((asset) => asset.name === selectedName) ?? verifiable[0];
  const expected = selected.sha256.toLowerCase();
  const trimmed = pasted.trim();
  const candidate = extractDigest(trimmed);
  const status: 'idle' | 'invalid' | 'match' | 'mismatch' =
    !trimmed
      ? 'idle'
      : !SHA256_RE.test(candidate)
        ? 'invalid'
        : candidate === expected
          ? 'match'
          : 'mismatch';

  return (
    <div className="space-y-4" data-checksum-verifier data-checksum-status={status}>
      {verifiable.length > 1 && (
        <div>
          <label
            htmlFor="checksum-asset-select"
            className="mb-1.5 block mono-text text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400"
          >
            Asset
          </label>
          <select
            id="checksum-asset-select"
            value={selected.name}
            onChange={(event) => {
              setSelectedName(event.target.value);
              setPasted('');
            }}
            className="w-full rounded-lg border border-neutral-800 bg-neutral-950/70 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/40"
          >
            {verifiable.map((asset) => (
              <option key={asset.name} value={asset.name}>
                {asset.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label
          htmlFor="checksum-pasted-hash"
          className="mb-1.5 block mono-text text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400"
        >
          Paste the SHA-256 printed by your terminal
        </label>
        <textarea
          id="checksum-pasted-hash"
          value={pasted}
          onChange={(event) => setPasted(event.target.value)}
          rows={2}
          spellCheck={false}
          autoComplete="off"
          placeholder={`Paste the 64-character digest for ${selected.name}…`}
          className="w-full resize-y rounded-lg border border-neutral-800 bg-neutral-950/70 px-3 py-2.5 font-mono text-xs text-slate-200 placeholder:text-slate-500 outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/40"
        />
      </div>

      <div
        role="status"
        aria-live="polite"
        data-checksum-result={status}
        className={
          status === 'match'
            ? 'hud-success-note'
            : status === 'mismatch' || status === 'invalid'
              ? 'hud-error'
              : 'rounded-lg border border-neutral-800 bg-neutral-950/50 px-3 py-2.5 font-mono text-xs text-slate-400'
        }
      >
        {status === 'match' && (
          <span className="inline-flex items-start gap-2">
            <CheckIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Match — this digest matches the published SHA-256 for {selected.name}.
            </span>
          </span>
        )}
        {status === 'mismatch' && (
          <span>
            Mismatch — this digest does not match the published SHA-256 for {selected.name}.
            Do not use the download; delete it and download it again.
          </span>
        )}
        {status === 'invalid' && (
          <span>
            That does not contain a 64-character hexadecimal SHA-256 digest. Paste the full
            output of sha256sum {selected.name}.
          </span>
        )}
        {status === 'idle' && (
          <span>
            Expected SHA-256 for {selected.name}:{' '}
            <code className="break-all text-emerald-300">{expected}</code>
          </span>
        )}
      </div>

      <div className="space-y-3">
        <CodeBlock label="verify digest" code={`sha256sum ${selected.name}`} />
        <CodeBlock
          label="one-line check · terminal"
          code={`echo "${expected}  ${selected.name}" | sha256sum -c -`}
        />
      </div>
      <p className="text-xs text-slate-400 leading-relaxed">
        Run these commands in the directory that contains the downloaded file. The one-line
        check prints <code className="text-slate-300">{selected.name}: OK</code> when the
        file matches.
      </p>
    </div>
  );
}
