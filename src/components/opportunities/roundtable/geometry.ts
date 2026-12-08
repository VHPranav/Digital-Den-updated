// Geometry for the Opportunities roundtable hero: every surface is sampled into evenly spaced dots with
// a normal (used for light shading and to hide dots on the far side of a body). World units: tabletop at
// y = 0 with radius 1, floor at y = FLOOR_Y. "Chair space": u = sideways, y = up, v = outward from the table.

export const CHAIRS = 10;
export const CHAIR_R = 1.32;
export const FLOOR_Y = -.78;
export const SEAT_Y = -.3;
const FRONT = -.245; // standing position on the table side of the cushion
const WALKWAY = .61; // outer path beyond the chair backs
const SEAT_TRANSITION_MS = 1400;
const GAP_STEP_MS = 850;
const CROSS_GAP_MS = 1850;
const WALK_MS_PER_CHAIR = 1250;
const STEP_LENGTH = .27;
const radiansPerChair = Math.PI * 2 / CHAIRS;
const smooth = (t: number) => {
  const p = Math.max(0, Math.min(1, t));
  return p * p * (3 - 2 * p);
};

const themes: Record<string, string[]> = {
  'Hospitality Tech': ['OPERATIONS', 'EFFICIENCY', 'SERVICE|INNOVATION', 'GROWTH'],
  FinTech: ['PAYMENTS', 'FINANCIAL|DATA', 'PILOTS', 'NEW|MODELS', 'COLLABORATION'],
  HealthTech: ['CARE|DELIVERY', 'DIGITAL|HEALTH', 'MEDTECH', 'EMERGING|NEEDS', 'SOLUTIONS'],
};

export function tabletopWords(sector: string) {
  return ['MATCHMAKING', ...(themes[sector] ?? themes['Hospitality Tech'])];
}

export type V3 = [number, number, number];
export const rand = (seed: number) => { const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** Dot attributes for static parts of the scene */
export type Cloud = {
  position: number[]; normal: number[]; color: number[]; alpha: number[]; size: number[];
  chair: number[]; cull: number[]; top: number[];
};
const emptyCloud = (): Cloud => ({ position: [], normal: [], color: [], alpha: [], size: [], chair: [], cull: [], top: [] });

type Style = { color: V3; alpha: number; size: number; chair?: number; cull?: boolean; top?: boolean };
function push(c: Cloud, p: V3, n: V3, s: Style) {
  c.position.push(...p); c.normal.push(...n); c.color.push(...s.color); c.alpha.push(s.alpha);
  c.size.push(s.size); c.chair.push(s.chair ?? -1); c.cull.push(s.cull ? 1 : 0); c.top.push(s.top ? 1 : 0);
}

const rgb = (r: number, g: number, b: number, k = 1): V3 => [r / 255 * k, g / 255 * k, b / 255 * k];
export const LAVENDER = rgb(216, 180, 254);
export const TEAL = rgb(100, 223, 208);

/** Box surface (centre, half sizes) in chair space, tilted back by `lean` per unit of height */
function box(c: Cloud, gap: number, centre: V3, half: V3, s: Style, toWorld: (u: number, y: number, v: number) => V3, rot: (n: V3) => V3, lean = 0) {
  const [cx, cy, cz] = centre, [hx, hy, hz] = half;
  const face = (axis: 0 | 1 | 2, sign: number) => {
    const a = (axis + 1) % 3, b = (axis + 2) % 3;
    const ha = half[a], hb = half[b];
    const na = Math.max(1, Math.round(ha * 2 / gap)), nb = Math.max(1, Math.round(hb * 2 / gap));
    for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) {
      const p: V3 = [cx, cy, cz];
      p[axis] += half[axis] * sign;
      p[a] += -ha + (i / na) * ha * 2;
      p[b] += -hb + (j / nb) * hb * 2;
      const n: V3 = [0, 0, 0]; n[axis] = sign;
      push(c, toWorld(p[0], p[1], p[2] + (p[1] - (cy - hy)) * lean), rot(n), s);
    }
  };
  if (hx > 0) { face(0, 1); face(0, -1); }
  if (hy > 0) { face(1, 1); face(1, -1); }
  if (hz > 0) { face(2, 1); face(2, -1); }
  void hz;
}

