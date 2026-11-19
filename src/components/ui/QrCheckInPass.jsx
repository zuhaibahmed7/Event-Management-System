import React, { useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, CheckCircle2, Clock, Copy, Download, QrCode } from 'lucide-react';
import { ATTENDANCE_STATUS, REG_STATUS } from '../../config/brand.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate, formatTimeRange } from '../../utils/formatters.js';
import { buildCheckInPayload } from '../../utils/qrCheckIn.js';
import { StatusBadge } from './StatusBadge.jsx';

export function QrCheckInPass({ registration }) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const payload = useMemo(() => buildCheckInPayload(registration), [registration]);

  const qrMatrix = useMemo(() => {
    if (!payload || registration?.status !== REG_STATUS.APPROVED) return null;
    try {
      const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
      const size = qr.modules.size;
      const cells = [];
      for (let r = 0; r < size; r += 1) {
        for (let c = 0; c < size; c += 1) {
          if (qr.modules.get(r, c)) {
            cells.push(`M${c},${r}h1v1h-1z`);
          }
        }
      }
      return { size, pathData: cells.join('') };
    } catch {
      return null;
    }
  }, [payload, registration?.status]);

  if (!registration) return null;

  if (registration.status === REG_STATUS.PENDING) {
    return (
      <div className="qr-pass-card qr-pass-card--locked">
        <div className="qr-pass-locked-icon" aria-hidden="true">
          <Clock size={22} />
        </div>
        <div>
          <h3 style={{ fontSize: 'var(--text-h4)', fontWeight: 700 }}>
            QR Check-In Pass Pending Approval
          </h3>
          <p style={{ fontSize: 'var(--text-label)', color: 'var(--text-secondary)', marginTop: 4 }}>
            Your digital QR pass for <span className="mono">{registration.reference}</span> unlocks
            as soon as the organizer approves your registration.
          </p>
        </div>
      </div>
    );
  }

  if (registration.status !== REG_STATUS.APPROVED || !qrMatrix) {
    return null;
  }

  const isCheckedIn = registration.attendance === ATTENDANCE_STATUS.PRESENT;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(registration.reference);
      setCopied(true);
      showToast({
        title: 'Registration code copied',
        description: `Copied ${registration.reference} to clipboard.`,
        type: 'success',
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast({
        title: 'Clipboard unavailable',
        description: `Use reference ${registration.reference} at the check-in desk.`,
        type: 'info',
      });
    }
  };

  const handleDownloadPng = () => {
    const styles = getComputedStyle(document.documentElement);
    const lightBg = styles.getPropertyValue('--surface-light').trim() || 'white';
    const darkFg = styles.getPropertyValue('--text-on-primary').trim() || 'black';

    const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
    const modules = qr.modules.size;
    const quiet = 4;
    const scale = 10;
    const dim = (modules + quiet * 2) * scale;

    const canvas = document.createElement('canvas');
    canvas.width = dim;
    canvas.height = dim;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = lightBg;
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = darkFg;

    for (let r = 0; r < modules; r += 1) {
      for (let c = 0; c < modules; c += 1) {
        if (qr.modules.get(r, c)) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `campushub-pass-${registration.reference.toLowerCase()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    showToast({
      title: 'QR pass downloaded',
      description: `Saved PNG ticket for ${registration.reference}.`,
      type: 'success',
    });
  };

  return (
    <section className="qr-pass-card" aria-label="Digital QR Check-In Pass">
      <div className="qr-pass-frame">
        <svg
          viewBox={`-2 -2 ${qrMatrix.size + 4} ${qrMatrix.size + 4}`}
          className="qr-pass-svg"
          role="img"
          aria-label={`QR check-in pass for registration ${registration.reference}`}
        >
          <rect
            x="-2"
            y="-2"
            width={qrMatrix.size + 4}
            height={qrMatrix.size + 4}
            fill="var(--surface-light)"
          />
          <path d={qrMatrix.pathData} fill="var(--text-on-primary)" />
        </svg>
      </div>

      <div className="qr-pass-details">
        <div className="qr-pass-top">
          <span className="qr-pass-eyebrow">
            <QrCode size={14} aria-hidden="true" />
            <span>Digital Check-In Pass</span>
          </span>
          <StatusBadge
            status={isCheckedIn ? 'Present' : 'Approved'}
            label={isCheckedIn ? 'Checked In' : 'Ready to Scan'}
          />
        </div>

        <div>
          <div className="qr-pass-ref mono">{registration.reference}</div>
          <div style={{ fontWeight: 700, fontSize: 'var(--text-h4)', marginTop: 2 }}>
            {registration.user?.name || 'Attendee'}
          </div>
          {registration.event && (
            <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)', marginTop: 4 }}>
              {registration.event.title} · {formatDate(registration.event.date)} (
              {formatTimeRange(registration.event.startTime, registration.event.endTime)})
            </div>
          )}
        </div>

        {isCheckedIn ? (
          <div className="qr-pass-checked-note">
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>
              Attendance recorded{registration.checkedInBy ? ` by ${registration.checkedInBy}` : ''}.
            </span>
          </div>
        ) : (
          <p style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            Present this QR code at the venue entrance. Organizers scan it to mark your attendance
            instantly.
          </p>
        )}

        <div className="qr-pass-actions">
          <button type="button" className="btn btn-sm btn-secondary" onClick={handleDownloadPng}>
            <Download size={14} aria-hidden="true" />
            <span>Download QR PNG</span>
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={handleCopyCode}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span>{copied ? 'Copied' : 'Copy Code'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
