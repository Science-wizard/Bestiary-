import { useState } from 'react';
import { CONCEPTS } from '@/education/concepts';

export function LearningPanel({
  suggestedId,
  eventText,
}: {
  suggestedId: string;
  eventText: string;
}) {
  const [openId, setOpenId] = useState<string>(suggestedId);
  const [lastSuggested, setLastSuggested] = useState(suggestedId);
  if (suggestedId !== lastSuggested) {
    setLastSuggested(suggestedId);
    setOpenId(suggestedId);
  }

  return (
    <section className="paper-panel p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="serif text-lg font-semibold">Field Notes — Genetics, in context</h2>
        <span className="chip">★ suggested by what just happened</span>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-[#4c4333]">
        <span className="font-semibold">Latest event:</span> {eventText}
      </p>

      <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {CONCEPTS.map((c) => {
          const open = openId === c.id;
          const suggested = suggestedId === c.id;
          const body = c.inSimulation.replace('{event}', eventText);
          return (
            <article
              key={c.id}
              className={`rounded-xl border bg-[#fdf9ee]/85 p-3 transition ${
                suggested ? 'border-[#c05a3a] shadow-[0_0_0_2px_rgba(192,90,58,0.22)]' : 'border-[#e3d5b8]'
              }`}
            >
              <button className="w-full text-left" onClick={() => setOpenId(open ? '' : c.id)}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="serif text-[15px] font-semibold leading-tight">
                    {suggested && <span className="mr-1 text-[#c05a3a]">★</span>}
                    {c.title}
                  </h3>
                  <span className="mono text-sm text-[#6b6152]">{open ? '−' : '+'}</span>
                </div>
                <p className="mt-0.5 text-xs leading-snug text-[#6b6152]">{c.definition}</p>
              </button>
              {open && (
                <div className="rise mt-2 space-y-2 text-xs leading-relaxed text-[#4c4333]">
                  <p>
                    <span className="font-semibold text-[#2e2820]">In this simulation: </span>
                    {body}
                  </p>
                  <p>
                    <span className="font-semibold text-[#2e2820]">Why it happens: </span>
                    {c.why}
                  </p>
                  <p>
                    <span className="font-semibold text-[#2e2820]">In the wild: </span>
                    {c.realWorld}
                  </p>
                  <p className="rounded-lg bg-[#f3e3b3]/60 px-2.5 py-2 italic">
                    <span className="font-semibold not-italic">Ask yourself: </span>
                    {c.question}
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
