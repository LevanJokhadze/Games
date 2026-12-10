// @ts-nocheck
// Ported from the uploaded georgian_joker_3d_2002.tsx: a synthesized lo-fi street beat for the
// garage (no audio files) and a few prop sounds. Music starts only when asked for (startMusic).
export class GarageAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.echoSend = null;
    this.isMuted = false;
    this.volumes = { master: 0.75, music: 0.55, sfx: 0.8 };
    this.musicTimer = null;
    this.step = 0;
    this.isPlayingMusic = false;
    this.trackIndex = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volumes.master;
    this.masterGain.connect(this.ctx.destination);

    // Boombox speaker cabinet filter (warm low-end + nostalgic cassette midrange)
    this.boomboxFilter = this.ctx.createBiquadFilter();
    this.boomboxFilter.type = 'lowpass';
    this.boomboxFilter.frequency.value = 3800;
    this.boomboxFilter.Q.value = 0.65;

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0;
    this.musicGain.connect(this.boomboxFilter);
    this.boomboxFilter.connect(this.masterGain);

    // Atmospheric tape delay for the melancholic piano/synth leads
    const delay = this.ctx.createDelay(1.0);
    delay.delayTime.value = 0.34;
    const delayFeedback = this.ctx.createGain();
    delayFeedback.gain.value = 0.32;
    const delayFilter = this.ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1600;

    this.echoSend = this.ctx.createGain();
    this.echoSend.gain.value = 0.38;

    this.echoSend.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delay);
    delayFilter.connect(this.musicGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.volumes.sfx;
    this.sfxGain.connect(this.masterGain);

    this.hiss = this.startTapeHiss();
  }

  startMusic() {
    this.init();
    if (!this.ctx) return;
    this.musicGain.gain.setTargetAtTime(this.volumes.music, this.ctx.currentTime, 0.3);
    this.startBoomboxLoop();
  }

  stopMusic() {
    this.isPlayingMusic = false;
    if (this.musicTimer) clearTimeout(this.musicTimer);
    this.musicTimer = null;
    if (this.ctx) this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
  }

  setVolumes(vols, muted) {
    this.volumes = { ...this.volumes, ...vols };
    this.isMuted = muted;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volumes.master, now, 0.05);
    this.musicGain.gain.setTargetAtTime(this.volumes.music, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(this.volumes.sfx, now, 0.05);
  }

  startTapeHiss() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.011;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 3200;
    filter.Q.value = 0.8;

    const hissGain = this.ctx.createGain();
    hissGain.gain.value = 0.14;

    noise.connect(filter);
    filter.connect(hissGain);
    hissGain.connect(this.musicGain);
    noise.start();
  }

  // Deep Rolling 808 Sub-Bass 
  play808Bass(freq, time, duration = 0.65, velocity = 0.34, glideFreq = null) {
    if (!this.ctx || !freq) return;
    const subOsc = this.ctx.createOscillator();
    const warmOsc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    subOsc.type = 'sine';
    warmOsc.type = 'triangle';

    // Slight initial pitch drop for 808 weight
    subOsc.frequency.setValueAtTime(freq * 1.15, time);
    subOsc.frequency.exponentialRampToValueAtTime(freq, time + 0.035);
    warmOsc.frequency.setValueAtTime(freq * 1.15, time);
    warmOsc.frequency.exponentialRampToValueAtTime(freq, time + 0.035);

    if (glideFreq) {
      subOsc.frequency.linearRampToValueAtTime(glideFreq, time + duration * 0.85);
      warmOsc.frequency.linearRampToValueAtTime(glideFreq, time + duration * 0.85);
    }

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(190, time);
    lp.Q.value = 1.2;

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(velocity, time + 0.02);
    env.gain.setValueAtTime(velocity * 0.88, time + duration * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    subOsc.connect(lp);
    warmOsc.connect(lp);
    lp.connect(env);
    env.connect(this.musicGain);

    subOsc.start(time);
    warmOsc.start(time);
    subOsc.stop(time + duration + 0.04);
    warmOsc.stop(time + duration + 0.04);
  }

  // Melancholic Minor Piano / Dark Rhodes Keys
  playMelancholicKeys(freq, time, duration = 0.55, velocity = 0.14) {
    if (!this.ctx || !freq) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.003, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.2, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.35), time + duration);
    filter.Q.value = 1.1;

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(velocity, time + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);
    if (this.echoSend) env.connect(this.echoSend);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.05);
    osc2.stop(time + duration + 0.05);
  }

  // Dark Street Pad Chord
  playDarkPadChord(freqs, time, duration = 1.3, velocity = 0.055) {
    if (!this.ctx || !freqs || freqs.length === 0) return;
    freqs.forEach((f) => {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, time);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(680, time);
      lp.Q.value = 0.9;

      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(velocity, time + 0.14);
      env.gain.setValueAtTime(velocity * 0.85, time + duration * 0.7);
      env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(lp);
      lp.connect(env);
      env.connect(this.musicGain);

      osc.start(time);
      osc.stop(time + duration + 0.06);
    });
  }

  // Punchy Hip-Hop / Hookah-Rap Drum Kit (Kick, Snare/Rim, Hi-Hat)
  playHipHopDrum(type, time, velocity = 0.28) {
    if (!this.ctx) return;

    if (type === 'kick') {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);

      env.gain.setValueAtTime(0.001, time);
      env.gain.linearRampToValueAtTime(velocity * 1.25, time + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);

      osc.connect(env);
      env.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + 0.24);
    } else if (type === 'snare') {
      // Crisp layered snare + rim crack
      const len = Math.floor(this.ctx.sampleRate * 0.14);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.9);
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;

      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 1650;
      hp.Q.value = 1.1;

      const nEnv = this.ctx.createGain();
      nEnv.gain.setValueAtTime(velocity * 0.9, time);
      nEnv.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

      noise.connect(hp);
      hp.connect(nEnv);
      nEnv.connect(this.musicGain);
      if (this.echoSend) nEnv.connect(this.echoSend);
      noise.start(time);

      // Snare body snap
      const body = this.ctx.createOscillator();
      const bEnv = this.ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(210, time);
      body.frequency.exponentialRampToValueAtTime(95, time + 0.07);
      bEnv.gain.setValueAtTime(velocity * 0.65, time);
      bEnv.gain.exponentialRampToValueAtTime(0.001, time + 0.075);
      body.connect(bEnv);
      bEnv.connect(this.musicGain);
      body.start(time);
      body.stop(time + 0.08);
    } else if (type === 'hat' || type === 'openhat') {
      const dur = type === 'openhat' ? 0.16 : 0.042;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, type === 'openhat' ? 1.5 : 3.2);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6800;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(velocity * (type === 'openhat' ? 0.42 : 0.32), time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      src.connect(hp);
      hp.connect(env);
      env.connect(this.musicGain);
      src.start(time);
    }
  }

  startBoomboxLoop() {
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;

    // 3 beats (16-step patterns at ~86-92 BPM)
    const tracks = [
      // Track 0: (D Minor, 90 BPM)
      {
        stepMs: 166,
        bars: [
          {
            // Dm
            chord: [146.83, 174.61, 220.0],
            bass: [73.42, null, null, null, null, null, 73.42, null, null, null, 87.31, null, null, null, null, null],
            drums: ['kick', null, 'hat', null, 'snare', null, 'hat', 'kick', 'kick', null, 'hat', null, 'snare', null, 'hat', 'hat'],
            keys: [587.33, null, 698.46, null, 880.0, null, 783.99, null, 698.46, null, 659.25, null, 587.33, null, 440.0, null]
          },
          {
            // Bb
            chord: [116.54, 146.83, 174.61],
            bass: [58.27, null, null, null, null, null, 58.27, null, null, null, 65.41, null, null, null, null, null],
            drums: ['kick', null, 'hat', null, 'snare', null, 'hat', null, 'kick', 'kick', 'hat', null, 'snare', null, 'openhat', null],
            keys: [466.16, null, 587.33, null, 698.46, null, 659.25, null, 587.33, null, 523.25, null, 466.16, null, 440.0, null]
          },
          {
            // Gm
            chord: [98.0, 116.54, 146.83],
            bass: [49.0, null, null, null, null, null, 49.0, null, null, null, 58.27, null, null, null, null, null],
            drums: ['kick', null, 'hat', null, 'snare', null, 'hat', 'kick', 'kick', null, 'hat', null, 'snare', null, 'hat', 'hat'],
            keys: [392.0, null, 466.16, null, 587.33, null, 523.25, null, 466.16, null, 440.0, null, 392.0, null, 349.23, null]
          },
          {
            // A7 -> Dm turnaround
            chord: [110.0, 138.59, 164.81],
            bass: [55.0, null, null, null, null, null, 55.0, null, null, null, 65.41, null, 73.42, null, null, null],
            drums: ['kick', null, 'hat', null, 'snare', null, 'hat', null, 'kick', null, 'hat', 'hat', 'snare', 'hat', 'hat', 'openhat'],
            keys: [440.0, null, 554.37, null, 659.25, null, 587.33, null, 554.37, null, 493.88, null, 440.0, null, null, null]
          }
        ]
      },
      // Track 1: (F Minor, 86 BPM)
      {
        stepMs: 174,
        bars: [
          {
            // Fm
            chord: [174.61, 207.65, 261.63],
            bass: [43.65, null, null, null, null, null, null, 43.65, null, null, 51.91, null, null, null, null, null],
            drums: ['kick', null, 'hat', 'hat', 'snare', null, 'hat', null, 'kick', null, 'hat', null, 'snare', null, 'hat', null],
            keys: [349.23, null, 415.3, null, 523.25, null, 466.16, null, 415.3, null, 392.0, null, 349.23, null, null, null]
          },
          {
            // Db
            chord: [138.59, 174.61, 207.65],
            bass: [69.3, null, null, null, null, null, null, 69.3, null, null, 65.41, null, null, null, null, null],
            drums: ['kick', null, 'hat', null, 'snare', null, 'hat', 'kick', 'kick', null, 'hat', 'hat', 'snare', null, 'openhat', null],
            keys: [277.18, null, 349.23, null, 415.3, null, 392.0, null, 349.23, null, 311.13, null, 277.18, null, null, null]
          },
          {
            // Bbm
            chord: [116.54, 138.59, 174.61],
            bass: [58.27, null, null, null, null, null, null, 58.27, null, null, 51.91, null, null, null, null, null],
            drums: ['kick', null, 'hat', 'hat', 'snare', null, 'hat', null, 'kick', null, 'hat', null, 'snare', null, 'hat', null],
            keys: [233.08, null, 277.18, null, 349.23, null, 311.13, null, 277.18, null, 261.63, null, 233.08, null, null, null]
          },
          {
            // C7
            chord: [130.81, 164.81, 196.0],
            bass: [65.41, null, null, null, null, null, 65.41, null, null, null, 49.0, null, null, null, null, null],
            drums: ['kick', null, 'hat', null, 'snare', null, 'hat', 'kick', 'kick', 'kick', 'hat', 'hat', 'snare', 'hat', 'hat', 'openhat'],
            keys: [261.63, null, 329.63, null, 392.0, null, 349.23, null, 329.63, null, 293.66, null, 261.63, null, null, null]
          }
        ]
      },
      // Track 2: (C Minor, 92 BPM)
      {
        stepMs: 163,
        bars: [
          {
            // Cm
            chord: [130.81, 155.56, 196.0],
            bass: [65.41, null, null, null, null, null, 65.41, null, null, null, 77.78, null, null, null, null, null],
            drums: ['kick', null, 'hat', null, 'snare', null, 'hat', null, 'kick', null, 'hat', null, 'snare', null, 'hat', 'hat'],
            keys: [783.99, null, null, 622.25, null, 587.33, null, 523.25, null, 493.88, null, 523.25, null, null, null, null]
          },
          {
            // Ab
            chord: [103.83, 130.81, 155.56],
            bass: [51.91, null, null, null, null, null, 51.91, null, null, null, 58.27, null, null, null, null, null],
            drums: ['kick', null, 'hat', null, 'snare', null, 'hat', 'kick', 'kick', null, 'hat', null, 'snare', null, 'openhat', null],
            keys: [622.25, null, null, 523.25, null, 466.16, null, 415.3, null, 392.0, null, 415.3, null, null, null, null]
          },
          {
            // Fm
            chord: [87.31, 103.83, 130.81],
            bass: [43.65, null, null, null, null, null, 43.65, null, null, null, 51.91, null, null, null, null, null],
            drums: ['kick', null, 'hat', null, 'snare', null, 'hat', null, 'kick', null, 'hat', null, 'snare', null, 'hat', 'hat'],
            keys: [523.25, null, null, 415.3, null, 392.0, null, 349.23, null, 311.13, null, 349.23, null, null, null, null]
          },
          {
            // G
            chord: [98.0, 123.47, 146.83],
            bass: [49.0, null, null, null, null, null, 49.0, null, null, null, 58.27, null, 65.41, null, null, null],
            drums: ['kick', null, 'hat', null, 'snare', null, 'hat', 'kick', 'kick', null, 'hat', 'hat', 'snare', 'hat', 'hat', 'openhat'],
            keys: [587.33, null, null, 493.88, null, 440.0, null, 392.0, null, 440.0, null, 493.88, null, null, null, null]
          }
        ]
      }
    ];

    const runStep = () => {
      if (!this.isPlayingMusic) return;
      const track = tracks[this.trackIndex % tracks.length];
      if (this.ctx && this.ctx.state === 'running') {
        const now = this.ctx.currentTime + 0.02;
        const bar = track.bars[Math.floor(this.step / 16) % track.bars.length];
        const beat = this.step % 16;

        if (beat === 0 && bar.chord) {
          this.playDarkPadChord(bar.chord, now, (track.stepMs / 1000) * 15, 0.048);
        }

        const bassNote = bar.bass[beat];
        if (bassNote) {
          this.play808Bass(bassNote, now, (track.stepMs / 1000) * 5.5, 0.34);
        }

        const drumHit = bar.drums[beat];
        if (drumHit) {
          this.playHipHopDrum(drumHit, now, drumHit === 'kick' ? 0.32 : 0.24);
        }

        const keyNote = bar.keys[beat];
        if (keyNote) {
          this.playMelancholicKeys(keyNote, now, (track.stepMs / 1000) * 3.8, 0.14);
        }

        this.step++;
      }
      this.musicTimer = setTimeout(runStep, track.stepMs);
    };

    runStep();
  }

  switchCassetteTrack(idx) {
    this.init();
    this.trackIndex = idx;
    this.step = 0;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.045);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playCardFlick(heavy = false) {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const len = Math.floor(this.ctx.sampleRate * (heavy ? 0.085 : 0.05));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(heavy ? 1350 : 2100, now);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.42 : 0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.085 : 0.05));

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);

    if (heavy) {
      const thud = this.ctx.createOscillator();
      const tGain = this.ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(145, now);
      thud.frequency.exponentialRampToValueAtTime(48, now + 0.09);
      tGain.gain.setValueAtTime(0.32, now);
      tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      thud.connect(tGain);
      tGain.connect(this.sfxGain);
      thud.start(now);
      thud.stop(now + 0.1);
    }
  }

  playBidTick() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playJokerSlam() {
    this.init();
    if (!this.ctx) return;
    this.playCardFlick(true);
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.36);
    subGain.gain.setValueAtTime(0.65, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.4);

    [587.33, 880, 1174.66].forEach((freq, idx) => {
      const shimmer = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      shimmer.type = 'triangle';
      shimmer.frequency.setValueAtTime(freq, now + idx * 0.025);
      sGain.gain.setValueAtTime(0.14, now + idx * 0.025);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.025 + 0.35);
      shimmer.connect(sGain);
      sGain.connect(this.sfxGain);
      shimmer.start(now + idx * 0.025);
      shimmer.stop(now + idx * 0.025 + 0.38);
    });
  }

  playGlassClink() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [2240, 3180, 4420].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.015);
      gain.gain.setValueAtTime(0.14 / (idx + 1), now + idx * 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.015 + 0.48);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.015);
      osc.stop(now + idx * 0.015 + 0.5);
    });
  }

  playKhishtiStamp() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.28);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);

    gain.gain.setValueAtTime(0.65, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.34);

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(98, now + 0.04);
    sub.frequency.linearRampToValueAtTime(65, now + 0.38);
    subGain.gain.setValueAtTime(0.35, now + 0.04);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now + 0.04);
    sub.stop(now + 0.42);
  }

  playPremiaFanfare() {
    this.init();
    if (!this.ctx) return;
    this.playGlassClink();
    const now = this.ctx.currentTime;
    const chord = [293.66, 369.99, 440.0, 587.33, 739.99];
    chord.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.065);
      g.gain.setValueAtTime(0.18, now + idx * 0.065);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.065 + 0.65);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.68);
    });
  }

  playTrickWin(isPlayer) {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = isPlayer ? [330, 440, 554.37] : [261.63, 220];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.07);
      gain.gain.setValueAtTime(0.18, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.3);
    });
  }

  playPowerFlicker(isOff = true) {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Electric relay clunk + transformer hum drop/surge
    const clunk = this.ctx.createOscillator();
    const cGain = this.ctx.createGain();
    clunk.type = 'square';
    clunk.frequency.setValueAtTime(isOff ? 160 : 95, now);
    clunk.frequency.exponentialRampToValueAtTime(isOff ? 38 : 210, now + 0.07);
    cGain.gain.setValueAtTime(0.34, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    clunk.connect(cGain);
    cGain.connect(this.sfxGain);
    clunk.start(now);
    clunk.stop(now + 0.09);

    if (isOff) {
      // Brief 50Hz mains sputter buzz
      const buzz = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      buzz.type = 'sawtooth';
      buzz.frequency.setValueAtTime(100, now);
      buzz.frequency.linearRampToValueAtTime(48, now + 0.24);
      bGain.gain.setValueAtTime(0.16, now);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      buzz.connect(bGain);
      bGain.connect(this.sfxGain);
      buzz.start(now);
      buzz.stop(now + 0.28);
    }
  }

  playGarageDoorRattle() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.72;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);

    for (let i = 0; i < len; i++) {
      const t = i / this.ctx.sampleRate;
      const rattleMod = 0.45 + 0.55 * Math.abs(Math.sin(t * 46));
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * rattleMod * env;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(320, now);
    bp.frequency.linearRampToValueAtTime(480, now + dur);
    bp.Q.value = 3.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
  }

  playCatMeow() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.linearRampToValueAtTime(760, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(410, now + 0.46);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.Q.value = 2.4;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  // კლასიკური თბილისური კაკუნი მაგიდაზე (პატივისცემის ან პასის ნიშნად)
  playTableKnock() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.13].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 128 : 114, now + offset);
      osc.frequency.exponentialRampToValueAtTime(42, now + offset + 0.085);

      gain.gain.setValueAtTime(0.45, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.095);
    });
  }

  // სანთებელას გაკვრა და სიგარეტის ნაფაზი
  playLighterPuff() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // ლითონის სანთებელას წკაპუნი
    const clickOsc = this.ctx.createOscillator();
    const cGain = this.ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(2400, now);
    clickOsc.frequency.exponentialRampToValueAtTime(620, now + 0.035);
    cGain.gain.setValueAtTime(0.28, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    clickOsc.connect(cGain);
    cGain.connect(this.sfxGain);
    clickOsc.start(now);
    clickOsc.stop(now + 0.045);

    // რბილი კვამლის ამოსუნთქვა
    const len = Math.floor(this.ctx.sampleRate * 0.36);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(750, now + 0.06);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.14, now + 0.06);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now + 0.06);
  }

  // ეზოს კატის კრუტუნი მოფერებისას
  playCatPurr() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const mainGain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(68, now);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(24, now);
    lfoGain.gain.setValueAtTime(0.08, now);

    mainGain.gain.setValueAtTime(0.001, now);
    mainGain.gain.linearRampToValueAtTime(0.16, now + 0.12);
    mainGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);

    lfo.connect(lfoGain);
    lfoGain.connect(mainGain.gain);
    osc.connect(mainGain);
    mainGain.connect(this.sfxGain);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.78);
    lfo.stop(now + 0.78);
  }

  dispose() {
    this.stopMusic();
    if (this.ctx) this.ctx.close();
    this.ctx = null;
  }
}