/** Vertical cylinder surface */
function column(c: Cloud, gap: number, base: V3, r: number, h: number, s: Style, toWorld: (u: number, y: number, v: number) => V3, rot: (n: V3) => V3) {
  const around = Math.max(6, Math.round(Math.PI * 2 * r / gap)), rows = Math.max(2, Math.round(h / gap));
  for (let j = 0; j <= rows; j++) for (let i = 0; i < around; i++) {
    const a = ((i + (j % 2) * .5) / around) * Math.PI * 2;
    push(c, toWorld(base[0] + Math.cos(a) * r, base[1] + (j / rows) * h, base[2] + Math.sin(a) * r), rot([Math.cos(a), 0, Math.sin(a)]), s);
  }
}

export function buildStatic(gap: number): Cloud {
  const c = emptyCloud();
  const id = (u: number, y: number, v: number): V3 => [u, y, v];
  const same = (n: V3) => n;

  // Floor: a soft dotted disc that fades out around the table
  const fg = gap * 5.5;
  for (let x = -3; x <= 3; x += fg) for (let z = -3; z <= 3; z += fg) {
    const r = Math.hypot(x, z);
    if (r > 3) continue;
    push(c, [x, FLOOR_Y, z], [0, 1, 0], { color: rgb(170, 160, 200), alpha: .55 * (1 - r / 3) ** 1.2, size: gap * .75 });
  }

  // Tabletop: hex-staggered grid (no moiré in perspective); these dots carry the words
  const tg = gap * .95;
  for (let row = 0, z = -1; z <= 1; z += tg * .866, row++) for (let x = -1 + (row % 2) * tg / 2; x <= 1; x += tg) {
    if (Math.hypot(x, z) > .965) continue;
    push(c, [x, 0, z], [0, 1, 0], { color: rgb(120, 112, 140), alpha: .55, size: gap * .55, top: true });
  }
  // Rim, edge band, pedestal and base
  const ringN = Math.round(Math.PI * 2 / (gap * .7));
  for (let i = 0; i < ringN; i++) {
    const a = i / ringN * Math.PI * 2;
    push(c, [Math.cos(a) * .985, .004, Math.sin(a) * .985], [0, 1, 0], { color: rgb(220, 210, 240), alpha: .9, size: gap * .7 });
  }
  column(c, gap, [0, -.07, 0], 1, .07, { color: rgb(150, 140, 175), alpha: .7, size: gap * .55, cull: true }, id, same);
  column(c, gap * 1.2, [0, FLOOR_Y, 0], .11, -FLOOR_Y - .07, { color: rgb(130, 122, 155), alpha: .7, size: gap * .55, cull: true }, id, same);
  for (let r = .14; r <= .46; r += gap * 1.1) {
    const n = Math.round(Math.PI * 2 * r / (gap * 1.1));
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; push(c, [Math.cos(a) * r, FLOOR_Y + .012, Math.sin(a) * r], [0, 1, 0], { color: rgb(130, 122, 155), alpha: .6, size: gap * .55 }); }
  }

  // Chairs: cushioned seat, slightly reclined backrest and four round legs. Purple = challenges, teal = innovators.
  for (let k = 0; k < CHAIRS; k++) {
    const a = (k / CHAIRS) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const toWorld = (u: number, y: number, v: number): V3 => [ca * (CHAIR_R + v) - sa * u, y, sa * (CHAIR_R + v) + ca * u];
    const rot = (n: V3): V3 => [ca * n[2] - sa * n[0], n[1], sa * n[2] + ca * n[0]];
    const colour = (k % 2 === 0 ? LAVENDER : TEAL).map((v) => v * 1.18) as V3;
    const st: Style = { color: colour, alpha: .95, size: gap * .68, chair: k, cull: true };
    const soft: Style = { ...st, alpha: .62, size: gap * .58 };
    const cg = gap * 1.05;
    // seat: cushion with a defined top and edge
    box(c, cg, [0, SEAT_Y - .025, 0], [.195, .028, .185], soft, toWorld, rot);
    const edgeN = Math.round(.39 / (gap * .8));
    for (let i = 0; i <= edgeN; i++) {
      const q = -.195 + (i / edgeN) * .39;
      for (const [u, v] of [[q, -.185], [q, .185], [-.195, q * .95], [.195, q * .95]]) push(c, toWorld(u, SEAT_Y + .003, v), rot([0, 1, 0]), st);
    }
    // backrest: two reclined posts, a curved top rail and a light mesh panel between them
    const lean = (h: number) => .2 + h * .13;
    const postN = Math.round(.6 / (gap * .8));
    for (const u of [-.18, .18]) for (let i = 0; i <= postN; i++) {
      const h = (i / postN) * .6;
      for (let r = 0; r < 9; r++) { const a = r / 9 * Math.PI * 2; push(c, toWorld(u + Math.cos(a) * .019, SEAT_Y + h, lean(h) + Math.sin(a) * .019), rot([Math.cos(a), 0, Math.sin(a)]), st); }
    }
    const railN = Math.round(.4 / (gap * .7));
    for (let i = 0; i <= railN; i++) {
      const u = -.2 + (i / railN) * .4, bow = .02 * (1 - (u / .2) ** 2);
      for (let r = 0; r < 3; r++) for (const dy of [0, -.03, -.06]) push(c, toWorld(u, SEAT_Y + .6 + dy - r * .004, lean(.6) + bow + .012), rot([0, 0, 1]), dy === 0 ? st : { ...st, alpha: .6 });
    }
    for (let h = .08; h < .52; h += cg) for (let u = -.16; u <= .16; u += cg) push(c, toWorld(u, SEAT_Y + h, lean(h) + .012 * (1 - (u / .2) ** 2)), rot([0, 0, -1]), soft);
    for (const [u, v] of [[-.165, -.155], [.165, -.155], [-.165, .17], [.165, .17]]) {
      column(c, gap, [u, FLOOR_Y, v], .018, SEAT_Y - .055 - FLOOR_Y, { ...st, alpha: .8 }, toWorld, rot);
    }
  }
  return c;
}

