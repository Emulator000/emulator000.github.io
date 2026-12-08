import {
  type AudioListenerGraph,
  MixConsole,
  convolverInsert,
  createListener,
} from '@driftengine/audio';
import type { EraId } from '../content/types.ts';
import { type Vec3, roomParts } from './layout.ts';

/** The ears in DriftEngine's convention: yaw 0 faces −Z, pitch up is positive. */
export interface Ears {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

/** Where an era's two speakers sound from: the middle of each cabinet's front. */
export function speakerSpots(era: EraId): { left: Vec3; right: Vec3 } | null {
  const parts = roomParts(era);
  const front = (side: 'left' | 'right'): Vec3 | null => {
    const cabinet = parts.find((p) => p.id === `speaker-${side}` || p.id === `studio-${side}`);
    if (!cabinet) return null;
    const [x, y, z] = cabinet.center;
    return [x, y, z + cabinet.half[2]];
  };
  const left = front('left');
  const right = front('right');
  return left && right ? { left, right } : null;
}

/** The ears at the camera, facing what it looks at. */
export function earsAt(position: Vec3, target: Vec3): Ears {
  const dx = target[0] - position[0];
  const dy = target[1] - position[1];
  const dz = target[2] - position[2];
  return {
    x: position[0],
    y: position[1],
    z: position[2],
    yaw: Math.atan2(dx, -dz),
    pitch: Math.atan2(dy, Math.hypot(dx, dz)),
  };
}

/** Which side of the head a point is on, as the sine of its bearing: −1 hard left, 1 hard right. */
export function sideOf(ears: Ears, point: Vec3): number {
  const dx = point[0] - ears.x;
  const dz = point[2] - ears.z;
  const length = Math.hypot(dx, dz) || 1;
  // The ears' right, flat on the floor, in the same convention.
  return (dx * Math.cos(ears.yaw) + dz * Math.sin(ears.yaw)) / length;
}

/** What the speakers need from the room each frame. */
export interface Listening {
  readonly era: EraId;
  readonly eye: Vec3;
  readonly lookAt: Vec3;
}

/**
 * The room's speakers, through DriftEngine's mix: whatever plays into `input` comes out of the
 * era's two desk speakers, its left channel from the left one, heard from where the camera is.
 * The listener follows the camera every frame, so dragging the view turns the sound with it, and
 * a short room reverb from the engine stands in for the walls.
 */
export function roomSpeakers(
  context: AudioContext,
  room: Listening,
): { input: AudioNode; dispose(): void } {
  const mix = new MixConsole(context);
  const desk = mix.bus('speakers');
  const walls = mix.bus('room', { parent: null, level: 0.9 });
  walls.insert(convolverInsert(context, 0.7, 3, Math.random));
  walls.output.connect(mix.out);
  desk.send(walls, 0.2);

  // Two channels in, whatever comes: a mono voice plays from both speakers.
  const input = context.createGain();
  input.channelCount = 2;
  input.channelCountMode = 'explicit';
  input.channelInterpretation = 'speakers';
  const split = context.createChannelSplitter(2);
  input.connect(split);
  const panners = [0, 1].map((channel) => {
    const panner = context.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    // The camera sits a few metres off: near enough to stay loud while the view turns.
    panner.refDistance = 3.5;
    panner.rolloffFactor = 1;
    split.connect(panner, channel);
    panner.connect(desk.input);
    return panner;
  });

  const listener: AudioListenerGraph = createListener(mix);
  let era: EraId | null = null;
  let last = performance.now();
  let frame = 0;
  const follow = (now: number) => {
    const ears = earsAt(room.eye, room.lookAt);
    listener.set(ears.x, ears.y, ears.z, ears.yaw, ears.pitch, (now - last) / 1000);
    last = now;
    if (room.era !== era) {
      era = room.era;
      const spots = speakerSpots(era);
      if (spots)
        [spots.left, spots.right].forEach(([x, y, z], i) => panners[i]!.setPosition(x, y, z));
    }
    frame = requestAnimationFrame(follow);
  };
  frame = requestAnimationFrame(follow);

  return {
    input,
    dispose() {
      cancelAnimationFrame(frame);
      input.disconnect();
    },
  };
}
