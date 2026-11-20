import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, CalendarX, LayoutGrid, MapPin, RotateCcw } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce.js';
import { api } from '../../services/api.js';
import { CurvedPatterns, MeshGradient } from '../../components/backgrounds/PageBackgrounds.jsx';
import { Footer } from '../../components/layout/Footer.jsx';
import { CalendarView } from '../../components/ui/CalendarView.jsx';
import { CampusMapSvg } from '../../components/ui/CampusMapSvg.jsx';
import { EventCard } from '../../components/ui/EventCard.jsx';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { FilterPanel, Pagination, Tabs } from '../../components/ui/SearchFilterPagination.jsx';

const PAGE_SIZE = 10;

const VIEW_TABS = [
  { key: 'grid', label: 'Grid View', icon: LayoutGrid },
  { key: 'calendar', label: 'Calendar View', icon: Calendar },
  { key: 'map', label: 'Campus Map', icon: MapPin },
];

export default function ExploreEvents({ embedded = false, eventBasePath = '/events' }) {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialView = searchParams.get('view');
  const [viewMode, setViewMode] = useState(
    initialView === 'calendar' ? 'calendar' : initialView === 'map' ? 'map' : 'grid'
  );

  useEffect(() => {
    const viewParam = searchParams.get('view');
    if (viewParam === 'calendar' || viewParam === 'map') {
      setViewMode(viewParam);
    } else if (!embedded && !viewParam) {
      setViewMode('grid');
    }
  }, [searchParams, embedded]);

  const handleViewChange = useCallback(
    (nextView) => {
      setViewMode(nextView);
      if (!embedded) {
        const nextParams = new URLSearchParams(searchParams);
        if (nextView === 'grid') {
          nextParams.delete('view');
        } else {
          nextParams.set('view', nextView);
        }
        setSearchParams(nextParams, { replace: true });
      }
    },
    [embedded, searchParams, setSearchParams]
  );
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const debouncedQuery = useDebounce(query, 280);
  const [categoryId, setCategoryId] = useState(searchParams.get('category') || '');
  const [venueId, setVenueId] = useState(searchParams.get('venue') || '');
  const [dateFrom, setDateFrom] = useState(searchParams.get('dateFrom') || '');
  const [dateTo, setDateTo] = useState(searchParams.get('dateTo') || '');
  const [page, setPage] = useState(1);

  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.getCategories({ activeOnly: true }),
      api.getVenues({ activeOnly: true }),
    ]).then(([cats, vens]) => {
      setCategories(cats);
      setVenues(vens);
    });
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.getPublicEvents({
        categoryId,
        venueId,
        dateFrom,
        dateTo,
      });
      setEvents(list);
      setPage(1);
    } catch (err) {
      setError(err.message || 'Could not load events.');
    } finally {
      setLoading(false);
    }
  }, [categoryId, venueId, dateFrom, dateTo]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    setPage(1);
    if (embedded) return;
    const trimmed = debouncedQuery.trim();
    setSearchParams(
      (prev) => {
        const currentParam = prev.get('q') || '';
        if (trimmed === currentParam) return prev;
        const nextParams = new URLSearchParams(prev);
        if (trimmed) {
          nextParams.set('q', trimmed);
        } else {
          nextParams.delete('q');
        }
        return nextParams;
      },
      { replace: true }
    );
  }, [debouncedQuery, embedded, setSearchParams]);

  const filteredEvents = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return events;
    const terms = q.split(/\s+/).filter(Boolean);
    const matched = events.filter((ev) => {
      const title = (ev.title || '').toLowerCase();
      const description = (ev.description || '').toLowerCase();
      return terms.every((term) => title.includes(term) || description.includes(term));
    });
    return matched.sort((a, b) => {
      const aTitleMatch = (a.title || '').toLowerCase().includes(q) ? 1 : 0;
      const bTitleMatch = (b.title || '').toLowerCase().includes(q) ? 1 : 0;
      return bTitleMatch - aTitleMatch;
    });
  }, [events, debouncedQuery]);

  const handleReset = () => {
    setQuery('');
    setCategoryId('');
    setVenueId('');
    setDateFrom('');
    setDateTo('');
    if (!embedded) setSearchParams({});
  };

  const pagedEvents = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredEvents.slice(start, start + PAGE_SIZE);
  }, [filteredEvents, page]);

  const content = (
    <div className="stack-v">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Explore Campus Events</h1>
          <p className="page-subtitle">
            Published seminars, hands-on workshops, competitions, and society gatherings sorted soonest first.
          </p>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            flexWrap: 'wrap',
          }}
        >
          {viewMode === 'grid' && (
            <span
              className="tabular-nums"
              style={{ fontSize: 'var(--text-label)', color: 'var(--text-secondary)', fontWeight: 600 }}
            >
              {loading
                ? 'Loading...'
                : `${filteredEvents.length} published event${filteredEvents.length === 1 ? '' : 's'}`}
            </span>
          )}
          <Tabs
            tabs={VIEW_TABS}
            activeKey={viewMode}
            onChange={handleViewChange}
            layoutId={embedded ? 'attendee-browse-view-tabs' : 'explore-events-view-tabs'}
          />
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <CalendarView eventBasePath={eventBasePath} initialCategoryId={categoryId} />
      ) : viewMode === 'map' ? (
        <CampusMapSvg
          eventBasePath={eventBasePath}
          initialVenueId={venueId}
          initialCategoryId={categoryId}
        />
      ) : (
        <>
          <FilterPanel
            query={query}
            onQueryChange={setQuery}
            debounceMs={280}
            resultCount={filteredEvents.length}
            categoryId={categoryId}
            onCategoryChange={setCategoryId}
            venueId={venueId}
            onVenueChange={setVenueId}
            dateFrom={dateFrom}
            onDateFromChange={setDateFrom}
            dateTo={dateTo}
            onDateToChange={setDateTo}
            categories={categories}
            venues={venues}
            onReset={handleReset}
          />

          {loading ? (
            <LoadingSkeleton count={6} />
          ) : error ? (
            <ErrorState description={error} onRetry={loadEvents} />
          ) : filteredEvents.length === 0 ? (
            <EmptyState
              icon={CalendarX}
              title="No events found. Try a different keyword or filter."
              description="Clear one or more active filters to view all published campus events."
              action={
                <button type="button" className="btn btn-primary" onClick={handleReset}>
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>Reset all filters</span>
                </button>
              }
            />
          ) : (
            <>
              <div className="grid-events">
                {pagedEvents.map((ev) => (
                  <EventCard
                    key={ev.id}
                    event={ev}
                    to={`${eventBasePath}/${ev.id}`}
                    searchQuery={debouncedQuery}
                  />
                ))}
              </div>
              <Pagination
                currentPage={page}
                totalItems={filteredEvents.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </>
          )}
        </>
      )}
    </div>
  );

  if (embedded) return content;

  return (
    <>
      <main className="page-wrap">
        <MeshGradient />
        <CurvedPatterns />
        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          {content}
        </div>
      </main>
      <Footer />
    </>
  );
}