// ─── People ───
export type Joint = 'head' | 'neck' | 'chest' | 'pelvis' | 'shL' | 'shR' | 'elL' | 'elR' | 'haL' | 'haR' | 'fiL' | 'fiR'
  | 'hiL' | 'hiR' | 'knL' | 'knR' | 'anL' | 'anR' | 'toL' | 'toR';
export type Pose = Record<Joint, V3>;
const S = SEAT_Y, F = FLOOR_Y;
const upperBodyLean: Partial<Record<Joint, number>> = {
  head: 1, neck: .9, chest: .7, shL: .85, shR: .85, elL: .45, elR: .45,
};
// Seated upright: back to the backrest, thighs on the seat, shins to the floor, forearms on the table
export const seated: Pose = {
  head: [0, S + .76, .06], neck: [0, S + .63, .06], chest: [0, S + .45, .055], pelvis: [0, S + .103, .085],
  shL: [-.13, S + .58, .06], shR: [.13, S + .58, .06], elL: [-.17, S + .31, -.03], elR: [.17, S + .31, -.03],
  haL: [-.11, .03, -.29], haR: [.11, .03, -.29], fiL: [-.09, .02, -.37], fiR: [.09, .02, -.37],
  hiL: [-.075, S + .1, .08], hiR: [.075, S + .1, .08], knL: [-.085, S + .12, -.27], knR: [.085, S + .12, -.27],
  anL: [-.085, F + .05, FRONT], anR: [.085, F + .05, FRONT], toL: [-.085, F + .028, FRONT - .11], toR: [.085, F + .028, FRONT - .11],
};
export const standing: Pose = {
  head: [0, F + 1.52, FRONT], neck: [0, F + 1.39, FRONT], chest: [0, F + 1.21, FRONT], pelvis: [0, F + .83, FRONT],
  shL: [-.14, F + 1.34, FRONT], shR: [.14, F + 1.34, FRONT], elL: [-.165, F + 1.07, FRONT + .01], elR: [.165, F + 1.07, FRONT + .01],
  haL: [-.16, F + .82, FRONT + .02], haR: [.16, F + .82, FRONT + .02], fiL: [-.16, F + .73, FRONT + .02], fiR: [.16, F + .73, FRONT + .02],
  hiL: [-.075, F + .82, FRONT], hiR: [.075, F + .82, FRONT], knL: [-.08, F + .44, FRONT - .01], knR: [.08, F + .44, FRONT - .01],
  anL: [-.08, F + .05, FRONT], anR: [.08, F + .05, FRONT], toL: [-.08, F + .028, FRONT - .11], toR: [.08, F + .028, FRONT - .11],
};
/** [from, to, radius at start, radius at end, side-to-side stretch] */
export const segments: [Joint, Joint, number, number, number][] = [
  ['pelvis', 'chest', .1, .108, 1.32], ['chest', 'neck', .108, .05, 1.5], ['shL', 'shR', .052, .052, 1], ['hiL', 'hiR', .075, .075, 1],
  ['neck', 'head', .04, .04, 1],
  ['shL', 'elL', .043, .036, 1], ['shR', 'elR', .043, .036, 1], ['elL', 'haL', .035, .026, 1], ['elR', 'haR', .035, .026, 1],
  ['haL', 'fiL', .03, .022, 1.3], ['haR', 'fiR', .03, .022, 1.3],
  ['hiL', 'knL', .066, .047, 1], ['hiR', 'knR', .066, .047, 1], ['knL', 'anL', .045, .03, 1], ['knR', 'anR', .045, .03, 1],
  ['anL', 'toL', .034, .026, 1.25], ['anR', 'toR', .034, .026, 1.25],
];
/** Segment index → swing pivot and direction while walking (arms and legs in opposition) */
export const swingOf: Record<number, { pivot: Joint; sign: number; amp: number }> = {
  5: { pivot: 'shL', sign: 1, amp: .32 }, 7: { pivot: 'shL', sign: 1, amp: .32 }, 9: { pivot: 'shL', sign: 1, amp: .32 },
  6: { pivot: 'shR', sign: -1, amp: .32 }, 8: { pivot: 'shR', sign: -1, amp: .32 }, 10: { pivot: 'shR', sign: -1, amp: .32 },
  11: { pivot: 'hiL', sign: -1, amp: .26 }, 13: { pivot: 'hiL', sign: -1, amp: .26 }, 15: { pivot: 'hiL', sign: -1, amp: .26 },
  12: { pivot: 'hiR', sign: 1, amp: .26 }, 14: { pivot: 'hiR', sign: 1, amp: .26 }, 16: { pivot: 'hiR', sign: 1, amp: .26 },
};
export const HEAD_R = .086;

