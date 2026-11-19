import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  ImageUp,
  QrCode,
  ScanLine,
  UserCheck,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { formatDate, formatTimeRange } from '../../utils/formatters.js';
import { StatusBadge } from './StatusBadge.jsx';

export function QrCheckInScanner({ event, organizerUser, onCheckedIn }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastScanRef = useRef({ code: '', at: 0 });
  const processingRef = useRef(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [scanHistory, setScanHistory] = useState([]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  // Stop camera if event changes or locks
  useEffect(() => {
    stopCamera();
    setLastResult(null);
  }, [event?.id, stopCamera]);

  const recordScanOutcome = useCallback(
    async (rawCode, sourceLabel) => {
      const cleaned = String(rawCode || '').trim();
      if (!cleaned || !event || processingRef.current) return;

      processingRef.current = true;
      setSubmitting(true);
      try {
        const res = await api.checkInByQrCode(organizerUser, event.id, cleaned);
        const attendeeName = res.registration.user?.name || 'Attendee';
        const outcome = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          status: res.alreadyCheckedIn ? 'duplicate' : 'success',
          title: res.alreadyCheckedIn
            ? `Already checked in (${res.registration.reference})`
            : `Checked in: ${attendeeName}`,
          message: res.alreadyCheckedIn
            ? `${attendeeName} (${res.registration.reference}) was already marked Present.`
            : `${attendeeName} (${res.registration.reference}) marked Present via ${sourceLabel}.`,
          registration: res.registration,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        };
        setLastResult(outcome);
        setScanHistory((prev) => [outcome, ...prev].slice(0, 8));
        if (!res.alreadyCheckedIn && onCheckedIn) {
          onCheckedIn(res.registration);
        }
      } catch (err) {
        const outcome = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          status: 'error',
          title: 'Check-in failed',
          message: err.message,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        };
        setLastResult(outcome);
        setScanHistory((prev) => [outcome, ...prev].slice(0, 8));
      } finally {
        processingRef.current = false;
        setSubmitting(false);
      }
    },
    [event, organizerUser, onCheckedIn]
  );

  const scanVideoFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });

        if (decoded && decoded.data) {
          const now = Date.now();
          const isSameCooldown =
            lastScanRef.current.code === decoded.data && now - lastScanRef.current.at < 2600;
          if (!isSameCooldown && !processingRef.current) {
            lastScanRef.current = { code: decoded.data, at: now };
            recordScanOutcome(decoded.data, 'Camera QR');
          }
        }
      }
    }

    rafRef.current = requestAnimationFrame(scanVideoFrame);
  }, [recordScanOutcome]);

  const handleStartCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Camera access is unavailable in this browser context. Upload a QR pass image or enter a registration code manually.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch (err) {
      setCameraError(
        err?.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access or use QR image upload / manual code entry.'
          : 'Could not start camera stream. Upload a QR pass image or type the registration code below.'
      );
    }
  };

  useEffect(() => {
    if (!cameraActive || !streamRef.current || !videoRef.current) return;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    video
      .play()
      .then(() => {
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
        setLastResult({
          id: `${Date.now()}`,
          status: 'error',
          title: 'No QR code detected',
          message: 'Make sure the uploaded image contains a clear, unobstructed CampusHub QR pass.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        });
        return;
      }

      await recordScanOutcome(decoded.data, 'QR Image');
    } catch (err) {
      setLastResult({
        id: `${Date.now()}`,
        status: 'error',
        title: 'Image scan failed',
        message: err.message,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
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

  return (
    <section className="card card--glow qr-scanner-card" aria-label="QR Check-In Desk">
      <div className="qr-scanner-header">
        <div>
          <div className="qr-pass-eyebrow">
            <QrCode size={15} aria-hidden="true" />
            <span>Instant QR Check-In Desk</span>
          </div>
          <h2 style={{ fontSize: 'var(--text-h3)', fontWeight: 800, marginTop: 4 }}>
            Scan Attendee Passes
          </h2>
          <p style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)', marginTop: 2 }}>
            Scan live via camera, upload a student QR PNG, or type/scan a registration code (e.g.{' '}
            <span className="mono">R-0004</span>).
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {!cameraActive ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={isLocked}
              onClick={handleStartCamera}
            >
              <Camera size={16} aria-hidden="true" />
              <span>Start Camera Scanner</span>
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
        <div className="alert-banner alert-banner--warning">
          <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{cameraError}</span>
        </div>
      )}

      <div className="qr-scanner-grid">
        <div className="qr-scanner-stage">
          {cameraActive ? (
            <div className="qr-video-wrap">
              <video ref={videoRef} playsInline muted className="qr-video-feed" />
              <canvas ref={canvasRef} className="sr-only" aria-hidden="true" />
              <div className="qr-reticle" aria-hidden="true">
                <ScanLine size={20} className="qr-reticle-icon" />
                <span>Align attendee QR pass inside frame</span>
              </div>
            </div>
          ) : (
            <form className="qr-manual-box" onSubmit={handleManualSubmit}>
              <label htmlFor="qr-manual-input" className="form-label">
                Manual / Handheld Scanner Code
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
                  className="btn btn-primary"
                  disabled={isLocked || submitting || !manualCode.trim()}
                >
                  <UserCheck size={16} aria-hidden="true" />
                  <span>{submitting ? 'Checking in...' : 'Check In'}</span>
                </button>
              </div>
              <span className="form-hint">
                USB/Bluetooth QR scanners that emulate keyboard input work directly in this field.
              </span>
            </form>
          )}

          {cameraActive && (
            <form className="qr-manual-row" onSubmit={handleManualSubmit}>
              <label htmlFor="qr-manual-inline" className="sr-only">
                Manual registration code fallback
              </label>
              <input
                id="qr-manual-inline"
                type="text"
                className="form-control mono"
                placeholder="Fallback: enter reference (e.g. R-0004)"
                value={manualCode}
                disabled={isLocked || submitting}
                onChange={(e) => setManualCode(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-secondary"
                disabled={isLocked || submitting || !manualCode.trim()}
              >
                Check In
              </button>
            </form>
          )}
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
                  Ready for check-in scans
                </div>
                <p style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                  Approved attendees scanned here are immediately marked Present in the roster.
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
