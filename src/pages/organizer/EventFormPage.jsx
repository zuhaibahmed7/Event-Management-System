import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Info, Save } from 'lucide-react';
import { EVENT_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api, detectVenueClash } from '../../services/api.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import {
  DatePicker,
  FormInput,
  SelectField,
  TimePicker,
} from '../../components/ui/FormControls.jsx';

const PALETTE_OPTIONS = [
  { value: 'indigo', label: 'Teal & Cream (Seminar)' },
  { value: 'cyan', label: 'Burnt Orange & Peach (Workshop)' },
  { value: 'violet', label: 'Orange & Deep Teal (Competition)' },
  { value: 'emerald', label: 'Deep Teal & Peach (Career Fair)' },
  { value: 'amber', label: 'Burnt Amber & Espresso (Society)' },
  { value: 'teal', label: 'Copper & Espresso (Sports)' },
  { value: 'rose', label: 'Peach & Teal (Cultural)' },
];

export default function EventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [venues, setVenues] = useState([]);
  const [categories, setCategories] = useState([]);
  const [existingEvent, setExistingEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [form, setForm] = useState({
    title: '',
    description: '',
    categoryId: '',
    venueId: '',
    date: '2026-11-26',
    startTime: '10:00',
    endTime: '12:00',
    seatLimit: 60,
    registrationDeadline: '2026-11-25T20:00',
    approvalRequired: false,
    feeNote: 'Free for university students',
    coverPalette: 'indigo',
    coverImage: '',
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    setFieldErrors({});
    Promise.all([
      api.getVenues({ activeOnly: true }),
      api.getCategories({ activeOnly: true }),
      isEdit ? api.getEventById(id) : Promise.resolve(null),
    ])
      .then(([vens, cats, ev]) => {
        if (!active) return;
        setVenues(vens);
        setCategories(cats);
        if (isEdit) {
          if (!ev) {
            setExistingEvent(null);
            setLoadError('Event not found.');
            return;
          }
          setExistingEvent(ev);
          setForm({
            title: ev.title,
            description: ev.description,
            categoryId: ev.categoryId,
            venueId: ev.venueId,
            date: ev.date,
            startTime: ev.startTime,
            endTime: ev.endTime,
            seatLimit: ev.seatLimit,
            registrationDeadline: ev.registrationDeadline,
            approvalRequired: ev.approvalRequired,
            feeNote: ev.feeNote || '',
            coverPalette: ev.coverPalette || 'indigo',
            coverImage: ev.coverImage || '',
          });
        } else {
          setExistingEvent(null);
          setForm({
            title: '',
            description: '',
            categoryId: cats[0]?.id || '',
            venueId: vens[0]?.id || '',
            date: '2026-11-26',
            startTime: '10:00',
            endTime: '12:00',
            seatLimit: Math.min(80, vens[0]?.capacity || 60),
            registrationDeadline: '2026-11-25T20:00',
            approvalRequired: false,
            feeNote: 'Free for university students',
            coverPalette: 'indigo',
            coverImage: '',
          });
        }
      })
      .catch((err) => {
        if (active) setLoadError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const selectedVenue = useMemo(
    () => venues.find((v) => v.id === form.venueId) || null,
    [venues, form.venueId]
  );

  // Live Venue/Time Clash Warning (against Published events)
  const liveClash = useMemo(() => {
    return detectVenueClash({
      venueId: form.venueId,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      excludeEventId: isEdit ? id : null,
    });
  }, [form.venueId, form.date, form.startTime, form.endTime, isEdit, id]);

  const isLockedStatus =
    existingEvent &&
    (existingEvent.status === EVENT_STATUS.COMPLETED ||
      existingEvent.status === EVENT_STATUS.CANCELLED);

  const updateField = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setSaving(true);
    try {
      if (isEdit) {
        const updated = await api.updateEvent(user, id, form);
        showToast({
          title: 'Event updated',
          description: `"${updated.title}" changes saved.`,
          type: 'success',
        });
        navigate(`/organizer/events/${updated.id}`);
      } else {
        const created = await api.createEvent(user, form);
        showToast({
          title: 'Draft event created',
          description: `"${created.title}" saved as Draft. Publish when ready.`,
          type: 'success',
        });
        navigate(`/organizer/events/${created.id}`);
      }
    } catch (err) {
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      showToast({
        title: 'Validation error',
        description: err.message,
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Organizer', to: '/organizer' },
        { label: 'My Events', to: '/organizer/events' },
        { label: isEdit ? 'Edit Event' : 'Create Event' },
      ]}
    >
      <div className="stack-v" style={{ maxWidth: 820 }}>
        <div>
          <Link to="/organizer/events" className="btn btn-sm btn-ghost">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to events</span>
          </Link>
        </div>

        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">{isEdit ? 'Edit Event' : 'Create Draft Event'}</h1>
            <p className="page-subtitle">
              {isEdit
                ? 'Update event schedule, venue, or capacity. Published events re-check venue clashes.'
                : 'New events start as Draft (invisible to the public) until you publish them.'}
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={5} />
        ) : loadError ? (
          <ErrorState description={loadError} />
        ) : isLockedStatus ? (
          <div className="alert-banner alert-banner--error">
            <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
            <div>
              <strong>Editing Locked ({existingEvent.status})</strong>
              <p style={{ marginTop: 4 }}>
                {existingEvent.status} events cannot be edited. Return to the event overview to
                view reports or attendance.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="card stack-v" style={{ gap: 20 }}>
            {/* Live Venue/Time Clash Amber Alert */}
            {liveClash && (
              <div className="alert-banner alert-banner--warning" role="alert">
                <AlertTriangle size={19} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Schedule Clash Warning</strong>
                  <p style={{ marginTop: 4 }}>{liveClash.message}</p>
                  <p style={{ marginTop: 4, fontSize: 'var(--text-caption)' }}>
                    Back-to-back events (e.g., starting at {liveClash.conflictingEndTime}) are
                    permitted. Overlapping published events must be resolved before publishing.
                  </p>
                </div>
              </div>
            )}

            <FormInput
              label="Event Title"
              required
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              error={fieldErrors.title}
              placeholder="e.g. National Robotics & Embedded Systems Symposium"
            />

            <FormInput
              label="Event Description"
              required
              multiline
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              error={fieldErrors.description}
              placeholder="Describe topics, speakers, prerequisites, and campus instructions..."
            />

            <div className="form-grid-2">
              <SelectField
                label="Category"
                required
                value={form.categoryId}
                onChange={(e) => updateField('categoryId', e.target.value)}
                error={fieldErrors.categoryId}
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
              />

              <SelectField
                label="Campus Venue"
                required
                value={form.venueId}
                onChange={(e) => updateField('venueId', e.target.value)}
                error={fieldErrors.venueId}
                hint={
                  selectedVenue
                    ? `${selectedVenue.building} · Max capacity ${selectedVenue.capacity}`
                    : undefined
                }
                options={venues.map((v) => ({
                  value: v.id,
                  label: `${v.name} (Cap: ${v.capacity})`,
                }))}
              />
            </div>

            <div className="form-grid-2">
              <DatePicker
                label="Event Date"
                required
                value={form.date}
                onChange={(e) => updateField('date', e.target.value)}
                error={fieldErrors.date}
              />

              <FormInput
                label="Registration Deadline"
                type="datetime-local"
                required
                value={form.registrationDeadline}
                onChange={(e) => updateField('registrationDeadline', e.target.value)}
                error={fieldErrors.registrationDeadline}
              />
            </div>

            <div className="form-grid-2">
              <TimePicker
                label="Start Time"
                required
                value={form.startTime}
                onChange={(e) => updateField('startTime', e.target.value)}
                error={fieldErrors.startTime}
              />
              <TimePicker
                label="End Time"
                required
                value={form.endTime}
                onChange={(e) => updateField('endTime', e.target.value)}
                error={fieldErrors.endTime}
              />
            </div>

            <div className="form-grid-2">
              <FormInput
                label="Seat Limit"
                type="number"
                min={1}
                max={selectedVenue ? selectedVenue.capacity : undefined}
                required
                value={form.seatLimit}
                onChange={(e) => updateField('seatLimit', e.target.value)}
                error={fieldErrors.seatLimit}
                hint={
                  existingEvent
                    ? `Active Pending + Approved: ${existingEvent.seatsUsed}. Venue max: ${selectedVenue?.capacity ?? '-'}.`
                    : `Must not exceed venue capacity (${selectedVenue?.capacity ?? '-'}).`
                }
              />

              <SelectField
                label="Fallback Artwork Style"
                value={form.coverPalette}
                onChange={(e) => updateField('coverPalette', e.target.value)}
                options={PALETTE_OPTIONS}
              />
            </div>

            <div className="form-grid-2">
              <FormInput
                label="Cover Image Path or URL (Optional)"
                value={form.coverImage}
                onChange={(e) => updateField('coverImage', e.target.value)}
                placeholder="/images/events/ev-1-ai-nlp-summit.jpg"
                hint="Leave blank to display the selected gradient cover artwork."
              />

              <FormInput
                label="Fee Note (Informational Only)"
                value={form.feeNote}
                onChange={(e) => updateField('feeNote', e.target.value)}
                hint="Displayed for student awareness only. CampusHub does not collect payments."
              />
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={form.approvalRequired}
                onChange={(e) => updateField('approvalRequired', e.target.checked)}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: 'var(--text-label)' }}>
                  Require organizer approval for registrations
                </div>
                <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                  When checked, new requests enter Pending status (reserving a seat) until you
                  approve or reject them.
                </div>
              </div>
            </label>

            <div className="alert-banner alert-banner--info">
              <Info size={17} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>
                {isEdit
                  ? `Current status: ${existingEvent?.status || 'Draft'}.`
                  : 'Saving creates a Draft event. You can preview and Publish it from the event management page.'}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <Link to="/organizer/events" className="btn btn-ghost">
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={16} aria-hidden="true" />
                <span>{saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Save Draft Event'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
