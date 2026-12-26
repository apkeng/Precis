import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { EventSummary, Period } from '../api';
import { ClipButton } from '../components/ClipButton';
import { FlipBook, STRIPS, type FlipHandle } from '../components/FlipBook';
import { Plate } from '../components/Plate';
import { Waiting } from '../components/Waiting';
import { fmtDate, rangeLabel } from '../lib/dates';
import { PAPER_TOPIC_IDS, buildEdition, sectionStarts, type PageDef, type Section } from '../lib/edition';
import { useLibrary } from '../lib/library';
import { arrangePlates } from '../lib/plates';
import type { EventSearch } from '../lib/useEventSearch';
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
  // The paper prints the whole period: fetch whatever the search left out.
  const { hasMore, loadingMore, moreError, rest: fetchRest } = events;
  useEffect(() => {
    if (hasMore && !loadingMore && !moreError) fetchRest();
  }, [hasMore, loadingMore, moreError, fetchRest]);
  const partial = !!list && list.events.length < list.total;
  const pages = useMemo(() => {
    const laid = buildEdition(list?.events ?? [], selected, partial);
    arrangePlates(laid);
    return laid;
    // `selected` changes a moment before the list it asks for arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list, partial]);
  const starts = useMemo(() => sectionStarts(pages), [pages]);
  const range = rangeLabel(period.from, period.to);
  const read = new Set(lib.read);
  const all = list?.events ?? [];
  const readCount = all.filter((e) => read.has(e.id)).length;

  const open = Math.min(page, Math.max(0, pages.length - 1));
  const spread = double && open > 0 ? Math.ceil(open / 2) * 2 - 1 : open;
  const showing = double && spread > 0 && spread + 1 < pages.length ? [spread, spread + 1] : [spread];
  const pageNo = showing.map((n) => n + 1).join(' and ');
  const tabOn = (from: number, section?: Section) =>
    showing.some((n) => {
      const p = pages[n];
      return section ? p?.kind === 'stories' && p.section === section : n === from;
    });

  const tabs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = tabs.current;
    const on = bar?.querySelector<HTMLElement>('.on');
    if (bar && on) bar.scrollTo({ left: on.offsetLeft - bar.clientWidth / 2 + on.offsetWidth / 2, behavior: 'smooth' });
  }, [open]);

  const coverage = TOPICS.map((t) => ({ ...t, count: list?.topicCounts[t.id] ?? 0 }))
    .filter((t) => t.count && selected.includes(t.id) && PAPER_TOPIC_IDS.includes(t.id))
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
            <h1 className="nameplate">Current affairs on the go</h1>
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
              <li className="index-head" aria-hidden>
                <span>Section</span>
                <span>Page number</span>
              </li>
              {starts.map((s) => (
                <li key={s.section.name}>
                  <button
                    onClick={() => book.current?.goTo(s.page)}
                    aria-label={`${s.section.name}, page number ${s.page + 1}`}
                  >
                    <span className="index-desk">{s.section.name}</span>
                    <span className="index-page">{s.page + 1}</span>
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
            <p className="page-sub">The syllabus topics with the most events in this period. An event can count under several.</p>
            {bars(7, false)}
          </>
        );
      case 'back':
        return (
          <div className="backpage">
            <h2 className="page-title">The back-page quiz</h2>
            <p className="dek">
              You’ve read {readCount} of the {all.length} stories from {range}. See how much of it stuck: every question
              is drafted from these clippings and traced to its source.
            </p>
            <button className="btn primary" onClick={onQuiz}>
              Set up my quiz
            </button>
          </div>
        );
    }
  };

  const nameOf = (i: number) => {
    const p = pages[i];
    return p?.kind === 'stories' ? p.section.name : p?.kind === 'back' ? 'Back page' : 'Current affairs on the go';
  };
  const renderPage = (i: number) => {
    const p = pages[i];
    if (!p) return <div className="sheet blank" />;
    return (
      <div className={'sheet page-' + p.kind}>
        {p.kind !== 'front' && (
          <div className="running-head">
            <span>{nameOf(i)}</span>
            <span>{i + 1}</span>
          </div>
        )}
        {body(p)}
      </div>
    );
  };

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
              <div className="desk-tabs" ref={tabs} role="group" aria-label="Go to a section">
                <button className={tabOn(0) ? 'on' : ''} onClick={() => book.current?.goTo(0)}>
                  Front page
                </button>
                {starts.map((s) => (
                  <button
                    key={s.section.name}
                    className={tabOn(s.page, s.section) ? 'on' : ''}
                    onClick={() => book.current?.goTo(s.page)}
                  >
                    {s.section.tab}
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
              />
              {partial ? (
                <div className="turner printing" role="status">
                  {moreError ? (
                    <>
                      <span>Couldn’t load the other {list.total - 3} stories.</span>
                      <button className="btn outline" onClick={fetchRest}>
                        Try again
                      </button>
                    </>
                  ) : (
                    <span>Printing all {list.total} stories from {range}…</span>
                  )}
                </div>
              ) : (
                <div className="turner">
                  <button className="btn outline" onClick={() => book.current?.prev()} disabled={open === 0}>
                    ← Turn back
                  </button>
                  <PageSlider
                    count={pages.length}
                    page={showing[showing.length - 1]}
                    label={`${showing.length > 1 ? 'Pages' : 'Page'} ${pageNo} of ${pages.length}`}
                    nameOf={nameOf}
                    goTo={(n) => book.current?.goTo(n)}
                  />
                  <button
                    className="btn dark"
                    onClick={() => book.current?.next()}
                    disabled={showing.includes(pages.length - 1)}
                  >
                    Turn page →
                  </button>
                </div>
              )}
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

/** Where the open page is in the paper, and a way to jump: the paper turns
 * once the slider is let go. */
function PageSlider({
  count,
  page,
  label,
  nameOf,
  goTo,
}: {
  count: number;
  page: number;
  label: string;
  nameOf: (page: number) => string;
  goTo: (page: number) => void;
}) {
  const [aim, setAim] = useState<number | null>(null);
  const at = aim ?? page;
  const land = () => {
    if (aim !== null && aim !== page) goTo(aim);
    setAim(null);
  };
  return (
    <div className="turner-mid">
      <span aria-live="polite">{aim === null ? label : `Page ${aim + 1}: ${aim ? nameOf(aim) : 'Front page'}`}</span>
      <input
        type="range"
        aria-label="Go to page"
        aria-valuetext={`Page ${at + 1} of ${count}`}
        min={0}
        max={count - 1}
        value={at}
        style={{ '--at': `${(at / Math.max(1, count - 1)) * 100}%` } as CSSProperties}
        onChange={(e) => setAim(Number(e.target.value))}
        onPointerUp={land}
        onKeyUp={land}
        onBlur={land}
      />
    </div>
  );
}
