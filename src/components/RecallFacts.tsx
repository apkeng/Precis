import { useState } from 'react';

/** The part of a fact worth recalling: its first figure, else its first
 * proper name after the opening word. Null when there's neither. */
export function keyPart(fact: string): [start: number, end: number] | null {
  const figure = /(?:₹\s?)?\d[\d,.]*(?:\s?(?:%|per cent|lakh|crore|million|billion|trillion|km|kmph|GW|MW))?(?<![.,])/.exec(fact);
  if (figure) return [figure.index, figure.index + figure[0].length];
  const name = /(?<=\S\s)(?:[A-Z][\w’-]*)(?:\s(?:of\s(?:the\s)?)?[A-Z][\w’-]*)*/.exec(fact);
  return name ? [name.index, name.index + name[0].length] : null;
}

/** Prelims facts, with a recall mode that inks over the key part of each. */
export function RecallFacts({ facts }: { facts: string[] }) {
  const [recall, setRecall] = useState(false);
  const [shown, setShown] = useState<number[]>([]);
  const parts = facts.map(keyPart);
  const hidden = parts.filter(Boolean).length;
  return (
    <div className="recall">
      {hidden > 0 && (
        <div className="recall-bar">
          <button
            className="btn outline sm"
            aria-pressed={recall}
            onClick={() => {
              setRecall(!recall);
              setShown([]);
            }}
          >
            {recall ? 'Show everything' : 'Test my recall'}
          </button>
          {recall && (
            <span className="muted" aria-live="polite">
              {shown.length} of {hidden} uncovered. Say it first, then press the ink.
            </span>
          )}
        </div>
      )}
      <ol className="facts">
        {facts.map((f, i) => {
          const part = parts[i];
          return (
            <li key={i}>
              <span className="num">{i + 1}</span>
              <span>
                {recall && part ? (
                  <>
                    {f.slice(0, part[0])}
                    {shown.includes(i) ? (
                      <mark>{f.slice(...part)}</mark>
                    ) : (
                      <button className="ink" aria-label="Uncover" onClick={() => setShown([...shown, i])}>
                        <span aria-hidden>{f.slice(...part)}</span>
                      </button>
                    )}
                    {f.slice(part[1])}
                  </>
                ) : (
                  f
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
