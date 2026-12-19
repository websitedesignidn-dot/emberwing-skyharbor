// Procedural WebAudio: engine hum tied to throttle, wind, ring chimes,
// warning buzz and a soft landing thump. No audio files, no network.
export class FlightAudio {
  constructor() {
    this.ctx = null; this.muted = false; this.engine = null; this.wind = null;
  }
  ensure() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const master = this.ctx.createGain(); master.gain.value = 0.5;
    master.connect(this.ctx.destination); this.master = master;
    // Engine: two detuned saws through a low-pass, pitch follows throttle.
    const osc1 = this.ctx.createOscillator(); osc1.type = "sawtooth"; osc1.frequency.value = 62;
    const osc2 = this.ctx.createOscillator(); osc2.type = "square"; osc2.frequency.value = 31;
    const filter = this.ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 420;
    const gain = this.ctx.createGain(); gain.gain.value = 0.0;
    osc1.connect(filter); osc2.connect(filter); filter.connect(gain); gain.connect(master);
    osc1.start(); osc2.start();
    this.engine = { osc1, osc2, filter, gain };
    // Wind: filtered noise, gain follows airspeed.
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource(); noise.buffer = buffer; noise.loop = true;
    const bp = this.ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 700; bp.Q.value = 0.6;
    const wgain = this.ctx.createGain(); wgain.gain.value = 0.0;
    noise.connect(bp); bp.connect(wgain); wgain.connect(master); noise.start();
    this.wind = { bp, gain: wgain };
  }
  update(plane, flying) {
    if (!this.ctx || !this.engine) return;
    const t = this.ctx.currentTime;
    const on = flying && !this.muted;
    const rpm = 46 + plane.throttle * 74 + plane.speed * 0.12;
    this.engine.osc1.frequency.setTargetAtTime(rpm, t, 0.08);
    this.engine.osc2.frequency.setTargetAtTime(rpm / 2, t, 0.08);
    this.engine.filter.frequency.setTargetAtTime(300 + plane.throttle * 650, t, 0.1);
    this.engine.gain.gain.setTargetAtTime(on ? 0.05 + plane.throttle * 0.075 : 0, t, 0.12);
    this.wind.gain.gain.setTargetAtTime(on ? Math.min(0.11, plane.speed / 1600) : 0, t, 0.15);
    this.wind.bp.frequency.setTargetAtTime(420 + plane.speed * 4.4, t, 0.15);
  }
  tone(freq, dur, type = "sine", vol = 0.16, when = 0, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  ring() { this.tone(880, 0.34, "sine", 0.18); this.tone(1318, 0.44, "sine", 0.15, 0.09); }
  warn() { this.tone(196, 0.22, "square", 0.07); }
  thump(hard) { this.tone(hard ? 58 : 82, 0.4, "sine", 0.3, 0, -34); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.5, "triangle", 0.17, i * 0.13)); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
