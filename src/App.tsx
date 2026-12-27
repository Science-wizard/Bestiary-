import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createEngine,
  spawnIntoEngine,
  stepEngine,
  setEnvironment,
  computeFitness,
  GENERATION_TIME,
  WORLD_W,
  WORLD_H,
  ENVIRONMENTS,
  type EngineState,
  type EnvironmentId,
} from '@/simulation/engine';
import { randomGenome, crossover, mutate, cloneGenome, averageDiversity } from '@/genetics/genome';
import { buildGenerationReport, weightedPick } from '@/simulation/evolution';
import { drawScene, type Camera } from '@/rendering/renderer';
import { useMuseum } from '@/store/store';
import { PopulationPanel } from '@/components/PopulationPanel';
import { Inspector } from '@/components/Inspector';
import { BreedingPanel } from '@/components/BreedingPanel';
import { FossilShelf, EvolutionTimeline } from '@/components/Museum';
import { LearningPanel } from '@/components/LearningPanel';

function randomSpecs(n: number) {
  return Array.from({ length: n }, () => ({
    genome: randomGenome(),
    parents: null as [string, string] | null,
    mutationHistory: [] as string[],
  }));
}

export default function App() {
  const settings = useMuseum((s) => s.settings);
  const updateSettings = useMuseum((s) => s.updateSettings);
  const addFossils = useMuseum((s) => s.addFossils);
  const addTimeline = useMuseum((s) => s.addTimeline);
  const setGeneration = useMuseum((s) => s.setGeneration);
  const clearMuseum = useMuseum((s) => s.clearMuseum);
  const storeGeneration = useMuseum((s) => s.generation);

  const [engine] = useState<EngineState>(() => {
    const e = createEngine(settings.environment, storeGeneration);
    spawnIntoEngine(e, randomSpecs(settings.populationSize));
    return e;
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef<Camera>({ x: 0, viewW: WORLD_W });
  const [running, setRunning] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [breederAId, setBreederAId] = useState<string | null>(null);
  const [breederBId, setBreederBId] = useState<string | null>(null);
  const [showTrails, setShowTrails] = useState(true);
  const [eventText, setEventText] = useState(
    'A fresh population of randomly generated creatures wakes up. Nobody taught them to walk — watch what physics and twitching muscles manage.',
  );
  const [suggestedConcept, setSuggestedConcept] = useState('phenotype');

  const runningRef = useRef(running);
  runningRef.current = running;
  const speedRef = useRef(settings.speed);
  speedRef.current = settings.speed;
  const showTrailsRef = useRef(showTrails);
  showTrailsRef.current = showTrails;
  const selectedRef = useRef(selectedId);
  selectedRef.current = selectedId;
  const breedersRef = useRef({ a: breederAId, b: breederBId });
  breedersRef.current = { a: breederAId, b: breederBId };
  const followRef = useRef(settings.followLeader);
  followRef.current = settings.followLeader;
  const finishedNotifiedRef = useRef(-1);
  const dragRef = useRef<{ startX: number; moved: boolean } | null>(null);

  // Panel refresh tick (simulation state lives outside React; canvas is drawn imperatively).
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 200);
    return () => window.clearInterval(id);
  }, []);

  // Main loop: fixed-timestep physics, decoupled rendering.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const delta = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (runningRef.current && !engine.finished) {
        let remaining = delta * speedRef.current;
        while (remaining > 0.0001) {
          const step = Math.min(remaining, 1 / 60);
          stepEngine(engine, step);
          remaining -= step;
          if (engine.finished) break;
        }
        if (engine.finished && finishedNotifiedRef.current !== engine.generation) {
          finishedNotifiedRef.current = engine.generation;
          setRunning(false);
          setEventText(
            `Generation ${engine.generation} is complete. Champions have been ranked — choose two breeders (or switch to elites / fitness lottery) and breed generation ${engine.generation + 1}.`,
          );
          setSuggestedConcept('selection');
        }
      } else if (engine.finished && runningRef.current) {
        setRunning(false);
      }

      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const scale = rect.height / WORLD_H;
      const viewW = rect.width / scale;
      const cam = cameraRef.current;
      cam.viewW = viewW;
      const maxX = Math.max(0, WORLD_W - viewW);
      if (followRef.current && engine.creatures.length) {
        const focusId = selectedRef.current;
        let focus = engine.creatures.find((c) => c.id === focusId);
        if (!focus) {
          focus = [...engine.creatures].sort((a, b) => b.bestX - a.bestX)[0];
        }
        const core = focus.particles[focus.coreIdx];
        const target = Math.max(0, Math.min(maxX, core.x - viewW * 0.35));
        cam.x += (target - cam.x) * 0.08;
      }
      cam.x = Math.max(0, Math.min(maxX, cam.x));

      drawScene(ctx, engine, {
        width: rect.width,
        height: rect.height,
        dpr,
        camera: cam,
        selectedId: selectedRef.current,
        breederAId: breedersRef.current.a,
        breederBId: breedersRef.current.b,
        showTrails: showTrailsRef.current,
        time: now / 1000,
      });
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Spacebar pause/resume.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.code === 'Space' && tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        setRunning((r) => !r);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const selected = engine.creatures.find((c) => c.id === selectedId) ?? null;
  const leader = [...engine.creatures].sort((a, b) => computeFitness(engine, b).fitness - computeFitness(engine, a).fitness)[0] ?? null;
  const leaderFit = leader ? computeFitness(engine, leader) : null;

  const setBreeder = useCallback((id: string, slot: 'A' | 'B') => {
    if (slot === 'A') {
      setBreederAId(id);
      if (breederBId === id) setBreederBId(null);
    } else {
      setBreederBId(id);
      if (breederAId === id) setBreederAId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [breederAId, breederBId]);

  const toggleBreeder = useCallback(
    (id: string) => {
      if (breederAId === id) return setBreederAId(null);
      if (breederBId === id) return setBreederBId(null);
      if (!breederAId) return setBreederAId(id);
      if (!breederBId) return setBreederBId(id);
      setBreederBId(id);
    },
    [breederAId, breederBId],
  );

  const autoSelectTop2 = useCallback(() => {
    const ranked = [...engine.creatures].sort((a, b) => computeFitness(engine, b).fitness - computeFitness(engine, a).fitness);
    if (ranked[0]) setBreederAId(ranked[0].id);
    if (ranked[1]) setBreederBId(ranked[1].id);
    setEventText('Auto-selected the two highest-fitness creatures as parents A and B.');
    setSuggestedConcept('selection');
  }, [engine]);

  const handleEnvironment = useCallback(
    (env: EnvironmentId) => {
      if (env === engine.env) return;
      setEnvironment(engine, env);
      updateSettings({ environment: env });
      cameraRef.current.x = 0;
      setEventText(
        `Environment changed to ${ENVIRONMENTS.find((e) => e.id === env)?.label}. Same genomes, new physics — watch the rankings shuffle.`,
      );
      setSuggestedConcept('selection-pressure');
    },
    [engine, updateSettings],
  );

  const restartGeneration = useCallback(() => {
    const specs = engine.creatures.map((c) => ({
      genome: cloneGenome(c.genome),
      parents: c.parents,
      mutationHistory: [...c.mutationHistory],
    }));
    spawnIntoEngine(engine, specs);
    cameraRef.current.x = 0;
    setBreederAId(null);
    setBreederBId(null);
    setSelectedId(engine.creatures[0]?.id ?? null);
    setRunning(true);
    setEventText(`Generation ${engine.generation} restarted with the same genomes. Same creatures — will physics give the same result?`);
    setSuggestedConcept('phenotype');
  }, [engine]);

  const nextGeneration = useCallback(() => {
    if (engine.time < 2) return;
    const report = buildGenerationReport(engine);
    addFossils(report.fossils);
    addTimeline(report.timeline);

    const rankedCreatures = report.ranked.map((r) => r.creature);
    const rankedWithFitness = report.ranked;
    const mode = useMuseum.getState().settings.selectionMode;
    const st = useMuseum.getState().settings;

    let fallbackNote = '';
    const manualA = engine.creatures.find((c) => c.id === breederAId);
    const manualB = engine.creatures.find((c) => c.id === breederBId);
    if (mode === 'manual' && (!manualA || !manualB || manualA.id === manualB.id)) {
      fallbackNote = ' No valid manual pair was chosen, so the top two by fitness stood in as parents.';
    }

    const pickParents = (): [typeof rankedCreatures[number], typeof rankedCreatures[number]] => {
      if (mode === 'manual' && manualA && manualB && manualA.id !== manualB.id) return [manualA, manualB];
      if (mode === 'elites') {
        const pool = rankedCreatures.slice(0, Math.min(3, rankedCreatures.length));
        const a = pool[Math.floor(Math.random() * pool.length)];
        let b = pool[Math.floor(Math.random() * pool.length)];
        let guard = 0;
        while (b.id === a.id && guard++ < 10) b = pool[Math.floor(Math.random() * pool.length)];
        return [a, b];
      }
      if (mode === 'auto') {
        const a = weightedPick(rankedWithFitness).creature;
        let b = weightedPick(rankedWithFitness).creature;
        let guard = 0;
        while (b.id === a.id && guard++ < 10) b = weightedPick(rankedWithFitness).creature;
        return [a, b];
      }
      const a = rankedCreatures[0];
      const b = rankedCreatures.find((c) => c.id !== a?.id) ?? rankedCreatures[1] ?? a;
      return [a, b];
    };

    const totalMutations: number[] = [];
    const specs = Array.from({ length: st.populationSize }, () => {
      const [pa, pb] = pickParents();
      const child = crossover(pa.genome, pb.genome);
      const { genome, history } = mutate(child, st.mutationRate, st.mutationMagnitude);
      totalMutations.push(history.length);
      return {
        genome,
        parents: [pa.name, pb.name] as [string, string],
        mutationHistory: history,
      };
    });

    const champion = rankedCreatures[0];
    const avgMut = totalMutations.reduce((s, n) => s + n, 0) / Math.max(1, totalMutations.length);
    engine.generation += 1;
    setGeneration(engine.generation);
    spawnIntoEngine(engine, specs);
    cameraRef.current.x = 0;
    setBreederAId(null);
    setBreederBId(null);
    setSelectedId(engine.creatures[0]?.id ?? null);
    setRunning(true);
    finishedNotifiedRef.current = -1;

    const diversityNow = averageDiversity(specs.map((s) => s.genome));
    setEventText(
      `Generation ${engine.generation - 1} champion was ${champion?.name ?? '—'} (fitness ${report.timeline.bestFitness.toFixed(1)}). ${specs.length} offspring bred with an average of ${avgMut.toFixed(1)} mutations each. Diversity index ${diversityNow.toFixed(2)}.${fallbackNote}`,
    );
    if (report.diversity < 0.1) setSuggestedConcept('diversity');
    else if (st.mutationRate >= 0.35) setSuggestedConcept('mutation');
    else if (engine.generation > 4) setSuggestedConcept('adaptation');
    else setSuggestedConcept('inheritance');
  }, [engine, breederAId, breederBId, addFossils, addTimeline, setGeneration]);

  const resetAll = useCallback(() => {
    if (!window.confirm('Restart Bestiary from scratch? This clears the fossil shelf, timeline, and starts a fresh generation 1 population.')) return;
    clearMuseum();
    engine.generation = 1;
    setGeneration(1);
    spawnIntoEngine(engine, randomSpecs(useMuseum.getState().settings.populationSize));
    cameraRef.current.x = 0;
    setBreederAId(null);
    setBreederBId(null);
    setSelectedId(null);
    setRunning(true);
    finishedNotifiedRef.current = -1;
    setEventText('A brand-new founder population. Random genomes, stiff little bodies, no instructions on how to walk.');
    setSuggestedConcept('phenotype');
  }, [engine, clearMuseum, setGeneration]);

  const timeLeft = Math.max(0, GENERATION_TIME - engine.time);
  const genProgress = Math.min(1, engine.time / GENERATION_TIME);
  const canBreed = engine.time >= 2;

  // Canvas pointer: drag to pan, click to select a creature.
  const toWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scale = rect.height / WORLD_H;
    return {
      x: cameraRef.current.x + (clientX - rect.left) / scale,
      y: (clientY - rect.top) / scale,
    };
  };

  return (
    <div className="mx-auto max-w-[1520px] space-y-4 p-3 sm:p-5">
      {/* ---------- Top navigation ---------- */}
      <header className="paper-panel flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <div className="flex items-baseline gap-2">
          <h1 className="serif text-2xl font-bold tracking-tight">Bestiary</h1>
          <span className="hidden text-xs italic text-[#6b6152] md:block">Evolve creatures. Don’t program them.</span>
        </div>
        <div className="mono flex flex-wrap items-center gap-2 text-[12px]">
          <span className="chip">generation <b>{engine.generation}</b></span>
          <span className="chip">population <b>{engine.creatures.length}</b></span>
          <span className="chip">
            {engine.finished ? 'generation complete' : `judging in ${timeLeft.toFixed(0)}s`}
          </span>
          {leader && leaderFit && (
            <span className="chip hidden lg:inline-flex">
              leader <b style={{ color: leader.color }}>{leader.name}</b> · fit {leaderFit.fitness.toFixed(1)} · {leaderFit.progressPct}% there
            </span>
          )}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1" role="group" aria-label="Simulation speed">
            {[1, 2, 5, 10].map((s) => (
              <button
                key={s}
                className={`btn !px-2.5 !py-1.5 mono text-xs ${settings.speed === s ? 'active' : ''}`}
                onClick={() => updateSettings({ speed: s })}
              >
                {s}×
              </button>
            ))}
          </div>
          <button className="btn !px-3.5 !py-1.5" onClick={() => setRunning((r) => !r)}>
            {running ? '❚❚ Pause' : '▶ Play'}
          </button>
          <button className="btn !px-3 !py-1.5" onClick={resetAll} title="Restart the whole simulation (clears museum)">
            ↺ Reset all
          </button>
        </div>
      </header>

      {/* ---------- Simulation + breeding ---------- */}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="paper-panel overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 px-4 pb-2 pt-3">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Environment">
              {ENVIRONMENTS.map((e) => (
                <button
                  key={e.id}
                  className={`btn !px-3 !py-1.5 text-xs ${engine.env === e.id ? 'active' : ''}`}
                  onClick={() => handleEnvironment(e.id)}
                >
                  {e.label}
                </button>
              ))}
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-1.5">
              <button
                className={`btn !px-2.5 !py-1.5 text-xs ${settings.followLeader ? 'active' : ''}`}
                onClick={() => updateSettings({ followLeader: !settings.followLeader })}
                title="Camera follows the selected creature (or leader)"
              >
                ⌖ Follow
              </button>
              <button
                className={`btn !px-2.5 !py-1.5 text-xs ${showTrails ? 'active' : ''}`}
                onClick={() => setShowTrails((v) => !v)}
                title="Show movement trails"
              >
                Trails
              </button>
            </div>
          </div>
          <p className="px-4 pb-2 text-xs italic text-[#6b6152]">{ENVIRONMENTS.find((e) => e.id === engine.env)?.blurb}</p>

          <div className="relative mx-3 mb-2 overflow-hidden rounded-xl border border-[#d8c8a4]">
            <canvas
              ref={canvasRef}
              className="block h-[380px] w-full cursor-grab touch-none sm:h-[440px] active:cursor-grabbing"
              onPointerDown={(e) => {
                (e.target as HTMLElement).setPointerCapture(e.pointerId);
                dragRef.current = { startX: e.clientX, moved: false };
              }}
              onPointerMove={(e) => {
                const d = dragRef.current;
                if (!d) return;
                const dx = e.clientX - d.startX;
                if (Math.abs(dx) > 4) d.moved = true;
                if (d.moved) {
                  const rect = (e.target as HTMLElement).getBoundingClientRect();
                  const scale = rect.height / WORLD_H;
                  cameraRef.current.x -= (e.movementX ?? 0) / scale;
                  const cam = cameraRef.current;
                  const viewW = rect.width / scale;
                  cam.x = Math.max(0, Math.min(Math.max(0, WORLD_W - viewW), cam.x));
                  d.startX = e.clientX;
                }
              }}
              onPointerUp={(e) => {
                const d = dragRef.current;
                dragRef.current = null;
                if (d && !d.moved) {
                  const w = toWorld(e.clientX, e.clientY);
                  let bestId: string | null = null;
                  let bestD = 48;
                  for (const c of engine.creatures) {
                    for (const p of c.particles) {
                      const dist = Math.hypot(p.x - w.x, p.y - w.y);
                      if (dist < bestD) {
                        bestD = dist;
                        bestId = c.id;
                      }
                    }
                  }
                  if (bestId) setSelectedId(bestId);
                }
              }}
            />
            <div className="pointer-events-none absolute bottom-2 left-2 flex gap-1.5">
              <span className="chip !bg-[#fdf9ee]/90 shadow-sm">drag to pan · click a creature to inspect · space = pause</span>
            </div>
            {engine.finished && (
              <div className="absolute right-2 top-2 rounded-lg bg-[#2e2820]/85 px-3 py-1.5 text-xs font-semibold text-[#f7f1e3] shadow">
                Judging complete — breed the next generation →
              </div>
            )}
            {!running && !engine.finished && (
              <div className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 rounded-full bg-[#2e2820]/80 px-3 py-1 text-xs font-semibold text-[#f7f1e3]">
                Paused
              </div>
            )}
          </div>

          <div className="px-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#e8dcbf]">
                <div className="h-full rounded-full bg-[#c05a3a] transition-[width] duration-200" style={{ width: `${genProgress * 100}%` }} />
              </div>
              <span className="mono text-[11px] text-[#6b6152]">
                {engine.time.toFixed(1)}s / {GENERATION_TIME}s
              </span>
              <span className="mono text-[11px] text-[#6b6152]">
                food collected: <b className="text-[#2e2820]">{engine.creatures.reduce((s, c) => s + c.foodEaten, 0)}</b>
              </span>
            </div>
            {selected && (
              <p className="mt-1.5 text-xs text-[#6b6152]">
                Inspecting <b className="text-[#2e2820]">{selected.name}</b> — fitness{' '}
                {computeFitness(engine, selected).fitness.toFixed(1)}, {computeFitness(engine, selected).progressPct}% of the way to food,
                energy {Math.round(selected.energy)}. Use A/B in the population panel to make it a breeder.
              </p>
            )}
          </div>
        </section>

        <BreedingPanel
          engine={engine}
          breederAId={breederAId}
          breederBId={breederBId}
          onSetBreeder={setBreeder}
          onAutoSelectTop2={autoSelectTop2}
          onNextGeneration={nextGeneration}
          onRestartGeneration={restartGeneration}
          canBreed={canBreed}
        />
      </div>

      {/* ---------- Population + inspector ---------- */}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_520px]">
        <PopulationPanel
          engine={engine}
          selectedId={selectedId}
          breederAId={breederAId}
          breederBId={breederBId}
          onSelect={setSelectedId}
          onToggleBreeder={toggleBreeder}
        />
        <Inspector engine={engine} selectedId={selectedId} onSetBreeder={setBreeder} />
      </div>

      {/* ---------- Museum & learning ---------- */}
      <FossilShelf
        onClear={() => {
          if (window.confirm('Clear the fossil shelf and timeline? The current population keeps evolving.')) {
            clearMuseum();
            setGeneration(engine.generation);
          }
        }}
      />
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <EvolutionTimeline />
        <section className="paper-panel p-4">
          <h2 className="serif text-lg font-semibold">How to run an evolution</h2>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-[#4c4333]">
            <li>
              <b>Watch generation {engine.generation}</b> struggle toward the food for ~{GENERATION_TIME}s (speed up with
              2×/5×/10×). Nobody is programmed to walk — muscles just contract.
            </li>
            <li>
              <b>Inspect bodies.</b> Which genomes travel furthest? Long limbs? High frequency? A food sensor that
              actually points the right way?
            </li>
            <li>
              <b>Pick parents A and B</b> (top-2 button works too), tune mutation, and breed the next generation.
            </li>
            <li>
              <b>Change the world</b> — Stairs and Water reward completely different bodies. That shuffle is selection
              pressure you can see.
            </li>
            <li>
              <b>Read the timeline.</b> Adaptation is a population slowly changing, not a creature trying harder.
            </li>
          </ol>
          <p className="mt-3 rounded-lg bg-[#f3e3b3]/50 px-3 py-2 text-xs italic leading-relaxed text-[#6b6152]">
            Bestiary is an educational artificial-life model, not a guarantee about real biology: individuals don’t
            evolve in their lifetimes, mutations aren’t goal-directed, and fitness is always relative to an
            environment. The fossil shelf and genome inspector keep every claim checkable.
          </p>
        </section>
      </div>
      <LearningPanel suggestedId={suggestedConcept} eventText={eventText} />

      <footer className="pb-4 pt-1 text-center">
        <p className="serif text-sm italic text-[#6b6152]">
          “You are not designing the champion. You are designing the conditions under which champions can emerge.”
        </p>
        <p className="mono mt-1 text-[11px] text-[#6b6152]">
          Bestiary · Verlet physics · crossover + mutation · fossils &amp; timeline saved locally in your browser
        </p>
      </footer>
    </div>
  );
}
