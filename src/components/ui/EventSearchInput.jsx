import React, { useEffect, useId, useRef, useState } from 'react';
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
  debounceMs = 280,
  placeholder = 'Search events by title or description...',
  label = 'Search events',
  showLabel = false,
  resultCount,
  enableSlashShortcut = false,
  inlineMeta = false,
}) {
  const inputId = useId();
  const inputRef = useRef(null);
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

  useEffect(() => {
    if (!enableSlashShortcut || typeof window === 'undefined') return undefined;
    const onGlobalKeyDown = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [enableSlashShortcut]);

  const handleInputChange = (next) => {
    if (!isControlled) setInternalValue(next);
    if (onChange) onChange(next);
  };

  const handleClear = () => {
    handleInputChange('');
    if (onDebouncedChange) onDebouncedChange('');
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape' && currentValue) {
      e.preventDefault();
      handleClear();
    }
  };

  const hasMatchFeedback =
    typeof resultCount === 'number' && debouncedValue.trim() !== '' && !isPending;

  return (
    <div className="form-field">
      {showLabel ? (
        <div className="search-label-row">
          <label htmlFor={inputId} className="form-label">
            {label}
          </label>
          {inlineMeta && (
            <span className="search-inline-status tabular-nums" aria-live="polite">
              {isPending
                ? 'Filtering...'
                : hasMatchFeedback
                  ? `${resultCount} match${resultCount === 1 ? '' : 'es'} for “${debouncedValue.trim()}”`
                  : enableSlashShortcut
                    ? 'Matches title & description · Press / to focus'
                    : 'Matches title & description'}
            </span>
          )}
        </div>
      ) : (
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
      )}

      <div className="search-bar" role="search" aria-label={label}>
        {isPending ? (
          <Loader2
            size={16}
            className="search-bar-icon search-bar-icon--spin"
            aria-hidden="true"
          />
        ) : (
          <Search size={17} className="search-bar-icon" aria-hidden="true" />
        )}

        <input
          ref={inputRef}
          id={inputId}
          type="search"
          className="search-bar-input"
          value={currentValue}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={label}
          autoComplete="off"
        />

        {!currentValue && enableSlashShortcut && (
          <kbd className="search-bar-kbd" aria-hidden="true">
            /
          </kbd>
        )}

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

      {!inlineMeta && typeof resultCount === 'number' && debouncedValue.trim() !== '' && (
        <span className="form-hint tabular-nums" aria-live="polite">
          {resultCount} matching event{resultCount === 1 ? '' : 's'} for “{debouncedValue.trim()}”
        </span>
      )}
    </div>
  );
}
