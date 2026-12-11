import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { referenceDate, usingSampleData } from './api';
import type { EventSummary, Period, Quiz } from './api';
import { ApiError } from './api/http';
import { signOut } from './auth/reader';
import { useAccount } from './auth/useAccount';
import { Explore } from './screens/Explore';
import { EventView } from './screens/EventView';
import { QuizAccess } from './screens/QuizAccess';
import { QuizRun, type QuizState } from './screens/QuizRun';
import { QuizSetup, type QuizSettings } from './screens/QuizSetup';
import { ReadGate } from './screens/ReadGate';
import { Results } from './screens/Results';
import { TraceView } from './screens/TraceView';
import { defaultPreset, presets } from './lib/presets';
import { useEventSearch } from './lib/useEventSearch';
import { FORMAT_IDS, TOPIC_IDS } from './topics';

export type View = 'explore' | 'event' | 'trace' | 'setup' | 'quiz' | 'results' | 'signin';

const NAV: [label: string, views: View[]][] = [
  ['Explore', ['explore', 'event', 'trace']],
  ['Quiz', ['setup', 'quiz', 'results']],
];

const QUIZ_VIEWS: View[] = ['setup', 'quiz', 'results'];

// The login email links to /?signin=1: open straight on the quiz sign-in.
const fromLoginEmail = new URLSearchParams(window.location.search).has('signin');
if (fromLoginEmail) window.history.replaceState(null, '', window.location.pathname);