/** A person template: for each dot, the segment it belongs to and where on that segment it sits */
export type Template = { seg: Int8Array; t: Float32Array; th: Float32Array; r: Float32Array; wide: Float32Array; hx: Float32Array; hy: Float32Array; hz: Float32Array; n: number };
export function buildPerson(gap: number): Template {
  const seg: number[] = [], t: number[] = [], th: number[] = [], r: number[] = [], wide: number[] = [], hx: number[] = [], hy: number[] = [], hz: number[] = [];
  segments.forEach(([a, b, r0, r1, w], si) => {
    const A = standing[a], B = standing[b];
    const len = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
    const rings = Math.max(2, Math.round(len / gap));
    for (let i = 0; i <= rings; i++) {
      const tt = i / rings, rr = r0 + (r1 - r0) * tt;
      const around = Math.max(6, Math.round(Math.PI * rr * (1 + w) / gap));
      for (let k = 0; k < around; k++) { seg.push(si); t.push(tt); th.push(((k + (i % 2) * .5) / around) * Math.PI * 2); r.push(rr); wide.push(w); hx.push(0); hy.push(0); hz.push(0); }
    }
  });
  // Head: Fibonacci sphere, slightly taller than wide
  const count = Math.round(4 * Math.PI * HEAD_R * HEAD_R / (gap * gap * .866));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i + .5) / count * 2, rr = Math.sqrt(1 - y * y), a = i * 2.399963;
    seg.push(-1); t.push(0); th.push(0); r.push(0); wide.push(0); hx.push(Math.cos(a) * rr); hy.push(y); hz.push(Math.sin(a) * rr);
  }
  return { seg: Int8Array.from(seg), t: Float32Array.from(t), th: Float32Array.from(th), r: Float32Array.from(r), wide: Float32Array.from(wide), hx: Float32Array.from(hx), hy: Float32Array.from(hy), hz: Float32Array.from(hz), n: seg.length };
}

export type PersonState = { pose: number; at: number; depth: number; stride: number; lateral: boolean; facing: number };
export type PersonMove = { from: number; to: number; born: number };
export type Person = { id: number; chair: number; move?: PersonMove };

export function seatedPerson(at: number): PersonState {
  return { pose: 0, at, depth: FRONT, stride: 0, lateral: false, facing: 0 };
}

export function createPersonMove(from: number, target: number, born: number): PersonMove {
  const delta = target - from;
  const steps = delta > CHAIRS / 2 ? delta - CHAIRS : delta < -CHAIRS / 2 ? delta + CHAIRS : delta;
  return { from, to: from + steps, born };
}

