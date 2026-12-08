import {
  Camera,
  DEFAULT_POINT_LIGHT_VIEW_RANGE,
  MeshBuilder,
  SceneNode,
  computeLightMatrix,
  createEnvironment,
  createPointLightBuffer,
  createRenderer,
  selectPointLights,
  srgbColor,
  startLoop,
} from '@driftengine/core';
import type { PointLightSource, RenderQualityOptions, ShadowCasters } from '@driftengine/core';
import type { EraId } from '../content/types.ts';
import { ERAS, READING_ORDER, blendAt, eraSpec } from './eras.ts';
import {
  CAMERA,
  DESK_TOP,
  type Part,
  arcOffset,
  castsShadow,
  roomParts,
  screenCanvasSize,
} from './layout.ts';
import { SCREEN_LOOK, neonColor, paintCode, paintRgb, paintWindow } from './paint.ts';
import { easeLamp, lampLight, sceneDaylight, screenGlow } from './lamp.ts';
import { ROOM_QUALITY, ROOM_RENDERER } from './quality.ts';
import { boxAround, fitDistance, groupOf, mayHide, segmentHitsBox } from './view.ts';
import { liftHeight, stepLift, whenLifted } from './desk.ts';

type Renderer = Awaited<ReturnType<typeof createRenderer>>['renderer'];
type Mesh = ReturnType<Renderer['createMesh']>;
type Texture = ReturnType<Renderer['createSurfaceTexture']>;

/**
 * A canvas to draw a texture on, with its 2D context already made. WebGPU cannot read a canvas
 * that has never had a context ("fails extracting valid resource from external image"), and
 * the room makes some textures before anything is painted on them. WebGL2 never minded.
 */
function drawingCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d');
  return canvas;
}
type Vec3 = [number, number, number];

export interface RoomHandle {
  readonly backend: string;
  /** Reading position: chapter index plus the fraction read. */
  setPosition(position: number): void;
  setTheme(theme: 'light' | 'dark'): void;
  /** The screen's canvas: whoever owns the screen draws on it and calls `screenChanged`. */
  readonly screenCanvas: HTMLCanvasElement;
  screenChanged(): void;
  /** Where a point of the room is on the page, in CSS pixels (for tests and hints). */
  project(point: [number, number, number]): { x: number; y: number } | null;
  /** What is under a page point, if anything (for tests). */
  pickAtPage(x: number, y: number): Part | null;
  /** The middle of the screen part of the era on show. */
  screenCenter(): [number, number, number];
  /** The era the room is showing. */
  readonly era: EraId;
  /** The lamp, 0 off to 1 on, as it fades. */
  readonly lamp: number;
  /** The standing desk's motor, 0 down to 1 up, as it moves. */
  readonly deskLift: number;
  /** Rests the camera on another view (full screen looks straight on); null for its own again. */
  setView(view: View | null): void;
  /** Stops halfway between two eras: the room settles on the nearer one, whole. */
  settle(): EraId;
  /** How many frames it has drawn. */
  readonly drawn: number;
  /** How many eras it has built. */
  readonly built: number;
  /** How many times its screen has been painted. */
  readonly paints: number;
  /** Holds the frame while the page scrolls: drawn again only when what it shows changes. */
  hold(on: boolean): void;
  /** Where the camera is this frame, and what it looks at: where the room is heard from. */
  readonly eye: [number, number, number];
  readonly lookAt: [number, number, number];
  /** While owned, the room leaves the screen to its owner instead of repainting it. */
  ownScreen(owned: boolean): void;
  /** Presses a part for a moment: a synth key by note or a computer key by code. */
  press(part: Part, held: boolean): void;
  pause(): void;
  resume(): void;
  dispose(): void;
}

export interface RoomOptions {
  /** Where the camera rests, instead of the story's three-quarter view (the 404 looks straight on). */
  view?: View;
  /** Whether an era's screen is repainted over time. Every era's but today's, unless told. */
  screenMoves?(era: EraId): boolean;
  /** Paints what an era's screen shows at time `t` (seconds), when nobody is typing on it. */
  paintScreen?(ctx: CanvasRenderingContext2D, era: EraId, t: number): void;
  /** How it is drawn, when not the room's own quality: the draft for browser tests. */
  quality?: RenderQualityOptions;
  /** Called when a part is clicked or tapped. */
  onPick(part: Part): void;
  /** The first time the visitor drags to look around. */
  onLook?(): void;
  /** A still render of one era at rest, for screenshots. */
  still?: EraId;
  /** Lets the room switch the page theme from the lamp. */
  onLamp?(): void;
  /** Called when the room starts or stops being between two eras. */
  onBlend?(blending: boolean): void;
}

const hexToRgb = (hex: string): Vec3 => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];
const color = (hex: string): Vec3 => srgbColor(...hexToRgb(hex)) as Vec3;
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The light of each era. Background colours match the story band behind the canvas. */
const LIGHT: Record<
  EraId,
  { bg: string; ambient: string; ground: string; sun: string; sunPower: number; dir: Vec3 }
