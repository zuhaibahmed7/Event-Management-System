import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Flashlight,
  ImageUp,
  Pause,
  Play,
  QrCode,
  SwitchCamera,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { formatDate, formatTimeRange } from '../../utils/formatters.js';
import { CustomSelect } from './FormControls.jsx';
import { StatusBadge } from './StatusBadge.jsx';

const SCAN_INTERVAL_MS = 110;
const DUPLICATE_COOLDOWN_MS = 2800;
const MAX_DECODE_DIM = 720;

function playScanTone(kind, enabled) {
  if (!enabled || typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const scheduleBeep = (freq, startOffset, duration, gainPeak = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'error' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    if (kind === 'success') {
      scheduleBeep(784, 0, 0.09, 0.09);
      scheduleBeep(1046.5, 0.085, 0.14, 0.09);
    } else if (kind === 'duplicate') {
      scheduleBeep(587.3, 0, 0.1, 0.06);
    } else {
      scheduleBeep(260, 0, 0.16, 0.07);
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 450);
  } catch {
    // Ignore audio context restrictions
  }
}

export function QrCheckInScanner({
  event,
  organizerUser,
  onCheckedIn,
  approvedCount,
  presentCount,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const fileInputRef = useRef(null);
  const detectorRef = useRef(null);
  const lastFrameDecodeAtRef = useRef(0);
  const lastScanRef = useRef({ code: '', at: 0 });
  const processingRef = useRef(false);
  const pausedRef = useRef(false);
  const soundEnabledRef = useRef(true);
  const flashTimerRef = useRef(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraPaused, setCameraPaused] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [cameras, setCameras] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [facingMode, setFacingMode] = useState('environment');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [manualCode, setManualCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [hudFlash, setHudFlash] = useState(null);
  const [scanHistory, setScanHistory] = useState([]);

  useEffect(() => {
    pausedRef.current = cameraPaused;
  }, [cameraPaused]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
      try {
        detectorRef.current = new window.BarcodeDetector({ formats: ['qr_code'] });
      } catch {
        detectorRef.current = null;
      }
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore track stop failure
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setCameraStarting(false);
    setCameraPaused(false);
    setTorchSupported(false);
    setTorchOn(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, [stopCamera]);

  // Stop camera if event changes or locks
  useEffect(() => {
    stopCamera();
    setLastResult(null);
    setHudFlash(null);
    setCameraError('');
  }, [event?.id, stopCamera]);

  const showHudNotification = useCallback((outcome) => {
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    setHudFlash(outcome);
    flashTimerRef.current = setTimeout(() => {
      setHudFlash(null);
    }, 2600);
  }, []);

  const recordScanOutcome = useCallback(
    async (rawCode, sourceLabel) => {
      const cleaned = String(rawCode || '').trim();
      if (!cleaned || !event || processingRef.current) return;

      processingRef.current = true;
      setSubmitting(true);
      try {
        const res = await api.checkInByQrCode(organizerUser, event.id, cleaned);
        const attendeeName = res.registration.user?.name || 'Attendee';
        const statusKind = res.alreadyCheckedIn ? 'duplicate' : 'success';
        const outcome = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          status: statusKind,
          title: res.alreadyCheckedIn
            ? `Already checked in (${res.registration.reference})`
            : `Checked in: ${attendeeName}`,
          message: res.alreadyCheckedIn
            ? `${attendeeName} (${res.registration.reference}) was already marked Present.`
            : `${attendeeName} (${res.registration.reference}) marked Present via ${sourceLabel}.`,
          registration: res.registration,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        };
        playScanTone(statusKind, soundEnabledRef.current);
        setLastResult(outcome);
        showHudNotification(outcome);
        setScanHistory((prev) => [outcome, ...prev].slice(0, 10));
        if (!res.alreadyCheckedIn && onCheckedIn) {
          onCheckedIn(res.registration);
        }
      } catch (err) {
        const outcome = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          status: 'error',
          title: 'Check-in failed',
          message: err.message,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        };
        playScanTone('error', soundEnabledRef.current);
        setLastResult(outcome);
        showHudNotification(outcome);
        setScanHistory((prev) => [outcome, ...prev].slice(0, 10));
      } finally {
        processingRef.current = false;
        setSubmitting(false);
      }
    },
    [event, organizerUser, onCheckedIn, showHudNotification]
  );

  const decodeCurrentFrame = useCallback(async (video) => {
    // 1. Hardware-accelerated BarcodeDetector when supported
    if (detectorRef.current) {
      try {
        const barcodes = await detectorRef.current.detect(video);
        const hit = barcodes?.find((b) => b.rawValue);
        if (hit?.rawValue) return hit.rawValue;
      } catch {
        // Fallback silently to jsQR below
      }
    }

    // 2. Canvas + jsQR fallback (downscaled to MAX_DECODE_DIM for smooth FPS)
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return null;

    const scale = Math.min(1, MAX_DECODE_DIM / Math.max(vw, vh));
    const dw = Math.max(1, Math.round(vw * scale));
    const dh = Math.max(1, Math.round(vh * scale));

    if (canvas.width !== dw) canvas.width = dw;
    if (canvas.height !== dh) canvas.height = dh;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(video, 0, 0, dw, dh);
    const imageData = ctx.getImageData(0, 0, dw, dh);
    const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: 'attemptBoth',
    });
    return decoded?.data || null;
  }, []);

  const scanVideoFrame = useCallback(
    async (ts) => {
      const video = videoRef.current;
      if (!streamRef.current || !video) return;

      const shouldDecode =
        !pausedRef.current &&
        !processingRef.current &&
        document.visibilityState !== 'hidden' &&
        video.readyState >= video.HAVE_CURRENT_DATA &&
        video.videoWidth > 0 &&
        ts - lastFrameDecodeAtRef.current >= SCAN_INTERVAL_MS;

      if (shouldDecode) {
        lastFrameDecodeAtRef.current = ts;
        const decodedText = await decodeCurrentFrame(video);
        if (decodedText && streamRef.current) {
          const now = Date.now();
          const isSameCooldown =
            lastScanRef.current.code === decodedText &&
            now - lastScanRef.current.at < DUPLICATE_COOLDOWN_MS;

          if (!isSameCooldown && !processingRef.current) {
            lastScanRef.current = { code: decodedText, at: now };
            recordScanOutcome(decodedText, 'Camera QR');
          }
        }
      }

      if (streamRef.current) {
        rafRef.current = requestAnimationFrame(scanVideoFrame);
      }
    },
    [decodeCurrentFrame, recordScanOutcome]
  );

  const refreshCameraDevices = useCallback(async (activeTrack) => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = allDevices.filter((d) => d.kind === 'videoinput');
      setCameras(videoInputs);
      const currentId = activeTrack?.getSettings?.()?.deviceId;
      if (currentId) {
        setSelectedDeviceId(currentId);
      } else if (videoInputs[0]?.deviceId) {
        setSelectedDeviceId(videoInputs[0].deviceId);
      }
    } catch {
      // Ignore device enumeration errors
    }
  }, []);

  const startCameraStream = useCallback(
    async ({ deviceId, nextFacing } = {}) => {
      setCameraError('');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Camera access is unavailable in this browser context. Upload a QR pass image or enter a registration code manually.'
        );
        return;
      }

      stopCamera();
      setCameraStarting(true);

      const targetFacing = nextFacing || facingMode;
      const videoConstraints = deviceId
        ? {
            deviceId: { exact: deviceId },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          }
        : {
            facingMode: { ideal: targetFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          };

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });
        streamRef.current = stream;

        const videoTrack = stream.getVideoTracks()[0];
        const caps = videoTrack?.getCapabilities ? videoTrack.getCapabilities() : {};
        setTorchSupported(Boolean(caps?.torch));
        setTorchOn(false);

        await refreshCameraDevices(videoTrack);
        setCameraActive(true);
      } catch (err) {
        // Retry with minimal constraints if exact device/ideal resolution failed
        if (deviceId || err?.name === 'OverconstrainedError') {
          try {
            const fallbackStream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            });
            streamRef.current = fallbackStream;
            const fallbackTrack = fallbackStream.getVideoTracks()[0];
            await refreshCameraDevices(fallbackTrack);
            setCameraActive(true);
            setCameraStarting(false);
            return;
          } catch {
            // Fall through to friendly error below
          }
        }

        const errMsg =
          err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError'
            ? 'Camera permission was denied. Allow camera access in your browser address bar, or use QR image upload / manual code entry.'
            : err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError'
              ? 'No camera device was detected on this device. Connect a webcam or use QR image upload / manual code entry.'
              : 'Could not start camera stream. Close other apps using the camera or enter the registration code below.';
        setCameraError(errMsg);
      } finally {
        setCameraStarting(false);
      }
    },
    [facingMode, refreshCameraDevices, stopCamera]
  );

  const handleStartCamera = () => {
    startCameraStream({ deviceId: selectedDeviceId || undefined, nextFacing: facingMode });
  };

  const handleSelectCamera = (nextId) => {
    setSelectedDeviceId(nextId);
    if (cameraActive) {
      startCameraStream({ deviceId: nextId });
    }
  };

  const handleSwitchCamera = () => {
    if (cameras.length > 1 && selectedDeviceId) {
      const currentIdx = cameras.findIndex((c) => c.deviceId === selectedDeviceId);
      const nextCamera = cameras[(currentIdx + 1) % cameras.length];
      if (nextCamera?.deviceId) {
        setSelectedDeviceId(nextCamera.deviceId);
        startCameraStream({ deviceId: nextCamera.deviceId });
        return;
      }
    }
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    startCameraStream({ nextFacing });
  };

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track || !torchSupported) return;
    const nextState = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: nextState }] });
      setTorchOn(nextState);
    } catch {
      setTorchSupported(false);
    }
  };

  useEffect(() => {
    if (!cameraActive || !streamRef.current || !videoRef.current) return;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    video
      .play()
      .then(() => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(scanVideoFrame);
      })
      .catch(() => {
        setCameraError('Unable to play camera preview. Try uploading a QR pass image instead.');
        stopCamera();
      });
  }, [cameraActive, scanVideoFrame, stopCamera]);

  const handleUploadQrImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const imgUrl = URL.createObjectURL(file);
    try {
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('Selected file could not be read as an image.'));
        img.src = imgUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Unable to inspect image.');
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      });

      if (!decoded || !decoded.data) {
        const failOutcome = {
          id: `${Date.now()}`,
          status: 'error',
          title: 'No QR code detected',
          message: 'Make sure the uploaded image contains a clear, unobstructed CampusHub QR pass.',
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        };
        playScanTone('error', soundEnabled);
        setLastResult(failOutcome);
        return;
      }

      await recordScanOutcome(decoded.data, 'QR Image');
    } catch (err) {
      playScanTone('error', soundEnabled);
      setLastResult({
        id: `${Date.now()}`,
        status: 'error',
        title: 'Image scan failed',
        message: err.message,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      });
    } finally {
      URL.revokeObjectURL(imgUrl);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!manualCode.trim() || submitting) return;
    await recordScanOutcome(manualCode, 'Code Entry');
    setManualCode('');
  };

  if (!event) return null;

  const isLocked = !event.hasStarted;
  const hasProgressStats =
    typeof approvedCount === 'number' && typeof presentCount === 'number';

  return (
    <section className="card card--glow qr-scanner-card" aria-label="Camera QR Check-In Desk">
      <div className="qr-scanner-header">
        <div>
          <div className="qr-pass-eyebrow">
            <Camera size={15} aria-hidden="true" />
            <span>Live Camera QR Check-In</span>
            {hasProgressStats && (
              <span className="qr-progress-counter tabular-nums">
                · {presentCount} / {approvedCount} Present
              </span>
            )}
          </div>
          <h2 style={{ fontSize: 'var(--text-h3)', fontWeight: 800, marginTop: 4 }}>
            Scan Attendee Passes
          </h2>
          <p style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)', marginTop: 2 }}>
            Point your device camera at an attendee QR pass to mark Present instantly, or use QR image / manual fallback.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="btn-icon"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label={soundEnabled ? 'Mute scan confirmation chime' : 'Enable scan confirmation chime'}
            title={soundEnabled ? 'Sound chime on' : 'Sound chime muted'}
          >
            {soundEnabled ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
          </button>

          {!cameraActive ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={isLocked || cameraStarting}
              onClick={handleStartCamera}
            >
              <Camera size={16} aria-hidden="true" />
              <span>{cameraStarting ? 'Starting Camera...' : 'Start Camera Scanner'}</span>
            </button>
          ) : (
            <button type="button" className="btn btn-danger" onClick={stopCamera}>
              <CameraOff size={16} aria-hidden="true" />
              <span>Stop Camera</span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleUploadQrImage}
          />
          <button
            type="button"
            className="btn btn-secondary"
            disabled={isLocked || submitting}
            onClick={() => fileInputRef.current?.click()}
          >
            <ImageUp size={16} aria-hidden="true" />
            <span>Scan QR Image</span>
          </button>
        </div>
      </div>

      {isLocked && (
        <div className="alert-banner alert-banner--warning">
          <Clock size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          <div>
            <strong>Check-In Opens at Event Start</strong>
            <p style={{ marginTop: 4 }}>
              QR check-in unlocks automatically on {formatDate(event.date)} at{' '}
              {formatTimeRange(event.startTime, event.endTime)}.
            </p>
          </div>
        </div>
      )}

      {cameraError && (
        <div className="alert-banner alert-banner--warning" role="alert">
          <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{cameraError}</span>
        </div>
      )}

      <div className="qr-scanner-grid">
        <div className="qr-scanner-stage">
          {cameraActive ? (
            <>
              <div className="qr-video-wrap" data-paused={cameraPaused || undefined}>
                <video ref={videoRef} playsInline muted className="qr-video-feed" />
                <canvas ref={canvasRef} className="sr-only" aria-hidden="true" />

                <div className="qr-viewfinder" aria-hidden="true">
                  <div className="qr-viewfinder-frame">
                    <span className="qr-corner qr-corner--tl" />
                    <span className="qr-corner qr-corner--tr" />
                    <span className="qr-corner qr-corner--bl" />
                    <span className="qr-corner qr-corner--br" />
                    {!cameraPaused && <div className="qr-scan-beam" />}
                  </div>
                  <div className="qr-viewfinder-caption">
                    {submitting
                      ? 'Verifying attendee pass...'
                      : cameraPaused
                        ? 'Scanning paused'
                        : 'Align attendee QR pass inside frame'}
                  </div>
                </div>

                {hudFlash && (
                  <div
                    className={`qr-hud-toast qr-hud-toast--${hudFlash.status}`}
                    role="status"
                    aria-live="polite"
                  >
                    {hudFlash.status === 'error' ? (
                      <AlertTriangle size={16} aria-hidden="true" />
                    ) : (
                      <CheckCircle2 size={16} aria-hidden="true" />
                    )}
                    <span>{hudFlash.title}</span>
                  </div>
                )}
              </div>

              <div className="qr-camera-toolbar">
                {cameras.length > 1 && (
                  <div className="qr-camera-select-wrap">
                    <CustomSelect
                      size="sm"
                      leadingIcon={Camera}
                      aria-label="Select camera device"
                      value={selectedDeviceId}
                      onChange={(e) => handleSelectCamera(e.target.value)}
                      options={cameras.map((cam, index) => ({
                        value: cam.deviceId,
                        label: cam.label || `Camera ${index + 1}`,
                      }))}
                    />
                  </div>
                )}

                <div className="qr-camera-toolbar-actions">
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => setCameraPaused((p) => !p)}
                  >
                    {cameraPaused ? (
                      <>
                        <Play size={14} aria-hidden="true" />
                        <span>Resume Scan</span>
                      </>
                    ) : (
                      <>
                        <Pause size={14} aria-hidden="true" />
                        <span>Pause Scan</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={handleSwitchCamera}
                    title="Switch between front and back cameras"
                  >
                    <SwitchCamera size={14} aria-hidden="true" />
                    <span>Flip Camera</span>
                  </button>

                  {torchSupported && (
                    <button
                      type="button"
                      className={`btn btn-sm ${torchOn ? 'btn-primary' : 'btn-ghost'}`}
                      onClick={handleToggleTorch}
                      aria-pressed={torchOn}
                    >
                      <Flashlight size={14} aria-hidden="true" />
                      <span>{torchOn ? 'Light On' : 'Flashlight'}</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="qr-camera-idle">
              <div className="qr-camera-idle-frame" aria-hidden="true">
                <span className="qr-corner qr-corner--tl" />
                <span className="qr-corner qr-corner--tr" />
                <span className="qr-corner qr-corner--bl" />
                <span className="qr-corner qr-corner--br" />
                <Camera size={28} />
              </div>
              <div className="qr-camera-idle-copy">
                <h3>Device Camera Scanner Ready</h3>
                <p>
                  {isLocked
                    ? 'Camera check-in activates when the event start time is reached.'
                    : 'Open your webcam or phone camera to scan student QR passes in real time.'}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={isLocked || cameraStarting}
                  onClick={handleStartCamera}
                >
                  <Camera size={16} aria-hidden="true" />
                  <span>{cameraStarting ? 'Starting Camera...' : 'Open Camera Scanner'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={isLocked || submitting}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImageUp size={16} aria-hidden="true" />
                  <span>Upload QR Image</span>
                </button>
              </div>
            </div>
          )}

          <form className="qr-manual-box" onSubmit={handleManualSubmit}>
            <label htmlFor="qr-manual-input" className="form-label">
              Manual / Handheld Scanner Fallback
            </label>
            <div className="qr-manual-row">
              <input
                id="qr-manual-input"
                type="text"
                className="form-control mono"
                placeholder="Enter reference (e.g. R-0004) or paste QR payload"
                value={manualCode}
                disabled={isLocked || submitting}
                onChange={(e) => setManualCode(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-secondary"
                disabled={isLocked || submitting || !manualCode.trim()}
              >
                <UserCheck size={16} aria-hidden="true" />
                <span>{submitting ? 'Checking in...' : 'Check In'}</span>
              </button>
            </div>
            <span className="form-hint">
              Works with typed references (<span className="mono">R-0004</span>) and USB/Bluetooth barcode scanners.
            </span>
          </form>
        </div>

        <div className="qr-scanner-feedback" aria-live="polite">
          {lastResult ? (
            <div
              className={`alert-banner ${
                lastResult.status === 'success'
                  ? 'alert-banner--success'
                  : lastResult.status === 'duplicate'
                    ? 'alert-banner--info'
                    : 'alert-banner--error'
              }`}
            >
              {lastResult.status === 'error' ? (
                <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              ) : (
                <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              )}
              <div>
                <strong>{lastResult.title}</strong>
                <p style={{ marginTop: 4 }}>{lastResult.message}</p>
              </div>
            </div>
          ) : (
            <div className="qr-empty-result">
              <QrCode size={22} aria-hidden="true" />
              <div>
                <div style={{ fontWeight: 700, fontSize: 'var(--text-label)' }}>
                  Ready for camera check-ins
                </div>
                <p style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                  Approved attendees scanned by camera are instantly marked Present in the roster.
                </p>
              </div>
            </div>
          )}

          {scanHistory.length > 0 && (
            <div className="qr-history-list">
              <div className="qr-history-title">Recent Scans ({scanHistory.length})</div>
              {scanHistory.map((item) => (
                <div key={item.id} className="qr-history-row">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 'var(--text-caption)' }}>
                      {item.title}
                    </div>
                    <div
                      className="tabular-nums"
                      style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}
                    >
                      {item.timestamp}
                    </div>
                  </div>
                  <StatusBadge
                    status={
                      item.status === 'success'
                        ? 'Present'
                        : item.status === 'duplicate'
                          ? 'Approved'
                          : 'Rejected'
                    }
                    label={
                      item.status === 'success'
                        ? 'Checked In'
                        : item.status === 'duplicate'
                          ? 'Duplicate'
                          : 'Blocked'
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
