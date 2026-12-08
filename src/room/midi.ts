/** Plays the synth from a MIDI keyboard. Only asked for after a click; false if unavailable. */
export async function connectMidi(
  onNoteOn: (note: number, velocity: number) => void,
  onNoteOff: (note: number) => void,
): Promise<boolean> {
  if (!('requestMIDIAccess' in navigator)) return false;
  try {
    const access = await navigator.requestMIDIAccess();
    const listen = (input: MIDIInput) => {
      input.onmidimessage = (event) => {
        const [status = 0, note = 0, velocity = 0] = event.data ?? [];
        const kind = status & 0xf0;
        if (kind === 0x90 && velocity > 0) onNoteOn(note, velocity / 127);
        else if (kind === 0x80 || (kind === 0x90 && velocity === 0)) onNoteOff(note);
      };
    };
    access.inputs.forEach(listen);
    access.onstatechange = (event) => {
      const port = (event as MIDIConnectionEvent).port;
      if (port?.type === 'input' && port.state === 'connected') listen(port as MIDIInput);
    };
    return true;
  } catch {
    return false;
  }
}