> = {
  '2005': {
    bg: '#1d1c22',
    ambient: '#2a2c3d',
    ground: '#151418',
    sun: '#7d8fc7',
    sunPower: 0.35,
    dir: [0.35, 0.55, 0.75],
  },
  '2007': {
    bg: '#16141c',
    ambient: '#2c2a3e',
    ground: '#151418',
    sun: '#7d8fc7',
    sunPower: 0.3,
    dir: [0.35, 0.55, 0.76],
  },
  '2010': {
    bg: '#221f26',
    ambient: '#3a3448',
    ground: '#18161b',
    sun: '#e3a07c',
    sunPower: 0.5,
    dir: [0.4, 0.45, 0.8],
  },
  '2015': {
    bg: '#1f2329',
    ambient: '#3b4452',
    ground: '#17191d',
    sun: '#9fb2c8',
    sunPower: 0.55,
    dir: [0.35, 0.6, 0.72],
  },
  '2017': {
    bg: '#24202a',
    ambient: '#433a4e',
    ground: '#1a171d',
    sun: '#e9a27a',
    sunPower: 0.7,
    dir: [0.4, 0.5, 0.77],
  },
  '2023': {
    bg: '#1e2127',
    ambient: '#363c4c',
    ground: '#16181c',
    sun: '#8a9cc4',
    sunPower: 0.5,
    dir: [0.35, 0.55, 0.76],
  },
  '2025': {
    bg: '#17121a',
    ambient: '#3a3040',
    ground: '#141015',
    sun: '#7a6fae',
    sunPower: 0.35,
    dir: [0.35, 0.55, 0.76],
  },
  '2026': {
    bg: '#f6f5f2',
    ambient: '#b3b6bf',
    ground: '#7a7268',
    sun: '#fff1dc',
    sunPower: 1.45,
    dir: [0.45, 0.75, 0.5],
  },
};

/** The dark theme keeps today's desk at evening: a soft blue fill, a weak low sun, and the lamp. */
const DARK_2026 = {
  ...LIGHT['2023'],
  bg: '#1e2127',
  ambient: '#434a5c',
  ground: '#1d1f25',
  sunPower: 0.3,
};

const STATIC_IDS = /^(floor|wall-|rug|window-frame|chair-|shelf)/;
/** The chair is the same in every era but drawn on its own, so it can step aside for the camera. */
const CHAIR_IDS = /^chair-/;

interface Drawn {
  part: Part;
  mesh: Mesh;
  /** The lamp's shade with the bulb off. */
  offMesh?: Mesh;
  node: SceneNode;
  pick: number | null;
  pressed: number;
  /** Where the part's shadow is cast from this frame: the same place, and size, it is drawn at. */
  shadow: SceneNode;
  /** 0 shown, 1 shrunk away: it stands between the camera and the screen. */
  hide: number;
  /** The foot of the object it belongs to, which the whole object shrinks toward when hiding. */
  pivot: Vec3;
  /** The object it belongs to: the lamp's pole hides with its shade. */
  group: string;
  /** What it does when the standing desk rises. */
  lift: 'rise' | 'stretch' | null;
}

/** The object a part belongs to: the first word of its id, and the side for pairs. */

interface EraMeshes {
  parts: Drawn[];
  /** The objects that may step aside for the camera, by their box. */
  /** Each object's box, and whether it stands on a desk that rises. */
  groups: Map<string, { center: Vec3; half: Vec3; lifted: boolean }>;
  screen: { mesh: Mesh; node: SceneNode; part: Part; pick: number };
  window: { mesh: Mesh; node: SceneNode; part: Part };
  /** The gaming PC's lit glass, in the eras that have it. */
  rgb?: { mesh: Mesh; node: SceneNode; part: Part };
}

type V3 = [number, number, number];
const ARC_SEGMENTS = 24;

/** Points across a curved part's width: x, and how far forward the arc brings it there. */
function arc(halfX: number, radius: number): { x: number; dz: number }[] {
  return Array.from({ length: ARC_SEGMENTS + 1 }, (_, i) => {
    const x = -halfX + (2 * halfX * i) / ARC_SEGMENTS;
    return { x, dz: arcOffset(x, radius) };
  });
}

/** A quad seen from both sides, for the thin faces whose winding does not matter to the eye. */
function twoSided(b: MeshBuilder, q: [V3, V3, V3, V3], rgb: V3, glow: number): void {
  b.addQuad(q[0], q[1], q[2], q[3], rgb, glow);
  b.addQuad(q[3], q[2], q[1], q[0], rgb, glow);
}

/** A box bent along an arc: the curved 49-inch's body. */
function curvedSlab(part: Part, radius: number): MeshBuilder {
  const [hx, hy, hz] = part.half;
  const rgb = color(part.color) as V3;
  const glow = part.emissive ?? 0;
  const b = new MeshBuilder();
  const pts = arc(hx, radius);
  for (let i = 0; i < ARC_SEGMENTS; i += 1) {
    const p = pts[i]!;
    const q = pts[i + 1]!;
    b.addQuad(
      [p.x, -hy, hz + p.dz],
      [q.x, -hy, hz + q.dz],
      [q.x, hy, hz + q.dz],
      [p.x, hy, hz + p.dz],
      rgb,
      glow,
    );
    b.addQuad(
      [q.x, -hy, -hz + q.dz],
      [p.x, -hy, -hz + p.dz],
      [p.x, hy, -hz + p.dz],
      [q.x, hy, -hz + q.dz],
      rgb,
      glow,
    );
    twoSided(
      b,
      [
        [p.x, hy, hz + p.dz],
        [q.x, hy, hz + q.dz],
        [q.x, hy, -hz + q.dz],
        [p.x, hy, -hz + p.dz],
      ],
      rgb,
      glow,
    );
    twoSided(
      b,
      [
        [p.x, -hy, -hz + p.dz],
        [q.x, -hy, -hz + q.dz],
        [q.x, -hy, hz + q.dz],
        [p.x, -hy, hz + p.dz],
      ],
      rgb,
      glow,
    );
  }
  for (const end of [pts[0]!, pts[ARC_SEGMENTS]!])
    twoSided(
      b,
      [
        [end.x, -hy, -hz + end.dz],
        [end.x, -hy, hz + end.dz],
        [end.x, hy, hz + end.dz],
        [end.x, hy, -hz + end.dz],
      ],
      rgb,
      glow,
    );
  return b;
}

