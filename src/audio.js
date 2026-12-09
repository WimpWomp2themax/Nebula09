/**
 * NEBULA 09 — procedural synthwave engine. No audio files, no dependencies.
 *
 * A 104 BPM loop in A minor: four-chord progression (Am–F–C–G), four-on-the-
 * floor kick, gated pads, octave bass, a 16th-note arp, and a pentatonic lead
 * that enters in the second half. Everything is synthesized live with WebAudio,
 * including the reverb impulse and the ping-pong delay.
 */

const BPM = 104;
const STEPS_PER_BAR = 16;
const BARS_PER_LOOP = 8;
const STEPS_PER_LOOP = STEPS_PER_BAR * BARS_PER_LOOP;
const SWING = 0.06;

/** Am – F – C – G, one bar each. */
const CHORDS = [
  {
    bass: 55.0,
    fifth: 82.41,
    pad: [220.0, 261.63, 329.63, 440.0],
    arp: [440.0, 523.25, 659.25, 880.0],
  },
  {
    bass: 43.65,
    fifth: 65.41,
    pad: [174.61, 220.0, 261.63, 349.23],
    arp: [349.23, 440.0, 523.25, 698.46],
  },
  {
    bass: 65.41,
    fifth: 98.0,
    pad: [261.63, 329.63, 392.0, 523.25],
    arp: [523.25, 659.25, 783.99, 1046.5],
  },
  {
    bass: 49.0,
    fifth: 73.42,
    pad: [196.0, 246.94, 293.66, 392.0],
    arp: [392.0, 493.88, 587.33, 783.99],
  },
];

/** Eighth-note bass figure: 1 = root, 2 = octave up, 0 = rest. */
const BASS_FIGURE = [1, 0, 1, 2, 1, 0, 2, 1];

/** 16th-note arp shape over the four chord tones. */
const ARP_SHAPE = [0, 1, 2, 3, 2, 1, 3, 2, 0, 2, 1, 3, 2, 3, 1, 2];

/** Lead phrases for bars 4–7 (step inside the bar → note). */
const LEAD = [
  [],
  [],
  [],
  [],
  [
    { step: 0, note: 440.0, dur: 6 },
    { step: 6, note: 523.25, dur: 2 },
    { step: 8, note: 659.25, dur: 6 },
    { step: 14, note: 587.33, dur: 2 },
  ],
  [
    { step: 0, note: 523.25, dur: 6 },
    { step: 6, note: 440.0, dur: 2 },
    { step: 8, note: 392.0, dur: 8 },
  ],
  [
    { step: 0, note: 659.25, dur: 4 },
    { step: 4, note: 587.33, dur: 4 },
    { step: 8, note: 523.25, dur: 6 },
    { step: 14, note: 440.0, dur: 2 },
  ],
  [
    { step: 0, note: 392.0, dur: 6 },
    { step: 6, note: 440.0, dur: 2 },
    { step: 8, note: 523.25, dur: 8 },
  ],
];

