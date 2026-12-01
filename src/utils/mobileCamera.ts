export type CameraFacingMode = 'user' | 'environment';

export interface CameraDeviceOption {
  deviceId: string;
  label: string;
  facing: CameraFacingMode | 'unknown';
}

export interface OpenCameraOptions {
  facingMode: CameraFacingMode;
  deviceId?: string;
  previousDeviceId?: string;
  preferredWidth?: number;
  preferredHeight?: number;
  existingStream?: MediaStream | null;
  videoElement?: HTMLVideoElement | null;
  signal?: AbortSignal;
}

export interface OpenCameraResult {
  stream: MediaStream;
  cameras: CameraDeviceOption[];
  activeDeviceId: string;
  resolvedFacingMode: CameraFacingMode;
  isMirrored: boolean;
  autoplayBlocked: boolean;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const isMobileDevice = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
    (typeof window !== 'undefined' && window.innerWidth < 768);
};

export const inferCameraFacing = (label: string): CameraFacingMode | 'unknown' => {
  const lower = (label || '').toLowerCase();
  if (
    lower.includes('front') ||
    lower.includes('user') ||
    lower.includes('selfie') ||
    lower.includes('depan') ||
    lower.includes('facetime') ||
    lower.includes('truedepth')
  ) {
    return 'user';
  }
  if (
    lower.includes('back') ||
    lower.includes('rear') ||
    lower.includes('environment') ||
    lower.includes('belakang') ||
    lower.includes('world') ||
    lower.includes('telephoto') ||
    lower.includes('ultra wide') ||
    lower.includes('ultrawide') ||
    lower.includes('wide') ||
    lower.includes('macro')
  ) {
    return 'environment';
  }
  return 'unknown';
};

export const formatCameraLabel = (
  rawLabel: string,
  index: number,
  facing: CameraFacingMode | 'unknown'
): string => {
  const cleaned = (rawLabel || '').trim();
  if (cleaned) {
    // Keep clean label while trimming verbose USB/hardware IDs in parentheses like (04f2:b61e)
    const withoutHwId = cleaned.replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*$/i, '').trim();
    if (withoutHwId) return withoutHwId;
  }
  if (facing === 'user') return `Kamera Depan ${index + 1}`;
  if (facing === 'environment') return `Kamera Belakang ${index + 1}`;
  return `Kamera ${index + 1}`;
};

export const enumerateVideoCameras = async (): Promise<CameraDeviceOption[]> => {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
    return [];
  }
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoInputs = devices.filter((d) => d.kind === 'videoinput');
    const seen = new Set<string>();
    const options: CameraDeviceOption[] = [];

    videoInputs.forEach((d, idx) => {
      const id = d.deviceId || `camera-${idx}`;
      if (d.deviceId && seen.has(d.deviceId)) return;
      if (d.deviceId) seen.add(d.deviceId);
      const facing = inferCameraFacing(d.label);
      options.push({
        deviceId: d.deviceId,
        label: formatCameraLabel(d.label, idx, facing),
        facing,
      });
    });

    return options;
  } catch {
    return [];
  }
};

export const stopMediaStream = (
  stream?: MediaStream | null,
  videoElement?: HTMLVideoElement | null
): void => {
  try {
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
    }
    if (videoElement) {
      const currentObj = videoElement.srcObject;
      if (currentObj && currentObj instanceof MediaStream && currentObj !== stream) {
        currentObj.getTracks().forEach((track) => {
          try {
            track.stop();
          } catch {
            // ignore
          }
        });
      }
      try {
        videoElement.pause();
      } catch {
        // ignore
      }
      videoElement.srcObject = null;
    }
  } catch {
    // ignore cleanup errors
  }
};

