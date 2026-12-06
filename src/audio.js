/**
 * A tiny procedural synthwave loop. No audio files, no dependencies.
 * Kick + snare + hats + bass + arpeggio + pad, scheduled with WebAudio.
 */
export class SpaceAudio {
  constructor({ onBeat } = {}) {
    this.onBeat = onBeat;
    this.ctx = null;
    this.master = null;
    this.timer = null;
    this.enabled = false;
    this.step = 0;
    this.bpm = 104;
    this.stepDuration = 60 / this.bpm / 4;
    this.nextStepTime = 0;
  }

  async toggle() {
    // iOS/iPadOS uses an "ambient" audio session by default, which the
    // Ring/Silent switch mutes. A "playback" session keeps the synth
    // audible (iOS 16.4+). Set it during the tap gesture.
    this.#requestPlaybackSession();

    if (!this.ctx) {
      this.#init();
      this.#unlock();
    }

    if (this.ctx.state !== 'running') {
      try {
        await this.ctx.resume();
      } catch {
        // The gesture may not count as an unlock on older Safari.
      }
    }

    this.enabled = !this.enabled;

    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(this.enabled ? 0.42 : 0, now + 0.25);

    if (this.enabled) {
      this.#start();
    } else {
      this.#stop();
    }

    return this.enabled;
  }

  #requestPlaybackSession() {
    if (!navigator.audioSession) return;

    try {
      navigator.audioSession.type = 'playback';
    } catch {
      // Not supported on this Safari version.
    }
  }

  // A one-sample silent source started inside the tap gesture unlocks
  // audio on older iOS versions that ignore resume() alone.
  #unlock() {
    const ctx = this.ctx;
    if (!ctx) return;

    const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  }

  #init() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioContextClass();
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -20;
    compressor.knee.value = 22;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.24;

    this.master.connect(compressor);
    compressor.connect(ctx.destination);

    // Space echo for the arpeggio.
    this.delay = ctx.createDelay(1);
    this.delay.delayTime.value = this.stepDuration * 3;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.32;
    const wet = ctx.createGain();
    wet.gain.value = 0.28;
    this.delaySend = ctx.createGain();
    this.delaySend.gain.value = 0.45;

    this.delaySend.connect(this.delay);
    this.delay.connect(feedback);
    feedback.connect(this.delay);
    this.delay.connect(wet);
    wet.connect(this.master);

    this.noiseBuffer = this.#makeNoise();
    this.step = 0;
  }

  #makeNoise() {
    const ctx = this.ctx;
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  #start() {
    if (this.timer) return;
    this.step = 0;
    this.nextStepTime = this.ctx.currentTime + 0.08;
    this.timer = window.setInterval(() => this.#schedule(), 25);
  }

  #stop() {
    if (this.timer) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  #schedule() {
    const lookahead = 0.12;
    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      this.#playStep(this.step, this.nextStepTime);
      this.nextStepTime += this.stepDuration;
      this.step = (this.step + 1) % 32;
    }
  }

  #playStep(step, time) {
    const s = step % 16;

    if (s % 4 === 0) {
      this.#kick(time);
      this.onBeat?.();
    }
    if (s === 4 || s === 12) {
      this.#snare(time);
    }
    if (s % 4 === 2) {
      this.#hat(time, 0.35);
    } else if (s % 2 === 1) {
      this.#hat(time, 0.16);
    }

    const bassPattern = [55, 55, 65.41, 55, 49, 55, 82.41, 73.42];
    if (s % 2 === 0) {
      this.#bass(time, bassPattern[s / 2]);
    }

    const leadPattern = [0, 0, 0, 440, 0, 0, 392, 0, 0, 329.63, 0, 0, 523.25, 0, 440, 0];
    const note = leadPattern[s];
    if (note > 0) {
      this.#lead(time, note);
    }

    if (step === 0) {
      this.#pad(time, [110, 130.81, 164.81]);
    }
  }

  #kick(time) {
    const ctx = this.ctx;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(165, time);
    oscillator.frequency.exponentialRampToValueAtTime(44, time + 0.12);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.85, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);

    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(time);
    oscillator.stop(time + 0.36);
  }

  #snare(time) {
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1900;
    filter.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.38, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.17);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(time);
    source.stop(time + 0.2);
  }

  #hat(time, velocity) {
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7200;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.1 * velocity, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(time);
    source.stop(time + 0.06);
  }

  #bass(time, frequency) {
    const ctx = this.ctx;
    const oscillator = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscillator.type = 'sawtooth';
    oscillator.frequency.value = frequency;

    filter.type = 'lowpass';
    filter.Q.value = 5;
    filter.frequency.setValueAtTime(430, time);
    filter.frequency.exponentialRampToValueAtTime(150, time + 0.2);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.17, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.27);

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    oscillator.start(time);
    oscillator.stop(time + 0.3);
  }

  #lead(time, frequency) {
    const ctx = this.ctx;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.055, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.32);

    oscillator.connect(gain);
    gain.connect(this.master);
    gain.connect(this.delaySend);
    oscillator.start(time);
    oscillator.stop(time + 0.34);
  }

  #pad(time, frequencies) {
    const ctx = this.ctx;
    const gain = ctx.createGain();

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.03, time + 0.8);
    gain.gain.linearRampToValueAtTime(0.0001, time + 3.8);

    gain.connect(this.master);

    for (const frequency of frequencies) {
      const oscillator = ctx.createOscillator();
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency;
      oscillator.detune.value = (Math.random() - 0.5) * 8;
      oscillator.connect(gain);
      oscillator.start(time);
      oscillator.stop(time + 3.9);
    }
  }
}