/** Rise in front of the cushion, sidestep into the gap, then use the aisle behind the chairs. */
export function samplePersonMove(move: PersonMove, now: number): PersonState | null {
  const { from, to } = move;
  const steps = Math.abs(to - from);
  if (!steps) return null;
  const direction = Math.sign(to - from);
  let time = Math.max(0, now - move.born);
  if (time < SEAT_TRANSITION_MS) {
    return { ...seatedPerson(from), pose: smooth(time / SEAT_TRANSITION_MS) };
  }
  time -= SEAT_TRANSITION_MS;

  // Stay on the same side of each chair for departure and arrival. Reverse the radial path to sit.
  const departureGap = from + direction * .5;
  const arrivalGap = to - direction * .5;
  const waypoints = [
    { at: from, depth: FRONT, facing: 0, duration: 0 },
    { at: departureGap, depth: FRONT, facing: 0, duration: GAP_STEP_MS },
    { at: departureGap, depth: WALKWAY, facing: direction * Math.PI * .5, duration: CROSS_GAP_MS },
    { at: arrivalGap, depth: WALKWAY, facing: direction * Math.PI * .5, duration: (steps - 1) * WALK_MS_PER_CHAIR },
    { at: arrivalGap, depth: FRONT, facing: 0, duration: CROSS_GAP_MS },
    { at: to, depth: FRONT, facing: 0, duration: GAP_STEP_MS },
  ];
  for (let i = 1; i < waypoints.length; i++) {
    const a = waypoints[i - 1], b = waypoints[i];
    if (time >= b.duration) {
      time -= b.duration;
      continue;
    }
    const t = time / b.duration;
    const p = smooth(t);
    const distance = Math.hypot((b.at - a.at) * radiansPerChair * (CHAIR_R + a.depth), b.depth - a.depth);
    const stepCount = Math.max(1, Math.round(distance / STEP_LENGTH));
    const depth = a.depth + (b.depth - a.depth) * p;
    const lateral = i === 1 || i === waypoints.length - 1;
    const clearance = lateral ? .55 : .12 + .88 * smooth((depth - .26) / .28);
    const stride = Math.sin(p * stepCount * Math.PI) * Math.sin(t * Math.PI) ** .35 * clearance;
    return {
      pose: 1,
      at: a.at + (b.at - a.at) * p,
      depth,
      stride: (i === 2 ? -1 : lateral ? direction : 1) * stride,
      lateral,
      facing: a.facing + (b.facing - a.facing) * p,
    };
  }
  if (time >= SEAT_TRANSITION_MS) return null;
  return { ...seatedPerson(to), pose: 1 - smooth(time / SEAT_TRANSITION_MS) };
}