export class SpaceAudio {
  constructor({ onBeat } = {}) {
    this.onBeat = onBeat;
    this.ctx = null;
    this.master = null;
    this.timer = null;
    this.enabled = false;
    this.step = 0;
    this.bpm = BPM;
    this.stepDuration = 60 / BPM / 4;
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
    this.master.gain.linearRampToValueAtTime(this.enabled ? 0.62 : 0, now + 0.3);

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
    compressor.threshold.value = -16;
    compressor.knee.value = 20;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.2;

    const lowCut = ctx.createBiquadFilter();
    lowCut.type = 'highpass';
    lowCut.frequency.value = 28;

    // Pads, bass and arp breathe with the kick.
    this.duck = ctx.createGain();
    this.duck.gain.value = 1;

    // Everything but the drums lands here.
    this.music = ctx.createGain();
    this.music.gain.value = 0.9;
    this.music.connect(this.duck);
    this.duck.connect(lowCut);
    lowCut.connect(compressor);
    compressor.connect(this.master);
    this.master.connect(ctx.destination);

    this.noiseBuffer = this.#makeNoise();

    // Reverb: a generated stereo impulse, no files.
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.#makeImpulse(2.6, 2.4);
    const reverbWet = ctx.createGain();
    reverbWet.gain.value = 0.5;
    this.reverb.connect(reverbWet);
    reverbWet.connect(this.master);

    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 1;
    this.reverbSend.connect(this.reverb);

    // Ping-pong delay for the arp and lead.
    const delayTime = this.stepDuration * 3;
    const feedback = 0.34;

    this.delayL = ctx.createDelay(2);
    this.delayL.delayTime.value = delayTime;
    this.delayR = ctx.createDelay(2);
    this.delayR.delayTime.value = delayTime * 1.33;

    const fbL = ctx.createGain();
    fbL.gain.value = feedback;
    const fbR = ctx.createGain();
    fbR.gain.value = feedback;

    const panL = ctx.createStereoPanner();
    panL.pan.value = -0.75;
    const panR = ctx.createStereoPanner();
    panR.pan.value = 0.75;

    const delayWet = ctx.createGain();
    delayWet.gain.value = 0.42;

    this.delaySend = ctx.createGain();
    this.delaySend.gain.value = 1;
    this.delaySend.connect(this.delayL);

    this.delayL.connect(panL);
    panL.connect(delayWet);
    this.delayL.connect(fbL);
    fbL.connect(this.delayR);

    this.delayR.connect(panR);
    panR.connect(delayWet);
    this.delayR.connect(fbR);
    fbR.connect(this.delayL);

    delayWet.connect(this.master);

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

  #makeImpulse(seconds, decay) {
    const ctx = this.ctx;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        const fade = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * fade;
      }
    }
    return buffer;
  }

  #start() {
    if (this.timer) return;
    this.step = 0;
    this.nextStepTime = this.ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.#schedule(), 25);
  }

  #stop() {
    if (this.timer) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  #schedule() {
    const lookahead = 0.16;
    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      const swing = this.step % 2 === 1 ? SWING * this.stepDuration : 0;
      this.#playStep(this.step, this.nextStepTime + swing);
      this.nextStepTime += this.stepDuration;
      this.step = (this.step + 1) % STEPS_PER_LOOP;
    }
  }

  #playStep(step, time) {
    const bar = Math.floor(step / STEPS_PER_BAR);
    const s = step % STEPS_PER_BAR;
    const chord = CHORDS[bar % CHORDS.length];
    const secondHalf = bar >= 4;
    const fill = (bar === 3 || bar === 7) && s >= 12;

    // Drums ---------------------------------------------------------------
    if (s % 4 === 0) {
      this.#kick(time, s === 0 ? 1 : 0.82);
      this.#duck(time);
      this.onBeat?.();
    }
    if (s === 4 || s === 12) {
      this.#snare(time);
      this.#clap(time);
    }
    if (fill && s % 2 === 0) {
      this.#snare(time, 0.3);
    }

    const openHat = s === 14 && bar % 2 === 1;
    if (openHat) {
      this.#hat(time, 0.5, true);
    } else if (s % 4 === 2) {
      this.#hat(time, 0.5);
    } else if (s % 2 === 1) {
      this.#hat(time, 0.22);
    }

    // Bass ----------------------------------------------------------------
    if (s % 2 === 0) {
      const figure = BASS_FIGURE[s / 2];
      if (figure === 1) this.#bass(time, chord.bass);
      else if (figure === 2) this.#bass(time, chord.bass * 2);
    }
    if (bar % 4 === 2 && s === 14) {
      this.#bass(time, chord.fifth);
    }

    // Arp -----------------------------------------------------------------
    const arpIndex = ARP_SHAPE[s];
    const arpNote = chord.arp[arpIndex];
    const accent = s % 4 === 0;
    this.#arp(time, arpNote, (secondHalf ? 0.055 : 0.045) * (accent ? 1.25 : 0.85));

    // Pad -----------------------------------------------------------------
    if (s === 0) {
      this.#pad(time, chord.pad, this.stepDuration * STEPS_PER_BAR);
      if (bar === 0 || bar === 4) this.#bell(time);
    }
    if (bar === 7 && s === 8) {
      this.#riser(time, this.stepDuration * 8);
    }

    // Lead ----------------------------------------------------------------
    if (secondHalf) {
      for (const note of LEAD[bar]) {
        if (note.step === s) {
          this.#lead(time, note.note, note.dur * this.stepDuration);
        }
      }
    }
  }

  #duck(time) {
    const gain = this.duck.gain;
    gain.cancelScheduledValues(time);
    gain.setValueAtTime(1, time);
    gain.linearRampToValueAtTime(0.58, time + 0.012);
    gain.linearRampToValueAtTime(1, time + 0.26);
  }

  #kick(time, velocity = 1) {
    const ctx = this.ctx;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(168, time);
    oscillator.frequency.exponentialRampToValueAtTime(46, time + 0.11);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.9 * velocity, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);

    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(time);
    oscillator.stop(time + 0.36);

    // A short click gives the kick some snap on small speakers.
    const click = ctx.createBufferSource();
    click.buffer = this.noiseBuffer;
    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = 'bandpass';
    clickFilter.frequency.value = 2400;
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.12 * velocity, time);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.02);
    click.connect(clickFilter);
    clickFilter.connect(clickGain);
    clickGain.connect(this.master);
    click.start(time);
    click.stop(time + 0.03);
  }

  #snare(time, velocity = 1) {
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1850;
    filter.Q.value = 0.9;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.34 * velocity, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    gain.connect(this.reverbSend);
    source.start(time);
    source.stop(time + 0.2);

    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(190, time);
    body.frequency.exponentialRampToValueAtTime(140, time + 0.08);
    bodyGain.gain.setValueAtTime(0.12 * velocity, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.1);
    body.connect(bodyGain);
    bodyGain.connect(this.master);
    body.start(time);
    body.stop(time + 0.12);
  }

  #clap(time) {
    const ctx = this.ctx;
    for (let i = 0; i < 3; i++) {
      const at = time + i * 0.011;
      const source = ctx.createBufferSource();
      source.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 1.4;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.03);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      gain.connect(this.reverbSend);
      source.start(at);
      source.stop(at + 0.04);
    }
  }

  #hat(time, velocity, open = false) {
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7800;

    const gain = ctx.createGain();
    const duration = open ? 0.24 : 0.045;
    gain.gain.setValueAtTime(0.09 * velocity, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(time);
    source.stop(time + duration + 0.02);
  }

  #bass(time, frequency) {
    const ctx = this.ctx;
    const duration = 0.3;

    const oscillator = ctx.createOscillator();
    oscillator.type = 'sawtooth';
    oscillator.frequency.value = frequency;

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = frequency / 2;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 7;
    filter.frequency.setValueAtTime(620, time);
    filter.frequency.exponentialRampToValueAtTime(150, time + 0.22);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.2, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, time);
    subGain.gain.linearRampToValueAtTime(0.09, time + 0.02);
    subGain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(this.music);
    sub.connect(subGain);
    subGain.connect(this.music);

    oscillator.start(time);
    oscillator.stop(time + duration + 0.02);
    sub.start(time);
    sub.stop(time + duration + 0.02);
  }

  #arp(time, frequency, velocity) {
    const ctx = this.ctx;
    const oscillator = ctx.createOscillator();
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;

    const shimmer = ctx.createOscillator();
    shimmer.type = 'square';
    shimmer.frequency.value = frequency * 2;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2600;
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(velocity, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);

    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.0001, time);
    shimmerGain.gain.linearRampToValueAtTime(velocity * 0.22, time + 0.005);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(this.music);
    gain.connect(this.delaySend);
    gain.connect(this.reverbSend);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(this.delaySend);

    oscillator.start(time);
    oscillator.stop(time + 0.18);
    shimmer.start(time);
    shimmer.stop(time + 0.1);
  }

  #pad(time, notes, barLength) {
    const ctx = this.ctx;
    const duration = barLength * 0.98;
    const gain = ctx.createGain();

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.03, time + 0.35);
    gain.gain.setValueAtTime(0.03, time + duration - 0.5);
    gain.gain.linearRampToValueAtTime(0.0001, time + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(700, time);
    filter.frequency.linearRampToValueAtTime(1500, time + 0.6);
    filter.frequency.linearRampToValueAtTime(900, time + duration);

    gain.connect(filter);
    filter.connect(this.music);
    filter.connect(this.reverbSend);

    notes.forEach((frequency, index) => {
      for (const detune of [-7, 0, 7]) {
        const oscillator = ctx.createOscillator();
        oscillator.type = 'sawtooth';
        oscillator.frequency.value = frequency;
        oscillator.detune.value = detune;
        const panner = ctx.createStereoPanner();
        panner.pan.value = index % 2 === 0 ? -0.5 : 0.5;
        oscillator.connect(panner);
        panner.connect(gain);
        oscillator.start(time);
        oscillator.stop(time + duration + 0.05);
      }
    });
  }

  #lead(time, frequency, duration) {
    const ctx = this.ctx;

    const oscillator = ctx.createOscillator();
    oscillator.type = 'sawtooth';
    oscillator.frequency.value = frequency;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400, time);
    filter.frequency.exponentialRampToValueAtTime(1500, time + duration);
    filter.Q.value = 2;

    const gain = ctx.createGain();
    const attack = Math.min(0.03, duration * 0.15);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.08, time + attack);
    gain.gain.setValueAtTime(0.07, time + duration * 0.7);
    gain.gain.linearRampToValueAtTime(0.0001, time + duration);

    // Slow vibrato makes the lead feel sung rather than beeped.
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 5.2;
    lfoGain.gain.value = 5;
    lfo.connect(lfoGain);
    lfoGain.connect(oscillator.detune);

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(this.music);
    gain.connect(this.delaySend);
    gain.connect(this.reverbSend);

    oscillator.start(time);
    oscillator.stop(time + duration + 0.05);
    lfo.start(time);
    lfo.stop(time + duration + 0.05);
  }

  #bell(time) {
    const ctx = this.ctx;
    const frequency = 1046.5;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.05, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.6);
    oscillator.connect(gain);
    gain.connect(this.reverbSend);
    gain.connect(this.delaySend);
    oscillator.start(time);
    oscillator.stop(time + 1.7);
  }

  #riser(time, duration) {
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.2;
    filter.frequency.setValueAtTime(400, time);
    filter.frequency.exponentialRampToValueAtTime(6000, time + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.055, time + duration * 0.85);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    gain.connect(this.reverbSend);
    source.start(time);
    source.stop(time + duration + 0.05);
  }
}
