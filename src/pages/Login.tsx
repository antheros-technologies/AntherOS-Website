import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import HudBadge from '../components/ui/HudBadge';
import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';
import { EyeIcon, EyeOffIcon, LockIcon, MailIcon } from '../components/ui/icons';
import { assetUrl } from '../lib/assets';
import { getAuthApp } from '../lib/firebase';
import { toStoredUser, useSession } from '../lib/session';
import { dispatchToast } from '../lib/toast';

type AuthMode = 'login' | 'register' | 'reset';

const COPY: Record<
  AuthMode,
  { badge: string; title: string; subtitle: string; submit: string }
> = {
  login: {
    badge: 'Auth_Node // Sign In',
    title: 'Access Control Hub',
    subtitle: 'Authenticate terminal session to sync user profiles.',
    submit: 'Initialize Session',
  },
  register: {
    badge: 'Auth_Node // Register',
    title: 'Deploy User Profile',
    subtitle: 'Register a fresh identity node within the ecosystem database.',
    submit: 'Compile & Register Identity',
  },
  reset: {
    badge: 'Auth_Node // Recovery',
    title: 'Reset Security Passphrase',
    subtitle: 'We will email you a secure link to choose a new password.',
    submit: 'Send Reset Link',
  },
};

export default function Login() {
  const navigate = useNavigate();
  const { setUser } = useSession();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const copy = COPY[mode];
  const isLoginMode = mode === 'login';
  const isResetMode = mode === 'reset';

  const completeSession = (user: {
    email: string | null;
    uid: string;
    photoURL: string | null;
    displayName: string | null;
    emailVerified?: boolean;
    providerData?: { providerId?: string }[];
  }, message?: string) => {
    setUser(toStoredUser(user));
    if (message) dispatchToast(message);
    navigate('/account');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const authModule = await import('firebase/auth');
      const auth = authModule.getAuth(getAuthApp());

      if (isResetMode) {
        await authModule.sendPasswordResetEmail(auth, email);
        setNotice(
          `If an account exists for ${email}, a password reset link is on its way.`,
        );
        setBusy(false);
        return;
      }

      if (isLoginMode) {
        const credential = await authModule.signInWithEmailAndPassword(
          auth,
          email,
          password,
        );
        completeSession(credential.user, 'Signed in');
        return;
      }

      const credential = await authModule.createUserWithEmailAndPassword(
        auth,
        email,
        password,
      );
      // Best-effort verification email; registration still succeeds if sending fails.
      try {
        await authModule.sendEmailVerification(credential.user);
      } catch {
        /* user can resend from /account */
      }
      completeSession(credential.user, 'Account created — verification email sent');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown auth fault';
      setError(`[ERR_AUTH_FAIL]: ${message.replace('Firebase: ', '')}`);
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    try {
      const { getAuth, signInWithPopup, GoogleAuthProvider } = await import('firebase/auth');
      const auth = getAuth(getAuthApp());
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      completeSession(result.user, 'Signed in with Google');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown OAuth fault';
      setError(`[ERR_GOOGLE_OAUTH]: ${message.replace('Firebase: ', '')}`);
    }
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex-grow min-h-[70vh] flex items-center justify-center px-4 py-10 sm:p-6 relative"
    >
      <div className="fixed top-1/4 left-1/4 w-[400px] h-[400px] bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="fixed bottom-1/4 right-1/4 w-[400px] h-[400px] bg-purple-500/5 rounded-full blur-[120px] pointer-events-none -z-10" />

      <HudPanel
        tone="cyan"
        className="w-full max-w-md shadow-2xl"
        innerClassName="p-5 sm:p-8"
      >
        <div className="text-center mb-8">
          <Link
            to="/"
            className="inline-flex items-center space-x-2 group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <img
              src={assetUrl('logo-128.webp')}
              srcSet={`${assetUrl('logo-64.webp')} 64w, ${assetUrl('logo-128.webp')} 128w`}
              sizes="32px"
              width={32}
              height={32}
              alt=""
              className="logo-blend h-8 w-8 object-contain"
            />
            <span className="text-xl font-extrabold text-white tracking-tight">
              Anther<span className="text-cyan-400">OS</span>
            </span>
          </Link>
          <div className="mt-4 flex justify-center">
            <HudBadge tone="cyan" ping>
              {copy.badge}
            </HudBadge>
          </div>
          <h1 className="text-lg font-bold text-white mt-3 tracking-tight">
            {copy.title}
          </h1>
          <p className="text-xs text-slate-400 mt-1">{copy.subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="hud-label">
              <span className="hud-label__index">[01]</span>
              Network Identity (Email)
            </label>
            <div className="hud-input-wrap">
              <MailIcon className="hud-input-icon" />
              <input
                type="email"
                id="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="hud-input"
                placeholder="root@antheros.dev"
                autoComplete="email"
              />
              <span className="hud-input-accent" aria-hidden="true" />
            </div>
          </div>
          {!isResetMode && (
            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="password" className="hud-label">
                  <span className="hud-label__index">[02]</span>
                  Security Passphrase
                </label>
                {isLoginMode && (
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="mb-2 text-xs text-cyan-300 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="hud-input-wrap">
                <LockIcon className="hud-input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="hud-input hud-input--with-action"
                  placeholder="••••••••"
                  autoComplete={isLoginMode ? 'current-password' : 'new-password'}
                />
                <button
                  type="button"
                  className="hud-input-action"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOffIcon className="h-4 w-4" />
                  ) : (
                    <EyeIcon className="h-4 w-4" />
                  )}
                </button>
                <span className="hud-input-accent" aria-hidden="true" />
              </div>
            </div>
          )}

          {notice && (
            <div role="status" className="hud-success-note">
              <span>{notice}</span>
            </div>
          )}
          {error && (
            <div role="alert" className="hud-error">
              <span>{error}</span>
            </div>
          )}

          <HudButton
            type="submit"
            variant="primary"
            size="md"
            block
            disabled={busy}
            arrow={busy ? 'none' : 'right'}
          >
            {busy ? (
              <span className="inline-flex items-center gap-2">
                <span className="hud-spinner" aria-hidden="true" />
                Processing Auth Script...
              </span>
            ) : (
              copy.submit
            )}
          </HudButton>
        </form>

        {!isResetMode && (
          <>
            <div className="hud-divider">Federated Identity Matrix</div>
            <div className="grid grid-cols-1 gap-3">
              <HudButton
                type="button"
                variant="secondary"
                size="md"
                block
                onClick={handleGoogle}
                className="font-semibold tracking-normal"
              >
                <span className="inline-flex items-center gap-2.5">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18V18.1C3.79 21.27 7.34 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V9.91H2.18C1.43 11.61 1 13.55 1 15.5s.43 3.89 1.18 5.59l3.66-2.6z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.34 1 3.79 3.73 2.18 7.39l3.66 2.64C6.71 7.31 9.04 5.38 12 5.38z" fill="#EA4335" />
                  </svg>
                  <span>Continue with Google</span>
                </span>
              </HudButton>
            </div>
          </>
        )}

        <div className="mt-6 flex flex-col items-center gap-3 text-center text-xs text-slate-400 border-t border-neutral-900/60 pt-4 sm:flex-row sm:justify-center">
          {isResetMode ? (
            <HudButton
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => switchMode('login')}
              className="tracking-normal"
            >
              ← Back to Sign In
            </HudButton>
          ) : (
            <>
              <span>{isLoginMode ? 'New node deployment?' : 'Already registered?'}</span>
              <HudButton
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => switchMode(isLoginMode ? 'register' : 'login')}
                className="tracking-normal"
              >
                {isLoginMode ? 'Create an Account' : 'Sign In instead'}
              </HudButton>
            </>
          )}
        </div>
      </HudPanel>
    </main>
  );
}
