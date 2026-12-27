import { buildLayout } from '@/simulation/engine';
import type { Genome } from '@/genetics/genome';

/** Static specimen illustration of a genome's body plan (SVG). */
export function CreatureThumbnail({
  genome,
  color,
  width = 120,
  height = 76,
}: {
  genome: Genome;
  color: string;
  width?: number;
  height?: number;
}) {
  const layout = buildLayout(genome, 80, 132);
  const pts = (l: { legs: Array<{ hip: { x: number; y: number }; knee: { x: number; y: number }; foot: { x: number; y: number } }> }) =>
    l.legs.map((leg, i) => (
      <g key={i}>
        <line x1={leg.hip.x} y1={leg.hip.y} x2={leg.knee.x} y2={leg.knee.y} stroke={color} strokeWidth={4} strokeLinecap="round" />
        <line x1={leg.knee.x} y1={leg.knee.y} x2={leg.foot.x} y2={leg.foot.y} stroke={color} strokeWidth={4} strokeLinecap="round" />
        <circle cx={leg.knee.x} cy={leg.knee.y} r={3.4} fill="#f8f2e2" stroke="#3a3128" strokeWidth={1.2} />
        <circle cx={leg.foot.x} cy={leg.foot.y} r={2.6} fill={color} stroke="#3a3128" strokeWidth={1} />
      </g>
    ));
  return (
    <svg viewBox="0 0 160 145" width={width} height={height} role="img" aria-label="Creature morphology">
      <line x1={6} y1={132} x2={154} y2={132} stroke="#8a744e" strokeWidth={2} />
      {pts(layout)}
      {layout.spine.slice(0, -1).map((p, i) => {
        const q = layout.spine[i + 1];
        return (
          <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={color} strokeWidth={6.5} strokeLinecap="round" />
        );
      })}
      {layout.spine.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={i === Math.floor(layout.spine.length / 2) ? 5 : 3.8} fill="#f8f2e2" stroke="#3a3128" strokeWidth={1.4} />
      ))}
      <circle cx={layout.spine[layout.spine.length - 1].x + 3} cy={layout.spine[layout.spine.length - 1].y - 2} r={1.7} fill="#3a3128" />
    </svg>
  );
}
