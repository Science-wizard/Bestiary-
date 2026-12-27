import { computeFitness, type EngineState } from '@/simulation/engine';
import { CreatureThumbnail } from './Thumbnail';

interface Props {
  engine: EngineState;
  selectedId: string | null;
  breederAId: string | null;
  breederBId: string | null;
  onSelect: (id: string) => void;
  onToggleBreeder: (id: string) => void;
}

export function PopulationPanel({ engine, selectedId, breederAId, breederBId, onSelect, onToggleBreeder }: Props) {
  const rows = engine.creatures
    .map((c) => ({ c, f: computeFitness(engine, c) }))
    .sort((a, b) => b.f.fitness - a.f.fitness);

  return (
    <section className="paper-panel p-4">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <h2 className="serif text-lg font-semibold">Population</h2>
        <span className="mono text-[11px] text-[#6b6152]">
          generation {engine.generation} · ranked by fitness
        </span>
      </div>
      <p className="mb-3 text-xs leading-relaxed text-[#6b6152]">
        Click a specimen to inspect it. Click <span className="font-semibold text-[#b04a2a]">A</span> /{' '}
        <span className="font-semibold text-[#b04a2a]">B</span> to choose breeders for the next generation.
      </p>
      <div className="thin-scroll grid max-h-[340px] grid-cols-2 gap-2 overflow-y-auto pr-1 lg:grid-cols-3">
        {rows.map(({ c, f }, rank) => {
          const selected = c.id === selectedId;
          const isA = c.id === breederAId;
          const isB = c.id === breederBId;
          return (
            <article
              key={c.id}
              className={`relative rounded-xl border bg-[#fdf9ee]/80 p-2 transition ${
                selected ? 'border-[#c05a3a] shadow-[0_0_0_2px_rgba(192,90,58,0.25)]' : 'border-[#e3d5b8] hover:border-[#c9b78f]'
              } ${!c.alive ? 'opacity-60' : ''}`}
            >
              <button className="block w-full text-left" onClick={() => onSelect(c.id)} aria-label={`Inspect ${c.name}`}>
                <div className="flex items-center gap-1.5">
                  <span
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-[#3a3128]/40"
                    style={{ background: c.color }}
                  />
                  <span className="serif truncate text-[13px] font-semibold">{c.name}</span>
                  {rank === 0 && <span className="chip ml-auto shrink-0 !border-[#c99a2e] !bg-[#f3e3b3]">leader</span>}
                  {!c.alive && <span className="chip ml-auto shrink-0">inactive</span>}
                </div>
                <div className="flex justify-center">
                  <CreatureThumbnail genome={c.genome} color={c.color} width={104} height={64} />
                </div>
                <div className="mono flex items-center justify-between text-[11px] text-[#6b6152]">
                  <span>
                    fit <span className="font-semibold text-[#2e2820]">{f.fitness.toFixed(1)}</span>
                  </span>
                  <span>{f.progressPct}%</span>
                  <span>🍎×{c.foodEaten}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#e8dcbf]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(0, Math.min(100, c.energy))}%`,
                      background: c.energy > 35 ? '#5f8f4e' : '#c05a3a',
                    }}
                  />
                </div>
                <div className="mono mt-0.5 flex justify-between text-[10px] text-[#6b6152]">
                  <span>energy {Math.round(c.energy)}</span>
                  <span>
                    {c.genome.limbCount} limbs · {f.survivalTime}s
                  </span>
                </div>
              </button>
              <div className="absolute right-1.5 top-1.5 flex gap-1">
                <button
                  className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-bold transition ${
                    isA ? 'border-[#c05a3a] bg-[#c05a3a] text-white' : 'border-[#d8c8a4] bg-[#fdf9ee] text-[#6b6152] hover:border-[#c05a3a]'
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleBreeder(c.id);
                  }}
                  title={isA ? 'Remove as parent A' : 'Set as parent A'}
                >
                  A
                </button>
              </div>
              <div className="absolute bottom-1.5 right-1.5">
                <button
                  className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-bold transition ${
                    isB ? 'border-[#2f6f6a] bg-[#2f6f6a] text-white' : 'border-[#d8c8a4] bg-[#fdf9ee] text-[#6b6152] hover:border-[#2f6f6a]'
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleBreeder(c.id);
                  }}
                  title={isB ? 'Remove as parent B' : 'Set as parent B'}
                >
                  B
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
