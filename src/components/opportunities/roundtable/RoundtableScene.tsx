'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import {
  CHAIRS, CHAIR_R, MASK, SEAT_Y, buildPerson, buildStatic, createPersonMove, posePerson, rand,
  samplePersonMove, sampleWord, seatedPerson, type Cloud, type Person,
} from './geometry';

// Opportunities hero, WebGL: a roundtable, ten chairs and four people sculpted from ~100k lit dots.
// Purple chairs are challenges, turquoise chairs innovators. Every few seconds one person stands, turns,
// walks around the table and takes the empty seat beside the person they are matched with.
// The featured sector's themes shimmer across the tabletop, always facing the camera.

const themes: Record<string, string[]> = {
  'Hospitality Tech': ['GUEST|EXPERIENCE', 'OPERATIONS', 'EFFICIENCY', 'SERVICE|INNOVATION', 'GROWTH'],
  FinTech: ['PAYMENTS', 'FINANCIAL|DATA', 'PILOTS', 'NEW|MODELS', 'COLLABORATION'],
  HealthTech: ['CARE|DELIVERY', 'DIGITAL|HEALTH', 'MEDTECH', 'EMERGING|NEEDS', 'SOLUTIONS'],
};
const WORD_MS = 3200, MATCH_MS = 6500;
const SEATED_AT = [0, 3, 5, 8];
const PEOPLE_COLOUR: [number, number, number] = [.8, .78, .88];

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (t: number) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const vertex = /* glsl */ `
  attribute vec3 aColor;
  attribute float aAlpha, aSize, aChair, aCull, aLit, aPhase;
  uniform float uPixel, uFade, uHeat[${CHAIRS}], uFogNear, uFogFar, uTime;
  uniform vec3 uLight, uLitA, uLitB;
  varying vec3 vColor;
  varying float vAlpha, vCull;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.);
    vec3 n = normalize(mat3(modelMatrix) * normal);
    vec3 toCam = normalize(cameraPosition - world.xyz);
    float facing = dot(n, toCam);
    vCull = (aCull > .5 && facing < -.04) ? 1. : 0.;
    // soft key light + rim so surfaces read as 3D forms
    float light = .42 + .58 * max(0., dot(n, uLight)) + .22 * pow(1. - abs(facing), 2.);
    float heat = aChair >= 0. ? uHeat[int(aChair)] : 0.;
    float lit = clamp(aLit, 0., 1.);
    vec3 litColor = fract(aPhase * 91.7) < .14 ? uLitB : uLitA;
    vec3 col = mix(aColor * light * (1. + heat * .35), litColor * 1.1, lit);
    vec4 mv = viewMatrix * world;
    float depth = -mv.z;
    float fog = 1. - smoothstep(uFogNear, uFogFar, depth);
    float twinkle = .9 + .1 * sin(uTime * 2.1 + aPhase * 40.);
    vColor = col;
    vAlpha = mix(aAlpha, 1., lit) * (.25 + .75 * fog) * uFade * twinkle;
    gl_PointSize = aSize * (1. + lit * .55 + heat * .2) * uPixel / depth;
    gl_Position = projectionMatrix * mv;
  }
`;
const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha, vCull;
  void main() {
    if (vCull > .5) discard;
    float r = length(gl_PointCoord - .5);
    if (r > .5) discard;
    gl_FragColor = vec4(vColor, vAlpha * smoothstep(.5, .32, r));
  }
