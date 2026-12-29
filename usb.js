// The bass coming in through a USB input (the Mustang): finding it, opening it, and handing on its sound block by block.
// Nothing else is ever opened unless the page asks for it (any): with no USB input there is no input.
//   RP.usb.input({ ctx, listen, show, ... }) -> { connect, use, close, now, level, meter }: the whole of it, for a page with a listener
//   RP.usb.inputs(), isUsb(device), open(id): only finding and opening, for a page that takes the sound itself (Cellooper)
// SHARED FILE: change it in cellobass-tools-utils (sound/usb.js), never in an app, then run `node sync.js` there.
(() => {
  const RP = (window.RP = window.RP || {});
  // On the audio thread: collects 2048 samples and sends them with the time of the first.
  const CAPTURE = `class Capture extends AudioWorkletProcessor {
    constructor() { super(); this.buf = new Float32Array(2048); this.n = 0; this.t = 0; }
    process(inputs) {
      const ch = inputs[0] && inputs[0][0];
      if (ch) {
        if (this.n === 0) this.t = currentFrame / sampleRate;
        this.buf.set(ch, this.n); this.n += ch.length;
        if (this.n >= this.buf.length) { this.port.postMessage({ t: this.t, data: this.buf }, [this.buf.buffer]); this.buf = new Float32Array(2048); this.n = 0; }
      }
      return true;
    }
  }
  registerProcessor('capture', Capture);`;

  const isUsb = (d) => /usb|mustang/i.test(d.label);
  // Every audio input: [{ deviceId, label }]. Their names stay hidden until the microphone is allowed, so it may ask.
  async function inputs() {
    const md = navigator.mediaDevices;
    if (!md || !md.getUserMedia) throw new Error('no audio input');
    const list = async () => (await md.enumerateDevices()).filter((d) => d.kind === 'audioinput');
    let devs = await list();
    if (!devs.some((d) => d.label)) { (await md.getUserMedia({ audio: true })).getTracks().forEach((t) => t.stop()); devs = await list(); }
    return devs;
  }
  // Its sound, with the phone-call processing off: that would eat a bass. No id: the default input.
  function open(id) {
    const audio = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
    if (id) audio.deviceId = { exact: id };
    return navigator.mediaDevices.getUserMedia({ audio });
  }

  // o: { ctx()        the page's AudioContext
  //      listen(rate) called for each input opened; returns block(samples, time of the first, loudest) for its sound
  //      show(label, on)  what to say of it: 'USB connected', 'No USB input', 'Allow the mic', 'USB unplugged'
  //      closed()     (optional) after an input was closed, for whatever reason
  //      unplugged()  (optional) after it was unplugged
  //      any          true: with no USB input take the default one (for trying a page on a computer) }
  function input(o) {
    let on = null, level = 0, connecting = false;
    const show = (label) => o.show(label, !!on);
    function close() {
      if (!on) return;
      on.stream.getTracks().forEach((t) => { t.onended = null; t.stop(); });
      on.node.port.onmessage = null; on.src.disconnect(); on.node.disconnect();
      on = null; level = 0;
      if (o.closed) o.closed();
    }
    async function use(stream, id, label) { // a stream already open
      const c = o.ctx();
      if (!c.captureReady) c.captureReady = c.audioWorklet.addModule(URL.createObjectURL(new Blob([CAPTURE], { type: 'application/javascript' })));
      await c.captureReady;
      const src = c.createMediaStreamSource(stream), sink = c.createGain(), node = new AudioWorkletNode(c, 'capture', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' }), block = o.listen(c.sampleRate);
      node.port.onmessage = (ev) => {
        const d = ev.data.data; let peak = 0;
        for (let i = 0; i < d.length; i += 4) peak = Math.max(peak, Math.abs(d[i]));
        level = Math.max(peak, level * 0.8);
        block(d, ev.data.t, peak);
      };
      sink.gain.value = 0; // the input is listened to, never played back
      src.connect(node); node.connect(sink); sink.connect(c.destination);
      on = { id, stream, src, node };
      stream.getAudioTracks()[0].onended = () => { close(); show('USB unplugged'); if (o.unplugged) o.unplugged(); };
      show(label);
    }
    // Find the USB input and open it.
    async function connect() {
      if (connecting) return;
      connecting = true;
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) o.ctx().resume();
        const devs = await inputs(), usb = devs.find(isUsb), dev = usb || (o.any && devs.length ? { deviceId: '', label: 'Default input' } : null);
        if (on && dev && on.id === dev.deviceId) return;
        close();
        if (!dev) { show('No USB input'); return; }
        await use(await open(dev.deviceId), dev.deviceId, usb ? 'USB connected' : dev.label);
      } catch (e) {
        close(); show(e && e.name === 'NotAllowedError' ? 'Allow the mic' : 'No USB input');
      } finally { connecting = false; }
    }
    function meter(el) { // draws the level in el, from now on: -60 dB to 0 dB up its height
      const db = level > 0 ? 20 * Math.log10(level) : -100;
      el.style.height = Math.max(0, Math.min(100, ((db + 60) / 60) * 100)) + '%';
      el.style.background = level > 0.95 ? 'var(--bad)' : '';
      requestAnimationFrame(() => meter(el));
    }
    // now(): { id, stream } or null. ended(): it stopped while the page was out of sight.
    return { connect, use, close, meter, now: () => on, level: () => level, ended: () => !!on && on.stream.getAudioTracks()[0].readyState === 'ended' };
  }

  RP.usb = { input, inputs, open, isUsb };
})();
