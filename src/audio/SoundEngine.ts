import { MixStateMap, SoundId } from '../types/audio';

interface TrackNodes {
  gainNode: GainNode;
  pannerNode: StereoPannerNode;
  cleanup: () => void;
}

/**
 * Procedural Web Audio API Engine for Soundscape Studio.
 * Synthesizes 14 seamless ambient soundscapes with per-track stereo panning,
 * optional spatial auto-drift, zero-click gain ramping, live FFT analysis,
 * and Kalimba/Music-Box harmonic synthesis for the Constellation Melody game.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private breathGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private tracks = new Map<SoundId, TrackNodes>();

  private pinkBuffer: AudioBuffer | null = null;
  private brownBuffer: AudioBuffer | null = null;
  private whiteBuffer: AudioBuffer | null = null;

  private currentMix: MixStateMap | null = null;
  private currentMasterVolume = 0.8;
  private isPlaying = false;
  private fadeInEndTime = 0;

  private driftRafId: number | null = null;
  private driftStartTime = performance.now();
  private panSubscribers = new Set<(livePans: Partial<Record<SoundId, number>>) => void>();

  private initContext() {
    if (this.ctx) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;

    this.breathGain = this.ctx.createGain();
    this.breathGain.gain.value = 1;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.84;

    this.masterGain.connect(this.breathGain);
    this.breathGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    this.prepareNoiseBuffers();
  }

  private prepareNoiseBuffers() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 6; // 6 seconds seamless stereo loop

    // White Noise (Stereo)
    this.whiteBuffer = this.ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = this.whiteBuffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.crossfadeLoop(data, Math.floor(sampleRate * 0.15));
    }

    // Pink Noise (Paul Kellet's refined filter, Stereo)
    this.pinkBuffer = this.ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = this.pinkBuffer.getChannelData(ch);
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0,
        b4 = 0,
        b5 = 0,
        b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.085;
        b6 = white * 0.115926;
      }
      this.crossfadeLoop(data, Math.floor(sampleRate * 0.2));
    }

    // Brown Noise (Warm low-end integration, Stereo)
    this.brownBuffer = this.ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = this.brownBuffer.getChannelData(ch);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.8;
      }
      this.crossfadeLoop(data, Math.floor(sampleRate * 0.25));
    }
  }

  private crossfadeLoop(data: Float32Array, fadeSamples: number) {
    const len = data.length;
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const head = data[i];
      const tail = data[len - fadeSamples + i];
      data[i] = head * t + tail * (1 - t);
    }
  }

  public async setPlaying(play: boolean, mix: MixStateMap, masterVolume: number) {
    const wasPlaying = this.isPlaying;
    this.currentMix = mix;
    this.currentMasterVolume = masterVolume;
    this.isPlaying = play;

    if (play) {
      this.initContext();
      const resumePromise =
        this.ctx && this.ctx.state === 'suspended' ? this.ctx.resume() : null;
      if (resumePromise) {
        await resumePromise;
      }

      if (this.ctx && this.masterGain && !wasPlaying) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(0.0001, now);
        this.masterGain.gain.linearRampToValueAtTime(
          Math.max(0.0001, masterVolume),
          now + 1.2
        );
        this.fadeInEndTime = now + 1.2;
      }

      this.syncMix(mix, masterVolume);
      this.startDriftLoop();
    } else if (this.ctx && this.masterGain) {
      this.fadeInEndTime = 0;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.08);
      this.stopDriftLoop();
    }
  }

  public syncMix(mix: MixStateMap, masterVolume: number) {
    this.currentMix = mix;
    this.currentMasterVolume = masterVolume;

    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    if (!this.isPlaying) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.06);
    } else if (now >= this.fadeInEndTime) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(masterVolume, now, 0.06);
    } else {
      // Preserve active 1.2s fade-in envelope while allowing live volume updates
      this.masterGain.gain.linearRampToValueAtTime(
        Math.max(0.0001, masterVolume),
        this.fadeInEndTime
      );
    }

    (Object.keys(mix) as SoundId[]).forEach((id) => {
      const trackState = mix[id];
      const existing = this.tracks.get(id);

      if (trackState.enabled && this.isPlaying) {
        if (!existing) {
          const nodes = this.createTrackGenerator(id);
          nodes.gainNode.gain.setValueAtTime(0.0001, now);
          nodes.gainNode.gain.setTargetAtTime(trackState.volume, now, 0.16);
          nodes.pannerNode.pan.setValueAtTime(trackState.pan, now);
          this.tracks.set(id, nodes);
        } else {
          existing.gainNode.gain.setTargetAtTime(trackState.volume, now, 0.06);
          if (!trackState.autoDrift) {
            existing.pannerNode.pan.setTargetAtTime(trackState.pan, now, 0.08);
          }
        }
      } else if (existing) {
        existing.gainNode.gain.setTargetAtTime(0, now, 0.08);
        if (!trackState.enabled) {
          window.setTimeout(() => {
            const latest = this.currentMix?.[id];
            if (!latest?.enabled) {
              const target = this.tracks.get(id);
              if (target) {
                target.cleanup();
                this.tracks.delete(id);
              }
            }
          }, 320);
        }
      }
    });
  }

  public fadeMasterOut(seconds: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(0, now + seconds);
  }

  public setBreathEnvelope(multiplier: number) {
    if (!this.ctx || !this.breathGain) return;
    const clamped = Math.max(0.45, Math.min(1.15, multiplier));
    const now = this.ctx.currentTime;
    this.breathGain.gain.setTargetAtTime(clamped, now, 0.25);
  }

  public playWishStarChime() {
    this.initContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const pan = this.ctx.createStereoPanner();
      osc.type = 'sine';
      osc.frequency.value = freq;
      pan.pan.value = -0.45 + idx * 0.22;

      const start = now + idx * 0.07;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.095, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.4);

      osc.connect(gain);
      gain.connect(pan);
      pan.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 2.5);
    });
  }

  public playCompletionChime() {
    this.initContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;

      const start = now + idx * 0.14;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.2);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 2.3);
    });
  }

  /**
   * Crystalline Kalimba / Music-Box Pentatonic Voice for Constellation Melody game.
   * Blends smoothly with background ambient sounds.
   */
  public playConstellationNote(
    freqHz: number,
    pan = 0,
    isConstellationComplete = false,
    isPerfect = false
  ) {
    this.initContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.75, Math.min(0.75, pan));
    panner.connect(this.ctx.destination);

    // Warm resonant Kalimba tine (fundamental + gentle 2nd octave bell shimmer)
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(isPerfect ? 4400 : 3800, now);
    lp.frequency.exponentialRampToValueAtTime(1400, now + 1.5);
    lp.connect(panner);

    const f1 = this.ctx.createOscillator();
    const f2 = this.ctx.createOscillator();
    const g1 = this.ctx.createGain();
    const g2 = this.ctx.createGain();

    f1.type = 'sine';
    f2.type = 'triangle';
    f1.frequency.value = freqHz;
    f2.frequency.value = freqHz * 2;

    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(isPerfect ? 0.25 : 0.21, now + 0.012);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);

    g2.gain.setValueAtTime(0.001, now);
    g2.gain.linearRampToValueAtTime(isPerfect ? 0.095 : 0.07, now + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);

    f1.connect(g1);
    f2.connect(g2);
    g1.connect(lp);
    g2.connect(lp);

    f1.start(now);
    f2.start(now);
    f1.stop(now + 2.0);
    f2.stop(now + 0.85);

    if (isPerfect && !isConstellationComplete) {
      const fifth = this.ctx.createOscillator();
      const fg = this.ctx.createGain();
      fifth.type = 'sine';
      fifth.frequency.value = freqHz * 1.5;
      fg.gain.setValueAtTime(0.001, now + 0.03);
      fg.gain.linearRampToValueAtTime(0.08, now + 0.06);
      fg.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
      fifth.connect(fg);
      fg.connect(panner);
      fifth.start(now + 0.03);
      fifth.stop(now + 1.25);
    }

    // Shimmering arpeggiated chord bloom when an entire constellation completes
    if (isConstellationComplete) {
      const chord = [freqHz * 0.5, freqHz * 1.25, freqHz * 1.5, freqHz * 2];
      chord.forEach((hz, idx) => {
        if (!this.ctx) return;
        const cOsc = this.ctx.createOscillator();
        const cGain = this.ctx.createGain();
        const cPan = this.ctx.createStereoPanner();
        cPan.pan.value = (idx - 1.5) * 0.35;
        cOsc.type = 'sine';
        cOsc.frequency.value = hz;

        const start = now + 0.09 + idx * 0.08;
        cGain.gain.setValueAtTime(0.001, start);
        cGain.gain.linearRampToValueAtTime(0.11, start + 0.04);
        cGain.gain.exponentialRampToValueAtTime(0.0001, start + 2.6);

        cOsc.connect(cGain);
        cGain.connect(cPan);
        cPan.connect(this.ctx.destination);
        cOsc.start(start);
        cOsc.stop(start + 2.7);
      });
    }
  }

  /**
   * Delicate two-note crystalline lock-on chime when the finder reticle spots a constellation.
   */
  public playConstellationLockOn(baseFreqHz = 587.33) {
    this.initContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const tones = [baseFreqHz, baseFreqHz * 1.5];
    tones.forEach((hz, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = hz;

      const t0 = now + idx * 0.065;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.055, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);

      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.6);
    });
  }

  /**
   * Gentle arpeggiated music-box harmony played when the 3D Armillary Sphere aligns to a constellation.
   */
  public playConstellationHarmony(freqs: number[]) {
    this.initContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const notes = freqs.slice(0, 5);
    notes.forEach((hz, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const shimmer = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const pan = this.ctx.createStereoPanner();

      osc.type = 'sine';
      shimmer.type = 'triangle';
      osc.frequency.value = hz;
      shimmer.frequency.value = hz * 2;
      pan.pan.value = ((idx / Math.max(1, notes.length - 1)) - 0.5) * 0.7;

      const t0 = now + idx * 0.095;
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.095, t0 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.2);

      const sGain = this.ctx.createGain();
      sGain.gain.setValueAtTime(0.001, t0);
      sGain.gain.linearRampToValueAtTime(0.028, t0 + 0.015);
      sGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.85);

      osc.connect(gain);
      shimmer.connect(sGain);
      sGain.connect(gain);
      gain.connect(pan);
      pan.connect(this.ctx.destination);

      osc.start(t0);
      shimmer.start(t0);
      osc.stop(t0 + 2.3);
      shimmer.stop(t0 + 0.9);
    });
  }

  public subscribeLivePan(cb: (livePans: Partial<Record<SoundId, number>>) => void) {
    this.panSubscribers.add(cb);
    return () => {
      this.panSubscribers.delete(cb);
    };
  }

  private startDriftLoop() {
    if (this.driftRafId !== null) return;
    const tick = () => {
      if (!this.isPlaying || !this.ctx || !this.currentMix) {
        this.driftRafId = null;
        return;
      }

      const elapsed = (performance.now() - this.driftStartTime) / 1000;
      const livePans: Partial<Record<SoundId, number>> = {};
      let hasDrift = false;

      (Object.keys(this.currentMix) as SoundId[]).forEach((id, index) => {
        const state = this.currentMix?.[id];
        const nodes = this.tracks.get(id);
        if (state?.enabled && state.autoDrift && nodes) {
          hasDrift = true;
          const speed = 0.22 + (index % 5) * 0.03;
          const wave = Math.sin(elapsed * speed + index * 1.3);
          const nextPan = Math.max(-0.9, Math.min(0.9, state.pan * 0.35 + wave * 0.65));
          nodes.pannerNode.pan.setTargetAtTime(nextPan, this.ctx!.currentTime, 0.08);
          livePans[id] = nextPan;
        }
      });

      if (hasDrift) {
        this.panSubscribers.forEach((cb) => cb(livePans));
      }

      this.driftRafId = requestAnimationFrame(tick);
    };
    this.driftRafId = requestAnimationFrame(tick);
  }

  private stopDriftLoop() {
    if (this.driftRafId !== null) {
      cancelAnimationFrame(this.driftRafId);
      this.driftRafId = null;
    }
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.isPlaying) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  private createTrackGenerator(id: SoundId): TrackNodes {
    const ctx = this.ctx!;
    const masterGain = this.masterGain!;

    const trackGain = ctx.createGain();
    const panner = ctx.createStereoPanner();
    trackGain.connect(panner);
    panner.connect(masterGain);

    const stopCallbacks: Array<() => void> = [];

    const spawnNoiseLoop = (buffer: AudioBuffer) => {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.start();
      stopCallbacks.push(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      });
      return src;
    };

    switch (id) {
      case 'rain': {
        const pink = spawnNoiseLoop(this.pinkBuffer!);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 320;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 2600;
        const bedGain = ctx.createGain();
        bedGain.gain.value = 0.72;

        pink.connect(hp);
        hp.connect(lp);
        lp.connect(bedGain);
        bedGain.connect(trackGain);

        const interval = window.setInterval(() => {
          if (!this.isPlaying || !this.currentMix?.rain.enabled) return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const dropGain = ctx.createGain();
          const dropPan = ctx.createStereoPanner();
          osc.type = 'sine';
          const baseFreq = 900 + Math.random() * 1400;
          osc.frequency.setValueAtTime(baseFreq, now);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.35, now + 0.045);

          dropPan.pan.value = Math.random() * 1.4 - 0.7;
          dropGain.gain.setValueAtTime(0, now);
          dropGain.gain.linearRampToValueAtTime(0.018 + Math.random() * 0.02, now + 0.006);
          dropGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

          osc.connect(dropGain);
          dropGain.connect(dropPan);
          dropPan.connect(trackGain);
          osc.start(now);
          osc.stop(now + 0.08);
        }, 160);

        stopCallbacks.push(() => window.clearInterval(interval));
        break;
      }

      case 'thunder': {
        const brown = spawnNoiseLoop(this.brownBuffer!);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 115;
        const rumbleGain = ctx.createGain();
        rumbleGain.gain.value = 0.35;

        brown.connect(lp);
        lp.connect(rumbleGain);
        rumbleGain.connect(trackGain);

        const triggerRumble = () => {
          if (!this.isPlaying || !this.currentMix?.thunder.enabled) return;
          const now = ctx.currentTime;
          rumbleGain.gain.cancelScheduledValues(now);
          rumbleGain.gain.setValueAtTime(rumbleGain.gain.value, now);
          rumbleGain.gain.linearRampToValueAtTime(1.15, now + 1.2 + Math.random() * 1.1);
          rumbleGain.gain.exponentialRampToValueAtTime(0.28, now + 5.5 + Math.random() * 2.5);
          lp.frequency.setTargetAtTime(185, now + 0.8, 0.7);
          lp.frequency.setTargetAtTime(105, now + 3.2, 1.5);
        };

        const timer = window.setInterval(triggerRumble, 9500);
        window.setTimeout(triggerRumble, 600);
        stopCallbacks.push(() => window.clearInterval(timer));
        break;
      }

      case 'waves': {
        const pink = spawnNoiseLoop(this.pinkBuffer!);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 550;

        const waveLfo = ctx.createOscillator();
        waveLfo.type = 'sine';
        waveLfo.frequency.value = 0.11;

        const lpMod = ctx.createGain();
        lpMod.gain.value = 480;
        waveLfo.connect(lpMod);
        lpMod.connect(lp.frequency);

        const ampMod = ctx.createGain();
        ampMod.gain.value = 0.34;
        waveLfo.connect(ampMod);

        const waveGain = ctx.createGain();
        waveGain.gain.value = 0.45;
        ampMod.connect(waveGain.gain);

        waveLfo.start();
        pink.connect(lp);
        lp.connect(waveGain);
        waveGain.connect(trackGain);

        stopCallbacks.push(() => {
          try {
            waveLfo.stop();
          } catch {
            // ignore
          }
        });
        break;
      }

      case 'wind': {
        const pink = spawnNoiseLoop(this.pinkBuffer!);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 420;
        bp.Q.value = 1.9;

        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.085;
        const freqMod = ctx.createGain();
        freqMod.gain.value = 230;
        lfo.connect(freqMod);
        freqMod.connect(bp.frequency);

        const gainLfo = ctx.createOscillator();
        gainLfo.frequency.value = 0.06;
        const gainDepth = ctx.createGain();
        gainDepth.gain.value = 0.22;

        const windGain = ctx.createGain();
        windGain.gain.value = 0.55;
        gainLfo.connect(gainDepth);
        gainDepth.connect(windGain.gain);

        lfo.start();
        gainLfo.start();
        pink.connect(bp);
        bp.connect(windGain);
        windGain.connect(trackGain);

        stopCallbacks.push(() => {
          try {
            lfo.stop();
            gainLfo.stop();
          } catch {
            // ignore
          }
        });
        break;
      }

      case 'stream': {
        // Babbling mountain brook with dual modulated bandpass ripples + water droplet pops
        const pink = spawnNoiseLoop(this.pinkBuffer!);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 920;
        bp.Q.value = 1.3;

        const rippleLfo = ctx.createOscillator();
        rippleLfo.frequency.value = 0.52;
        const rippleDepth = ctx.createGain();
        rippleDepth.gain.value = 340;
        rippleLfo.connect(rippleDepth);
        rippleDepth.connect(bp.frequency);
        rippleLfo.start();

        const streamGain = ctx.createGain();
        streamGain.gain.value = 0.62;
        pink.connect(bp);
        bp.connect(streamGain);
        streamGain.connect(trackGain);

        const bubbleTimer = window.setInterval(() => {
          if (!this.isPlaying || !this.currentMix?.stream.enabled) return;
          if (Math.random() > 0.55) return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const bGain = ctx.createGain();
          const base = 420 + Math.random() * 680;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(base, now);
          osc.frequency.exponentialRampToValueAtTime(base * 1.55, now + 0.055);
          bGain.gain.setValueAtTime(0, now);
          bGain.gain.linearRampToValueAtTime(0.022, now + 0.01);
          bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
          osc.connect(bGain);
          bGain.connect(trackGain);
          osc.start(now);
          osc.stop(now + 0.09);
        }, 210);

        stopCallbacks.push(() => {
          try {
            rippleLfo.stop();
          } catch {
            // ignore
          }
          window.clearInterval(bubbleTimer);
        });
        break;
      }

      case 'crickets': {
        // Gentle midnight meadow air + rhythmic stereo cricket chirps
        const pink = spawnNoiseLoop(this.pinkBuffer!);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 480;
        const airGain = ctx.createGain();
        airGain.gain.value = 0.14;
        pink.connect(lp);
        lp.connect(airGain);
        airGain.connect(trackGain);

        const chirpInterval = window.setInterval(() => {
          if (!this.isPlaying || !this.currentMix?.crickets.enabled) return;
          if (Math.random() > 0.72) return;

          const now = ctx.currentTime;
          const pulses = 3 + Math.floor(Math.random() * 2);
          const pitch = 4150 + Math.random() * 480;
          const cPan = ctx.createStereoPanner();
          cPan.pan.value = Math.random() * 1.3 - 0.65;
          cPan.connect(trackGain);

          for (let p = 0; p < pulses; p++) {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = pitch;
            const t0 = now + p * 0.055;
            g.gain.setValueAtTime(0, t0);
            g.gain.linearRampToValueAtTime(0.036, t0 + 0.008);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.042);
            osc.connect(g);
            g.connect(cPan);
            osc.start(t0);
            osc.stop(t0 + 0.048);
          }
        }, 780);

        stopCallbacks.push(() => window.clearInterval(chirpInterval));
        break;
      }

      case 'fireplace': {
        const brown = spawnNoiseLoop(this.brownBuffer!);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 260;
        const hearthGain = ctx.createGain();
        hearthGain.gain.value = 0.65;

        brown.connect(lp);
        lp.connect(hearthGain);
        hearthGain.connect(trackGain);

        const crackleInterval = window.setInterval(() => {
          if (!this.isPlaying || !this.currentMix?.fireplace.enabled) return;
          if (Math.random() > 0.65) return;

          const now = ctx.currentTime;
          const burst = ctx.createBufferSource();
          burst.buffer = this.whiteBuffer!;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1800 + Math.random() * 3000;
          bp.Q.value = 3.2;

          const burstGain = ctx.createGain();
          const peak = 0.08 + Math.random() * 0.22;
          const dur = 0.012 + Math.random() * 0.025;
          burstGain.gain.setValueAtTime(0, now);
          burstGain.gain.linearRampToValueAtTime(peak, now + 0.002);
          burstGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

          burst.connect(bp);
          bp.connect(burstGain);
          burstGain.connect(trackGain);
          burst.start(now, Math.random() * 4.5, dur + 0.01);
        }, 85);

        stopCallbacks.push(() => window.clearInterval(crackleInterval));
        break;
      }

      case 'cafe': {
        const pink1 = spawnNoiseLoop(this.pinkBuffer!);
        const bp1 = ctx.createBiquadFilter();
        bp1.type = 'bandpass';
        bp1.frequency.value = 620;
        bp1.Q.value = 0.85;

        const lp1 = ctx.createBiquadFilter();
        lp1.type = 'lowpass';
        lp1.frequency.value = 1750;

        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.18;
        const lfoDepth = ctx.createGain();
        lfoDepth.gain.value = 0.16;

        const cafeGain = ctx.createGain();
        cafeGain.gain.value = 0.58;

        lfo.connect(lfoDepth);
        lfoDepth.connect(cafeGain.gain);
        lfo.start();

        pink1.connect(bp1);
        bp1.connect(lp1);
        lp1.connect(cafeGain);
        cafeGain.connect(trackGain);

        const clinkInterval = window.setInterval(() => {
          if (!this.isPlaying || !this.currentMix?.cafe.enabled) return;
          if (Math.random() > 0.35) return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = 2400 + Math.random() * 1100;
          g.gain.setValueAtTime(0, now);
          g.gain.linearRampToValueAtTime(0.012, now + 0.004);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
          osc.connect(g);
          g.connect(trackGain);
          osc.start(now);
          osc.stop(now + 0.2);
        }, 3200);

        stopCallbacks.push(() => {
          try {
            lfo.stop();
          } catch {
            // ignore
          }
          window.clearInterval(clinkInterval);
        });
        break;
      }

      case 'train': {
        // Warm low cabin rumble + rhythmic "da-dum ... da-dum" sleeper rail joints
        const brown = spawnNoiseLoop(this.brownBuffer!);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 165;
        const cabinGain = ctx.createGain();
        cabinGain.gain.value = 0.65;
        brown.connect(lp);
        lp.connect(cabinGain);
        cabinGain.connect(trackGain);

        const clackPair = () => {
          if (!this.isPlaying || !this.currentMix?.train.enabled) return;
          const now = ctx.currentTime;
          [0, 0.19].forEach((offset, idx) => {
            const burst = ctx.createBufferSource();
            burst.buffer = this.brownBuffer!;
            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.value = idx === 0 ? 220 : 185;
            bp.Q.value = 1.6;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0, now + offset);
            g.gain.linearRampToValueAtTime(0.42, now + offset + 0.012);
            g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
            burst.connect(bp);
            bp.connect(g);
            g.connect(trackGain);
            burst.start(now + offset, Math.random() * 3, 0.14);
          });
        };

        const railTimer = window.setInterval(clackPair, 1150);
        stopCallbacks.push(() => window.clearInterval(railTimer));
        break;
      }

      case 'pencil': {
        // Crisp bandpassed paper-grain scribble bursts
        let strokeTick = 0;
        const writeTimer = window.setInterval(() => {
          if (!this.isPlaying || !this.currentMix?.pencil.enabled) return;
          strokeTick++;
          if (strokeTick % 7 === 0 || strokeTick % 8 === 0) return; // natural breath pause

          const now = ctx.currentTime;
          const src = ctx.createBufferSource();
          src.buffer = this.whiteBuffer!;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 2100 + Math.random() * 1400;
          bp.Q.value = 2.6;

          const g = ctx.createGain();
          const dur = 0.06 + Math.random() * 0.08;
          g.gain.setValueAtTime(0, now);
          g.gain.linearRampToValueAtTime(0.09 + Math.random() * 0.07, now + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

          src.connect(bp);
          bp.connect(g);
          g.connect(trackGain);
          src.start(now, Math.random() * 4, dur + 0.02);
        }, 145);

        stopCallbacks.push(() => window.clearInterval(writeTimer));
        break;
      }

      case 'clock': {
        // Warm wooden pendulum tick-tock every 1 second
        let isTick = true;
        const tickTimer = window.setInterval(() => {
          if (!this.isPlaying || !this.currentMix?.clock.enabled) return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const bp = ctx.createBiquadFilter();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(isTick ? 1150 : 880, now);
          osc.frequency.exponentialRampToValueAtTime(340, now + 0.028);

          bp.type = 'bandpass';
          bp.frequency.value = isTick ? 1400 : 1050;
          bp.Q.value = 2.4;

          g.gain.setValueAtTime(0, now);
          g.gain.linearRampToValueAtTime(0.24, now + 0.002);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

          osc.connect(bp);
          bp.connect(g);
          g.connect(trackGain);
          osc.start(now);
          osc.stop(now + 0.055);
          isTick = !isTick;
        }, 1000);

        stopCallbacks.push(() => window.clearInterval(tickTimer));
        break;
      }

      case 'vinyl': {
        // Warm turntable floor + authentic dusty needle crackle & surface pops
        const pink = spawnNoiseLoop(this.pinkBuffer!);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1600;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 5400;
        const floorGain = ctx.createGain();
        floorGain.gain.value = 0.085;
        pink.connect(hp);
        hp.connect(lp);
        lp.connect(floorGain);
        floorGain.connect(trackGain);

        const popTimer = window.setInterval(() => {
          if (!this.isPlaying || !this.currentMix?.vinyl.enabled) return;
          if (Math.random() > 0.58) return;
          const now = ctx.currentTime;
          const src = ctx.createBufferSource();
          src.buffer = this.whiteBuffer!;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 2800 + Math.random() * 3400;
          bp.Q.value = 3.5;

          const g = ctx.createGain();
          const dur = 0.006 + Math.random() * 0.012;
          g.gain.setValueAtTime(0, now);
          g.gain.linearRampToValueAtTime(0.08 + Math.random() * 0.14, now + 0.0015);
          g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

          src.connect(bp);
          bp.connect(g);
          g.connect(trackGain);
          src.start(now, Math.random() * 4.5, dur + 0.01);
        }, 115);

        stopCallbacks.push(() => window.clearInterval(popTimer));
        break;
      }

      case 'lofi': {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 820;
        lp.Q.value = 0.7;

        const chordBus = ctx.createGain();
        chordBus.gain.value = 0.4;
        chordBus.connect(lp);
        lp.connect(trackGain);

        const progression = [
          [174.61, 220.0, 261.63, 329.63],
          [164.81, 196.0, 246.94, 293.66],
          [146.83, 220.0, 261.63, 329.63],
          [130.81, 196.0, 246.94, 293.66],
        ];
        let step = 0;

        const playChord = () => {
          if (!this.isPlaying || !this.currentMix?.lofi.enabled) return;
          const now = ctx.currentTime;
          const notes = progression[step % progression.length];
          step++;

          notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const subOsc = ctx.createOscillator();
            const noteGain = ctx.createGain();

            osc.type = 'triangle';
            subOsc.type = 'sine';
            osc.frequency.value = freq;
            osc.detune.value = (Math.random() - 0.5) * 6;
            subOsc.frequency.value = freq * 1.0015;

            const wobble = ctx.createOscillator();
            const wobbleDepth = ctx.createGain();
            wobble.frequency.value = 0.35;
            wobbleDepth.gain.value = 2.2;
            wobble.connect(wobbleDepth);
            wobbleDepth.connect(osc.detune);
            wobble.start(now);
            wobble.stop(now + 4.3);

            const startOffset = idx * 0.055;
            noteGain.gain.setValueAtTime(0, now + startOffset);
            noteGain.gain.linearRampToValueAtTime(0.14, now + startOffset + 0.45);
            noteGain.gain.setTargetAtTime(0.08, now + startOffset + 1.4, 0.8);
            noteGain.gain.linearRampToValueAtTime(0.0001, now + 4.2);

            osc.connect(noteGain);
            subOsc.connect(noteGain);
            noteGain.connect(chordBus);

            osc.start(now + startOffset);
            subOsc.start(now + startOffset);
            osc.stop(now + 4.3);
            subOsc.stop(now + 4.3);
          });
        };

        playChord();
        const chordInterval = window.setInterval(playChord, 4000);
        stopCallbacks.push(() => window.clearInterval(chordInterval));
        break;
      }

      case 'brown': {
        const brown = spawnNoiseLoop(this.brownBuffer!);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 420;
        const g = ctx.createGain();
        g.gain.value = 0.72;

        brown.connect(lp);
        lp.connect(g);
        g.connect(trackGain);
        break;
      }
    }

    return {
      gainNode: trackGain,
      pannerNode: panner,
      cleanup: () => {
        stopCallbacks.forEach((fn) => fn());
        try {
          trackGain.disconnect();
          panner.disconnect();
        } catch {
          // ignore
        }
      },
    };
  }

  public dispose() {
    this.stopDriftLoop();
    this.tracks.forEach((node) => node.cleanup());
    this.tracks.clear();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const soundEngine = new SoundEngine();
