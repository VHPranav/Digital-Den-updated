'use client';

import { useEffect, useRef } from 'react';
import {
  CHAIRS, CHAIR_R, FLOOR_Y, SEAT_Y, buildPerson, createPersonMove, posePerson,
  samplePersonMove, seatedPerson, type Person,
} from './roundtable/geometry';

// Opportunities hero artwork: a 3D roundtable with chairs, sculpted entirely from dots (the Services
// dot-board language, in perspective). The camera orbits slowly. Purple chairs are market challenges,
// turquoise chairs are innovators. Four dot figures sit at ten chairs; every few seconds one
// stands, walks around the table and takes the empty seat next to the person they're matched with. The featured sector's themes are written in dots on the tabletop and
// shimmer from one to the next. The scene fades in on load; mouse turns the camera, click
// sends a ripple, scroll raises the camera towards a top-down view.

const PURPLE: Rgb = [216, 180, 254];
const TEAL: Rgb = [100, 223, 208];
const WHITE: Rgb = [235, 232, 245];
type Rgb = [number, number, number];

const WORD_MS = 2600;
const MATCH_MS = 6000;

const themes: Record<string, string[]> = {
  'Hospitality Tech': ['GUEST|EXPERIENCE', 'OPERATIONS', 'EFFICIENCY', 'SERVICE|INNOVATION', 'GROWTH'],
  FinTech: ['PAYMENTS', 'FINANCIAL|DATA', 'PILOTS', 'NEW|MODELS', 'COLLABORATION'],
  HealthTech: ['CARE|DELIVERY', 'DIGITAL|HEALTH', 'MEDTECH', 'EMERGING|NEEDS', 'SOLUTIONS'],
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (t: number) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const rand = (seed: number) => { const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// Kinds: 0 floor, 1 tabletop, 2 table base, 3 chair
type Cloud = { x: Float32Array; y: Float32Array; z: Float32Array; kind: Uint8Array; chair: Int8Array; n: number };

function buildCloud(mobile: boolean): Cloud {
  const xs: number[] = [], ys: number[] = [], zs: number[] = [], kinds: number[] = [], chairs: number[] = [];
  const add = (x: number, y: number, z: number, k: number, c = -1) => { xs.push(x); ys.push(y); zs.push(z); kinds.push(k); chairs.push(c); };

  // Floor: sparse grid fading out around the table
  const fs = mobile ? .16 : .13;
  for (let x = -2.4; x <= 2.4; x += fs) for (let z = -2.4; z <= 2.4; z += fs) if (Math.hypot(x, z) < 2.4) add(x, FLOOR_Y, z, 0);

  // Tabletop: fine square grid inside the disc (this is where the words are drawn) + a rim
  const ts = mobile ? .03 : .022;
  for (let x = -1; x <= 1; x += ts) for (let z = -1; z <= 1; z += ts) if (Math.hypot(x, z) < .96) add(x, 0, z, 1);
  for (let a = 0; a < Math.PI * 2; a += ts) { add(Math.cos(a), 0, Math.sin(a), 1); add(Math.cos(a), -.05, Math.sin(a), 2); }

  // Pedestal and base
  for (let y = FLOOR_Y; y < -.05; y += .05) for (let a = 0; a < Math.PI * 2; a += .45) add(Math.cos(a) * .12, y, Math.sin(a) * .12, 2);
  for (let r = .1; r <= .42; r += .08) for (let a = 0; a < Math.PI * 2; a += .12 / r * .5) add(Math.cos(a) * r, FLOOR_Y, Math.sin(a) * r, 2);

  // Chairs: seat, backrest and four legs in chair space (u = sideways, v = outward from table)
  const cs = mobile ? .045 : .036;
  for (let c = 0; c < CHAIRS; c++) {
    const a = (c / CHAIRS) * Math.PI * 2;
    const ox = Math.cos(a) * CHAIR_R, oz = Math.sin(a) * CHAIR_R;
    const tx = -Math.sin(a), tz = Math.cos(a), rx = Math.cos(a), rz = Math.sin(a);
    const put = (u: number, y: number, v: number) => add(ox + tx * u + rx * v, y, oz + tz * u + rz * v, 3, c);
    for (let u = -.19; u <= .19; u += cs) for (let v = -.18; v <= .18; v += cs) put(u, SEAT_Y, v);
    for (let u = -.19; u <= .19; u += cs) for (let h = 0; h <= .5; h += cs) put(u, SEAT_Y + h, .19 + h * .12);
    for (const [u, v] of [[-.17, -.16], [.17, -.16], [-.17, .17], [.17, .17]]) for (let y = FLOOR_Y; y < SEAT_Y; y += cs * 1.2) put(u, y, v);
  }

  const n = xs.length;
  return { x: Float32Array.from(xs), y: Float32Array.from(ys), z: Float32Array.from(zs), kind: Uint8Array.from(kinds), chair: Int8Array.from(chairs), n };
}

/** Word mask on a square grid covering the tabletop in camera-facing space ([-1, 1] both ways) */
const MASK = 140;
function sampleWord(word: string, font: string) {
  const c = document.createElement('canvas');
  c.width = MASK; c.height = MASK;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  const lines = word.split('|');
  let size = MASK * (lines.length > 1 ? .2 : .24);
  x.font = `700 ${size}px ${font}`;
  const widest = Math.max(...lines.map((l) => x.measureText(l).width));
  if (widest > MASK * .66) size *= MASK * .66 / widest;
  x.font = `700 ${size}px ${font}`;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  lines.forEach((l, i) => x.fillText(l, MASK / 2, MASK / 2 + (i - (lines.length - 1) / 2) * size * 1.05));
  const d = x.getImageData(0, 0, MASK, MASK).data;
  const out = new Float32Array(MASK * MASK);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] / 255;
  return out;
}


export default function DotRoundtable({ sector, className = '' }: { sector: string; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const words = themes[sector] ?? themes['Hospitality Tech'];

    let w = 0, h = 0, ratio = 1, mobile = false;
    let cloud: Cloud | null = null;
    let masks: Float32Array[] = [];
    let delay = new Float32Array(0);
    let start = performance.now();

    const build = () => {
      ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth; h = canvas.clientHeight;
      if (!w || !h) return;
      canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
      const nextMobile = w < 760;
      if (!cloud || nextMobile !== mobile) {
        mobile = nextMobile;
        cloud = buildCloud(mobile);
        figure = buildPerson(mobile ? .034 : .026);
        positions = new Float32Array(figure.n * 3);
        normals = new Float32Array(positions.length);
        seatedPositions = Array.from({ length: CHAIRS }, (_, chair) => {
          const points = new Float32Array(positions.length);
          posePerson(figure, seatedPerson(chair), points, normals, 0);
          return points;
        });
        delay = new Float32Array(cloud.n).map((_, i) => rand(i + 11));
        start = performance.now();
      }
      if (!masks.length) {
        const font = getComputedStyle(canvas).fontFamily || 'sans-serif';
        masks = words.map((word) => sampleWord(word, font));
      }
    };

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const move = (e: PointerEvent) => { pointer.tx = e.clientX / window.innerWidth - .5; pointer.ty = e.clientY / window.innerHeight - .5; };
    const ripple = { at: -1e9, x: 0, y: 0 };
    const click = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      if (e.clientY < box.top || e.clientY > box.bottom) return;
      Object.assign(ripple, { at: performance.now(), x: e.clientX - box.left, y: e.clientY - box.top });
    };

    // Matches: a challenger (even chair, purple) and an innovator (odd chair, turquoise)
    const matches: { a: number; b: number; born: number }[] = [];
    const heat = new Float32Array(CHAIRS);
    let lastMatch = -1e9, count = 0;
    // Not every seat is taken: four people at ten chairs
    const people: Person[] = [0, 3, 5, 8].map((chair, id) => ({ id, chair }));
    const seatOf = new Int8Array(CHAIRS).fill(-1);
    people.forEach((p) => { seatOf[p.chair] = p.id; });
    let figure = buildPerson(.026);
    let positions = new Float32Array(figure.n * 3);
    let normals = new Float32Array(positions.length);
    let seatedPositions: Float32Array[] = [];

    // Dots are batched by colour and quantised opacity: a handful of fills per frame instead of thousands
    const LEVELS = 20, PALETTE = [WHITE, PURPLE, TEAL];
    const buckets: number[][] = Array.from({ length: PALETTE.length * LEVELS }, () => []);
    const plot = (c: number, alpha: number, px: number, py: number, r: number) => {
      const level = Math.round(Math.min(1, alpha) * (LEVELS - 1));
      if (level <= 0) return;
      buckets[c * LEVELS + level].push(px, py, r);
    };
    const flush = () => {
      buckets.forEach((b, i) => {
        if (!b.length) return;
        const c = PALETTE[Math.floor(i / LEVELS)], a = (i % LEVELS) / (LEVELS - 1);
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
        ctx.beginPath();
        for (let k = 0; k < b.length; k += 3) { ctx.moveTo(b[k] + b[k + 2], b[k + 1]); ctx.arc(b[k], b[k + 1], b[k + 2], 0, Math.PI * 2); }
        ctx.fill();
      });
    };

    const draw = (now: number) => {
      if (!cloud) return;
      const t = Math.max(0, now - start);
      pointer.x += (pointer.tx - pointer.x) * .05;
      pointer.y += (pointer.ty - pointer.y) * .05;
      const box = canvas.getBoundingClientRect();
      const lift = clamp(-box.top / Math.max(1, box.height));

      // Camera
      const yaw = (still ? .5 : t * .00006) + pointer.x * .5;
      const pitch = .62 + pointer.y * .12 + lift * .75;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const dist = 4.6;
      const focal = Math.min(w * (mobile ? 1.1 : .92), h * 1.5);
      const ox = w * (mobile ? .5 : .58), oy = h * (mobile ? .34 : .45) - lift * h * .12;
      const project = (x: number, y: number, z: number) => {
        const xr = x * cy - z * sy, zr = x * sy + z * cy;          // yaw
        const yr = y * cp + zr * sp, zz = -y * sp + zr * cp + dist; // pitch, then push away
        return { sx: ox + (xr / zz) * focal, sy: oy - (yr / zz) * focal, depth: zz, xr, zr };
      };

      // Words on the table: shimmer from one mask to the next, dot by dot
      const cycle = still ? 0 : t / WORD_MS;
      const k = Math.floor(cycle) % masks.length, local = cycle % 1;
      const change = still ? 0 : clamp((local - .7) / .3);
      const from = masks[k], to = masks[(k + 1) % masks.length];

      // Matchmaking: someone gets up and takes the empty seat next to the person they're matched with
      if (!still && t - lastMatch > MATCH_MS && t > 2500 && !people.some((q) => q.move)) {
        lastMatch = t;
        const idle = people.filter((p) => !p.move);
        const empty = Array.from({ length: CHAIRS }, (_, c) => c).filter((c) => seatOf[c] < 0);
        for (let tries = 0; tries < empty.length && idle.length > 1; tries++) {
          const target = empty[(count + tries) % empty.length];
          const partnerId = [seatOf[(target + 1) % CHAIRS], seatOf[(target + CHAIRS - 1) % CHAIRS]].find((h) => h >= 0 && !people[h].move);
          if (partnerId === undefined) continue;
          const candidates = idle.filter((p) => p.id !== partnerId && Math.abs(p.chair - target) > 1);
          if (!candidates.length) continue;
          const mover = candidates[(count * 7) % candidates.length];
          const partner = people[partnerId];
          mover.move = createPersonMove(mover.chair, target, t);
          seatOf[mover.chair] = -1; seatOf[target] = mover.id; mover.chair = target;
          matches.push({ a: mover.move.from, b: partner.chair, born: t });
          if (matches.length > 4) matches.shift();
          break;
        }
        count++;
      }
      for (let c = 0; c < CHAIRS; c++) heat[c] *= .985;
      for (const m of matches) if (t - m.born < 4000) { heat[m.a] = Math.max(heat[m.a], 1); heat[m.b] = Math.max(heat[m.b], 1); }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const b of buckets) b.length = 0;

      const since = now - ripple.at, front = since * .7, rsize = 20 * Math.exp(-since / 600);
      const { x, y, z, kind, chair, n } = cloud;
      const dot = mobile ? 1.05 : 1.25;

      for (let i = 0; i < n; i++) {
        const p = project(x[i], y[i], z[i]);
        let sx = p.sx, syy = p.sy;
        const near = clamp((6.4 - p.depth) / 3.2);       // 0 = far, 1 = close
        const kd = kind[i];
        let colour = WHITE, alpha = .2 + near * .35, size = dot * (4.6 / p.depth);

        if (kd === 0) { alpha *= .35 * clamp(1 - Math.hypot(x[i], z[i]) / 2.4); }
        else if (kd === 1) {
          // mask lookup in camera-facing space so the words always read the right way round
          const mx = Math.floor((p.xr + 1) / 2 * MASK), mz = Math.floor((1 - (p.zr + 1) / 2) * MASK);
          const mi = Math.min(MASK - 1, Math.max(0, mz)) * MASK + Math.min(MASK - 1, Math.max(0, mx));
          const m = clamp((change - delay[i] * .4) / .6);
          const v = from[mi] + (to[mi] - from[mi]) * ease(m);
          if (v > .2) { colour = rand(i + 3) < .14 ? TEAL : PURPLE; alpha = .35 + v * .48; size *= 1 + v * .45; }
          else alpha = .1 + near * .12;
        } else if (kd === 2) { alpha *= .7; }
        else {
          const c = chair[i];
          colour = c % 2 === 0 ? PURPLE : TEAL;
          alpha = (.32 + near * .4) + heat[c] * .22;
          size *= 1 + heat[c] * .22;
        }

        if (rsize > .3) {
          const dx = sx - ripple.x, dy = syy - ripple.y, r = Math.hypot(dx, dy) || 1;
          const wave = Math.exp(-((r - front) ** 2) / 4900) * Math.sin((r - front) / 22);
          sx += dx / r * wave * rsize; syy += dy / r * wave * rsize;
        }
        if (alpha < .02) continue;
        plot(colour === PURPLE ? 1 : colour === TEAL ? 2 : 0, alpha, sx, syy, Math.max(.5, size));
      }

      // People
      for (const person of people) {
        const state = person.move && samplePersonMove(person.move, t);
        if (person.move && !state) {
          person.move = undefined;
          heat[person.chair] = 1;
        }
        if (state) posePerson(figure, state, positions, normals, 0);
        const points = state ? positions : seatedPositions[person.chair];
        for (let k = 0; k < points.length; k += 3) {
          const p = project(points[k], points[k + 1], points[k + 2]);
          const near = clamp((6.4 - p.depth) / 3.2);
          const alpha = .28 + near * .3 + (state ? .14 : 0);
          plot(0, alpha, p.sx, p.sy, Math.max(.5, dot * .9 * (4.6 / p.depth)));
        }
      }
      ctx.globalAlpha = still ? 1 : ease(clamp(t / 900));
      flush();
    };

    let frame = 0, visible = false;
    const loop = (now: number) => { draw(now); if (visible) frame = requestAnimationFrame(loop); };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && !still;
      cancelAnimationFrame(frame);
      if (visible) frame = requestAnimationFrame(loop); else draw(performance.now());
    });
    const ro = new ResizeObserver(() => { build(); draw(performance.now()); });
    document.fonts.ready.then(() => { build(); io.observe(canvas); ro.observe(canvas); });
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerdown', click);
    return () => {
      io.disconnect(); ro.disconnect(); cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', click);
    };
  }, [sector]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
