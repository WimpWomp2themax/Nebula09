/**
 * NEBULA 09 — procedural synth engine. No audio files, no dependencies.
 *
 * Every nebula selects a musical profile: its own tempo, chord progression,
 * drums, bass figure, arpeggio and lead voice. Pokes add pitched sparks and
 * open the filters; supernovas add an impact and a surge of energy. Reverb and
 * ping-pong delay are synthesized live with WebAudio too.
 */

import { getMusicProfile } from './musicProfiles.js';

const STEPS_PER_BAR = 16;
const BARS_PER_LOOP = 8;
const STEPS_PER_LOOP = STEPS_PER_BAR * BARS_PER_LOOP;

function midiToFrequency(note) {
  return 440 * 2 ** ((note - 69) / 12);
}

function buildChords(profile) {
  return profile.progression.map(([offset, quality]) => {
    const root = profile.root + offset;
    const third = quality === 'm' ? 3 : 4;
    const notes = [root, root + third, root + 7, root + 12].map(midiToFrequency);
    return {
      bass: midiToFrequency(root - 24),
      fifth: midiToFrequency(root - 17),
      pad: notes,
      arp: notes.map((frequency) => frequency * 2),
    };
  });
}

export class SpaceAudio {
  constructor({ onBeat } = {}) {
    this.onBeat = onBeat;
    this.ctx = null;
    this.master = null;
    this.timer = null;
    this.enabled = false;
    this.step = 0;
    this.nextStepTime = 0;
    this.energy = 0;
    this.profileKey = null;
    this.setTrack('nebula');
  }

  /** Switch the score without needing an AudioContext (sound may still be off). */
  setTrack(key) {
    const changed = this.profileKey !== key;
    const profile = getMusicProfile(key);

    this.profileKey = key;
    this.profile = profile;
    this.chords = buildChords(profile);
    this.trackTitle = profile.title;
    this.bpm = profile.bpm;
    this.stepDuration = 60 / profile.bpm / 4;

    if (this.delayL) {
      this.delayL.delayTime.value = this.stepDuration * 3;
      this.delayR.delayTime.value = this.stepDuration * 3.99;
    }

    if (changed && this.enabled && this.ctx) {
      // Start the new track cleanly on its first bar; old tails fade naturally.
      this.step = 0;
      this.nextStepTime = this.ctx.currentTime + 0.08;
      this.energy = Math.max(this.energy, 0.35);
      this.#bell(this.ctx.currentTime + 0.02, this.chords[0].arp[2]);
    }

    return profile;
  }

