import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Check, ChevronDown } from 'lucide-react';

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
  const describedBy =
    [hint ? hintId : null, error ? errId : null].filter(Boolean).join(' ') || undefined;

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

export function CustomSelect({
  id: propId,
  name,
  value,
  onChange,
  options = [],
  placeholder,
  disabled = false,
  required = false,
  state,
  size = 'md',
  leadingIcon: LeadingIcon,
  className = '',
  style,
  minMenuWidth,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  'aria-labelledby': ariaLabelledBy,
}) {
  const autoId = useId();
  const id = propId || autoId;
  const listboxId = `${id}-listbox`;

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 220, placeAbove: false });

  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const optionRefs = useRef([]);
  const typeBufferRef = useRef('');
  const typeTimerRef = useRef(null);

  const normalizedOptions = useMemo(() => {
    const base = (options || []).filter(Boolean).map((opt) => ({
      value: opt.value ?? '',
      label: String(opt.label ?? ''),
      hint: opt.hint,
      disabled: Boolean(opt.disabled),
      isPlaceholder: false,
    }));
    if (placeholder && !base.some((o) => String(o.value) === '')) {
      return [
        { value: '', label: placeholder, hint: undefined, disabled: false, isPlaceholder: true },
        ...base,
      ];
    }
    return base;
  }, [options, placeholder]);

  const currentValueStr = value === undefined || value === null ? '' : String(value);
  const selectedIndex = normalizedOptions.findIndex((o) => String(o.value) === currentValueStr);
  const selectedOption = selectedIndex >= 0 ? normalizedOptions[selectedIndex] : null;
  const displayLabel = selectedOption ? selectedOption.label : placeholder || 'Select an option';
  const isShowingPlaceholder = !selectedOption || selectedOption.isPlaceholder;

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    if (!triggerEl) return;
    const rect = triggerEl.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const desiredWidth = Math.max(rect.width, minMenuWidth || 0);
    const maxWidth = Math.min(desiredWidth, viewportW - 24);
    const spaceBelow = viewportH - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const estimatedHeight = Math.min(normalizedOptions.length * 40 + 16, 290);
    const placeAbove = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    let left = rect.left;
    if (left + maxWidth > viewportW - 12) {
      left = Math.max(12, viewportW - maxWidth - 12);
    }

    setMenuPos({
      top: placeAbove ? rect.top - 6 : rect.bottom + 6,
      left,
      width: maxWidth,
      placeAbove,
    });
  }, [minMenuWidth, normalizedOptions.length]);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleScrollOrResize = () => updatePosition();
    const handleOutside = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };

    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const initialIdx =
      selectedIndex >= 0 && !normalizedOptions[selectedIndex]?.disabled
        ? selectedIndex
        : normalizedOptions.findIndex((o) => !o.disabled);
    setActiveIndex(initialIdx);
  }, [open, selectedIndex, normalizedOptions]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const el = optionRefs.current[activeIndex];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [open, activeIndex]);

  useEffect(() => {
    return () => {
      if (typeTimerRef.current) clearTimeout(typeTimerRef.current);
    };
  }, []);

  const commitSelection = useCallback(
    (opt) => {
      if (!opt || opt.disabled) return;
      if (onChange) {
        onChange({
          target: {
            value: opt.value,
            name: name || '',
          },
        });
      }
      setOpen(false);
      triggerRef.current?.focus();
    },
    [name, onChange]
  );

  const findNextEnabled = useCallback(
    (startIdx, step) => {
      if (normalizedOptions.length === 0) return -1;
      let idx = startIdx;
      for (let i = 0; i < normalizedOptions.length; i += 1) {
        idx = (idx + step + normalizedOptions.length) % normalizedOptions.length;
        if (!normalizedOptions[idx].disabled) return idx;
      }
      return -1;
    },
    [normalizedOptions]
  );

  const handleKeyDown = (e) => {
    if (disabled) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setActiveIndex((prev) => findNextEnabled(prev < 0 ? -1 : prev, 1));
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setActiveIndex((prev) =>
          findNextEnabled(prev < 0 ? normalizedOptions.length : prev, -1)
        );
      }
      return;
    }

    if (e.key === 'Home' && open) {
      e.preventDefault();
      const first = normalizedOptions.findIndex((o) => !o.disabled);
      if (first >= 0) setActiveIndex(first);
      return;
    }

    if (e.key === 'End' && open) {
      e.preventDefault();
      for (let i = normalizedOptions.length - 1; i >= 0; i -= 1) {
        if (!normalizedOptions[i].disabled) {
          setActiveIndex(i);
          break;
        }
      }
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (activeIndex >= 0 && normalizedOptions[activeIndex]) {
        commitSelection(normalizedOptions[activeIndex]);
      } else {
        setOpen(false);
      }
      return;
    }

    if (e.key === 'Escape' && open) {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (e.key === 'Tab' && open) {
      setOpen(false);
      return;
    }

    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const char = e.key.toLowerCase();
      typeBufferRef.current += char;
      if (typeTimerRef.current) clearTimeout(typeTimerRef.current);
      typeTimerRef.current = setTimeout(() => {
        typeBufferRef.current = '';
      }, 500);

      const query = typeBufferRef.current;
      const matchIdx = normalizedOptions.findIndex(
        (o) => !o.disabled && String(o.label ?? '').toLowerCase().startsWith(query)
      );
      if (matchIdx >= 0) {
        if (!open) {
          commitSelection(normalizedOptions[matchIdx]);
        } else {
          setActiveIndex(matchIdx);
        }
      }
    }
  };

  const activeOptionId =
    open && activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined;

  return (
    <div className={`select-wrapper ${className}`.trim()}>
      {name && <input type="hidden" name={name} value={currentValueStr} required={required} />}

      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={activeOptionId}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        aria-required={required || undefined}
        disabled={disabled}
        data-open={open || undefined}
        data-state={state}
        data-size={size}
        data-placeholder={isShowingPlaceholder || undefined}
        className="select-trigger"
        style={style}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
      >
        <span className="select-trigger-value">
          {LeadingIcon && (
            <LeadingIcon size={size === 'sm' ? 14 : 15} className="select-leading-icon" aria-hidden="true" />
          )}
          <span className="select-trigger-text">{displayLabel}</span>
        </span>
        <ChevronDown
          size={size === 'sm' ? 15 : 16}
          className="select-chevron"
          data-open={open}
          aria-hidden="true"
        />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={menuRef}
                id={listboxId}
                role="listbox"
                aria-label={ariaLabel || placeholder || 'Options'}
                className="select-dropdown-menu"
                data-placement={menuPos.placeAbove ? 'top' : 'bottom'}
                style={{
                  position: 'fixed',
                  top: menuPos.placeAbove ? undefined : menuPos.top,
                  bottom: menuPos.placeAbove ? window.innerHeight - menuPos.top : undefined,
                  left: menuPos.left,
                  width: menuPos.width,
                }}
                initial={{ opacity: 0, y: menuPos.placeAbove ? 5 : -5, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: menuPos.placeAbove ? 4 : -4, scale: 0.98 }}
                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="select-dropdown-scroll">
                  {normalizedOptions.length === 0 ? (
                    <div className="select-dropdown-empty">No options available</div>
                  ) : (
                    normalizedOptions.map((opt, idx) => {
                      const isSelected = String(opt.value) === currentValueStr;
                      const isHighlighted = idx === activeIndex;
                      return (
                        <button
                          key={`${opt.value}-${idx}`}
                          ref={(el) => {
                            optionRefs.current[idx] = el;
                          }}
                          id={`${id}-option-${idx}`}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          aria-disabled={opt.disabled || undefined}
                          disabled={opt.disabled}
                          data-selected={isSelected || undefined}
                          data-highlighted={isHighlighted || undefined}
                          data-placeholder={opt.isPlaceholder || undefined}
                          className="select-option"
                          onMouseEnter={() => !opt.disabled && setActiveIndex(idx)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => commitSelection(opt)}
                        >
                          <span className="select-option-body">
                            <span className="select-option-label">{opt.label}</span>
                            {opt.hint && <span className="select-option-hint">{opt.hint}</span>}
                          </span>
                          {isSelected && (
                            <span className="select-option-check" aria-hidden="true">
                              <Check size={14} />
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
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
  value,
  onChange,
  disabled,
  name,
  leadingIcon,
  size = 'md',
  style,
  className,
  minMenuWidth,
}) {
  const autoId = useId();
  const id = propId || autoId;
  const labelId = label ? `${id}-label` : undefined;
  const errId = `${id}-error`;

  return (
    <div className="form-field">
      {label && (
        <label id={labelId} htmlFor={id} className="form-label">
          <span>{label}</span>
          {required && (
            <span className="form-required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <CustomSelect
        id={id}
        name={name}
        value={value}
        onChange={onChange}
        options={options}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        state={error ? 'error' : undefined}
        size={size}
        leadingIcon={leadingIcon}
        style={style}
        className={className}
        minMenuWidth={minMenuWidth}
        aria-labelledby={labelId}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? errId : undefined}
      />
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
