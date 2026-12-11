import { useEffect, useState, type ReactNode } from 'react';

/** A "please wait" notice for a request that may take a while: a spinner,
 * the message, and the seconds waited so far (since `since`, or since the
 * notice appeared). */
export function Waiting({ since, children }: { since?: number; children: ReactNode }) {
  const [shownAt] = useState(Date.now);
  const [now, setNow] = useState(Date.now());
  since ??= shownAt;
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, []);
  const seconds = Math.max(0, Math.floor((now - since) / 1000));
  return (
    <div className="waiting" role="status" aria-live="polite">
      <span className="spinner" aria-hidden />
      <div className="waiting-body">{children}</div>
      {seconds >= 1 && <span className="waiting-time">{seconds}s</span>}
    </div>
  );
}
