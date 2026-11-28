import { TractionType } from '../types/simulation';

export class LocoAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private tractionGain: GainNode | null = null;
  private tractionFilter: BiquadFilterNode | null = null;
  private tractionOsc1: OscillatorNode | null = null;
  private tractionOsc2: OscillatorNode | null = null;
  private tractionOsc3: OscillatorNode | null = null;
  private dieselSubGain: GainNode | null = null;
  private dieselLfo: OscillatorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private hornNodes: { oscs: OscillatorNode[]; gain: GainNode } | null = null;
  private enabled = true;
  private tractionMode: TractionType = 'electric';
  private lastRailJointIndex = 0;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(enabled ? 0.42 : 0.0, this.ctx.currentTime, 0.06);
    }
  }

  public setTractionMode(mode: TractionType) {
    this.tractionMode = mode;
    if (this.ctx && this.tractionFilter) {
      const cutoff = mode === 'diesel' ? 280 : 620;
      this.tractionFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.12);
    }
  }

  public unlock() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.42 : 0.0;
      this.masterGain.connect(this.ctx.destination);

      // Build white noise buffer for pneumatic hiss & rail-joint clacks
      const sr = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, sr * 1.5, sr);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Traction Motor / Prime Mover Harmonic Bank
      this.tractionGain = this.ctx.createGain();
      this.tractionGain.gain.value = 0.0;

      this.tractionFilter = this.ctx.createBiquadFilter();
      this.tractionFilter.type = 'lowpass';
      this.tractionFilter.frequency.value = this.tractionMode === 'diesel' ? 280 : 620;
      this.tractionGain.connect(this.tractionFilter);
      this.tractionFilter.connect(this.masterGain);

      this.tractionOsc1 = this.ctx.createOscillator();
      this.tractionOsc1.type = 'sawtooth';
      this.tractionOsc1.frequency.value = 55;

      this.tractionOsc2 = this.ctx.createOscillator();
      this.tractionOsc2.type = 'triangle';
      this.tractionOsc2.frequency.value = 110;

      this.tractionOsc3 = this.ctx.createOscillator();
      this.tractionOsc3.type = 'sine';
      this.tractionOsc3.frequency.value = 220;

      // Diesel prime mover rhythmic chug modulation
      this.dieselSubGain = this.ctx.createGain();
      this.dieselSubGain.gain.value = 0.0;
      this.dieselLfo = this.ctx.createOscillator();
      this.dieselLfo.type = 'sine';
      this.dieselLfo.frequency.value = 9;
      this.dieselLfo.connect(this.dieselSubGain);
      this.dieselSubGain.connect(this.tractionGain.gain);

      const g1 = this.ctx.createGain();
      g1.gain.value = 0.14;
      const g2 = this.ctx.createGain();
      g2.gain.value = 0.09;
      const g3 = this.ctx.createGain();
      g3.gain.value = 0.04;

      this.tractionOsc1.connect(g1).connect(this.tractionGain);
      this.tractionOsc2.connect(g2).connect(this.tractionGain);
      this.tractionOsc3.connect(g3).connect(this.tractionGain);

      this.tractionOsc1.start();
      this.tractionOsc2.start();
      this.tractionOsc3.start();
      this.dieselLfo.start();
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public updateMotion(absSpeedKmh: number, distanceMeters: number, pantographRaised: boolean) {
    if (
      !this.ctx ||
      !this.tractionGain ||
      !this.tractionOsc1 ||
      !this.tractionOsc2 ||
      !this.tractionOsc3 ||
      !this.dieselLfo ||
      !this.dieselSubGain
    ) {
      return;
    }

    const now = this.ctx.currentTime;
    const speedRatio = Math.min(absSpeedKmh / 160, 1);

    if (this.tractionMode === 'diesel') {
      // Deep turbocharged EMD/ALCO diesel prime mover rumble & notch step-up
      const notch = Math.min(8, Math.floor(absSpeedKmh / 18));
      const baseFreq = 32 + notch * 4.5 + speedRatio * 18;
      this.tractionOsc1.frequency.setTargetAtTime(baseFreq, now, 0.1);
      this.tractionOsc2.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.1);
      this.tractionOsc3.frequency.setTargetAtTime(baseFreq * 3.0, now, 0.1);

      this.dieselLfo.frequency.setTargetAtTime(6 + notch * 1.6, now, 0.12);
      this.dieselSubGain.gain.setTargetAtTime(0.03 + speedRatio * 0.05, now, 0.12);

      const targetGain = 0.12 + speedRatio * 0.22;
      this.tractionGain.gain.setTargetAtTime(targetGain, now, 0.12);
    } else {
      this.dieselSubGain.gain.setTargetAtTime(0.0, now, 0.1);
      const baseFreq = 48 + speedRatio * 145;
      const stepShift = absSpeedKmh > 5 && absSpeedKmh < 35 ? Math.floor(absSpeedKmh / 6) * 14 : 0;

      this.tractionOsc1.frequency.setTargetAtTime(baseFreq, now, 0.08);
      this.tractionOsc2.frequency.setTargetAtTime(baseFreq * 2 + stepShift, now, 0.08);
      this.tractionOsc3.frequency.setTargetAtTime(baseFreq * 4.5 + stepShift * 1.5, now, 0.08);

      const targetGain = pantographRaised ? 0.04 + speedRatio * 0.24 : speedRatio * 0.1;
      this.tractionGain.gain.setTargetAtTime(targetGain, now, 0.1);
    }

    // Rhythmic Rail-Joint Clack ("tud-tud") every 13 meters of rail length
    const railLength = 13.0;
    const jointIndex = Math.floor(Math.abs(distanceMeters) / railLength);
    if (jointIndex !== this.lastRailJointIndex && absSpeedKmh > 4) {
      this.lastRailJointIndex = jointIndex;
      this.triggerRailClack(absSpeedKmh);
    }
  }

  private triggerRailClack(speedKmh: number) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || !this.enabled) return;
    const vol = Math.min(0.28, 0.05 + (speedKmh / 160) * 0.22);

    const gap = Math.max(0.055, Math.min(0.22, 2.2 / Math.max(speedKmh / 3.6, 2)));
    for (const offset of [0, gap]) {
      const t = this.ctx.currentTime + offset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(118, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.065);

      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

      osc.connect(gain).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.075);
    }
  }

  public startHorn() {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.hornNodes) return;

    const now = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.45, now + 0.07);

    // Distinct chords: Electric dual-tone vs Diesel deep multi-chime
    const freqs =
      this.tractionMode === 'diesel'
        ? [277.18, 349.23, 415.3]
        : [369.99, 466.16, 372.2];

    const oscs = freqs.map((f) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = f;

      const filter = this.ctx!.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = f * 1.8;
      filter.Q.value = 1.4;

      osc.connect(filter).connect(gain);
      osc.start(now);
      return osc;
    });

    gain.connect(this.masterGain);
    this.hornNodes = { oscs, gain };
  }

  public stopHorn() {
    if (!this.ctx || !this.hornNodes) return;
    const { oscs, gain } = this.hornNodes;
    const now = this.ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.001), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    oscs.forEach((o) => o.stop(now + 0.18));
    this.hornNodes = null;
  }

  public triggerPneumaticHiss() {
    this.unlock();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || !this.enabled) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3200, now);
    bp.Q.value = 0.9;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    src.connect(bp).connect(gain).connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.45);
  }

  public dispose() {
    this.stopHorn();
    try {
      this.tractionOsc1?.stop();
      this.tractionOsc2?.stop();
      this.tractionOsc3?.stop();
      this.dieselLfo?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore already-closed AudioContext errors
    }
    this.ctx = null;
  }
}
