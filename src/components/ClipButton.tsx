import { createContext, useContext } from 'react';
import type { EventSummary } from '../api';
import { useLibrary } from '../lib/library';

/** What pressing Clip does: the app saves the story, or asks the reader to
 * sign in first. */
export const ClipContext = createContext<(event: EventSummary) => void>(() => {});

/** Cuts a story out for the reader's clippings, or puts it back. */
export function ClipButton({ event }: { event: EventSummary }) {
  const on = useLibrary().clips.some((c) => c.event.id === event.id);
  const clip = useContext(ClipContext);
  return (
    <button
      className={'clip-btn' + (on ? ' on' : '')}
      aria-pressed={on}
      aria-label={`${on ? 'Remove from' : 'Add to'} my clippings: ${event.title}`}
      onClick={(ev) => {
        ev.stopPropagation();
        clip(event);
      }}
    >
      <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <circle cx="5" cy="5" r="2.4" />
        <circle cx="5" cy="15" r="2.4" />
        <path d="M7 6.5 18 15M7 13.5 18 5" strokeLinecap="round" />
      </svg>
      {on ? 'Clipped' : 'Clip'}
    </button>
  );
}
