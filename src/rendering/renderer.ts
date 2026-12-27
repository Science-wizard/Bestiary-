import {
  ENVIRONMENTS,
  WORLD_W,
  WORLD_H,
  groundHeightAt,
  type Creature,
  type EngineState,
} from '@/simulation/engine';

export interface Camera {
  x: number; // world-space left edge of the view
  viewW: number; // world units visible horizontally
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  engine: EngineState,
  opts: {
    width: number; // css px
    height: number;
    dpr: number;
    camera: Camera;
    selectedId: string | null;
    breederAId: string | null;
    breederBId: string | null;
    showTrails: boolean;
    time: number; // wall-clock seconds for ambient animation
  },
): void {
  const { width, height, dpr, camera } = opts;
  const scale = height / WORLD_H;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  // paper backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#f8f2e2');
  bg.addColorStop(1, '#efe4cb');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-camera.x, 0);

  drawBackdropGrid(ctx, camera);
  drawGround(ctx, engine);
  if (engine.env === 'water') drawWater(ctx, engine, opts.time);
  drawFood(ctx, engine, opts.time);

  // creatures sorted so the selected one draws last (on top)
  const ordered = [...engine.creatures].sort((a, b) => {
    if (b.id === opts.selectedId) return 1;
    if (a.id === opts.selectedId) return -1;
    return 0;
  });
  for (const c of ordered) {
    if (opts.showTrails) drawTrail(ctx, c);
  }
  for (const c of ordered) drawCreature(ctx, engine, c, opts);

  ctx.restore();
}

