import { useCallback, useEffect, useLayoutEffect, useState, type FormEvent } from 'react';
import { referenceDate, usingSampleData } from './api';
import type { EventSummary, Period, Quiz } from './api';
import { ApiError } from './api/http';
import { useAccount } from './auth/useAccount';
import { ClipContext } from './components/ClipButton';
import { ClipGate } from './screens/ClipGate';
import { Clippings } from './screens/Clippings';
import { Explore, TopicsRail } from './screens/Explore';
import { Paper } from './screens/Paper';
import { EventView } from './screens/EventView';
import { QuizAccess } from './screens/QuizAccess';
import { QuizRun, type QuizState } from './screens/QuizRun';
import { QuizSetup, type QuizSettings } from './screens/QuizSetup';
import { ReadGate } from './screens/ReadGate';
import { Results } from './screens/Results';
import { TraceView } from './screens/TraceView';
import { PAPER_TOPIC_IDS, paperTopics } from './lib/edition';
import { library, streak, useLibrary } from './lib/library';
import { defaultPreset, presets } from './lib/presets';
import { useEventSearch } from './lib/useEventSearch';
import { FORMAT_IDS, TOPIC_IDS } from './topics';

export type View = 'explore' | 'event' | 'trace' | 'setup' | 'quiz' | 'results' | 'signin' | 'clips';

