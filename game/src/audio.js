export function createAudio() {
  let context, muted = false;
  const unlock = () => {
    if (!context) context = new AudioContext();
    if (context.state === 'suspended') context.resume().catch(() => {});
  };
  function tone(frequency, seconds, gain = 0.1, type = 'sine', slide = 0) {
    if (!context || muted || context.state !== 'running') return;
    const oscillator = context.createOscillator(), envelope = context.createGain(), now = context.currentTime;
    oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, now);
    if (slide) oscillator.frequency.exponentialRampToValueAtTime(slide, now + seconds);
    envelope.gain.setValueAtTime(gain, now); envelope.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    oscillator.connect(envelope); envelope.connect(context.destination); oscillator.start(); oscillator.stop(now + seconds);
  }
  function play(event) {
    if (event.type === 'kick') { tone(event.kind === 'shot' ? 135 : 175, 0.12, 0.16, 'sine', 42); tone(650, 0.025, 0.025, 'triangle'); }
    if (event.type === 'tackle') tone(100, 0.09, 0.09, 'triangle', 45);
    if (event.type === 'save') { tone(190, 0.15, 0.12, 'sine', 60); tone(860, 0.1, 0.03, 'triangle', 500); }
    if (event.type === 'whistle' || event.type === 'fulltime') {
      tone(2180, event.type === 'fulltime' ? 0.75 : 0.35, 0.045, 'triangle', 2320);
      tone(2630, 0.3, 0.018, 'sine', 2470);
    }
    if (event.type === 'goal') {
      // A chord made of wavering voices is the crowd; no recording is loaded.
      for (let i = 0; i < 14; i++) tone(140 + i * 27, 1.2 + i * 0.045, 0.015, 'triangle', 190 + i * 30);
      tone(330, 0.75, 0.07, 'sine', 660); tone(495, 0.95, 0.06, 'sine', 990);
    }
    if (event.type === 'ui') tone(610, 0.055, 0.04, 'sine', 840);
  }
  return { unlock, play, setMuted(value) { muted = value; } };
}