  /** A click becomes a note; core clicks get a brighter, saw-heavy zap. */
  poke({ pan = 0, height = 0.5, hue = 0.5, center = 0 } = {}) {
    if (!this.enabled || !this.ctx) return;

    const lane = Math.max(0, Math.min(0.999, (pan + 1) / 2));
    const tone = Math.min(3, Math.floor(lane * 4));
    const chord = this.chords[Math.floor(this.step / STEPS_PER_BAR) % this.chords.length];
    const octave = height > 0.72 ? 2 : height < 0.28 ? 0.5 : 1;
    const core = Math.max(0, Math.min(1, center));

    this.energy = Math.min(1, this.energy + 0.16 + core * 0.32);
    this.#pluck(
      this.ctx.currentTime + 0.012,
      chord.arp[tone] * octave,
      pan,
      hue,
      height,
      core,
    );
  }

  supernova() {
    if (!this.enabled || !this.ctx) return;

    const now = this.ctx.currentTime + 0.01;
    this.energy = 1;
    this.#impact(now);
    this.#riser(now + 0.04, Math.min(1.2, this.stepDuration * 8));
    this.#duck(now);
  }

  /** Catching a spaceship plays a quick rising "hello" chime. */
  shipFound() {
    if (!this.enabled || !this.ctx) return;

    const now = this.ctx.currentTime + 0.02;
    [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
      this.#bell(now + index * 0.085, frequency);
    });
    this.energy = Math.min(1, this.energy + 0.45);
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
      const swing = this.step % 2 === 1 ? this.profile.swing * this.stepDuration : 0;
      this.#playStep(this.step, this.nextStepTime + swing);
      this.nextStepTime += this.stepDuration;
      this.step = (this.step + 1) % STEPS_PER_LOOP;
      this.energy *= 0.986;
      if (this.energy < 0.001) this.energy = 0;
    }
  }

  #playStep(step, time) {
    const bar = Math.floor(step / STEPS_PER_BAR);
    const s = step % STEPS_PER_BAR;
    const chord = this.chords[bar % this.chords.length];
    const secondHalf = bar >= 4;
    const fill = this.profile.drums.fills && (bar === 3 || bar === 7) && s >= 12;
    const drums = this.profile.drums;

    // Drums ---------------------------------------------------------------
    if (drums.kicks.includes(s)) {
      this.#kick(time, s === 0 ? 1 : 0.82);
      this.#duck(time);
      this.onBeat?.();
    }
    if (drums.snares.includes(s)) {
      this.#snare(time);
      if (drums.fills) this.#clap(time);
    }
    if (fill && s % 2 === 0) {
      this.#snare(time, 0.3);
    }

    const openHat = drums.openHats && s === 14 && bar % 2 === 1;
    if (openHat) {
      this.#hat(time, 0.5, true);
    } else if (drums.hats.includes(s)) {
      this.#hat(time, s % 4 === 2 ? 0.5 : 0.22);
    } else if (this.energy > 0.35 && s % 2 === 0) {
      // Pokes temporarily fill in the groove with extra fizz.
      this.#hat(time, this.energy * 0.18);
    }

    // Bass ----------------------------------------------------------------
    if (s % 2 === 0) {
      const figure = this.profile.bassFigure[s / 2];
      if (figure === 1) this.#bass(time, chord.bass);
      else if (figure === 2) this.#bass(time, chord.bass * 2);
    }
    if (drums.fills && bar % 4 === 2 && s === 14) {
      this.#bass(time, chord.fifth);
    }

    // Arp -----------------------------------------------------------------
    if (s % this.profile.arpEvery === 0) {
      const arpIndex = this.profile.arpShape[s];
      const arpNote = chord.arp[arpIndex];
      const accent = s % 4 === 0;
      const velocity = (secondHalf ? 0.055 : 0.045) * (accent ? 1.25 : 0.85);
      this.#arp(time, arpNote, velocity * (1 + this.energy * 0.7));
    }

    // Pad -----------------------------------------------------------------
    if (s === 0) {
      this.#pad(time, chord.pad, this.stepDuration * STEPS_PER_BAR);
      if (bar === 0 || bar === 4) this.#bell(time, chord.arp[3]);
    }
    if (bar === 7 && s === 8) {
      this.#riser(time, this.stepDuration * 8);
    }

    // Lead ----------------------------------------------------------------
    if (secondHalf) {
      for (const note of this.profile.motif[bar - 4]) {
        if (note.step === s) {
          const frequency = chord.arp[note.tone] * (note.octave ?? 1);
          this.#lead(time, frequency, note.dur * this.stepDuration);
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
    oscillator.type = this.profile.waves.bass;
    oscillator.frequency.value = frequency;

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = frequency / 2;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 7;
    filter.frequency.setValueAtTime(
      620 * this.profile.brightness * (1 + this.energy * 0.45),
      time,
    );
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
    oscillator.type = this.profile.waves.arp;
    oscillator.frequency.value = frequency;

    const shimmer = ctx.createOscillator();
    shimmer.type = this.profile.waves.shimmer;
    shimmer.frequency.value = frequency * 2;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2600 * this.profile.brightness * (1 + this.energy * 0.8);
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
        oscillator.type = this.profile.waves.pad;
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
    oscillator.type = this.profile.waves.lead;
    oscillator.frequency.value = frequency;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400 * this.profile.brightness, time);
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

  #pluck(time, frequency, pan, hue, height, center) {
    const ctx = this.ctx;
    const oscillator = ctx.createOscillator();
    oscillator.type = this.profile.waves.arp;
    oscillator.frequency.value = frequency;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(
      1200 + hue * 3600 + height * 1800 + center * 1800,
      time,
    );
    filter.frequency.exponentialRampToValueAtTime(700, time + 0.5);
    filter.Q.value = 2.5;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.13, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.58);

    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.9, Math.min(0.9, pan));

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    panner.connect(this.music);
    panner.connect(this.delaySend);
    panner.connect(this.reverbSend);
    oscillator.start(time);
    oscillator.stop(time + 0.62);

    // A second oscillator fades in toward the core: silky at the rim,
    // unmistakably buzzy and bright at the center.
    const sawLevel = 0.16 * center ** 1.5;
    if (sawLevel > 0.001) {
      const saw = ctx.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.value = frequency;
      const sawGain = ctx.createGain();
      sawGain.gain.setValueAtTime(0.0001, time);
      sawGain.gain.linearRampToValueAtTime(sawLevel, time + 0.006);
      sawGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.58);
      saw.connect(sawGain);
      sawGain.connect(filter);
      saw.start(time);
      saw.stop(time + 0.62);
    }
  }

  #impact(time) {
    const ctx = this.ctx;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(110, time);
    oscillator.frequency.exponentialRampToValueAtTime(27, time + 1.1);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.75, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.5);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(time);
    oscillator.stop(time + 1.55);

    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, time);
    filter.frequency.exponentialRampToValueAtTime(120, time + 0.9);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.24, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 1.05);
    source.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.master);
    noiseGain.connect(this.reverbSend);
    source.start(time);
    source.stop(time + 1.1);
  }

  #bell(time, frequency = 1046.5) {
    const ctx = this.ctx;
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