`;

function makeMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: true, depthTest: true,
    uniforms: {
      uPixel: { value: 600 }, uFade: { value: 0 }, uHeat: { value: new Array(CHAIRS).fill(0) }, uTime: { value: 0 },
      uFogNear: { value: 5.6 }, uFogFar: { value: 10.5 },
      uLight: { value: new THREE.Vector3(-.45, .8, .4).normalize() },
      uLitA: { value: new THREE.Vector3(.82, .6, 1) }, uLitB: { value: new THREE.Vector3(.36, .9, .82) },
    },
  });
}

function cloudGeometry(c: Cloud) {
  const g = new THREE.BufferGeometry();
  const n = c.alpha.length;
  g.setAttribute('position', new THREE.Float32BufferAttribute(c.position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(c.normal, 3));
  g.setAttribute('aColor', new THREE.Float32BufferAttribute(c.color, 3));
  g.setAttribute('aAlpha', new THREE.Float32BufferAttribute(c.alpha, 1));
  g.setAttribute('aSize', new THREE.Float32BufferAttribute(c.size, 1));
  g.setAttribute('aChair', new THREE.Float32BufferAttribute(c.chair, 1));
  g.setAttribute('aCull', new THREE.Float32BufferAttribute(c.cull, 1));
  g.setAttribute('aLit', new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aPhase', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => rand(i + 11) * .45), 1));
  return g;
}

type Frame = { camera: THREE.Camera; width: number; height: number; gl: THREE.WebGLRenderer };

/** All scene objects and animation state. Mutated every frame from useFrame (kept outside React state). */
class RoundtableWorld {
  readonly group = new THREE.Group();
  private material = makeMaterial();
  private staticGeo: THREE.BufferGeometry;
  private peopleGeo: THREE.BufferGeometry;
  private topIdx: number[];
  private tpl: ReturnType<typeof buildPerson>;
  private masks: Float32Array[] = [];
  private start = -1;
  private lastMatch = -1e9;
  private count = 0;
  private heat = new Float32Array(CHAIRS);
  private people: Person[] = SEATED_AT.map((chair, id) => ({ id, chair }));
  private seatOf = new Int8Array(CHAIRS).fill(-1);
  private pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  constructor(private gap: number, private mobile: boolean, private still: boolean) {
    const cloud = buildStatic(gap);
    this.staticGeo = cloudGeometry(cloud);
    this.topIdx = cloud.top.flatMap((t, i) => (t ? [i] : []));
    this.tpl = buildPerson(gap * .9);
    SEATED_AT.forEach((c, i) => { this.seatOf[c] = i; });
    this.peopleGeo = this.buildPeople();
    this.group.add(this.occluders(), new THREE.Points(this.staticGeo, this.material), new THREE.Points(this.peopleGeo, this.material));
    this.group.traverse((o) => { o.frustumCulled = false; });
  }

  setWords(masks: Float32Array[]) { this.masks = masks; }
  setPointer(x: number, y: number) { this.pointer.tx = x; this.pointer.ty = y; }

  dispose() {
    this.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      const m = mesh.material as THREE.Material | undefined;
      m?.dispose();
    });
  }

  private buildPeople() {
    const tpl = this.tpl, gap = this.gap;
    const n = tpl.n * SEATED_AT.length;
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
    SEATED_AT.forEach((chair, i) => posePerson(tpl, seatedPerson(chair), pos, nrm, i * tpl.n));
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => PEOPLE_COLOUR[i % 3]), 3));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(n).fill(.62), 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(n).fill(gap * .52), 1));
    g.setAttribute('aChair', new THREE.BufferAttribute(new Float32Array(n).fill(-1), 1));
    g.setAttribute('aCull', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
    g.setAttribute('aLit', new THREE.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute('aPhase', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => rand(i + 41) * .45), 1));
    return g;
  }

  /** Invisible solids (depth only) so the table and chairs hide what is behind them */
  private occluders() {
    const m = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    const group = new THREE.Group();
    const top = new THREE.Mesh(new THREE.CylinderGeometry(.975, .975, .06, 64), m);
    top.position.y = -.035; group.add(top);
    for (let k = 0; k < CHAIRS; k++) {
      const a = (k / CHAIRS) * Math.PI * 2;
      const chair = new THREE.Group();
      chair.position.set(Math.cos(a) * CHAIR_R, 0, Math.sin(a) * CHAIR_R);
      // local x = sideways (u), local z = outward (v): rotate then mirror z
      chair.rotation.y = -(a + Math.PI / 2);
      chair.scale.z = -1;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(.37, .045, .35), m);
      seat.position.set(0, SEAT_Y - .025, 0);
      const back = new THREE.Mesh(new THREE.BoxGeometry(.33, .44, .012), m);
      back.position.set(0, SEAT_Y + .3, .24); back.rotation.x = Math.atan(.13);
      chair.add(seat, back);
      group.add(chair);
    }
    group.traverse((o) => { o.renderOrder = -1; });
    return group;
  }

  update(now: number, { camera, width, height, gl }: Frame) {
    if (this.start < 0) this.start = now;
    const t = now - this.start, still = this.still, mobile = this.mobile;
    const p = this.pointer;
    p.x += (p.tx - p.x) * .04; p.y += (p.ty - p.y) * .04;

    // Camera: slow orbit, mouse adds a little turn and tilt, scrolling raises it towards top-down
    const box = gl.domElement.getBoundingClientRect();
    const lift = clamp(-box.top / Math.max(1, box.height));
    const yaw = (still ? .55 : t * .000055) + p.x * .45;
    const pitch = .58 + p.y * .1 + lift * .7;
    // keep the whole table in frame on tall screens: back off as the screen gets narrower
    const aspect = width / Math.max(1, height);
    const dist = aspect < 1.2 ? Math.min(14, 6.3 * 1.25 / Math.max(.4, aspect)) : 6.3;
    const target = new THREE.Vector3(0, -.18, 0);
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, target.y + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(target);
    const cam = camera as THREE.PerspectiveCamera;
    // table sits right of the headline on desktop, above it on mobile
    cam.setViewOffset(width, height, mobile ? 0 : -width * .08, (mobile ? height * .2 : height * .02) + lift * height * .1, width, height);

    const u = this.material.uniforms;
    u.uPixel.value = (height * gl.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
    u.uFade.value = still ? 1 : ease(clamp(t / 900));
    u.uTime.value = t / 1000;

    this.updateWords(t, yaw);
    this.updatePeople(t);
    for (let c = 0; c < CHAIRS; c++) { this.heat[c] *= .992; u.uHeat.value[c] = this.heat[c]; }
  }

  /** Tabletop words: mask read in camera-facing space, shimmering dot by dot into the next word */
  private updateWords(t: number, yaw: number) {
    const masks = this.masks;
    if (!masks.length) return;
    const cycle = this.still ? 0 : t / WORD_MS, k = Math.floor(cycle) % masks.length, local = cycle % 1;
    const change = this.still ? 0 : clamp((local - .72) / .28);
    const from = masks[k], to = masks[(k + 1) % masks.length];
    const rx = Math.cos(yaw), rz = -Math.sin(yaw); // camera right on the ground plane
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw); // away from the camera
    const posA = this.staticGeo.attributes.position.array as Float32Array;
    const litAttr = this.staticGeo.attributes.aLit as THREE.BufferAttribute;
    const litA = litAttr.array as Float32Array;
    const delays = this.staticGeo.attributes.aPhase.array as Float32Array;
    for (const i of this.topIdx) {
      const x = posA[i * 3], z = posA[i * 3 + 2];
      const across = x * rx + z * rz, far = x * fx + z * fz;
      const col = Math.min(MASK - 1, Math.max(0, Math.floor((across + 1) / 2 * MASK)));
      const row = Math.min(MASK - 1, Math.max(0, Math.floor((1 - (far + 1) / 2) * MASK)));
      const mi = row * MASK + col;
      const m = ease(clamp((change - delays[i] * .9) / .5));
      litA[i] = from[mi] + (to[mi] - from[mi]) * m;
    }
    litAttr.needsUpdate = true;
  }

  /** Matchmaking: one person at a time stands, walks round and takes the empty seat beside their match */
  private updatePeople(t: number) {
    const people = this.people, seatOf = this.seatOf;
    if (!this.still && t - this.lastMatch > MATCH_MS && t > 3200 && !people.some((q) => q.move)) {
      this.lastMatch = t;
      const empty = Array.from({ length: CHAIRS }, (_, c) => c).filter((c) => seatOf[c] < 0);
      for (let tries = 0; tries < empty.length; tries++) {
        const target = empty[(this.count + tries) % empty.length];
        const partner = [seatOf[(target + 1) % CHAIRS], seatOf[(target + CHAIRS - 1) % CHAIRS]].find((h) => h >= 0);
        if (partner === undefined) continue;
        const candidates = people.filter((q) => q.id !== partner && Math.min(Math.abs(q.chair - target), CHAIRS - Math.abs(q.chair - target)) > 1);
        if (!candidates.length) continue;
        const mover = candidates[(this.count * 7) % candidates.length];
        mover.move = createPersonMove(mover.chair, target, t);
        seatOf[mover.chair] = -1; seatOf[target] = mover.id; mover.chair = target;
        this.heat[people[partner].chair] = 1;
        break;
      }
      this.count++;
    }

    const geo = this.peopleGeo, tpl = this.tpl;
    const pos = geo.attributes.position.array as Float32Array;
    const nrm = geo.attributes.normal.array as Float32Array;
    const alpha = geo.attributes.aAlpha.array as Float32Array;
    let dirty = false;
    for (const person of people) {
      const mv = person.move;
      if (!mv) continue;
      const state = samplePersonMove(mv, t);
      if (!state) {
        person.move = undefined;
        this.heat[person.chair] = 1;
      }
      posePerson(tpl, state ?? seatedPerson(person.chair), pos, nrm, person.id * tpl.n);
      alpha.fill(state ? .76 : .62, person.id * tpl.n, (person.id + 1) * tpl.n);
      dirty = true;
    }
    if (dirty) {
      geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true; geo.attributes.aAlpha.needsUpdate = true;
    }
  }
}

function Scene({ sector, mobile, still }: { sector: string; mobile: boolean; still: boolean }) {
  const world = useMemo(() => new RoundtableWorld(mobile ? .019 : .0135, mobile, still), [mobile, still]);
  useEffect(() => () => world.dispose(), [world]);

  useEffect(() => {
    let live = true;
    const words = themes[sector] ?? themes['Hospitality Tech'];
    document.fonts.ready.then(() => {
      if (!live) return;
      const font = getComputedStyle(document.body).fontFamily || 'sans-serif';
      world.setWords(words.map((w) => sampleWord(w, font)));
    });
    return () => { live = false; };
  }, [sector, world]);

  useEffect(() => {
    const move = (e: PointerEvent) => world.setPointer(e.clientX / window.innerWidth - .5, e.clientY / window.innerHeight - .5);
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, [world]);

  useFrame(({ clock, camera, size, gl }) => world.update(clock.elapsedTime * 1000, { camera, width: size.width, height: size.height, gl }));

  return <primitive object={world.group} />;
}

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = () => window.innerWidth < 760;

export default function RoundtableScene({ sector, className = '' }: { sector: string; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [mobile, setMobile] = useState(isMobile);
  const [still] = useState(prefersStill);

  useEffect(() => {
    const resize = () => setMobile(isMobile());
    window.addEventListener('resize', resize);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    if (wrap.current) io.observe(wrap.current);
    return () => { window.removeEventListener('resize', resize); io.disconnect(); };
  }, []);

  return (
    <div ref={wrap} className={className} aria-hidden="true">
      <Canvas
        key={mobile ? 'm' : 'd'}
        dpr={[1, 1.6]}
        frameloop={visible ? (still ? 'demand' : 'always') : 'never'}
        gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
        camera={{ fov: 30, near: .1, far: 40, position: [0, 3, 6] }}
        onCreated={({ gl }) => gl.setClearColor('#0b0b0c')}
      >
        <Scene sector={sector} mobile={mobile} still={still} />
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={.22} luminanceThreshold={.72} luminanceSmoothing={.25} radius={.45} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
