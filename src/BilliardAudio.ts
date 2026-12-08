import type { AudioCue } from './shotAudio';

/** Procedural cue, resin-ball, cushion and cloth sounds; no external recordings. */
export default class BilliardAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private rolling: { source: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode } | null = null;
  private impacts = new Map<string, AudioBuffer>();
  private sources = new Set<AudioBufferSourceNode>();
  private enabled = true;
  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) this.stop();
    if (this.master && this.context) this.master.gain.setTargetAtTime(enabled ? .65 : 0, this.context.currentTime, .008);
  }
  unlock() {
    if (!this.enabled) return;
    try {
      if (!this.context) {
        const Constructor = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Constructor) return;
        const context = new Constructor();
        this.context = context;
        const master = context.createGain(), limiter = context.createDynamicsCompressor();
        master.gain.value = .65;
        limiter.threshold.value = -10; limiter.knee.value = 8; limiter.ratio.value = 8; limiter.attack.value = .002; limiter.release.value = .12;
        master.connect(limiter); limiter.connect(context.destination); this.master = master;
        const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate), data = noise.getChannelData(0);
        let previous = 0;
        for (let i = 0; i < data.length; i++) { previous = previous * .45 + (Math.random() * 2 - 1) * .55; data[i] = previous; }
        this.noise = noise;
      }
      if (this.context.state === 'suspended') void this.context.resume().catch(() => {});
    } catch { /* Audio support must not interrupt practicing. */ }
  }
  play(cue: AudioCue) {
    const context = this.context;
    if (!this.enabled || !context || context.state !== 'running' || !this.master) return;
    const at = context.currentTime + cue.delay;
    const source = context.createBufferSource(), gain = context.createGain();
    this.sources.add(source);
    source.onended = () => { this.sources.delete(source); source.disconnect(); gain.disconnect(); };
    if (cue.kind === 'stroke') {
      source.buffer = this.noise;
      const filter = context.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 1800; filter.Q.value = .45;
      source.connect(filter); filter.connect(gain); gain.connect(this.master);
      gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(.028 * cue.intensity, at + .022); gain.gain.exponentialRampToValueAtTime(.0001, at + .095);
      source.onended = () => { this.sources.delete(source); source.disconnect(); filter.disconnect(); gain.disconnect(); };
      source.start(at, .5, .1);
    } else {
      source.buffer = this.impactBuffer(cue.kind);
      source.playbackRate.value = .94 + cue.intensity * .12;
      gain.gain.value = (.14 + cue.intensity * .4) * (cue.kind === 'cushion' ? .65 : 1);
      source.connect(gain); gain.connect(this.master); source.start(at);
    }
  }
  private impactBuffer(kind: 'cue' | 'ball' | 'cushion') {
    const cached = this.impacts.get(kind); if (cached) return cached;
    const context = this.context!, length = kind === 'ball' ? .075 : .095;
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * length), context.sampleRate), data = buffer.getChannelData(0);
    // A brief hard contact over a damped low/mid body; avoid a ringing bell-like top end.
    const frequencies = kind === 'ball' ? [540, 1140, 2380, 4200] : kind === 'cue' ? [180, 440, 960, 2100] : [90, 190, 410, 850];
    const weights = kind === 'ball' ? [.50, .28, .15, .07] : kind === 'cue' ? [.57, .27, .11, .05] : [.6, .23, .12, .05];
    let transient = 0;
    for (let i = 0; i < data.length; i++) {
      const time = i / context.sampleRate;
      const body = frequencies.reduce((sum, frequency, j) => sum + Math.sin(2 * Math.PI * frequency * time) * Math.exp(-time * (42 + j * 52)) * weights[j], 0);
      transient = transient * .25 + (Math.random() * 2 - 1) * .75;
      const click = transient * Math.exp(-time * (kind === 'cushion' ? 900 : 1900)) * (kind === 'ball' ? .18 : .12);
      data[i] = (body + click) * Math.min(1, time / .0007) * Math.min(1, (length - time) / .015);
    }
    this.impacts.set(kind, buffer); return buffer;
  }
  roll(level: number, speed: number) {
    const context = this.context;
    if (!this.enabled || !context || context.state !== 'running' || !this.master || !this.noise) return;
    if (!this.rolling && level > .025) {
      const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain();
      source.buffer = this.noise; source.loop = true; filter.type = 'lowpass'; filter.frequency.value = 620; filter.Q.value = .45; gain.gain.value = 0;
      source.connect(filter); filter.connect(gain); gain.connect(this.master); source.start();
      this.rolling = { source, filter, gain };
    }
    const loop = this.rolling; if (!loop) return;
    loop.gain.gain.setTargetAtTime(level < .025 ? 0 : Math.min(.028, .004 + .01 * Math.sqrt(level)), context.currentTime, .04);
    loop.source.playbackRate.setTargetAtTime((.7 + Math.min(3, level) * .16) * Math.sqrt(speed), context.currentTime, .06);
  }
  stop() {
    for (const source of this.sources) { try { source.stop(); } catch { /* Already ended. */ } }
    this.sources.clear();
    if (this.rolling) {
      const { source, gain, filter } = this.rolling;
      try { source.stop(); } catch { /* Already stopped. */ }
      source.disconnect(); gain.disconnect(); filter.disconnect(); this.rolling = null;
    }
  }
  dispose() {
    this.stop();
    if (this.context) void this.context.close().catch(() => {});
    this.context = null; this.master = null; this.noise = null; this.impacts.clear();
  }
}