export default function App() {
  const initial = defaultPreset(referenceDate);
  const [view, setViewState] = useState<View>(fromLoginEmail ? 'setup' : 'explore');
  const reader = useAccount();
  const [period, setPeriodState] = useState<Period>({ from: initial.from, to: initial.to });
  const [preset, setPreset] = useState<string | null>(initial.key);
  // The period bar's inputs; a search applies them (presets apply at once).
  const [draft, setDraft] = useState<Period>({ from: initial.from, to: initial.to });
  const [q, setQ] = useState('');
  const [draftQ, setDraftQ] = useState('');
  const [opened, setOpened] = useState<EventSummary | undefined>(undefined);
  const [selected, setSelected] = useState<string[]>(TOPIC_IDS);
  const [eventId, setEventId] = useState<string | null>(null);
  const [settings, setSettings] = useState<QuizSettings>({
    formats: FORMAT_IDS,
    length: 10,
    difficulty: 'Mixed',
  });
  const [run, setRun] = useState<QuizState | null>(null);

  const setView = useCallback((v: View) => {
    setViewState(v);
    window.scrollTo(0, 0);
  }, []);
  const setPeriod = (p: Period, key: string | null = null) => {
    setPeriodState(p);
    setDraft(p);
    setPreset(key);
  };
  const search = (ev: FormEvent) => {
    ev.preventDefault();
    const p = draft.from <= draft.to ? draft : { from: draft.to, to: draft.from };
    if (p.from !== period.from || p.to !== period.to) setPeriod(p);
    else setDraft(p);
    setQ(draftQ.trim());
    if (view !== 'explore' && view !== 'setup') setView('explore');
  };
  const openEvent = (id: string) => {
    setEventId(id);
    setOpened(events.data?.events.find((e) => e.id === id));
    setView('event');
  };
  // Event pages are for signed-in readers (sample data has no sign-in).
  const canRead = usingSampleData || !!reader.user;
  useEffect(() => {
    if (view === 'signin' && reader.user) setView('explore');
  }, [view, reader.user, setView]);
  /** Before drafting a quiz: true if the reader may, otherwise sends them
   * to sign in or subscribe. */
  const requireQuizAccess = () => {
    if (reader.quizAccess) return true;
    setView('setup');
    return false;
  };
  /** A quiz call refused for lack of access (e.g. it ran out mid-session). */
  const onQuizError = (err: unknown) => {
    if (err instanceof ApiError && (err.status === 401 || err.status === 402)) {
      reader.refresh();
      setView('setup');
    }
  };
  const startQuiz = (quiz: Quiz) => {
    setRun({ quiz, qi: 0, picked: null, revealed: false, answers: [] });
    setView('quiz');
  };

  const events = useEventSearch(period, selected, q);
  const list = events.data;
  const dirty = draft.from !== period.from || draft.to !== period.to || draftQ.trim() !== q;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="masthead">
        <div className="masthead-inner">
          <div className="brand">
            <div className="brand-name">Current affairs on the go</div>
          </div>
          <nav className="nav">
            {NAV.map(([label, views]) => (
              <button
                key={label}
                className={views.includes(view) ? 'on' : ''}
                onClick={() => setView(views[0])}
              >
                {label}
              </button>
            ))}
          </nav>
          {reader.user && (
            <div className="reader-user">
              <span>{reader.user.email}</span>
              <button className="link" onClick={() => signOut()}>
                Sign out
              </button>
            </div>
          )}
          {reader.user === null && !usingSampleData && view !== 'signin' && (
            <div className="reader-user">
              <button className="btn outline sm" onClick={() => setView('signin')}>
                Sign in
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="periodbar">
        <div className="periodbar-inner">
          <div className="eyebrow">Period</div>
          <form className="period-search" onSubmit={search}>
            <input
              type="date"
              className="date-input"
              aria-label="From"
              value={draft.from}
              onChange={(e) => e.target.value && setDraft({ ...draft, from: e.target.value })}
            />
            <span className="muted">→</span>
            <input
              type="date"
              className="date-input"
              aria-label="To"
              value={draft.to}
              onChange={(e) => e.target.value && setDraft({ ...draft, to: e.target.value })}
            />
            <input
              type="search"
              className="date-input search-input"
              placeholder="Search headlines…"
              aria-label="Search headlines"
              value={draftQ}
              onChange={(e) => setDraftQ(e.target.value)}
            />
            <button className={'btn sm ' + (dirty ? 'primary' : 'outline')} type="submit">
              Search
            </button>
          </form>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {presets(referenceDate).map((p) => (
              <button
                key={p.key}
                className={'pill' + (preset === p.key ? ' on' : '')}
                onClick={() => setPeriod({ from: p.from, to: p.to }, p.key)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="stats">
            {usingSampleData && <span className="sample-badge">Sample data</span>}{' '}
            {events.status === 'loading' ? 'Searching…' : list ? `${list.total} events · ${list.clippingCount} clippings` : ''}
          </div>
        </div>
      </div>

      {view === 'explore' && (
        <Explore
          events={events}
          period={period}
          q={q}
          selected={selected}
          setSelected={setSelected}
          onOpen={openEvent}
          onQuiz={() => setView('setup')}
        />
      )}
      {view === 'signin' && <ReadGate reader={reader} onBack={() => setView('explore')} backLabel="Back to events" />}
      {(view === 'event' || view === 'trace') && eventId && !canRead && (
        <ReadGate
          reader={reader}
          event={opened?.id === eventId ? opened : undefined}
          onBack={() => setView('explore')}
          backLabel="Back to events"
        />
      )}
      {view === 'event' && eventId && canRead && (
        <EventView
          eventId={eventId}
          period={period}
          onBack={() => setView('explore')}
          onTrace={() => setView('trace')}
          requireQuizAccess={requireQuizAccess}
          onQuizError={onQuizError}
          onQuiz={startQuiz}
        />
      )}
      {view === 'trace' && eventId && canRead && (
        <TraceView
          eventId={eventId}
          period={period}
          onPick={setEventId}
          onBack={() => setView('event')}
          onOpenEvent={openEvent}
          onWiden={(p) => setPeriod(p)}
          requireQuizAccess={requireQuizAccess}
          onQuizError={onQuizError}
          onQuiz={startQuiz}
        />
      )}
      {QUIZ_VIEWS.includes(view) && !reader.quizAccess && <QuizAccess reader={reader} />}
      {view === 'setup' && reader.quizAccess && (
        <QuizSetup
          period={period}
          selected={selected}
          setSelected={setSelected}
          settings={settings}
          setSettings={setSettings}
          onQuizError={onQuizError}
          onStart={startQuiz}
        />
      )}
      {view === 'quiz' && run && reader.quizAccess && (
        <QuizRun
          state={run}
          setState={setRun}
          onExit={() => setView('setup')}
          onFinish={() => setView('results')}
          onOpenEvent={openEvent}
        />
      )}
      {view === 'results' && run && reader.quizAccess && (
        <Results
          period={period}
          state={run}
          onRetry={(quiz) => startQuiz(quiz)}
          onNew={() => setView('setup')}
          onOpenEvent={openEvent}
        />
      )}
    </div>
  );
}
