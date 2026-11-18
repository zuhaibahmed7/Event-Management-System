import React, { useId } from 'react';
import { AlertCircle } from 'lucide-react';

export function FormInput({
  label,
  hint,
  error,
  success,
  required,
  multiline = false,
  id: propId,
  ...rest
}) {
  const autoId = useId();
  const id = propId || autoId;
  const hintId = `${id}-hint`;
  const errId = `${id}-error`;

  const state = error ? 'error' : success ? 'success' : undefined;
  const describedBy = [hint ? hintId : null, error ? errId : null].filter(Boolean).join(' ') || undefined;

  const Tag = multiline ? 'textarea' : 'input';

  return (
    <div className="form-field">
      {label && (
        <label htmlFor={id} className="form-label">
          <span>{label}</span>
          {required && (
            <span className="form-required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <Tag
        id={id}
        className="form-control"
        data-state={state}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
        required={required}
        {...rest}
      />
      {hint && !error && (
        <span id={hintId} className="form-hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={errId} className="form-error" role="alert">
          <AlertCircle size={13} aria-hidden="true" />
          <span>{error}</span>
        </span>
      )}
      {success && !error && <span className="form-success">{success}</span>}
    </div>
  );
}

export function SelectField({
  label,
  hint,
  error,
  required,
  options = [],
  placeholder,
  id: propId,
  ...rest
}) {
  const autoId = useId();
  const id = propId || autoId;
  const errId = `${id}-error`;

  return (
    <div className="form-field">
      {label && (
        <label htmlFor={id} className="form-label">
          <span>{label}</span>
          {required && (
            <span className="form-required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <select
        id={id}
        className="form-control"
        data-state={error ? 'error' : undefined}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? errId : undefined}
        required={required}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
      {hint && !error && <span className="form-hint">{hint}</span>}
      {error && (
        <span id={errId} className="form-error" role="alert">
          <AlertCircle size={13} aria-hidden="true" />
          <span>{error}</span>
        </span>
      )}
    </div>
  );
}

export function DatePicker(props) {
  return <FormInput type="date" {...props} />;
}

export function TimePicker(props) {
  return <FormInput type="time" {...props} />;
}
