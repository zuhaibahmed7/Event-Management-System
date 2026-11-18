import React, { useEffect, useId, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce.js';

/**
 * Reusable debounced search input component for filtering event lists
 * by title or description in real-time.
 */
export function EventSearchInput({
  value,
  onChange,
  onDebouncedChange,
  debounceMs = 250,
  placeholder = 'Search events by title or description...',
  label = 'Search events',
  showLabel = false,
  resultCount,
}) {
  const inputId = useId();
  const [internalValue, setInternalValue] = useState(value ?? '');
  const isControlled = value !== undefined;
  const currentValue = isControlled ? value : internalValue;
  const debouncedValue = useDebounce(currentValue, debounceMs);

  const isPending = currentValue !== debouncedValue;

  useEffect(() => {
    if (onDebouncedChange) {
      onDebouncedChange(debouncedValue);
    }
  }, [debouncedValue, onDebouncedChange]);

  const handleInputChange = (next) => {
    if (!isControlled) setInternalValue(next);
    if (onChange) onChange(next);
  };

  const handleClear = () => {
    handleInputChange('');
    if (onDebouncedChange) onDebouncedChange('');
  };

  return (
    <div className="form-field">
      <label htmlFor={inputId} className={showLabel ? 'form-label' : 'sr-only'}>
        {label}
      </label>
      <div
        className="search-bar"
        role="search"
        aria-label={label}
      >
        {isPending ? (
          <Loader2
            size={16}
            className="search-bar-icon"
            style={{ animation: 'spin 1s linear infinite' }}
            aria-hidden="true"
          />
        ) : (
          <Search size={17} className="search-bar-icon" aria-hidden="true" />
        )}

        <input
          id={inputId}
          type="search"
          className="search-bar-input"
          value={currentValue}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder={placeholder}
          aria-label={label}
          autoComplete="off"
        />

        {currentValue && (
          <button
            type="button"
            className="search-bar-clear"
            onClick={handleClear}
            aria-label="Clear search query"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {typeof resultCount === 'number' && debouncedValue.trim() !== '' && (
        <span className="form-hint tabular-nums" aria-live="polite">
          {resultCount} matching event{resultCount === 1 ? '' : 's'} for “{debouncedValue.trim()}”
        </span>
      )}
    </div>
  );
}
