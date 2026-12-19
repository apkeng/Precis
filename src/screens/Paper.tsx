import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usingSampleData } from '../api';
import type { EventSummary, Period } from '../api';
import { ClipButton } from '../components/ClipButton';
import { FlipBook, STRIPS, type FlipHandle } from '../components/FlipBook';
import { Plate } from '../components/Plate';
import { Waiting } from '../components/Waiting';
import { addDays, fmtDate, rangeLabel, today } from '../lib/dates';
import { buildEdition, deskStarts, type PageDef } from '../lib/edition';
import { streak, useLibrary } from '../lib/library';
import { arrangePlates } from '../lib/plates';
import { PAGE_SIZE, type EventSearch } from '../lib/useEventSearch';
import { TOPICS } from '../topics';

interface Props {
  events: EventSearch;
  period: Period;
  selected: string[];
  /** The page open, kept by the app so the paper reopens where it was left. */
  page: number;
  setPage: (n: number) => void;
  onOpen: (id: string) => void;
  onQuiz: () => void;
  onTopic: (id: string) => void;
}

const srcLabel = (e: EventSummary) =>
  `${e.clippingCount} clipping${e.clippingCount === 1 ? '' : 's'}, ${e.paperCount} paper${e.paperCount === 1 ? '' : 's'}`;

/** Page size for the room there is: a spread where two pages fit, else one. */
function usePageSize() {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ double: true, width: 560, height: 700 });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const room = el.clientWidth;
      const double = room >= 840;
      const tall = Math.max(600, Math.min(800, window.innerHeight - 274));
      const width = double ? Math.min(room / 2, tall * 0.84) : Math.min(room, 540);
      const height = double ? Math.min(tall, width * 1.42) : Math.max(640, Math.min(740, width * 1.62));
      setSize({ double, width: Math.floor(width / STRIPS) * STRIPS, height: Math.round(height) });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  return { box, ...size };
}

