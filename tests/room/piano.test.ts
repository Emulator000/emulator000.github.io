import { describe, expect, test } from 'vitest';
import { Piano, SAMPLE_NOTES, nearestSample, noteForCode } from '../../src/room/piano.ts';

class FakeParam {
  value = 0;
  setValueAtTime(v: number) {
    this.value = v;
    return this;
  }
  linearRampToValueAtTime(v: number) {
    this.value = v;
    return this;
  }
  exponentialRampToValueAtTime(v: number) {
    this.value = v;
    return this;
  }
  setTargetAtTime(v: number) {
    this.value = v;
    return this;
  }
  cancelScheduledValues() {
    return this;
  }
}
class FakeNode {
  readonly targets: unknown[] = [];
  connect(n: unknown) {
    this.targets.push(n);
    return n;
  }
  disconnect() {}
}
class FakeOscillator extends FakeNode {
  type = 'sine';
  frequency = new FakeParam();
  detune = new FakeParam();
  started = false;
  start() {
    this.started = true;
  }
  stop() {}
  onended: (() => void) | null = null;
}
class FakeSource extends FakeNode {
  buffer: unknown = null;
  playbackRate = new FakeParam();
  started = false;
  start() {
    this.started = true;
  }
  stop() {}
  onended: (() => void) | null = null;
}
class FakeContext {
  state = 'suspended';
  currentTime = 0;
  destination = new FakeNode();
  oscillators: FakeOscillator[] = [];
  sources: FakeSource[] = [];
  constructor(private readonly decode: 'ok' | 'fail') {}
  resume() {
    this.state = 'running';
    return Promise.resolve();
  }
  createGain() {
    return Object.assign(new FakeNode(), { gain: new FakeParam() });
  }
  createBiquadFilter() {
    return Object.assign(new FakeNode(), {
      type: 'lowpass',
      frequency: new FakeParam(),
      Q: new FakeParam(),
    });
  }
  createDelay() {
    return Object.assign(new FakeNode(), { delayTime: new FakeParam() });
  }
  createOscillator() {
    const o = new FakeOscillator();
    this.oscillators.push(o);
    return o;
  }
  createBufferSource() {
    const s = new FakeSource();
    this.sources.push(s);
    return s;
  }
  decodeAudioData() {
    return this.decode === 'ok'
      ? Promise.resolve({ duration: 3 })
      : Promise.reject(new Error('bad'));
  }
}

const okFetch = (() =>
  Promise.resolve({
    ok: true,
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)),
  })) as unknown as typeof fetch;
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('noteForCode', () => {
  test('uses the tracker layout over two octaves', () => {
    expect(noteForCode('KeyZ', 0)).toBe(48);
    expect(noteForCode('KeyS', 0)).toBe(49);
    expect(noteForCode('KeyM', 0)).toBe(59);
    expect(noteForCode('KeyQ', 0)).toBe(60);
    expect(noteForCode('KeyU', 0)).toBe(71);
    expect(noteForCode('KeyI', 0)).toBe(72);
    expect(noteForCode('KeyA', 0)).toBeNull();
  });

  test('shifts by whole octaves', () => {
    expect(noteForCode('KeyQ', 1)).toBe(72);
    expect(noteForCode('KeyZ', -1)).toBe(36);
  });
});

describe('nearestSample', () => {
  test('picks the closest recorded note and the rate that tunes it', () => {
    const { sample, rate } = nearestSample(63);
    expect(SAMPLE_NOTES).toContain(sample);
    expect(Math.abs(63 - sample)).toBeLessThanOrEqual(3);
    expect(rate).toBeCloseTo(2 ** ((63 - sample) / 12), 6);
  });
});

describe('Piano', () => {
  test('plays a note at once with the fallback voice when samples cannot be decoded', async () => {
    const ctx = new FakeContext('fail');
    const piano = new Piano({
      baseUrl: '/audio/piano/',
      createContext: () => ctx as unknown as AudioContext,
      fetchImpl: okFetch,
    });
    await piano.unlock();
    await flush();
    piano.noteOn(60);
    expect(ctx.oscillators.some((o) => o.started)).toBe(true);
    expect(piano.ready).toBe(false);
  });

  test('uses the samples once they are decoded', async () => {
    const ctx = new FakeContext('ok');
    const piano = new Piano({
      baseUrl: '/audio/piano/',
      createContext: () => ctx as unknown as AudioContext,
      fetchImpl: okFetch,
    });
    await piano.unlock();
    await piano.loaded;
    expect(piano.ready).toBe(true);
    piano.noteOn(63);
    const source = ctx.sources.at(-1)!;
    expect(source.started).toBe(true);
    expect(source.playbackRate.value).toBeCloseTo(nearestSample(63).rate, 6);
  });

  test('a muted piano plays nothing', async () => {
    const ctx = new FakeContext('ok');
    const piano = new Piano({
      baseUrl: '/audio/piano/',
      createContext: () => ctx as unknown as AudioContext,
      fetchImpl: okFetch,
    });
    await piano.unlock();
    await piano.loaded;
    piano.setMuted(true);
    piano.noteOn(60);
    expect(ctx.sources.some((s) => s.started)).toBe(false);
    expect(ctx.oscillators.some((o) => o.started)).toBe(false);
  });

  test('given an output, it plays into that and nothing goes straight to the destination', async () => {
    const ctx = new FakeContext('ok');
    const room = new FakeNode();
    const piano = new Piano({
      baseUrl: '/audio/piano/',
      createContext: () => ctx as unknown as AudioContext,
      fetchImpl: okFetch,
      output: () => room as unknown as AudioNode,
    });
    await piano.unlock();
    await piano.loaded;
    piano.noteOn(60);
    expect(room).toBeDefined();
    const reaches = (node: unknown, seen = new Set<unknown>()): Set<unknown> => {
      if (seen.has(node)) return seen;
      seen.add(node);
      for (const next of (node as FakeNode).targets ?? []) reaches(next, seen);
      return seen;
    };
    const fromVoice = reaches(ctx.sources.at(-1));
    expect(fromVoice.has(room)).toBe(true);
    expect(fromVoice.has(ctx.destination)).toBe(false);
  });

  test('nothing sounds before a gesture has unlocked the audio', () => {
    const ctx = new FakeContext('ok');
    const piano = new Piano({
      baseUrl: '/audio/piano/',
      createContext: () => ctx as unknown as AudioContext,
      fetchImpl: okFetch,
    });
    piano.noteOn(60);
    expect(ctx.oscillators).toHaveLength(0);
    expect(ctx.sources).toHaveLength(0);
  });
});
