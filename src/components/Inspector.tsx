import { computeFitness, type EngineState } from '@/simulation/engine';
import { describeMorphology } from '@/genetics/genome';
import { CreatureThumbnail } from './Thumbnail';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-[#e0d2ae] py-1">
      <span className="text-xs text-[#6b6152]">{label}</span>
      <span className="mono text-xs font-medium">{value}</span>
    </div>
  );
}

export function Inspector({
  engine,
  selectedId,
  onSetBreeder,
}: {
  engine: EngineState;
  selectedId: string | null;
  onSetBreeder: (id: string, slot: 'A' | 'B') => void;
}) {
  const c = engine.creatures.find((x) => x.id === selectedId) ?? engine.creatures[0];
  if (!c) return null;
  const f = computeFitness(engine, c);
  const g = c.genome;

  return (
    <section className="paper-panel p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="mono text-[10px] uppercase tracking-[0.18em] text-[#6b6152]">Specimen inspector</p>
          <h2 className="serif text-xl font-semibold leading-tight">
            <span className="mr-2 inline-block h-3 w-3 rounded-full border border-[#3a3128]/40 align-middle" style={{ background: c.color }} />
            {c.name}
          </h2>
          <p className="text-xs text-[#6b6152]">{describeMorphology(g)}</p>
          <p className="mt-0.5 text-xs text-[#6b6152]">
            Generation {c.generation}
            {c.parents ? ` · offspring of ${c.parents[0]} × ${c.parents[1]}` : ' · founder (wild-caught)'}
          </p>
        </div>
        <CreatureThumbnail genome={g} color={c.color} width={128} height={80} />
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2 text-center">
        {[
          ['Fitness', f.fitness.toFixed(1)],
          ['Progress', `${f.progressPct}%`],
          ['Stability', `${Math.round(f.stabilityScore * 100)}%`],
          ['Food', `${c.foodEaten}`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-[#e3d5b8] bg-[#fdf9ee]/70 px-1 py-2">
            <div className="mono text-sm font-semibold">{value}</div>
            <div className="text-[10px] uppercase tracking-wide text-[#6b6152]">{label}</div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button className="btn flex-1" onClick={() => onSetBreeder(c.id, 'A')}>
          Set as parent A
        </button>
        <button className="btn flex-1" onClick={() => onSetBreeder(c.id, 'B')}>
          Set as parent B
        </button>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <h3 className="serif mb-1 text-sm font-semibold">Morphology genes</h3>
          <Row label="Limbs" value={`${g.limbCount}`} />
          <Row label="Body segments" value={`${g.bodySegments}`} />
          <Row label="Body length" value={g.bodyLength.toFixed(0)} />
          <Row label="Upper limb" value={g.upperLegLen.toFixed(0)} />
          <Row label="Lower limb" value={g.lowerLegLen.toFixed(0)} />
          <Row label="Symmetry" value={g.symmetry.toFixed(2)} />
          <Row label="Stance width" value={g.stanceWidth.toFixed(2)} />
        </div>
        <div>
          <h3 className="serif mb-1 text-sm font-semibold">Muscle genes</h3>
          <Row label="Frequency" value={`${g.muscleFreq.toFixed(2)} Hz`} />
          <Row label="Amplitude" value={g.muscleAmp.toFixed(2)} />
          <Row label="Strength" value={g.muscleStrength.toFixed(2)} />
          <Row label="Phase spread" value={g.phaseSpread.toFixed(2)} />
          <Row label="Spine undulation" value={g.spineMuscleAmp.toFixed(2)} />
          <Row label="Bone stiffness" value={g.stiffness.toFixed(2)} />
          <Row label="Per-limb ×" value={g.legVars.slice(0, g.limbCount).map((v) => v.toFixed(2)).join(' ')} />
        </div>
        <div>
          <h3 className="serif mb-1 text-sm font-semibold">Behavioural genes</h3>
          <Row label="Food-sensor response" value={g.sensorResponse.toFixed(2)} />
          <Row label="Ground-contact response" value={g.groundResponse.toFixed(2)} />
          <Row label="Energy efficiency" value={g.energyEfficiency.toFixed(2)} />
          <div className="mt-3">
            <h3 className="serif mb-1 text-sm font-semibold">Status</h3>
            <Row label="Energy" value={`${Math.round(c.energy)} / 100`} />
            <Row label="Survived" value={`${f.survivalTime}s`} />
            <Row label="Efficiency" value={`${f.efficiency} px/energy`} />
          </div>
        </div>
      </div>

      {c.mutationHistory.length > 0 && (
        <div className="mt-4 rounded-lg border border-[#e3d5b8] bg-[#fdf9ee]/70 p-3">
          <h3 className="serif text-sm font-semibold">Mutations inherited at birth</h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-[#4c4333]">
            {c.mutationHistory.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </div>
      )}
      {!c.parents && (
        <p className="mt-3 text-xs italic text-[#6b6152]">
          A founder: its genome was generated at random, not inherited. Breed it and watch its genes compete with a partner’s.
        </p>
      )}
    </section>
  );
}
