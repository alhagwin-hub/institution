// Shrinks lecture recordings in the trainer's browser before upload, using the
// device's hardware video encoder. Falls back to the original file whenever the
// browser can't do it, so an upload is never blocked by compression.

export const COMPRESS_VIDEO_BITRATE = 700_000; // bits per second
export const COMPRESS_AUDIO_BITRATE = 64_000;
export const COMPRESS_MAX_SIDE = 1280; // 720p for a landscape screen
export const COMPRESS_FRAME_RATE = 15; // plenty for slides and screen sharing
// The compressed file is built in memory; skip compression when it would be too large.
const MAX_COMPRESSED_BYTES = 1.6 * 1024 * 1024 * 1024;

const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

/** Output size: only ever scales down, keeping the aspect ratio. */
export function compressionSize(width: number, height: number): { width: number; height: number } | null {
  if (!width || !height) return null;
  const longest = Math.max(width, height);
  if (longest <= COMPRESS_MAX_SIDE) return null;
  const scale = COMPRESS_MAX_SIDE / longest;
  return { width: even(width * scale), height: even(height * scale) };
}

export const estimateCompressedBytes = (durationSeconds: number) =>
  Math.ceil((durationSeconds * (COMPRESS_VIDEO_BITRATE + COMPRESS_AUDIO_BITRATE)) / 8 * 1.05);

/** Use the compressed copy only if it saves a meaningful amount. */
export const worthUsingCompressed = (originalBytes: number, compressedBytes: number) =>
  compressedBytes > 0 && compressedBytes < originalBytes * 0.85;

export class CompressionCancelledError extends Error {
  constructor() { super("compression cancelled"); this.name = "CompressionCancelledError"; }
}

export type CompressHandle = { promise: Promise<File | null>; cancel: () => void };

/**
 * Resolves with a smaller MP4, or `null` when the original should be uploaded
 * as-is (unsupported browser, unreadable video, or no real size saving).
 */
export function compressLectureVideo(file: File, onProgress?: (fraction: number) => void): CompressHandle {
  let cancelled = false;
  let conversion: { cancel: () => Promise<void> } | null = null;

  const promise = (async (): Promise<File | null> => {
    if (typeof window === "undefined" || typeof (window as any).VideoEncoder === "undefined") return null;
    const mem = (navigator as any).deviceMemory as number | undefined;
    if (mem && mem < 4) return null;

    const mb = await import("mediabunny");
    const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
    try {
      const video = await input.getPrimaryVideoTrack();
      if (!video) return null;
      const duration = await input.computeDuration();
      if (!Number.isFinite(duration) || duration <= 0) return null;
      if (estimateCompressedBytes(duration) > MAX_COMPRESSED_BYTES) return null;
      if (!worthUsingCompressed(file.size, estimateCompressedBytes(duration))) return null;

      const size = compressionSize(video.displayWidth, video.displayHeight);
      const outW = size?.width ?? even(video.displayWidth);
      const outH = size?.height ?? even(video.displayHeight);
      const [canVideo, canAudio] = await Promise.all([
        mb.canEncodeVideo("avc", { width: outW, height: outH, bitrate: COMPRESS_VIDEO_BITRATE }),
        mb.canEncodeAudio("aac", { numberOfChannels: 1, sampleRate: 48000, bitrate: COMPRESS_AUDIO_BITRATE }),
      ]);
      if (!canVideo) return null;
      if (cancelled) throw new CompressionCancelledError();

      const output = new mb.Output({
        format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }),
        target: new mb.BufferTarget(),
      });
      const conv = await mb.Conversion.init({
        input,
        output,
        video: {
          codec: "avc",
          bitrate: COMPRESS_VIDEO_BITRATE,
          frameRate: COMPRESS_FRAME_RATE,
          ...(size ? { width: size.width, height: size.height, fit: "contain" as const } : {}),
          forceTranscode: true,
        },
        // Shrink the sound too when the browser can encode AAC; otherwise copy the original sound as-is.
        audio: canAudio
          ? { codec: "aac", bitrate: COMPRESS_AUDIO_BITRATE, numberOfChannels: 1, sampleRate: 48000, forceTranscode: true }
          : {},
      });
      const hadAudio = !!(await input.getPrimaryAudioTrack());
      // Never produce a copy without picture or without sound.
      if (!conv.isValid || conv.discardedTracks.some((d) => d.track.type === "video" || (hadAudio && d.track.type === "audio"))) return null;
      conversion = conv;
      conv.onProgress = (p) => onProgress?.(Math.min(1, Math.max(0, p)));
      if (cancelled) throw new CompressionCancelledError();
      await conv.execute();

      const buffer = (output.target as InstanceType<typeof mb.BufferTarget>).buffer;
      if (!buffer || !worthUsingCompressed(file.size, buffer.byteLength)) return null;
      const base = file.name.replace(/\.[^.]+$/, "") || "lecture";
      return new File([buffer], `${base}.mp4`, { type: "video/mp4" });
    } catch (e: any) {
      if (cancelled || e?.name === "ConversionCanceledError") throw new CompressionCancelledError();
      console.warn("video compression skipped", e);
      return null;
    } finally {
      try { (input as any).dispose?.(); } catch { /* ignore */ }
    }
  })();

  return {
    promise,
    cancel: () => { cancelled = true; conversion?.cancel().catch(() => {}); },
  };
}
