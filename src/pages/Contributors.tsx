import { useCallback, useState } from 'react';
import AnimatedContent from '../components/AnimatedContent/AnimatedContent';
import Breadcrumbs from '../components/Breadcrumbs';
import ContributorProfileModal from '../components/ContributorProfileModal';
import SpotlightCard from '../components/SpotlightCard/SpotlightCard';
import TextType from '../components/TextType/TextType';
import HudBadge from '../components/ui/HudBadge';
import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';
import { ArrowRightIcon, TerminalIcon } from '../components/ui/icons';
import {
  MEMBERS,
  SPOTLIGHT_STYLE,
  type Contributor,
} from '../data/contributors';

export default function Contributors() {
  const [selected, setSelected] = useState<Contributor | null>(null);
  const closeProfile = useCallback(() => setSelected(null), []);

  return (
    <>
      <div className="fixed top-0 left-1/4 w-[500px] h-[500px] bg-cyan-500/5 rounded-full blur-[140px] pointer-events-none animate-pulse-glow -z-20" />
      <div
        className="fixed bottom-0 right-1/4 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-[160px] pointer-events-none animate-pulse-glow -z-20"
        style={{ animationDelay: '2s' }}
      />

      <header className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-10 sm:pb-12 text-center">
        <div className="flex justify-center">
          <Breadcrumbs
            items={[
              { name: 'Home', path: '/' },
              { name: 'Contributors', path: '/contributors/' },
            ]}
          />
        </div>
        <HudButton to="/" variant="ghost" size="sm" arrow="left" className="mb-5">
          Return to Main Operations Terminal
        </HudButton>
        <div className="flex justify-center mb-4">
          <HudBadge tone="cyan" ping>
            Core Development Matrix
          </HudBadge>
        </div>
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white mb-4 text-balance">
          Development team &amp;{' '}
          <span className="brand-gradient-text">Contributors</span>
        </h1>
        <p className="text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Meet the architects maintaining the codebase, engineering the kernel
          components, and building clean system documentation layouts.
        </p>
        <p className="mt-5 inline-flex items-center gap-2 text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.16em] text-cyan-300/70">
          <span
            className="hud-status-dot hud-status-dot--pulse"
            data-tone="cyan"
            aria-hidden="true"
          />
          Select a node card to open its full dossier
        </p>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 sm:pb-24"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 items-stretch mt-4 sm:mt-8">
          {MEMBERS.map((member, i) => (
            <AnimatedContent
              key={member.name}
              distance={28}
              blur={6}
              duration={0.9}
              ease="power3.out"
              threshold={0.12}
              delay={i * 0.08}
              once
              className="h-full"
            >
              <SpotlightCard
                spotlightColor={
                  member.tone === 'emerald'
                    ? 'rgba(52, 211, 153, 0.22)'
                    : 'rgba(34, 211, 238, 0.22)'
                }
                intensity={1.1}
                theme="dark"
                className="hud-person-card group relative h-full flex flex-col justify-between rounded-3xl hud-frame"
                style={SPOTLIGHT_STYLE}
                {...({ 'data-tone': member.tone } as Record<string, string>)}
              >
                <span
                  aria-hidden="true"
                  className="absolute right-6 top-6 font-mono text-[9px] uppercase tracking-[0.18em] text-cyan-400/40"
                >
                  [{member.nodeId}]
                </span>

                <div>
                  <div className="flex items-center gap-3.5 sm:gap-4 mb-6 pr-14">
                    <div className="hud-avatar" data-tone={member.tone}>
                      {member.initials}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                        {member.name}
                      </h2>
                      <p className={`text-xs font-mono ${member.roleClass}`}>
                        {member.role}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm text-slate-400 leading-relaxed mb-6">
                    {member.bio}
                  </p>

                  <div className="mb-6">
                    <span className="hud-label mb-2">
                      Primary Operations Area
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {member.areas.map((area) => (
                        <span
                          key={area}
                          className="hud-chip"
                          data-tone={member.tone}
                        >
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-neutral-900/60 flex flex-col items-start gap-2.5 text-[11px] font-mono text-slate-400 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-3 sm:gap-y-2">
                  <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                    <span className="text-slate-400">Node Status:</span>
                    <span
                      className={`flex items-center gap-1.5 ${member.statusClass}`}
                    >
                      <span
                        className="hud-status-dot hud-status-dot--pulse"
                        data-tone={member.tone}
                        aria-hidden="true"
                      />
                      {member.status}
                    </span>
                  </span>
                  <span className="hud-card-cue">
                    Open Dossier
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelected(member)}
                  aria-label={`Open profile for ${member.name}, ${member.role}`}
                  aria-haspopup="dialog"
                  data-tone={member.tone}
                  className="hud-person-trigger"
                >
                  <span className="sr-only">Open node dossier</span>
                </button>
              </SpotlightCard>
            </AnimatedContent>
          ))}
        </div>
      </main>

      <section
        aria-label="Team status terminal"
        className="max-w-3xl mx-auto px-4 sm:px-6 pb-20 sm:pb-24 w-full"
      >
        <HudPanel
          tone="cyan"
          className="shadow-2xl"
          innerClassName="overflow-hidden text-left"
        >
          <div className="hud-terminal__bar">
            <TerminalIcon className="h-3.5 w-3.5 shrink-0 text-cyan-300/80" aria-hidden="true" />
            <span>antheros-team</span>
            <TextType
              as="span"
              text=" --list --online"
              typingSpeed={55}
              initialDelay={250}
              pauseDuration={60000}
              loop={false}
              startOnVisible
              showCursor
              cursorStyle="character"
              cursorCharacter="▌"
              cursorColor="#22d3ee"
              cursorBlinkDuration={1.1}
              typeEffect="fade"
              className="text-slate-300 mono-text text-xs"
            />
          </div>
          <div className="hud-terminal__body">
            <p className="text-slate-400">
              // Compiled distribution asset tree nodes updated successfully.
            </p>
            <p className="mt-1 text-white">
              <span className="text-cyan-400">Total Nodes Online:</span> 2
              Active Maintainers
            </p>
            <p className="text-slate-400">
              <span className="text-slate-400">-</span> Core Systems Base Layer:
              [Anagh Barnwal]
            </p>
            <p className="text-slate-400">
              <span className="text-slate-400">-</span> Documentation Pipeline
              Node: [Deepjyoti]
            </p>
          </div>
        </HudPanel>
      </section>

      <ContributorProfileModal member={selected} onClose={closeProfile} />
    </>
  );
}
