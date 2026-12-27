import { computeFitness, type EngineState } from '@/simulation/engine';
import { useMuseum, type Settings } from '@/store/store';

interface Props {
  engine: EngineState;
  breederAId: string | null;
  breederBId: string | null;
  onSetBreeder: (id: string, slot: 'A' | 'B') => void;
  onAutoSelectTop2: () => void;
  onNextGeneration: () => void;
  onRestartGeneration: () => void;
  canBreed: boolean;
}

export function BreedingPanel({
  engine,
  breederAId,
  breederBId,
  onSetBreeder,
  onAutoSelectTop2,
  onNextGeneration,
  onRestartGeneration,
  canBreed,
}: Props) {
  const settings = useMuseum((s) => s.settings);
  const updateSettings = useMuseum((s) => s.updateSettings);

  const nameOf = (id: string | null) => engine.creatures.find((c) => c.id === id)?.name ?? '— choose —';
  const ranked = [...engine.creatures].sort((a, b) => computeFitness(engine, b).fitness - computeFitness(engine, a).fitness);

  const set = (patch: Partial<Settings>) => updateSettings(patch);

  return (
    <section className="paper-panel p-4">
      <p className="mono text-[10px] uppercase tracking-[0.18em] text-[#6b6152]">Breeding laboratory</p>
      <h2 className="serif text-lg font-semibold">Shape the next generation</h2>
      <p className="mt-1 text-xs leading-relaxed text-[#6b6152]">
        Evolution at your fingertips: pick two parents, tune mutation, and let physics judge the offspring.
      </p>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold">
            <span className="mr-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#c05a3a] text-[11px] text-white">A</span>
            Parent A
          </span>
          <select value={breederAId ?? ''} onChange={(e) => onSetBreeder(e.target.value, 'A')}>
            <option value="">— choose —</option>
            {engine.creatures.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} (fit {computeFitness(engine, c).fitness.toFixed(0)})
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold">
            <span className="mr-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#2f6f6a] text-[11px] text-white">B</span>
            Parent B
          </span>
          <select value={breederBId ?? ''} onChange={(e) => onSetBreeder(e.target.value, 'B')}>
            <option value="">— choose —</option>
            {engine.creatures.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} (fit {computeFitness(engine, c).fitness.toFixed(0)})
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mono mt-1 text-[11px] text-[#6b6152]">
        breeding: <span className="text-[#b04a2a]">{nameOf(breederAId)}</span> ×{' '}
        <span className="text-[#2f6f6a]">{nameOf(breederBId)}</span>
      </p>

      <div className="mt-3">
        <span className="mb-1 block text-xs font-semibold">Selection mode</span>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['manual', 'Manual pair (above)'],
              ['elites', 'Top-3 elites'],
              ['auto', 'Fitness lottery'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              className={`btn !px-3 !py-1.5 text-xs ${settings.selectionMode === mode ? 'active' : ''}`}
              onClick={() => set({ selectionMode: mode })}
            >
              {label}
            </button>
          ))}
        </div>
        <button className="btn mt-2 w-full text-xs" onClick={onAutoSelectTop2}>
          ⌖ Auto-select top 2 by fitness as A / B
        </button>
      </div>

      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="flex justify-between text-xs font-semibold">
            Mutation rate <span className="mono">{Math.round(settings.mutationRate * 100)}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={0.6}
            step={0.01}
            value={settings.mutationRate}
            onChange={(e) => set({ mutationRate: Number(e.target.value) })}
          />
          <span className="text-[11px] text-[#6b6152]">Chance each gene changes. 0% = pure inheritance.</span>
        </label>
        <label className="block">
          <span className="flex justify-between text-xs font-semibold">
            Mutation magnitude <span className="mono">×{settings.mutationMagnitude.toFixed(1)}</span>
          </span>
          <input
            type="range"
            min={0.2}
            max={2.5}
            step={0.1}
            value={settings.mutationMagnitude}
            onChange={(e) => set({ mutationMagnitude: Number(e.target.value) })}
          />
          <span className="text-[11px] text-[#6b6152]">How big each change is. Small = tinkering, large = monsters.</span>
        </label>
        <label className="block">
          <span className="flex justify-between text-xs font-semibold">
            Population size (next generation) <span className="mono">{settings.populationSize}</span>
          </span>
          <input
            type="range"
            min={6}
            max={18}
            step={1}
            value={settings.populationSize}
            onChange={(e) => set({ populationSize: Number(e.target.value) })}
          />
          <span className="text-[11px] text-[#6b6152]">Current leader: {ranked[0]?.name ?? '—'} (fit {ranked[0] ? computeFitness(engine, ranked[0]).fitness.toFixed(1) : '—'})</span>
        </label>
      </div>

      <button className="btn btn-primary mt-4 w-full !py-2.5 text-sm" disabled={!canBreed} onClick={onNextGeneration}>
        ▶ End generation &amp; breed generation {engine.generation + 1}
      </button>
      {!canBreed && (
        <p className="mt-1 text-center text-[11px] text-[#6b6152]">Let the creatures struggle for a few seconds first.</p>
      )}
      <button className="btn mt-2 w-full text-xs" onClick={onRestartGeneration}>
        ↺ Restart this generation (same genomes)
      </button>
    </section>
  );
}
