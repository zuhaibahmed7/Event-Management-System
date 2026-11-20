import React, { useCallback, useEffect, useId, useState } from 'react';
import { Bell, BellOff, BellRing, Check } from 'lucide-react';
import { EVENT_STATUS, REG_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api, REMINDER_LEAD_OPTIONS, subscribeStore } from '../../services/api.js';
import { formatDateTime } from '../../utils/formatters.js';
import { CustomSelect } from './FormControls.jsx';

export function RemindMeControl({
  event,
  registration,
  variant = 'card',
}) {
  const { user, isGuest } = useAuth();
  const { showToast } = useToast();
  const selectId = useId();

  const [reminder, setReminder] = useState(null);
  const [selectedMinutes, setSelectedMinutes] = useState(1440);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isEligible = Boolean(
    !isGuest &&
      user?.id &&
      event &&
      event.status === EVENT_STATUS.PUBLISHED &&
      !event.hasStarted &&
      registration &&
      (registration.status === REG_STATUS.APPROVED || registration.status === REG_STATUS.PENDING)
  );

  const loadReminder = useCallback(async () => {
    if (!isEligible || !user?.id || !event?.id) {
      setReminder(null);
      setLoading(false);
      return;
    }
    try {
      const existing = await api.getUserEventReminder(user.id, event.id);
      setReminder(existing);
      if (existing?.leadMinutes) {
        setSelectedMinutes(existing.leadMinutes);
      }
    } finally {
      setLoading(false);
    }
  }, [isEligible, user?.id, event?.id]);

  useEffect(() => {
    loadReminder();
    if (!isEligible) return undefined;
    return subscribeStore(() => {
      loadReminder();
    });
  }, [loadReminder, isEligible]);

  const handleSchedule = async (minutes) => {
    if (!isEligible || saving) return;
    setSaving(true);
    try {
      const res = await api.scheduleEventReminder(user, event.id, minutes);
      setReminder(res.reminder);
      setSelectedMinutes(res.reminder.leadMinutes);
      const leadLabel = minutes === 60 ? '1 hour before' : '24 hours before';
      showToast({
        title: res.deliveredImmediately ? 'Reminder delivered' : 'Reminder scheduled',
        description: res.deliveredImmediately
          ? `Event starts soon — in-app reminder added for "${event.title}".`
          : `You will receive an in-app notification ${leadLabel} "${event.title}" starts.`,
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Could not schedule reminder',
        description: err.message,
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!isEligible || saving) return;
    setSaving(true);
    try {
      await api.removeEventReminder(user, event.id);
      setReminder(null);
      showToast({
        title: 'Reminder turned off',
        description: `Removed scheduled reminder for "${event.title}".`,
        type: 'info',
      });
    } catch (err) {
      showToast({
        title: 'Could not remove reminder',
        description: err.message,
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  if (!isEligible) {
    if (variant === 'compact') {
      return (
        <span style={{ fontSize: 'var(--text-caption)', color: 'var(--text-muted)' }}>
          —
        </span>
      );
    }
    return null;
  }

  if (variant === 'compact') {
    const currentValue = reminder ? String(reminder.leadMinutes) : '';
    return (
      <div className="remind-compact">
        <label htmlFor={selectId} className="sr-only">
          Remind me for {event.title}
        </label>
        <Bell
          size={14}
          aria-hidden="true"
          style={{
            color: reminder ? 'var(--accent-highlight)' : 'var(--text-muted)',
            flexShrink: 0,
          }}
        />
        <CustomSelect
          id={selectId}
          size="sm"
          disabled={loading || saving}
          value={currentValue}
          placeholder={reminder ? 'Turn off reminder' : 'Remind me...'}
          aria-label={`Remind me before ${event.title}`}
          style={{ minWidth: 148 }}
          minMenuWidth={185}
          onChange={(e) => {
            const val = e.target.value;
            if (!val) {
              handleRemove();
            } else {
              handleSchedule(Number(val));
            }
          }}
          options={REMINDER_LEAD_OPTIONS.map((opt) => ({
            value: String(opt.value),
            label: opt.label,
          }))}
        />
      </div>
    );
  }

  const activeLeadLabel =
    reminder?.leadMinutes === 60
      ? '1 hour before'
      : reminder?.leadMinutes === 1440
        ? '24 hours before'
        : '';

  const isSameSelection = reminder && reminder.leadMinutes === selectedMinutes;

  return (
    <div className="remind-card" aria-label="Event reminder settings">
      <div className="remind-header">
        <div className="remind-title-row">
          {reminder ? (
            <BellRing size={17} style={{ color: 'var(--accent-highlight)' }} aria-hidden="true" />
          ) : (
            <Bell size={17} style={{ color: 'var(--accent-highlight)' }} aria-hidden="true" />
          )}
          <span style={{ fontWeight: 700, fontSize: 'var(--text-label)' }}>Remind Me</span>
        </div>
        {reminder && (
          <span className="status-badge status-badge--info">
            <Check size={12} aria-hidden="true" />
            <span>{activeLeadLabel}</span>
          </span>
        )}
      </div>

      <p style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
        Schedule an in-app notification before this event begins.
      </p>

      <div className="remind-options" role="group" aria-label="Reminder timing">
        {REMINDER_LEAD_OPTIONS.map((opt) => {
          const active = selectedMinutes === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              className="remind-option-btn"
              data-selected={active}
              aria-pressed={active}
              disabled={loading || saving}
              onClick={() => setSelectedMinutes(opt.value)}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {reminder && (
        <div className="remind-scheduled-note tabular-nums">
          {reminder.delivered
            ? 'Reminder delivered to your in-app notifications.'
            : `Scheduled for ${formatDateTime(reminder.remindAt)}`}
        </div>
      )}

      <div className="remind-actions">
        {!isSameSelection && (
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            disabled={loading || saving}
            onClick={() => handleSchedule(selectedMinutes)}
            style={{ flex: 1 }}
          >
            <BellRing size={14} aria-hidden="true" />
            <span>
              {saving
                ? 'Saving...'
                : reminder
                  ? 'Update reminder'
                  : 'Set reminder'}
            </span>
          </button>
        )}

        {reminder && (
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            disabled={loading || saving}
            onClick={handleRemove}
          >
            <BellOff size={14} aria-hidden="true" />
            <span>Turn off</span>
          </button>
        )}
      </div>
    </div>
  );
}
