import { useState } from 'react';
import { ArrowRight, Moon, Sparkles, Sun, Ticket } from 'lucide-react';
import { request, setSession, type AuthResponse, type User } from '../api';

type Mode = 'login' | 'register';

export default function Auth({ theme, onToggleTheme, onAuthenticated }: {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onAuthenticated: (user: User) => void;
}) {
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = mode === 'register' ? { name, email, password } : { email, password };
      const result = await request<AuthResponse>(`/api/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setSession(result.access_token, result.user);
      onAuthenticated(result.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function switchMode() {
    setMode(mode === 'login' ? 'register' : 'login');
    setError('');
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <button
          className="theme-toggle auth-theme"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <div className="brand">
          <span className="brand-icon"><Ticket /></span> eventflow
        </div>
        <p className="eyebrow">YOUR NEXT GREAT MEMORY STARTS HERE</p>
        <h1>{mode === 'login' ? 'Welcome back.' : 'Join the experience.'}</h1>
        <p className="muted">Discover events worth leaving the house for.</p>

        <form onSubmit={submit} className="auth-form">
          {mode === 'register' && (
            <label>
              Your name
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Morgan" />
            </label>
          )}
          <label>
            Email address
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
          </label>
          <button className="primary wide flex items-center justify-center gap-2" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={17} />
          </button>
        </form>

        <p className="switch">
          {mode === 'login' ? 'New to EventFlow?' : 'Already have an account?'}{' '}
          <button onClick={switchMode}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button>
        </p>
        {error && <p className="notice error">{error}</p>}
      </section>

      <aside className="auth-art">
        <div className="auth-orb"></div>
        <div className="auth-grid" aria-hidden="true"></div>
        <div className="art-copy">
          <span className="poster-eyebrow">INDEPENDENT TICKETING · 2026</span>
          <h2>Moments<br /><em>that move you.</em></h2>
          <p>Live music. New ideas. Shared experiences.</p>
          <div className="auth-pills">
            <span>Music</span><span>Ideas</span><span>Theatre</span>
          </div>
        </div>
        <div className="floating-ticket">
          <div className="floating-ticket-top"><span>ADMIT ONE</span><Sparkles size={17} /></div>
          <b>THE GOOD STUFF</b>
          <small>is happening soon</small>
          <div className="barcode" aria-hidden="true"></div>
        </div>
      </aside>
    </main>
  );
}
