import { useState } from 'react';
import { api } from '../api';
import type { EventSummary, Period } from '../api';
import { ClipButton } from '../components/ClipButton';
import { Plate } from '../components/Plate';
import { Tags } from '../components/Tags';
import { Waiting } from '../components/Waiting';
import { fmtDate, rangeLabel } from '../lib/dates';
import { useAsync } from '../lib/useAsync';
import { PAGE_SIZE, type EventSearch } from '../lib/useEventSearch';
import { GROUPS, TOPICS, TOPIC_IDS } from '../topics';

interface Props {
  events: EventSearch;
  period: Period;
  /** The keyword search applied, if any. */
  q: string;
  selected: string[];
  setSelected: (ids: string[]) => void;
  onOpen: (id: string) => void;
  onQuiz: () => void;
}

const srcLabel = (e: EventSummary) => `${e.clippingCount} clippings · ${e.paperCount} papers`;

export function Explore({ events, period, q, selected, setSelected, onOpen, onQuiz }: Props) {
  const list = events.data;
  const stats = useAsync(() => api.stats(), []);

  const coverage = TOPICS.filter((t) => selected.includes(t.id))
    .map((t) => ({ ...t, count: list?.topicCounts[t.id] ?? 0 }))
    .filter((c) => c.count)
    .sort((a, b) => b.count - a.count)
    .slice(0, 7);
  const maxCount = Math.max(1, ...coverage.map((c) => c.count));
  // The flip view may have loaded the whole period; a list that long is slow
  // to draw, so it still grows a step at a time.
  const [shown, setShown] = useState(PAGE_SIZE);
  const [lead, ...rest] = list?.events.slice(0, shown) ?? [];
  const showMore = () => {
    if (list && list.events.length < shown + PAGE_SIZE) events.more();
    setShown(shown + PAGE_SIZE);
  };

  return (
    <main className="explore">
      <TopicsRail selected={selected} setSelected={setSelected} counts={list?.topicCounts} />

      <section className="stories">
        {events.status === 'error' && <div className="notice">Couldn’t load events: {events.error}</div>}
        {events.status === 'loading' && (
          <Waiting since={events.startedAt}>
            <b>
              Searching events for {rangeLabel(period.from, period.to)}
              {q.trim() && <> matching “{q.trim()}”</>}…
            </b>
            <div>Please wait a few seconds. Long periods take longer to search.</div>
          </Waiting>
        )}
        {lead && (
          <div className={events.status === 'loading' ? 'stale' : undefined}>
            <article className="lead" onClick={() => onOpen(lead.id)}>
              <div className="lead-plate">
                <Plate event={lead} />
              </div>
              <div className="tagrow">
                <span className="eyebrow accent">Lead · {fmtDate(lead.date)}</span>
                <Tags topics={lead.topics} large />
              </div>
              <h1 className="hl">
                <button>{lead.title}</button>
              </h1>
              <p className="dek">{lead.dek}</p>
              <div className="story-foot">
                <span>{srcLabel(lead)}</span>
                <ClipButton event={lead} />
              </div>
            </article>
            <div className="story-grid">
              {rest.map((e) => (
                <article key={e.id} className="story" onClick={() => onOpen(e.id)}>
                  <div className="tagrow">
                    <span className="meta">{fmtDate(e.date)}</span>
                    <Tags topics={e.topics} />
                  </div>
                  <h3 className="hl">
                    <button>{e.title}</button>
                  </h3>
                  <p>{e.dek}</p>
                  <div className="story-foot">
                    <span>{srcLabel(e)}</span>
                    <ClipButton event={e} />
                  </div>
                </article>
              ))}
            </div>
            {list && list.total > rest.length + 1 && (
              <div className="show-more">
                <span className="meta">
                  {events.moreError && 'Couldn’t load more. '}Showing {rest.length + 1} of {list.total} events
                </span>
                <button className="btn outline sm" onClick={events.moreError ? events.more : showMore} disabled={events.loadingMore || events.status !== 'ready'}>
                  {events.loadingMore ? 'Loading more…' : 'Show more events'}
                </button>
              </div>
            )}
          </div>
        )}
        {list && !lead && events.status !== 'loading' && (
          <div className="empty">
            <div className="big">
              No coverage matches this period{q.trim() ? `, search “${q.trim()}”` : ''} and topic set.
            </div>
            <div className="small">
              Widen the date range{q.trim() ? ', clear the search' : ''} or re-enable topics on the left.
            </div>
          </div>
        )}
      </section>

      <aside className="side">
        <div className="rose-panel">
          <div className="eyebrow rose">Revise this period</div>
          <div className="title">Generate a quiz on this period</div>
          <div className="note">
            Questions are drafted only from ingested clippings in your range, each linked back to its source.
          </div>
          <button className="btn primary" style={{ marginTop: 4 }} onClick={onQuiz}>
            Set up quiz →
          </button>
        </div>
        <div className="coverage">
          <div className="eyebrow ruled">Coverage in period</div>
          {coverage.map((c) => (
            <div key={c.id} className="coverage-row">
              <div className="label">
                <span>{c.name}</span>
                <span className="bar-track">
                  <span style={{ width: `${(c.count / maxCount) * 100}%` }} />
                </span>
              </div>
              <span className="n">{c.count}</span>
            </div>
          ))}
        </div>
        {stats.data && (
          <div className="index-note">
            {stats.data.refreshedAt && `Index refreshed ${refreshedLabel(stats.data.refreshedAt)} · `}
            {stats.data.papers} newspaper{stats.data.papers === 1 ? '' : 's'} · {stats.data.clippingsThisMonth} clippings
            ingested this month
          </div>
        )}
      </aside>
    </main>
  );
}

function refreshedLabel(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** The syllabus topics (or those `offered`) as switches, with how many events each has. */
export function TopicsRail({
  selected,
  setSelected,
  counts,
  offered = TOPIC_IDS,
}: {
  selected: string[];
  setSelected: (ids: string[]) => void;
  counts?: Record<string, number>;
  offered?: string[];
}) {
  const toggle = (id: string) =>
    setSelected(selected.includes(id) ? selected.filter((t) => t !== id) : [...selected, id]);
  return (
    <aside className="topics-rail">
      <div className="rail-head">
        <div className="eyebrow">Topics</div>
        <div className="rail-links">
          <button className="link" onClick={() => setSelected(TOPIC_IDS)}>
            All
          </button>
          <button className="link" onClick={() => setSelected([])}>
            None
          </button>
        </div>
      </div>
      {GROUPS.map(([group, label]) => (
        <div key={group} className="topic-group">
          <div className="topic-group-name">{label}</div>
          {TOPICS.filter((t) => t.group === group && offered.includes(t.id)).map((t) => (
            <button
              key={t.id}
              className={'topic-toggle' + (selected.includes(t.id) ? ' on' : '')}
              aria-pressed={selected.includes(t.id)}
              onClick={() => toggle(t.id)}
            >
              <span className="box" />
              <span className="name">{t.name}</span>
              <span className="count">{counts?.[t.id] ?? 0}</span>
            </button>
          ))}
        </div>
      ))}
    </aside>
  );
}
