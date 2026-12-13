/**
 * Zero-asset Web Audio API synthesizer for footsteps, strikes, sluice water rush,
 * electric chains, metallic miss ricochets, and victory fanfares.
 */

let audioCtx = null;
let muted = false;

function ensureContext() {
  if (muted) return null;
  if (!audioCtx && typeof window !== 'undefined') {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (Ctor) {
      try {
        audioCtx = new Ctor();
      } catch {
        return null;
      }
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function toggleAudioMute() {
  muted = !muted;
  return muted;
}

export function isAudioMuted() {
  return muted;
}

function playTone(freqStart, freqEnd, duration, type = 'triangle', gainPeak = 0.12, delay = 0) {
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playTacticalSfx(kind) {
  if (muted) return;
  if (kind === 'move') {
    playTone(180, 110, 0.08, 'sine', 0.07);
  } else if (kind === 'hit') {
    playTone(260, 80, 0.16, 'sawtooth', 0.11);
    playTone(520, 220, 0.09, 'triangle', 0.08);
  } else if (kind === 'shock') {
    playTone(880, 320, 0.18, 'sawtooth', 0.09);
    playTone(1240, 620, 0.16, 'square', 0.06, 0.04);
  } else if (kind === 'sluice') {
    playTone(130, 68, 0.42, 'triangle', 0.14);
    playTone(380, 240, 0.35, 'sine', 0.08, 0.05);
  } else if (kind === 'ui') {
    playTone(440, 560, 0.06, 'sine', 0.05);
  }
}

export function playMissRicochetSound() {
  if (muted) return;
  playTone(1320, 1860, 0.11, 'triangle', 0.1);
  playTone(1640, 920, 0.14, 'sine', 0.07, 0.05);
}

export function playVictoryFanfare() {
  if (muted) return;
  const notes = [392, 493.88, 587.33, 783.99];
  notes.forEach((n, idx) => {
    playTone(n, n * 1.01, 0.28, 'triangle', 0.11, idx * 0.11);
  });
}
