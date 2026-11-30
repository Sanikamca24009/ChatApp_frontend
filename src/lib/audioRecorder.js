/**
 * Audio Recording & Waveform Extraction Utilities for Strawchat Voice Notes
 */

/**
 * Checks whether the current window context is secure (HTTPS or localhost),
 * which is required by modern browsers to invoke navigator.mediaDevices.getUserMedia.
 */
export function isSecureRecordingContext() {
  if (typeof window === 'undefined') return false;
  if (window.isSecureContext) return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '::1';
}

/**
 * Detects the best supported audio MIME type across browsers (Chrome, Safari, Firefox, Edge).
 * Prefers audio/webm;codecs=opus, falls back to audio/mp4 (Safari/iOS) or audio/ogg.
 */
export function getSupportedAudioMimeType() {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return { mimeType: '', extension: 'webm' };
  }

  const candidateTypes = [
    { mime: 'audio/webm;codecs=opus', ext: 'webm' },
    { mime: 'audio/webm', ext: 'webm' },
    { mime: 'audio/mp4;codecs=mp4a.40.2', ext: 'mp4' },
    { mime: 'audio/mp4', ext: 'mp4' },
    { mime: 'audio/ogg;codecs=opus', ext: 'ogg' },
    { mime: 'audio/aac', ext: 'aac' },
    { mime: 'audio/wav', ext: 'wav' }
  ];

  for (const candidate of candidateTypes) {
    try {
      if (MediaRecorder.isTypeSupported(candidate.mime)) {
        return { mimeType: candidate.mime, extension: candidate.ext };
      }
    } catch {
      // Continue checking next candidate
    }
  }

  // Fallback default
  return { mimeType: '', extension: 'webm' };
}

/**
 * Formats a duration in seconds to "m:ss" (e.g. 23 -> "0:23", 75 -> "1:15")
 */
export function formatVoiceDuration(seconds) {
  if (!seconds || isNaN(seconds) || seconds < 0) return '0:00';
  const totalSec = Math.round(seconds);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

/**
 * Generates an array of normalized peaks (0.12 - 1.0) from an audio Blob using Web Audio API.
 * Defaults to 48 bars for sleek, uniform waveform display on both phone and desktop.
 */
export async function generateWaveformFromBlob(audioBlob, targetBars = 48) {
  try {
    if (!audioBlob || audioBlob.size === 0) {
      return generateFallbackWaveform(targetBars);
    }

    const arrayBuffer = await audioBlob.arrayBuffer();
    const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtxClass) {
      return generateFallbackWaveform(targetBars);
    }

    const audioCtx = new AudioCtxClass();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    const channelData = audioBuffer.getChannelData(0); // Float32Array
    const totalSamples = channelData.length;

    if (totalSamples === 0) {
      audioCtx.close().catch(() => {});
      return generateFallbackWaveform(targetBars);
    }

    const blockSize = Math.max(1, Math.floor(totalSamples / targetBars));
    const peaks = [];

    for (let i = 0; i < targetBars; i++) {
      const start = i * blockSize;
      let sum = 0;
      let max = 0;
      const count = Math.min(blockSize, totalSamples - start);

      for (let j = 0; j < count; j++) {
        const val = Math.abs(channelData[start + j] || 0);
        if (val > max) max = val;
        sum += val;
      }

      // Blend peak with RMS to give organic, punchy waveform bars
      const blended = Math.max(max, sum / (count || 1));
      peaks.push(blended);
    }

    const maxPeak = Math.max(...peaks, 0.001);
    const normalized = peaks.map(p => {
      const scaled = p / maxPeak;
      // Clamp between 0.12 (minimum visible bar height) and 1.0
      return Math.round(Math.max(0.12, Math.min(1.0, scaled)) * 100) / 100;
    });

    audioCtx.close().catch(() => {});
    return normalized;
  } catch (err) {
    console.warn("Could not decode audio data for waveform, generating natural peaks:", err);
    return generateFallbackWaveform(targetBars);
  }
}

/**
 * Generates an organic pirate-themed fallback waveform if AudioContext decoding is restricted
 */
export function generateFallbackWaveform(targetBars = 48) {
  const bars = [];
  for (let i = 0; i < targetBars; i++) {
    const t = i / targetBars;
    // Harmonic undulating curve
    const wave1 = Math.sin(t * Math.PI * 3);
    const wave2 = Math.cos(t * Math.PI * 5) * 0.4;
    const combined = Math.abs(wave1 + wave2);
    const normalized = 0.15 + 0.7 * Math.min(1, combined / 1.4);
    bars.push(Math.round(normalized * 100) / 100);
  }
  return bars;
}
