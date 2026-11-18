import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Mail,
  MessageCircle,
  Send,
  Share2,
} from 'lucide-react';
import { BRAND } from '../../config/brand.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate, formatTimeRange } from '../../utils/formatters.js';

async function copyTextToClipboard(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!ok) {
    throw new Error('Clipboard access is unavailable.');
  }
}

export function SocialShare({ event, url, title = 'Share this Event' }) {
  const { showToast } = useToast();
  const urlInputId = useId();
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const shareUrl = useMemo(() => {
    if (url) return url;
    if (typeof window !== 'undefined' && event?.id) {
      return `${window.location.origin}/events/${event.id}`;
    }
    if (typeof window !== 'undefined') {
      return window.location.href;
    }
    return '';
  }, [url, event?.id]);

  const shareMessage = useMemo(() => {
    if (!event) return '';
    const when = [formatDate(event.date), formatTimeRange(event.startTime, event.endTime)]
      .filter(Boolean)
      .join(' · ');
    const where = event.venueName ? ` at ${event.venueName}` : '';
    return `${event.title} (${when}${where}) on ${BRAND.name}`;
  }, [event]);

  const channels = useMemo(() => {
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedMsg = encodeURIComponent(shareMessage);
    const encodedFullText = encodeURIComponent(`${shareMessage}\n${shareUrl}`);
    const emailSubject = encodeURIComponent(`${BRAND.name} Event: ${event?.title || 'Campus Event'}`);
    const emailBody = encodeURIComponent(
      `Check out this campus event on ${BRAND.name}:\n\n${shareMessage}\n\nEvent link: ${shareUrl}`
    );

    return [
      {
        key: 'email',
        label: 'Email',
        href: `mailto:?subject=${emailSubject}&body=${emailBody}`,
        external: false,
        Icon: Mail,
        ariaLabel: `Share ${event?.title || 'event'} via Email`,
      },
      {
        key: 'whatsapp',
        label: 'WhatsApp',
        href: `https://wa.me/?text=${encodedFullText}`,
        external: true,
        Icon: MessageCircle,
        ariaLabel: `Share ${event?.title || 'event'} on WhatsApp`,
      },
      {
        key: 'telegram',
        label: 'Telegram',
        href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedMsg}`,
        external: true,
        Icon: Send,
        ariaLabel: `Share ${event?.title || 'event'} on Telegram`,
      },
      {
        key: 'linkedin',
        label: 'LinkedIn',
        href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
        external: true,
        Icon: Share2,
        ariaLabel: `Share ${event?.title || 'event'} on LinkedIn`,
      },
      {
        key: 'x',
        label: 'X',
        href: `https://twitter.com/intent/tweet?text=${encodedMsg}&url=${encodedUrl}`,
        external: true,
        Icon: Share2,
        ariaLabel: `Share ${event?.title || 'event'} on X`,
      },
    ];
  }, [event?.title, shareMessage, shareUrl]);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    try {
      await copyTextToClipboard(shareUrl);
      setCopied(true);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => setCopied(false), 2200);
      showToast({
        title: 'Event link copied',
        description: 'Ready to paste and share with classmates.',
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Copy failed',
        description: err.message || 'Could not access clipboard.',
        type: 'error',
      });
    }
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: event?.title || BRAND.name,
        text: shareMessage,
        url: shareUrl,
      });
    } catch (err) {
      if (err?.name !== 'AbortError') {
        showToast({
          title: 'Share cancelled',
          description: 'Use the copy or messaging buttons instead.',
          type: 'info',
        });
      }
    }
  };

  if (!event) return null;

  return (
    <section className="card share-card" aria-label="Share event">
      <div className="share-header">
        <div className="share-title-group">
          <Share2 size={18} style={{ color: 'var(--accent-highlight)' }} aria-hidden="true" />
          <h2 style={{ fontSize: 'var(--text-h3)', fontWeight: 700 }}>{title}</h2>
        </div>
        {canNativeShare && (
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={handleNativeShare}
            aria-label="Open device share sheet"
          >
            <Share2 size={14} aria-hidden="true" />
            <span>Share</span>
          </button>
        )}
      </div>

      <div className="share-link-row">
        <label htmlFor={urlInputId} className="sr-only">
          Event share link
        </label>
        <input
          id={urlInputId}
          type="text"
          readOnly
          value={shareUrl}
          onFocus={(e) => e.target.select()}
          className="share-url-input"
          aria-label="Event URL"
        />
        <button
          type="button"
          className={`btn btn-sm ${copied ? 'btn-success' : 'btn-secondary'}`}
          onClick={handleCopy}
          aria-live="polite"
        >
          {copied ? (
            <>
              <Check size={15} aria-hidden="true" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy size={15} aria-hidden="true" />
              <span>Copy link</span>
            </>
          )}
        </button>
      </div>

      <div>
        <div
          style={{
            fontSize: 'var(--text-caption)',
            color: 'var(--text-secondary)',
            fontWeight: 600,
            marginBottom: '8px',
          }}
        >
          Share via email or messaging
        </div>
        <div className="share-channels">
          {channels.map(({ key, label, href, external, Icon, ariaLabel }) => (
            <a
              key={key}
              href={href}
              target={external ? '_blank' : undefined}
              rel={external ? 'noopener noreferrer' : undefined}
              className="share-channel-btn"
              aria-label={ariaLabel}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{label}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