function partMesh(
  renderer: Renderer,
  part: Part,
): { mesh: Mesh; data: ReturnType<MeshBuilder['build']> } {
  const builder = part.curve
    ? curvedSlab(part, part.curve)
    : new MeshBuilder().addBox([0, 0, 0], part.half, color(part.color), part.emissive ?? 0);
  const data = builder.build();
  return { mesh: renderer.createMesh(data), data };
}

/** A quad on the part's front face (+z), with coordinates the material maps to the texture. */
function faceMesh(
  renderer: Renderer,
  part: Part,
): { mesh: Mesh; data: ReturnType<MeshBuilder['build']> } {
  const [hx, hy] = part.half;
  const z = part.half[2];
  // A screen is a display, not paper: a dark base, so its picture is its own light and never
  // washes out in the sun. The window keeps the full sky colour.
  const base = part.role === 'screen' ? 0.4 : 1;
  const builder = new MeshBuilder();
  if (part.curve) {
    // The curved 49-inch: the picture follows the arc, mapped by width as on a flat screen.
    const pts = arc(hx, part.curve);
    for (let i = 0; i < ARC_SEGMENTS; i += 1) {
      const p = pts[i]!;
      const q = pts[i + 1]!;
      builder.addQuad(
        [p.x, -hy, z + p.dz],
        [q.x, -hy, z + q.dz],
        [q.x, hy, z + q.dz],
        [p.x, hy, z + p.dz],
        [base, base, base],
        1,
      );
    }
  } else {
    builder.addQuad([-hx, -hy, z], [hx, -hy, z], [hx, hy, z], [-hx, hy, z], [base, base, base], 1);
  }
  const data = builder.build({ planarUvs: true });
  return { mesh: renderer.createMesh(data), data };
}

/** Maps a face's planar coordinates (metres, from its centre) onto 0..1 of a texture, top row first. */
function faceMaterial(texture: Texture, part: Part, glow = 1) {
  const w = part.half[0] * 2;
  const h = part.half[1] * 2;
  return {
    albedo: texture,
    emissive: texture,
    uScale: 1 / w,
    uOffset: 0.5,
    vScale: -1 / h,
    vOffset: 0.5,
    emissiveScale: [glow, glow, glow] as const,
  };
}

/** Where the camera rests. With `fit`, its distance follows the frame so only wall shows across. */
export interface View {
  readonly target: readonly [number, number, number];
  readonly yaw: number;
  readonly pitch: number;
  readonly distance: number;
  readonly fit?: { readonly halfWidth: number; readonly wallZ: number; readonly subject: number };
}

