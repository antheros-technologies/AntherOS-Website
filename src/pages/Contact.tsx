import AnimatedContent from '../components/AnimatedContent/AnimatedContent';
import Breadcrumbs from '../components/Breadcrumbs';
import HudBadge from '../components/ui/HudBadge';
import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';
import { MailIcon } from '../components/ui/icons';
import { decodedContactEmail } from '../lib/firebase';

const MAIL_PROVIDERS = [
  {
    name: 'Gmail',
    tone: 'red',
    url: (to: string, subject: string) =>
      `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${subject}`,
  },
  {
    name: 'Outlook / Hotmail',
    tone: 'blue',
    url: (to: string, subject: string) =>
      `https://outlook.live.com/default.aspx?rru=compose&to=${to}&subject=${subject}`,
  },
  {
    name: 'Yahoo Mail',
    tone: 'purple',
    url: (to: string) => `https://compose.mail.yahoo.com/?to=${to}`,
  },
] as const;

export default function Contact() {
  const openMail = (provider: (typeof MAIL_PROVIDERS)[number]) => {
    const target = decodedContactEmail();
    const subject = encodeURIComponent('AntherOS Core Ecosystem Inquiry');
    window.open(provider.url(target, subject), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="relative">
      <div className="fixed top-0 left-1/4 w-[500px] h-[500px] bg-cyan-500/5 rounded-full blur-[140px] pointer-events-none -z-20" />
      <div
        className="fixed bottom-0 right-1/4 w-[420px] h-[420px] bg-indigo-500/5 rounded-full blur-[140px] pointer-events-none animate-pulse-glow -z-20"
        style={{ animationDelay: '2s' }}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-16 sm:pb-20"
      >
        <AnimatedContent distance={28} blur={6} duration={0.9} ease="power3.out" threshold={0.12} once>
          <div className="flex justify-center">
            <Breadcrumbs
              items={[
                { name: 'Home', path: '/' },
                { name: 'Contact', path: '/contact/' },
              ]}
            />
          </div>
          <div className="flex justify-center mb-6">
            <HudButton to="/" variant="ghost" size="sm" arrow="left">
              Return to Core Node
            </HudButton>
          </div>
          <header className="text-center space-y-4 mb-12 sm:mb-16">
            <HudBadge tone="cyan" ping className="px-3.5 py-1.5 text-[11px] sm:text-xs">
              Communications Module Active
            </HudBadge>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Connect with the <span className="brand-gradient-text">Creator</span>
            </h1>
            <p className="text-slate-400 text-sm sm:text-base max-w-md mx-auto leading-relaxed">
              Have queries regarding custom ISO targets, sub-module packages, or programming note architectures? Reach out directly through verified channels.
            </p>
          </header>

          {/* Email provider buttons (address decoded at click time, as in the original) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 w-full mb-4">
            {MAIL_PROVIDERS.map((provider) => (
              <button
                key={provider.name}
                type="button"
                onClick={() => openMail(provider)}
                className="hud-mail-btn"
                data-tone={provider.tone}
              >
                <span className="hud-mail-btn__dot" aria-hidden="true" />
                <span>{provider.name}</span>
                <MailIcon className="hud-mail-btn__icon" />
              </button>
            ))}
          </div>

          <div className="space-y-4 mt-6">
            <HudPanel tone="purple" innerClassName="p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center space-x-4">
                  <span className="hud-icon-tile" data-tone="purple">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-5 h-5" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 18a3.75 3.75 0 100-7.5 3.75 3.75 0 000 7.5z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M17.34 12.452A8.074 8.074 0 0118 12c0-.335-.02-.666-.06-.992M13.5 3.75a8.966 8.966 0 014.288 1.088m-11.576 0A8.966 8.966 0 0013.5 20.25" />
                    </svg>
                  </span>
                  <div>
                    <span className="text-slate-400 font-mono text-[10px] block uppercase tracking-wider">Social Hub &amp; Support</span>
                    <span className="text-white text-sm font-bold">Instagram Direct Matrix</span>
                  </div>
                </div>
                <HudButton
                  href="https://www.instagram.com/antheros_technologies/"
                  target="_blank"
                  rel="noreferrer"
                  variant="secondary"
                  size="sm"
                  arrow="external"
                  className="w-full sm:w-auto"
                >
                  Send DM
                </HudButton>
              </div>
            </HudPanel>

            <HudPanel tone="blue" innerClassName="p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <HudBadge tone="blue" ping>
                  Discord Channel
                </HudBadge>
                <HudButton
                  href="https://discord.gg/guBqff9CJY"
                  target="_blank"
                  rel="noreferrer"
                  variant="secondary"
                  size="sm"
                  arrow="external"
                  className="w-full sm:w-auto"
                >
                  Our Official Discord
                </HudButton>
              </div>
            </HudPanel>
          </div>
        </AnimatedContent>
      </main>
    </div>
  );
}
