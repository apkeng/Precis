import type { EventSummary } from '../api';
import { Tags } from '../components/Tags';
import type { ReaderAccount } from '../auth/useAccount';
import { fmtDate } from '../lib/dates';
import { SignIn } from './QuizAccess';

interface Props {
  reader: ReaderAccount;
  /** The event the reader tried to open, when known: shown as a teaser. */
  event?: EventSummary;
  onBack?: () => void;
  backLabel?: string;
}

/** In place of an event's full analysis (and chronology) until the reader
 * signs in. Headlines stay public; reading on needs a free account. */
export function ReadGate({ reader, event, onBack, backLabel }: Props) {
  return (
    <main className="page read-gate">
      {onBack && (
        <button className="back" onClick={onBack}>
          ← {backLabel ?? 'Back'}
        </button>
      )}
      {event && (
        <div className="event-head read-gate-teaser">
          <div className="tagrow">
            <span className="eyebrow accent">{fmtDate(event.date)}</span>
            <Tags topics={event.topics} large full />
          </div>
          <h1>{event.title}</h1>
          <p className="dek">{event.dek}</p>
        </div>
      )}
      <div className="access">
        {reader.user === undefined ? (
          <div className="loading">Checking sign-in…</div>
        ) : (
          <SignIn
            eyebrow="Free account"
            titles={['Create a free account to read on', 'Sign in to read on']}
            note={
              <>
                Each event’s full analysis (what happened, why it matters, Prelims facts, the Mains angle, its sources and
                chronology) is open to signed-in readers. Creating an account is free; quizzes are a paid add-on.
              </>
            }
          />
        )}
      </div>
    </main>
  );
}
