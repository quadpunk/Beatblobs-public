/* Desktop-only API adapter. The shipped Android and browser assets are untouched. */
(() => {
  'use strict';
  const api = window.__TAURI__?.core;
  if (!api) return; // Normal browser: leave the standard Web MIDI API alone.
  const invoke = api.invoke;
  window.addEventListener('keydown', e => {
    if (e.code === 'F11' && !e.repeat) {
      e.preventDefault();
      invoke('toggle_fullscreen').catch(console.warn);
    }
  });
  // Versus routes both players through the parent game's MIDI access.
  if (window !== window.top) return;
  const acc = { inputs: new Map(), outputs: new Map(), onstatechange: null, sysexEnabled: false };
  let clockOffset = 0, pending, syncTimer, channel;
  async function syncClock() {
    let best = Infinity, offset = clockOffset;
    for (let i = 0; i < 4; i++) {
      const t = performance.now(), native = await invoke('midi_clock'), end = performance.now();
      if (end - t < best) { best = end - t; offset = (t + end) / 2 - native; }
    }
    clockOffset = offset;
  }
  function updatePorts(ports) {
    for (const [kind, map] of [['input', acc.inputs], ['output', acc.outputs]]) {
      const wanted = new Set(ports.filter(p => p.type === kind).map(p => p.id));
      for (const [id, port] of map) {
        if (!wanted.has(id)) { port.state = 'disconnected'; map.delete(id); }
      }
      for (const p of ports.filter(p => p.type === kind)) {
        if (map.has(p.id)) continue;
        const port = {id:p.id, name:p.name, type:kind, state:'connected', onmidimessage:null};
        if (kind === 'output') port.send = (data, ts) => {
          if (port.state !== 'connected') return;
          const at = (Number.isFinite(ts) ? Math.max(ts, performance.now()) : performance.now()) - clockOffset;
          invoke('midi_send', {id:port.id, data:Array.from(data), at}).catch(() => {});
        };
        map.set(p.id, port);
      }
    }
    acc.onstatechange?.({target:acc});
  }
  function message(packet) {
    if (packet.kind === 'ports') updatePorts(packet.ports);
    else if (packet.kind === 'message') {
      const input = acc.inputs.get(packet.id);
      if (input?.onmidimessage) input.onmidimessage({
        data:new Uint8Array(packet.data),
        timeStamp:Math.max(0, Math.min(performance.now(), packet.at + clockOffset)),
        target:input
      });
    }
  }
  async function start() {
    await syncClock();
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Native MIDI enumeration timed out')), 10000);
      channel = new api.Channel();
      channel.onmessage = packet => {
        message(packet);
        if (packet.kind === 'ports') { clearTimeout(timer); resolve(); }
      };
      invoke('midi_start', {events:channel}).catch(err => { clearTimeout(timer); reject(err); });
    });
    syncTimer = setInterval(() => syncClock().catch(() => {}), 5000);
    return acc;
  }
  Object.defineProperty(navigator, 'requestMIDIAccess', {
    configurable:true, value: opts => {
      if (opts?.sysex) return Promise.reject(new Error('SysEx is not supported'));
      return pending ||= start().catch(error => { pending = null; throw error; });
    }
  });
  window.addEventListener('pagehide', () => clearInterval(syncTimer));
  if (!window.__MIDIBEAT_SMOKE__) return;
  const errors = [];
  window.addEventListener('error', e => { if (e.message) errors.push(e.message); });
  window.addEventListener('unhandledrejection', e => errors.push(String(e.reason)));
  window.addEventListener('load', async () => {
    const assert = (ok, message) => { if (!ok) throw new Error(message); };
    const results = [];
    // Real WebView2 regression test, not a mock WebGL environment.
    try {
      assert(typeof window.__bbBack === 'function', 'Game script did not finish startup');
      assert(document.querySelector('.scr.on'), 'No active screen');
      assert(document.querySelector('canvas'), 'No game canvas');
      results.push('game startup');
      const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
      assert(gl, 'WebGL unavailable');
      results.push('WebGL');
      localStorage.setItem('__midibeat_smoke', 'ok');
      assert(localStorage.getItem('__midibeat_smoke') === 'ok', 'localStorage unavailable');
      localStorage.removeItem('__midibeat_smoke');
      await new Promise((resolve, reject) => {
        const req = indexedDB.open('__midibeat_smoke', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('test');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result, tx = db.transaction('test', 'readwrite');
          tx.objectStore('test').put('ok', 'key');
          tx.oncomplete = () => { db.close(); indexedDB.deleteDatabase('__midibeat_smoke'); resolve(); };
          tx.onerror = () => { db.close(); reject(tx.error); };
        };
      });
      results.push('localStorage + IndexedDB');
      const response = await fetch('music/FutureAmbient_3.mp3');
      assert(response.ok, 'Bundled MP3 missing');
      const audio = new OfflineAudioContext(1, 44100, 44100);
      const decoded = await audio.decodeAudioData(await response.arrayBuffer());
      assert(decoded.duration > 1, 'MP3 not decoded');
      results.push('bundled MP3 decoding');
      const graphics = await fetch('graphics/quaternius-data.js');
      assert(graphics.ok && (await graphics.arrayBuffer()).byteLength > 1000000, 'High graphics asset missing');
      results.push('High data');
      const midi = await navigator.requestMIDIAccess({sysex:false});
      assert(midi.inputs instanceof Map && midi.outputs instanceof Map, 'Native MIDI bridge unavailable');
      results.push('native MIDI enumeration');
      assert(errors.length === 0, errors.join('; '));
      await invoke('desktop_smoke_result', {ok:true, details:results.join(', ')});
    } catch (error) {
      await invoke('desktop_smoke_result', {ok:false, details:results.join(', ') + ': ' + (error.stack || error)});
    }
  }, {once:true});
})();
