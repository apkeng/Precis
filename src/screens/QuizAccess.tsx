import { useState, type FormEvent } from 'react';
import type { Account } from '../api/account';
import {
  authErrorMessage,
  resetPassword,
  signInWithEmail,
  signInWithGoogle,
  signOut,
  signUpWithEmail,
} from '../auth/reader';
import type { ReaderAccount } from '../auth/useAccount';
import { fmtDate } from '../lib/dates';
import { errorMessage } from '../lib/useAsync';

export const SUPPORT_EMAIL = 'support@truesight.community';

/** Shown in place of the quiz screens until the reader has quiz access:
 * sign in or create an account, then confirm payment. */
export function QuizAccess({ reader }: { reader: ReaderAccount }) {
  const { user, account, error } = reader;
  let body: React.ReactNode;
  if (user === undefined) body = <div className="loading">Checking sign-in…</div>;
  else if (!user) body = <SignIn />;
  else if (error)
    body = (
      <Card eyebrow="Quizzes" title="Couldn’t load your account">
        <div className="error">{error}</div>
        <div className="access-actions">
          <button className="btn outline" onClick={reader.refresh}>
            Try again
          </button>
          <SignOutLink />
        </div>
      </Card>
    );
  else if (!account) body = <div className="loading">Loading your account…</div>;
  else body = <Subscribe reader={reader} account={account} />;
  return <main className="access">{body}</main>;
}

function Card({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <div className="card access-card">
      <div className="eyebrow accent">{eyebrow}</div>
      <h1>{title}</h1>
      {children}
    </div>
  );
}

function SignOutLink() {
  return (
    <button className="link access-signout" onClick={() => signOut()}>
      Sign out
    </button>
  );
}

function SignIn() {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      await action();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    run(() =>
      mode === 'signup' ? signUpWithEmail(name.trim(), email.trim(), password) : signInWithEmail(email.trim(), password),
    );
  };
  const forgot = () => {
    if (!email.trim()) return setError('Enter your email above, then press “Forgot password?” again.');
    run(async () => {
      await resetPassword(email.trim());
      setNote(`We’ve emailed a password reset link to ${email.trim()}.`);
    });
  };

  return (
    <Card
      eyebrow="Quizzes"
      title={mode === 'signup' ? 'Create an account to take quizzes' : 'Sign in to take quizzes'}
    >
      <div className="note">
        Quizzes are drafted from the clippings of the period you pick, and every answer is traced to its source.
        {mode === 'signup' && ' After you sign up, subscribe for ₹500 a month.'}
      </div>
      <div className="segmented access-tabs">
        <button className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')} type="button">
          Create account
        </button>
        <button className={mode === 'signin' ? 'on' : ''} onClick={() => setMode('signin')} type="button">
          Sign in
        </button>
      </div>
      <button className="btn outline access-google" onClick={() => run(signInWithGoogle)} disabled={busy}>
        Continue with Google
      </button>
      <div className="access-or">or with email</div>
      <form className="access-form" onSubmit={submit}>
        {mode === 'signup' && (
          <label className="access-field">
            <span>Name</span>
            <input className="date-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
        )}
        <label className="access-field">
          <span>Email</span>
          <input
            className="date-input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </label>
        <label className="access-field">
          <span>Password</span>
          <input
            className="date-input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            minLength={6}
            required
          />
        </label>
        {error && <div className="error">{error}</div>}
        {note && <div className="notice">{note}</div>}
        <div className="access-actions">
          <button className="btn primary" type="submit" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signup' ? 'Create account →' : 'Sign in →'}
          </button>
          {mode === 'signin' && (
            <button className="link" type="button" onClick={forgot} disabled={busy}>
              Forgot password?
            </button>
          )}
        </div>
      </form>
    </Card>
  );
}

function Subscribe({ reader, account }: { reader: ReaderAccount; account: Account }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const confirm = async () => {
    if (!reader.api) return;
    setBusy(true);
    setError(null);
    try {
      reader.setAccount(await reader.api.confirmPayment());
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const recheck = async () => {
    setChecking(true);
    await reader.refresh();
    setChecking(false);
  };

  const price = `₹${account.priceInr}`;
  if (account.status === 'payment_pending') {
    return (
      <Card eyebrow="Payment" title="Please check your email for next steps">
        <div className="notice access-sent">
          You would have received one from <b>{SUPPORT_EMAIL}</b>, sent to <b>{account.email}</b>. It has a UPI QR
          code for {price}. Once we’ve matched your payment, we’ll email you again to say your access is on.
        </div>
        <div className="note">
          Can’t find it? Check your spam folder. Your payment reference is <b>{account.ref}</b>.
        </div>
        {error && <div className="error">{error}</div>}
        <div className="access-actions">
          <button className="btn outline" onClick={recheck} disabled={checking}>
            {checking ? 'Checking…' : 'Check my access again'}
          </button>
          <button className="link" onClick={confirm} disabled={busy}>
            {busy ? 'Sending…' : 'Send the email again'}
          </button>
        </div>
        <div className="meta">
          Signed in as {account.email} · <SignOutLink />
        </div>
      </Card>
    );
  }

  const expired = account.status === 'expired' && account.accessUntil;
  return (
    <Card eyebrow="Subscribe" title={expired ? 'Your quiz access has ended' : `Quizzes for ${price} a month`}>
      <div className="note">
        {expired && <>Your access ran until {fmtDate(account.accessUntil!)}. Renew to keep practising. </>}
        {price} gives you {account.days} days of unlimited quizzes on any period and topic, plus the quick quiz on every
        event. Pay by UPI.
      </div>
      <ol className="access-steps">
        <li>Press <b>Confirm payment</b>. We’ll email you a UPI QR code from {SUPPORT_EMAIL}.</li>
        <li>Scan it with any UPI app and pay {price}.</li>
        <li>We’ll email you once your access is on, usually within a day.</li>
      </ol>
      {error && <div className="error">{error}</div>}
      <button className="btn primary" onClick={confirm} disabled={busy}>
        {busy ? 'Sending…' : `Confirm payment · ${price}`}
      </button>
      <div className="meta">
        Signed in as {account.email} · <SignOutLink />
      </div>
    </Card>
  );
}
