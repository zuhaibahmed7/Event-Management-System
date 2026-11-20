import React from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, RotateCcw, Search, X } from 'lucide-react';
import { EventSearchInput } from './EventSearchInput.jsx';
import { SelectField, DatePicker } from './FormControls.jsx';

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search events, societies, venues...',
  label = 'Search',
  onSubmit,
}) {
  const handleForm = (e) => {
    if (onSubmit) {
      e.preventDefault();
      onSubmit(value);
    }
  };

  return (
    <form className="search-bar" onSubmit={handleForm} role="search">
      <Search size={17} className="search-bar-icon" aria-hidden="true" />
      <input
        type="search"
        className="search-bar-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
      />
      {value && (
        <button
          type="button"
          className="search-bar-clear"
          onClick={() => onChange('')}
          aria-label="Clear search"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </form>
  );
}

export function FilterPanel({
  query,
  onQueryChange,
  onDebouncedQueryChange,
  debounceMs = 280,
  resultCount,
  categoryId,
  onCategoryChange,
  venueId,
  onVenueChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  categories = [],
  venues = [],
  onReset,
}) {
  return (
    <div className="filter-panel" role="region" aria-label="Search and filter events">
      <div className="filter-panel-search">
        <EventSearchInput
          label="Search Events by Title or Description"
          showLabel
          inlineMeta
          enableSlashShortcut
          debounceMs={debounceMs}
          value={query}
          onChange={onQueryChange}
          onDebouncedChange={onDebouncedQueryChange}
          resultCount={resultCount}
          placeholder="Search campus events by title or description (e.g. AI, hackathon, career, robotics)..."
        />
      </div>

      <div className="filter-panel-controls">
        <SelectField
          label="Category"
          value={categoryId}
          onChange={(e) => onCategoryChange(e.target.value)}
          placeholder="All categories"
          options={categories.map((c) => ({ value: c.id, label: c.name }))}
        />

        <SelectField
          label="Venue"
          value={venueId}
          onChange={(e) => onVenueChange(e.target.value)}
          placeholder="All venues"
          options={venues.map((v) => ({ value: v.id, label: v.name }))}
        />

        <DatePicker
          label="From date"
          value={dateFrom}
          onChange={(e) => onDateFromChange(e.target.value)}
        />

        <DatePicker
          label="To date"
          value={dateTo}
          onChange={(e) => onDateToChange(e.target.value)}
        />

        {onReset && (
          <button type="button" className="btn btn-ghost" onClick={onReset}>
            <RotateCcw size={15} aria-hidden="true" />
            <span>Reset filters</span>
          </button>
        )}
      </div>
    </div>
  );
}

export function Pagination({ currentPage, totalItems, pageSize = 10, onPageChange }) {
  const totalPages = Math.ceil(totalItems / pageSize);
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(totalItems, currentPage * pageSize);

  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="tabular-nums" style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
        Showing {start}–{end} of {totalItems}
      </span>
      <div className="pagination-pages">
        <button
          type="button"
          className="page-btn"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          <ChevronLeft size={15} aria-hidden="true" />
          <span>Prev</span>
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            className="page-btn tabular-nums"
            data-active={p === currentPage}
            aria-current={p === currentPage ? 'page' : undefined}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          className="page-btn"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          <span>Next</span>
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

export function Tabs({ tabs = [], activeKey, onChange, layoutId = 'tabs-pill' }) {
  return (
    <div className="tabs-list" role="tablist">
      {tabs.map((tab) => {
        const active = tab.key === activeKey;
        const Icon = tab.icon;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            className="tab-btn"
            data-active={active}
            onClick={() => onChange(tab.key)}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="tab-active-bg"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            {Icon && (
              <Icon size={14} style={{ position: 'relative', zIndex: 1, flexShrink: 0 }} aria-hidden="true" />
            )}
            <span style={{ position: 'relative', zIndex: 1 }}>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
