// AudioWorklet processor that forwards raw microphone frames to the main
// thread. Conversion to 16-bit PCM + base64 happens in lib/audio.ts.
//
// This file is served as-is from /public and must stay plain JS (it runs in
// the AudioWorkletGlobalScope, not the app bundle).

class PcmRecorderProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const input = inputs[0];
    if (input && input.length > 0) {
      const channel = input[0];
      if (channel && channel.length > 0) {
        // Copy: the underlying buffer is reused by the audio engine.
        const frame = new Float32Array(channel.length);
        frame.set(channel);
        this.port.postMessage(frame, [frame.buffer]);
      }
    }
    // Keep the processor alive.
    return true;
  }
}

registerProcessor("pcm-recorder", PcmRecorderProcessor);
