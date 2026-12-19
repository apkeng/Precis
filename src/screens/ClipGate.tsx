import type { EventSummary } from '../api';
import type { ReaderAccount } from '../auth/useAccount';
import { SignIn } from './QuizAccess';

/** In place of clipping a story, or of My clippings, until the reader signs in. */
export function ClipGate({ reader, event, onBack }: { reader: ReaderAccount; event?: EventSummary; onBack: () => void }) {
  return (
    <main className="page">
      <button className="back" onClick={onBack}>
        ← Back
      </button>
      <div className="access">
        {reader.user === undefined ? (
          <div className="loading">Checking sign-in…</div>
        ) : (
          <SignIn
            eyebrow="Free account"
            titles={
              event
                ? ['Create a free account to save this clipping', 'Sign in to save this clipping']
                : ['Create a free account to keep clippings', 'Sign in to see your clippings']
            }
            note={
              event ? (
                <>
                  “{event.title}” will be added to your clippings as soon as you’re in, and you’ll go back to where you
                  were.
                </>
              ) : (
                <>Cut out stories as you read and add your own notes. They’re saved to your account, so you’ll see them on any device.</>
              )
            }
          />
        )}
      </div>
    </main>
  );
}