export function Paper({ events, period, selected, page, setPage, onOpen, onQuiz, onTopic }: Props) {
  const list = events.data;
  const { box, double, width, height } = usePageSize();
  const book = useRef<FlipHandle>(null);
  const lib = useLibrary();
  const pages = useMemo(() => {
    const laid = buildEdition(list?.events ?? []);
    arrangePlates(laid);
    return laid;
  }, [list]);
  const starts = useMemo(() => deskStarts(pages), [pages]);
  const range = rangeLabel(period.from, period.to);
  const read = new Set(lib.read);
  const all = list?.events ?? [];
  const readCount = all.filter((e) => read.has(e.id)).length;

  const open = Math.min(page, Math.max(0, pages.length - 1));
  const spread = double && open > 0 ? Math.ceil(open / 2) * 2 - 1 : open;
  const showing = double && spread > 0 && spread + 1 < pages.length ? [spread, spread + 1] : [spread];
  const pageNo = showing.map((n) => n + 1).join(' and ');
  const tabOn = (from: number, desk?: string) =>
    showing.some((n) => {
      const p = pages[n];
      return desk ? p?.kind === 'stories' && p.desk === desk : n === from;
    });

  const tabs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = tabs.current;
    const on = bar?.querySelector<HTMLElement>('.on');
    if (bar && on) bar.scrollTo({ left: on.offsetLeft - bar.clientWidth / 2 + on.offsetWidth / 2, behavior: 'smooth' });
  }, [open]);

  const coverage = TOPICS.map((t) => ({ ...t, count: list?.topicCounts[t.id] ?? 0 }))
    .filter((t) => t.count && selected.includes(t.id))
    .sort((a, b) => b.count - a.count);
  const maxCount = Math.max(1, ...coverage.map((c) => c.count));
  const bars = (n: number, pick: boolean) => (
    <div className="bars">
      {coverage.slice(0, n).map((c) => {
        const row = (
          <>
            <span className="bars-name">{c.name}</span>
            <span className="bars-n">{c.count}</span>
            <span className="bars-track">
              <span style={{ width: `${(c.count / maxCount) * 100}%` }} />
            </span>
          </>
        );
        return pick ? (
          <button key={c.id} className="bars-row" onClick={() => onTopic(c.id)} title={`Read only ${c.name}`}>
            {row}
          </button>
        ) : (
          <div key={c.id} className="bars-row">
            {row}
          </div>
        );
      })}
    </div>
  );

  const headline = (e: EventSummary, size: string) => (
    <h3 className={'hl ' + size}>
      <button onClick={() => onOpen(e.id)}>{e.title}</button>
    </h3>
  );
  const foot = (e: EventSummary) => (
    <div className="story-foot">
      <span>
        {read.has(e.id) && <b className="read-mark">Read</b>}
        {fmtDate(e.date, true)} · {srcLabel(e)}
      </span>
      <ClipButton event={e} />
    </div>
  );
  const feature = (e: EventSummary, size = 'big') => (
    <article className="feature">
      <button className="plate-btn" onClick={() => onOpen(e.id)} tabIndex={-1} aria-hidden>
        <Plate event={e} />
      </button>
      {headline(e, size)}
      <p className="dek">{e.dek}</p>
      {foot(e)}
    </article>
  );
  const brief = (e: EventSummary, withDek: boolean) => (
    <article key={e.id} className="brief">
      {headline(e, 'small')}
      {withDek && <p className="dek">{e.dek}</p>}
      {foot(e)}
    </article>
  );

  const body = (p: PageDef): ReactNode => {
    switch (p.kind) {
      case 'front': {
        const [lead, ...rest] = p.events;
        return (
          <>
            <div className="nameplate">Current affairs on the go</div>
            <div className="dateline">
              <span>{range}</span>
              <span>
                {list?.total ?? 0} event{list?.total === 1 ? '' : 's'}
              </span>
            </div>
            {feature(lead, 'top')}
            {rest.length > 0 && <div className="briefs cols">{rest.map((e) => brief(e, false))}</div>}
          </>
        );
      }
      case 'index':
        return (
          <>
            <h2 className="page-title">In this edition</h2>
            <ol className="index-list">
              {starts.map((s) => (
                <li key={s.desk}>
                  <button onClick={() => book.current?.goTo(s.page)}>
                    <span className="index-desk">{s.desk}</span>
                    <span className="index-page">{s.page + 1}</span>
                    <span className="index-top">{s.top.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </>
        );
      case 'stories': {
        const [first, ...rest] = p.events;
        return (
          <>
            {feature(first, rest.length ? 'big' : 'top')}
            {rest.length > 0 && (
              <div className={'briefs' + (rest.length > 1 ? ' cols' : '')}>{rest.map((e) => brief(e, true))}</div>
            )}
          </>
        );
      }
      case 'coverage':
        return (
          <>
            <h2 className="page-title">What the papers covered</h2>
            <p className="page-sub">Events per syllabus topic in this period. An event can count under several.</p>
            {bars(10, false)}
          </>
        );
      case 'back':
        return (
          <div className="backpage">
            <h2 className="page-title">The back-page quiz</h2>
            <p className="dek">
              You’ve read {readCount} of the {all.length} stories printed here. See how much of it stuck: every question
              is drafted from these clippings and traced to its source.
            </p>
            <button className="btn primary" onClick={onQuiz}>
              Set up my quiz
            </button>
            {events.hasMore && (
              <div className="more-pages">
                <p>
                  {(list?.total ?? 0) - all.length} more stories from {range} haven’t been printed yet.
                </p>
                <button className="btn outline" onClick={events.more} disabled={events.loadingMore}>
                  {events.loadingMore
                    ? 'Printing more pages…'
                    : `Print the next ${Math.min(PAGE_SIZE, (list?.total ?? 0) - all.length)}`}
                </button>
              </div>
            )}
          </div>
        );
    }
  };

  const renderPage = (i: number) => {
    const p = pages[i];
    if (!p) return <div className="sheet blank" />;
    const name = p.kind === 'stories' ? p.desk : p.kind === 'back' ? 'Back page' : 'Current affairs on the go';
    return (
      <div className={'sheet page-' + p.kind}>
        {p.kind !== 'front' && (
          <div className="running-head">
            <span>{name}</span>
            <span>{i + 1}</span>
          </div>
        )}
        {body(p)}
      </div>
    );
  };

  const desk = (
    <div className="beside">
      <h1>Pick up the paper</h1>
      <p>
        {list?.total ?? 0} {usingSampleData && 'sample '}event{list?.total === 1 ? '' : 's'} from {range}, laid out by desk. Turn the
        page, or pull its edge across.
      </p>
      <ReadingWeek days={lib.days} />
      <div className="beside-actions">
        <button className="btn primary" onClick={() => book.current?.next()}>
          Open the paper
        </button>
      </div>
    </div>
  );
  const closed = (
    <div className="beside end">
      <h2>That’s the edition</h2>
      <p>
        {readCount} of {all.length} stories read, {lib.clips.length} clipped.
      </p>
      <div className="beside-actions">
        <button className="btn dark" onClick={() => book.current?.goTo(0)}>
          Back to the front page
        </button>
      </div>
    </div>
  );

  return (
    <main className="paper">
      <section className="stage">
        <div className="stage-inner" ref={box}>
          {events.status === 'error' && <div className="notice">Couldn’t load events: {events.error}</div>}
          {events.status === 'loading' && (
            <Waiting since={events.startedAt}>
              <b>Printing the edition for {range}…</b>
              <div>Please wait a few seconds. Long periods take longer to search.</div>
            </Waiting>
          )}
          {pages.length > 0 && (
            <div className={events.status === 'loading' ? 'stale' : undefined}>
              <div className="desk-tabs" ref={tabs} role="group" aria-label="Go to a desk">
                <button className={tabOn(0) ? 'on' : ''} onClick={() => book.current?.goTo(0)}>
                  Front page
                </button>
                {starts.map((s) => (
                  <button key={s.desk} className={tabOn(s.page, s.desk) ? 'on' : ''} onClick={() => book.current?.goTo(s.page)}>
                    {s.desk}
                  </button>
                ))}
                <button className={tabOn(pages.length - 1) ? 'on' : ''} onClick={() => book.current?.goTo(pages.length - 1)}>
                  Back page
                </button>
              </div>
              <FlipBook
                ref={book}
                count={pages.length}
                page={open}
                setPage={setPage}
                renderPage={renderPage}
                double={double}
                width={width}
                height={height}
                before={desk}
                after={closed}
              />
              <div className="turner">
                <button className="btn outline" onClick={() => book.current?.prev()} disabled={open === 0}>
                  ← Turn back
                </button>
                <div className="turner-mid">
                  <span aria-live="polite">
                    {showing.length > 1 ? 'Pages' : 'Page'} {pageNo} of {pages.length}
                  </span>
                  <span className="turner-track">
                    <span style={{ width: `${((showing[showing.length - 1] + 1) / pages.length) * 100}%` }} />
                  </span>
                </div>
                <button
                  className="btn dark"
                  onClick={() => book.current?.next()}
                  disabled={showing.includes(pages.length - 1)}
                >
                  Turn page →
                </button>
              </div>
              {!double && desk}
            </div>
          )}
          {list && !all.length && events.status === 'ready' && (
            <div className="empty">
              <div className="big">Nothing to print for these dates and topics.</div>
              <div className="small">Widen the dates, clear the search or switch more topics on.</div>
            </div>
          )}
        </div>
      </section>

      {coverage.length > 0 && (
        <section className="below">
          <div>
            <h2 className="section-title">What filled the papers</h2>
            <p className="muted">Pick a topic to reprint the edition with only those stories.</p>
            {bars(8, true)}
          </div>
          <div className="rose-panel">
            <div className="title">Quiz yourself on this period</div>
            <div className="note">
              Questions are drafted only from clippings in your dates, and each links back to its source.
            </div>
            <button className="btn primary" onClick={onQuiz}>
              Set up quiz
            </button>
          </div>
        </section>
      )}
    </main>
  );
}

/** The last seven days, marked where a story was read. */
function ReadingWeek({ days }: { days: string[] }) {
  const t = today();
  const n = streak(days);
  return (
    <div className="week">
      <div className="week-days">
        {[-6, -5, -4, -3, -2, -1, 0].map((k) => {
          const d = addDays(t, k);
          const on = days.includes(d);
          return (
            <div key={d} className={(on ? 'on' : '') + (k ? '' : ' today')} title={`${fmtDate(d)}: ${on ? 'read' : 'nothing read'}`}>
              <span>{new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short' })}</span>
              <b>{Number(d.slice(8))}</b>
            </div>
          );
        })}
      </div>
      <p>
        {n > 1 ? `${n} days in a row. ` : ''}
        {days.includes(t) ? 'Today is marked as read.' : 'Read one story to mark today.'}
      </p>
    </div>
  );
}
