import { create } from 'zustand';
import type { Genome } from '@/genetics/genome';
import type { EnvironmentId } from '@/simulation/engine';

export interface Fossil {
  id: string;
  kind: string; // e.g. "Generation champion"
  name: string;
  generation: number;
  fitness: number;
  progressPct: number;
  survivalTime: number;
  foodEaten: number;
  environment: EnvironmentId;
  genome: Genome;
  morphology: string;
  parents: [string, string] | null;
  mutationHistory: string[];
  ancestorNote?: string;
}

export interface TimelineEntry {
  generation: number;
  bestFitness: number;
  averageFitness: number;
  diversity: number;
  averageLimbs: number;
  averageEfficiency: number;
  survivalRate: number; // fraction alive at the end
  bestName: string;
  environment: EnvironmentId;
}

export interface Settings {
  environment: EnvironmentId;
  speed: number; // 1 | 2 | 5 | 10
  mutationRate: number; // 0..0.6
  mutationMagnitude: number; // 0.2..2.5
  populationSize: number;
  selectionMode: 'manual' | 'auto' | 'elites';
  followLeader: boolean;
}

const STORAGE_KEY = 'bestiary-save-v1';

interface Persisted {
  fossils: Fossil[];
  timeline: TimelineEntry[];
  generation: number;
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = {
  environment: 'flat',
  speed: 1,
  mutationRate: 0.18,
  mutationMagnitude: 1,
  populationSize: 12,
  selectionMode: 'manual',
  followLeader: false,
};

function loadPersisted(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Persisted>;
      return {
        fossils: Array.isArray(parsed.fossils) ? parsed.fossils : [],
        timeline: Array.isArray(parsed.timeline) ? parsed.timeline : [],
        generation: typeof parsed.generation === 'number' ? parsed.generation : 1,
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      };
    }
  } catch {
    // corrupted/unavailable storage — start fresh
  }
  return { fossils: [], timeline: [], generation: 1, settings: { ...DEFAULT_SETTINGS } };
}

interface MuseumState {
  fossils: Fossil[];
  timeline: TimelineEntry[];
  generation: number;
  settings: Settings;
  addFossils: (fossils: Fossil[]) => void;
  addTimeline: (entry: TimelineEntry) => void;
  setGeneration: (g: number) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  clearMuseum: () => void;
}

export const useMuseum = create<MuseumState>()((set) => {
  const persisted = loadPersisted();
  return {
    fossils: persisted.fossils,
    timeline: persisted.timeline,
    generation: persisted.generation,
    settings: persisted.settings,
    addFossils: (fossils) =>
      set((s) => ({ fossils: [...fossils, ...s.fossils].slice(0, 80) })),
    addTimeline: (entry) =>
      set((s) => ({
        timeline: [...s.timeline.filter((t) => t.generation !== entry.generation), entry],
      })),
    setGeneration: (generation) => set({ generation }),
    updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
    clearMuseum: () => set({ fossils: [], timeline: [], generation: 1 }),
  };
});

// Persist museum + settings (not the live physics) to localStorage.
useMuseum.subscribe((state) => {
  try {
    const data: Persisted = {
      fossils: state.fossils,
      timeline: state.timeline,
      generation: state.generation,
      settings: state.settings,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // storage full/unavailable — simulation continues in-memory
  }
});