export const formatCameraError = (err: unknown): string => {
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return 'Akses kamera memerlukan koneksi HTTPS yang aman.';
  }
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return 'Browser ini tidak mendukung akses kamera langsung. Gunakan Chrome/Safari versi terbaru.';
  }

  const name = err instanceof Error ? err.name : '';
  const msg = err instanceof Error ? err.message : String(err || '');

  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Izin kamera ditolak. Aktifkan izin kamera pada pengaturan browser/HP lalu tekan Coba Lagi.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'Kamera tidak ditemukan pada perangkat ini.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Kamera sedang dipakai aplikasi lain atau belum siap. Tutup aplikasi lain lalu tekan Coba Lagi.';
  }
  if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
    return 'Lensa atau resolusi kamera tidak didukung. Coba ganti ke kamera lain.';
  }
  if (name === 'SecurityError') {
    return 'Akses kamera diblokir oleh kebijakan keamanan browser (wajib HTTPS).';
  }
  if (name === 'AbortError') {
    return 'Pembukaan kamera terhenti. Silakan tekan Coba Lagi.';
  }
  return msg
    ? `Gagal mengakses kamera: ${msg}`
    : 'Gagal mengakses kamera. Pastikan izin kamera aktif lalu coba lagi.';
};

const waitForVideoMetadata = (video: HTMLVideoElement, timeoutMs = 4000): Promise<void> => {
  return new Promise((resolve) => {
    if (video.readyState >= 1 && video.videoWidth > 0) {
      resolve();
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener('loadedmetadata', onReady);
      video.removeEventListener('canplay', onReady);
      clearTimeout(timer);
      resolve();
    };

    const onReady = () => finish();
    const timer = setTimeout(finish, timeoutMs);

    video.addEventListener('loadedmetadata', onReady, { once: true });
    video.addEventListener('canplay', onReady, { once: true });
  });
};

const tryGetUserMedia = async (
  constraintsList: MediaStreamConstraints[],
  signal?: AbortSignal
): Promise<MediaStream> => {
  let lastError: unknown = null;

  for (const constraints of constraintsList) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (signal?.aborted) {
        stopMediaStream(stream);
        throw new DOMException('Aborted', 'AbortError');
      }
      return stream;
    } catch (err) {
      lastError = err;
      const errName = err instanceof Error ? err.name : '';
      // If user explicitly denied permission or context is insecure, stop retrying fallbacks
      if (
        errName === 'NotAllowedError' ||
        errName === 'PermissionDeniedError' ||
        errName === 'SecurityError'
      ) {
        throw err;
      }
      // On Android Camera2 HAL, brief pause after NotReadableError before trying simpler constraints
      if (errName === 'NotReadableError' || errName === 'TrackStartError') {
        await delay(180);
      }
    }
  }

  throw lastError ?? new Error('Unable to open camera');
};