export async function createRoom(
  canvas: HTMLCanvasElement,
  options: RoomOptions,
): Promise<RoomHandle> {
  const { renderer, backend } = await createRenderer(
    canvas,
    options.quality ?? ROOM_QUALITY,
    ROOM_RENDERER,
  );
  renderer.resize();
  // The canvas's size as the browser last laid it out. Read from the element on every frame, it
  // forces a layout of the whole page, which a scroll has just changed: that read alone cost
  // more than drawing. The engine's cssWidth and cssHeight read the element too.
  const size = { width: canvas.clientWidth, height: canvas.clientHeight };
  const aspect = () => (size.height > 0 ? size.width / size.height : 1);
  const observer = new ResizeObserver(([entry]) => {
    if (entry) {
      size.width = entry.contentRect.width;
      size.height = entry.contentRect.height;
    }
    renderer.resize();
  });
  observer.observe(canvas);

  const env = createEnvironment({ nightFactor: 1, emissiveGain: 1.3, fogDensity: 0 });
  const lightMatrix = new Float32Array(16);
  env.lightViewProj = lightMatrix;
  env.shadowStrength = 0.55;

  // Everything that never changes between eras is one mesh, drawn once.
  const staticBuilder = new MeshBuilder();
  for (const part of roomParts('2005').filter(
    (p) => STATIC_IDS.test(p.id) && !CHAIR_IDS.test(p.id),
  )) {
    staticBuilder.addBox(part.center, part.half, color(part.color), part.emissive ?? 0);
  }
  const staticMesh = renderer.createMesh(staticBuilder.build());
  // The furniture among them casts shadows too: the desk top is what keeps the keyboard's
  // shadow on the desk instead of on the floor under it.
  const furnitureBuilder = new MeshBuilder();
  for (const part of roomParts('2005').filter(
    (p) => STATIC_IDS.test(p.id) && !CHAIR_IDS.test(p.id) && castsShadow(p),
  )) {
    furnitureBuilder.addBox(part.center, part.half, color(part.color), 0);
  }
  const furnitureMesh = renderer.createMesh(furnitureBuilder.build());
  /**
   * Things that step aside for the camera, each one mesh: the chair when it stands in front of
   * the screen, and the room's right wall whenever the camera is outside it (a cutaway, as in
   * the story's view); inside the room, in the front view and full screen, the wall closes it.
   */
  interface Movable {
    mesh: Mesh;
    box: { center: Vec3; half: Vec3 };
    node: SceneNode;
    hide: number;
    shadow: boolean;
    /** Whether it hides for the camera at `eye`; without one, when it is in front of the screen. */
    hidesFor?: (eye: Vec3) => boolean;
  }
  const movable = (
    parts: readonly Part[],
    shadow: boolean,
    hidesFor?: (eye: Vec3) => boolean,
  ): Movable => {
    const builder = new MeshBuilder();
    for (const part of parts)
      builder.addBox(part.center, part.half, color(part.color), part.emissive ?? 0);
    const node = new SceneNode();
    node.updateWorld();
    return {
      mesh: renderer.createMesh(builder.build()),
      box: boxAround(parts),
      node,
      hide: 0,
      shadow,
      ...(hidesFor ? { hidesFor } : {}),
    };
  };
  const movables: Movable[] = [
    movable(
      roomParts('2005').filter((p) => CHAIR_IDS.test(p.id)),
      true,
    ),
    movable(
      [{ id: 'wall-right', center: [4.05, 1.4, 1.6], half: [0.05, 1.4, 1.6], color: '#c4bdb2' }],
      false,
      (eye) => eye[0] > 3.95,
    ),
  ];
  /** The first frame places everything at once: nothing is seen shrinking at load. */
  let firstLook = true;
  /** The standing desk: its motor's progress, where it is going, and its height above sitting. */
  let deskProgress = 0;
  let deskGoal: 0 | 1 = 0;
  let deskHeight = 0;
  /** The height each era's click targets were last moved to: each era has its own desk. */
  const placedHeight = new Map<EraId, number>();
  /** Moves the desk one frame, and with it the screen and what can be clicked on it. */
  function raiseDesk(era: EraId, dt: number): void {
    deskProgress = stepLift(deskProgress, deskGoal, dt);
    deskHeight = liftHeight(deskProgress);
    if (placedHeight.get(era) === deskHeight) return;
    placedHeight.set(era, deskHeight);
    const meshes = build(era);
    for (const d of meshes.parts) {
      if (d.lift !== 'rise' || d.pick === null) continue;
      d.node.setPosition(d.part.center[0], d.part.center[1] + deskHeight, d.part.center[2]);
      d.node.updateWorld();
      // The engine keeps its own copy of where a click target is: tell it the part has moved.
      renderer.updatePickable(d.pick, d.node.worldMatrix);
    }
    const screen = meshes.screen;
    if (whenLifted(screen.part, roomParts(era)) === 'rise') {
      screen.node.setPosition(
        screen.part.center[0],
        screen.part.center[1] + deskHeight,
        screen.part.center[2],
      );
      screen.node.updateWorld();
      renderer.updatePickable(screen.pick, screen.node.worldMatrix);
    }
  }
  const identity = new SceneNode();
  identity.updateWorld();

  // The screen and the window are textured from canvases.
  const screenCanvas = drawingCanvas(1024, 640);
  const windowCanvas = drawingCanvas(512, 400);
  let screenTexture = renderer.createSurfaceTexture(screenCanvas, { colorSpace: 'srgb' });
  /** Gives the screen canvas the shape of the screen it is painted for, so nothing on it stretches. */
  const fitScreen = (part: Part) => {
    const { width, height } = screenCanvasSize(part);
    if (screenCanvas.width === width && screenCanvas.height === height) return;
    screenCanvas.width = width;
    screenCanvas.height = height;
    renderer.disposeSurfaceTexture(screenTexture);
    screenTexture = renderer.createSurfaceTexture(screenCanvas, { colorSpace: 'srgb' });
  };
  const windowTextures = new Map<EraId, Texture>();

  const eras = new Map<EraId, EraMeshes>();
  const pickables = new Map<number, Part>();

  function build(era: EraId): EraMeshes {
    const existing = eras.get(era);
    if (existing) return existing;
    const parts: Drawn[] = [];
    let screen: EraMeshes['screen'] | null = null;
    let windowPart: EraMeshes['window'] | null = null;
    let rgb: EraMeshes['rgb'];
    const eraParts = roomParts(era);
    for (const part of eraParts) {
      if (STATIC_IDS.test(part.id)) continue;
      const node = new SceneNode();
      node.setPosition(...part.center);
      node.updateWorld();
      if (part.role === 'screen' || part.role === 'window' || part.role === 'rgb') {
        const { mesh, data } = faceMesh(renderer, part);
        if (part.role === 'rgb') {
          rgb = { mesh, node, part };
        } else if (part.role === 'screen') {
          const pick = renderer.registerPickable(data, node.worldMatrix);
          pickables.set(pick, part);
          screen = { mesh, node, part, pick };
        } else {
          windowPart = { mesh, node, part };
        }
        continue;
      }
      const { mesh, data } = partMesh(renderer, part);
      let pick: number | null = null;
      if (
        part.role === 'synth-key' ||
        part.role === 'lamp' ||
        part.role === 'keyboard' ||
        part.role === 'key' ||
        part.role === 'screen-side' ||
        part.role === 'desk-button'
      ) {
        pick = renderer.registerPickable(data, node.worldMatrix);
        pickables.set(pick, part);
      }
      const offMesh =
        part.role === 'lamp' ? partMesh(renderer, { ...part, emissive: 0 }).mesh : undefined;
      parts.push({
        part,
        mesh,
        offMesh,
        node,
        pick,
        pressed: 0,
        shadow: new SceneNode(),
        hide: 0,
        pivot: [part.center[0], part.center[1] - part.half[1], part.center[2]],
        group: groupOf(part.id),
        lift: whenLifted(part, eraParts),
      });
    }
    // The synth's body is static, but its keys are not: they are in `parts` above.
    if (!screen || !windowPart) throw new Error(`era ${era} has no screen or window`);
    // Each object hides as one, shrinking toward its own foot.
    const members = new Map<string, Part[]>();
    for (const d of parts) members.set(d.group, [...(members.get(d.group) ?? []), d.part]);
    const groups = new Map<string, { center: Vec3; half: Vec3; lifted: boolean }>();
    for (const [group, list] of members) {
      const box = boxAround(list);
      const lifted = parts.some((d) => d.group === group && d.lift === 'rise');
      if (mayHide(group)) groups.set(group, { ...box, lifted });
      for (const d of parts)
        if (d.group === group)
          d.pivot = [box.center[0], box.center[1] - box.half[1], box.center[2]];
    }
    const meshes: EraMeshes = {
      parts,
      screen,
      window: windowPart,
      groups,
      ...(rgb ? { rgb } : {}),
    };
    eras.set(era, meshes);
    if (!windowTextures.has(era)) {
      const spec = eraSpec(era);
      const ctx = windowCanvas.getContext('2d');
      if (ctx) paintWindow(ctx, spec.city, spec.sky);
      windowTextures.set(era, renderer.createSurfaceTexture(windowCanvas, { colorSpace: 'srgb' }));
    }
    return meshes;
  }

  /** Pickables of eras not on screen are parked far away, so a click never finds a hidden part. */
  const PARKED = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -1000, 0, 1]);
  let pickEra: EraId | null = null;
  function setPickEra(era: EraId): void {
    if (pickEra === era) return;
    for (const [id, meshes] of eras) {
      const visible = id === era;
      for (const d of meshes.parts)
        if (d.pick !== null) renderer.updatePickable(d.pick, visible ? d.node.worldMatrix : PARKED);
      renderer.updatePickable(
        meshes.screen.pick,
        visible ? meshes.screen.node.worldMatrix : PARKED,
      );
    }
    pickEra = era;
  }

  /** What the screen shows in an era, until someone types on it. */
  let screenEra: EraId | null = null;
  let screenOwned = false;
  let paints = 0;
  const paintDefaultScreen = (era: EraId) => {
    paints += 1;
    screenEra = era;
    fitScreen(build(era).screen.part);
    if (screenOwned) return;
    const ctx = screenCanvas.getContext('2d');
    if (!ctx) return;
    if (options.paintScreen) options.paintScreen(ctx, era, time);
    else
      paintCode(
        ctx,
        SCREEN_LOOK[era],
        ERAS.findIndex((e) => e.id === era),
        time,
      );
    renderer.updateSurfaceTexture(screenTexture, screenCanvas);
  };
  /** Today's screen shows a still page; every other era's screen moves: code scrolling, a playhead. */
  let screenPainted = -1;

  const camera = new Camera();
  camera.fovYDeg = 30;
  let resting: View = options.view ?? CAMERA;
  const target: Vec3 = [resting.target[0], resting.target[1], resting.target[2]];
  const rest: { yaw: number; pitch: number; distance: number } = {
    yaw: resting.yaw,
    pitch: resting.pitch,
    distance: resting.distance,
  };
  const view = { ...rest };
  let dragging = false;
  let lastInput = 0;
  let lastX = 0;
  let lastY = 0;
  let moved = 0;
  let looked = false;

  const lamps: PointLightSource[] = [
    {
      x: 2.55,
      y: DESK_TOP + 0.4,
      z: 0.62,
      r: 2.4,
      g: 1.5,
      b: 0.75,
      radius: 3.2,
      flicker: 0,
      shadowNear: 0.05,
      sourceRadius: 0.05,
    },
    // The gaming PC's glow on the wall and the floor, the colour of its lights.
    {
      x: 2.76,
      y: 0.3,
      z: 0.78,
      r: 0,
      g: 0,
      b: 0,
      radius: 1.6,
      flicker: 0,
      shadowNear: 0.05,
      sourceRadius: 0.05,
    },
  ];
  const chosen = createPointLightBuffer(renderer.shadedLights);
  // The gaming PC's glass is painted like the window: a small canvas, a texture, repainted often.
  const rgbCanvas = drawingCanvas(192, 420);
  const rgbTexture = renderer.createSurfaceTexture(rgbCanvas, { colorSpace: 'srgb' });
  let rgbPainted = -1;

  let position = options.still ? READING_ORDER.indexOf(options.still) + 0.5 : 0;
  let theme: 'light' | 'dark' = 'light';
  /** 0 is off, 1 is on; follows the switch over a fraction of a second. */
  let lampLevel = 1;
  /** Where the lamp's switch is: on until someone clicks it. */
  let lampOn = 1;
  let time = 0;
  let windowPainted = -1;

  /** The parts of an era, by what makes them the same part in another era. */
  const partKey = (p: Part) => `${p.id}:${p.center.join()}:${p.half.join()}`;
  const keysOf = new Map<EraId, Set<string>>();
  const keys = (era: EraId) => {
    let set = keysOf.get(era);
    if (!set) keysOf.set(era, (set = new Set(roomParts(era).map(partKey))));
    return set;
  };

  /** Around a boundary, the leaving era's own parts shrink out and the arriving era's grow in. */
  const blendScales = (k: number) => ({
    shrink: Math.max(0, 1 - k * 2),
    grow: Math.max(0, k * 2 - 1),
  });

  /**
   * Where a part stands this frame: at full size if the other era has it too, scaled by `grow`
   * from its foot if not. Returns false when it is too small to draw. Drawing and shadows both
   * use this, so a shadow is always the size of what casts it.
   */
  function place(d: Drawn, other: EraId | null, grow: number, node: SceneNode): boolean {
    const shared = other ? keys(other).has(partKey(d.part)) : true;
    const eraScale = shared ? 1 : grow;
    const keep = 1 - d.hide;
    const scale = eraScale * keep;
    if (scale <= 0.001) return false;
    const press = d.pressed > 0 ? -0.004 : 0;
    // An era's own parts grow from their own foot; an object in the camera's way shrinks as one,
    // toward the foot of the whole object. A raised desk carries what stands on it, and its legs
    // stretch from the floor.
    const rise = d.lift === 'rise' ? deskHeight : d.lift === 'stretch' ? deskHeight / 2 : 0;
    const at: Vec3 = [
      d.part.center[0],
      d.part.center[1] + press - (1 - eraScale) * d.part.half[1] + rise,
      d.part.center[2],
    ];
    // The foot it shrinks toward is on the desk, wherever the desk now is.
    const pivotY = d.pivot[1] + (d.lift === 'rise' ? deskHeight : 0);
    node.setPosition(
      d.pivot[0] + (at[0] - d.pivot[0]) * keep,
      pivotY + (at[1] - pivotY) * keep,
      d.pivot[2] + (at[2] - d.pivot[2]) * keep,
    );
    const stretch = d.lift === 'stretch' ? (d.part.half[1] + deskHeight / 2) / d.part.half[1] : 1;
    node.setScale(scale, scale * stretch, scale);
    node.updateWorld();
    return true;
  }

  /** The points of the screen the camera has to see: its middle and both ends of a wide one. */
  const screenSamples = (era: EraId): Vec3[] => {
    const screen = build(era).screen.part;
    const z = screen.center[2] + screen.half[2];
    const y = screen.center[1] + (whenLifted(screen, roomParts(era)) === 'rise' ? deskHeight : 0);
    return [-0.8, 0, 0.8].map((f): Vec3 => [screen.center[0] + f * screen.half[0], y, z]);
  };

  /**
   * Whatever stands between the camera and the screen shrinks away, and comes back once it no
   * longer does: the chair when looking straight on, a mic or a lamp while turning the view.
   */
  function hideOccluders(era: EraId, dt: number): void {
    const eye: Vec3 = [camera.position[0], camera.position[1], camera.position[2]];
    const samples = screenSamples(era);
    const blocks = (box: { center: Vec3; half: Vec3 }) =>
      samples.some((p) => segmentHitsBox(eye, p, box.center, box.half));
    const step = 1 - Math.exp(-dt * 8);
    const ease = (now: number, goal: number) => (firstLook ? goal : now + (goal - now) * step);
    for (const m of movables) {
      m.hide = ease(m.hide, (m.hidesFor ? m.hidesFor(eye) : blocks(m.box)) ? 1 : 0);
      const keep = Math.max(0.0001, 1 - m.hide);
      const foot: Vec3 = [m.box.center[0], m.box.center[1] - m.box.half[1], m.box.center[2]];
      m.node.setPosition(foot[0] * (1 - keep), foot[1] * (1 - keep), foot[2] * (1 - keep));
      m.node.setScale(keep, keep, keep);
      m.node.updateWorld();
    }
    const meshes = build(era);
    const goals = new Map<string, number>();
    for (const [group, box] of meshes.groups) {
      const center: Vec3 = [
        box.center[0],
        box.center[1] + (box.lifted ? deskHeight : 0),
        box.center[2],
      ];
      goals.set(group, blocks({ center, half: box.half }) ? 1 : 0);
    }
    for (const d of meshes.parts) {
      const goal = goals.get(d.group) ?? 0;
      d.hide = ease(d.hide, goal);
      if (d.hide < 0.001) d.hide = 0;
    }
    firstLook = false;
  }

  const casters: ShadowCasters = (sink) => {
    sink.mesh(furnitureMesh, identity.worldMatrix);
    for (const m of movables) if (m.shadow && m.hide < 0.999) sink.mesh(m.mesh, m.node.worldMatrix);
    const { from, to, k } = blendAt(position);
    const { shrink, grow } = blendScales(k);
    const eras: [EraId, EraId | null, number][] =
      k > 0 && from !== to
        ? [
            [from, to, shrink],
            [to, from, grow],
          ]
        : [[from, null, 1]];
    for (const [era, other, scale] of eras)
      for (const d of build(era).parts)
        if (place(d, other, scale, d.shadow)) sink.mesh(d.mesh, d.shadow.worldMatrix);
  };

  const scratch = new SceneNode();
  /** Parts that exist in one era and not the next shrink out and grow in around the boundary. */
  function drawEra(era: EraId, other: EraId | null, grow: number): void {
    for (const d of build(era).parts) {
      if (!place(d, other, grow, scratch)) continue;
      renderer.drawMesh(d.offMesh && lampLevel < 0.5 ? d.offMesh : d.mesh, scratch.worldMatrix);
    }
  }

  function lightFor(era: EraId) {
    return era === '2026' && theme === 'dark' ? DARK_2026 : LIGHT[era];
  }

  let blending = false;
  /** Frames actually drawn. */
  let drawn = 0;
  /**
   * While the page scrolls the room holds its frame and leaves the GPU to the scrolling: it draws
   * only when what it shows has changed (its era, its size, the view), and repaints none of its
   * moving pictures. A phone moving the room from one chapter's box to the next draws once.
   */
  let held = false;
  let shown = { position: NaN, width: 0, height: 0 };
  const redraw = () => (shown = { position: NaN, width: 0, height: 0 });
  function render(_alpha: number, frameDt: number): void {
    const now = { position, width: size.width, height: size.height };
    if (
      held &&
      now.position === shown.position &&
      now.width === shown.width &&
      now.height === shown.height
    )
      return;
    shown = now;
    time += frameDt;
    drawn += 1;
    const { from, to, k } = blendAt(position);
    if ((from !== to) !== blending) {
      blending = from !== to;
      options.onBlend?.(blending);
    }
    const a = lightFor(from);
    const b = lightFor(to);
    const bg = mix(color(a.bg), color(b.bg), k);
    // The lamp follows its switch, and the room's light follows the lamp.
    const daylight = lerp(sceneDaylight(from, theme), sceneDaylight(to, theme), k);
    lampLevel = easeLamp(lampLevel, lampOn, frameDt);
    const lamp = lampLight(lampLevel, daylight);
    const dim = (c: readonly number[]): [number, number, number] => [
      c[0]! * lamp.ambient,
      c[1]! * lamp.ambient,
      c[2]! * lamp.ambient,
    ];
    env.ambient = dim(mix(color(a.ambient), color(b.ambient), k));
    env.ambientGround = dim(mix(color(a.ground), color(b.ground), k));
    const sunColor = mix(color(a.sun), color(b.sun), k);
    const power = lerp(a.sunPower, b.sunPower, k);
    env.directionalColor = [sunColor[0] * power, sunColor[1] * power, sunColor[2] * power];
    env.directionalDir = mix(a.dir, b.dir, k);

    // The light sits in the era's lamp, wherever the desk has put it; no lamp, no lamplight.
    const shade = build(k < 0.5 ? from : to).parts.find((d) => d.part.role === 'lamp')?.part;
    const lampPower = shade ? lamp.power : 0;
    if (shade) {
      lamps[0]!.x = shade.center[0];
      lamps[0]!.z = shade.center[2];
      lamps[0]!.y =
        DESK_TOP +
        0.4 +
        (whenLifted(shade, roomParts(k < 0.5 ? from : to)) === 'rise' ? deskHeight : 0);
    }
    lamps[0]!.r = 1.5 * lampPower;
    lamps[0]!.g = 0.92 * lampPower;
    lamps[0]!.b = 0.45 * lampPower;
    // The PC's glow follows its colours, in the era that has it.
    const pc = build(k < 0.5 ? from : to).rgb ? 0.9 : 0;
    const [nr, ng, nb] = neonColor(time);
    lamps[1]!.r = nr * pc;
    lamps[1]!.g = ng * pc;
    lamps[1]!.b = nb * pc;
    selectPointLights(
      lamps,
      camera.position[0],
      camera.position[1],
      camera.position[2],
      chosen,
      time,
      DEFAULT_POINT_LIGHT_VIEW_RANGE,
      target[0],
      target[1],
      target[2],
    );
    env.lightCount = chosen.count;
    env.lightPositions = chosen.positions;
    env.lightColors = chosen.colors;
    env.lightRadii = chosen.radii;
    env.lightSourceRadii = chosen.sourceRadii;
    env.lightWeights = chosen.weights;
    env.lightDirections = chosen.directions;
    env.lightConeCos = chosen.coneCos;
    env.lightIesProfiles = chosen.iesProfiles;
    env.lightFalloffExponents = chosen.falloffExponents;
    env.activeLightWorldIndices = chosen.sourceIndex;

    // The camera eases back to rest a couple of seconds after the last drag.
    if (!dragging && performance.now() - lastInput > 2000) {
      const ease = 1 - Math.exp(-frameDt * 2.5);
      view.yaw += (rest.yaw - view.yaw) * ease;
      view.pitch += (rest.pitch - view.pitch) * ease;
    }
    // Straight on, the camera stands as far back as the frame allows while seeing only wall.
    if (resting.fit) {
      rest.distance = view.distance = fitDistance({
        aspect: aspect(),
        fovYDeg: camera.fovYDeg,
        halfWidth: resting.fit.halfWidth,
        depthToWall: target[2] - resting.fit.wallZ,
        subject: resting.fit.subject,
        distance: resting.distance,
      });
    }
    camera.position[0] = target[0] + Math.sin(view.yaw) * Math.cos(view.pitch) * view.distance;
    camera.position[1] = target[1] + Math.sin(view.pitch) * view.distance;
    camera.position[2] = target[2] + Math.cos(view.yaw) * Math.cos(view.pitch) * view.distance;
    camera.lookAt(...target);
    camera.updateMatrices(aspect());
    raiseDesk(k < 0.5 ? from : to, frameDt);
    hideOccluders(k < 0.5 ? from : to, frameDt);

    env.shadowDepthSpan = computeLightMatrix(
      env.directionalDir,
      target[0],
      target[1],
      target[2],
      4.2,
      renderer.shadowMapSize,
      lightMatrix,
    );
    renderer.beginShadowPass(lightMatrix, 'static');
    renderer.drawShadowCasters(casters);
    renderer.endShadowPass();

    renderer.beginFrame(bg);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(staticMesh, identity.worldMatrix);
    for (const m of movables) if (m.hide < 0.999) renderer.drawMesh(m.mesh, m.node.worldMatrix);
    const showing = k < 0.5 ? from : to;
    setPickEra(showing);
    if (from === to || k === 0) {
      drawEra(from, null, 1);
    } else {
      const { shrink, grow } = blendScales(k);
      drawEra(from, to, shrink);
      drawEra(to, from, grow);
    }
    const meshes = build(showing);
    // Moved into another era mid-scroll, the monitor stays dark and wakes once the scroll stops:
    // painting and uploading a screen is the heaviest thing a frame does.
    if (screenEra !== showing && !held) paintDefaultScreen(showing);
    else if (
      !screenOwned &&
      (options.screenMoves?.(showing) ?? showing !== '2026') &&
      !held &&
      time - screenPainted > 1 / 12
    ) {
      screenPainted = time;
      paintDefaultScreen(showing);
    }
    // The view outside moves: rain, lights in the windows, stars, clouds. Repainted about
    // fifteen times a second, for the era on screen only.
    if (!held && time - windowPainted > 1 / 15) {
      windowPainted = time;
      const spec = eraSpec(showing);
      const ctx = windowCanvas.getContext('2d');
      if (ctx) {
        paintWindow(ctx, spec.city, spec.sky, time);
        renderer.updateSurfaceTexture(windowTextures.get(showing)!, windowCanvas);
      }
    }
    renderer.setMaterial(
      faceMaterial(windowTextures.get(showing)!, meshes.window.part, 1 - daylight * 0.55),
    );
    renderer.drawMesh(meshes.window.mesh, meshes.window.node.worldMatrix);
    if (screenEra === showing) {
      renderer.setMaterial(faceMaterial(screenTexture, meshes.screen.part, screenGlow(daylight)));
      renderer.drawMesh(meshes.screen.mesh, meshes.screen.node.worldMatrix);
    }
    if (meshes.rgb) {
      if (!held && time - rgbPainted > 1 / 20) {
        rgbPainted = time;
        const ctx = rgbCanvas.getContext('2d');
        if (ctx) {
          paintRgb(ctx, time);
          renderer.updateSurfaceTexture(rgbTexture, rgbCanvas);
        }
      }
      renderer.setMaterial(faceMaterial(rgbTexture, meshes.rgb.part, 1.1));
      renderer.drawMesh(meshes.rgb.mesh, meshes.rgb.node.worldMatrix);
    }
    renderer.setMaterial(null);
    renderer.endFrame();

    for (const meshesOf of eras.values())
      for (const d of meshesOf.parts) if (d.pressed > 0) d.pressed -= frameDt;
  }

  // Pointer: drag to orbit, a short tap picks. Listened on the stage, because the engine may lay
  // its own elements over the canvas.
  // The room is dragged from its canvas, wherever the page has put it (on phones it moves into
  // the chapter being read), or from anywhere in the band it started in.
  const surface = canvas.parentElement ?? canvas;
  addEventListener('pointerdown', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    if (target !== canvas && !surface.contains(target)) return;
    if (target.closest('a, button, .stage-note')) return;
    dragging = true;
    moved = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    lastInput = performance.now();
  });
  addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 6 && !looked) {
      looked = true;
      options.onLook?.();
    }
    lastX = e.clientX;
    lastY = e.clientY;
    view.yaw = Math.min(rest.yaw + 0.45, Math.max(rest.yaw - 0.45, view.yaw - dx * 0.005));
    view.pitch = Math.min(0.62, Math.max(0.17, view.pitch + dy * 0.004));
    lastInput = performance.now();
  });
  addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    if (moved > 6) return;
    const box = canvas.getBoundingClientRect();
    const hit = renderer.pickAt(camera, e.clientX - box.left, e.clientY - box.top);
    const part = hit ? pickables.get(hit.handle) : undefined;
    if (part) {
      if (part.role === 'lamp') {
        lampOn = 1 - lampOn;
        redraw();
        options.onLamp?.();
      }
      if (part.role === 'desk-button') {
        deskGoal = deskGoal === 1 ? 0 : 1;
        redraw();
      }
      options.onPick(part);
    }
  });

  const startEra = blendAt(position).from;
  build(startEra);
  paintDefaultScreen(startEra);

  let stop: (() => void) | null = null;
  const handle: RoomHandle = {
    backend,
    screenCanvas,
    setPosition(next) {
      position = next;
    },
    hold(on) {
      held = on;
    },
    setTheme(next) {
      redraw();
      theme = next;
    },
    screenChanged() {
      renderer.updateSurfaceTexture(screenTexture, screenCanvas);
    },
    project(point) {
      const m = camera.viewProjection;
      const [x, y, z] = point;
      const cx = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!;
      const cy = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
      const cw = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
      if (cw <= 0) return null;
      const box = canvas.getBoundingClientRect();
      return {
        x: box.left + ((cx / cw + 1) / 2) * box.width,
        y: box.top + ((1 - cy / cw) / 2) * box.height,
      };
    },
    pickAtPage(x, y) {
      const box = canvas.getBoundingClientRect();
      const hit = renderer.pickAt(camera, x - box.left, y - box.top);
      return hit ? (pickables.get(hit.handle) ?? null) : null;
    },
    screenCenter() {
      const part = build(screenEra ?? blendAt(position).from).screen.part;
      return [part.center[0], part.center[1], part.center[2] + part.half[2]];
    },
    get lamp() {
      return lampLevel;
    },
    get deskLift() {
      return deskProgress;
    },
    get drawn() {
      return drawn;
    },
    get built() {
      return eras.size;
    },
    get paints() {
      return paints;
    },
    settle() {
      const { from, to, k } = blendAt(position);
      const era = k < 0.5 ? from : to;
      position = READING_ORDER.indexOf(era) + 0.5;
      return era;
    },
    setView(next) {
      redraw();
      resting = next ?? options.view ?? CAMERA;
      target[0] = resting.target[0];
      target[1] = resting.target[1];
      target[2] = resting.target[2];
      rest.yaw = view.yaw = resting.yaw;
      rest.pitch = view.pitch = resting.pitch;
      rest.distance = view.distance = resting.distance;
      // Whatever now stands in the way, or no longer does, is placed at once.
      firstLook = true;
    },
    get eye(): [number, number, number] {
      return [camera.position[0], camera.position[1], camera.position[2]];
    },
    get lookAt(): [number, number, number] {
      return [target[0], target[1], target[2]];
    },
    get era() {
      return screenEra ?? blendAt(position).from;
    },
    ownScreen(owned: boolean) {
      screenOwned = owned;
      if (!owned && screenEra) paintDefaultScreen(screenEra);
    },
    press(part, held) {
      for (const meshes of eras.values())
        for (const d of meshes.parts) if (d.part.id === part.id) d.pressed = held ? 10 : 0.09;
    },
    pause() {
      stop?.();
      stop = null;
    },
    resume() {
      if (!stop) stop = startLoop({ simulate: () => {}, render });
    },
    dispose() {
      handle.pause();
      observer.disconnect();
    },
  };
  handle.resume();
  // Every era built ahead, one at a time in the browser's idle moments: moving into a chapter
  // then shows what is ready instead of building it in the middle of a scroll.
  const idle = (next: () => void) =>
    'requestIdleCallback' in window
      ? requestIdleCallback(next, { timeout: 1000 })
      : setTimeout(next, 200);
  const buildAhead = () => {
    const era = READING_ORDER.find((e) => !eras.has(e));
    if (!era) return;
    const meshes = build(era);
    // Its click targets wait out of the way until its chapter comes.
    if (era !== pickEra) {
      for (const d of meshes.parts) if (d.pick !== null) renderer.updatePickable(d.pick, PARKED);
      renderer.updatePickable(meshes.screen.pick, PARKED);
    }
    idle(buildAhead);
  };
  idle(buildAhead);
  return handle;
}
