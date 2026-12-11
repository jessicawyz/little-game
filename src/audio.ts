export class WildAudio {
  private context: AudioContext | null = null;
  private gain: GainNode | null = null;
  private voices: OscillatorNode[] = [];
  private enabled = false;

  async setEnabled(enabled: boolean, volume: number) {
    this.enabled = enabled;
    if (!enabled) {
      if (this.gain && this.context) this.gain.gain.setTargetAtTime(0, this.context.currentTime, 0.2);
      if (this.context) await this.context.suspend();
      return;
    }
    this.context ??= new AudioContext();
    await this.context.resume();
    if (!this.gain) {
      this.gain = this.context.createGain();
      this.gain.connect(this.context.destination);
      for (const frequency of [130.81, 196, 261.63, 329.63]) {
        const voice = this.context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        const voiceGain = this.context.createGain();
        voiceGain.gain.value = 0.045;
        voice.connect(voiceGain).connect(this.gain);
        voice.start();
        this.voices.push(voice);
      }
    }
    this.gain.gain.setTargetAtTime(volume * 0.3, this.context.currentTime, 0.4);
  }

  chime() {
    if (!this.context || !this.gain || !this.enabled) return;
    const context = this.context;
    for (const [i, frequency] of [523.25, 659.25, 783.99].entries()) {
      const osc = context.createOscillator(), gain = context.createGain();
      osc.frequency.value = frequency;
      osc.connect(gain).connect(this.gain);
      const start = context.currentTime + i * 0.085;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.3, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.6);
      osc.start(start);
      osc.stop(start + 0.65);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    }
  }

  call(bird: boolean) {
    if (!this.context || !this.gain || !this.enabled) return;
    const context = this.context, start = context.currentTime;
    const osc = context.createOscillator(), gain = context.createGain();
    const duration = bird ? 0.35 : 0.8;
    osc.type = bird ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(bird ? 850 : 105, start);
    osc.frequency.exponentialRampToValueAtTime(bird ? 1450 : 170, start + duration * 0.4);
    osc.frequency.exponentialRampToValueAtTime(bird ? 900 : 70, start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(bird ? 0.09 : 0.16, start + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain).connect(this.gain);
    osc.start(start);
    osc.stop(start + duration);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  }
}
