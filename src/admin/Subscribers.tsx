import { useEffect, useState } from 'react';
import { fmtDate } from '../lib/dates';
import { errorMessage } from '../lib/useAsync';
import type { AdminApi, Subscriber, SubscriberCounts, SubscriberStatus } from './adminApi';

const DAYS = 30;

const STATUS_LABEL: Record<SubscriberStatus, string> = {
  payment_pending: 'Awaiting activation',
  active: 'Active',
  expired: 'Expired',
  new: 'No payment yet',
};

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Readers who signed up for quizzes, and activating them once their UPI
 * payment has been matched. */
export function Subscribers({ api }: { api: AdminApi }) {
  const [counts, setCounts] = useState<SubscriberCounts | null>(null);
  const [subs, setSubs] = useState<Subscriber[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const refresh = () =>
    api.subscribers().then(
      (r) => {
        setCounts(r.counts);
        setSubs(r.subscribers);
        setError(null);
      },
      (err) => setError(errorMessage(err)),
    );
  useEffect(() => {
    refresh();
  }, [api]);

  const shown = subs?.filter((s) => showAll || s.paymentConfirmedAt) ?? [];
  return (
    <main className="admin-subs">
      {counts && (
        <div className="admin-stats">
          <Stat lead value={counts.paymentConfirmed} label="Completed the confirm-payment step" />
          <Stat value={counts.awaitingActivation} label="Awaiting activation" />
          <Stat value={counts.active} label="Active subscribers" />
          <Stat value={counts.accounts} label="Accounts created" />
        </div>
      )}
      <div className="admin-row" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="section-title">Readers</div>
        <div className="segmented">
          <button className={showAll ? '' : 'on'} onClick={() => setShowAll(false)}>
            Confirmed payment
          </button>
          <button className={showAll ? 'on' : ''} onClick={() => setShowAll(true)}>
            All accounts
          </button>
        </div>
      </div>
      <div className="note muted" style={{ fontSize: 13, lineHeight: 1.5 }}>
        Match each UPI payment by the reference in its note, then activate the reader: that gives them {DAYS} days of
        quizzes and emails them a link to sign in.
      </div>
      {error && <div className="notice">Couldn’t load readers: {error}</div>}
      {!subs && !error && <div className="loading">Loading readers…</div>}
      {subs && !shown.length && (
        <div className="notice">{showAll ? 'No accounts yet.' : 'Nobody has confirmed a payment yet.'}</div>
      )}
      {shown.map((s) => (
        <SubscriberRow
          key={s.uid}
          api={api}
          sub={s}
          onChange={(next) => {
            setSubs((list) => list?.map((x) => (x.uid === next.uid ? next : x)) ?? null);
            refresh(); // counts
          }}
        />
      ))}
    </main>
  );
}

function Stat({ value, label, lead }: { value: number; label: string; lead?: boolean }) {
  return (
    <div className={'card admin-stat' + (lead ? ' lead' : '')}>
      <div className="admin-stat-value">{value}</div>
      <div className="admin-stat-label">{label}</div>
    </div>
  );
}

type Action = { days: number; label: string; primary?: boolean };

function actionsFor(s: Subscriber): Action[] {
  switch (s.status) {
    case 'payment_pending':
      return [{ days: DAYS, label: `${s.activatedAt ? 'Renew' : 'Activate'} ${DAYS} days & send login email`, primary: true }];
    case 'active':
      return [
        { days: 0, label: 'Resend login email' },
        { days: DAYS, label: `Add ${DAYS} days & email` },
      ];
    case 'expired':
      return [{ days: DAYS, label: `Renew ${DAYS} days & send login email`, primary: true }];
    case 'new':
      return [];
  }
}

function SubscriberRow({ api, sub: s, onChange }: { api: AdminApi; sub: Subscriber; onChange: (s: Subscriber) => void }) {
  const [pending, setPending] = useState<Action | null>(null); // awaiting a second click
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  const send = async (a: Action) => {
    setBusy(true);
    setError(null);
    try {
      onChange(await api.sendLoginEmail(s.uid, a.days));
      setSent(`Login email sent to ${s.email}.`);
      setPending(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const details = [
    `Ref ${s.ref}`,
    s.paymentConfirmedAt ? `confirmed payment ${when(s.paymentConfirmedAt)}` : `signed up ${when(s.createdAt)}`,
    s.accessUntil ? `access until ${fmtDate(s.accessUntil)}` : '',
    s.loginEmailSentAt ? `login email ${when(s.loginEmailSentAt)}` : '',
    s.activatedBy ? `by ${s.activatedBy}` : '',
  ].filter(Boolean);

  return (
    <div className="card admin-sub">
      <div>
        <div className="admin-sub-name">{s.name ? `${s.name} · ${s.email}` : s.email}</div>
        <div className="meta">{details.join(' · ')}</div>
        {error && <div className="error">{error}</div>}
        {sent && <div className="meta" style={{ color: 'var(--ok)' }}>{sent}</div>}
      </div>
      <div className="admin-sub-actions">
        <span className={'admin-status ' + s.status}>{STATUS_LABEL[s.status]}</span>
        {pending ? (
          <>
            <button className="btn primary sm" onClick={() => send(pending)} disabled={busy}>
              {busy ? 'Sending…' : `Yes, email ${s.email}`}
            </button>
            <button className="link" onClick={() => setPending(null)} disabled={busy}>
              Cancel
            </button>
          </>
        ) : (
          actionsFor(s).map((a) => (
            <button
              key={a.label}
              className={'btn sm ' + (a.primary ? 'primary' : 'outline')}
              onClick={() => {
                setSent(null);
                setPending(a);
              }}
            >
              {a.label}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
