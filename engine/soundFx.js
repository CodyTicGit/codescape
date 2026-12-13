let globalMuted = false;

export function setSoundMuted(muted) {
  globalMuted = Boolean(muted);
}

let audioCtx = null;

function getContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) audioCtx = new AudioCtx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration, type = 'square', gainVal = 0.08, delay = 0, slideTo = null) {
  const ctx = getContext();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
  }

  gain.gain.setValueAtTime(0.001, start);
  gain.gain.linearRampToValueAtTime(gainVal, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playSound(event, muted = false) {
  if (globalMuted || muted) return;

  switch (event) {
    case 'MOVE':
      // grass footstep
      playTone(135, 0.055, 'triangle', 0.05, 0, 75);
      break;

    case 'CHOP':
      // woody thunk
      playTone(180, 0.09, 'sawtooth', 0.08, 0, 90);
      break;

    case 'MINE':
      // pickaxe clink
      playTone(980, 0.07, 'square', 0.06, 0, 1320);
      playTone(1480, 0.09, 'triangle', 0.05, 0.03);
      break;

    case 'HARVEST':
      // General (wheat, cow, fishing)
      playTone(320, 0.08, 'triangle', 0.07, 0, 480);
      break;

    case 'SMELT':
    case 'COOK':
      // furnace / campfire sizzle pulse
      playTone(220, 0.14, 'sawtooth', 0.06, 0, 140);
      playTone(440, 0.12, 'triangle', 0.05, 0.06, 520);
      break;

    case 'BANK':
    case 'COIN':
      // coin chime
      playTone(987.77, 0.08, 'sine', 0.09, 0);      // B5
      playTone(1318.51, 0.16, 'sine', 0.09, 0.07);  // E6
      break;

    case 'LEVEL_UP':
      // major arpeggio
      playTone(523.25, 0.11, 'triangle', 0.1, 0.0);   // C5
      playTone(659.25, 0.11, 'triangle', 0.1, 0.11);  // E5
      playTone(783.99, 0.11, 'triangle', 0.1, 0.22);  // G5
      playTone(1046.5, 0.28, 'triangle', 0.12, 0.33); // C6
      break;

    case 'ERROR':
      // you fucked up noise for when code fails
      playTone(140, 0.18, 'sawtooth', 0.07, 0, 95);
      break;

    default:
      break;
  }
}