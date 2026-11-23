import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Calendar, Layers } from 'lucide-react';
import { fadeUpViewport, useMotionPreference } from '../../motion/presets.js';
import { EventCard } from '../ui/EventCard.jsx';
import { EmptyState, LoadingSkeleton } from '../ui/FeedbackStates.jsx';
import { Tabs } from '../ui/SearchFilterPagination.jsx';

export function CategoryEventsTabs({
  events = [],
  categories = [],
  loading = false,
  categoryIcons = {},
  maxItems = 6,
}) {
  const { reduced } = useMotionPreference();
  const [activeCategory, setActiveCategory] = useState('all');

  const countsByCategory = useMemo(() => {
    const counts = new Map();
    events.forEach((ev) => {
      counts.set(ev.categoryId, (counts.get(ev.categoryId) || 0) + 1);
    });
    return counts;
  }, [events]);

  const tabs = useMemo(
    () => [
      { key: 'all', label: 'All', icon: Layers },
      ...categories.map((cat) => ({
        key: cat.id,
        label: cat.name,
        icon: categoryIcons[cat.name] || Layers,
      })),
    ],
    [categories, categoryIcons]
  );

  const selectedCategoryObj = useMemo(
    () => categories.find((c) => c.id === activeCategory) || null,
    [categories, activeCategory]
  );

  const filteredEvents = useMemo(() => {
    if (activeCategory === 'all') return events;
    return events.filter((ev) => ev.categoryId === activeCategory);
  }, [events, activeCategory]);

  const visibleEvents = filteredEvents.slice(0, maxItems);
  const viewAllUrl =
    activeCategory === 'all' ? '/events' : `/events?category=${encodeURIComponent(activeCategory)}`;

  return (
    <motion.section
      className="landing-section landing-section--banded"
      aria-label="Filter events by category"
      {...(reduced ? {} : fadeUpViewport)}
    >
      <div className="container">
        <div className="section-header">
          <div>
            <span className="section-kicker">Instant Discovery</span>
            <h2 className="section-title">Explore Events by Category</h2>
            <p className="section-subtitle">
              Switch tabs to preview published seminars, workshops, competitions, and campus activities.
            </p>
          </div>
          <Link to={viewAllUrl} className="btn btn-secondary">
            <span>
              {selectedCategoryObj ? `All ${selectedCategoryObj.name} events` : 'Browse all events'}
            </span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="category-tabs-toolbar">
          <Tabs
            tabs={tabs}
            activeKey={activeCategory}
            onChange={setActiveCategory}
            layoutId="landing-category-filter-tab"
          />

          <div className="category-tabs-meta tabular-nums" aria-live="polite">
            {loading
              ? 'Loading events...'
              : `${filteredEvents.length} published event${filteredEvents.length === 1 ? '' : 's'}${
                  selectedCategoryObj ? ` in ${selectedCategoryObj.name}` : ' across campus'
                }`}
            {!loading && activeCategory !== 'all' && countsByCategory.get(activeCategory) > maxItems && (
              <span> · showing first {maxItems}</span>
            )}
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton count={3} />
        ) : visibleEvents.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title={`No published ${selectedCategoryObj?.name || ''} events right now`}
            description="Check another category tab or explore the full campus event catalog."
            action={
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setActiveCategory('all')}
              >
                Show all categories
              </button>
            }
          />
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              role="tabpanel"
              aria-label={selectedCategoryObj ? `${selectedCategoryObj.name} events` : 'All events'}
              className="grid-events"
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {visibleEvents.map((ev) => (
                <EventCard key={ev.id} event={ev} />
              ))}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </motion.section>
  );
}
