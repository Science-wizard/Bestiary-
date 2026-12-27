import { useMemo, useState } from 'react';
import { useMuseum, type Fossil } from '@/store/store';
import { CreatureThumbnail } from './Thumbnail';
import { ENVIRONMENTS } from '@/simulation/engine';

const FOSSIL_COLORS = ['#c05a3a', '#2f6f6a', '#c99a2e', '#7466a8', '#4778a8', '#b04e78'];

export function FossilShelf({ onClear }: { onClear: () => void }) {
  const fossils = useMuseum((s) => s.fossils);
  const [compare, setCompare] = useState<string[]>([]);

  const toggleCompare = (id: string) => {
    setCompare((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      return [...prev.slice(-1), id];
    });
  };

  const compared = compare
    .map((id) => fossils.find((f) => f.id === id))
    .filter((f): f is Fossil => Boolean(f));

  if (!fossils.length) {
    return (
      <section className="paper-panel p-4">
        <h2 className="serif text-lg font-semibold">Fossil Shelf</h2>
        <p className="mt-1 text-sm text-[#6b6152]">
          No fossils yet. Finish a generation and its champions will be preserved here as specimens — genome, parents,
          mutations and all.
        </p>
      </section>
    );
  }

  return (
    <section className="paper-panel p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="serif text-lg font-semibold">Fossil Shelf</h2>
        <div className="flex items-center gap-2">
          <span className="mono text-[11px] text-[#6b6152]">{fossils.length} specimens · tick two to compare</span>
          <button className="btn !px-2.5 !py-1 text-[11px]" onClick={onClear}>
            Clear museum
          </button>
        </div>
      </div>

      <div className="thin-scroll mt-3 grid grid-cols-2 gap-3 overflow-x-auto pb-1 md:grid-cols-3 xl:grid-cols-4">
        {fossils.map((f, i) => {
          const color = FOSSIL_COLORS[i % FOSSIL_COLORS.length];
          const checked = compare.includes(f.id);
          return (
            <article
              key={f.id}
              className={`rounded-xl border bg-[#fdf9ee]/85 p-3 transition ${checked ? 'border-[#c05a3a] shadow-[0_0_0_2px_rgba(192,90,58,0.25)]' : 'border-[#e3d5b8]'}`}
            >
              <div className="flex items-center justify-between">
                <span className="chip !bg-[#f3e3b3]">{f.kind}</span>
                <label className="flex cursor-pointer items-center gap-1 text-[11px] text-[#6b6152]">
                  <input type="checkbox" checked={checked} onChange={() => toggleCompare(f.id)} className="accent-[#c05a3a]" />
                  compare
                </label>
              </div>
              <div className="flex justify-center">
                <CreatureThumbnail genome={f.genome} color={color} width={130} height={72} />
              </div>
              <h3 className="serif text-[15px] font-semibold leading-tight">{f.name}</h3>
              <p className="text-[11px] leading-snug text-[#6b6152]">
                Gen {f.generation} · {ENVIRONMENTS.find((e) => e.id === f.environment)?.label} · {f.morphology}
              </p>
              <div className="mono mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px]">
                <span>
                  fit <b>{f.fitness.toFixed(1)}</b>
                </span>
                <span>{f.progressPct}% progress</span>
                <span>{f.survivalTime}s lived</span>
                <span>🍎×{f.foodEaten}</span>
              </div>
              <p className="mt-1 text-[11px] text-[#6b6152]">
                {f.parents ? `Parents: ${f.parents[0]} × ${f.parents[1]}` : 'Founder'}
                {f.mutationHistory.length > 0 && ` · ${f.mutationHistory.length} mutation(s)`}
              </p>
            </article>
          );
        })}
      </div>

      {compared.length === 2 && (
        <div className="rise mt-4 rounded-xl border border-[#d8c8a4] bg-[#fdf9ee]/80 p-3">
          <h3 className="serif text-base font-semibold">Champion comparison</h3>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {compared.map((f, i) => (
              <div key={f.id} className="rounded-lg border border-[#e3d5b8] bg-white/50 p-3">
                <div className="flex justify-center">
                  <CreatureThumbnail genome={f.genome} color={FOSSIL_COLORS[i]} width={150} height={84} />
                </div>
                <h4 className="serif text-center font-semibold">
                  {f.name} <span className="mono text-[11px] font-normal text-[#6b6152]">gen {f.generation}</span>
                </h4>
                <dl className="mono mt-2 space-y-1 text-[11px]">
                  <div className="flex justify-between"><dt className="text-[#6b6152]">fitness</dt><dd>{f.fitness.toFixed(1)}</dd></div>
                  <div className="flex justify-between"><dt className="text-[#6b6152]">limbs / segments</dt><dd>{f.genome.limbCount} / {f.genome.bodySegments}</dd></div>
                  <div className="flex justify-between"><dt className="text-[#6b6152]">muscle freq</dt><dd>{f.genome.muscleFreq.toFixed(2)} Hz</dd></div>
                  <div className="flex justify-between"><dt className="text-[#6b6152]">amplitude</dt><dd>{f.genome.muscleAmp.toFixed(2)}</dd></div>
                  <div className="flex justify-between"><dt className="text-[#6b6152]">upper / lower limb</dt><dd>{f.genome.upperLegLen.toFixed(0)} / {f.genome.lowerLegLen.toFixed(0)}</dd></div>
                  <div className="flex justify-between"><dt className="text-[#6b6152]">food sensor</dt><dd>{f.genome.sensorResponse.toFixed(2)}</dd></div>
                  <div className="flex justify-between"><dt className="text-[#6b6152]">environment</dt><dd>{f.environment}</dd></div>
                  <div className="flex justify-between"><dt className="text-[#6b6152]">parents</dt><dd className="text-right">{f.parents ? `${f.parents[0]} × ${f.parents[1]}` : 'founder'}</dd></div>
                </dl>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs italic text-[#6b6152]">
            Same physics, different genomes, different environments — which differences actually mattered?
          </p>
        </div>
      )}
    </section>
  );
}

export function EvolutionTimeline() {
  const timeline = useMuseum((s) => s.timeline);
  const chart = useMemo(() => {
    if (timeline.length < 1) return null;
    const W = 640;
    const H = 180;
    const padL = 36;
    const padR = 12;
    const padT = 14;
    const padB = 26;
    const maxFit = Math.max(30, ...timeline.map((t) => t.bestFitness)) * 1.1;
    const x = (i: number) => padL + (i / Math.max(1, timeline.length - 1)) * (W - padL - padR);
    const y = (v: number) => padT + (1 - v / maxFit) * (H - padT - padB);
    const bestPts = timeline.map((t, i) => `${x(i)},${y(t.bestFitness)}`).join(' ');
    const avgPts = timeline.map((t, i) => `${x(i)},${y(t.averageFitness)}`).join(' ');
    return { W, H, padL, padT, x, y, bestPts, avgPts, maxFit };
  }, [timeline]);

  return (
    <section className="paper-panel p-4">
      <h2 className="serif text-lg font-semibold">Evolutionary Timeline</h2>
      {timeline.length === 0 ? (
        <p className="mt-1 text-sm text-[#6b6152]">
          No generations recorded yet. The most satisfying moment in Bestiary comes later — seeing a generation-40
          creature outperform its generation-1 ancestors here.
        </p>
      ) : (
        <>
          {chart && (
            <svg viewBox={`0 0 ${chart.W} ${chart.H}`} className="mt-2 w-full" role="img" aria-label="Fitness by generation chart">
              {[0, 0.5, 1].map((f) => (
                <g key={f}>
                  <line x1={chart.padL} x2={chart.W - 12} y1={chart.y(chart.maxFit * f)} y2={chart.y(chart.maxFit * f)} stroke="#e0d2ae" strokeWidth={1} />
                  <text x={chart.padL - 6} y={chart.y(chart.maxFit * f) + 3} textAnchor="end" fontSize={10} fill="#6b6152" fontFamily="JetBrains Mono">
                    {Math.round(chart.maxFit * f)}
                  </text>
                </g>
              ))}
              <polyline points={chart.avgPts} fill="none" stroke="#2f6f6a" strokeWidth={2.5} strokeLinejoin="round" />
              <polyline points={chart.bestPts} fill="none" stroke="#c05a3a" strokeWidth={2.5} strokeLinejoin="round" />
              {timeline.map((t, i) => (
                <g key={t.generation}>
                  <circle cx={chart.x(i)} cy={chart.y(t.bestFitness)} r={3.5} fill="#c05a3a" stroke="#fbf6ea" strokeWidth={1.2} />
                  <circle cx={chart.x(i)} cy={chart.y(t.averageFitness)} r={3} fill="#2f6f6a" stroke="#fbf6ea" strokeWidth={1.2} />
                  <text x={chart.x(i)} y={chart.H - 8} textAnchor="middle" fontSize={10} fill="#6b6152" fontFamily="JetBrains Mono">
                    {t.generation}
                  </text>
                </g>
              ))}
              <text x={chart.W - 150} y={22} fontSize={11} fill="#c05a3a" fontFamily="JetBrains Mono">— best fitness</text>
              <text x={chart.W - 150} y={38} fontSize={11} fill="#2f6f6a" fontFamily="JetBrains Mono">— average fitness</text>
            </svg>
          )}
          <div className="thin-scroll overflow-x-auto">
            <table className="mono w-full min-w-[640px] text-left text-[11px]">
              <thead>
                <tr className="border-b border-[#ddd0b4] text-[#6b6152]">
                  <th className="py-1 pr-2">Gen</th>
                  <th className="py-1 pr-2">Champion</th>
                  <th className="py-1 pr-2">Best</th>
                  <th className="py-1 pr-2">Average</th>
                  <th className="py-1 pr-2">Diversity</th>
                  <th className="py-1 pr-2">Avg limbs</th>
                  <th className="py-1 pr-2">Efficiency</th>
                  <th className="py-1 pr-2">Survival</th>
                  <th className="py-1">World</th>
                </tr>
              </thead>
              <tbody>
                {timeline.map((t) => (
                  <tr key={t.generation} className="border-b border-dashed border-[#e7dbc0]">
                    <td className="py-1 pr-2 font-semibold">{t.generation}</td>
                    <td className="py-1 pr-2">{t.bestName}</td>
                    <td className="py-1 pr-2">{t.bestFitness.toFixed(1)}</td>
                    <td className="py-1 pr-2">{t.averageFitness.toFixed(1)}</td>
                    <td className="py-1 pr-2">{t.diversity.toFixed(3)}</td>
                    <td className="py-1 pr-2">{t.averageLimbs}</td>
                    <td className="py-1 pr-2">{t.averageEfficiency}</td>
                    <td className="py-1 pr-2">{Math.round(t.survivalRate * 100)}%</td>
                    <td className="py-1">{t.environment}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