function drawBackdropGrid(ctx: CanvasRenderingContext2D, camera: Camera): void {
  ctx.fillStyle = 'rgba(90, 70, 40, 0.10)';
  const startX = Math.floor(camera.x / 100) * 100;
  for (let x = startX; x < camera.x + camera.viewW + 100; x += 100) {
    for (let y = 60; y < WORLD_H - 40; y += 100) {
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // distance markers
  ctx.font = '11px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(90, 70, 40, 0.55)';
  ctx.strokeStyle = 'rgba(90, 70, 40, 0.18)';
  ctx.lineWidth = 1;
  for (let x = 200; x < WORLD_W; x += 200) {
    ctx.beginPath();
    ctx.moveTo(x, WORLD_H - 68);
    ctx.lineTo(x, WORLD_H - 52);
    ctx.stroke();
    ctx.fillText(`${x}`, x - 12, WORLD_H - 38);
  }
  // start line
  ctx.strokeStyle = 'rgba(90, 70, 40, 0.45)';
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(90, 60);
  ctx.lineTo(90, WORLD_H - 60);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(90, 70, 40, 0.6)';
  ctx.fillText('START', 96, 74);
}

function groundPath(ctx: CanvasRenderingContext2D, env: EngineState['env']): void {
  ctx.beginPath();
  ctx.moveTo(-40, WORLD_H + 40);
  const step = 20;
  for (let x = -40; x <= WORLD_W + 40; x += step) {
    ctx.lineTo(x, groundHeightAt(env, x));
  }
  ctx.lineTo(WORLD_W + 40, WORLD_H + 40);
  ctx.closePath();
}

function drawGround(ctx: CanvasRenderingContext2D, engine: EngineState): void {
  groundPath(ctx, engine.env);
  const grad = ctx.createLinearGradient(0, 320, 0, WORLD_H);
  grad.addColorStop(0, '#d9c9a3');
  grad.addColorStop(1, '#b7a276');
  ctx.fillStyle = grad;
  ctx.fill();
  // surface line
  ctx.beginPath();
  const step = 20;
  for (let x = -40; x <= WORLD_W + 40; x += step) {
    const y = groundHeightAt(engine.env, x);
    if (x === -40) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = '#8a744e';
  ctx.lineWidth = 3;
  ctx.stroke();
  // hatch marks under the surface
  ctx.strokeStyle = 'rgba(120, 98, 60, 0.35)';
  ctx.lineWidth = 1.2;
  for (let x = 0; x < WORLD_W; x += 56) {
    const y = groundHeightAt(engine.env, x);
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x - 10, y + 22);
    ctx.stroke();
  }
  if (engine.env === 'stairs') {
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(90, 70, 40, 0.65)';
    ctx.fillText('STAIRS — rising ground', 900, groundHeightAt('stairs', 1000) - 34);
  }
}

function drawWater(ctx: CanvasRenderingContext2D, engine: EngineState, time: number): void {
  const def = ENVIRONMENTS.find((e) => e.id === 'water')!;
  const wl = def.waterLevel!;
  const fromX = def.waterFromX;
  ctx.beginPath();
  ctx.moveTo(fromX, wl + Math.sin(time * 1.4 + fromX * 0.02) * 2);
  for (let x = fromX; x <= WORLD_W + 40; x += 24) {
    ctx.lineTo(x, wl + Math.sin(time * 1.4 + x * 0.02) * 2.5);
  }
  ctx.lineTo(WORLD_W + 40, groundHeightAt(engine.env, WORLD_W + 40) + 30);
  ctx.lineTo(fromX, groundHeightAt(engine.env, fromX) + 30);
  ctx.closePath();
  ctx.fillStyle = 'rgba(86, 150, 168, 0.30)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(70, 130, 150, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = fromX; x <= WORLD_W + 40; x += 24) {
    const y = wl + Math.sin(time * 1.4 + x * 0.02) * 2.5;
    if (x === fromX) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.font = '11px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(52, 100, 118, 0.8)';
  ctx.fillText('WATER — buoyancy & drag (approximate)', fromX + 16, wl - 12);
  // pool wall line
  ctx.strokeStyle = 'rgba(90, 70, 40, 0.5)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(fromX, wl - 40);
  ctx.lineTo(fromX, groundHeightAt(engine.env, fromX) + 10);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawFood(ctx: CanvasRenderingContext2D, engine: EngineState, time: number): void {
  if (engine.food.cooldown > 0) return; // still regrowing
  const { x, y } = engine.food;
  const bob = engine.env === 'water' ? Math.sin(time * 1.6) * 3 : Math.sin(time * 2 + engine.food.pulse) * 1.5;
  const r = 13;
  // halo
  ctx.beginPath();
  ctx.arc(x, y + bob, r + 9 + Math.sin(time * 3) * 2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(217, 164, 65, 0.20)';
  ctx.fill();
  // fruit body
  ctx.beginPath();
  ctx.arc(x, y + bob, r, 0, Math.PI * 2);
  ctx.fillStyle = '#c75b39';
  ctx.fill();
  ctx.strokeStyle = '#7c331c';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // leaf + stem
  ctx.strokeStyle = '#6d4a26';
  ctx.beginPath();
  ctx.moveTo(x, y + bob - r + 1);
  ctx.quadraticCurveTo(x + 3, y + bob - r - 7, x + 7, y + bob - r - 8);
  ctx.stroke();
  ctx.fillStyle = '#5f8f4e';
  ctx.beginPath();
  ctx.ellipse(x + 8, y + bob - r - 6, 7, 3.4, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '11px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(124, 51, 28, 0.85)';
  ctx.fillText('FOOD', x - 14, y + bob - r - 16);
}

function drawTrail(ctx: CanvasRenderingContext2D, c: Creature): void {
  if (c.trail.length < 2) return;
  ctx.beginPath();
  c.trail.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.strokeStyle = c.alive ? 'rgba(90, 70, 40, 0.28)' : 'rgba(120, 115, 105, 0.25)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([3, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawCreature(
  ctx: CanvasRenderingContext2D,
  engine: EngineState,
  c: Creature,
  opts: { selectedId: string | null; breederAId: string | null; breederBId: string | null },
): void {
  const dead = !c.alive;
  const ink = dead ? '#8b867c' : '#3a3128';
  const body = dead ? '#b9b3a6' : c.color;
  const core = c.particles[c.coreIdx];

  // soft shadow on the ground beneath the core
  const gy = groundHeightAt(engine.env, core.x);
  ctx.beginPath();
  ctx.ellipse(core.x, gy + 5, 30, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(70, 55, 30, 0.18)';
  ctx.fill();

  const selected = c.id === opts.selectedId;
  const breeder = c.id === opts.breederAId ? 'A' : c.id === opts.breederBId ? 'B' : null;

  const line = (a: number, b: number, width: number, color: string) => {
    const pa = c.particles[a];
    const pb = c.particles[b];
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
  };

  // bones (legs first, spine over them)
  for (const b of c.bones) {
    if (b.kind === 'brace') line(b.a, b.b, 2, dead ? '#a8a294' : 'rgba(58,49,40,0.35)');
  }
  for (const b of c.bones) {
    if (b.kind === 'bone') line(b.a, b.b, 4.5, body);
  }
  // muscles: amber & thicker while contracting
  for (const m of c.muscles) {
    const active = Math.max(0, m.contraction);
    const col = dead
      ? 'rgba(150,145,135,0.8)'
      : active > 0.1
        ? `rgba(217, 140, 40, ${0.45 + active * 0.55})`
        : 'rgba(160, 120, 70, 0.55)';
    line(m.a, m.b, 2 + active * 3.2, col);
  }
  // spine over everything
  for (let i = 0; i < c.spineIdx.length - 1; i++) {
    line(c.spineIdx[i], c.spineIdx[i + 1], 6.5, body);
  }

  // joints
  c.particles.forEach((p, i) => {
    const isCore = i === c.coreIdx;
    const isFoot = c.footIdx.includes(i);
    ctx.beginPath();
    ctx.arc(p.x, p.y, isCore ? 6 : isFoot ? 3.4 : 4.2, 0, Math.PI * 2);
    ctx.fillStyle = isCore ? '#f8f2e2' : body;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = isCore ? 2.2 : 1.3;
    ctx.stroke();
  });

  // eye on the front spine node (faces +x)
  const head = c.particles[c.spineIdx[c.spineIdx.length - 1]];
  ctx.beginPath();
  ctx.arc(head.x + 3, head.y - 2, 1.8, 0, Math.PI * 2);
  ctx.fillStyle = ink;
  ctx.fill();

  if (selected) {
    ctx.beginPath();
    ctx.arc(core.x, core.y, 17, 0, Math.PI * 2);
    ctx.strokeStyle = '#c75b39';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // name / breeder badge
  ctx.font = '600 11px Inter, sans-serif';
  const label = breeder ? `${breeder} · ${c.name}` : c.name;
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = breeder ? '#c75b39' : 'rgba(58, 49, 40, 0.85)';
  if (breeder) {
    ctx.beginPath();
    ctx.roundRect(core.x - tw / 2 - 6, core.y - 36, tw + 12, 17, 8);
    ctx.fillStyle = '#c75b39';
    ctx.fill();
    ctx.fillStyle = '#fdf6e9';
  }
  ctx.fillText(label, core.x - tw / 2, core.y - 24);
  if (dead) {
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(120, 115, 105, 0.9)';
    const t = 'inactive';
    ctx.fillText(t, core.x - ctx.measureText(t).width / 2, core.y - 12);
  }
}