export const openMobileCameraStream = async (
  options: OpenCameraOptions
): Promise<OpenCameraResult> => {
  const {
    facingMode,
    deviceId,
    previousDeviceId,
    preferredWidth,
    preferredHeight,
    existingStream,
    videoElement,
    signal,
  } = options;

  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error(formatCameraError(null));
  }

  const hadExistingStream = Boolean(
    existingStream ||
      (videoElement?.srcObject && videoElement.srcObject instanceof MediaStream)
  );

  // Always release any active tracks first. On Android Chrome / Samsung Internet,
  // opening a second camera without stopping & pausing ~180ms causes NotReadableError.
  stopMediaStream(existingStream, videoElement);
  if (hadExistingStream) {
    await delay(180);
  }

  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const mobile = isMobileDevice();
  const idealW = preferredWidth ?? (mobile ? 960 : 1280);
  const idealH = preferredHeight ?? (mobile ? 720 : 720);

  const constraintsChain: MediaStreamConstraints[] = [];

  if (deviceId) {
    constraintsChain.push(
      {
        video: {
          deviceId: { exact: deviceId },
          width: { ideal: idealW },
          height: { ideal: idealH },
        },
        audio: false,
      },
      {
        video: { deviceId: { exact: deviceId } },
        audio: false,
      },
      {
        video: { deviceId: { ideal: deviceId } },
        audio: false,
      }
    );
  }

  // Try exact facingMode first so multi-camera phones reliably switch front <-> rear,
  // then progressively relax resolution & facingMode constraints for desktop/older devices.
  constraintsChain.push(
    {
      video: {
        facingMode: { exact: facingMode },
        width: { ideal: idealW },
        height: { ideal: idealH },
      },
      audio: false,
    },
    {
      video: {
        facingMode: { exact: facingMode },
      },
      audio: false,
    },
    {
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: idealW },
        height: { ideal: idealH },
      },
      audio: false,
    },
    {
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    },
    {
      video: {
        facingMode: { ideal: facingMode },
      },
      audio: false,
    },
    {
      video: true,
      audio: false,
    }
  );

  let stream = await tryGetUserMedia(constraintsChain, signal);
  let cameras = await enumerateVideoCameras();

  let videoTrack = stream.getVideoTracks()[0];
  let settings = videoTrack?.getSettings ? videoTrack.getSettings() : {};
  let activeDeviceId = settings.deviceId || '';

  // Quirky Android WebView fallback: if user explicitly flipped facingMode without specifying deviceId,
  // and the browser stayed stuck on previousDeviceId, try picking a different enumerated camera matching facingMode.
  if (!deviceId && previousDeviceId && activeDeviceId === previousDeviceId && cameras.length > 1) {
    const alternate =
      cameras.find((c) => c.deviceId && c.deviceId !== previousDeviceId && c.facing === facingMode) ||
      cameras.find((c) => c.deviceId && c.deviceId !== previousDeviceId);

    if (alternate?.deviceId) {
      stopMediaStream(stream, videoElement);
      await delay(180);
      try {
        stream = await tryGetUserMedia(
          [
            {
              video: {
                deviceId: { exact: alternate.deviceId },
                width: { ideal: idealW },
                height: { ideal: idealH },
              },
              audio: false,
            },
            {
              video: { deviceId: { exact: alternate.deviceId } },
              audio: false,
            },
          ],
          signal
        );
        videoTrack = stream.getVideoTracks()[0];
        settings = videoTrack?.getSettings ? videoTrack.getSettings() : {};
        activeDeviceId = settings.deviceId || alternate.deviceId;
        cameras = await enumerateVideoCameras();
      } catch {
        // Re-open original constraints if alternate failed
        stream = await tryGetUserMedia([{ video: true, audio: false }], signal);
        videoTrack = stream.getVideoTracks()[0];
        settings = videoTrack?.getSettings ? videoTrack.getSettings() : {};
        activeDeviceId = settings.deviceId || '';
      }
    }
  }

  let autoplayBlocked = false;
  if (videoElement) {
    videoElement.muted = true;
    videoElement.playsInline = true;
    videoElement.autoplay = true;
    videoElement.setAttribute('playsinline', 'true');
    videoElement.setAttribute('webkit-playsinline', 'true');
    videoElement.setAttribute('muted', 'true');
    videoElement.srcObject = stream;

    await waitForVideoMetadata(videoElement);

    try {
      await videoElement.play();
    } catch (playErr) {
      const playErrName = playErr instanceof Error ? playErr.name : '';
      if (playErrName === 'NotAllowedError') {
        autoplayBlocked = true;
      }
    }
  }

  const matchedCamera = cameras.find((c) => c.deviceId && c.deviceId === activeDeviceId);
  let resolvedFacingMode: CameraFacingMode = facingMode;
  if (settings.facingMode === 'user' || settings.facingMode === 'environment') {
    resolvedFacingMode = settings.facingMode;
  } else {
    const inferred = inferCameraFacing(videoTrack?.label || matchedCamera?.label || '');
    if (inferred !== 'unknown') {
      resolvedFacingMode = inferred;
    }
  }

  return {
    stream,
    cameras,
    activeDeviceId,
    resolvedFacingMode,
    isMirrored: resolvedFacingMode === 'user',
    autoplayBlocked,
  };
};

/**
 * Cross-browser rounded rectangle path helper.
 * Avoids TypeError on iOS Safari < 16 and older Android WebViews where ctx.roundRect is unavailable.
 */
export const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void => {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
};
