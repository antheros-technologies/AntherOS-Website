import { useState } from 'react';
import { Link } from 'react-router-dom';
import HudBadge from '../components/ui/HudBadge';
import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';
import { CheckIcon, LockIcon, MailIcon, TerminalIcon } from '../components/ui/icons';
import { getAuthApp } from '../lib/firebase';
import { dispatchToast } from '../lib/toast';
import { useSession, userAvatarSrc } from '../lib/session';

type BusyAction = 'verify' | 'reset' | 'logout' | null;

export default function Account() {
  const { user, logout, authReady } = useSession();
  const [busy, setBusy] = useState<BusyAction>(null);
  const [resetSent, setResetSent] = useState(false);
  const [verifySent, setVerifySent] = useState(false);

  const provider = user?.provider ?? '';
  const isPasswordAccount = provider === 'password' || provider === '';
  const isVerified = user?.emailVerified === true;

  const sendVerification = async () => {
    if (!user) return;
    setBusy('verify');
    try {
      const { getAuth, sendEmailVerification } = await import('firebase/auth');
      const auth = getAuth(getAuthApp());
      const current = auth.currentUser;
      if (!current) throw new Error('No active Firebase session');
      await sendEmailVerification(current);
      setVerifySent(true);
      dispatchToast('Verification email sent');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      dispatchToast(`Could not send verification: ${message.replace('Firebase: ', '')}`);
    } finally {
      setBusy(null);
    }
  };

  const sendReset = async () => {
    if (!user?.email) return;
    setBusy('reset');
    try {
      const { getAuth, sendPasswordResetEmail } = await import('firebase/auth');
      const auth = getAuth(getAuthApp());
      await sendPasswordResetEmail(auth, user.email);
      setResetSent(true);
      dispatchToast('Password reset email sent');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      dispatchToast(`Could not send reset email: ${message.replace('Firebase: ', '')}`);
    } finally {
      setBusy(null);
    }
  };

  const handleLogout = async () => {
    setBusy('logout');
    await logout();
    dispatchToast('Session disconnected');
  };

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="relative flex-grow flex items-center justify-center px-4 py-10 sm:py-16"
    >
      <div className="fixed top-1/4 left-1/4 w-[400px] h-[400px] bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="fixed bottom-1/4 right-1/4 w-[400px] h-[400px] bg-purple-500/5 rounded-full blur-[120px] pointer-events-none -z-10" />

      <div className="w-full max-w-xl space-y-4">
        <header className="text-center">
          <div className="flex justify-center mb-3">
            <HudBadge tone="cyan" ping>
              Auth_Node // Account
            </HudBadge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Control Hub <span className="brand-gradient-text">Account.</span>
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Session, verification and password controls for your AntherOS identity.
          </p>
        </header>

        {!authReady ? (
          <HudPanel tone="cyan" innerClassName="p-6 sm:p-8">
            <div
              role="status"
              className="flex items-center justify-center gap-3 py-4 text-sm text-slate-300"
            >
              <span className="hud-spinner" aria-hidden="true" />
              Restoring session…
            </div>
          </HudPanel>
        ) : !user ? (
          <HudPanel tone="cyan" innerClassName="p-6 sm:p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-cyan-500/30 bg-cyan-500/10">
              <LockIcon className="h-5 w-5 text-cyan-300" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-bold text-white">No active session</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-slate-400 leading-relaxed">
              Sign in with an AntherOS account or create a new identity node to access
              account controls.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <HudButton to="/login" variant="primary" size="md" arrow="right">
                Sign In
              </HudButton>
              <HudButton to="/" variant="ghost" size="md" arrow="left">
                Return to Core Node
              </HudButton>
            </div>
          </HudPanel>
        ) : (
          <>
            <HudPanel tone="cyan" innerClassName="p-5 sm:p-7">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <img
                  src={userAvatarSrc(user)}
                  alt=""
                  width={64}
                  height={64}
                  className="h-16 w-16 shrink-0 rounded-2xl border border-cyan-500/30 bg-neutral-900 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-lg sm:text-xl font-bold text-white">
                      {user.name || user.email || 'Authenticated Node'}
                    </h2>
                    <HudBadge tone={isVerified ? 'emerald' : 'amber'} dot={false}>
                      {isVerified ? 'Verified' : 'Unverified'}
                    </HudBadge>
                  </div>
                  {user.email && (
                    <p className="mt-1 truncate text-sm text-slate-400">{user.email}</p>
                  )}
                  <p className="mt-1 mono-text text-[10px] uppercase tracking-[0.14em] text-slate-400">
                    UID {user.uid ? user.uid.slice(0, 12) : 'unknown'}
                    {provider ? ` · ${provider.replace('.com', '')}` : ''}
                  </p>
                </div>
              </div>

              {!isVerified && (
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 text-xs sm:text-sm text-amber-100/90">
                  <MailIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p>
                      Your email address is not verified yet. Open the link we sent to
                      finish securing your account.
                    </p>
                    <div className="mt-3">
                      <HudButton
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={busy !== null}
                        onClick={() => void sendVerification()}
                        arrow="none"
                      >
                        {verifySent
                          ? 'Verification email sent — check your inbox'
                          : busy === 'verify'
                            ? 'Sending…'
                            : 'Resend verification email'}
                      </HudButton>
                    </div>
                  </div>
                </div>
              )}
            </HudPanel>

            <HudPanel tone="purple" innerClassName="p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <TerminalIcon className="h-4 w-4 text-purple-300" aria-hidden="true" />
                Security controls
              </h2>
              <ul className="mt-4 space-y-3 text-sm">
                <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-900/80 bg-neutral-950/50 px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-white">Email verification</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {isVerified
                        ? 'Your email address has been verified.'
                        : 'Confirm ownership of your email address.'}
                    </p>
                  </div>
                  {isVerified ? (
                    <span className="inline-flex items-center gap-1.5 mono-text text-[10px] uppercase tracking-[0.12em] text-emerald-300">
                      <CheckIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      Verified
                    </span>
                  ) : (
                    <HudButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={busy !== null}
                      onClick={() => void sendVerification()}
                    >
                      {busy === 'verify' ? 'Sending…' : 'Send email'}
                    </HudButton>
                  )}
                </li>
                <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-900/80 bg-neutral-950/50 px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-white">Password reset</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {isPasswordAccount
                        ? 'Send a secure reset link to your email address.'
                        : 'This account signs in with Google — no password is stored.'}
                    </p>
                  </div>
                  {isPasswordAccount ? (
                    <HudButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={busy !== null || !user.email}
                      onClick={() => void sendReset()}
                    >
                      {busy === 'reset'
                        ? 'Sending…'
                        : resetSent
                          ? 'Send again'
                          : 'Send reset link'}
                    </HudButton>
                  ) : (
                    <span className="mono-text text-[10px] uppercase tracking-[0.12em] text-slate-400">
                      Google SSO
                    </span>
                  )}
                </li>
              </ul>
            </HudPanel>

            <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-400 transition-colors hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                ← Return to Core Node
              </Link>
              <HudButton
                type="button"
                variant="danger"
                size="sm"
                disabled={busy !== null}
                onClick={() => void handleLogout()}
                arrow="none"
              >
                {busy === 'logout' ? 'Disconnecting…' : 'Disconnect session'}
              </HudButton>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
