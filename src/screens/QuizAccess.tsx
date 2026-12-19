import { useEffect, useState, type FormEvent } from 'react';
import { usingSampleData } from '../api';
import type { Account, Payment } from '../api/account';
import { signInSample } from '../auth/demo';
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
/** The monthly price, for screens shown before the account (which carries
 * the real one) has loaded. */
export const PRICE_INR = 250;

/** Shown in place of the quiz screens until the reader has quiz access:
 * sign in or create an account, then pay. */
export function QuizAccess({ reader }: { reader: ReaderAccount }) {
  const { user, account, error } = reader;
  let body: React.ReactNode;
  if (user === undefined) body = <div className="loading">Checking sign-in…</div>;
  else if (!user)
    body = (
      <SignIn
        eyebrow="Quizzes"
        titles={['Create an account to take quizzes', 'Sign in to take quizzes']}
        note={
          <>
            Quizzes are drafted from the clippings of the period you pick, and every answer is traced to its source.
            Quizzes cost ₹{PRICE_INR} a month.
          </>
        }
      />
    );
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

interface SignInProps {
  eyebrow: string;
  /** Card titles for [create account, sign in]. */
  titles: [string, string];
  note: React.ReactNode;
}

/** Create an account or sign in. Sample data has no accounts to check, so it
 * offers a stand-in reader rather than a form that would take real details. */
export function SignIn(props: SignInProps) {
  if (!usingSampleData) return <SignInForm {...props} />;
  return (
    <Card eyebrow={props.eyebrow} title={props.titles[1]}>
      <div className="note">{props.note}</div>
      <button className="btn primary" onClick={signInSample}>
        Continue as the sample reader
      </button>
      <div className="note">
        This is the sample version. The real one asks for Google, or an email and password, here.
      </div>
    </Card>
  );
}

/** Google, or email + password. */
function SignInForm({ eyebrow, titles, note }: SignInProps) {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setInfo(null);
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
      setInfo(`We’ve emailed a password reset link to ${email.trim()}.`);
    });
  };

  return (
    <Card eyebrow={eyebrow} title={mode === 'signup' ? titles[0] : titles[1]}>
      <div className="note">{note}</div>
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
        {info && <div className="notice">{info}</div>}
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

/** The UPI QR code to scan, with the amount, UPI ID and reference. */
function PayBox({ reader }: { reader: ReaderAccount }) {
  const [payment, setPayment] = useState<Payment | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    reader.api?.payment().then(
      (p) => live && setPayment(p),
      (err: unknown) => live && setError(errorMessage(err)),
    );
    return () => {
      live = false;
    };
  }, [reader.api]);

  if (error) return <div className="error">Couldn’t load the payment details: {error}</div>;
  if (!payment) return <div className="loading">Loading the payment QR code…</div>;
  return (
    <div className="pay-box">
      <img className="pay-qr" src={payment.qrPng} width={200} height={200} alt={`UPI QR code to pay ₹${payment.amountInr}`} />
      <dl className="pay-details">
        <dt>Amount</dt>
        <dd>₹{payment.amountInr}</dd>
        <dt>UPI ID</dt>
        <dd>
          {payment.upiId}
          <div className="meta">{payment.payeeName}</div>
        </dd>
        <dt>Reference</dt>
        <dd>
          <b>{payment.ref}</b>
          <div className="meta">Already in the QR code’s payment note. Add it to the note if you pay by UPI ID.</div>
        </dd>
        <dd className="pay-app">
          <a className="link" href={payment.upiUri}>
            On your phone? Open in a UPI app
          </a>
        </dd>
      </dl>
    </div>
  );
}

function Subscribe({ reader, account }: { reader: ReaderAccount; account: Account }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [showQr, setShowQr] = useState(false);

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
      <Card eyebrow="Payment" title="Thanks! We’re checking your payment">
        <div className="notice access-sent">
          We’ll match your payment (reference <b>{account.ref}</b>) and switch on your quiz access, usually within a
          day. We’ll email <b>{account.email}</b> from {SUPPORT_EMAIL} when it’s on.
        </div>
        {error && <div className="error">{error}</div>}
        <div className="access-actions">
          <button className="btn outline" onClick={recheck} disabled={checking}>
            {checking ? 'Checking…' : 'Check my access again'}
          </button>
          <button className="link" onClick={() => setShowQr(!showQr)}>
            {showQr ? 'Hide the QR code' : 'Haven’t paid yet? Show the QR code'}
          </button>
        </div>
        {showQr && <PayBox reader={reader} />}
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
        <li>Scan the QR code below with any UPI app (GPay, PhonePe, Paytm, your bank’s app) and pay {price}.</li>
        <li>
          Press <b>I’ve paid</b>.
        </li>
        <li>We check the payment and switch on your access, usually within a day. We’ll email you when it’s on.</li>
      </ol>
      <PayBox reader={reader} />
      {error && <div className="error">{error}</div>}
      <button className="btn primary" onClick={confirm} disabled={busy}>
        {busy ? 'Saving…' : `I’ve paid ${price}`}
      </button>
      <div className="meta">
        Signed in as {account.email} · <SignOutLink />
      </div>
    </Card>
  );
}
