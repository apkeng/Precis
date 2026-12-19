import { useEffect } from 'react';
import { usingSampleData } from '../api';
import { ClipButton } from '../components/ClipButton';
import { Plate } from '../components/Plate';
import { Tags } from '../components/Tags';
import { NOTE_LIMIT, type SyncStatus } from '../lib/clipStore';
import { fmtDate } from '../lib/dates';
import { library, useLibrary } from '../lib/library';

const STATUS: Record<SyncStatus, string> = {
  loading: 'Getting your latest clippings…',
  saved: 'Saved to your account. Sign in on any device to see them.',
  saving: 'Saving…',
  offline: 'Couldn’t reach your account. Changes are kept here and will be sent when you’re back online.',
};

/** The reader's cuttings book: stories they clipped, each with a note. */
export function Clippings({ onOpen, onRead }: { onOpen: (id: string) => void; onRead: () => void }) {
  const { clips, clipStatus } = useLibrary();
  // Opened to see what's there: catch up with other browsers.
  useEffect(() => void library.refreshClips(), []);
  return (
    <main className="cuttings">
      <div className="cuttings-inner">
        <div className="page-head">
          <h1>My clippings</h1>
          <div className="sub">
            Stories you cut out, with your own notes.{' '}
            <span role="status">
              {usingSampleData ? 'In the sample version they stay in this browser.' : STATUS[clipStatus]}
            </span>
          </div>
        </div>
        {clips.length === 0 && clipStatus === 'loading' ? null : clips.length === 0 ? (
          <div className="empty">
            <div className="big">Your cuttings book is empty.</div>
            <div className="small">Press Clip on any story to paste it in here.</div>
            <button className="btn primary" onClick={onRead}>
              Read the paper
            </button>
          </div>
        ) : (
          <div className="cuttings-grid">
            {clips.map(({ event: e, note }) => (
              <article key={e.id} className="cutting">
                <div className="cutting-plate">
                  <Plate event={e} />
                </div>
                <div className="tagrow">
                  <span className="meta">{fmtDate(e.date)}</span>
                  <Tags topics={e.topics} />
                </div>
                <h2 className="hl small">
                  <button onClick={() => onOpen(e.id)}>{e.title}</button>
                </h2>
                <textarea
                  id={`note-${e.id}`}
                  aria-label={`Note on ${e.title}`}
                  placeholder="Why does this matter for the exam?"
                  value={note}
                  onChange={(ev) => library.setNote(e.id, ev.target.value)}
                  rows={3}
                  maxLength={NOTE_LIMIT}
                />
                <div className="story-foot">
                  <button className="link" onClick={() => onOpen(e.id)}>
                    Read again
                  </button>
                  <ClipButton event={e} />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
