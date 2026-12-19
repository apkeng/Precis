import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import type { EventSummary, Quiz } from '../api';
import { Cited } from '../components/Cited';
import { ClipButton } from '../components/ClipButton';
import { Plate } from '../components/Plate';
import { RecallFacts } from '../components/RecallFacts';
import { Tags } from '../components/Tags';
import { fmtDate } from '../lib/dates';
import { library, useLibrary } from '../lib/library';
import { errorMessage, useAsync } from '../lib/useAsync';

interface Props {
  eventId: string;
  /** The story that follows in the paper, if any. */
  next?: EventSummary;
  onOpen: (id: string) => void;
  onBack: () => void;
  onTrace: () => void;
  onQuiz: (quiz: Quiz) => void;
  requireQuizAccess: () => boolean;
  onQuizError: (err: unknown) => void;
}

const ANSWER_WORDS = 250;

export function EventView({
  eventId,
  next,
  onOpen,
  onBack,
  onTrace,
  onQuiz,
  requireQuizAccess,
  onQuizError,
}: Props) {
  const event = useAsync(() => api.getEvent(eventId), [eventId]);
  const [highlight, setHighlight] = useState<number | null>(null);
  const [practice, setPractice] = useState<'idle' | 'loading' | 'empty' | string>('idle');
  const sources = useRef<HTMLDivElement>(null);
  const answer = useLibrary().answers[eventId] ?? '';
  const words = answer.trim() ? answer.trim().split(/\s+/).length : 0;

  const e = event.data?.id === eventId ? event.data : undefined;
  const loadedId = e?.id;
  useEffect(() => {
    if (loadedId) library.markRead(loadedId);
  }, [loadedId]);
  useEffect(() => {
    setHighlight(null);
    setPractice('idle');
  }, [eventId]);

  const cite = (n: number) => {
    setHighlight(n);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    sources.current
      ?.querySelector(`[data-n="${n}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  };

  const startPractice = async () => {
    if (!requireQuizAccess()) return;
    setPractice('loading');
    try {
      const quiz = await api.eventQuiz(eventId);
      if (quiz.questions.length) {
        setPractice('idle');
        onQuiz(quiz);
      } else setPractice('empty');
    } catch (err) {
      setPractice(errorMessage(err));
      onQuizError(err);
    }
  };

  return (
    <main className="article" key={eventId}>
      <div className="article-bar">
        <button className="back" onClick={onBack}>
          ← Back to the paper
        </button>
        {e && <ClipButton event={e} />}
      </div>
      {event.status === 'error' && <div className="notice">Couldn’t load this event: {event.error}</div>}
      {!e && event.status === 'loading' && <div className="loading">Reading the clippings…</div>}
      {e && (
        <>
          <header className="article-head">
            <div className="article-title">
              <div className="tagrow">
                <span className="article-date">{fmtDate(e.date)}</span>
                <Tags topics={e.topics} large full />
              </div>
              <h1>{e.title}</h1>
              <p className="dek">{e.dek}</p>
              <div className="article-actions">
                <button className="btn dark" onClick={onTrace}>
                  See the event chronology
                </button>
                <span className="article-ground">
                  AI analysis of {e.sources.length} clipping{e.sources.length === 1 ? '' : 's'}; the numbers in brackets
                  show the source
                </span>
              </div>
            </div>
            <div className="article-plate">
              <Plate event={e} />
            </div>
          </header>

          <div className="article-body">
            <div className="article-text">
              <section>
                <h2>What happened</h2>
                <p className="prose first">
                  <Cited text={e.analysis.whatHappened} onCite={cite} />
                </p>
              </section>
              <section>
                <h2>Why it matters</h2>
                <p className="prose">
                  <Cited text={e.analysis.whyItMatters} onCite={cite} />
                </p>
              </section>
              {e.analysis.prelimsFacts.length > 0 && (
                <section>
                  <h2>Facts for Prelims</h2>
                  <RecallFacts key={e.id} facts={e.analysis.prelimsFacts} />
                </section>
              )}
              <section className="mains-box">
                <h2>Try the Mains question</h2>
                <div className="mains-paper">{e.analysis.gsPaper}</div>
                <p className="mains-q">{e.analysis.mainsQuestion}</p>
                <textarea
                  id="mains-answer"
                  aria-label="Your answer"
                  rows={5}
                  placeholder="Sketch your answer here"
                  value={answer}
                  onChange={(ev) => library.setAnswer(eventId, ev.target.value)}
                />
                <div className="mains-count">
                  <span className="bars-track">
                    <span style={{ width: `${Math.min(100, (words / ANSWER_WORDS) * 100)}%` }} />
                  </span>
                  <span>
                    {words} of {ANSWER_WORDS} words, saved in this browser
                  </span>
                </div>
              </section>
            </div>

            <aside className="article-side">
              <div ref={sources}>
                <h2>The clippings</h2>
                {e.sources.map((s) => (
                  <div key={s.id} data-n={s.n} className={'scrap' + (highlight === s.n ? ' hl' : '')}>
                    <div className="scrap-top">
                      <b>{s.n}</b>
                      <span>
                        {s.paper}, {fmtDate(s.date, true)}
                        {s.page ? `, page ${s.page}` : ''}
                      </span>
                    </div>
                    <div className="scrap-title">{s.title}</div>
                    <p>“{s.excerpt}”</p>
                  </div>
                ))}
              </div>
              {e.analysis.timeline.length > 0 && (
                <div>
                  <h2>Timeline</h2>
                  <ol className="beads">
                    {e.analysis.timeline.map((t, i) => (
                      <li key={i}>
                        <b>{t.date}</b>
                        <span>{t.text}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              <div className="rose-panel">
                <div className="title">Practise this story</div>
                <div className="note">
                  {practice === 'empty'
                    ? 'No questions could be grounded in these clippings.'
                    : practice !== 'idle' && practice !== 'loading'
                      ? `Couldn’t draft questions: ${practice}`
                      : 'A short quiz drafted from these clippings.'}
                </div>
                <button className="btn primary" onClick={startPractice} disabled={practice === 'loading'}>
                  {practice === 'loading' ? 'Drafting questions…' : 'Start quick quiz'}
                </button>
              </div>
            </aside>
          </div>

          {next && (
            <button className="next-story" onClick={() => onOpen(next.id)}>
              <span className="next-plate">
                <Plate event={next} />
              </span>
              <span className="next-text">
                <span>Next story</span>
                <b>{next.title}</b>
              </span>
              <span className="next-arrow" aria-hidden>
                →
              </span>
            </button>
          )}
        </>
      )}
    </main>
  );
}
