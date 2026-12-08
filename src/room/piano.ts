/** Tracker layout: the bottom letter row is the lower octave, the top row the upper one. */
const LOWER = [
  'KeyZ',
  'KeyS',
  'KeyX',
  'KeyD',
  'KeyC',
  'KeyV',
  'KeyG',
  'KeyB',
  'KeyH',
  'KeyN',
  'KeyJ',
  'KeyM',
];
const UPPER = [
  'KeyQ',
  'Digit2',
  'KeyW',
  'Digit3',
  'KeyE',
  'KeyR',
  'Digit5',
  'KeyT',
  'Digit6',
  'KeyY',
  'Digit7',
  'KeyU',
  'KeyI',
];

export function noteForCode(code: string, octaveShift: number): number | null {
  const lower = LOWER.indexOf(code);
  const upper = UPPER.indexOf(code);
  const base = lower >= 0 ? 48 + lower : upper >= 0 ? 60 + upper : null;
  return base === null ? null : base + octaveShift * 12;
}

/** The notes the piano was recorded at, a tritone apart, from C2 to C6. */
export const SAMPLE_NOTES = [36, 42, 48, 54, 60, 66, 72, 78, 84] as const;
const NAMES: Record<number, string> = {
  36: 'C2',
  42: 'Fs2',
  48: 'C3',
  54: 'Fs3',
  60: 'C4',
  66: 'Fs4',
  72: 'C5',
  78: 'Fs5',
  84: 'C6',
};

export function nearestSample(note: number): { sample: number; rate: number } {
  let sample: number = SAMPLE_NOTES[0];
  for (const s of SAMPLE_NOTES) if (Math.abs(s - note) < Math.abs(sample - note)) sample = s;
  return { sample, rate: 2 ** ((note - sample) / 12) };
}

const frequency = (note: number) => 440 * 2 ** ((note - 69) / 12);

interface Voice {
  release(at: number): void;
}

export interface PianoOptions {
  baseUrl: string;
  createContext?: () => AudioContext;
  /**
   * Where the sound goes: the room's speakers, say. Straight to the destination when omitted,
   * with a short echo for a room; given an output, the room is the output's own business.
   */
  output?: (context: AudioContext) => AudioNode;
  fetchImpl?: typeof fetch;
}

/** A sampled grand piano, with a small synthesised voice that plays while samples load or if they fail. */
export class Piano {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private buffers = new Map<number, AudioBuffer>();
  private voices = new Map<number, Voice>();
  private muted = false;
  /** Settles when the samples have loaded or failed. */
  loaded: Promise<void> = Promise.resolve();

  constructor(private readonly options: PianoOptions) {}

  get ready(): boolean {
    return this.buffers.size === SAMPLE_NOTES.length;
  }

  /** Call from inside a click or a key press: browsers only start audio from a gesture. */
  unlock(): Promise<void> {
    if (!this.ctx) {
      const ctx = this.options.createContext ? this.options.createContext() : new AudioContext();
      this.ctx = ctx;
      const out = ctx.createGain();
      out.gain.value = 0.8;
      const output = this.options.output?.(ctx);
      if (output) out.connect(output);
      else {
        // A short feedback echo stands in for the room's reverb.
        const delay = ctx.createDelay();
        delay.delayTime.value = 0.09;
        const feedback = ctx.createGain();
        feedback.gain.value = 0.22;
        const wet = ctx.createGain();
        wet.gain.value = 0.12;
        out.connect(ctx.destination);
        out.connect(delay);
        delay.connect(feedback);
        feedback.connect(delay);
        delay.connect(wet);
        wet.connect(ctx.destination);
      }
      this.out = out;
      this.loaded = this.load(ctx);
    }
    return this.ctx.resume();
  }

  private async load(ctx: AudioContext): Promise<void> {
    const fetchImpl = this.options.fetchImpl ?? fetch;
    await Promise.all(
      SAMPLE_NOTES.map(async (note) => {
        try {
          const response = await fetchImpl(`${this.options.baseUrl}${NAMES[note]}.mp3`);
          if (!response.ok) return;
          this.buffers.set(note, await ctx.decodeAudioData(await response.arrayBuffer()));
        } catch {
          // The fallback voice keeps playing this range.
        }
      }),
    );
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    // A copy of the keys: each noteOff removes its voice from the map being read.
    if (muted) for (const note of Array.from(this.voices.keys())) this.noteOff(note);
  }

  noteOn(note: number, velocity = 0.8): void {
    const ctx = this.ctx;
    const out = this.out;
    if (!ctx || !out || this.muted) return;
    this.noteOff(note);
    const now = ctx.currentTime;
    const { sample, rate } = nearestSample(note);
    const buffer = this.ready ? this.buffers.get(sample) : undefined;
    const gain = ctx.createGain();
    gain.connect(out);
    if (buffer) {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      source.connect(gain);
      gain.gain.setValueAtTime(velocity, now);
      source.start(now);
      this.voices.set(note, {
        release: (at) => {
          gain.gain.setTargetAtTime(0, at, 0.12);
          source.stop(at + 0.8);
        },
      });
      return;
    }
    // Two detuned triangles through a closing filter: a soft electric piano.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, now);
    filter.frequency.exponentialRampToValueAtTime(900, now + 1.2);
    filter.connect(gain);
    const oscillators = [-6, 6].map((detune) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = frequency(note);
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start(now);
      return osc;
    });
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(velocity * 0.35, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    for (const osc of oscillators) osc.stop(now + 1.3);
    this.voices.set(note, {
      release: (at) => {
        gain.gain.setTargetAtTime(0, at, 0.08);
        for (const osc of oscillators) osc.stop(at + 0.5);
      },
    });
  }

  noteOff(note: number): void {
    const voice = this.voices.get(note);
    if (!voice || !this.ctx) return;
    this.voices.delete(note);
    voice.release(this.ctx.currentTime);
  }
}
