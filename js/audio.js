let audioCtx = null;

export function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  return audioCtx;
}

export function playBellSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const partials = [
      { freq: 880, gain: 0.35, decay: 1.4 },
      { freq: 1760, gain: 0.18, decay: 1.0 },
      { freq: 2640, gain: 0.08, decay: 0.7 },
    ];
    [0, 0.45].forEach((offset) => {
      const start = now + offset;
      partials.forEach(({ freq, gain, decay }) => {
        const osc = ctx.createOscillator(); const amp = ctx.createGain();
        osc.type = "sine"; osc.frequency.setValueAtTime(freq, start);
        amp.gain.setValueAtTime(0.001, start);
        amp.gain.exponentialRampToValueAtTime(gain, start + 0.01);
        amp.gain.exponentialRampToValueAtTime(0.0001, start + decay);
        osc.connect(amp); amp.connect(ctx.destination); osc.start(start); osc.stop(start + decay);
      });
    });
  } catch (_) { /* audio playback unavailable */ }
}

export function actionCue(kind, muted) {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    if (ctx) {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = "sine"; osc.frequency.value = kind === "found" ? 740 : 330;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.17);
    }
    if (navigator.vibrate) navigator.vibrate(kind === "found" ? 24 : [12, 24, 12]);
  } catch (_) { /* audio or haptics unavailable */ }
}