const NAV: [label: string, views: View[]][] = [
  ['Read', ['explore', 'event', 'trace']],
  ['Quiz', ['setup', 'quiz', 'results']],
  ['My clippings', ['clips']],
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
  const lib = useLibrary();
  const days = streak(lib.days);
  // Reading as a paper to flip through, or as a plain list.
  const [mode, setMode] = useState<'flip' | 'list'>(() => (localStorage.getItem('precis.mode') === 'list' ? 'list' : 'flip'));
  useEffect(() => localStorage.setItem('precis.mode', mode), [mode]);
  const [showTopics, setShowTopics] = useState(false);
  const [showDates, setShowDates] = useState(false);
  // The quiz setup shares the selection but offers every topic, like the list.
  const topics = mode === 'flip' && !QUIZ_VIEWS.includes(view) ? paperTopics(selected) : selected;
  // The open page belongs to one edition; a new search starts at the front.
  const edition = [period.from, period.to, topics.join(), q].join('|');
  const [place, setPlace] = useState({ edition, page: 0 });
  const page = place.edition === edition ? place.page : 0;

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
    setOpened(events.data?.events.find((e) => e.id === id) ?? lib.clips.find((c) => c.event.id === id)?.event);
    setView('event');
  };
  // Event pages are for signed-in readers (sample data has no sign-in).
  const canRead = usingSampleData || !!reader.user;
  // Clippings need an account. A story clipped while signed out waits here,
  // and is saved once the reader signs in.
  const [toClip, setToClip] = useState<EventSummary | undefined>(undefined);
  const [returnTo, setReturnTo] = useState<View>('explore');
  const uid = reader.user?.uid ?? null;
  const signIn = (event?: EventSummary) => {
    setToClip(event);
    setReturnTo(view);
    setView('signin');
  };
  const leaveSignIn = () => {
    setToClip(undefined);
    setView(returnTo);
  };
  const clip = (event: EventSummary) => (uid ? library.toggleClip(event) : signIn(event));
  useLayoutEffect(() => (uid ? library.openClips(uid, reader.api) : undefined), [uid, reader.api]);
  useEffect(() => {
    if (view !== 'signin' || !uid) return;
    if (toClip) library.addClip(toClip);
    setToClip(undefined);
    setView(returnTo);
  }, [view, uid, toClip, returnTo, setView]);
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

  const events = useEventSearch(period, topics, q);
  const list = events.data;
  const at = list?.events.findIndex((e) => e.id === eventId) ?? -1;
  const next = at >= 0 ? list?.events[at + 1] : undefined;
  const dirty = draft.from !== period.from || draft.to !== period.to || draftQ.trim() !== q;

  return (
    <ClipContext value={clip}>
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="masthead">
        <div className="masthead-inner">
          <div className="brand">
            <img className="brand-logo" src="/logo.svg" alt="GS News Dossier" width={51} height={56} />
            {usingSampleData && <span className="sample-badge">Sample data</span>}
          </div>
          <nav className="nav">
            {NAV.map(([label, views]) => (
              <button
                key={label}
                className={views.includes(view) ? 'on' : ''}
                onClick={() => setView(views[0])}
              >
                {label}
                {label === 'My clippings' && lib.clips.length > 0 && <span className="nav-n">{lib.clips.length}</span>}
              </button>
            ))}
          </nav>
          {days > 0 && (
            <div className="streak" title="Days in a row you’ve read a story">
              <b>{days}</b> day{days === 1 ? '' : 's'} running
            </div>
          )}
          {reader.user && (
            <div className="reader-user">
              <span>{reader.user.email}</span>
              <button className="link" onClick={() => library.flushClips().then(reader.signOut)}>
                Sign out
              </button>
            </div>
          )}
          {reader.user === null && view !== 'signin' && (
            <div className="reader-user">
              <button className="btn outline sm" onClick={() => signIn()}>
                Sign in
              </button>
            </div>
          )}
        </div>
      </header>

      {(view === 'explore' || view === 'setup') && (
      <div className={'periodbar' + (showDates ? ' open' : '')}>
        <div className="periodbar-inner">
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
          <div className="period-presets">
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
          <button className="link dates-toggle" aria-expanded={showDates} onClick={() => setShowDates(!showDates)}>
            {showDates ? 'Hide dates and search' : 'Dates and search'}
          </button>
          {view === 'explore' && (
            <div className="view-tools">
              {mode === 'flip' && (
                <button className={'pill' + (showTopics ? ' on' : '')} aria-expanded={showTopics} onClick={() => setShowTopics(!showTopics)}>
                  {topics.length === TOPIC_IDS.length ? 'All topics' : `${topics.length} of ${PAPER_TOPIC_IDS.length} topics`}
                </button>
              )}
              <div className="segmented">
                <button className={mode === 'flip' ? 'on' : ''} aria-pressed={mode === 'flip'} onClick={() => setMode('flip')}>
                  Flip
                </button>
                <button className={mode === 'list' ? 'on' : ''} aria-pressed={mode === 'list'} onClick={() => setMode('list')}>
                  List
                </button>
              </div>
            </div>
          )}
          <div className={'stats' + (view === 'explore' && mode === 'flip' ? ' hide' : '')}>
            {events.status === 'loading' ? 'Searching…' : list ? `${list.total} events · ${list.clippingCount} clippings` : ''}
          </div>
        </div>
      </div>
      )}

      {view === 'explore' && mode === 'flip' && showTopics && (
        <div className="topics-drawer">
          <TopicsRail
            selected={topics}
            setSelected={(ids) => setSelected(paperTopics(ids))}
            counts={list?.topicCounts}
            offered={PAPER_TOPIC_IDS}
          />
        </div>
      )}
      {view === 'explore' && mode === 'flip' && (
        <Paper
          events={events}
          period={period}
          selected={topics}
          page={page}
          setPage={(n) => setPlace({ edition, page: n })}
          onOpen={openEvent}
          onQuiz={() => setView('setup')}
          onTopic={(id) => {
            setSelected([id]);
            window.scrollTo(0, 0);
          }}
        />
      )}
      {view === 'clips' && !uid && <ClipGate reader={reader} onBack={() => setView('explore')} />}
      {view === 'clips' && uid && <Clippings onOpen={openEvent} onRead={() => setView('explore')} />}
      {view === 'explore' && mode === 'list' && (
        <Explore
          key={edition}
          events={events}
          period={period}
          q={q}
          selected={selected}
          setSelected={setSelected}
          onOpen={openEvent}
          onQuiz={() => setView('setup')}
        />
      )}
      {view === 'signin' && toClip && <ClipGate reader={reader} event={toClip} onBack={leaveSignIn} />}
      {view === 'signin' && !toClip && <ReadGate reader={reader} onBack={leaveSignIn} />}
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
          next={next}
          onOpen={openEvent}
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
    </ClipContext>
  );
}