/** Write the articulated figure in chair space, then rotate it into the roundtable. */
export function posePerson(tpl: Template, st: PersonState, pos: Float32Array, nrm: Float32Array, offset: number) {
  const ang = (st.at / CHAIRS) * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
  const cf = Math.cos(st.facing), sf = Math.sin(st.facing);
  const bob = Math.abs(st.stride) * .012;
  const lean = st.pose * (1 - st.pose) * (1 - st.pose) * .65;
  const release = smooth(st.pose / .48);
  const handLift = Math.sin(release * Math.PI) * .085;
  // joints in chair space, then swing and turn, then world
  const local = {} as Record<Joint, V3>;
  (Object.keys(seated) as Joint[]).forEach((j) => {
    const A = seated[j], B = standing[j];
    const hand = j === 'haL' || j === 'haR' || j === 'fiL' || j === 'fiR';
    const weight = hand ? release : st.pose;
    const forward = upperBodyLean[j] ?? 0;
    local[j] = [
      A[0] + (B[0] - A[0]) * weight,
      A[1] + (B[1] - A[1]) * weight - lean * forward * .17 + (hand ? handLift : 0),
      A[2] + (B[2] - A[2]) * weight - lean * forward,
    ];
  });
  const swing = (p: V3, si: number): V3 => {
    const sw = swingOf[si];
    if (!sw || !st.stride) return p;
    const pv = local[sw.pivot], phi = st.stride * sw.sign * sw.amp, c = Math.cos(phi), s = Math.sin(phi);
    const dy = p[1] - pv[1];
    if (st.lateral) {
      const du = p[0] - pv[0];
      return [pv[0] + du * c + dy * s, pv[1] - du * s + dy * c, p[2]];
    }
    let y = p[1], v = p[2];
    // Bend the free leg at the knee in the aisle, while the other leg carries the weight.
    if (si >= 13) {
      const knee = sw.pivot === 'hiL' ? local.knL : local.knR;
      const flex = Math.max(0, -st.stride * sw.sign) * .22;
      const kneeY = y - knee[1], kneeV = v - knee[2];
      y = knee[1] + kneeY * Math.cos(flex) + kneeV * Math.sin(flex);
      v = knee[2] + kneeV * Math.cos(flex) - kneeY * Math.sin(flex);
    }
    const dv = v - pv[2], swingY = y - pv[1];
    return [p[0], pv[1] + dv * s + swingY * c, pv[2] + dv * c - swingY * s];
  };
  const world = (p: V3): V3 => {
    const radial = p[2] - FRONT;
    const u = p[0] * cf - radial * sf;
    const v = st.depth + p[0] * sf + radial * cf;
    const y = p[1] + bob;
    return [ca * (CHAIR_R + v) - sa * u, y, sa * (CHAIR_R + v) + ca * u];
  };
  const worldDir = (n: V3): V3 => {
    let u = n[0], v = n[2];
    if (st.facing) { const du = u; u = du * cf - v * sf; v = du * sf + v * cf; }
    return [ca * v - sa * u, n[1], sa * v + ca * u];
  };
  // per-segment frame in world space
  const frames = segments.map(([a, b], si) => {
    const A = world(swing(local[a], si)), B = world(swing(local[b], si));
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
    const len = Math.hypot(d[0], d[1], d[2]) || 1;
    d[0] /= len; d[1] /= len; d[2] /= len;
    // sideways axis follows the body's left-right direction
    const side = worldDir([1, 0, 0]);
    const dot = side[0] * d[0] + side[1] * d[1] + side[2] * d[2];
    let e1 = [side[0] - d[0] * dot, side[1] - d[1] * dot, side[2] - d[2] * dot];
    let l1 = Math.hypot(e1[0], e1[1], e1[2]);
    if (l1 < .25) { e1 = worldDir([0, 0, 1]); l1 = 1; }
    e1 = e1.map((x) => x / l1);
    const e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]];
    return { A, B, e1, e2 };
  });
  const head = world(local.head);
  for (let i = 0; i < tpl.n; i++) {
    const o = (offset + i) * 3, si = tpl.seg[i];
    if (si < 0) {
      pos[o] = head[0] + tpl.hx[i] * HEAD_R; pos[o + 1] = head[1] + tpl.hy[i] * HEAD_R * 1.12; pos[o + 2] = head[2] + tpl.hz[i] * HEAD_R;
      nrm[o] = tpl.hx[i]; nrm[o + 1] = tpl.hy[i]; nrm[o + 2] = tpl.hz[i];
      continue;
    }
    const f = frames[si], tt = tpl.t[i], c = Math.cos(tpl.th[i]), s = Math.sin(tpl.th[i]), rr = tpl.r[i], w = tpl.wide[i];
    for (let k = 0; k < 3; k++) {
      pos[o + k] = f.A[k] + (f.B[k] - f.A[k]) * tt + f.e1[k] * c * rr * w + f.e2[k] * s * rr;
      nrm[o + k] = f.e1[k] * c / w + f.e2[k] * s;
    }
    const nl = Math.hypot(nrm[o], nrm[o + 1], nrm[o + 2]) || 1;
    nrm[o] /= nl; nrm[o + 1] /= nl; nrm[o + 2] /= nl;
  }
}

/** Word mask (square, covering the tabletop) — read in camera-facing space so words always read correctly */
export const MASK = 256;
export function sampleWord(word: string, font: string) {
  const c = document.createElement('canvas');
  c.width = MASK; c.height = MASK;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  const lines = word.split('|');
  let size = MASK * (lines.length > 1 ? .17 : .2);
  x.font = `700 ${size}px ${font}`;
  const widest = Math.max(...lines.map((l) => x.measureText(l).width));
  if (widest > MASK * .64) size *= MASK * .64 / widest;
  x.font = `700 ${size}px ${font}`;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  lines.forEach((l, i) => x.fillText(l, MASK / 2, MASK / 2 + (i - (lines.length - 1) / 2) * size * 1.08));
  const d = x.getImageData(0, 0, MASK, MASK).data;
  const out = new Float32Array(MASK * MASK);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] / 255;
  return out;
}
